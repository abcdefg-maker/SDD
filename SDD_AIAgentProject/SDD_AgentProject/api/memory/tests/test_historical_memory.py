"""
历史记忆（中期记忆）CRUD 测试
对应子测试任务 1：验证 save_historical_memories_batch、get_unreflected_historical_memories、mark_historical_memories_reflected
"""
from unittest.mock import patch, AsyncMock, MagicMock

import pytest

from api.memory.models import AvatarHistoricalMemory
from core.services import memory as memory_service


# ========== Fixtures ==========


@pytest.fixture(autouse=True)
def clear_historical_cache():
    """每个测试前后清空历史记忆缓存"""
    memory_service._historical_cache._cache.clear()
    yield
    memory_service._historical_cache._cache.clear()


# ========== save_historical_memories_batch 测试 ==========


@pytest.mark.asyncio
async def test_save_historical_memories_batch(session):
    """批量插入历史记忆，含 importance 和 repeat_count"""
    memories = [
        {"memory": "用户喜欢喝咖啡", "importance": 7, "repeat_count": 2},
        {"memory": "用户住在北京", "importance": 5, "repeat_count": 1},
        {"memory": "用户是程序员", "importance": 8, "repeat_count": 3},
    ]
    ids = await memory_service.save_historical_memories_batch(
        session, "role_hm1", "user_hm1", memories
    )
    assert len(ids) == 3
    assert all(isinstance(i, int) for i in ids)


@pytest.mark.asyncio
async def test_save_historical_memories_batch_default_values(session):
    """批量插入时缺省 importance 和 repeat_count 使用默认值"""
    memories = [
        {"memory": "一条简单记忆"},
    ]
    ids = await memory_service.save_historical_memories_batch(
        session, "role_hm2", "user_hm2", memories
    )
    assert len(ids) == 1

    # 从 DB 验证默认值
    from sqlalchemy import select
    result = await session.execute(
        select(AvatarHistoricalMemory).where(AvatarHistoricalMemory.id == ids[0])
    )
    record = result.scalar_one()
    assert record.importance == 5  # 默认值
    assert record.repeat_count == 1  # 默认值
    assert record.is_reflected is False


@pytest.mark.asyncio
async def test_save_historical_memories_batch_extends_cache(session):
    """批量插入后，缓存自动 extend"""
    cache_key = "role_hm3:user_hm3"

    # 预设缓存为空列表（模拟已加载过）
    memory_service._historical_cache.set(cache_key, [])

    memories = [
        {"memory": "缓存测试记忆1", "importance": 6, "repeat_count": 1},
        {"memory": "缓存测试记忆2", "importance": 4, "repeat_count": 2},
    ]
    await memory_service.save_historical_memories_batch(
        session, "role_hm3", "user_hm3", memories
    )

    cached = memory_service._historical_cache.get(cache_key)
    assert cached is not None
    assert len(cached) == 2


# ========== get_unreflected_historical_memories 测试 ==========


@pytest.mark.asyncio
async def test_get_unreflected_historical_memories(session):
    """只返回 is_reflected=False 的记录"""
    # 插入 3 条，其中 1 条标记为已反思
    memories = [
        {"memory": "未反思1", "importance": 5, "repeat_count": 1},
        {"memory": "未反思2", "importance": 6, "repeat_count": 1},
        {"memory": "未反思3", "importance": 7, "repeat_count": 1},
    ]
    ids = await memory_service.save_historical_memories_batch(
        session, "role_hm4", "user_hm4", memories
    )

    # 标记第 3 条为已反思
    await memory_service.mark_historical_memories_reflected(session, [ids[2]])

    # 查询未反思记录
    unreflected = await memory_service.get_unreflected_historical_memories(
        session, "role_hm4", "user_hm4"
    )
    assert len(unreflected) == 2
    memory_texts = [m["memory"] for m in unreflected]
    assert "未反思1" in memory_texts
    assert "未反思2" in memory_texts
    assert "未反思3" not in memory_texts


@pytest.mark.asyncio
async def test_get_unreflected_historical_memories_isolation(session):
    """按 role_id + user_id 隔离，不同用户/角色的记忆互不干扰"""
    await memory_service.save_historical_memories_batch(
        session, "role_iso1", "user_iso1",
        [{"memory": "用户1的记忆", "importance": 5, "repeat_count": 1}]
    )
    await memory_service.save_historical_memories_batch(
        session, "role_iso1", "user_iso2",
        [{"memory": "用户2的记忆", "importance": 5, "repeat_count": 1}]
    )
    await memory_service.save_historical_memories_batch(
        session, "role_iso2", "user_iso1",
        [{"memory": "角色2的记忆", "importance": 5, "repeat_count": 1}]
    )

    # 查询 role_iso1 + user_iso1
    result = await memory_service.get_unreflected_historical_memories(
        session, "role_iso1", "user_iso1"
    )
    assert len(result) == 1
    assert result[0]["memory"] == "用户1的记忆"


# ========== mark_historical_memories_reflected 测试 ==========


@pytest.mark.asyncio
async def test_mark_historical_memories_reflected(session):
    """批量标记 is_reflected=True"""
    memories = [
        {"memory": f"待标记{i}", "importance": 5, "repeat_count": 1}
        for i in range(5)
    ]
    ids = await memory_service.save_historical_memories_batch(
        session, "role_hm5", "user_hm5", memories
    )

    # 标记前 3 条
    await memory_service.mark_historical_memories_reflected(session, ids[:3])

    # 验证
    from sqlalchemy import select
    result = await session.execute(
        select(AvatarHistoricalMemory).where(
            AvatarHistoricalMemory.role_id == "role_hm5"
        )
    )
    all_records = result.scalars().all()
    reflected_count = sum(1 for r in all_records if r.is_reflected is True)
    unreflected_count = sum(1 for r in all_records if r.is_reflected is False)
    assert reflected_count == 3
    assert unreflected_count == 2


@pytest.mark.asyncio
async def test_mark_empty_list_no_error(session):
    """标记空列表不报错"""
    # 不应抛异常
    await memory_service.mark_historical_memories_reflected(session, [])
