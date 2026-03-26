"""
游戏记忆 Service 层测试
覆盖测试清单 1-5：三层模型 CRUD、蒸馏逻辑、反思逻辑

TDD 先行 -- 基于 specs/记忆管理.md 第 12 章和 tasks/ 任务文件中的设计编写，
实现代码尚不存在，由 sdd-developer 后续实现使测试通过。
"""
import json
from unittest.mock import patch, AsyncMock, MagicMock

import pytest

from api.game_memory.models import (
    GameEventLog,
    GameHistoricalMemory,
    GameLongTermMemory,
)
from api.game_memory import service as game_memory_service


# ========== Fixtures ==========


@pytest.fixture(autouse=True)
def clear_game_memory_caches():
    """每个测试前后清空游戏记忆缓存"""
    # service.py 中应实例化独立的缓存对象，复用 core/services/memory.py 缓存模式
    if hasattr(game_memory_service, "_event_cache"):
        game_memory_service._event_cache._cache.clear()
    if hasattr(game_memory_service, "_historical_cache"):
        game_memory_service._historical_cache._cache.clear()
    if hasattr(game_memory_service, "_long_term_cache"):
        game_memory_service._long_term_cache._cache.clear()
    yield
    if hasattr(game_memory_service, "_event_cache"):
        game_memory_service._event_cache._cache.clear()
    if hasattr(game_memory_service, "_historical_cache"):
        game_memory_service._historical_cache._cache.clear()
    if hasattr(game_memory_service, "_long_term_cache"):
        game_memory_service._long_term_cache._cache.clear()


async def _insert_game_events(session, user_id, game_id, count, **overrides):
    """辅助函数：批量插入游戏事件记录"""
    events = []
    for i in range(count):
        event = GameEventLog(
            user_id=user_id,
            game_id=game_id,
            game_type=overrides.get("game_type", "puzzle"),
            game_session_id=overrides.get("game_session_id", f"gsess_{i}"),
            event_type=overrides.get("event_type", "game_end"),
            event_data=overrides.get("event_data", {"score": 100 + i}),
            is_distilled=overrides.get("is_distilled", False),
        )
        session.add(event)
        events.append(event)
    await session.commit()

    # 刷新获取 ID
    from sqlalchemy import select
    result = await session.execute(
        select(GameEventLog).where(
            GameEventLog.user_id == user_id,
            GameEventLog.game_id == game_id,
        ).order_by(GameEventLog.id.asc())
    )
    records = result.scalars().all()
    return [r.id for r in records[-count:]]


async def _insert_game_historical_memories(session, user_id, game_id, memories_data):
    """辅助函数：直接插入游戏历史记忆"""
    for mem in memories_data:
        record = GameHistoricalMemory(
            user_id=user_id,
            game_id=game_id,
            game_type=mem.get("game_type", "puzzle"),
            memory=mem["memory"],
            importance=mem.get("importance", 5),
            is_reflected=mem.get("is_reflected", False),
        )
        session.add(record)
    await session.commit()

    from sqlalchemy import select
    result = await session.execute(
        select(GameHistoricalMemory).where(
            GameHistoricalMemory.user_id == user_id,
            GameHistoricalMemory.game_id == game_id,
            GameHistoricalMemory.is_reflected == False,
        )
    )
    records = result.scalars().all()
    return [r.id for r in records]


async def _insert_game_long_term_memories(session, user_id, memories_data):
    """辅助函数：直接插入游戏长期记忆"""
    for mem in memories_data:
        record = GameLongTermMemory(
            user_id=user_id,
            memory=mem["memory"],
            importance=mem.get("importance", 5),
            repeat_count=mem.get("repeat_count", 1),
        )
        session.add(record)
    await session.commit()

    from sqlalchemy import select
    result = await session.execute(
        select(GameLongTermMemory).where(
            GameLongTermMemory.user_id == user_id,
        )
    )
    records = result.scalars().all()
    return [r.id for r in records]


# ==========================================================================
# 测试 1：GameEventLog 模型 CRUD
# ==========================================================================


@pytest.mark.asyncio
async def test_save_game_events_single(session):
    """保存单条游戏事件"""
    event = {
        "game_id": "game_001",
        "game_type": "puzzle",
        "game_session_id": "gsess_001",
        "event_type": "game_end",
        "event_data": {"score": 1200, "duration_sec": 300, "result": "win"},
    }
    ids = await game_memory_service.save_game_events(
        session, user_id="user_ev1", events=[event]
    )
    assert len(ids) == 1
    assert isinstance(ids[0], int)


@pytest.mark.asyncio
async def test_save_game_events_batch(session):
    """批量保存游戏事件（session.add_all 优化）"""
    events = [
        {
            "game_id": "game_002",
            "game_type": "runner",
            "game_session_id": "gsess_002",
            "event_type": "game_start",
            "event_data": {"level": 1},
        },
        {
            "game_id": "game_002",
            "game_type": "runner",
            "game_session_id": "gsess_002",
            "event_type": "level_pass",
            "event_data": {"level": 1, "score": 500, "time_sec": 45},
        },
        {
            "game_id": "game_002",
            "game_type": "runner",
            "game_session_id": "gsess_002",
            "event_type": "game_end",
            "event_data": {"score": 2000, "duration_sec": 120, "result": "win"},
        },
    ]
    ids = await game_memory_service.save_game_events(
        session, user_id="user_ev2", events=events
    )
    assert len(ids) == 3
    assert all(isinstance(i, int) for i in ids)


@pytest.mark.asyncio
async def test_get_game_events_by_game_id(session):
    """按 game_id + user_id 查询事件"""
    await _insert_game_events(session, "user_ev3", "game_A", 3)
    await _insert_game_events(session, "user_ev3", "game_B", 2)

    events = await game_memory_service.get_game_events(
        session, user_id="user_ev3", game_id="game_A"
    )
    assert len(events) == 3


@pytest.mark.asyncio
async def test_get_game_events_is_distilled_filter(session):
    """is_distilled 过滤：只返回未蒸馏事件（当 undistilled_only=True）"""
    # 插入 3 条未蒸馏 + 2 条已蒸馏
    await _insert_game_events(session, "user_ev4", "game_C", 3, is_distilled=False)
    await _insert_game_events(session, "user_ev4", "game_C", 2, is_distilled=True)

    events = await game_memory_service.get_game_events(
        session, user_id="user_ev4", game_id="game_C", undistilled_only=True
    )
    assert len(events) == 3
    for e in events:
        assert e["is_distilled"] is False


# ==========================================================================
# 测试 2：GameHistoricalMemory 模型 CRUD
# ==========================================================================


@pytest.mark.asyncio
async def test_save_game_historical_memory(session):
    """保存游戏中期记忆"""
    memories = [
        {"memory": "玩家偏好消除类游戏", "importance": 7, "game_type": "puzzle"},
        {"memory": "玩家经常在第5关失败", "importance": 6, "game_type": "puzzle"},
    ]
    ids = await game_memory_service.save_game_historical_memories(
        session, user_id="user_hm1", game_id="game_hm1",
        game_type="puzzle", memories=memories
    )
    assert len(ids) == 2


@pytest.mark.asyncio
async def test_get_game_historical_memories_by_game_id(session):
    """按 game_id + user_id 查询中期记忆"""
    await _insert_game_historical_memories(session, "user_hm2", "game_hm2", [
        {"memory": "记忆A", "importance": 5},
        {"memory": "记忆B", "importance": 7},
    ])
    await _insert_game_historical_memories(session, "user_hm2", "game_other", [
        {"memory": "其他游戏记忆", "importance": 5},
    ])

    memories = await game_memory_service.get_game_historical_memories(
        session, user_id="user_hm2", game_id="game_hm2"
    )
    assert len(memories) == 2


@pytest.mark.asyncio
async def test_get_game_historical_memories_is_reflected_filter(session):
    """is_reflected 过滤：只返回未反思的中期记忆"""
    await _insert_game_historical_memories(session, "user_hm3", "game_hm3", [
        {"memory": "未反思1", "importance": 5},
        {"memory": "未反思2", "importance": 6},
    ])
    # 手动插入一条已反思的
    reflected = GameHistoricalMemory(
        user_id="user_hm3", game_id="game_hm3", game_type="puzzle",
        memory="已反思", importance=5, is_reflected=True,
    )
    session.add(reflected)
    await session.commit()

    memories = await game_memory_service.get_game_historical_memories(
        session, user_id="user_hm3", game_id="game_hm3", unreflected_only=True
    )
    assert len(memories) == 2
    for m in memories:
        assert m["is_reflected"] is False


# ==========================================================================
# 测试 3：GameLongTermMemory 模型 CRUD
# ==========================================================================


@pytest.mark.asyncio
async def test_save_game_long_term_memory(session):
    """保存游戏长期记忆"""
    memories = [
        {"memory": "玩家偏好消除类游戏，日均20分钟", "importance": 8, "repeat_count": 1},
    ]
    ids = await game_memory_service.save_game_long_term_memories(
        session, user_id="user_lt1", memories=memories
    )
    assert len(ids) == 1
    assert isinstance(ids[0], int)


@pytest.mark.asyncio
async def test_get_game_long_term_memories_by_user(session):
    """按 user_id 查询长期记忆（跨游戏）"""
    await _insert_game_long_term_memories(session, "user_lt2", [
        {"memory": "长期记忆1", "importance": 7},
        {"memory": "长期记忆2", "importance": 8},
    ])

    memories = await game_memory_service.get_game_long_term_memories(
        session, user_id="user_lt2"
    )
    assert len(memories) == 2


@pytest.mark.asyncio
async def test_update_game_long_term_repeat_count(session):
    """repeat_count 递增"""
    lt_ids = await _insert_game_long_term_memories(session, "user_lt3", [
        {"memory": "需要累加的记忆", "importance": 7, "repeat_count": 2},
    ])

    await game_memory_service.update_game_long_term_repeat_count(
        session, long_term_id=lt_ids[0], add_count=3
    )

    from sqlalchemy import select
    result = await session.execute(
        select(GameLongTermMemory).where(GameLongTermMemory.id == lt_ids[0])
    )
    record = result.scalar_one()
    assert record.repeat_count == 2 + 3  # 原始 2 + 累加 3


# ==========================================================================
# 测试 4：蒸馏逻辑（短期 -> 中期）
# ==========================================================================


@pytest.mark.asyncio
async def test_distill_game_events_threshold_trigger(session):
    """
    未蒸馏事件 >= 50 条时触发蒸馏：
    排除最新 30 条，取剩余未蒸馏事件，GPT 生成中期记忆，源事件标记 is_distilled=True
    """
    user_id, game_id = "user_dist1", "game_dist1"

    # 插入 55 条未蒸馏事件
    await _insert_game_events(session, user_id, game_id, 55)

    # Mock GPT 返回蒸馏结果
    gpt_result = {
        "memories": [
            {"memory": "玩家偏好消除类游戏", "importance": 7},
            {"memory": "玩家在第5关经常失败", "importance": 6},
        ]
    }

    async def mock_get_json(messages, model=None, temperature=None):
        return (json.dumps(gpt_result), None)

    with patch.object(
        game_memory_service, "_get_gpt_json_completion",
        side_effect=mock_get_json
    ) if hasattr(game_memory_service, "_get_gpt_json_completion") else \
    patch("layers.gpt_manage.async_gpt.get_json_completion", side_effect=mock_get_json):
        await game_memory_service.distill_game_events(session, user_id, game_id)

    # 验证：中期记忆已生成
    from sqlalchemy import select
    result = await session.execute(
        select(GameHistoricalMemory).where(
            GameHistoricalMemory.user_id == user_id,
            GameHistoricalMemory.game_id == game_id,
        )
    )
    historical = result.scalars().all()
    assert len(historical) == 2
    memory_texts = [h.memory for h in historical]
    assert "玩家偏好消除类游戏" in memory_texts

    # 验证：源事件中部分已标记 is_distilled=True
    # 排除最新 30 条后，55 - 30 = 25 条应被标记
    result = await session.execute(
        select(GameEventLog).where(
            GameEventLog.user_id == user_id,
            GameEventLog.game_id == game_id,
            GameEventLog.is_distilled == True,
        )
    )
    distilled_events = result.scalars().all()
    assert len(distilled_events) == 25  # 55 - 30 = 25


@pytest.mark.asyncio
async def test_distill_game_events_below_threshold(session):
    """未蒸馏事件不足 50 条时不触发蒸馏"""
    user_id, game_id = "user_dist2", "game_dist2"

    # 插入 30 条未蒸馏事件（低于阈值 50）
    await _insert_game_events(session, user_id, game_id, 30)

    # Mock GPT -- 不应被调用
    mock_gpt = AsyncMock()

    with patch("layers.gpt_manage.async_gpt.get_json_completion", mock_gpt):
        await game_memory_service.distill_game_events(session, user_id, game_id)

    # GPT 未被调用
    mock_gpt.assert_not_called()

    # 中期记忆表应为空
    from sqlalchemy import select
    result = await session.execute(
        select(GameHistoricalMemory).where(
            GameHistoricalMemory.user_id == user_id,
        )
    )
    assert len(result.scalars().all()) == 0


@pytest.mark.asyncio
async def test_distill_game_events_marks_source(session):
    """蒸馏后源事件标记 is_distilled=True，最新 30 条保留 False"""
    user_id, game_id = "user_dist3", "game_dist3"

    # 插入 60 条
    await _insert_game_events(session, user_id, game_id, 60)

    gpt_result = {
        "memories": [
            {"memory": "测试蒸馏结果", "importance": 5},
        ]
    }

    async def mock_get_json(messages, model=None, temperature=None):
        return (json.dumps(gpt_result), None)

    with patch("layers.gpt_manage.async_gpt.get_json_completion", side_effect=mock_get_json):
        await game_memory_service.distill_game_events(session, user_id, game_id)

    # 最新 30 条应保持 is_distilled=False
    from sqlalchemy import select
    result = await session.execute(
        select(GameEventLog).where(
            GameEventLog.user_id == user_id,
            GameEventLog.game_id == game_id,
            GameEventLog.is_distilled == False,
        )
    )
    undistilled = result.scalars().all()
    assert len(undistilled) == 30


# ==========================================================================
# 测试 5：反思逻辑（中期 -> 长期）
# ==========================================================================


@pytest.mark.asyncio
async def test_reflect_game_memory_new_memories(session):
    """反思：全部为新记忆时插入长期记忆表"""
    user_id = "user_ref1"

    # 插入未反思的中期记忆
    await _insert_game_historical_memories(session, user_id, "game_ref1", [
        {"memory": "玩家偏好消除类游戏", "importance": 7},
    ])

    gpt_result = {
        "duplicates": [],
        "new_memories": [
            {"memory": "玩家偏好消除类游戏", "importance": 7, "repeat_count": 1},
        ],
    }

    async def mock_get_json(messages, model=None, temperature=None):
        return (json.dumps(gpt_result), None)

    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("layers.gpt_manage.async_gpt.get_json_completion", side_effect=mock_get_json), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        await game_memory_service.reflect_game_memory()

    # 验证：长期记忆表有新记录
    from sqlalchemy import select
    result = await session.execute(
        select(GameLongTermMemory).where(
            GameLongTermMemory.user_id == user_id,
        )
    )
    lt_records = result.scalars().all()
    assert len(lt_records) == 1
    assert lt_records[0].memory == "玩家偏好消除类游戏"


@pytest.mark.asyncio
async def test_reflect_game_memory_merge_duplicates(session):
    """反思：重复记忆合并，repeat_count 递增"""
    user_id = "user_ref2"

    # 先有一条长期记忆
    lt_ids = await _insert_game_long_term_memories(session, user_id, [
        {"memory": "玩家偏好消除类游戏", "importance": 7, "repeat_count": 3},
    ])

    # 插入未反思的中期记忆（与长期记忆重复）
    hm_ids = await _insert_game_historical_memories(session, user_id, "game_ref2", [
        {"memory": "玩家喜欢消除类游戏尤其是消消乐", "importance": 6},
    ])

    gpt_result = {
        "duplicates": [
            {"historical_id_list": hm_ids, "long_term_id": lt_ids[0], "add_repeat_count": 1},
        ],
        "new_memories": [],
    }

    async def mock_get_json(messages, model=None, temperature=None):
        return (json.dumps(gpt_result), None)

    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("layers.gpt_manage.async_gpt.get_json_completion", side_effect=mock_get_json), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        await game_memory_service.reflect_game_memory()

    # 验证：长期记忆 repeat_count 累加
    from sqlalchemy import select
    result = await session.execute(
        select(GameLongTermMemory).where(GameLongTermMemory.id == lt_ids[0])
    )
    lt_record = result.scalar_one()
    assert lt_record.repeat_count == 3 + 1  # 原始 3 + 累加 1


@pytest.mark.asyncio
async def test_reflect_game_memory_marks_reflected(session):
    """反思后中期记忆标记 is_reflected=True"""
    user_id = "user_ref3"

    await _insert_game_historical_memories(session, user_id, "game_ref3", [
        {"memory": "记忆1", "importance": 5},
        {"memory": "记忆2", "importance": 6},
    ])

    gpt_result = {
        "duplicates": [],
        "new_memories": [
            {"memory": "综合记忆", "importance": 6, "repeat_count": 1},
        ],
    }

    async def mock_get_json(messages, model=None, temperature=None):
        return (json.dumps(gpt_result), None)

    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("layers.gpt_manage.async_gpt.get_json_completion", side_effect=mock_get_json), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        await game_memory_service.reflect_game_memory()

    # 验证：所有中期记忆已标记 is_reflected=True
    from sqlalchemy import select
    result = await session.execute(
        select(GameHistoricalMemory).where(
            GameHistoricalMemory.user_id == user_id,
        )
    )
    all_hm = result.scalars().all()
    assert all(r.is_reflected is True for r in all_hm)
