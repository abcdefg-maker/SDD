"""
分身创建相关 API 接口测试

覆盖:
  POST   /avatar/create                  创建分身
  GET    /avatar/list                    获取角色列表
  GET    /avatar/{role_id}               获取分身详情
  PUT    /avatar/{role_id}               更新分身画像
  POST   /avatar/{role_id}/upload-avatar  上传分身头像
  POST   /avatar/{role_id}/regenerate    重新生成画像
  后台画像生成完整流程
"""
from unittest.mock import patch, AsyncMock

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport

from main import app
from core.database import get_db_session
from core.deps import get_current_user, UserInfo
from api.avatar import service as avatar_service
from conftest import TestSessionLocal


# ========== 依赖覆盖 ==========

async def override_get_db_session():
    async with TestSessionLocal() as session:
        yield session


async def override_get_current_user():
    return UserInfo(id=1, username="testuser", email="test@example.com")


app.dependency_overrides[get_db_session] = override_get_db_session


# ========== Fixtures ==========

@pytest.fixture(autouse=True)
def setup_auth_override():
    """每个测试前注入 FakeUser，测试后清理，避免污染其他测试模块"""
    app.dependency_overrides[get_current_user] = override_get_current_user
    yield
    app.dependency_overrides.pop(get_current_user, None)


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


# ========== POST /avatar/create ==========

class TestCreateAvatar:
    """创建分身接口"""

    @pytest.mark.asyncio
    async def test_success(self, client):
        """创建分身 - 返回 role_id 和 generating 状态"""
        with patch("api.avatar.router._generate_avatar_background", new_callable=AsyncMock):
            resp = await client.post(
                "/avatar/create", json={"description": "一个热爱编程的工程师"}
            )
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "generating"
        assert data["role_id"]
        assert data["message"] == "画像生成中"

    @pytest.mark.asyncio
    async def test_multiple_avatars(self, client):
        """同一用户创建多个角色 - role_id 不重复"""
        with patch("api.avatar.router._generate_avatar_background", new_callable=AsyncMock):
            resp1 = await client.post(
                "/avatar/create", json={"description": "工程师"}
            )
            resp2 = await client.post(
                "/avatar/create", json={"description": "设计师"}
            )
        assert resp1.json()["role_id"] != resp2.json()["role_id"]

    @pytest.mark.asyncio
    async def test_without_auth(self, client):
        """未认证 - 返回 401"""
        original = app.dependency_overrides.pop(get_current_user)
        try:
            resp = await client.post(
                "/avatar/create", json={"description": "测试"}
            )
            assert resp.status_code == 401
        finally:
            app.dependency_overrides[get_current_user] = original


# ========== GET /avatar/list ==========

class TestListAvatars:
    """获取角色列表接口"""

    @pytest.mark.asyncio
    async def test_empty_list(self, client):
        """空列表"""
        resp = await client.get("/avatar/list")
        assert resp.status_code == 200
        assert resp.json()["avatars"] == []

    @pytest.mark.asyncio
    async def test_with_data(self, client):
        """有数据 - 返回当前用户的所有角色"""
        with patch("api.avatar.router._generate_avatar_background", new_callable=AsyncMock):
            await client.post("/avatar/create", json={"description": "工程师"})
            await client.post("/avatar/create", json={"description": "设计师"})

        resp = await client.get("/avatar/list")
        assert resp.status_code == 200
        avatars = resp.json()["avatars"]
        assert len(avatars) == 2
        descriptions = {a["description"] for a in avatars}
        assert descriptions == {"工程师", "设计师"}

    @pytest.mark.asyncio
    async def test_without_auth(self, client):
        """未认证 - 返回 401"""
        original = app.dependency_overrides.pop(get_current_user)
        try:
            resp = await client.get("/avatar/list")
            assert resp.status_code == 401
        finally:
            app.dependency_overrides[get_current_user] = original


# ========== GET /avatar/{role_id} ==========

class TestGetAvatar:
    """获取分身详情接口"""

    @pytest.mark.asyncio
    async def test_generating_status(self, client, created_role_id):
        """generating 状态 - 画像字段为 None"""
        resp = await client.get(f"/avatar/{created_role_id}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["role_id"] == created_role_id
        assert data["status"] == "generating"
        assert data["description"] == "一个热爱编程的工程师"
        # 画像尚未生成
        assert data["name"] is None
        assert data["big_five"] is None
        assert data["schwartz_values"] is None
        assert data["example_dialogues"] is None

    @pytest.mark.asyncio
    async def test_completed_status(self, client, created_role_id, mock_gpt):
        """completed 状态 - 画像已填充"""
        async with TestSessionLocal() as session:
            with patch("api.avatar.service.async_gpt", mock_gpt):
                await avatar_service.generate_avatar_profile(session, created_role_id)

        resp = await client.get(f"/avatar/{created_role_id}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "completed"
        assert data["name"] == "张三"
        assert data["gender"] == "男"
        assert data["big_five"] is not None
        assert "O" in data["big_five"]
        assert data["schwartz_values"] is not None
        assert isinstance(data["example_dialogues"], list)
        assert len(data["example_dialogues"]) > 0

    @pytest.mark.asyncio
    async def test_not_found(self, client):
        """不存在 - 返回 404"""
        resp = await client.get("/avatar/nonexistent_id")
        assert resp.status_code == 404

    @pytest.mark.asyncio
    async def test_without_auth(self, client, created_role_id):
        """未认证 - 返回 401"""
        original = app.dependency_overrides.pop(get_current_user)
        try:
            resp = await client.get(f"/avatar/{created_role_id}")
            assert resp.status_code == 401
        finally:
            app.dependency_overrides[get_current_user] = original


# ========== PUT /avatar/{role_id} ==========

class TestUpdateAvatar:
    """更新分身画像接口"""

    @pytest.mark.asyncio
    async def test_success(self, client, created_role_id):
        """更新成功 - 字段生效"""
        resp = await client.put(
            f"/avatar/{created_role_id}",
            json={"name": "新名字", "interests": "篮球、足球"},
        )
        assert resp.status_code == 200
        assert resp.json()["success"] is True

        # 验证更新已持久化
        get_resp = await client.get(f"/avatar/{created_role_id}")
        data = get_resp.json()
        assert data["name"] == "新名字"
        assert data["interests"] == "篮球、足球"

    @pytest.mark.asyncio
    async def test_update_description(self, client, created_role_id):
        """更新 creation 字段 description"""
        resp = await client.put(
            f"/avatar/{created_role_id}",
            json={"description": "新描述"},
        )
        assert resp.status_code == 200

        get_resp = await client.get(f"/avatar/{created_role_id}")
        assert get_resp.json()["description"] == "新描述"

    @pytest.mark.asyncio
    async def test_empty_body(self, client, created_role_id):
        """空更新 - 返回 400"""
        resp = await client.put(f"/avatar/{created_role_id}", json={})
        assert resp.status_code == 400

    @pytest.mark.asyncio
    async def test_not_found(self, client):
        """不存在的 role_id - 返回 404"""
        resp = await client.put(
            "/avatar/nonexistent", json={"description": "测试"}
        )
        assert resp.status_code == 404

    @pytest.mark.asyncio
    async def test_birthdate_valid(self, client, created_role_id):
        """有效 birthdate 格式"""
        resp = await client.put(
            f"/avatar/{created_role_id}",
            json={"birthdate": "1995-06-15"},
        )
        assert resp.status_code == 200

        get_resp = await client.get(f"/avatar/{created_role_id}")
        assert get_resp.json()["birthdate"] == "1995-06-15"

    @pytest.mark.asyncio
    async def test_birthdate_invalid(self, client, created_role_id):
        """无效 birthdate 格式 - 返回 400"""
        resp = await client.put(
            f"/avatar/{created_role_id}",
            json={"birthdate": "not-a-date"},
        )
        assert resp.status_code == 400

    @pytest.mark.asyncio
    async def test_without_auth(self, client, created_role_id):
        """未认证 - 返回 401"""
        original = app.dependency_overrides.pop(get_current_user)
        try:
            resp = await client.put(
                f"/avatar/{created_role_id}", json={"name": "x"}
            )
            assert resp.status_code == 401
        finally:
            app.dependency_overrides[get_current_user] = original


# ========== DELETE /avatar/{role_id} ==========

class TestDeleteAvatar:
    """删除分身接口"""

    @pytest.mark.asyncio
    async def test_success(self, client, created_role_id):
        """删除成功 - 软删除"""
        resp = await client.delete(f"/avatar/{created_role_id}")
        assert resp.status_code == 200
        assert resp.json()["success"] is True
        assert resp.json()["message"] == "删除成功"

    @pytest.mark.asyncio
    async def test_deleted_not_in_list(self, client, created_role_id):
        """删除后不出现在列表中"""
        await client.delete(f"/avatar/{created_role_id}")
        resp = await client.get("/avatar/list")
        assert resp.status_code == 200
        role_ids = [a["role_id"] for a in resp.json()["avatars"]]
        assert created_role_id not in role_ids

    @pytest.mark.asyncio
    async def test_deleted_still_accessible(self, client, created_role_id):
        """删除后仍可通过 GET 访问（软删除，status=deleted）"""
        await client.delete(f"/avatar/{created_role_id}")
        resp = await client.get(f"/avatar/{created_role_id}")
        assert resp.status_code == 200
        assert resp.json()["status"] == "deleted"

    @pytest.mark.asyncio
    async def test_delete_twice(self, client, created_role_id):
        """重复删除 - 返回 404"""
        await client.delete(f"/avatar/{created_role_id}")
        resp = await client.delete(f"/avatar/{created_role_id}")
        assert resp.status_code == 404

    @pytest.mark.asyncio
    async def test_not_found(self, client):
        """不存在的 role_id - 返回 404"""
        resp = await client.delete("/avatar/nonexistent_id")
        assert resp.status_code == 404

    @pytest.mark.asyncio
    async def test_without_auth(self, client, created_role_id):
        """未认证 - 返回 401"""
        original = app.dependency_overrides.pop(get_current_user)
        try:
            resp = await client.delete(f"/avatar/{created_role_id}")
            assert resp.status_code == 401
        finally:
            app.dependency_overrides[get_current_user] = original


# ========== POST /avatar/{role_id}/upload-avatar ==========

class TestUploadAvatar:
    """上传分身头像接口"""

    @pytest.mark.asyncio
    async def test_success(self, client, created_role_id, tmp_path):
        """上传成功 - 返回 avatar_url"""
        png_bytes = (
            b"\x89PNG\r\n\x1a\n"  # PNG signature
            + b"\x00" * 100       # minimal body (enough for test)
        )
        with patch("api.avatar.router.AVATAR_UPLOAD_DIR", str(tmp_path)):
            resp = await client.post(
                f"/avatar/{created_role_id}/upload-avatar",
                files={"file": ("avatar.png", png_bytes, "image/png")},
            )
        assert resp.status_code == 200
        data = resp.json()
        assert data["success"] is True
        assert data["avatar_url"].endswith(".png")

        # 验证 avatar_url 已写入数据库
        get_resp = await client.get(f"/avatar/{created_role_id}")
        assert get_resp.json()["avatar_url"] is not None

    @pytest.mark.asyncio
    async def test_invalid_format(self, client, created_role_id):
        """不支持的格式 - 返回 400"""
        resp = await client.post(
            f"/avatar/{created_role_id}/upload-avatar",
            files={"file": ("avatar.gif", b"GIF89a", "image/gif")},
        )
        assert resp.status_code == 400
        assert "仅支持" in resp.json()["detail"]

    @pytest.mark.asyncio
    async def test_file_too_large(self, client, created_role_id):
        """文件过大 - 返回 400"""
        big_file = b"\x00" * (5 * 1024 * 1024 + 1)  # 5MB + 1 byte
        with patch("api.avatar.router.AVATAR_UPLOAD_DIR", "/tmp"):
            resp = await client.post(
                f"/avatar/{created_role_id}/upload-avatar",
                files={"file": ("avatar.png", big_file, "image/png")},
            )
        assert resp.status_code == 400
        assert "5MB" in resp.json()["detail"]

    @pytest.mark.asyncio
    async def test_without_auth(self, client, created_role_id):
        """未认证 - 返回 401"""
        original = app.dependency_overrides.pop(get_current_user)
        try:
            resp = await client.post(
                f"/avatar/{created_role_id}/upload-avatar",
                files={"file": ("avatar.png", b"\x89PNG", "image/png")},
            )
            assert resp.status_code == 401
        finally:
            app.dependency_overrides[get_current_user] = original


# ========== POST /avatar/{role_id}/regenerate ==========

class TestRegenerateAvatar:
    """重新生成画像接口"""

    @pytest.mark.asyncio
    async def test_success(self, client, created_role_id, mock_gpt):
        """重新生成 - 返回 generating 状态"""
        # 先让画像生成完成（created_role_id 初始为 generating）
        async with TestSessionLocal() as session:
            with patch("api.avatar.service.async_gpt", mock_gpt):
                await avatar_service.generate_avatar_profile(session, created_role_id)

        with patch("api.avatar.router._regenerate_avatar_background", new_callable=AsyncMock):
            resp = await client.post(
                f"/avatar/{created_role_id}/regenerate", json={}
            )
        assert resp.status_code == 200
        data = resp.json()
        assert data["role_id"] == created_role_id
        assert data["status"] == "generating"
        assert data["message"] == "画像重新生成中"

    @pytest.mark.asyncio
    async def test_with_new_description(self, client, created_role_id, mock_gpt):
        """传入新 description - 覆盖原描述"""
        # 先让画像生成完成
        async with TestSessionLocal() as session:
            with patch("api.avatar.service.async_gpt", mock_gpt):
                await avatar_service.generate_avatar_profile(session, created_role_id)

        with patch("api.avatar.router._regenerate_avatar_background", new_callable=AsyncMock):
            resp = await client.post(
                f"/avatar/{created_role_id}/regenerate",
                json={"description": "一个喜欢音乐的设计师"},
            )
        assert resp.status_code == 200

        # 验证 description 已更新
        get_resp = await client.get(f"/avatar/{created_role_id}")
        assert get_resp.json()["description"] == "一个喜欢音乐的设计师"

    @pytest.mark.asyncio
    async def test_reject_when_generating(self, client, created_role_id):
        """status=generating 时拒绝 - 返回 400"""
        # created_role_id 初始状态就是 generating
        resp = await client.post(
            f"/avatar/{created_role_id}/regenerate", json={}
        )
        assert resp.status_code == 400
        assert "正在生成中" in resp.json()["detail"]

    @pytest.mark.asyncio
    async def test_after_completed(self, client, created_role_id, mock_gpt):
        """completed 状态下可以重新生成"""
        # 先让画像生成完成
        async with TestSessionLocal() as session:
            with patch("api.avatar.service.async_gpt", mock_gpt):
                await avatar_service.generate_avatar_profile(session, created_role_id)

        # 验证已 completed
        get_resp = await client.get(f"/avatar/{created_role_id}")
        assert get_resp.json()["status"] == "completed"

        # 触发重新生成
        with patch("api.avatar.router._regenerate_avatar_background", new_callable=AsyncMock):
            resp = await client.post(
                f"/avatar/{created_role_id}/regenerate", json={}
            )
        assert resp.status_code == 200
        assert resp.json()["status"] == "generating"

    @pytest.mark.asyncio
    async def test_after_failed(self, client, created_role_id):
        """failed 状态下可以重新生成"""
        # 先让画像生成失败
        bad_gpt = AsyncMock()
        bad_gpt.get_json_completion = AsyncMock(return_value=("not json", None))
        async with TestSessionLocal() as session:
            with patch("api.avatar.service.async_gpt", bad_gpt):
                await avatar_service.generate_avatar_profile(session, created_role_id)

        get_resp = await client.get(f"/avatar/{created_role_id}")
        assert get_resp.json()["status"] == "failed"

        # 触发重新生成
        with patch("api.avatar.router._regenerate_avatar_background", new_callable=AsyncMock):
            resp = await client.post(
                f"/avatar/{created_role_id}/regenerate", json={}
            )
        assert resp.status_code == 200
        assert resp.json()["status"] == "generating"

    @pytest.mark.asyncio
    async def test_not_found(self, client):
        """不存在的 role_id - 返回 404"""
        resp = await client.post(
            "/avatar/nonexistent/regenerate", json={}
        )
        assert resp.status_code == 404

    @pytest.mark.asyncio
    async def test_without_auth(self, client, created_role_id):
        """未认证 - 返回 401"""
        original = app.dependency_overrides.pop(get_current_user)
        try:
            resp = await client.post(
                f"/avatar/{created_role_id}/regenerate", json={}
            )
            assert resp.status_code == 401
        finally:
            app.dependency_overrides[get_current_user] = original


# ========== 后台画像生成完整流程 ==========

class TestAvatarGenerationFlow:
    """分身创建 → 后台生成 → 画像完整 的端到端流程"""

    @pytest.mark.asyncio
    async def test_full_flow(self, client, mock_gpt):
        """创建 → 后台生成 → 查询 completed 画像"""
        # 1. 创建分身
        with patch("api.avatar.router._generate_avatar_background", new_callable=AsyncMock):
            create_resp = await client.post(
                "/avatar/create", json={"description": "一个热爱科技的年轻工程师"}
            )
        role_id = create_resp.json()["role_id"]

        # 2. 此时状态为 generating，画像为空
        resp = await client.get(f"/avatar/{role_id}")
        assert resp.json()["status"] == "generating"
        assert resp.json()["name"] is None

        # 3. 模拟后台生成画像
        async with TestSessionLocal() as session:
            with patch("api.avatar.service.async_gpt", mock_gpt):
                success = await avatar_service.generate_avatar_profile(session, role_id)
        assert success is True

        # 4. 验证画像已完整
        resp = await client.get(f"/avatar/{role_id}")
        data = resp.json()
        assert data["status"] == "completed"
        assert data["name"] == "张三"
        assert data["gender"] == "男"
        assert data["country"] == "中国"
        assert data["occupation"] == "软件工程师"
        assert data["speaking_style"] is not None
        assert data["catchphrases"] is not None
        assert data["big_five"]["O"]["score"] == 75
        assert data["schwartz_values"]["self_direction"]["score"] == 80
        assert len(data["example_dialogues"]) == 2

        # 5. 角色列表中也可见
        list_resp = await client.get("/avatar/list")
        avatars = list_resp.json()["avatars"]
        assert len(avatars) == 1
        assert avatars[0]["status"] == "completed"

    @pytest.mark.asyncio
    async def test_generation_failure_invalid_gpt_response(self, client):
        """GPT 返回无效数据 → status 变为 failed"""
        with patch("api.avatar.router._generate_avatar_background", new_callable=AsyncMock):
            create_resp = await client.post(
                "/avatar/create", json={"description": "测试失败场景"}
            )
        role_id = create_resp.json()["role_id"]

        # Mock GPT 返回无效 JSON
        bad_gpt = AsyncMock()
        bad_gpt.get_json_completion = AsyncMock(return_value=("not json", None))

        async with TestSessionLocal() as session:
            with patch("api.avatar.service.async_gpt", bad_gpt):
                success = await avatar_service.generate_avatar_profile(session, role_id)
        assert success is False

        resp = await client.get(f"/avatar/{role_id}")
        assert resp.json()["status"] == "failed"

    @pytest.mark.asyncio
    async def test_generation_failure_missing_big_five_keys(self, client):
        """GPT 返回大五人格缺少必需 key → status 变为 failed"""
        import json as json_mod
        with patch("api.avatar.router._generate_avatar_background", new_callable=AsyncMock):
            create_resp = await client.post(
                "/avatar/create", json={"description": "测试缺少字段"}
            )
        role_id = create_resp.json()["role_id"]

        # 大五人格只返回 3 个维度（缺少 A, N）
        incomplete_big_five = {
            "O": {"score": 75, "desc": "x"},
            "C": {"score": 80, "desc": "x"},
            "E": {"score": 60, "desc": "x"},
        }

        async def mock_json_completion(messages, model=None, temperature=None):
            content = messages[0]["content"] if messages else ""
            if "大五人格" in content or "Big Five" in content:
                return json_mod.dumps(incomplete_big_five), None
            if "Schwartz" in content:
                return json_mod.dumps({"self_direction": {"score": 80, "desc": "x"}}), None
            if "基础信息" in content:
                return json_mod.dumps({"name": "测试"}), None
            if "对话示例" in content:
                return json_mod.dumps([]), None
            return json_mod.dumps({}), None

        bad_gpt = AsyncMock()
        bad_gpt.get_json_completion = AsyncMock(side_effect=mock_json_completion)

        async with TestSessionLocal() as session:
            with patch("api.avatar.service.async_gpt", bad_gpt):
                success = await avatar_service.generate_avatar_profile(session, role_id)
        assert success is False

        resp = await client.get(f"/avatar/{role_id}")
        assert resp.json()["status"] == "failed"

    @pytest.mark.asyncio
    async def test_generation_exception_handling(self, client):
        """GPT 调用抛异常 → status 变为 failed"""
        with patch("api.avatar.router._generate_avatar_background", new_callable=AsyncMock):
            create_resp = await client.post(
                "/avatar/create", json={"description": "测试异常"}
            )
        role_id = create_resp.json()["role_id"]

        error_gpt = AsyncMock()
        error_gpt.get_json_completion = AsyncMock(
            side_effect=Exception("GPT API timeout")
        )

        async with TestSessionLocal() as session:
            with patch("api.avatar.service.async_gpt", error_gpt):
                success = await avatar_service.generate_avatar_profile(session, role_id)
        assert success is False

        resp = await client.get(f"/avatar/{role_id}")
        assert resp.json()["status"] == "failed"

    @pytest.mark.asyncio
    async def test_regenerate_full_flow(self, client, mock_gpt):
        """创建 → 生成完成 → 重新生成 → 新画像完整"""
        # 1. 创建并生成画像
        with patch("api.avatar.router._generate_avatar_background", new_callable=AsyncMock):
            create_resp = await client.post(
                "/avatar/create", json={"description": "一个程序员"}
            )
        role_id = create_resp.json()["role_id"]

        async with TestSessionLocal() as session:
            with patch("api.avatar.service.async_gpt", mock_gpt):
                await avatar_service.generate_avatar_profile(session, role_id)

        resp = await client.get(f"/avatar/{role_id}")
        assert resp.json()["status"] == "completed"
        assert resp.json()["name"] == "张三"

        # 2. 触发重新生成
        with patch("api.avatar.router._regenerate_avatar_background", new_callable=AsyncMock):
            regen_resp = await client.post(
                f"/avatar/{role_id}/regenerate",
                json={"description": "一个喜欢音乐的设计师"},
            )
        assert regen_resp.json()["status"] == "generating"

        # 3. 模拟后台重新生成
        async with TestSessionLocal() as session:
            with patch("api.avatar.service.async_gpt", mock_gpt):
                success = await avatar_service.regenerate_avatar_profile(session, role_id)
        assert success is True

        # 4. 验证新画像已完整
        resp = await client.get(f"/avatar/{role_id}")
        data = resp.json()
        assert data["status"] == "completed"
        assert data["description"] == "一个喜欢音乐的设计师"
        assert data["name"] == "张三"
        assert data["big_five"] is not None
