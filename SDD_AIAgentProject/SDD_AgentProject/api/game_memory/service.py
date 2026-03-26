"""
游戏记忆服务
事件保存、蒸馏、反思、查询、缓存
"""
import json
import logging
import traceback
from datetime import datetime
from typing import List, Optional

from sqlalchemy import select, update, distinct, func
from sqlalchemy.ext.asyncio import AsyncSession

from api.game_memory.models import (
    GameEventLog,
    GameHistoricalMemory,
    GameLongTermMemory,
)
from core.services.memory import HistoricalMemoryCache, LongTermMemoryCache
from config.settings import (
    GAME_EVENT_DISTILL_THRESHOLD,
    GAME_EVENT_KEEP_RECENT,
)
from layers.gpt_manage import async_gpt


logger = logging.getLogger(__name__)


# ===== 独立缓存实例（复用 core/services/memory.py 缓存模式） =====


class EventCache:
    """游戏事件缓存，key = game_id:user_id，无 TTL"""

    def __init__(self):
        self._cache: dict[str, List[dict]] = {}

    def get(self, key: str) -> Optional[List[dict]]:
        return self._cache.get(key)

    def set(self, key: str, events: List[dict]):
        self._cache[key] = events

    def extend(self, key: str, new_events: List[dict]):
        if key not in self._cache:
            return
        self._cache[key].extend(new_events)

    def invalidate(self, key: str):
        self._cache.pop(key, None)


_event_cache = EventCache()
_historical_cache = HistoricalMemoryCache()
_long_term_cache = LongTermMemoryCache()


# ===== 事件保存（短期记忆）CRUD =====


async def save_game_events(
    session: AsyncSession,
    user_id: str,
    events: List[dict],
) -> List[int]:
    """
    保存游戏事件（单条+批量，使用 session.add_all 优化）

    Args:
        session: 数据库会话
        user_id: 用户 ID
        events: 事件列表，每个元素包含 game_id, game_type, game_session_id, event_type, event_data

    Returns:
        插入记录的 id 列表
    """
    objs = []
    for ev in events:
        obj = GameEventLog(
            user_id=user_id,
            game_id=ev["game_id"],
            game_type=ev["game_type"],
            game_session_id=ev["game_session_id"],
            event_type=ev["event_type"],
            event_data=ev.get("event_data", {}),
            is_distilled=False,
        )
        objs.append(obj)

    session.add_all(objs)
    await session.flush()

    saved_ids = []
    for obj in objs:
        await session.refresh(obj)
        saved_ids.append(obj.id)

    await session.commit()
    return saved_ids


async def get_game_events(
    session: AsyncSession,
    user_id: str,
    game_id: str,
    undistilled_only: bool = False,
) -> List[dict]:
    """
    按 game_id + user_id 查询事件

    Args:
        session: 数据库会话
        user_id: 用户 ID
        game_id: 游戏 ID
        undistilled_only: 是否只返回未蒸馏事件

    Returns:
        事件字典列表
    """
    query = (
        select(GameEventLog)
        .where(GameEventLog.user_id == user_id)
        .where(GameEventLog.game_id == game_id)
    )
    if undistilled_only:
        query = query.where(GameEventLog.is_distilled == False)
    query = query.order_by(GameEventLog.created_at.asc())

    result = await session.execute(query)
    records = result.scalars().all()
    return [r.to_dict() for r in records]


# ===== 历史记忆（中期记忆）CRUD =====


async def save_game_historical_memories(
    session: AsyncSession,
    user_id: str,
    game_id: str,
    game_type: str,
    memories: List[dict],
) -> List[int]:
    """
    保存游戏中期记忆

    Args:
        session: 数据库会话
        user_id: 用户 ID
        game_id: 游戏 ID
        game_type: 游戏类型
        memories: 记忆列表，每个元素包含 memory, importance, game_type(可选)

    Returns:
        插入记录的 id 列表
    """
    objs = []
    for mem in memories:
        obj = GameHistoricalMemory(
            user_id=user_id,
            game_id=game_id,
            game_type=mem.get("game_type", game_type),
            memory=mem["memory"],
            importance=mem.get("importance", 5),
            is_reflected=False,
        )
        objs.append(obj)

    session.add_all(objs)
    await session.flush()

    saved_ids = []
    for obj in objs:
        await session.refresh(obj)
        saved_ids.append(obj.id)

    await session.commit()
    return saved_ids


async def get_game_historical_memories(
    session: AsyncSession,
    user_id: str,
    game_id: str,
    unreflected_only: bool = False,
) -> List[dict]:
    """
    按 game_id + user_id 查询中期记忆

    Args:
        session: 数据库会话
        user_id: 用户 ID
        game_id: 游戏 ID
        unreflected_only: 是否只返回未反思记忆

    Returns:
        记忆字典列表
    """
    query = (
        select(GameHistoricalMemory)
        .where(GameHistoricalMemory.user_id == user_id)
        .where(GameHistoricalMemory.game_id == game_id)
    )
    if unreflected_only:
        query = query.where(GameHistoricalMemory.is_reflected == False)
    query = query.order_by(GameHistoricalMemory.created_at.asc())

    result = await session.execute(query)
    records = result.scalars().all()
    return [r.to_dict() for r in records]


# ===== 长期记忆 CRUD =====


async def save_game_long_term_memories(
    session: AsyncSession,
    user_id: str,
    memories: List[dict],
) -> List[int]:
    """
    保存游戏长期记忆

    Args:
        session: 数据库会话
        user_id: 用户 ID
        memories: 记忆列表，每个元素包含 memory, importance, repeat_count

    Returns:
        插入记录的 id 列表
    """
    objs = []
    for mem in memories:
        obj = GameLongTermMemory(
            user_id=user_id,
            memory=mem["memory"],
            importance=mem.get("importance", 5),
            repeat_count=mem.get("repeat_count", 1),
        )
        objs.append(obj)

    session.add_all(objs)
    await session.flush()

    saved_ids = []
    for obj in objs:
        await session.refresh(obj)
        saved_ids.append(obj.id)

    await session.commit()
    return saved_ids


async def get_game_long_term_memories(
    session: AsyncSession,
    user_id: str,
) -> List[dict]:
    """
    按 user_id 查询长期记忆（跨游戏）

    Args:
        session: 数据库会话
        user_id: 用户 ID

    Returns:
        记忆字典列表
    """
    query = (
        select(GameLongTermMemory)
        .where(GameLongTermMemory.user_id == user_id)
        .order_by(GameLongTermMemory.created_at.asc())
    )
    result = await session.execute(query)
    records = result.scalars().all()
    return [r.to_dict() for r in records]


async def update_game_long_term_repeat_count(
    session: AsyncSession,
    long_term_id: int,
    add_count: int,
) -> None:
    """
    累加长期记忆 repeat_count

    Args:
        session: 数据库会话
        long_term_id: 长期记忆 ID
        add_count: 要累加的次数
    """
    await session.execute(
        update(GameLongTermMemory)
        .where(GameLongTermMemory.id == long_term_id)
        .values(
            repeat_count=GameLongTermMemory.repeat_count + add_count,
            updated_at=datetime.now(),
        )
    )
    await session.commit()


# ===== 三层全量查询 =====


async def get_all_game_memory(
    session: AsyncSession,
    user_id: str,
) -> dict:
    """
    三层全量查询：事件（所有游戏）、中期记忆（所有游戏）、长期记忆

    Args:
        session: 数据库会话
        user_id: 用户 ID

    Returns:
        包含 events, historical_memories, long_term_memories 三个列表的字典
    """
    # 事件
    ev_result = await session.execute(
        select(GameEventLog)
        .where(GameEventLog.user_id == user_id)
        .order_by(GameEventLog.created_at.desc())
    )
    events = [r.to_dict() for r in ev_result.scalars().all()]

    # 中期记忆
    hm_result = await session.execute(
        select(GameHistoricalMemory)
        .where(GameHistoricalMemory.user_id == user_id)
        .order_by(GameHistoricalMemory.created_at.desc())
    )
    historical = [r.to_dict() for r in hm_result.scalars().all()]

    # 长期记忆
    lt_result = await session.execute(
        select(GameLongTermMemory)
        .where(GameLongTermMemory.user_id == user_id)
        .order_by(GameLongTermMemory.created_at.desc())
    )
    long_term = [r.to_dict() for r in lt_result.scalars().all()]

    return {
        "events": events,
        "historical_memories": historical,
        "long_term_memories": long_term,
    }


# ===== 蒸馏逻辑（短期 -> 中期） =====


GAME_DISTILLATION_PROMPT = """你是一个游戏行为分析专家。以下是一系列游戏事件记录，请从中提取有价值的行为模式、玩家偏好和关键事件总结：
- 识别玩家的游戏行为模式（如偏好游戏类型、擅长/薄弱环节）
- 提取关键游戏成就和失败
- 归纳玩家的游戏习惯和偏好

请输出一个 JSON 对象，格式为 {{"memories": [...]}}，memories 是数组（可以为空），每个元素格式：
{{"memory": "一句话描述记忆内容", "importance": 1到10的整数}}"""


async def distill_game_events(
    session: AsyncSession,
    user_id: str,
    game_id: str,
) -> None:
    """
    蒸馏游戏事件（短期 -> 中期）

    当同一 game_id+user_id 未蒸馏事件 >= GAME_EVENT_DISTILL_THRESHOLD(50) 条时：
    1. 排除最新 GAME_EVENT_KEEP_RECENT(30) 条
    2. 取剩余未蒸馏事件发送给 GPT 生成总结
    3. 写入 game_historical_memory
    4. 源事件标记 is_distilled=True

    Args:
        session: 数据库会话
        user_id: 用户 ID
        game_id: 游戏 ID
    """
    # 1. 查询所有未蒸馏事件
    result = await session.execute(
        select(GameEventLog)
        .where(GameEventLog.user_id == user_id)
        .where(GameEventLog.game_id == game_id)
        .where(GameEventLog.is_distilled == False)
        .order_by(GameEventLog.created_at.asc())
    )
    all_undistilled = list(result.scalars().all())

    # 2. 检查阈值
    if len(all_undistilled) < GAME_EVENT_DISTILL_THRESHOLD:
        return

    # 3. 排除最新 GAME_EVENT_KEEP_RECENT 条，取剩余待蒸馏事件
    to_distill = all_undistilled[:-GAME_EVENT_KEEP_RECENT]
    to_distill_ids = [r.id for r in to_distill]

    if not to_distill:
        return

    # 4. 获取游戏类型（取第一条的 game_type）
    game_type = to_distill[0].game_type

    # 5. 构建 GPT 消息
    events_text = "\n".join(
        f"- [{r.event_type}] game_session={r.game_session_id}, data={json.dumps(r.event_data, ensure_ascii=False)}"
        for r in to_distill
    )
    messages = [
        {"role": "system", "content": GAME_DISTILLATION_PROMPT},
        {"role": "user", "content": f"游戏类型: {game_type}\n\n事件记录:\n{events_text}"},
    ]

    # 6. 调用 GPT 蒸馏
    raw, _ = await async_gpt.get_json_completion(messages, model="gpt-4o-mini")
    if not raw:
        return
    data = json.loads(raw)
    memories = data.get("memories", [])

    # 7. 写入中期记忆
    if memories:
        for mem in memories:
            obj = GameHistoricalMemory(
                user_id=user_id,
                game_id=game_id,
                game_type=game_type,
                memory=mem["memory"],
                importance=mem.get("importance", 5),
                is_reflected=False,
            )
            session.add(obj)
        await session.flush()

    # 8. 标记源事件 is_distilled=True
    await session.execute(
        update(GameEventLog)
        .where(GameEventLog.id.in_(to_distill_ids))
        .values(is_distilled=True)
    )
    await session.commit()


# ===== 反思逻辑（中期 -> 长期） =====


GAME_REFLECTION_PROMPT = """你是一个记忆分析专家。请对比以下"历史记忆"（游戏行为的中期记忆）和"长期记忆"（已有的跨游戏持久记忆），判断哪些历史记忆与长期记忆重复，哪些是全新的。

## 历史记忆（待处理）
{historical_memories}

## 长期记忆（已有）
{long_term_memories}

## 任务
1. 对于与某条长期记忆含义相同或高度相似的历史记忆，归入 duplicates（重复）
2. 对于全新的、长期记忆中不存在的历史记忆，归入 new_memories（新增）
3. 重复记忆的 add_repeat_count = 重复历史记忆的数量

请以 JSON 格式输出：
```json
{{
    "duplicates": [
        {{"historical_id_list": [1, 3, 7], "long_term_id": 2, "add_repeat_count": 3}}
    ],
    "new_memories": [
        {{"memory": "记忆内容", "importance": 5, "repeat_count": 1}}
    ]
}}
```

注意：
- 每条历史记忆必须且只能归入 duplicates 或 new_memories 其中之一
- 如果没有长期记忆，则所有历史记忆都是 new_memories
- importance 范围 1-10
"""


async def reflect_game_memory() -> None:
    """
    反思游戏记忆（中期 -> 长期）

    查询所有有未反思历史记忆的 DISTINCT user_id，
    串行遍历每组，对比历史记忆与长期记忆，合并重复、插入新增。
    每组使用独立 DB session，单组失败不影响其他组。
    """
    import core.database

    # 1. 查询所有有未反思历史记忆的 DISTINCT user_id
    async with core.database.AsyncSessionLocal() as session:
        result = await session.execute(
            select(distinct(GameHistoricalMemory.user_id))
            .where(GameHistoricalMemory.is_reflected == False)
        )
        user_ids = [row[0] for row in result.fetchall()]

    if not user_ids:
        logger.info("游戏反思：没有需要处理的未反思历史记忆")
        return

    logger.info(f"游戏反思：共 {len(user_ids)} 个用户待处理")

    # 2. 串行遍历每个用户
    for user_id in user_ids:
        try:
            await _process_game_reflection(user_id)
        except Exception:
            logger.error(
                f"游戏反思：处理 user_id={user_id} 失败\n"
                f"{traceback.format_exc()}"
            )


async def _process_game_reflection(user_id: str) -> None:
    """
    处理单个用户的游戏记忆反思流程。

    使用独立 DB session：
    1. 获取未反思的中期记忆
    2. 获取全部长期记忆
    3. GPT 对比
    4. 处理重复（更新 repeat_count）
    5. 处理新增（插入长期记忆）
    6. 标记中期记忆为已反思
    """
    import core.database

    async with core.database.AsyncSessionLocal() as session:
        # 1. 获取未反思的中期记忆（跨所有游戏）
        hm_result = await session.execute(
            select(GameHistoricalMemory)
            .where(GameHistoricalMemory.user_id == user_id)
            .where(GameHistoricalMemory.is_reflected == False)
            .order_by(GameHistoricalMemory.created_at.asc())
        )
        historical_records = list(hm_result.scalars().all())
        if not historical_records:
            return

        historical_memories = [r.to_dict() for r in historical_records]
        historical_ids = [r.id for r in historical_records]

        # 2. 获取全部长期记忆
        lt_result = await session.execute(
            select(GameLongTermMemory)
            .where(GameLongTermMemory.user_id == user_id)
            .order_by(GameLongTermMemory.created_at.asc())
        )
        long_term_memories = [r.to_dict() for r in lt_result.scalars().all()]

        # 3. 构建 prompt 发送给 GPT
        historical_text = "\n".join(
            f"- [ID={m.get('id', '?')}] {m.get('memory', '')}（重要性：{m.get('importance', 5)}）"
            for m in historical_memories
        )
        long_term_text = "\n".join(
            f"- [ID={m.get('id', '?')}] {m.get('memory', '')}（重要性：{m.get('importance', 5)}，"
            f"出现{m.get('repeat_count', 1)}次）"
            for m in long_term_memories
        ) if long_term_memories else "（无）"

        prompt = GAME_REFLECTION_PROMPT.format(
            historical_memories=historical_text,
            long_term_memories=long_term_text,
        )
        messages = [{"role": "user", "content": prompt}]

        raw, _ = await async_gpt.get_json_completion(messages, model="gpt-4o-mini")
        gpt_result = json.loads(raw)

        # 4. 处理重复：累加长期记忆的 repeat_count
        duplicates = gpt_result.get("duplicates", [])
        for dup in duplicates:
            long_term_id = dup["long_term_id"]
            add_count = dup["add_repeat_count"]
            await session.execute(
                update(GameLongTermMemory)
                .where(GameLongTermMemory.id == long_term_id)
                .values(
                    repeat_count=GameLongTermMemory.repeat_count + add_count,
                    updated_at=datetime.now(),
                )
            )

        # 5. 处理新增：插入长期记忆
        new_memories = gpt_result.get("new_memories", [])
        for mem in new_memories:
            obj = GameLongTermMemory(
                user_id=user_id,
                memory=mem["memory"],
                importance=mem.get("importance", 5),
                repeat_count=mem.get("repeat_count", 1),
            )
            session.add(obj)

        # 6. 标记中期记忆为已反思
        if historical_ids:
            await session.execute(
                update(GameHistoricalMemory)
                .where(GameHistoricalMemory.id.in_(historical_ids))
                .values(is_reflected=True)
            )

        await session.commit()
