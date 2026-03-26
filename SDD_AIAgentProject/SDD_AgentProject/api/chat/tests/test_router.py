"""
API 端点测试（根路径 + 聊天历史）
"""
from unittest.mock import patch, AsyncMock

import pytest
from httpx import AsyncClient, ASGITransport

from main import app
from core.database import get_db_session
from core.deps import get_current_user, UserInfo
from conftest import TestSessionLocal


async def override_get_db_session():
    """覆盖数据库 session 依赖"""
    async with TestSessionLocal() as session:
        yield session


async def override_get_current_user():
    """覆盖认证依赖，返回 mock 用户"""
    return UserInfo(id=1, username="testuser", email="test@example.com")


app.dependency_overrides[get_db_session] = override_get_db_session


@pytest.fixture(autouse=True)
def setup_auth_override():
    """每个测试前注入 FakeUser，测试后清理"""
    app.dependency_overrides[get_current_user] = override_get_current_user
    yield
    app.dependency_overrides.pop(get_current_user, None)


@pytest.mark.asyncio
async def test_root():
    """测试根路径"""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"


@pytest.mark.asyncio
async def test_health_check():
    """测试健康检查"""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


@pytest.mark.asyncio
async def test_create_avatar_api():
    """测试创建分身 API（需认证）"""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        with patch("api.avatar.router._generate_avatar_background", new_callable=AsyncMock):
            response = await client.post("/avatar/create",
                json={"description": "一个热爱编程的工程师"},
            )
    assert response.status_code == 200
    data = response.json()
    assert "role_id" in data
    assert data["status"] == "generating"


@pytest.mark.asyncio
async def test_get_avatar_not_found():
    """测试获取不存在的分身"""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/avatar/nonexistent_id")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_get_chat_history_api():
    """测试获取聊天历史 API（需认证 + 角色归属）"""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 先创建分身获取 role_id
        with patch("api.avatar.router._generate_avatar_background", new_callable=AsyncMock):
            create_resp = await client.post(
                "/avatar/create", json={"description": "测试"}
            )
        role_id = create_resp.json()["role_id"]
        response = await client.get(f"/avatar/chat/history/{role_id}/sess_001")
    assert response.status_code == 200
    data = response.json()
    assert "history" in data
