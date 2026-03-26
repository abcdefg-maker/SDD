"""
聊天历史管理模块
- 内存缓存 + 数据库持久化
- 异步队列写入（累积 N 条或超时 M 秒触发批量写入）
- 自动摘要生成（每累积16条消息，将最早6条转为摘要）
"""
import asyncio
import time
from dataclasses import dataclass
from typing import Optional, Literal

from layers.mysql_manage import db
from layers.gpt_service import AsyncChatGPT

# GPT 客户端实例
gpt_client = AsyncChatGPT()


@dataclass
class PendingItem:
    """待写入数据库的数据项"""
    type: Literal["message", "summary"]
    user_id: int
    session_id: int
    data: dict  # message: {role, content, created_at}, summary: {content}


class ChatHistoryManager:
    """
    聊天历史管理器

    缓存结构:
    _cache = {
        user_id: {
            session_id: {
                "messages": [...],          # 当前聊天记录（最多16条触发转化）
                "summaries": [...],         # 已转化的摘要列表
                "expire": timestamp         # 30分钟无活动则清除
            }
        }
    }
    """

    _cache: dict = {}
    _queue: asyncio.Queue = None
    _worker_task: asyncio.Task = None

    # 缓存配置
    CACHE_TTL = 1800            # 30分钟无活动则清除

    # 摘要转化配置
    MAX_MESSAGES = 16           # 消息数达到此值触发摘要转化
    KEEP_MESSAGES = 10          # 转化后保留的消息数
    CONVERT_COUNT = 6           # 每次转化的消息数 (MAX_MESSAGES - KEEP_MESSAGES)
    LOAD_MESSAGES_LIMIT = 10    # 从数据库加载的最新消息数

    # 队列写入配置
    BATCH_SIZE = 20             # 累积 20 条触发写入
    FLUSH_TIMEOUT = 30          # 或 30 秒超时触发写入

    # 摘要生成的系统提示词
    SUMMARY_SYSTEM_PROMPT = """请将以下对话历史压缩为简洁的摘要，保留关键信息：
- 用户的核心需求和偏好
- 已确定的决策（如游戏类型、模版选择等）
- 重要的上下文信息

要求：
1. 摘要控制在 200 字以内
2. 使用要点形式
3. 只保留对后续对话有价值的信息
4. 使用中文"""

    def __init__(self):
        self._cache = {}
        self._queue = asyncio.Queue()
        self._worker_task = None

    def start_worker(self):
        """启动后台写入 worker"""
        if self._worker_task is None or self._worker_task.done():
            self._worker_task = asyncio.create_task(self._flush_worker())
            print("[ChatHistory] 队列 worker 已启动")

    async def stop_worker(self):
        """停止后台 worker 并刷新剩余数据"""
        if self._worker_task and not self._worker_task.done():
            self._worker_task.cancel()
            try:
                await self._worker_task
            except asyncio.CancelledError:
                pass

        # 刷新队列中剩余的数据
        await self._flush_remaining()
        print("[ChatHistory] 队列 worker 已停止，剩余数据已刷新")

    async def _flush_worker(self):
        """后台协程：消费队列，批量写入 DB"""
        batch = []
        while True:
            try:
                # 等待新数据，最多等 FLUSH_TIMEOUT 秒
                item = await asyncio.wait_for(
                    self._queue.get(),
                    timeout=self.FLUSH_TIMEOUT
                )
                batch.append(item)

                # 累积够 BATCH_SIZE 条，立即写入
                if len(batch) >= self.BATCH_SIZE:
                    await self._flush_batch(batch)
                    batch = []

            except asyncio.TimeoutError:
                # 超时，写入当前已有的数据
                if batch:
                    await self._flush_batch(batch)
                    batch = []
            except asyncio.CancelledError:
                # worker 被取消，写入剩余数据后退出
                if batch:
                    await self._flush_batch(batch)
                raise

    async def _flush_remaining(self):
        """刷新队列中剩余的所有数据"""
        batch = []
        while not self._queue.empty():
            try:
                item = self._queue.get_nowait()
                batch.append(item)
            except asyncio.QueueEmpty:
                break

        if batch:
            await self._flush_batch(batch)

    async def _flush_batch(self, batch: list[PendingItem]):
        """批量写入数据库"""
        if not batch:
            return

        # 按类型分组
        messages = [item for item in batch if item.type == "message"]
        summaries = [item for item in batch if item.type == "summary"]

        try:
            if messages:
                self._batch_insert_messages(messages)

            if summaries:
                self._batch_insert_summaries(summaries)

            print(f"[ChatHistory] 写入 DB: {len(messages)} 消息, {len(summaries)} 摘要")
        except Exception as e:
            print(f"[ChatHistory] 写入 DB 失败: {e}")

    def _batch_insert_messages(self, items: list[PendingItem]):
        """批量插入消息到数据库（包含精确到2位毫秒的时间戳）"""
        sql = """
            INSERT INTO chat_message (user_id, session_id, role, content, created_at)
            VALUES (%s, %s, %s, %s, %s)
        """
        params_list = [
            (item.user_id, item.session_id, item.data["role"], item.data["content"], item.data["created_at"])
            for item in items
        ]
        db.batch_insert(sql, params_list)

    def _batch_insert_summaries(self, items: list[PendingItem]):
        """批量插入摘要到数据库"""
        sql = """
            INSERT INTO chat_summary (user_id, session_id, content)
            VALUES (%s, %s, %s)
        """
        params_list = [
            (item.user_id, item.session_id, item.data["content"])
            for item in items
        ]
        db.batch_insert(sql, params_list)

    # ============== 缓存管理 ==============

    def _get_session_cache(self, user_id: int, session_id: int) -> Optional[dict]:
        """获取会话缓存"""
        if user_id in self._cache and session_id in self._cache[user_id]:
            return self._cache[user_id][session_id]
        return None

    def _create_session_cache(self, user_id: int, session_id: int) -> dict:
        """创建会话缓存"""
        if user_id not in self._cache:
            self._cache[user_id] = {}

        self._cache[user_id][session_id] = {
            "messages": [],
            "summaries": [],
            "expire": time.time() + self.CACHE_TTL
        }
        return self._cache[user_id][session_id]

    def _refresh_expire(self, user_id: int, session_id: int):
        """刷新过期时间"""
        cache = self._get_session_cache(user_id, session_id)
        if cache:
            cache["expire"] = time.time() + self.CACHE_TTL

    # ============== 历史记录操作 ==============

    async def get_history(self, user_id: int, session_id: int) -> tuple[list, list]:
        """
        获取历史记录
        返回 (messages, summaries)
        """
        cache = self._get_session_cache(user_id, session_id)

        if cache is None:
            # 缓存不存在，从数据库加载
            cache = self._create_session_cache(user_id, session_id)
            cache["messages"] = self._load_messages_from_db(user_id, session_id)
            cache["summaries"] = self._load_summaries_from_db(user_id, session_id)
            print(f"[ChatHistory] 从DB加载: user={user_id}, session={session_id}, "
                  f"messages={len(cache['messages'])}, summaries={len(cache['summaries'])}")
        else:
            # 刷新过期时间
            self._refresh_expire(user_id, session_id)

        return cache["messages"].copy(), cache["summaries"].copy()

    async def add_message(self, user_id: int, session_id: int, role: str, content: str, created_at: str = None):
        """
        添加消息到历史
        created_at: 消息时间，格式 YYYY-MM-DD HH:MM:SS.mm，不传则使用当前时间
        """
        import arrow

        cache = self._get_session_cache(user_id, session_id)

        if cache is None:
            # 确保缓存存在
            await self.get_history(user_id, session_id)
            cache = self._get_session_cache(user_id, session_id)

        # 生成时间戳（精确到2位毫秒）
        if created_at:
            msg_time = created_at
        else:
            now = arrow.now()
            msg_time = now.format("YYYY-MM-DD HH:mm:ss") + f".{now.datetime.microsecond // 10000:02d}"

        # 添加到缓存
        message = {"role": role, "content": content, "created_at": msg_time}
        cache["messages"].append(message)
        self._refresh_expire(user_id, session_id)

        # 放入队列等待写入 DB
        await self._queue.put(PendingItem(
            type="message",
            user_id=user_id,
            session_id=session_id,
            data=message
        ))

        # 检查是否需要转化摘要
        if len(cache["messages"]) >= self.MAX_MESSAGES:
            await self._convert_to_summary(user_id, session_id)

    async def _convert_to_summary(self, user_id: int, session_id: int):
        """将最早的6条消息转化为摘要"""
        cache = self._get_session_cache(user_id, session_id)
        if cache is None or len(cache["messages"]) < self.MAX_MESSAGES:
            return

        # 取出最早的6条消息
        messages_to_convert = cache["messages"][:self.CONVERT_COUNT]

        # 生成摘要
        try:
            summary = await self._generate_summary(messages_to_convert)
            if summary:
                # 添加到缓存
                cache["summaries"].append(summary)
                # 移除已转化的消息
                cache["messages"] = cache["messages"][self.CONVERT_COUNT:]

                # 放入队列等待写入 DB
                await self._queue.put(PendingItem(
                    type="summary",
                    user_id=user_id,
                    session_id=session_id,
                    data={"content": summary}
                ))

                print(f"[ChatHistory] 已转化摘要: user={user_id}, session={session_id}, "
                      f"converted={self.CONVERT_COUNT}, remaining={len(cache['messages'])}")
        except Exception as e:
            print(f"[ChatHistory] 摘要转化失败: {e}")

    async def _generate_summary(self, messages: list) -> Optional[str]:
        """调用 AI 生成历史摘要"""
        # 格式化消息历史
        history_text = "\n".join([
            f"{'用户' if m['role'] == 'user' else '助手'}: {m['content']}"
            for m in messages
        ])

        message_list = [
            {"role": "system", "content": self.SUMMARY_SYSTEM_PROMPT},
            {"role": "user", "content": f"对话历史:\n{history_text}"}
        ]

        result, _ = await gpt_client.get_completion(message_list, model="gpt-5.2", temperature=0.3)

        return result.strip() if result else None

    def build_context(self, messages: list, summaries: list) -> list:
        """
        构建传给 AI 的上下文
        返回: [摘要上下文(如有)] + [当前消息列表]
        """
        context = []

        # 如果有摘要，添加摘要上下文
        if summaries:
            summary_text = "\n\n".join([f"【摘要{i+1}】\n{s}" for i, s in enumerate(summaries)])
            context.append({
                "role": "user",
                "content": f"[之前的对话摘要]\n{summary_text}"
            })
            context.append({
                "role": "assistant",
                "content": "好的，我已了解之前的对话内容。请继续。"
            })

        # 添加当前消息
        context.extend(messages)

        return context

    # ============== 数据库操作 ==============

    def _load_messages_from_db(self, user_id: int, session_id: int) -> list:
        """从数据库加载最新的消息（包含精确到2位毫秒的时间戳）"""
        sql = """
            SELECT role, content, created_at FROM (
                SELECT role, content, created_at
                FROM chat_message
                WHERE user_id = %s AND session_id = %s
                ORDER BY created_at DESC
                LIMIT %s
            ) t ORDER BY created_at ASC
        """
        rows = db.query(sql, (user_id, session_id, self.LOAD_MESSAGES_LIMIT))
        return [{"role": r["role"], "content": r["content"], "created_at": r["created_at"]} for r in rows]

    def _load_summaries_from_db(self, user_id: int, session_id: int) -> list:
        """从数据库加载今天的摘要"""
        sql = """
            SELECT content
            FROM chat_summary
            WHERE user_id = %s AND session_id = %s AND DATE(created_at) = CURDATE()
            ORDER BY created_at ASC
        """
        rows = db.query(sql, (user_id, session_id))
        return [r["content"] for r in rows]

    # ============== 缓存清理 ==============

    def cleanup_expired(self):
        """清理过期的缓存条目"""
        now = time.time()
        users_to_remove = []

        for user_id, sessions in self._cache.items():
            sessions_to_remove = []
            for session_id, cache in sessions.items():
                if now >= cache["expire"]:
                    sessions_to_remove.append(session_id)
                    print(f"[ChatHistory] 清理过期缓存: user={user_id}, session={session_id}")

            for session_id in sessions_to_remove:
                del sessions[session_id]

            if not sessions:
                users_to_remove.append(user_id)

        for user_id in users_to_remove:
            del self._cache[user_id]


# 全局实例
history_manager = ChatHistoryManager()