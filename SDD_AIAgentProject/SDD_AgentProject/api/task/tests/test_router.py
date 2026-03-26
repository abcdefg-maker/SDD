"""
SDD 任务面板接口测试（YAML frontmatter 版本）
覆盖：frontmatter 解析、旧格式降级、progress fallback、列表/详情/PATCH/更新/移动/触发/安全防护
"""
import textwrap

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from main import app
from core.deps import get_current_user, UserInfo


# ===== 样本数据 =====

SAMPLE_TASK = textwrap.dedent("""\
    ---
    title: 测试任务标题
    type: feature
    source: sdd-task-create
    deploy: false
    related_docs:
      - specs/test.md
    created_at: "2026-03-16 10:00:00"
    create_duration: "5m"
    current_phase: developer
    started_at: "2026-03-16 10:05:00"
    finished_at: null
    execution_time: null
    test_result: passed
    progress: "2/3"
    ---

    # <span style="color:red">测试任务标题</span>

    ## <span style="color:orange">任务清单</span>

    - [x] 子任务 1
    - [x] 子任务 2
    - [ ] 子任务 3
""")

SAMPLE_TASK_2 = textwrap.dedent("""\
    ---
    title: 另一个任务
    type: fix
    source: sdd-task-create
    deploy: true
    related_docs: []
    created_at: "2026-03-15 09:00:00"
    create_duration: "3m"
    current_phase: tester
    started_at: "2026-03-15 09:10:00"
    finished_at: null
    execution_time: null
    test_result: null
    progress: "0/1"
    ---

    # <span style="color:red">另一个任务</span>

    ## <span style="color:orange">任务清单</span>

    - [ ] 修复 bug
""")

# 旧格式样本（无 YAML frontmatter），用于测试优雅降级
SAMPLE_LEGACY_TASK = textwrap.dedent("""\
    # <span style="color:red">旧格式任务</span>

    ## <span style="color:orange">元信息</span>

    | 属性 | 值 |
    |------|-----|
    | 任务类型 | chore |
    | 需要部署 | 否 |
    | 创建时间 | 2026-03-14 08:00:00 |

    ## <span style="color:orange">任务清单</span>

    - [x] 已完成步骤
    - [ ] 待完成步骤 1
    - [ ] 待完成步骤 2
""")

# 有 frontmatter 但无 progress 字段，用于测试 progress fallback
SAMPLE_NO_PROGRESS = textwrap.dedent("""\
    ---
    title: 无进度字段任务
    type: feature
    source: sdd-task-create
    deploy: false
    related_docs: []
    created_at: "2026-03-13 07:00:00"
    create_duration: "2m"
    current_phase: null
    started_at: null
    finished_at: null
    execution_time: null
    test_result: null
    ---

    # <span style="color:red">无进度字段任务</span>

    ## <span style="color:orange">任务清单</span>

    - [x] 完成 A
    - [x] 完成 B
    - [x] 完成 C
    - [ ] 待做 D
""")


# ===== Fixtures =====


@pytest.fixture
def mock_user():
    """覆盖认证依赖"""
    user = UserInfo(id=1, username="testuser", email="test@example.com")

    async def override_get_current_user():
        return user

    app.dependency_overrides[get_current_user] = override_get_current_user
    yield user
    app.dependency_overrides.clear()


@pytest.fixture
def tmp_tasks(tmp_path, monkeypatch):
    """创建临时 tasks 目录结构，包含新旧两种格式文件"""
    tasks_root = tmp_path / "tasks"
    for subdir in ["checking", "running", "success", "failed"]:
        (tasks_root / subdir).mkdir(parents=True)

    # pending 任务（根目录）— 新格式 YAML frontmatter
    (tasks_root / "20260316-100000-feature-test.md").write_text(
        SAMPLE_TASK, encoding="utf-8"
    )
    # running 任务 — 新格式 YAML frontmatter
    (tasks_root / "running" / "20260315-090000-fix-bug.md").write_text(
        SAMPLE_TASK_2, encoding="utf-8"
    )

    monkeypatch.setattr("api.task.service.TASKS_ROOT", tasks_root)
    return tasks_root


@pytest.fixture
def tmp_tasks_with_legacy(tmp_tasks):
    """在 tmp_tasks 基础上添加旧格式和无 progress 字段的文件"""
    # success 目录 — 旧格式文件（无 frontmatter）
    (tmp_tasks / "success" / "20260314-080000-chore-legacy.md").write_text(
        SAMPLE_LEGACY_TASK, encoding="utf-8"
    )
    # checking 目录 — 有 frontmatter 但无 progress 字段
    (tmp_tasks / "checking" / "20260313-070000-feature-no-progress.md").write_text(
        SAMPLE_NO_PROGRESS, encoding="utf-8"
    )
    return tmp_tasks


@pytest_asyncio.fixture
async def client(mock_user, tmp_tasks):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


@pytest_asyncio.fixture
async def client_with_legacy(mock_user, tmp_tasks_with_legacy):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


# =========================================================================
# 测试清单 1: _parse_frontmatter() 正确解析 YAML frontmatter 并分离 body
# =========================================================================


@pytest.mark.asyncio
async def test_parse_frontmatter_detail(client):
    """测试 1: frontmatter 被正确解析为 metadata dict，body 包含正文 Markdown"""
    resp = await client.get("/task/20260316-100000-feature-test.md")
    assert resp.status_code == 200
    data = resp.json()

    # metadata 应包含 frontmatter 中定义的字段
    meta = data["metadata"]
    assert meta["title"] == "测试任务标题"
    assert meta["type"] == "feature"
    assert meta["source"] == "sdd-task-create"
    assert meta["deploy"] is False
    assert meta["related_docs"] == ["specs/test.md"]
    assert meta["created_at"] == "2026-03-16 10:00:00"
    assert meta["create_duration"] == "5m"
    assert meta["current_phase"] == "developer"
    assert meta["started_at"] == "2026-03-16 10:05:00"
    assert meta["finished_at"] is None
    assert meta["execution_time"] is None
    assert meta["test_result"] == "passed"
    assert meta["progress"] == "2/3"

    # content 包含原始 Markdown（含 frontmatter）
    assert "---" in data["content"]
    assert "# <span" in data["content"]
    assert "子任务 1" in data["content"]

    # title 从 frontmatter 解析
    assert data["title"] == "测试任务标题"


# =========================================================================
# 测试清单 2: 旧格式文件优雅降级
# =========================================================================


@pytest.mark.asyncio
async def test_parse_legacy_no_frontmatter(client_with_legacy):
    """测试 2: 无 frontmatter 的旧格式文件 — title fallback 从 body 提取，metadata 为空或降级"""
    resp = await client_with_legacy.get("/task/20260314-080000-chore-legacy.md")
    assert resp.status_code == 200
    data = resp.json()

    # 旧格式文件应该不报错，title 从 body 中提取
    assert data["title"] == "旧格式任务"
    assert data["status"] == "success"

    # metadata 应为空 dict 或仅含降级解析出的少量字段（不含 YAML 字段）
    meta = data["metadata"]
    assert isinstance(meta, dict)
    # 旧格式不会有 YAML 标准字段如 type / source
    # （具体降级行为由 developer 实现决定，关键是不报错）


# =========================================================================
# 测试清单 3: progress fallback
# =========================================================================


@pytest.mark.asyncio
async def test_progress_fallback_from_checkbox(client_with_legacy):
    """测试 3: frontmatter 无 progress 字段时从 body checkbox 统计"""
    resp = await client_with_legacy.get(
        "/task/20260313-070000-feature-no-progress.md"
    )
    assert resp.status_code == 200
    data = resp.json()

    # frontmatter 无 progress，应从 checkbox 统计：3 done / 4 total → "3/4"
    assert data["progress"] == "3/4"


@pytest.mark.asyncio
async def test_progress_from_frontmatter(client):
    """frontmatter 有 progress 时直接使用，不依赖 checkbox 统计"""
    resp = await client.get("/task/20260316-100000-feature-test.md")
    assert resp.status_code == 200
    data = resp.json()

    # frontmatter 中 progress: "2/3"
    assert data["progress"] == "2/3"


# =========================================================================
# 测试清单 4: GET /task/list 返回 TaskCardItem 包含全部 12 个字段
# =========================================================================


@pytest.mark.asyncio
async def test_list_tasks_all_12_fields(client):
    """测试 4: 列表返回的 TaskCardItem 包含全部 12 个标准 YAML 字段"""
    resp = await client.get("/task/list")
    assert resp.status_code == 200
    tasks = resp.json()["tasks"]
    assert len(tasks) == 2

    # 验证 pending 任务包含所有字段
    pending = next(t for t in tasks if t["status"] == "pending")
    expected_fields = [
        "filename", "title", "status", "type", "source", "deploy",
        "related_docs", "created_at", "create_duration", "current_phase",
        "started_at", "finished_at", "execution_time", "test_result", "progress",
    ]
    for field in expected_fields:
        assert field in pending, f"缺少字段: {field}"

    # 验证具体值
    assert pending["title"] == "测试任务标题"
    assert pending["type"] == "feature"
    assert pending["source"] == "sdd-task-create"
    assert pending["deploy"] is False
    assert pending["related_docs"] == ["specs/test.md"]
    assert pending["created_at"] == "2026-03-16 10:00:00"
    assert pending["current_phase"] == "developer"
    assert pending["test_result"] == "passed"
    assert pending["progress"] == "2/3"


# =========================================================================
# 测试清单 5: GET /task/{filename} 详情 metadata dict
# =========================================================================


@pytest.mark.asyncio
async def test_detail_metadata_dict(client):
    """测试 5: 详情返回的 metadata dict 包含 frontmatter 全部字段"""
    resp = await client.get("/task/20260315-090000-fix-bug.md")
    assert resp.status_code == 200
    data = resp.json()

    meta = data["metadata"]
    assert meta["title"] == "另一个任务"
    assert meta["type"] == "fix"
    assert meta["deploy"] is True
    assert meta["related_docs"] == []
    assert meta["created_at"] == "2026-03-15 09:00:00"
    assert meta["current_phase"] == "tester"
    assert meta["test_result"] is None

    assert data["status"] == "running"
    assert data["filename"] == "20260315-090000-fix-bug.md"


# =========================================================================
# 测试清单 6: PATCH metadata 局部更新动态字段成功
# =========================================================================


@pytest.mark.asyncio
async def test_patch_metadata_partial_update(client):
    """测试 6: PATCH 更新部分动态字段，未指定字段保持不变"""
    resp = await client.patch(
        "/task/20260316-100000-feature-test.md/metadata",
        json={"updates": {"current_phase": "deployer", "progress": "3/3"}},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["success"] is True
    meta = body["metadata"]

    # 更新的字段
    assert meta["current_phase"] == "deployer"
    assert meta["progress"] == "3/3"

    # 未指定的动态字段保持原值
    assert meta["started_at"] == "2026-03-16 10:05:00"
    assert meta["test_result"] == "passed"

    # 静态字段不变
    assert meta["title"] == "测试任务标题"
    assert meta["type"] == "feature"


# =========================================================================
# 测试清单 7: PATCH 更新后 GET 验证持久化
# =========================================================================


@pytest.mark.asyncio
async def test_patch_metadata_persistence(client):
    """测试 7: PATCH 更新后通过 GET 验证字段已持久化到文件"""
    # 先 PATCH
    patch_resp = await client.patch(
        "/task/20260316-100000-feature-test.md/metadata",
        json={"updates": {"current_phase": "done", "finished_at": "2026-03-16 12:00:00"}},
    )
    assert patch_resp.status_code == 200

    # 再 GET 验证持久化
    get_resp = await client.get("/task/20260316-100000-feature-test.md")
    assert get_resp.status_code == 200
    data = get_resp.json()

    assert data["metadata"]["current_phase"] == "done"
    assert data["metadata"]["finished_at"] == "2026-03-16 12:00:00"
    # 原有字段不变
    assert data["metadata"]["title"] == "测试任务标题"
    assert data["metadata"]["type"] == "feature"


# =========================================================================
# 测试清单 8: PATCH 白名单外字段被拒绝
# =========================================================================


@pytest.mark.asyncio
async def test_patch_metadata_reject_static_fields(client):
    """测试 8: 尝试更新白名单外的静态字段（如 title）被拒绝返回 400"""
    resp = await client.patch(
        "/task/20260316-100000-feature-test.md/metadata",
        json={"updates": {"title": "恶意修改标题"}},
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_patch_metadata_reject_mixed_fields(client):
    """混合白名单内外字段时也应被拒绝"""
    resp = await client.patch(
        "/task/20260316-100000-feature-test.md/metadata",
        json={"updates": {"current_phase": "done", "type": "fix"}},
    )
    assert resp.status_code == 400


# =========================================================================
# 测试清单 9: PATCH 不存在的文件返回 404
# =========================================================================


@pytest.mark.asyncio
async def test_patch_metadata_file_not_found(client):
    """测试 9: PATCH 不存在的文件返回 404"""
    resp = await client.patch(
        "/task/nonexistent-task.md/metadata",
        json={"updates": {"current_phase": "done"}},
    )
    assert resp.status_code == 404


# =========================================================================
# 测试清单 10: 列表按 created_at 降序排序
# =========================================================================


@pytest.mark.asyncio
async def test_list_tasks_sorted_by_created_at_desc(client):
    """测试 10: 列表按 created_at 降序排列"""
    resp = await client.get("/task/list")
    assert resp.status_code == 200
    tasks = resp.json()["tasks"]
    assert len(tasks) == 2

    # 2026-03-16 在前，2026-03-15 在后
    assert tasks[0]["filename"] == "20260316-100000-feature-test.md"
    assert tasks[1]["filename"] == "20260315-090000-fix-bug.md"
    assert tasks[0]["created_at"] > tasks[1]["created_at"]


@pytest.mark.asyncio
async def test_list_sorted_with_legacy_and_mixed(client_with_legacy):
    """混合新旧格式文件时排序仍然正确（旧格式无 created_at 排最后）"""
    resp = await client_with_legacy.get("/task/list")
    assert resp.status_code == 200
    tasks = resp.json()["tasks"]
    assert len(tasks) == 4

    # 验证有 created_at 的文件按降序排在前面
    created_ats = [t.get("created_at") or "" for t in tasks]
    # 非空的 created_at 应严格递减
    non_empty = [c for c in created_ats if c]
    assert non_empty == sorted(non_empty, reverse=True)


# =========================================================================
# 测试清单 11: 路径穿越 / 非法文件名拦截
# =========================================================================


@pytest.mark.asyncio
async def test_path_traversal_blocked(client):
    """测试 11a: 路径穿越被阻止（含 .. 的文件名被拒绝）"""
    resp = await client.get("/task/..secret.md")
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_invalid_filename(client):
    """测试 11b: 非法文件名被拒绝"""
    resp = await client.get("/task/bad file!.md")
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_patch_path_traversal_blocked(client):
    """测试 11c: PATCH 端点同样拦截路径穿越"""
    resp = await client.patch(
        "/task/..%2F..%2Fetc%2Fpasswd.md/metadata",
        json={"updates": {"current_phase": "done"}},
    )
    assert resp.status_code == 400


# =========================================================================
# 保留原有测试：列表状态、详情 404、更新、移动、触发执行
# =========================================================================


@pytest.mark.asyncio
async def test_list_tasks_status(client):
    """列表包含正确的状态"""
    resp = await client.get("/task/list")
    tasks = resp.json()["tasks"]
    statuses = {t["filename"]: t["status"] for t in tasks}
    assert statuses["20260316-100000-feature-test.md"] == "pending"
    assert statuses["20260315-090000-fix-bug.md"] == "running"


@pytest.mark.asyncio
async def test_get_task_not_found(client):
    """不存在的任务返回 404"""
    resp = await client.get("/task/nonexistent.md")
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_update_task(client, tmp_tasks):
    """更新任务内容"""
    new_content = "---\ntitle: 更新后\ntype: feature\n---\n\n# 更新后的内容\n\n新内容"
    resp = await client.put(
        "/task/20260316-100000-feature-test.md",
        json={"content": new_content},
    )
    assert resp.status_code == 200
    # 验证文件已更新
    file_path = tmp_tasks / "20260316-100000-feature-test.md"
    assert file_path.read_text(encoding="utf-8") == new_content


@pytest.mark.asyncio
async def test_move_task(client, tmp_tasks):
    """移动任务到 success"""
    resp = await client.post(
        "/task/20260316-100000-feature-test.md/move",
        json={"target_status": "success"},
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "success"
    # 验证文件已移动
    assert not (tmp_tasks / "20260316-100000-feature-test.md").exists()
    assert (tmp_tasks / "success" / "20260316-100000-feature-test.md").exists()


@pytest.mark.asyncio
async def test_move_task_invalid_status(client):
    """移动到无效状态返回 400"""
    resp = await client.post(
        "/task/20260316-100000-feature-test.md/move",
        json={"target_status": "invalid"},
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_move_task_same_status(client):
    """移动到相同状态成功（无操作）"""
    resp = await client.post(
        "/task/20260316-100000-feature-test.md/move",
        json={"target_status": "pending"},
    )
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_trigger_run(client, tmp_tasks):
    """触发执行将 pending 任务移到 running"""
    resp = await client.post(
        "/task/trigger-run",
        json={"filename": "20260316-100000-feature-test.md"},
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "running"
    assert (tmp_tasks / "running" / "20260316-100000-feature-test.md").exists()


@pytest.mark.asyncio
async def test_trigger_run_not_pending(client):
    """非 pending 状态任务无法触发执行"""
    resp = await client.post(
        "/task/trigger-run",
        json={"filename": "20260315-090000-fix-bug.md"},
    )
    assert resp.status_code == 400
    assert "pending" in resp.json()["detail"]
