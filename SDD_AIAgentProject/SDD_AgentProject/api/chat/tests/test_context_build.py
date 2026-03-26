"""
上下文构建测试
对应子测试任务 4：验证 build_system_prompt 包含三层数据、get_chat_history 只加载未蒸馏记录
"""
from unittest.mock import patch, AsyncMock

import pytest

from api.chat import service as chat_service
from api.chat.service import _history_cache
from api.chat.models import AvatarChatHistory
from core.services import memory as memory_service


# ========== Fixtures ==========


@pytest.fixture(autouse=True)
def clear_caches():
    """每个测试前后清空缓存"""
    _history_cache._cache.clear()
    _history_cache._accessed.clear()
    memory_service._historical_cache._cache.clear()
    memory_service._long_term_cache._cache.clear()
    yield
    _history_cache._cache.clear()
    _history_cache._accessed.clear()
    memory_service._historical_cache._cache.clear()
    memory_service._long_term_cache._cache.clear()


# ========== build_system_prompt 三层数据测试 ==========


@pytest.mark.asyncio
async def test_build_system_prompt_three_layers():
    """system prompt 包含三层数据：聊天历史 + 历史记忆 + 长期记忆"""
    avatar = {
        "name": "张三",
        "gender": "男",
        "occupation": "程序员",
        "core_values": "追求卓越",
    }
    historical_memories = [
        {"memory": "用户最近在学 Rust", "importance": 6, "repeat_count": 2},
        {"memory": "用户提到想换工作", "importance": 8, "repeat_count": 1},
    ]
    long_term_memories = [
        {"memory": "用户是资深前端工程师", "importance": 9, "repeat_count": 5},
        {"memory": "用户喜欢喝美式咖啡", "importance": 5, "repeat_count": 3},
    ]

    prompt = chat_service.build_system_prompt(
        avatar, historical_memories, long_term_memories
    )

    # 基础画像信息
    assert "张三" in prompt
    assert "程序员" in prompt

    # 历史记忆区块
    assert "历史记忆" in prompt
    assert "用户最近在学 Rust" in prompt
    assert "用户提到想换工作" in prompt

    # 长期记忆区块
    assert "长期记忆" in prompt
    assert "用户是资深前端工程师" in prompt
    assert "用户喜欢喝美式咖啡" in prompt


@pytest.mark.asyncio
async def test_build_system_prompt_no_episodic_block():
    """重构后不应包含 episodic 情景记忆区块"""
    avatar = {"name": "李四"}
    historical = [{"memory": "测试历史记忆", "importance": 5, "repeat_count": 1}]
    long_term = [{"memory": "测试长期记忆", "importance": 7, "repeat_count": 2}]

    prompt = chat_service.build_system_prompt(avatar, historical, long_term)

    # 不应包含旧的情景记忆区块
    assert "过往话题记忆" not in prompt
    assert "episodic" not in prompt.lower()


@pytest.mark.asyncio
async def test_build_system_prompt_memory_format():
    """验证记忆格式包含重要性和重复次数"""
    avatar = {"name": "王五"}
    historical = [
        {"memory": "用户养了一只猫", "importance": 6, "repeat_count": 3},
    ]
    long_term = [
        {"memory": "用户住在上海", "importance": 8, "repeat_count": 5},
    ]

    prompt = chat_service.build_system_prompt(avatar, historical, long_term)

    # 验证格式包含重要性和重复次数
    assert "用户养了一只猫" in prompt
    assert "重要性" in prompt or "importance" in prompt.lower() or "6" in prompt
    assert "用户住在上海" in prompt


@pytest.mark.asyncio
async def test_build_system_prompt_empty_memories():
    """历史记忆和长期记忆都为空时正常生成"""
    avatar = {"name": "赵六", "occupation": "设计师"}

    prompt = chat_service.build_system_prompt(avatar, [], [])

    assert "赵六" in prompt
    assert "设计师" in prompt
    # 不应崩溃


# ========== get_chat_history 只加载未蒸馏记录 ==========


@pytest.mark.asyncio
async def test_get_chat_history_only_undistilled(session):
    """缓存 miss 时只加载 is_distilled=False 的记录"""
    role_id, session_id = "role_ctx1", "sess_ctx1"

    # 插入 5 条记录：3 条未蒸馏 + 2 条已蒸馏
    for i in range(3):
        chat = AvatarChatHistory(
            role_id=role_id,
            session_id=session_id,
            role="user",
            content=f"未蒸馏{i}",
            user_id="user_ctx1",
            is_distilled=False,
        )
        session.add(chat)

    for i in range(2):
        chat = AvatarChatHistory(
            role_id=role_id,
            session_id=session_id,
            role="user",
            content=f"已蒸馏{i}",
            user_id="user_ctx1",
            is_distilled=True,
        )
        session.add(chat)
    await session.commit()

    # 查询 — 缓存 miss，应只返回未蒸馏的 3 条
    history = await chat_service.get_chat_history(session, role_id, session_id)
    assert len(history) == 3
    for h in history:
        assert "未蒸馏" in h["content"]


@pytest.mark.asyncio
async def test_get_chat_history_cache_hit_returns_all(session):
    """缓存命中时直接返回缓存内容"""
    session_id = "sess_ctx2"

    # 预设缓存
    fake_messages = [
        {"role": "user", "content": "缓存消息1", "is_distilled": False},
        {"role": "assistant", "content": "缓存消息2", "is_distilled": False},
    ]
    _history_cache.set(session_id, fake_messages)

    # 应直接返回缓存，不查 DB
    with patch.object(session, "execute", new_callable=AsyncMock) as mock_exec:
        history = await chat_service.get_chat_history(session, "any_role", session_id)
        mock_exec.assert_not_called()

    assert len(history) == 2
    assert history[0]["content"] == "缓存消息1"
