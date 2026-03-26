"""
每日反思流程测试
对应子测试任务 5：验证 run_daily_reflection 重复记忆合并、新记忆插入、历史记忆标记、缓存处理、多组串行
"""
import json
from unittest.mock import patch, AsyncMock, MagicMock

import pytest

from api.memory.models import AvatarHistoricalMemory, AvatarLongTermMemory
from api.reflection import service as reflection_service
from core.services import memory as memory_service


# ========== Fixtures ==========


@pytest.fixture(autouse=True)
def clear_memory_caches():
    """每个测试前后清空记忆缓存"""
    memory_service._historical_cache._cache.clear()
    memory_service._long_term_cache._cache.clear()
    yield
    memory_service._historical_cache._cache.clear()
    memory_service._long_term_cache._cache.clear()


async def _insert_historical_memories(session, role_id, user_id, memories_data):
    """辅助函数：直接插入历史记忆记录"""
    ids = []
    for mem in memories_data:
        record = AvatarHistoricalMemory(
            role_id=role_id,
            user_id=user_id,
            memory=mem["memory"],
            importance=mem.get("importance", 5),
            repeat_count=mem.get("repeat_count", 1),
            is_reflected=False,
        )
        session.add(record)
    await session.commit()

    # 获取刚插入的 IDs
    from sqlalchemy import select
    result = await session.execute(
        select(AvatarHistoricalMemory).where(
            AvatarHistoricalMemory.role_id == role_id,
            AvatarHistoricalMemory.user_id == user_id,
            AvatarHistoricalMemory.is_reflected == False,
        )
    )
    records = result.scalars().all()
    return [r.id for r in records]


async def _insert_long_term_memories(session, role_id, user_id, memories_data):
    """辅助函数：直接插入长期记忆记录"""
    ids = []
    for mem in memories_data:
        record = AvatarLongTermMemory(
            role_id=role_id,
            user_id=user_id,
            memory=mem["memory"],
            importance=mem.get("importance", 5),
            repeat_count=mem.get("repeat_count", 1),
        )
        session.add(record)
    await session.commit()

    from sqlalchemy import select
    result = await session.execute(
        select(AvatarLongTermMemory).where(
            AvatarLongTermMemory.role_id == role_id,
            AvatarLongTermMemory.user_id == user_id,
        )
    )
    records = result.scalars().all()
    return [r.id for r in records]


# ========== 重复记忆合并 ==========


@pytest.mark.asyncio
async def test_daily_reflection_merge_duplicates(session):
    """重复记忆合并：长期记忆的 repeat_count 正确累加"""
    role_id, user_id = "role_dr1", "user_dr1"

    # 1. 插入已有长期记忆
    lt_ids = await _insert_long_term_memories(session, role_id, user_id, [
        {"memory": "用户喜欢喝咖啡", "importance": 7, "repeat_count": 3},
    ])

    # 2. 插入未反思的历史记忆（与长期记忆重复）
    hm_ids = await _insert_historical_memories(session, role_id, user_id, [
        {"memory": "用户喜欢喝咖啡，特别是拿铁", "importance": 6, "repeat_count": 2},
    ])

    # 3. Mock GPT 返回重复判定
    gpt_result = {
        "duplicates": [
            {"historical_id_list": hm_ids, "long_term_id": lt_ids[0], "add_repeat_count": 2}
        ],
        "new_memories": [],
    }

    async def mock_get_json(messages, model=None):
        return (json.dumps(gpt_result), None)

    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("api.reflection.service.async_gpt.get_json_completion", side_effect=mock_get_json), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        await reflection_service.run_daily_reflection()

    # 验证：长期记忆 repeat_count 累加
    from sqlalchemy import select
    result = await session.execute(
        select(AvatarLongTermMemory).where(AvatarLongTermMemory.id == lt_ids[0])
    )
    lt_record = result.scalar_one()
    assert lt_record.repeat_count == 3 + 2  # 原始3 + 累加2


# ========== 新记忆插入 ==========


@pytest.mark.asyncio
async def test_daily_reflection_insert_new(session):
    """新记忆插入到长期记忆表"""
    role_id, user_id = "role_dr2", "user_dr2"

    # 插入未反思的历史记忆
    hm_ids = await _insert_historical_memories(session, role_id, user_id, [
        {"memory": "用户养了一只金毛犬", "importance": 6, "repeat_count": 1},
    ])

    # Mock GPT 返回：全部为新记忆
    gpt_result = {
        "duplicates": [],
        "new_memories": [
            {"memory": "用户养了一只金毛犬", "importance": 6, "repeat_count": 1},
        ],
    }

    async def mock_get_json(messages, model=None):
        return (json.dumps(gpt_result), None)

    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("api.reflection.service.async_gpt.get_json_completion", side_effect=mock_get_json), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        await reflection_service.run_daily_reflection()

    # 验证：长期记忆表有新记录
    from sqlalchemy import select
    result = await session.execute(
        select(AvatarLongTermMemory).where(
            AvatarLongTermMemory.role_id == role_id,
            AvatarLongTermMemory.user_id == user_id,
        )
    )
    lt_records = result.scalars().all()
    assert len(lt_records) == 1
    assert lt_records[0].memory == "用户养了一只金毛犬"


# ========== 历史记忆标记 is_reflected ==========


@pytest.mark.asyncio
async def test_daily_reflection_marks_reflected(session):
    """反思后，处理过的历史记忆标记为 is_reflected=True"""
    role_id, user_id = "role_dr3", "user_dr3"

    hm_ids = await _insert_historical_memories(session, role_id, user_id, [
        {"memory": "记忆1", "importance": 5, "repeat_count": 1},
        {"memory": "记忆2", "importance": 6, "repeat_count": 1},
    ])

    gpt_result = {
        "duplicates": [],
        "new_memories": [
            {"memory": "记忆1合并版", "importance": 5, "repeat_count": 1},
        ],
    }

    async def mock_get_json(messages, model=None):
        return (json.dumps(gpt_result), None)

    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("api.reflection.service.async_gpt.get_json_completion", side_effect=mock_get_json), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        await reflection_service.run_daily_reflection()

    # 验证：所有历史记忆已标记 is_reflected=True
    from sqlalchemy import select
    result = await session.execute(
        select(AvatarHistoricalMemory).where(
            AvatarHistoricalMemory.role_id == role_id,
            AvatarHistoricalMemory.user_id == user_id,
        )
    )
    all_hm = result.scalars().all()
    assert all(r.is_reflected is True for r in all_hm)


# ========== 缓存处理 ==========


@pytest.mark.asyncio
async def test_daily_reflection_cache_handling(session):
    """反思后历史记忆缓存清空、长期记忆缓存重载"""
    role_id, user_id = "role_dr4", "user_dr4"
    cache_key = f"{role_id}:{user_id}"

    # 预设缓存
    memory_service._historical_cache.set(cache_key, [{"memory": "旧缓存"}])
    memory_service._long_term_cache.set(cache_key, [{"memory": "旧长期缓存"}])

    hm_ids = await _insert_historical_memories(session, role_id, user_id, [
        {"memory": "新记忆", "importance": 5, "repeat_count": 1},
    ])

    gpt_result = {
        "duplicates": [],
        "new_memories": [{"memory": "新长期记忆", "importance": 5, "repeat_count": 1}],
    }

    async def mock_get_json(messages, model=None):
        return (json.dumps(gpt_result), None)

    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("api.reflection.service.async_gpt.get_json_completion", side_effect=mock_get_json), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        await reflection_service.run_daily_reflection()

    # 历史记忆缓存应被清空（invalidate）
    assert memory_service._historical_cache.get(cache_key) is None

    # 长期记忆缓存应被重载（invalidate 后下次访问从 DB 加载）
    # 由于 invalidate 清空了缓存，get 应返回 None
    assert memory_service._long_term_cache.get(cache_key) is None


# ========== 多组串行处理 ==========


@pytest.mark.asyncio
async def test_daily_reflection_multi_group(session):
    """多组 role_id+user_id 串行处理"""
    # 组 1
    await _insert_historical_memories(session, "role_mg1", "user_mg1", [
        {"memory": "组1记忆", "importance": 5, "repeat_count": 1},
    ])
    # 组 2
    await _insert_historical_memories(session, "role_mg2", "user_mg2", [
        {"memory": "组2记忆", "importance": 6, "repeat_count": 1},
    ])

    gpt_result = {
        "duplicates": [],
        "new_memories": [{"memory": "新记忆", "importance": 5, "repeat_count": 1}],
    }

    call_count = 0

    async def mock_get_json(messages, model=None):
        nonlocal call_count
        call_count += 1
        return (json.dumps(gpt_result), None)

    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("api.reflection.service.async_gpt.get_json_completion", side_effect=mock_get_json), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        await reflection_service.run_daily_reflection()

    # GPT 应被调用 2 次（每组一次）
    assert call_count == 2

    # 两组的历史记忆都应标记为 is_reflected
    from sqlalchemy import select
    for role_id, user_id in [("role_mg1", "user_mg1"), ("role_mg2", "user_mg2")]:
        result = await session.execute(
            select(AvatarHistoricalMemory).where(
                AvatarHistoricalMemory.role_id == role_id,
                AvatarHistoricalMemory.user_id == user_id,
            )
        )
        records = result.scalars().all()
        assert all(r.is_reflected is True for r in records)


# ========== 单组失败不影响其他组 ==========


@pytest.mark.asyncio
async def test_daily_reflection_single_group_failure(session):
    """单组失败不影响其他组的处理"""
    # 组 1（将会失败）
    await _insert_historical_memories(session, "role_fail", "user_fail", [
        {"memory": "失败组记忆", "importance": 5, "repeat_count": 1},
    ])
    # 组 2（正常处理）
    await _insert_historical_memories(session, "role_ok", "user_ok", [
        {"memory": "正常组记忆", "importance": 6, "repeat_count": 1},
    ])

    call_count = 0

    async def mock_get_json(messages, model=None):
        nonlocal call_count
        call_count += 1
        # 第一次调用（失败组）抛异常
        if call_count == 1:
            raise Exception("GPT API error for group 1")
        return (json.dumps({
            "duplicates": [],
            "new_memories": [{"memory": "正常组的长期记忆", "importance": 6, "repeat_count": 1}],
        }), None)

    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("api.reflection.service.async_gpt.get_json_completion", side_effect=mock_get_json), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        # 不应抛异常
        await reflection_service.run_daily_reflection()

    # 验证：正常组的长期记忆已插入
    from sqlalchemy import select
    result = await session.execute(
        select(AvatarLongTermMemory).where(
            AvatarLongTermMemory.role_id == "role_ok",
        )
    )
    lt_records = result.scalars().all()
    assert len(lt_records) == 1
    assert lt_records[0].memory == "正常组的长期记忆"
