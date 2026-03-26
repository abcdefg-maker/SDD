"""
画像服务测试
"""
import json
from unittest.mock import patch, AsyncMock

import pytest
import pytest_asyncio

from api.avatar.models import AvatarCreation, AvatarProfile
from api.avatar import service as avatar_service
from conftest import MOCK_BASIC_INFO, MOCK_BIG_FIVE, MOCK_SCHWARTZ, MOCK_EXAMPLE_DIALOGUES


@pytest.mark.asyncio
async def test_create_avatar(session):
    """测试创建分身画像"""
    result = await avatar_service.create_avatar(session, "user_001", "一个热爱编程的工程师")
    assert result["status"] == "generating"
    assert result["role_id"]
    assert "message" in result


@pytest.mark.asyncio
async def test_create_avatar_multiple(session):
    """测试同一用户创建多个角色"""
    result1 = await avatar_service.create_avatar(session, "user_002", "工程师")
    result2 = await avatar_service.create_avatar(session, "user_002", "设计师")
    assert result1["role_id"] != result2["role_id"]
    assert result1["status"] == "generating"
    assert result2["status"] == "generating"


@pytest.mark.asyncio
async def test_get_avatar(session):
    """测试获取画像"""
    from core.services.avatar import get_avatar
    result = await avatar_service.create_avatar(session, "user_003", "测试描述")
    role_id = result["role_id"]

    avatar = await get_avatar(session, role_id)
    assert avatar is not None
    assert avatar["role_id"] == role_id
    assert avatar["description"] == "测试描述"


@pytest.mark.asyncio
async def test_get_avatar_not_found(session):
    """测试获取不存在的画像"""
    from core.services.avatar import get_avatar
    avatar = await get_avatar(session, "non_existent_id")
    assert avatar is None


@pytest.mark.asyncio
async def test_update_avatar_profile(session):
    """测试更新画像"""
    from core.services.avatar import get_avatar, update_avatar_profile
    result = await avatar_service.create_avatar(session, "user_004", "测试")
    role_id = result["role_id"]

    updated = await update_avatar_profile(session, role_id, {
        "name": "李四",
        "interests": "读书、游泳",
    })
    assert updated is True

    avatar = await get_avatar(session, role_id)
    assert avatar["name"] == "李四"
    assert avatar["interests"] == "读书、游泳"


@pytest.mark.asyncio
async def test_update_avatar_profile_ignores_unsafe_fields(session):
    """测试更新画像时过滤不安全字段"""
    from core.services.avatar import get_avatar, update_avatar_profile
    result = await avatar_service.create_avatar(session, "user_005", "测试")
    role_id = result["role_id"]

    updated = await update_avatar_profile(session, role_id, {
        "name": "王五",
        "id": 999,  # 不在白名单中
        "role_id": "hacked",  # 不在白名单中
    })
    assert updated is True

    avatar = await get_avatar(session, role_id)
    assert avatar["name"] == "王五"
    assert avatar["role_id"] == role_id  # 未被修改


@pytest.mark.asyncio
async def test_generate_avatar_profile(session, mock_gpt):
    """测试生成画像详情"""
    from core.services.avatar import get_avatar
    result = await avatar_service.create_avatar(session, "user_006", "一个热爱科技的程序员")
    role_id = result["role_id"]

    with patch("api.avatar.service.async_gpt", mock_gpt):
        success = await avatar_service.generate_avatar_profile(session, role_id)

    assert success is True

    avatar = await get_avatar(session, role_id)
    assert avatar["status"] == "completed"
    assert avatar["name"] == "张三"
    assert avatar["big_five"] is not None
    assert "O" in avatar["big_five"]
    assert avatar["schwartz_values"] is not None
    assert avatar["example_dialogues"] is not None
    assert isinstance(avatar["example_dialogues"], list)
    assert len(avatar["example_dialogues"]) > 0
    assert "user" in avatar["example_dialogues"][0]
    assert "assistant" in avatar["example_dialogues"][0]


@pytest.mark.asyncio
async def test_list_user_avatars(session):
    """测试获取用户角色列表"""
    await avatar_service.create_avatar(session, "user_007", "角色A")
    await avatar_service.create_avatar(session, "user_007", "角色B")
    await avatar_service.create_avatar(session, "user_008", "其他用户角色")

    avatars = await avatar_service.list_user_avatars(session, "user_007")
    assert len(avatars) == 2
    descriptions = {a["description"] for a in avatars}
    assert descriptions == {"角色A", "角色B"}


@pytest.mark.asyncio
async def test_list_user_avatars_empty(session):
    """测试获取空列表"""
    avatars = await avatar_service.list_user_avatars(session, "no_such_user")
    assert avatars == []
