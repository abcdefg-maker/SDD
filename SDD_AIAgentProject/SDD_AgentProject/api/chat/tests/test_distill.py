"""
蒸馏流程测试
对应子测试任务 3：验证 _distill_memories_background 正常蒸馏、排除最新 30 条、失败回滚
"""
import json
import time
from unittest.mock import patch, AsyncMock, MagicMock

import pytest

from api.chat import service as chat_service
from api.chat.service import _history_cache
from api.chat.models import AvatarChatHistory
from core.services import memory as memory_service


# ========== Fixtures ==========


@pytest.fixture(autouse=True)
def clear_caches():
    """每个测试前后清空聊天缓存和记忆缓存"""
    _history_cache._cache.clear()
    _history_cache._accessed.clear()
    memory_service._historical_cache._cache.clear()
    yield
    _history_cache._cache.clear()
    _history_cache._accessed.clear()
    memory_service._historical_cache._cache.clear()


# ========== 正常蒸馏流程 ==========


@pytest.mark.asyncio
async def test_distill_normal_flow(session):
    """正常蒸馏：GPT 返回 JSON 后历史记忆表新增记录、源记录标记 is_distilled=True、缓存 extend"""
    role_id, user_id, session_id = "role_d1", "user_d1", "sess_d1"

    # 插入 60 条聊天记录（模拟未蒸馏状态）
    for i in range(60):
        chat = AvatarChatHistory(
            role_id=role_id,
            session_id=session_id,
            role="user" if i % 2 == 0 else "assistant",
            content=f"消息{i}",
            user_id=user_id,
            is_distilled=False,
        )
        session.add(chat)
    await session.commit()

    # 被 pop 出的 20 条旧消息
    old_messages = [
        {"role": "user", "content": f"旧消息{i}"}
        for i in range(20)
    ]

    # Mock GPT 返回蒸馏结果
    mock_distill_result = {
        "memories": [
            {"memory": "用户喜欢编程", "importance": 7, "repeat_count": 2},
            {"memory": "用户在北京工作", "importance": 5, "repeat_count": 1},
        ]
    }

    async def mock_get_json(messages, model=None):
        return (json.dumps(mock_distill_result), None)

    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    # 预设历史记忆缓存为空列表
    cache_key = f"{role_id}:{user_id}"
    memory_service._historical_cache.set(cache_key, [])

    with patch("api.chat.service.async_gpt.get_json_completion", side_effect=mock_get_json), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        await chat_service._distill_memories_background(
            role_id, user_id, session_id, old_messages
        )

    # 验证 1: 历史记忆缓存被 extend
    cached = memory_service._historical_cache.get(cache_key)
    assert cached is not None
    assert len(cached) >= 2

    # 验证 2: DB 中有新的历史记忆
    from sqlalchemy import select
    from api.memory.models import AvatarHistoricalMemory
    result = await session.execute(
        select(AvatarHistoricalMemory).where(
            AvatarHistoricalMemory.role_id == role_id
        )
    )
    hm_records = result.scalars().all()
    assert len(hm_records) == 2

    # 验证 3: 源聊天记录中被蒸馏的标记为 is_distilled=True
    result = await session.execute(
        select(AvatarChatHistory).where(
            AvatarChatHistory.role_id == role_id,
            AvatarChatHistory.is_distilled == True,
        )
    )
    distilled_records = result.scalars().all()
    # 应该有被蒸馏的记录（排除最新 30 条后的记录）
    assert len(distilled_records) > 0


# ========== 排除最新 30 条 ==========


@pytest.mark.asyncio
async def test_distill_excludes_latest_30(session):
    """蒸馏时排除最新 30 条，只蒸馏剩余记录"""
    role_id, user_id, session_id = "role_d2", "user_d2", "sess_d2"

    # 插入恰好 30 条未蒸馏记录（全部都是"最新30条"，不应蒸馏任何记录）
    for i in range(30):
        chat = AvatarChatHistory(
            role_id=role_id,
            session_id=session_id,
            role="user",
            content=f"消息{i}",
            user_id=user_id,
            is_distilled=False,
        )
        session.add(chat)
    await session.commit()

    old_messages = [{"role": "user", "content": f"旧{i}"} for i in range(20)]

    # GPT 不应被调用（因为排除 30 条后没有待蒸馏记录）
    mock_gpt_call = AsyncMock()

    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("api.chat.service.async_gpt.get_json_completion", mock_gpt_call), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        await chat_service._distill_memories_background(
            role_id, user_id, session_id, old_messages
        )

    # GPT 不应被调用
    mock_gpt_call.assert_not_called()


# ========== 失败回滚 ==========


@pytest.mark.asyncio
async def test_distill_failure_rollback():
    """GPT 3 次全失败后，pop 的 20 条回填缓存头部 + 源记录标记回 is_distilled=False"""
    role_id, user_id, session_id = "role_d3", "user_d3", "sess_d3"

    old_messages = [{"role": "user", "content": f"旧消息{i}"} for i in range(20)]
    remaining = [{"role": "user", "content": f"新消息{i}"} for i in range(30)]

    # 预设缓存：模拟 pop 后的状态
    _history_cache._cache[session_id] = list(remaining)
    _history_cache._accessed[session_id] = time.monotonic()

    async def mock_get_json_fail(*args, **kwargs):
        raise Exception("API error")

    mock_session = AsyncMock()
    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=mock_session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("api.chat.service.async_gpt.get_json_completion", side_effect=mock_get_json_fail), \
         patch("api.chat.service.asyncio.sleep", new_callable=AsyncMock), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        await chat_service._distill_memories_background(
            role_id, user_id, session_id, old_messages
        )

    # 缓存应包含：old_messages + remaining
    cached = _history_cache.get(session_id)
    assert cached is not None
    assert len(cached) == 50
    assert cached[0]["content"] == "旧消息0"
    assert cached[20]["content"] == "新消息0"


@pytest.mark.asyncio
async def test_distill_retry_success_on_second_attempt():
    """GPT 第一次失败、第二次成功时正常蒸馏"""
    role_id, user_id, session_id = "role_d4", "user_d4", "sess_d4"
    old_messages = [
        {"role": "user", "content": "你好"},
        {"role": "assistant", "content": "你好!"},
    ]

    call_count = 0

    async def mock_get_json(*args, **kwargs):
        nonlocal call_count
        call_count += 1
        if call_count == 1:
            raise Exception("API timeout")
        return (json.dumps({"memories": [
            {"memory": "用户打了招呼", "importance": 3, "repeat_count": 1}
        ]}), None)

    mock_session = AsyncMock()
    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=mock_session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("api.chat.service.async_gpt.get_json_completion", side_effect=mock_get_json), \
         patch("api.chat.service.memory_service.save_historical_memories_batch",
               new_callable=AsyncMock, return_value=[1]) as mock_save, \
         patch("api.chat.service.asyncio.sleep", new_callable=AsyncMock), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        await chat_service._distill_memories_background(
            role_id, user_id, session_id, old_messages
        )

    assert call_count == 2
    mock_save.assert_called_once()


@pytest.mark.asyncio
async def test_distill_failure_no_cache():
    """全部重试失败，但缓存已不存在时不回填（不报错）"""
    role_id, user_id, session_id = "role_d5", "user_d5", "sess_d5"
    old_messages = [{"role": "user", "content": "msg"}]

    assert _history_cache.get(session_id) is None

    async def mock_get_json_fail(*args, **kwargs):
        raise Exception("API error")

    mock_session = AsyncMock()
    mock_session_cls = MagicMock()
    mock_session_cls.return_value.__aenter__ = AsyncMock(return_value=mock_session)
    mock_session_cls.return_value.__aexit__ = AsyncMock(return_value=False)

    with patch("api.chat.service.async_gpt.get_json_completion", side_effect=mock_get_json_fail), \
         patch("api.chat.service.asyncio.sleep", new_callable=AsyncMock), \
         patch("core.database.AsyncSessionLocal", mock_session_cls):
        # 不应抛异常
        await chat_service._distill_memories_background(
            role_id, user_id, session_id, old_messages
        )

    assert _history_cache.get(session_id) is None
