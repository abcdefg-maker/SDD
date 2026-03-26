"""
分身记忆查询 API 接口测试

覆盖:
  GET /avatar/{role_id}/memories  获取分身的长期记忆和历史记忆

测试场景:
  1. Happy path: 返回正确的 long_term 和 historical 数据
  2. 空数据: 无记忆时返回空列表
  3. 响应字段过滤: 不返回 role_id, user_id, is_reflected 等内部字段
  4. 认证校验: 未认证时返回 401
  5. 归属校验: 访问他人分身返回 403
  6. 分身不存在: 返回 404
  7. 数据隔离: 只返回当前 role_id + user_id 的记忆
"""
from unittest.mock import patch, AsyncMock

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport

from main import app
from core.database import get_db_session
from core.deps import get_current_user, UserInfo
from core.services import memory as memory_service
from conftest import TestSessionLocal


# ========== 依赖覆盖 ==========

async def override_get_db_session():
    async with TestSessionLocal() as session:
        yield session


async def override_get_current_user():
    return UserInfo(id=1, username="testuser", email="test@example.com")


async def override_get_current_user_other():
    """模拟另一个用户"""
    return UserInfo(id=999, username="otheruser", email="other@example.com")


app.dependency_overrides[get_db_session] = override_get_db_session


# ========== Fixtures ==========

@pytest.fixture(autouse=True)
def setup_auth_override():
    """每个测试前注入 FakeUser，测试后清理"""
    app.dependency_overrides[get_current_user] = override_get_current_user
    yield
    app.dependency_overrides.pop(get_current_user, None)


@pytest.fixture(autouse=True)
def clear_memory_caches():
    """每个测试前后清空记忆缓存"""
    memory_service._historical_cache._cache.clear()
    memory_service._long_term_cache._cache.clear()
    yield
    memory_service._historical_cache._cache.clear()
    memory_service._long_term_cache._cache.clear()


@pytest_asyncio.fixture
async def client():
    """HTTP 测试客户端"""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


@pytest_asyncio.fixture
async def created_role_id(client):
    """创建一个分身，返回 role_id"""
    with patch("api.avatar.router._generate_avatar_background", new_callable=AsyncMock):
        resp = await client.post(
            "/avatar/create", json={"description": "一个热爱编程的工程师"}
        )
    return resp.json()["role_id"]


@pytest_asyncio.fixture
async def role_with_memories(created_role_id):
    """创建分身并插入记忆测试数据，返回 (role_id, long_term_ids, historical_ids)"""
    role_id = created_role_id
    user_id = "1"  # 与 override_get_current_user 的 id 一致

    async with TestSessionLocal() as session:
        # 插入长期记忆
        long_term_memories = [
            {"memory": "用户是一名软件工程师", "importance": 8, "repeat_count": 5},
            {"memory": "用户喜欢喝拿铁咖啡", "importance": 6, "repeat_count": 3},
            {"memory": "用户住在北京朝阳区", "importance": 4, "repeat_count": 1},
        ]
        lt_ids = await memory_service.save_long_term_memories_batch(
            session, role_id, user_id, long_term_memories
        )

        # 插入历史记忆（未反思）
        historical_memories = [
            {"memory": "用户最近在学习 Rust", "importance": 7, "repeat_count": 2},
            {"memory": "用户提到周末要去爬山", "importance": 3, "repeat_count": 1},
        ]
        hm_ids = await memory_service.save_historical_memories_batch(
            session, role_id, user_id, historical_memories
        )

        # 插入一条已反思的历史记忆（不应在结果中）
        reflected_memories = [
            {"memory": "用户喜欢编程（已反思）", "importance": 5, "repeat_count": 2},
        ]
        reflected_ids = await memory_service.save_historical_memories_batch(
            session, role_id, user_id, reflected_memories
        )
        await memory_service.mark_historical_memories_reflected(session, reflected_ids)

    return role_id, lt_ids, hm_ids


# ========== GET /avatar/{role_id}/memories ==========


class TestGetAvatarMemories:
    """获取分身记忆接口"""

    @pytest.mark.asyncio
    async def test_success_with_data(self, client, role_with_memories):
        """Happy path: 返回正确的长期记忆和历史记忆"""
        role_id, lt_ids, hm_ids = role_with_memories

        resp = await client.get(f"/avatar/{role_id}/memories")
        assert resp.status_code == 200

        data = resp.json()
        assert "long_term" in data
        assert "historical" in data

        # 长期记忆: 3 条
        assert len(data["long_term"]) == 3
        lt_memories = {m["memory"] for m in data["long_term"]}
        assert "用户是一名软件工程师" in lt_memories
        assert "用户喜欢喝拿铁咖啡" in lt_memories
        assert "用户住在北京朝阳区" in lt_memories

        # 历史记忆: 只有 2 条未反思的（已反思的不返回）
        assert len(data["historical"]) == 2
        hm_memories = {m["memory"] for m in data["historical"]}
        assert "用户最近在学习 Rust" in hm_memories
        assert "用户提到周末要去爬山" in hm_memories
        assert "用户喜欢编程（已反思）" not in hm_memories

    @pytest.mark.asyncio
    async def test_memory_item_fields(self, client, role_with_memories):
        """响应字段验证: 每条记忆包含 id, memory, importance, repeat_count, created_at"""
        role_id, _, _ = role_with_memories

        resp = await client.get(f"/avatar/{role_id}/memories")
        data = resp.json()

        # 验证长期记忆字段
        for item in data["long_term"]:
            assert "id" in item
            assert "memory" in item
            assert "importance" in item
            assert "repeat_count" in item
            assert "created_at" in item
            assert "updated_at" in item  # 长期记忆特有
            # 不应包含内部字段
            assert "role_id" not in item
            assert "user_id" not in item

        # 验证历史记忆字段
        for item in data["historical"]:
            assert "id" in item
            assert "memory" in item
            assert "importance" in item
            assert "repeat_count" in item
            assert "created_at" in item
            # 不应包含内部字段
            assert "role_id" not in item
            assert "user_id" not in item
            assert "is_reflected" not in item

    @pytest.mark.asyncio
    async def test_memory_item_values(self, client, role_with_memories):
        """记忆数值正确: importance 和 repeat_count 与插入值一致"""
        role_id, _, _ = role_with_memories

        resp = await client.get(f"/avatar/{role_id}/memories")
        data = resp.json()

        # 找到 "用户是一名软件工程师" 这条长期记忆
        engineer_mem = next(
            m for m in data["long_term"] if m["memory"] == "用户是一名软件工程师"
        )
        assert engineer_mem["importance"] == 8
        assert engineer_mem["repeat_count"] == 5

        # 找到 "用户最近在学习 Rust" 这条历史记忆
        rust_mem = next(
            m for m in data["historical"] if m["memory"] == "用户最近在学习 Rust"
        )
        assert rust_mem["importance"] == 7
        assert rust_mem["repeat_count"] == 2

    @pytest.mark.asyncio
    async def test_empty_memories(self, client, created_role_id):
        """无记忆时返回空列表"""
        resp = await client.get(f"/avatar/{created_role_id}/memories")
        assert resp.status_code == 200

        data = resp.json()
        assert data["long_term"] == []
        assert data["historical"] == []

    @pytest.mark.asyncio
    async def test_not_found(self, client):
        """分身不存在 - 返回 404"""
        resp = await client.get("/avatar/nonexistent_role_id/memories")
        assert resp.status_code == 404

    @pytest.mark.asyncio
    async def test_without_auth(self, client, created_role_id):
        """未认证 - 返回 401"""
        original = app.dependency_overrides.pop(get_current_user)
        try:
            resp = await client.get(f"/avatar/{created_role_id}/memories")
            assert resp.status_code == 401
        finally:
            app.dependency_overrides[get_current_user] = original

    @pytest.mark.asyncio
    async def test_other_user_forbidden(self, client, created_role_id):
        """访问他人分身 - 返回 403"""
        # 切换为另一个用户
        app.dependency_overrides[get_current_user] = override_get_current_user_other
        try:
            resp = await client.get(f"/avatar/{created_role_id}/memories")
            assert resp.status_code == 403
        finally:
            app.dependency_overrides[get_current_user] = override_get_current_user

    @pytest.mark.asyncio
    async def test_data_isolation(self, client, created_role_id):
        """数据隔离: 其他角色/用户的记忆不会混入"""
        role_id = created_role_id
        user_id = "1"

        async with TestSessionLocal() as session:
            # 当前角色的记忆
            await memory_service.save_long_term_memories_batch(
                session, role_id, user_id,
                [{"memory": "属于当前角色的记忆", "importance": 7, "repeat_count": 1}]
            )
            # 其他角色的记忆（不同 role_id）
            await memory_service.save_long_term_memories_batch(
                session, "other_role_id", user_id,
                [{"memory": "属于其他角色的记忆", "importance": 5, "repeat_count": 1}]
            )
            # 其他用户的记忆（不同 user_id）
            await memory_service.save_long_term_memories_batch(
                session, role_id, "other_user_id",
                [{"memory": "属于其他用户的记忆", "importance": 5, "repeat_count": 1}]
            )

        resp = await client.get(f"/avatar/{role_id}/memories")
        assert resp.status_code == 200
        data = resp.json()

        # 只有当前角色+当前用户的记忆
        assert len(data["long_term"]) == 1
        assert data["long_term"][0]["memory"] == "属于当前角色的记忆"
