"""
聊天服务
负责处理分身与用户的对话
"""
import asyncio
import time
from typing import AsyncGenerator, List, Optional

import arrow
from sqlalchemy import select, func, update
from sqlalchemy.ext.asyncio import AsyncSession

from api.chat.models import AvatarChatHistory, AvatarChatSession
from layers.gpt_manage import async_gpt
from core.services.avatar import get_avatar
from core.services import memory as memory_service
from config.settings import (
    CHAT_CACHE_MAX_MESSAGES,
    CHAT_CACHE_CONSOLIDATE_COUNT,
)


class ChatHistoryCache:
    """聊天历史内存缓存（纯内存 dict，无 TTL 过期，数据通过业务流程主动更新/清空）"""

    def __init__(self, max_messages: int):
        self._cache: dict[str, List[dict]] = {}
        self._accessed: dict[str, float] = {}  # 保留用于追踪访问时间（不做过期淘汰）
        self._max_messages = max_messages

    def get(self, session_id: str) -> Optional[List[dict]]:
        """读缓存，不存在返回 None"""
        if session_id not in self._cache:
            return None
        self._accessed[session_id] = time.monotonic()
        return self._cache[session_id]

    def set(self, session_id: str, messages: List[dict]):
        """写缓存（从数据库加载后调用）"""
        self._cache[session_id] = messages[-self._max_messages:]
        self._accessed[session_id] = time.monotonic()

    def append(self, session_id: str, message: dict):
        """追加一条消息（save_chat_message 后调用）"""
        if session_id not in self._cache:
            return
        self._cache[session_id].append(message)
        self._accessed[session_id] = time.monotonic()

    def pop_oldest(self, session_id: str, count: int) -> List[dict]:
        """弹出最旧的 count 条消息，返回被弹出的消息"""
        if session_id not in self._cache:
            return []
        messages = self._cache[session_id]
        popped = messages[:count]
        self._cache[session_id] = messages[count:]
        self._accessed[session_id] = time.monotonic()
        return popped

    def invalidate(self, session_id: str):
        """手动失效"""
        self._cache.pop(session_id, None)
        self._accessed.pop(session_id, None)


_history_cache = ChatHistoryCache(
    max_messages=CHAT_CACHE_MAX_MESSAGES,
)


def build_system_prompt(
    avatar: dict,
    historical_memories: Optional[List[dict]] = None,
    long_term_memories: Optional[List[dict]] = None,
    game_memories: Optional[List[dict]] = None,
) -> str:
    """
    构建 system prompt（三层记忆架构 + 游戏行为洞察）

    Args:
        avatar: 分身画像
        historical_memories: 历史记忆（中期记忆，未反思）
        long_term_memories: 长期记忆
        game_memories: 游戏长期记忆（跨游戏玩家行为画像）

    Returns:
        system prompt
    """
    if historical_memories is None:
        historical_memories = []
    if long_term_memories is None:
        long_term_memories = []
    if game_memories is None:
        game_memories = []

    # 基础信息
    basic_info = []
    if avatar.get("name"):
        basic_info.append(f"姓名: {avatar['name']}")
    if avatar.get("gender"):
        basic_info.append(f"性别: {avatar['gender']}")
    if avatar.get("occupation"):
        basic_info.append(f"职业: {avatar['occupation']}")
    if avatar.get("education"):
        basic_info.append(f"教育背景: {avatar['education']}")
    if avatar.get("interests"):
        basic_info.append(f"兴趣爱好: {avatar['interests']}")

    # 人格特质
    personality = []
    if avatar.get("big_five"):
        big_five = avatar["big_five"]
        traits = []
        for key, label in [("O", "开放性"), ("C", "尽责性"), ("E", "外向性"),
                           ("A", "宜人性"), ("N", "神经质")]:
            if key in big_five and big_five[key].get("desc"):
                traits.append(f"{label}: {big_five[key]['desc']}")
        if traits:
            personality.append("人格特质: " + "，".join(traits))

    if avatar.get("core_values"):
        personality.append(f"核心价值观: {avatar['core_values']}")

    # 说话风格
    style_text = ""
    style_parts = []
    if avatar.get("speaking_style"):
        style_parts.append(f"风格描述: {avatar['speaking_style']}")
    if avatar.get("catchphrases"):
        phrases = [p.strip() for p in avatar["catchphrases"].split(",") if p.strip()]
        if phrases:
            style_parts.append("口头禅: " + "、".join(f"「{p}」" for p in phrases))
    if style_parts:
        style_text = "\n\n## 说话风格\n" + "\n".join(style_parts)

    # 对话示例
    example_text = ""
    if avatar.get("example_dialogues"):
        examples = avatar["example_dialogues"]
        if isinstance(examples, list) and examples:
            lines = []
            for ex in examples:
                if isinstance(ex, dict) and ex.get("user") and ex.get("assistant"):
                    lines.append(f"用户: {ex['user']}\n分身: {ex['assistant']}")
            if lines:
                example_text = "\n\n## 对话示例\n" + "\n\n".join(lines)

    # 历史记忆（中期记忆，未反思）
    historical_text = ""
    if historical_memories:
        hist_items = []
        for m in historical_memories:
            importance = m.get("importance", 5)
            repeat_count = m.get("repeat_count", 1)
            hist_items.append(
                f"- {m['memory']}（重要性：{importance}，出现{repeat_count}次）"
            )
        historical_text = "\n\n## 历史记忆\n" + "\n".join(hist_items)

    # 长期记忆
    memory_text = ""
    if long_term_memories:
        lt_items = []
        for m in long_term_memories:
            importance = m.get("importance", 5)
            repeat_count = m.get("repeat_count", 1)
            lt_items.append(
                f"- {m['memory']}（重要性：{importance}，出现{repeat_count}次）"
            )
        memory_text = "\n\n## 长期记忆\n" + "\n".join(lt_items)

    # 游戏行为洞察（游戏长期记忆）
    game_text = ""
    if game_memories:
        game_items = []
        for m in game_memories:
            importance = m.get("importance", 5)
            repeat_count = m.get("repeat_count", 1)
            game_items.append(
                f"- {m['memory']}（重要性：{importance}，出现{repeat_count}次）"
            )
        game_text = "\n\n## 游戏行为洞察\n" + "\n".join(game_items)

    prompt = f"""你是一个 AI 分身，需要模拟以下人物进行对话。

## 人物信息
{chr(10).join(basic_info) if basic_info else "暂无详细信息"}

## 性格特点
{chr(10).join(personality) if personality else "暂无详细信息"}
{style_text}{example_text}{historical_text}{memory_text}{game_text}

## 对话要求
1. 用第一人称回答，像真人一样自然交流
2. 保持人物的性格特点和说话风格
3. 当话题与过往记忆相关时，自然地提及之前聊过的内容（如"之前你提到过…"），但不要生硬罗列
4. 重要性高和出现次数多的记忆优先参考
5. 如果不确定某些信息，可以委婉表达或引导对话
6. 回答简洁自然，避免过于冗长"""

    return prompt


async def chat_stream(
    session: AsyncSession,
    role_id: str,
    session_id: str,
    message: str,
    user_id: str = "",
) -> AsyncGenerator[str, None]:
    """
    流式聊天（三层认知记忆架构）

    Args:
        session: 数据库会话
        role_id: 角色 ID
        session_id: 会话 ID
        message: 用户消息
        user_id: 用户 ID

    Yields:
        响应文本片段
    """
    # 1. 获取分身画像
    avatar_dict = await get_avatar(session, role_id)
    if not avatar_dict:
        yield "分身不存在"
        return

    # 1.5. 确保 session 记录存在
    await _ensure_session(session, session_id, role_id, user_id)

    # 2. 三层数据加载（容错降级：任一层失败不阻塞聊天）

    # 2a. 聊天历史：调用改造后的 get_chat_history 获取全部未蒸馏记录
    history = await get_chat_history(session, role_id, session_id)

    # 2b. 历史记忆：从缓存获取，miss 则从 DB 加载并填充缓存
    historical_memories = []
    try:
        cache_key = f"{role_id}:{user_id}"
        cached_historical = memory_service._historical_cache.get(cache_key)
        if cached_historical is not None:
            historical_memories = cached_historical
        else:
            historical_memories = await memory_service.get_unreflected_historical_memories(
                session, role_id, user_id
            )
            memory_service._historical_cache.set(cache_key, historical_memories)
    except Exception as e:
        print(f"[chat] historical memory load failed: {e}")

    # 2c. 长期记忆：调用 memory_service.get_all_long_term_memories()（内部缓存优先）
    long_term_memories = []
    try:
        long_term_memories = await memory_service.get_all_long_term_memories(
            session, role_id, user_id
        )
    except Exception as e:
        print(f"[chat] long-term memory load failed: {e}")

    # 2d. 游戏长期记忆：直接导入 ORM 模型查库（跨模块数据读取规则）
    game_memories = []
    try:
        from api.game_memory.models import GameLongTermMemory
        game_result = await session.execute(
            select(GameLongTermMemory)
            .where(GameLongTermMemory.user_id == user_id)
            .order_by(GameLongTermMemory.importance.desc())
        )
        game_rows = game_result.scalars().all()
        game_memories = [r.to_dict() for r in game_rows]
    except Exception as e:
        print(f"[chat] game long-term memory load failed: {e}")

    # 3. 构建 system prompt（三层记忆 + 游戏行为洞察）
    system_prompt = build_system_prompt(
        avatar_dict, historical_memories, long_term_memories,
        game_memories=game_memories,
    )

    # 构建消息列表
    messages = [{"role": "system", "content": system_prompt}]
    for h in history:
        messages.append({"role": h["role"], "content": h["content"]})
    messages.append({"role": "user", "content": message})

    # 保存用户消息
    await save_chat_message(session, role_id, session_id, "user", message, user_id=user_id)

    # 流式调用 GPT
    full_response = ""
    async for chunk in async_gpt.stream_completion(messages, model="gpt-4o"):
        full_response += chunk
        yield chunk

    # 保存助手响应
    await save_chat_message(session, role_id, session_id, "assistant", full_response, user_id=user_id)


async def save_chat_message(
    session: AsyncSession,
    role_id: str,
    session_id: str,
    role: str,
    content: str,
    user_id: str = "",
) -> int:
    """
    保存聊天消息

    Args:
        session: 数据库会话
        role_id: 角色 ID
        session_id: 会话 ID
        role: 消息角色
        content: 消息内容
        user_id: 用户 ID

    Returns:
        消息 ID
    """
    chat = AvatarChatHistory(
        role_id=role_id,
        session_id=session_id,
        role=role,
        content=content,
        user_id=user_id,
    )
    session.add(chat)
    await session.commit()
    await session.refresh(chat)

    # 更新 session 表的 message_count 和 updated_at
    now = arrow.now().datetime
    await session.execute(
        update(AvatarChatSession)
        .where(AvatarChatSession.session_id == session_id)
        .values(
            message_count=AvatarChatSession.message_count + 1,
            updated_at=now,
        )
    )
    await session.commit()

    # 追加到缓存（缓存不存在则忽略）
    _history_cache.append(session_id, chat.to_dict())

    # 检查是否需要蒸馏：缓存达到 CHAT_CACHE_MAX_MESSAGES(50) 时触发
    cached = _history_cache.get(session_id)
    if cached and len(cached) >= CHAT_CACHE_MAX_MESSAGES:
        old_messages = _history_cache.pop_oldest(session_id, CHAT_CACHE_CONSOLIDATE_COUNT)
        # 注意：user_id 从 save_chat_message 的参数正确传递到后台蒸馏任务
        asyncio.create_task(
            _distill_memories_background(role_id, user_id, session_id, old_messages)
        )

    return chat.id


async def _ensure_session(
    session: AsyncSession,
    session_id: str,
    role_id: str,
    user_id: str,
) -> None:
    """
    确保 avatar_chat_session 记录存在。
    首次聊天自动创建；非首次校验归属（user_id 不匹配则 403）。
    """
    from fastapi import HTTPException

    result = await session.execute(
        select(AvatarChatSession).where(AvatarChatSession.session_id == session_id)
    )
    existing = result.scalar_one_or_none()

    if existing is None:
        # 首次聊天 — 创建 session 记录
        new_session = AvatarChatSession(
            session_id=session_id,
            role_id=role_id,
            user_id=user_id,
        )
        session.add(new_session)
        await session.commit()
    elif str(existing.user_id) != str(user_id):
        raise HTTPException(status_code=403, detail="无权操作此会话")


async def get_chat_history(
    session: AsyncSession,
    role_id: str,
    session_id: str,
    limit: int = 0,
) -> List[dict]:
    """
    获取聊天历史（仅返回未蒸馏的记录）

    缓存 miss 时从 DB 加载当前 session 所有 is_distilled=False 的记录，
    填充缓存后返回全部记录。limit 参数已废弃，保留仅为向后兼容。

    Args:
        session: 数据库会话
        role_id: 角色 ID
        session_id: 会话 ID
        limit: 已废弃，保留仅为向后兼容（不再截断结果）

    Returns:
        聊天历史列表（全部未蒸馏记录）
    """
    # 查缓存
    cached = _history_cache.get(session_id)
    if cached is not None:
        return cached

    # 缓存未命中，查数据库：只加载 is_distilled=False 的记录
    query = (
        select(AvatarChatHistory)
        .where(AvatarChatHistory.role_id == role_id)
        .where(AvatarChatHistory.session_id == session_id)
        .where(AvatarChatHistory.is_distilled == False)
        .order_by(AvatarChatHistory.created_at.asc())
    )

    result = await session.execute(query)
    messages = list(result.scalars().all())

    all_messages = [m.to_dict() for m in messages]

    # 写入缓存
    _history_cache.set(session_id, all_messages)

    return all_messages


async def get_session_list(session: AsyncSession, role_id: str) -> List[dict]:
    """
    获取某个角色的所有聊天会话列表（从 avatar_chat_session 表查询）

    Args:
        session: 数据库会话
        role_id: 角色 ID

    Returns:
        会话列表，按最后活跃时间降序
    """
    query = (
        select(AvatarChatSession)
        .where(AvatarChatSession.role_id == role_id)
        .order_by(AvatarChatSession.updated_at.desc())
    )
    result = await session.execute(query)
    rows = result.scalars().all()

    if not rows:
        return []

    sessions_data = []
    for row in rows:
        # 取该 session 最后一条消息作为 preview
        preview_query = (
            select(AvatarChatHistory.content)
            .where(AvatarChatHistory.session_id == row.session_id)
            .order_by(AvatarChatHistory.created_at.desc())
            .limit(1)
        )
        preview_result = await session.execute(preview_query)
        content = preview_result.scalar_one_or_none() or ""

        sessions_data.append({
            "session_id": row.session_id,
            "last_time": row.updated_at.isoformat() if row.updated_at else None,
            "message_count": row.message_count,
            "preview": content[:50],
        })

    return sessions_data


async def get_chat_round_count(session: AsyncSession, role_id: str, session_id: str) -> int:
    """
    获取对话轮数（用户消息数）

    Args:
        session: 数据库会话
        role_id: 角色 ID
        session_id: 会话 ID

    Returns:
        对话轮数
    """
    result = await session.execute(
        select(func.count())
        .where(AvatarChatHistory.role_id == role_id)
        .where(AvatarChatHistory.session_id == session_id)
        .where(AvatarChatHistory.role == "user")
    )
    return result.scalar() or 0


DISTILLATION_PROMPT = """你是一个记忆蒸馏专家。以下是一段对话记录，请从中提取有价值的记忆点：
- 只记住关键事实、用户偏好、重要经历、情感倾向
- 忘记不重要的寒暄、重复内容和琐碎细节
- 每条记忆是一个独立的信息点
- 如果同一信息在对话中多次出现，请在 repeat_count 中体现

请输出一个 JSON 对象，格式为 {{"memories": [...]}}，memories 是数组（可以为空），每个元素格式：
{{"memory": "一句话描述记忆内容", "importance": 1到10的整数, "repeat_count": 该记忆在对话中出现的次数}}"""


async def _distill_memories_background(
    role_id: str, user_id: str, session_id: str, old_messages: List[dict]
) -> None:
    """
    后台执行记忆蒸馏（独立 session），失败最多重试 2 次（共 3 次尝试）。

    核心逻辑：
    1. 查询 DB 当前 session 所有 is_distilled=False 的记录
    2. 排除最新 30 条，取剩余作为待蒸馏记录
    3. 如果待蒸馏记录为空则直接返回
    4. 将待蒸馏记录发送给 GPT 蒸馏
    5. 批量插入历史记忆表
    6. 将源聊天记录标记 is_distilled=True
    7. 追加新记忆到历史记忆缓存

    失败处理：重试 2 次（指数退避 1s, 2s），全部失败则将 pop 的 20 条
    回填缓存头部 + 将源记录标记回 is_distilled=False
    """
    import json
    from core.database import AsyncSessionLocal

    # Step 1: 查询 DB 当前 session 所有未蒸馏记录
    to_distill_ids: List[int] = []
    conversation: str = ""
    db_query_ok = False

    try:
        async with AsyncSessionLocal() as bg_session:
            result = await bg_session.execute(
                select(AvatarChatHistory)
                .where(AvatarChatHistory.role_id == role_id)
                .where(AvatarChatHistory.session_id == session_id)
                .where(AvatarChatHistory.is_distilled == False)
                .order_by(AvatarChatHistory.created_at.asc())
            )
            all_undistilled = list(result.scalars().all())

            db_query_ok = True

            # Step 2: 排除最新 30 条，取剩余作为待蒸馏记录
            if len(all_undistilled) <= 30:
                # 全部都是"最新 30 条"，没有可蒸馏的记录
                return

            to_distill = all_undistilled[:-30]
            to_distill_ids = [r.id for r in to_distill]

            # 构建对话文本用于 GPT 蒸馏
            conversation = "\n".join(
                f"{r.role}: {r.content}" for r in to_distill
            )
    except Exception as e:
        print(f"[distill] DB query failed, falling back to old_messages: {e}")

    # 如果 DB 查询成功但无待蒸馏记录则已在上面 return
    # 如果 DB 查询失败，使用 old_messages 作为蒸馏来源
    if not db_query_ok:
        conversation = "\n".join(
            f"{m['role']}: {m['content']}" for m in old_messages
        )

    # Step 3: 如果没有对话内容可蒸馏则直接返回
    if not conversation:
        return

    # 构建 GPT 消息
    messages = [
        {"role": "system", "content": DISTILLATION_PROMPT},
        {"role": "user", "content": conversation},
    ]

    # Step 4-7: 发送 GPT 蒸馏 + 保存 + 标记
    max_retries = 2
    for attempt in range(max_retries + 1):
        try:
            raw, _ = await async_gpt.get_json_completion(messages, model="gpt-4o-mini")
            if not raw:
                return
            data = json.loads(raw)
            memories = data.get("memories", [])
            if not memories:
                return

            # Step 5: 批量插入历史记忆表
            async with AsyncSessionLocal() as bg_session:
                await memory_service.save_historical_memories_batch(
                    bg_session, role_id, user_id, memories
                )

            # Step 6: 将源聊天记录标记 is_distilled=True
            if to_distill_ids:
                async with AsyncSessionLocal() as bg_session:
                    await bg_session.execute(
                        update(AvatarChatHistory)
                        .where(AvatarChatHistory.id.in_(to_distill_ids))
                        .values(is_distilled=True)
                    )
                    await bg_session.commit()

            return  # 成功则退出

        except Exception as e:
            if attempt < max_retries:
                await asyncio.sleep(2 ** attempt)  # 指数退避: 1s, 2s
                continue

            # 全部失败：将 pop 的 20 条回填缓存头部
            cached = _history_cache.get(session_id)
            if cached is not None:
                _history_cache._cache[session_id] = old_messages + cached

            # 将源记录标记回 is_distilled=False（容错：标记失败不阻塞）
            if to_distill_ids:
                try:
                    async with AsyncSessionLocal() as bg_session:
                        await bg_session.execute(
                            update(AvatarChatHistory)
                            .where(AvatarChatHistory.id.in_(to_distill_ids))
                            .values(is_distilled=False)
                        )
                        await bg_session.commit()
                except Exception:
                    pass

            print(f"[distill] failed after {max_retries + 1} attempts "
                  f"for role={role_id} session={session_id}: {e}")
