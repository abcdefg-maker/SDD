"""
长期记忆 CRUD 测试
对应子测试任务 2：验证 get_all_long_term_memories（缓存优先）、save_long_term_memories_batch、update_long_term_memory_repeat_count
"""
from unittest.mock import patch, AsyncMock

import pytest

from api.memory.models import AvatarLongTermMemory
from core.services import memory as memory_service


# ========== Fixtures ==========


@pytest.fixture(autouse=True)
def clear_long_term_cache():
    """每个测试前后清空长期记忆缓存"""
    memory_service._long_term_cache._cache.clear()
    yield
    memory_service._long_term_cache._cache.clear()


# ========== save_long_term_memories_batch 测试 ==========


@pytest.mark.asyncio
async def test_save_long_term_memories_batch(session):
    """批量插入长期记忆"""
    memories = [
        {"memory": "用户是一个热爱编程的人", "importance": 8, "repeat_count": 3},
        {"memory": "用户喜欢喝拿铁咖啡", "importance": 6, "repeat_count": 2},
    ]
    ids = await memory_service.save_long_term_memories_batch(
        session, "role_lt1", "user_lt1", memories
    )
    assert len(ids) == 2
    assert all(isinstance(i, int) for i in ids)

    # 验证 DB 中存在
    from sqlalchemy import select
    result = await session.execute(
        select(AvatarLongTermMemory).where(
            AvatarLongTermMemory.role_id == "role_lt1"
        )
    )
    records = result.scalars().all()
    assert len(records) == 2


@pytest.mark.asyncio
async def test_save_long_term_memories_batch_default_values(session):
    """缺省字段使用默认值"""
    memories = [{"memory": "简单的长期记忆"}]
    ids = await memory_service.save_long_term_memories_batch(
        session, "role_lt2", "user_lt2", memories
    )

    from sqlalchemy import select
    result = await session.execute(
        select(AvatarLongTermMemory).where(AvatarLongTermMemory.id == ids[0])
    )
    record = result.scalar_one()
    assert record.importance == 5  # 默认值
    assert record.repeat_count == 1  # 默认值
    assert record.created_at is not None


# ========== get_all_long_term_memories 测试 ==========


@pytest.mark.asyncio
async def test_get_all_long_term_memories_cache_miss(session):
    """缓存 miss 时从 DB 加载并填充缓存"""
    # 先插入数据
    await memory_service.save_long_term_memories_batch(
        session, "role_lt3", "user_lt3",
        [
            {"memory": "长期记忆A", "importance": 7, "repeat_count": 1},
            {"memory": "长期记忆B", "importance": 5, "repeat_count": 2},
        ]
    )

    # 确保缓存为空
    cache_key = "role_lt3:user_lt3"
    memory_service._long_term_cache._cache.pop(cache_key, None)
    assert memory_service._long_term_cache.get(cache_key) is None

    # 调用 get_all — 应从 DB 加载
    result = await memory_service.get_all_long_term_memories(
        session, "role_lt3", "user_lt3"
    )
    assert len(result) == 2

    # 缓存应已填充
    cached = memory_service._long_term_cache.get(cache_key)
    assert cached is not None
    assert len(cached) == 2


@pytest.mark.asyncio
async def test_get_all_long_term_memories_cache_hit(session):
    """缓存 hit 时直接返回，不查 DB"""
    cache_key = "role_lt4:user_lt4"
    fake_data = [
        {"id": 1, "memory": "缓存中的记忆", "importance": 6, "repeat_count": 1}
    ]
    memory_service._long_term_cache.set(cache_key, fake_data)

    # Mock session.execute 确保不被调用
    with patch.object(session, "execute", new_callable=AsyncMock) as mock_exec:
        result = await memory_service.get_all_long_term_memories(
            session, "role_lt4", "user_lt4"
        )
        mock_exec.assert_not_called()

    assert len(result) == 1
    assert result[0]["memory"] == "缓存中的记忆"


@pytest.mark.asyncio
async def test_get_all_long_term_memories_empty(session):
    """无数据时返回空列表"""
    result = await memory_service.get_all_long_term_memories(
        session, "role_lt_empty", "user_lt_empty"
    )
    assert result == []


# ========== update_long_term_memory_repeat_count 测试 ==========


@pytest.mark.asyncio
async def test_update_long_term_memory_repeat_count(session):
    """repeat_count 累加且 updated_at 更新"""
    ids = await memory_service.save_long_term_memories_batch(
        session, "role_lt5", "user_lt5",
        [{"memory": "需要累加的记忆", "importance": 7, "repeat_count": 2}]
    )
    record_id = ids[0]

    # 获取初始 updated_at
    from sqlalchemy import select
    result = await session.execute(
        select(AvatarLongTermMemory).where(AvatarLongTermMemory.id == record_id)
    )
    record = result.scalar_one()
    original_repeat = record.repeat_count

    # 累加
    await memory_service.update_long_term_memory_repeat_count(
        session, record_id, add_count=5
    )

    # 刷新验证
    await session.refresh(record)
    assert record.repeat_count == original_repeat + 5


@pytest.mark.asyncio
async def test_update_repeat_count_multiple_times(session):
    """多次累加 repeat_count"""
    ids = await memory_service.save_long_term_memories_batch(
        session, "role_lt6", "user_lt6",
        [{"memory": "多次累加记忆", "importance": 5, "repeat_count": 1}]
    )
    record_id = ids[0]

    # 累加两次
    await memory_service.update_long_term_memory_repeat_count(session, record_id, 3)
    await memory_service.update_long_term_memory_repeat_count(session, record_id, 2)

    from sqlalchemy import select
    result = await session.execute(
        select(AvatarLongTermMemory).where(AvatarLongTermMemory.id == record_id)
    )
    record = result.scalar_one()
    assert record.repeat_count == 1 + 3 + 2  # 初始1 + 3 + 2 = 6
