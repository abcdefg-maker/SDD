"""
分身记忆服务 — 三层时间蒸馏架构
负责历史记忆（中期）和长期记忆的 CRUD + 缓存管理
"""
from datetime import datetime
from typing import List, Optional

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from api.memory.models import AvatarHistoricalMemory, AvatarLongTermMemory


# ===== 缓存类 =====
# 注意：当前缓存为纯内存 dict，无 TTL，多实例部署时需改用分布式缓存


class HistoricalMemoryCache:
    """历史记忆缓存（未反思的中期记忆），key = role_id:user_id，无 TTL"""

    def __init__(self):
        self._cache: dict[str, List[dict]] = {}

    def get(self, key: str) -> Optional[List[dict]]:
        return self._cache.get(key)

    def set(self, key: str, memories: List[dict]):
        self._cache[key] = memories

    def extend(self, key: str, new_memories: List[dict]):
        if key not in self._cache:
            return
        self._cache[key].extend(new_memories)

    def invalidate(self, key: str):
        self._cache.pop(key, None)


class LongTermMemoryCache:
    """长期记忆缓存（全部长期记忆），key = role_id:user_id，无 TTL"""

    def __init__(self):
        self._cache: dict[str, List[dict]] = {}

    def get(self, key: str) -> Optional[List[dict]]:
        return self._cache.get(key)

    def set(self, key: str, memories: List[dict]):
        self._cache[key] = memories

    def invalidate(self, key: str):
        self._cache.pop(key, None)


# 全局缓存实例
_historical_cache = HistoricalMemoryCache()
_long_term_cache = LongTermMemoryCache()


# ===== 历史记忆（中期记忆）CRUD =====


async def save_historical_memories_batch(
    session: AsyncSession,
    role_id: str,
    user_id: str,
    memories: List[dict],
) -> List[int]:
    """
    批量插入历史记忆（中期记忆），并自动 extend 缓存。

    Args:
        session: 数据库会话
        role_id: 分身 ID
        user_id: 用户 ID
        memories: [{"memory": str, "importance": int, "repeat_count": int}, ...]

    Returns:
        插入记录的 id 列表
    """
    saved_ids: List[int] = []
    saved_dicts: List[dict] = []
    saved_objs = []

    for mem in memories:
        obj = AvatarHistoricalMemory(
            role_id=role_id,
            user_id=user_id,
            memory=mem["memory"],
            importance=mem.get("importance", 5),
            repeat_count=mem.get("repeat_count", 1),
        )
        session.add(obj)
        saved_objs.append(obj)

    await session.flush()

    for obj in saved_objs:
        await session.refresh(obj)
        saved_ids.append(obj.id)
        saved_dicts.append(obj.to_dict())

    await session.commit()

    # 自动 extend 缓存
    cache_key = f"{role_id}:{user_id}"
    if _historical_cache.get(cache_key) is not None:
        _historical_cache.extend(cache_key, saved_dicts)
    else:
        _historical_cache.set(cache_key, saved_dicts)

    return saved_ids


async def get_unreflected_historical_memories(
    session: AsyncSession,
    role_id: str,
    user_id: str,
) -> List[dict]:
    """
    获取所有未反思的历史记忆（is_reflected=False）。

    Args:
        session: 数据库会话
        role_id: 分身 ID
        user_id: 用户 ID

    Returns:
        记忆字典列表
    """
    query = (
        select(AvatarHistoricalMemory)
        .where(AvatarHistoricalMemory.role_id == role_id)
        .where(AvatarHistoricalMemory.user_id == user_id)
        .where(AvatarHistoricalMemory.is_reflected == False)
        .order_by(AvatarHistoricalMemory.created_at.asc())
    )
    result = await session.execute(query)
    records = result.scalars().all()
    return [r.to_dict() for r in records]


async def mark_historical_memories_reflected(
    session: AsyncSession,
    ids: List[int],
) -> None:
    """
    批量标记历史记忆为已反思（is_reflected=True）。

    Args:
        session: 数据库会话
        ids: 要标记的记忆 ID 列表
    """
    if not ids:
        return

    await session.execute(
        update(AvatarHistoricalMemory)
        .where(AvatarHistoricalMemory.id.in_(ids))
        .values(is_reflected=True)
    )
    await session.commit()


# ===== 长期记忆 CRUD =====


async def save_long_term_memories_batch(
    session: AsyncSession,
    role_id: str,
    user_id: str,
    memories: List[dict],
) -> List[int]:
    """
    批量插入长期记忆。

    Args:
        session: 数据库会话
        role_id: 分身 ID
        user_id: 用户 ID
        memories: [{"memory": str, "importance": int, "repeat_count": int}, ...]

    Returns:
        插入记录的 id 列表
    """
    saved_ids: List[int] = []
    saved_objs = []

    for mem in memories:
        obj = AvatarLongTermMemory(
            role_id=role_id,
            user_id=user_id,
            memory=mem["memory"],
            importance=mem.get("importance", 5),
            repeat_count=mem.get("repeat_count", 1),
        )
        session.add(obj)
        saved_objs.append(obj)

    await session.flush()

    for obj in saved_objs:
        await session.refresh(obj)
        saved_ids.append(obj.id)

    await session.commit()
    return saved_ids


async def get_all_long_term_memories(
    session: AsyncSession,
    role_id: str,
    user_id: str,
) -> List[dict]:
    """
    获取全部长期记忆（缓存优先，miss 则从 DB 加载并填充缓存）。

    Args:
        session: 数据库会话
        role_id: 分身 ID
        user_id: 用户 ID

    Returns:
        记忆字典列表
    """
    cache_key = f"{role_id}:{user_id}"

    # 缓存优先
    cached = _long_term_cache.get(cache_key)
    if cached is not None:
        return cached

    # 缓存 miss，从 DB 加载
    query = (
        select(AvatarLongTermMemory)
        .where(AvatarLongTermMemory.role_id == role_id)
        .where(AvatarLongTermMemory.user_id == user_id)
        .order_by(AvatarLongTermMemory.created_at.asc())
    )
    result = await session.execute(query)
    records = result.scalars().all()
    data = [r.to_dict() for r in records]

    # 填充缓存
    _long_term_cache.set(cache_key, data)

    return data


async def update_long_term_memory_repeat_count(
    session: AsyncSession,
    long_term_id: int,
    add_count: int,
) -> None:
    """
    累加长期记忆的 repeat_count，同时更新 updated_at。

    Args:
        session: 数据库会话
        long_term_id: 长期记忆 ID
        add_count: 要累加的次数
    """
    await session.execute(
        update(AvatarLongTermMemory)
        .where(AvatarLongTermMemory.id == long_term_id)
        .values(
            repeat_count=AvatarLongTermMemory.repeat_count + add_count,
            updated_at=datetime.now(),
        )
    )
    await session.commit()
