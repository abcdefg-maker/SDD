---
title: GameRegenesisPrj 项目骨架 + 重构流水线核心
type: feature
source: sdd-task-create
deploy: false
related_docs:
- docs/归元算法平台-核心技术与能力全景.md
created_at: '2026-03-13 18:26:45'
create_duration: 38m 30s
current_phase: done
started_at: '2026-03-13 21:13:02'
finished_at: '2026-03-13 22:26:11'
execution_time: 73m 9s
test_result: passed
progress: 22/22
---
# <span style="color:red">GameRegenesisPrj 项目骨架 + 重构流水线核心</span>


## <span style="color:orange">需求说明</span>

在 `/Users/CDP/project/LifeX/Airvana/` 下新建 `GameRegenesisPrj` 后端项目（端口 8486），实现游戏归元重构引擎核心：

1. 上传 HTML5 休闲游戏压缩包，后台异步解压
2. 通过 Claude Agent SDK 调用 Claude Code，分多步骤自动重构游戏为标准 SDD 结构
3. 重构步骤**动态生成**：先分析游戏 → 生成步骤清单 → 逐步执行
4. 每个步骤的状态和 markdown 报告存入 DB，前端可通过 SSE 实时查看进度
5. 重构完成的游戏存入 `refactored_games/{game_id}/`，初始化为 git 仓库
6. 支持并发处理（asyncio 任务队列 + Worker Pool）

<b style="color:#FFD700; font-size:1.1em">阶段定位</b>：开发探索期，重点验证 Claude Agent SDK 重构流水线可行性，中间过程充分展示。

## <span style="color:orange">整体方案说明</span>

### <span style="color:#DA70D6">项目结构</span>

```
GameRegenesisPrj/                       # 新建项目根目录
├── main.py                             # FastAPI 入口（8486）
├── config/settings.py                  # 配置（队列 worker 数、预算等）
├── core/
│   ├── database.py                     # Base + 引擎（共用 airvana_ai）
│   └── queue.py                        # 异步任务队列 + Worker Pool
├── api/
│   ├── __init__.py                     # register_routers + import_all_models
│   └── game/
│       ├── models.py                   # 3 张表 ORM
│       ├── schemas.py                  # Pydantic 请求/响应
│       ├── service.py                  # 业务逻辑（上传、触发重构、查询）
│       ├── router.py                   # API 端点
│       └── tests/
├── layers/
│   └── claude_code.py                  # Claude Agent SDK 封装
├── engine/                             # 重构引擎 = Agent + Skill 集合
│   ├── pipeline.py                     # 编排器（按顺序调度 agent）
│   ├── agents/                         # 自治执行（无需人交互）
│   │   ├── analyzer.md                 # 分析游戏结构/技术栈/文件组成
│   │   ├── planner.md                  # 基于分析生成重构步骤清单（JSON）
│   │   ├── restructurer.md             # 目录结构重组（创建标准目录、迁移文件）
│   │   ├── config_extractor.md         # 硬编码值提取为 JSON 配置
│   │   ├── spec_generator.md           # 生成 game-spec/ 规格文档
│   │   ├── claude_md_generator.md      # 生成游戏 CLAUDE.md 操作手册
│   │   └── validator.md                # 验证重构后游戏完整性和可运行性
│   ├── skills/                         # 需要交互（用户对话驱动）
│   │   ├── chat_modifier.md            # 对话修改游戏（用户说 → Claude 改文件 → git commit）
│   │   └── manual_refactor.md          # 手动逐步重构（开发者调试用）
│   └── game_claude_md_template.md      # 游戏 CLAUDE.md 模板
├── refactored_games/                   # 重构产出（每个游戏一个 git 仓库）
├── uploads/                            # 上传临时存储
├── requirements.txt
├── alembic.ini
├── migrations/
├── service_api.sh
├── deploy.sh
└── conftest.py
```

### <span style="color:#DA70D6">数据库设计（airvana_ai 库）</span>

```
game_project                            # 游戏主表
├── id (PK, auto)
├── user_id (str(64), nullable, index)  # 预留用户隔离（探索期可为空）
├── name (str)                          # 游戏名称
├── status (enum)                       # uploaded / refactoring / completed / failed（跟踪最新 task 状态）
├── upload_path (str)                   # 上传解压路径
├── refactored_path (str, nullable)     # 重构后路径 refactored_games/{game_id}/
├── created_at, updated_at

game_refactor_task                      # 重构任务表
├── id (PK, auto)
├── game_id (FK → game_project)
├── status (enum)                       # pending / analyzing / running / completed / failed
├── step_count (int, nullable)          # 动态生成的总步骤数
├── current_step (int, default 0)       # 当前执行到第几步
├── created_at, updated_at

game_refactor_step                      # 重构步骤表
├── id (PK, auto)
├── task_id (FK → game_refactor_task)
├── step_number (int)                   # 步骤序号
├── step_type (str)                     # agent / skill（标识该步骤调用的类型）
├── step_agent (str)                    # 调用的 agent 或 skill 名称（如 analyzer、chat_modifier）
├── name (str)                          # 步骤显示名称（如"分析游戏结构"）
├── status (enum)                       # pending / running / completed / failed
├── report (text, nullable)             # markdown 格式报告
├── claude_output (text, nullable)      # Claude Code 原始输出（前端展开看）
├── claude_session_id (str, nullable)   # 该步骤的 Claude 会话 ID
├── error_message (text, nullable)      # 结构化错误信息（区别于 claude_output 原始输出）
├── started_at, completed_at
├── created_at
```

### <span style="color:#DA70D6">API 设计</span>

| 接口 | 方法 | 认证 | 功能 |
|------|------|------|------|
| `POST /game/upload` | POST | 无（探索期） | 上传游戏 zip，解压，创建 game_project 记录 |
| `GET /game/list` | GET | 无（探索期） | 游戏列表（含状态） |
| `GET /game/{id}` | GET | 无（探索期） | 游戏详情 |
| `DELETE /game/{id}` | DELETE | 无（探索期） | 删除游戏 |
| `POST /game/refactor` | POST | 无（探索期） | 触发重构（body: game_id），创建 task，加入队列 |
| `GET /game/refactor/tasks/{game_id}` | GET | 无（探索期） | 某游戏的重构任务列表 |
| `GET /game/refactor/task/{task_id}` | GET | 无（探索期） | 任务详情（含所有步骤状态+报告） |
| `GET /game/refactor/progress/{task_id}` | GET | 无（探索期） | SSE 流式推送重构进度 |

<b style="color:#FFD700; font-size:1.1em">认证策略</b>：本阶段不接入认证，后续接入时复用 Airvana /auth/me 模式（HTTP 调用 + 5 分钟缓存）。

### <span style="color:#DA70D6">重构流水线（engine/pipeline.py）</span>

```python
# 伪代码 — Agent 驱动的流水线
async def run_refactor_pipeline(game_id, task_id):
    available_agents = load_agents("engine/agents/")  # 加载所有 agent .md 定义
    agent_names = list(available_agents.keys())        # 可用 agent 名称清单

    # Step 0: 分析（固定 agent: analyzer）— 在 upload_path 上执行
    analysis = await run_agent("analyzer", cwd=upload_path, agents=available_agents)
    # → 保存分析报告到 step 表

    # Step 1: 规划（固定 agent: planner）— 传入可用 agent 清单，约束选择范围
    plan = await run_agent("planner", cwd=upload_path, agents=available_agents,
                           context={"analysis": analysis, "available_agents": agent_names})
    steps = parse_plan_json(plan, max_retries=2)  # JSON 解析容错
    validate_step_agents(steps, agent_names)       # 校验步骤中的 agent 名称全部合法
    # → 批量创建 step 记录，更新 task.step_count

    # Step 2: 复制源码 + Git 初始化（pipeline 内置步骤，非 agent）
    copy_tree(upload_path, refactored_path)
    await git_utils.init_repo(refactored_path)     # git init + 初始 commit（原始副本）

    # Step 3+: 按清单逐步调度对应 agent — 在 refactored_path 上执行
    for step in steps:
        await run_agent(step.agent_name, cwd=refactored_path,
                        agents=available_agents, context=step.context)
        # → 更新 step 状态 + 报告，推送 SSE
        await git_utils.commit(refactored_path, f"refactor: {step.name}")
        # → 每步完成后 git commit，支持按步骤回滚
```

### <span style="color:#DA70D6">Claude Agent SDK 封装（layers/claude_code.py）</span>

```python
# 伪代码 — 实际包名和 API 需子任务 7 门控验证
async def run_agent(agent_name, cwd, agents, context=None,
                    session_id=None, on_message=None):
    """
    调度指定 agent 执行
    - agent_name: engine/agents/ 下的 agent 名称
    - cwd: 工作目录（白名单校验：仅 uploads/ 和 refactored_games/）
    - agents: 加载的全部 agent 定义
    - context: 上一步产出（注入到 prompt）
    - on_message: 流式回调（SSE 推送 + DB 写入 claude_output）
    """
    validate_cwd_whitelist(cwd)  # 安全校验
    options = ClaudeAgentOptions(
        cwd=cwd,
        agent=agent_name,
        agents=agents,
        model="sonnet",
        allowed_tools=["Read", "Write", "Edit", "Glob", "Grep", "Bash", "LS"],
        permission_mode="bypassPermissions",
        setting_sources=["project"],
        include_partial_messages=True,
        resume=session_id,
        max_budget_usd=settings.CLAUDE_MAX_BUDGET_PER_STEP,
    )
    # ... 流式收集消息 + 回调
```

### <span style="color:#DA70D6">任务队列（core/queue.py）</span>

```python
class RefactorQueue:
    def __init__(self, max_workers=3):
        self.queue = asyncio.Queue()
        self.max_workers = max_workers
        self.progress_events: dict[int, asyncio.Queue] = {}  # task_id → SSE 事件队列

    async def start_workers(self):
        for _ in range(self.max_workers):
            asyncio.create_task(self._worker())

    async def submit(self, game_id, task_id):
        await self.queue.put((game_id, task_id))

    async def subscribe_progress(self, task_id) -> AsyncGenerator:
        """SSE 订阅 — 先发送已完成步骤状态，再流式推送新事件"""
        # 1. 从 DB 读取已有步骤状态，逐条 yield（支持中途连接）
        # 2. 订阅 progress_events[task_id] 队列，流式 yield 新事件
        ...
```

## <span style="color:orange">涉及文件</span>

- 新增: `GameRegenesisPrj/` 整个项目（main.py, config/, core/, api/, layers/, engine/ 等）
- 无修改（本任务不涉及 Airvana 或 AIADAvatarAgentAIGPrj）

## <span style="color:orange">约束</span>

- 复用 airvana_ai 数据库，Alembic 版本表用 `alembic_version_regenesis`
- 遵循现有项目模式（SQLAlchemy 2.0、FastAPI、异步、arrow 时间库）
- Claude Agent SDK 需要 `ANTHROPIC_API_KEY` 环境变量
- 重构产出遵循文档 §4.3 标准项目结构（config/ + assets/ + src/ + game-spec/ + CLAUDE.md）
- `refactored_games/` 和 `uploads/` 加入 .gitignore
- `permission_mode="bypassPermissions"` 必须配合 cwd 白名单校验，仅允许 Claude Code 在 `uploads/` 和 `refactored_games/` 目录下操作，防止逃逸
- engine/ 依赖规则：engine 可调用 layers/ 和 core/，api/ 可调用 engine/，engine/ 不依赖 api/

## <span style="color:orange">任务清单</span>

- [ ] 子任务 1：项目骨架 — 创建 `GameRegenesisPrj/` 目录结构、`main.py`（FastAPI 入口 8486）、`config/settings.py`、`requirements.txt`、`service_api.sh`、`deploy.sh`、`.gitignore`、`CLAUDE.md`（项目导航文档：概述、目录结构、API 接口表、解耦规则含 engine/ 依赖、开发命令，参照 AIADAvatarAgentAIGPrj/CLAUDE.md）
- [ ] 子任务 2：数据库层 — `core/database.py`（共用 airvana_ai，async engine）、`api/game/models.py`（3 张表 ORM，game_project 含 user_id 预留字段，game_refactor_step 含 error_message 字段）、`api/__init__.py`（register_routers + import_all_models）
- [ ] 子任务 3：Alembic 迁移 — `alembic.ini` + `migrations/env.py`（版本表 `alembic_version_regenesis`），生成并执行初始迁移
- [ ] 子任务 4：Schemas — `api/game/schemas.py`（上传响应、游戏列表、任务详情、步骤详情等 Pydantic 模型）
- [ ] 子任务 5：游戏上传 — `api/game/service.py` 上传逻辑（接收 zip、解压到 `uploads/{game_id}/`、创建 DB 记录）+ `api/game/router.py` POST /game/upload
- [ ] 子任务 6：查询接口 — router + service 实现 GET /game/list、GET /game/{id}、DELETE /game/{id}、GET /game/refactor/tasks/{game_id}、GET /game/refactor/task/{task_id}
- [ ] 子任务 7：Claude Agent SDK 封装 — **前置门控**：先 `pip install claude-agent-sdk` 验证包名和 API 签名是否匹配伪代码，确认可行后实现 `layers/claude_code.py` 的 `run_claude_step()`，支持流式回调、会话续接、预算控制、cwd 白名单校验
- [ ] 子任务 8a：Agent 定义 — `engine/agents/` 目录下创建 7 个 agent .md 文件（analyzer、planner、restructurer、config_extractor、spec_generator、claude_md_generator、validator），每个 agent 包含角色定义、输入输出规范、执行指令。planner.md 必须接收可用 agent 清单作为输入，生成的步骤只能从中选择
- [ ] 子任务 8b：CLAUDE.md 模板 — `engine/game_claude_md_template.md` 重构后游戏的 CLAUDE.md 模板，引导后续对话修改（配置层说明、修改指南、资源清单）
- [ ] 子任务 8c：流水线编排 — `engine/pipeline.py` 加载 agent 定义 → 分析（analyzer）→ 动态步骤生成（planner，含 JSON 解析容错，失败重试 2 次）→ 校验步骤 agent 名称合法性 → 复制源码到 refactored_path → git init + 初始 commit → 按步骤调度对应 agent（每步完成后 git commit）→ 状态更新 → 推送 SSE。中途失败可 git reset 回退到上一步
- [ ] 子任务 9：任务队列 — `core/queue.py`（asyncio Queue + Worker Pool），集成到 main.py lifespan，启动时扫描 DB 中 pending/running 任务重新入队（断点续传）
- [ ] 子任务 10：触发重构 + SSE 进度 — router 实现 POST /game/refactor（创建 task、入队、同步更新 game.status）、GET /game/refactor/progress/{task_id}（SSE：先发送已完成步骤状态，再流式推送新事件，支持中途连接）
- [ ] 子任务 11：Git 版本管理 — 工具函数封装 `core/git_utils.py`（init_repo, commit, log, checkout, reset），供 pipeline 使用：初始 commit（原始副本）+ 每步 commit + 失败 reset 回退
- [ ] 子任务 12：conftest.py + 基础测试 — SQLite 内存 DB + Mock Claude SDK，验证上传/查询/流水线核心流程

## <span style="color:orange">测试清单</span>

- [ ] 测试 1：游戏上传 — 上传 zip → 解压成功 → DB 记录创建 → 返回 game_id
- [ ] 测试 2：游戏查询 — 列表/详情/删除（软删除）接口正确性
- [ ] 测试 3：重构任务创建 — POST /game/refactor → task 记录创建 → 状态为 pending
- [ ] 测试 4：重构流水线（Mock Claude）— 分析→步骤生成→逐步执行→状态更新→最终 completed
- [ ] 测试 5：Claude SDK 封装 — Mock SDK 验证参数传递、流式回调、异常处理
- [ ] 测试 6：任务队列 — 提交多个任务 → 并发执行 → 各自状态独立更新
- [ ] 测试 7：失败恢复 — 模拟 Claude 调用中途失败，验证 step 标记 failed + error_message 写入 + task 状态正确更新
- [ ] 测试 8：SSE 连接 — 验证 SSE 端点能正确推送进度事件（step 开始/完成/失败）

## <span style="color:orange">审查报告</span>

---

## 审查报告（由 task-reviewer Agent 追加）

### 元数据
- 审查时间: 2026-03-13 19:15:00
- 审查结论: 通过(有建议)

### 架构审查

- **模块边界是否合理**: 合理。GameRegenesisPrj 作为独立项目（端口 8486）放在 Airvana 工作区下，与现有 Airvana(8484) 和 AIADAvatarAgentAIGPrj(8485) 平级，符合"每个业务域一个独立后端"的架构模式。`engine/` 目录作为新增的业务引擎层（不属于 api/ 也不属于 layers/）合理，因为重构流水线是该项目的核心独有逻辑，不同于 CRUD 类 api 模块。
- **依赖方向是否符合解耦规则**: 基本符合。`api/game/` 依赖 `core/` 和 `layers/`，`engine/` 依赖 `layers/claude_code.py`，方向正确。但 `engine/` 层目前没有在解耦规则中明确定位 -- 建议在新项目 CLAUDE.md 中补充 `engine/` 的依赖规则（engine 可调用 layers/ 和 core/，api/ 可调用 engine/，engine/ 不依赖 api/）。
- **数据模型设计**: 三张表 game_project / game_refactor_task / game_refactor_step 层次清晰，一对多关系合理。但存在两个问题：(1) `game_project` 表缺少 `user_id` 字段 -- 现有项目所有业务表都有 user_id 用于数据隔离和权限校验，如果该项目将来接入认证，没有 user_id 会导致无法按用户隔离数据；(2) `game_refactor_step` 缺少 `error_message` 或 `error_detail` 字段 -- 当步骤 status=failed 时，需要存储失败原因（与 claude_output 不同，error_message 是结构化的错误信息）。
- **接口设计与现有 API 的兼容性**: API 风格与现有项目基本一致（RESTful + SSE）。但有一个遗漏：所有现有项目的 API 都有 Bearer 认证（通过 `core/deps.py` 调用 Airvana /auth/me），本任务的 API 设计表格中没有标注认证列。任务定位为"开发探索期"可以暂不接入认证，但应在任务文件中明确说明"本阶段不接入认证，后续接入时复用 Airvana /auth/me 模式"。
- **数据流是否完整**: 核心数据流完整：上传 zip -> 解压 -> DB 记录 -> 触发重构 -> 入队 -> Worker 执行 pipeline -> 每步更新 DB -> SSE 推送 -> git init。但有一处断裂风险：pipeline 中 step 0 分析和步骤生成之间，如果 Claude 返回的 JSON 解析失败（格式不符预期），缺少重试或降级策略，整个 task 会直接 failed。建议在 engine/pipeline.py 设计中加入 JSON 解析容错（重试 1-2 次 + 异常捕获标记 task failed）。

### 代码审查

- **子任务拆分是否合理**: 12 个子任务覆盖完整实现链路，顺序合理（骨架 -> DB -> 迁移 -> Schema -> 上传 -> 查询 -> SDK -> 流水线 -> 队列 -> 触发+SSE -> Git -> 测试）。但子任务粒度偏大 -- 子任务 8（重构流水线）包含 pipeline.py + prompts.py + game_claude_md.py 三个文件，属于项目核心逻辑，建议拆分为 8a（prompts.py 模板）、8b（game_claude_md.py 生成器）、8c（pipeline.py 编排），便于逐步验证。另外缺少一个子任务：新项目的 CLAUDE.md 文件创建（项目自身的开发导航文档）。
- **可复用的现有代码**: (1) `layers/mysql_manage.py` -- 数据库配置（DB_CONFIG）可直接复用，新项目的 `core/database.py` 应从同一来源读取配置，保持一致；(2) `core/deps.py` -- 认证模块可整体复制或后续通过 pip 包共享；(3) `service_api.sh` 和 `deploy.sh` -- 脚本模式完全可复用，只需改端口和项目名；(4) `conftest.py` -- SQLite 内存 DB + Mock 模式可复用；(5) `migrations/env.py` -- MANAGED_TABLES + include_object 过滤器模式可复用，改表名即可。
- **技术风险点**: (1) **Claude Agent SDK API 稳定性** -- 任务中使用的 `from claude_agent_sdk import query, ClaudeAgentOptions` 是伪代码，实际 SDK 包名可能是 `claude-code-sdk`，且 API 签名可能与伪代码不同。当前项目中未安装此 SDK，也无任何项目有使用先例。建议子任务 7 首先验证 SDK 安装和基础调用，作为可行性门控点（若 SDK API 不匹配需调整封装层）；(2) **bypassPermissions 安全风险** -- 伪代码中 `permission_mode="bypassPermissions"` 允许 Claude Code 在游戏目录中执行任意 Bash 命令，需确保 cwd 严格限定在 uploads/ 和 refactored_games/ 下，防止逃逸到系统目录；(3) **asyncio Queue 持久性** -- 内存队列在服务重启时丢失未完成任务，task 状态会永远停在 pending/running。建议在 lifespan startup 时扫描 DB 中 status=pending/running 的 task 重新入队（断点续传）；(4) **Claude 调用成本** -- 每个重构任务包含分析 + 动态步骤（可能 5-15 步），单次 max_budget_usd=1.0 是否足够需要实际验证，建议 settings.py 中可配置。
- **测试策略**: 6 个测试场景覆盖了主要路径（上传、查询、任务创建、流水线、SDK 封装、队列），合理。但缺少两个场景：(1) 失败恢复测试 -- 模拟 Claude 调用中途失败，验证 step/task 状态正确标记为 failed；(2) SSE 连接测试 -- 验证 SSE 端点能正确推送进度事件。

### 修改建议（仅"通过(有建议)"或"需修改"时填写）

1. [建议] `game_project` 表增加 `user_id` 字段（String(64), nullable, index）-- 即使当前不接认证，预留字段避免后续加列迁移。同时在 API 设计表中补充"认证"列，标注当前为"无（探索期）"
2. [建议] `game_refactor_step` 表增加 `error_message` 字段（Text, nullable）-- 存储结构化错误信息，区别于 claude_output 原始输出
3. [建议] 子任务 7（Claude Agent SDK 封装）增加前置验证步骤：先 `pip install` 并验证 SDK 包名和 API 签名是否与伪代码匹配，作为可行性门控。SDK 包名可能是 `claude-code-sdk` 而非 `claude_agent_sdk`
4. [建议] 子任务 8 拆分为 8a/8b/8c 三个子任务，降低单任务复杂度
5. [建议] 补充子任务 0：创建 GameRegenesisPrj 的 CLAUDE.md（项目导航文档），参照 AIADAvatarAgentAIGPrj/CLAUDE.md 模式
6. [建议] 在 engine/pipeline.py 设计中加入 JSON 解析容错（步骤清单解析失败时重试）和服务重启后的断点续传逻辑（lifespan startup 扫描 DB 恢复 pending 任务）
7. [建议] `permission_mode="bypassPermissions"` 需配合 cwd 白名单校验，确保 Claude Code 只在 uploads/ 和 refactored_games/ 目录下操作
8. [建议] 补充失败恢复测试和 SSE 连接测试到测试清单

## <span style="color:orange">执行阶段报告</span>

### 元数据
| 属性 | 值 |
|------|-----|
| 执行开始 | 2026-03-13 21:13:02 |
| 执行结束 | 2026-03-13 22:26:11 |
| 执行用时 | 73m 9s |
| 回滚点 | git HEAD=95cd03c |
| 最终状态 | 成功 |
| commit | GameRegenesisPrj 8ebc4ad |

### 各阶段状态
| 阶段 | 状态 | 说明 |
|------|------|------|
| Step 0: 准备 | PASS | 自动提交 + 拉取 + 任务移入 running/ |
| Step 1: 测试编写 | PASS | sdd-tester 创建 55 个测试用例，6 个测试文件 |
| Step 2: 编码实现 | PASS | 14 个子任务全部完成（含 3 张表 ORM + 8 个 API + 流水线 + 队列 + 7 个 Agent） |
| Step 2.3: 全量测试 | PASS | 55 passed in 1.39s |
| Step 3: 部署 | SKIP | 任务配置"需要部署: 否" |

### 关键产出
- **GameRegenesisPrj/** — 40 个文件，3400 行代码
- **API**: 8 个端点（上传/列表/详情/删除/触发重构/任务列表/任务详情/SSE 进度）
- **Engine**: 7 个 Agent 定义 + 流水线编排器 + CLAUDE.md 模板
- **测试**: 55 用例覆盖上传、查询、重构流水线、Claude SDK、队列、SSE

---

## 测试报告（由 tester Agent 追加）

### 元数据
- 测试时间: 2026-03-13 21:16:21
- 测试文件:
  - `GameRegenesisPrj/conftest.py` -- 共享 fixtures（SQLite 内存 DB + Mock Claude SDK + 临时目录）
  - `GameRegenesisPrj/api/game/tests/test_upload.py` -- 测试 1: 游戏上传（6 用例）
  - `GameRegenesisPrj/api/game/tests/test_query.py` -- 测试 2: 游戏查询（11 用例）
  - `GameRegenesisPrj/api/game/tests/test_refactor.py` -- 测试 3/4/7: 重构任务创建 + 流水线 + 失败恢复（14 用例）
  - `GameRegenesisPrj/api/game/tests/test_claude_sdk.py` -- 测试 5: Claude SDK 封装（10 用例）
  - `GameRegenesisPrj/api/game/tests/test_queue.py` -- 测试 6: 任务队列（7 用例）
  - `GameRegenesisPrj/api/game/tests/test_sse.py` -- 测试 8: SSE 连接（7 用例）
- 测试用例数: 55
- collect-only 验证: 通过（55 tests collected in 0.21s）
- 覆盖范围: 游戏上传、游戏查询（列表/详情/删除）、重构任务创建、重构流水线端到端、Claude SDK 封装、任务队列并发、失败恢复、SSE 进度推送

### 内容

**测试设计说明**

基于任务文件测试清单的 8 个测试场景设计 55 个测试用例，覆盖核心 happy path 和关键错误路径。测试遵循 TDD 先行原则，基于 spec 中定义的 API 端点、数据模型、流水线流程编写，不依赖实现细节。

测试基础设施参照 AIADAvatarAgentAIGPrj 的 conftest.py 模式：SQLite 内存 DB（aiosqlite）+ Mock 外部依赖（Claude SDK）+ 临时目录 fixtures。为新项目创建了最小存根模块（models, schemas, service, router, pipeline, claude_code, queue, database, main），仅包含类/函数签名和 `raise NotImplementedError`，确保 collect-only 通过。

**关键测试用例**

| 测试文件 | 类/方法 | 验证内容 |
|---------|---------|---------|
| test_upload | TestGameUpload.test_upload_success | 上传 zip -> 返回 game_id + uploaded 状态 |
| test_upload | TestGameUpload.test_upload_creates_db_record | DB 中创建 GameProject 记录 |
| test_upload | TestGameUpload.test_upload_invalid_file_type | 非 zip 文件返回 400 |
| test_query | TestGameList.test_list_excludes_deleted | 软删除后列表不可见 |
| test_query | TestGameDelete.test_delete_twice | 重复删除返回 404 |
| test_refactor | TestRefactorTaskCreate.test_create_refactor_task | POST /game/refactor 创建 task，状态 pending |
| test_refactor | TestRefactorTaskCreate.test_create_task_updates_game_status | 触发重构后 game.status 变为 refactoring |
| test_refactor | TestRefactorPipeline.test_pipeline_full_flow | Mock Claude 端到端: 分析->规划->执行->completed |
| test_refactor | TestRefactorPipeline.test_pipeline_git_operations | git init + 每步 commit 被调用 |
| test_refactor | TestRefactorFailure.test_step_failure_marks_failed | 失败步骤标记 failed + error_message 写入 |
| test_refactor | TestRefactorFailure.test_completed_steps_preserved | 失败前已完成步骤保持 completed |
| test_claude_sdk | TestClaudeCwdWhitelist.test_reject_unsafe_cwd | 非白名单 cwd 抛出安全异常 |
| test_claude_sdk | TestClaudeStreamCallback.test_on_message_callback | 流式回调被正确触发 |
| test_queue | TestQueueConcurrency.test_concurrent_tasks_independent_status | 多任务并发，各自状态独立 |
| test_queue | TestQueueConcurrency.test_worker_picks_up_tasks_in_order | 单 worker FIFO 顺序执行 |
| test_sse | TestSSEEndpoint.test_sse_endpoint_returns_event_stream | SSE 返回 text/event-stream |
| test_sse | TestSSEEventContent.test_step_failed_event | 失败事件包含 error_message |
| test_sse | TestSSEEventContent.test_task_completed_event | 任务完成事件正确推送 |

**存根模块说明**

为支持 collect-only 验证，创建了以下存根模块（仅含类型签名，由 sdd-developer 实现具体逻辑）：
- `core/database.py` -- Base 基类 + get_db_session 占位
- `core/queue.py` -- RefactorQueue 类结构
- `api/game/models.py` -- 3 张表完整 ORM 定义（非存根，是正式代码，developer 可直接复用）
- `api/game/schemas.py` -- Pydantic 响应模型基础结构
- `api/game/service.py` -- 服务函数占位
- `api/game/router.py` -- 路由占位
- `engine/pipeline.py` -- run_refactor_pipeline 占位
- `layers/claude_code.py` -- run_claude_step 占位
- `main.py` -- FastAPI app 占位
- `config/settings.py` -- 配置常量
