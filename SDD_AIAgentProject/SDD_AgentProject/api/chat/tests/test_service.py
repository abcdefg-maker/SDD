"""
聊天服务测试 — 基础 CRUD + 会话列表 + 缓存命中/追加
（consolidation/episodic/反思触发/记忆强化/TTL 相关测试已迁移至
  test_distill.py / test_context_build.py / test_daily_reflection.py）
"""
from unittest.mock import patch, AsyncMock

import pytest

from api.chat import service as chat_service
from api.chat.service import _history_cache, _ensure_session


@pytest.fixture(autouse=True)
def clear_cache():
    """每个测试前后清空聊天历史缓存"""
    _history_cache._cache.clear()
    _history_cache._accessed.clear()
    yield
    _history_cache._cache.clear()
    _history_cache._accessed.clear()


# ========== 基础 CRUD ==========


@pytest.mark.asyncio
async def test_save_chat_message(session):
    """测试保存聊天消息"""
    msg_id = await chat_service.save_chat_message(
        session, "role_001", "sess_001", "user", "你好"
    )
    assert msg_id > 0


@pytest.mark.asyncio
async def test_get_chat_history(session):
    """测试获取聊天历史"""
    await chat_service.save_chat_message(session, "role_002", "sess_002", "user", "你好")
    await chat_service.save_chat_message(session, "role_002", "sess_002", "assistant", "你好！")

    history = await chat_service.get_chat_history(session, "role_002", "sess_002")
    assert len(history) == 2
    assert history[0]["role"] == "user"
    assert history[1]["role"] == "assistant"


@pytest.mark.asyncio
async def test_get_chat_history_empty(session):
    """测试空聊天历史"""
    history = await chat_service.get_chat_history(session, "no_role", "no_sess")
    assert len(history) == 0


@pytest.mark.asyncio
async def test_get_chat_round_count(session):
    """测试对话轮数统计"""
    await chat_service.save_chat_message(session, "role_004", "sess_004", "user", "问题1")
    await chat_service.save_chat_message(session, "role_004", "sess_004", "assistant", "回答1")
    await chat_service.save_chat_message(session, "role_004", "sess_004", "user", "问题2")
    await chat_service.save_chat_message(session, "role_004", "sess_004", "assistant", "回答2")

    count = await chat_service.get_chat_round_count(session, "role_004", "sess_004")
    assert count == 2  # 只计算 user 消息


@pytest.mark.asyncio
async def test_chat_round_count_zero(session):
    """测试无对话时轮数为 0"""
    count = await chat_service.get_chat_round_count(session, "no_role", "no_sess")
    assert count == 0


# ========== 会话列表 ==========


@pytest.mark.asyncio
async def test_get_session_list(session):
    """测试获取会话列表 — 多会话正确返回 count/preview/排序"""
    # 先创建 session 记录
    await _ensure_session(session, "sess_a", "role_sl_1", "user_1")
    await _ensure_session(session, "sess_b", "role_sl_1", "user_1")

    # 创建两个会话的消息
    await chat_service.save_chat_message(session, "role_sl_1", "sess_a", "user", "你好啊朋友")
    await chat_service.save_chat_message(session, "role_sl_1", "sess_a", "assistant", "你好！")

    await chat_service.save_chat_message(session, "role_sl_1", "sess_b", "user", "最近怎么样")
    await chat_service.save_chat_message(session, "role_sl_1", "sess_b", "assistant", "挺好的")
    await chat_service.save_chat_message(session, "role_sl_1", "sess_b", "user", "那就好")

    result = await chat_service.get_session_list(session, "role_sl_1")

    assert len(result) == 2
    # 最新的 session 排在前面
    assert result[0]["session_id"] == "sess_b"
    assert result[0]["message_count"] == 3
    assert result[0]["preview"] != ""
    assert result[1]["session_id"] == "sess_a"
    assert result[1]["message_count"] == 2


@pytest.mark.asyncio
async def test_get_session_list_empty(session):
    """测试无数据返回空列表"""
    result = await chat_service.get_session_list(session, "no_role_xxx")
    assert result == []


# ========== 缓存测试 ==========


@pytest.mark.asyncio
async def test_cache_hit(session):
    """首次查库写缓存，第二次直接命中"""
    await chat_service.save_chat_message(session, "role_c1", "sess_c1", "user", "你好")
    await chat_service.save_chat_message(session, "role_c1", "sess_c1", "assistant", "你好！")

    # 首次调用 — 缓存未命中，查库
    history1 = await chat_service.get_chat_history(session, "role_c1", "sess_c1")
    assert len(history1) == 2

    # 缓存已写入
    assert _history_cache.get("sess_c1") is not None

    # 第二次调用 — 应命中缓存（通过 mock 验证不再查库）
    with patch.object(session, "execute", new_callable=AsyncMock) as mock_exec:
        history2 = await chat_service.get_chat_history(session, "role_c1", "sess_c1")
        assert len(history2) == 2
        mock_exec.assert_not_called()


@pytest.mark.asyncio
async def test_cache_append(session):
    """save_chat_message 后缓存自动追加"""
    # 先触发缓存写入
    await chat_service.save_chat_message(session, "role_c2", "sess_c2", "user", "消息1")
    _ = await chat_service.get_chat_history(session, "role_c2", "sess_c2")
    assert len(_history_cache.get("sess_c2")) == 1

    # 再保存一条 — 应自动追加到缓存
    await chat_service.save_chat_message(session, "role_c2", "sess_c2", "assistant", "回复1")
    cached = _history_cache.get("sess_c2")
    assert len(cached) == 2
    assert cached[-1]["content"] == "回复1"
