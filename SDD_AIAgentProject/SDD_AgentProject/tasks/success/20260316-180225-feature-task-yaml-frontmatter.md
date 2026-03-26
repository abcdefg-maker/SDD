---
title: 任务元信息迁移 — Markdown 表格 → YAML frontmatter
type: feature
source: sdd-task-create
deploy: false
related_docs: []
created_at: "2026-03-16 18:02:25"
create_duration: "10m"
current_phase: done
started_at: "2026-03-16 18:17:02"
finished_at: "2026-03-16 19:20:39"
execution_time: "63m 37s"
test_result: passed
progress: "14/14"
---

# <span style="color:red">任务元信息迁移 — Markdown 表格 → YAML frontmatter</span>

## <span style="color:orange">需求说明</span>

任务面板页面中显示的任务信息（除 status 由目录位置决定），全部从文件开头的 YAML frontmatter 中读取。流水线各阶段可通过 PATCH API 或直接编辑文件更新元信息，实现任务状态的实时追踪。

### <span style="color:#DA70D6">变更要点</span>

1. 元信息格式从 Markdown 表格迁移到 YAML frontmatter（`---` 分隔）
2. 标准化 12 个字段（静态 6 + 动态 6）
3. 后端解析逻辑从正则改为 `yaml.safe_load`
4. 新增 PATCH 端点供流水线 Agent 局部更新元信息
5. sdd-task-run Skill 在各阶段转换时更新元信息
6. sdd-task-create Skill 模板改为 YAML frontmatter
7. 各 Agent 指令补充元信息更新说明

### <span style="color:#DA70D6">标准字段集（12 个）</span>

```yaml
---
# === 静态字段（创建时写入）===
title: 任务名称
type: feature              # feature/fix/optimize/refactor/chore/hotfix/doc-only
source: sdd-task-create    # sdd-task-create / sdd-task-create（计划导入）
deploy: false              # true / false
related_docs:              # 关联设计文档列表
  - specs/xxx.md
created_at: "YYYY-MM-DD HH:MM:SS"
create_duration: "Xm Ys"

# === 动态字段（流水线更新）===
current_phase: null        # tester / developer / deployer / done
started_at: null           # 执行开始时间
finished_at: null          # 执行结束时间
execution_time: null       # finished_at - started_at
test_result: null          # passed / failed
progress: "0/N"            # done/total
---
```

### <span style="color:#DA70D6">各阶段元信息更新职责</span>

| 阶段 | 执行者 | 更新字段 |
|------|--------|---------|
| 流水线启动 | sdd-task-run | `started_at`、`current_phase: tester` |
| 测试完成 | sdd-task-run | `current_phase: developer`、`test_result: passed` |
| 每完成一个子任务 | sdd-developer | `progress: "N/M"` |
| 编码全部完成 | sdd-task-run | `current_phase: deployer`（或 `done`） |
| 部署完成 | sdd-task-run | `current_phase: done`、`finished_at`、`execution_time` |
| 任何阶段失败 | sdd-task-run | `test_result: failed`，保留 `current_phase` 指示失败阶段 |

## <span style="color:orange">整体方案说明</span>

### <span style="color:#DA70D6">1. 后端解析重写（api/task/service.py）</span>

替换现有 4 个正则解析函数为 YAML frontmatter 解析：

- `_parse_frontmatter(content: str) -> tuple[dict, str]` — 分离 YAML 头和正文 body，用 `yaml.safe_load` 解析
- `_update_frontmatter(content: str, updates: dict) -> str` — 读取现有 frontmatter → 合并 updates → `yaml.dump` 写回，保留 body 不变
- `update_task_metadata(filename: str, updates: dict) -> dict` — 定位文件 → 调用 `_update_frontmatter` → 写回磁盘 → 返回更新后的 frontmatter
- 保留 `_count_checkboxes()` 作为 progress fallback（frontmatter 有 progress 用 frontmatter，否则从 body checkbox 统计）
- 删除 `_parse_title()`、`_parse_metadata()`
- 改写 `_scan_dir_tasks()` 和 `get_task_detail()` 从 frontmatter dict 构建响应

### <span style="color:#DA70D6">2. 响应模型更新（api/task/schemas.py）</span>

`TaskCardItem` 字段对齐 12 个 YAML 字段：

```python
class TaskCardItem(BaseModel):
    filename: str
    title: str
    status: str                          # 由目录决定
    type: str | None = None
    source: str | None = None
    deploy: bool = False
    related_docs: list[str] = []
    created_at: str | None = None
    create_duration: str | None = None
    current_phase: str | None = None
    started_at: str | None = None
    finished_at: str | None = None
    execution_time: str | None = None
    test_result: str | None = None
    progress: str | None = None          # "5/8"

class TaskDetailResponse(BaseModel):
    filename: str
    status: str
    title: str
    content: str                         # 原始 Markdown（含 frontmatter）
    metadata: dict                       # frontmatter 解析后的完整 dict
    progress: str | None = None          # "5/8"
```

新增请求模型：

```python
class UpdateMetadataRequest(BaseModel):
    updates: dict                        # 要更新的字段键值对（仅限动态字段白名单）
```

### <span style="color:#DA70D6">3.1 PATCH 端点字段白名单</span>

PATCH 端点只允许更新 6 个动态字段，拒绝修改静态字段：

```python
UPDATABLE_FIELDS = {"current_phase", "started_at", "finished_at", "execution_time", "test_result", "progress"}
```

请求中包含白名单外的字段时返回 400。

### <span style="color:#DA70D6">3. 新增 PATCH 端点（api/task/router.py）</span>

```
PATCH /task/{filename}/metadata
Body: { "updates": { "current_phase": "developer", "progress": "3/8" } }
Response: { "success": true, "metadata": { ... } }
```

流水线 Agent 和 Orchestrator 通过此端点局部更新元信息。

### <span style="color:#DA70D6">4. 测试更新（api/task/tests/test_router.py）</span>

- `SAMPLE_TASK` / `SAMPLE_TASK_2` 改为 YAML frontmatter 格式
- 新增 PATCH metadata 端点测试
- 调整现有断言适配新的响应结构

### <span style="color:#DA70D6">5. 依赖（requirements.txt）</span>

新增 `pyyaml`。

### <span style="color:#DA70D6">6. 已完成任务文件迁移（tasks/success/，全部 7 个）</span>

将 `tasks/success/` 下全部 7 个已完成任务文件的元信息转换为 YAML frontmatter，保留正文不变。动态字段根据已有信息填充（如 `current_phase: done`、`test_result: passed`），缺失的标 null。

文件列表：
- `20260313-152247-feature-avatar-detail-memory-panel.md`
- `20260313-182645-feature-game-regenesis-project-scaffold-and-pipeline.md`
- `20260316-165551-feature-sdd-task-panel.md`
- `align-fix-20260305-180000.md`
- `doc-sync-2026-03-05.md`
- `feature-memory-architecture-refactor-20260311-192516.md`
- `skill-development-plan.md`

### <span style="color:#DA70D6">7. sdd-task-create Skill 模板更新</span>

`.claude/skills/sdd-task-create/SKILL.md` 中的任务文件模板：
- 元信息从 Markdown 表格改为 YAML frontmatter
- 字段集对齐 12 个标准字段
- 静态字段在创建时写入，动态字段初始化为 null

### <span style="color:#DA70D6">8. sdd-task-run Skill 更新</span>

`.claude/skills/sdd-task-run/SKILL.md` 补充各阶段的元信息更新逻辑：
- Step 0：写入 `started_at`、`current_phase: tester`
- Step 1 完成：更新 `current_phase: developer`、`test_result`
- Step 2 子任务完成：指示 developer 更新 `progress`
- Step 2 全部完成：更新 `current_phase: deployer`（或 done）
- Step 3 完成：更新 `current_phase: done`、`finished_at`、`execution_time`
- 失败时：更新 `test_result: failed`，保留 `current_phase`
- 读取任务类型字段从 `任务类型` 改为 frontmatter `type`
- 最终汇报从追加 Markdown 表格行改为更新 frontmatter 字段

### <span style="color:#DA70D6">9. Agent 指令更新</span>

`sdd-developer.md`：完成子任务后更新 frontmatter `progress` 字段（通过 PATCH API 或直接编辑文件）。

`sdd-tester.md`、`sdd-deployer.md`：知晓 YAML frontmatter 格式，报告追加到正文末尾（不修改 frontmatter，由 Orchestrator 负责）。

## <span style="color:orange">涉及文件</span>

**修改（后端）：**
- `requirements.txt` — 新增 pyyaml
- `api/task/service.py` — 重写解析逻辑
- `api/task/schemas.py` — 更新响应模型
- `api/task/router.py` — 新增 PATCH 端点
- `api/task/tests/test_router.py` — 适配新格式

**修改（前端 Airvana/web）：**
- `src/types/task.ts` — 类型定义对齐新字段
- `src/components/TaskKanbanBoard.tsx` — 适配 progress 字符串 + 字段重命名
- `src/components/TaskFlowChart.tsx` — 同上
- `src/components/TaskDetailModal.tsx` — 同上

**修改（已有任务文件，全部 7 个）：**
- `tasks/success/20260313-152247-feature-avatar-detail-memory-panel.md`
- `tasks/success/20260313-182645-feature-game-regenesis-project-scaffold-and-pipeline.md`
- `tasks/success/20260316-165551-feature-sdd-task-panel.md`
- `tasks/success/align-fix-20260305-180000.md`
- `tasks/success/doc-sync-2026-03-05.md`
- `tasks/success/feature-memory-architecture-refactor-20260311-192516.md`
- `tasks/success/skill-development-plan.md`

**修改（Skill/Agent）：**
- `.claude/skills/sdd-task-create/SKILL.md` — 模板改为 YAML frontmatter
- `.claude/skills/sdd-task-run/SKILL.md` — 补充各阶段元信息更新逻辑
- `.claude/agents/sdd-developer.md` — 补充 progress 更新指令
- `.claude/agents/sdd-tester.md` — 知晓新格式
- `.claude/agents/sdd-deployer.md` — 知晓新格式

**修改（项目文档）：**
- `CLAUDE.md` — API 接口表新增 PATCH 端点

## <span style="color:orange">约束</span>

- status 仍由目录位置决定，不存入 YAML frontmatter
- `yaml.safe_load` 解析，不使用 `yaml.load`（安全）
- `yaml.dump` 使用 `allow_unicode=True, default_flow_style=False, sort_keys=False` 保证中文和字段顺序
- frontmatter 更新是原子操作：读文件 → 改 dict → 写文件，不做部分文本替换
- PATCH 端点仅允许更新 6 个动态字段（白名单），静态字段不可通过 API 修改
- progress fallback：frontmatter 有值用 frontmatter，否则从 body checkbox 实时统计
- 旧格式文件（无 YAML frontmatter）解析时优雅降级，不报错
- 并发写入不加锁（当前单用户+串行流水线场景风险极低，文档标注此限制）

## <span style="color:orange">任务清单</span>

- [x] 子任务 1：`requirements.txt` 新增 `pyyaml` 依赖
- [x] 子任务 2：`api/task/service.py` 重写 — 新增 `_parse_frontmatter()`、`_update_frontmatter()`、`update_task_metadata()`，保留 `_count_checkboxes()` 作为 fallback，删除 `_parse_title()`、`_parse_metadata()`，改写 `_scan_dir_tasks()` 和 `get_task_detail()`，新增 `UPDATABLE_FIELDS` 白名单
- [x] 子任务 3：`api/task/schemas.py` 更新 — `TaskCardItem` 和 `TaskDetailResponse` 字段对齐 12 个 YAML 字段，新增 `UpdateMetadataRequest`
- [x] 子任务 4：`api/task/router.py` 新增 `PATCH /{filename}/metadata` 端点（含白名单校验）
- [x] 子任务 5：`api/task/tests/test_router.py` 更新 — 样本数据改为 YAML frontmatter，新增 PATCH 测试（含白名单拦截、更新后 GET 验证持久化），调整断言
- [x] 子任务 6：迁移 `tasks/success/` 下全部 7 个已完成任务文件为 YAML frontmatter 格式
- [x] 子任务 7：前端适配 — `types/task.ts` 类型定义对齐，`TaskKanbanBoard.tsx`、`TaskFlowChart.tsx`、`TaskDetailModal.tsx` 适配 progress 字符串格式 + 字段重命名（task_type→type, needs_deploy→deploy）
- [x] 子任务 8：`.claude/skills/sdd-task-create/SKILL.md` 模板更新为 YAML frontmatter
- [x] 子任务 9：`.claude/skills/sdd-task-run/SKILL.md` 补充各阶段元信息更新逻辑
- [x] 子任务 10：`.claude/agents/sdd-developer.md`、`sdd-tester.md`、`sdd-deployer.md` 补充元信息相关指令
- [x] 子任务 11：`CLAUDE.md` API 接口表新增 PATCH 端点
- [x] 子任务 12：全量测试 `pytest api/task/tests/ -v` 通过
- [x] 子任务 13：前端构建验证 `npm run build` 通过
- [x] 子任务 14：启动后端服务验证 `/task/list` 接口返回正确

## <span style="color:orange">测试清单</span>

- [ ] 测试 1：`_parse_frontmatter()` 正确解析 YAML frontmatter 并分离 body
- [ ] 测试 2：`_parse_frontmatter()` 对无 frontmatter 的旧格式文件优雅降级（title fallback、metadata 为空 dict）
- [ ] 测试 3：progress fallback — frontmatter 无 progress 时从 body checkbox 统计
- [ ] 测试 4：`GET /task/list` 返回的 TaskCardItem 包含全部 12 个字段
- [ ] 测试 5：`GET /task/{filename}` 详情返回 metadata dict 包含 frontmatter 全部字段
- [ ] 测试 6：`PATCH /task/{filename}/metadata` 局部更新动态字段成功，未指定字段不变
- [ ] 测试 7：`PATCH /task/{filename}/metadata` 更新后 GET 验证字段已持久化
- [ ] 测试 8：`PATCH /task/{filename}/metadata` 白名单外字段（如 title）被拒绝返回 400
- [ ] 测试 9：`PATCH /task/{filename}/metadata` 对不存在的文件返回 404
- [ ] 测试 10：列表按 `created_at` 降序排序
- [ ] 测试 11：路径穿越 / 非法文件名仍被正确拦截

## <span style="color:orange">审查报告（由 task-reviewer Agent 追加）</span>

### <span style="color:#DA70D6">元数据</span>
- 审查时间: 2026-03-16 18:05:20
- 审查结论: **通过(有建议)**

### <span style="color:#DA70D6">架构审查</span>

- **模块边界是否合理**: 合理。所有后端变更集中在 `api/task/` 模块内部（service/schemas/router），不涉及其他功能模块（avatar/chat/memory/reflection），完全符合项目解耦规则。
- **依赖方向是否符合解耦规则**: 合理。`api/task/` 仅依赖标准库 `yaml` 和 `core/deps.py`（认证），不依赖其他 api 模块的 service。新增 `pyyaml` 是纯工具库，不引入跨模块耦合。
- **数据模型设计**: 无数据库变更，纯文件系统操作，不影响现有 6 张 ORM 表。
- **接口设计与现有 API 的兼容性**: 新增 `PATCH /task/{filename}/metadata` 端点风格与现有端点一致（RESTful + Bearer 认证）。需注意此变更对前端是 **破坏性变更**（详见修改建议）。
- **数据流是否完整**: 完整。PATCH 请求 → `_validate_filename` 安全校验 → `_find_task_file` 定位文件 → `_parse_frontmatter` 读取 → 合并 updates → `yaml.dump` 写回 → 返回响应。路径无断裂。

### <span style="color:#DA70D6">代码审查</span>

- **子任务拆分是否合理**: 基本合理，顺序正确（依赖 → service → schemas → router → tests → 迁移 → Skill/Agent 更新）。但存在两个问题见下方建议。
- **可复用的现有代码**:
  - `_validate_filename()` 和 `_find_task_file()` 可直接复用，无需重写
  - `update_task_content()` 和 `move_task()` 不受影响，无需修改
  - `_count_checkboxes()` 虽被标记为删除，但 progress 实时计算仍有价值（见建议）
- **技术风险点**:
  1. **前端破坏性变更 [高]** — `progress` 字段从 `{total: number, done: number}` 变为 `string "5/8"`，`task_type` 重命名为 `type`，`needs_deploy` 重命名为 `deploy`。前端 `Airvana/web/src/types/task.ts` 及 3 个组件（TaskKanbanBoard.tsx、TaskFlowChart.tsx、TaskDetailModal.tsx）直接使用 `task.progress.done`、`task.progress.total`、`task.task_type` 等属性，改动后前端将直接崩溃。
  2. **旧格式任务文件未全量覆盖 [中]** — `tasks/success/` 下实际有 7 个文件，其中 4 个旧格式（`skill-development-plan.md`、`align-fix-20260305-180000.md`、`doc-sync-2026-03-05.md`、`feature-memory-architecture-refactor-20260311-192516.md`）使用旧命名和旧元信息格式，任务文件只列了 3 个待迁移。虽然约束中提到"旧格式优雅降级"，但既然要做迁移，建议全量覆盖。
  3. **YAML frontmatter 与任务文件自身的"鸡蛋问题"** — 本任务文件自身已使用 YAML frontmatter 格式（因为这是 sdd-task-create 生成的），但当前后端解析逻辑还是旧的正则方式。在任务执行期间（running 状态），后端解析此任务文件会出现 title 提取失败（因为 `---` 开头的 frontmatter 会干扰 `_parse_title` 正则匹配）。这不是阻断性问题（title fallback 为"未命名任务"），但需知晓。
  4. **并发写入风险 [低]** — PATCH metadata 和 PUT content 都会读写同一文件，无锁机制。当前场景（单用户 + 串行流水线）风险极低，但设计上应在文档中标注此限制。
- **测试策略**: 测试清单覆盖了关键路径（解析、降级、列表、详情、PATCH 成功/失败、排序、安全防护），共 8 个测试。覆盖面足够。建议增加一个 PATCH 更新后 GET 验证字段持久化的集成测试。

### <span style="color:#DA70D6">修改建议</span>

1. **[必须] 补充前端适配子任务** — 当前任务遗漏了前端类型定义和组件的同步修改。需新增子任务覆盖以下文件：
   - `Airvana/web/src/types/task.ts` — `TaskCardItem` 和 `TaskDetail` 的 `progress` 从 `{total, done}` 改为 `string`，`task_type` → `type`，`needs_deploy` → `deploy`，新增 `source`、`related_docs`、`create_duration`、`current_phase`、`started_at`、`finished_at`、`test_result` 等字段
   - `Airvana/web/src/components/TaskKanbanBoard.tsx` — 适配新的 `progress` 字符串格式（解析 "5/8" 为数值）和字段重命名
   - `Airvana/web/src/components/TaskFlowChart.tsx` — 同上
   - `Airvana/web/src/components/TaskDetailModal.tsx` — 同上
   - 如不想在本任务中修改前端，则后端 schemas 需保持 `progress` 为 `dict` 格式的向后兼容（在 service 层将 frontmatter 的 `"5/8"` 转换为 `{total: 8, done: 5}` 再返回），并保留 `task_type` / `needs_deploy` 字段名作为别名。
2. **[建议] 扩大已完成任务迁移范围** — `tasks/success/` 下共 7 个文件，其中 4 个旧格式文件也应一并迁移为 YAML frontmatter，保持格式统一。即使旧格式可优雅降级，混合两种格式会增加长期维护成本。
3. **[建议] 保留 `_count_checkboxes()` 或等价逻辑** — 当前方案的 `progress` 完全依赖 frontmatter 中手动维护的 `"N/M"` 字符串。但 checkbox 的实时统计更可靠（不依赖 Agent 正确更新 frontmatter）。建议在 `_scan_dir_tasks` 和 `get_task_detail` 中同时保留 checkbox 实时计算作为 fallback：当 frontmatter 有 progress 字段时用它，否则从 body 的 checkbox 统计。
4. **[建议] PATCH 端点增加字段白名单校验** — `UpdateMetadataRequest.updates` 是一个无约束的 dict，任何键值对都能写入 frontmatter。建议限制可更新字段为 6 个动态字段（`current_phase`、`started_at`、`finished_at`、`execution_time`、`test_result`、`progress`），防止意外覆盖静态字段（如 `title`、`type`、`created_at`）。
5. **[建议] CLAUDE.md API 接口表同步** — 新增 `PATCH /task/{filename}/metadata` 端点后，需更新 CLAUDE.md 的 API 接口表。建议在子任务 9 中一并处理，或单独增加一个子任务。

## <span style="color:orange">执行阶段报告</span>

（由执行阶段自动追加）

---

## 测试报告（由 tester Agent 追加）

### 元数据
- 测试时间: 2026-03-16 18:20:20
- 测试文件: api/task/tests/test_router.py
- 测试用例数: 24（测试清单 11 项展开为 16 个 + 保留原有 8 个）
- 覆盖范围: frontmatter 解析、旧格式降级、progress fallback、列表全字段、详情 metadata、PATCH 局部更新、PATCH 持久化、白名单拦截、404 处理、排序、路径穿越防护、更新/移动/触发执行

### 内容

**测试设计说明**:

基于任务文件测试清单的 11 项需求，TDD 先行编写测试。核心策略：

1. 样本数据从旧的 Markdown 表格格式全部替换为 YAML frontmatter 格式（12 个标准字段完整覆盖）
2. 新增 `SAMPLE_LEGACY_TASK`（无 frontmatter 旧格式）和 `SAMPLE_NO_PROGRESS`（有 frontmatter 但无 progress）两个额外样本，分别测试优雅降级和 fallback 逻辑
3. 新增 `tmp_tasks_with_legacy` fixture 和 `client_with_legacy` fixture，在标准 fixture 上叠加旧格式文件
4. 所有断言适配新的响应结构：`progress` 从 `dict {total, done}` 改为 `string "N/M"`，`task_type` → `type`，`needs_deploy` → `deploy`，新增 metadata dict 验证
5. PATCH 端点测试覆盖：成功局部更新、持久化验证（PATCH 后 GET）、白名单拦截（静态字段 / 混合字段）、404

**关键测试用例**:

| 测试清单编号 | 测试函数 | 预期行为 |
|:---:|---|---|
| 1 | `test_parse_frontmatter_detail` | GET 详情返回 metadata dict 含全部 12 个 YAML 字段，值与样本一致 |
| 2 | `test_parse_legacy_no_frontmatter` | 旧格式文件不报错，title 从 body 提取，metadata 为空 dict |
| 3 | `test_progress_fallback_from_checkbox` | frontmatter 无 progress 时从 checkbox 统计，返回 "3/4" |
| 3+ | `test_progress_from_frontmatter` | frontmatter 有 progress 时直接使用 "2/3" |
| 4 | `test_list_tasks_all_12_fields` | 列表 TaskCardItem 包含 filename/title/status + 12 个标准字段 |
| 5 | `test_detail_metadata_dict` | 详情 metadata dict 含 title/type/deploy/related_docs/current_phase 等 |
| 6 | `test_patch_metadata_partial_update` | PATCH 更新 current_phase + progress，其他字段不变 |
| 7 | `test_patch_metadata_persistence` | PATCH 后 GET 验证 current_phase/finished_at 已写入文件 |
| 8 | `test_patch_metadata_reject_static_fields` | 更新 title 返回 400 |
| 8+ | `test_patch_metadata_reject_mixed_fields` | 混合 current_phase + type 返回 400 |
| 9 | `test_patch_metadata_file_not_found` | PATCH 不存在文件返回 404 |
| 10 | `test_list_tasks_sorted_by_created_at_desc` | 列表按 created_at 降序，2026-03-16 在 2026-03-15 之前 |
| 10+ | `test_list_sorted_with_legacy_and_mixed` | 混合新旧格式文件排序正确，无 created_at 排最后 |
| 11 | `test_path_traversal_blocked` / `test_invalid_filename` / `test_patch_path_traversal_blocked` | GET/PATCH 均拦截路径穿越和非法文件名 |
