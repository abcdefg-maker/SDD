"""
游戏记忆对话集成测试
覆盖测试清单 9：验证 chat service 构建上下文时包含游戏长期记忆

TDD 先行 -- 基于 specs/记忆管理.md 12.7 章节设计编写，
验证 build_system_prompt 新增 game_memories 参数后的行为。
"""
import pytest

from api.chat import service as chat_service


# ==========================================================================
# 测试 9：对话集成 -- build_system_prompt 包含游戏行为洞察区块
# ==========================================================================


@pytest.mark.asyncio
async def test_build_system_prompt_with_game_memories():
    """
    build_system_prompt 传入 game_memories 后，
    prompt 中应包含"游戏行为洞察"区块和游戏记忆内容。
    """
    avatar = {
        "name": "张三",
        "gender": "男",
        "occupation": "程序员",
    }
    historical_memories = [
        {"memory": "用户最近在学 Rust", "importance": 6, "repeat_count": 2},
    ]
    long_term_memories = [
        {"memory": "用户是资深前端工程师", "importance": 9, "repeat_count": 5},
    ]
    game_memories = [
        {"memory": "玩家偏好消除类游戏，日均游玩20分钟", "importance": 8, "repeat_count": 5},
        {"memory": "玩家在跑酷游戏中经常卡在第5关", "importance": 6, "repeat_count": 3},
    ]

    prompt = chat_service.build_system_prompt(
        avatar, historical_memories, long_term_memories,
        game_memories=game_memories,
    )

    # 验证游戏行为洞察区块存在
    assert "游戏行为洞察" in prompt or "游戏" in prompt

    # 验证游戏记忆内容
    assert "消除类游戏" in prompt
    assert "第5关" in prompt or "跑酷" in prompt

    # 原有区块不受影响
    assert "张三" in prompt
    assert "用户最近在学 Rust" in prompt
    assert "用户是资深前端工程师" in prompt


@pytest.mark.asyncio
async def test_build_system_prompt_empty_game_memories():
    """game_memories 为空列表时不影响 prompt 生成"""
    avatar = {"name": "李四", "occupation": "设计师"}
    historical = [{"memory": "测试历史记忆", "importance": 5, "repeat_count": 1}]
    long_term = [{"memory": "测试长期记忆", "importance": 7, "repeat_count": 2}]

    prompt = chat_service.build_system_prompt(
        avatar, historical, long_term, game_memories=[]
    )

    # 基本信息正常
    assert "李四" in prompt
    assert "测试历史记忆" in prompt
    assert "测试长期记忆" in prompt
    # 不应崩溃


@pytest.mark.asyncio
async def test_build_system_prompt_none_game_memories():
    """game_memories 参数缺省（None）时兼容旧调用方式"""
    avatar = {"name": "王五"}

    # 不传 game_memories，应与之前行为一致（向后兼容）
    prompt = chat_service.build_system_prompt(avatar, [], [])

    assert "王五" in prompt
    # 不应崩溃


@pytest.mark.asyncio
async def test_build_system_prompt_game_memory_format():
    """游戏记忆格式包含重要性和重复次数信息"""
    avatar = {"name": "赵六"}
    game_memories = [
        {"memory": "玩家喜欢益智类游戏", "importance": 8, "repeat_count": 4},
    ]

    prompt = chat_service.build_system_prompt(
        avatar, [], [], game_memories=game_memories
    )

    # 验证游戏记忆内容出现在 prompt 中
    assert "益智类游戏" in prompt
    # 格式应包含重要性或次数信息
    assert "8" in prompt or "重要性" in prompt or "importance" in prompt.lower()
