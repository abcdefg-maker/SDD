# <span style="color:red">CLAUDE.md</span>

本文件为 Claude Code 提供项目导航和开发指引。

<br>

## <span style="color:orange">项目概述</span>

AIADAvatarAgentAIGPrj 是 AI 智能分身后台服务（端口 8485），用户通过一句话描述即可创建具有完整人格画像的 AI 分身，并与之进行流式对话。系统采用三层时间蒸馏记忆架构，模拟人类记忆从短期到长期的自然演变：聊天记录（短期）→ 历史记忆（中期）→ 长期记忆，配合每日定时反思完成记忆晋升。

前端页面由 `../Airvana/` 项目提供，认证通过 HTTP 调用 Airvana(8484) `/auth/me` 完成。


### <span style="color:#DA70D6">核心业务逻辑（三层时间蒸馏记忆架构）</span>
```
创建分身 → 生成画像 → 对话(SSE) → 保存聊天历史(短期记忆)
                                      ↓
                         聊天缓存 ≥50 条 → Pop 最旧 20 条
                                      ↓
                         DB 未蒸馏记录排除最新 30 条 → GPT 蒸馏
                                      ↓
                         蒸馏结果 → avatar_historical_memory(中期记忆)
                         源记录标记 is_distilled=True
                                      ↓
                         每天 1:00 AM 定时反思
                                      ↓
                         未反思历史记忆 + 全部长期记忆 → GPT 对比
                         重复 → 合并 repeat_count | 新增 → 插入
                                      ↓
                         avatar_long_term_memory(长期记忆)
                         历史记忆标记 is_reflected=True

--- 对话时三层数据加载 ---
  1. 聊天缓存 miss → DB 加载当前 session 未蒸馏记录
  2. 历史记忆缓存 miss → DB 加载 role+user 未反思记忆
  3. 长期记忆缓存 miss → DB 加载 role+user 全部长期记忆
  4. 游戏长期记忆 → DB 加载 user 全部游戏长期记忆（额外上下文）

--- 游戏记忆独立三层蒸馏 ---
  前端上报游戏事件 → game_event_log(短期, user_id+game_id)
                            ↓
           未蒸馏事件 ≥50 条 → 排除最新 30 条 → GPT 蒸馏
                            ↓
           game_historical_memory(中期, user_id+game_id)
           源事件标记 is_distilled=True
                            ↓
           每天 1:00 AM 定时反思（与聊天反思独立执行）
                            ↓
           未反思中期记忆 + 全部长期记忆 → GPT 对比
           重复 → 合并 repeat_count | 新增 → 插入
                            ↓
           game_long_term_memory(长期, user_id 跨游戏)
           中期记忆标记 is_reflected=True
```

### <span style="color:#DA70D6">核心模块</span>

- <b style="color:#FFD700; font-size:1.1em">创建分身画像</b>：通过一句话描述，自动生成完整用户画像
- <b style="color:#FFD700; font-size:1.1em">分身聊天</b>：与分身对话，支持流式响应（SSE）
- <b style="color:#FFD700; font-size:1.1em">聊天历史保存</b>：自动保存所有对话记录，短期记忆层
- <b style="color:#FFD700; font-size:1.1em">记忆蒸馏</b>：聊天缓存达 50 条时 GPT 蒸馏为历史记忆（中期记忆层）
- <b style="color:#FFD700; font-size:1.1em">每日定时反思</b>：每天 1:00 AM 将历史记忆对比合并晋升为长期记忆
- <b style="color:#FFD700; font-size:1.1em">游戏记忆</b>：独立三层蒸馏体系（game_event_log → game_historical_memory → game_long_term_memory），游戏事件上报→蒸馏→反思，对话时可加载游戏长期记忆作为额外上下文

### <span style="color:#DA70D6">技术栈</span>

| 领域 | 技术 | 说明 |
|------|------|------|
| 运行时 | Python 3.12 + FastAPI | 异步 Web 框架 |
| 数据库 | SQLAlchemy 2.0 + Alembic + aiomysql | ORM + 迁移 + 异步 MySQL |
| HTTP 客户端 | httpx（异步） | 调用 Airvana 认证服务 |
| LLM | OpenAI GPT / Claude / Gemini | 画像生成、聊天、反思、记忆提取 |
| 流式输出 | SSE (`data:{chunk}\n\n`) | 聊天实时响应 |

<br>

## <span style="color:orange">目录结构</span>

```
AIADAvatarAgentAIGPrj/
├── main.py                      # FastAPI 主入口
├── conftest.py                  # 共享测试 fixtures（engine, mock_gpt, test_user）
├── requirements.txt             # Python 依赖
├── service_api.sh               # 后端服务管理脚本（start/stop/restart/status）
├── deploy.sh                    # 线上部署脚本
├── alembic.ini                  # Alembic 配置
├── config/
│   ├── settings.py              # 业务配置（蒸馏/反思参数、AIRVANA_BASE_URL 等）
│   └── schema.sql               # SQL 参考（实际用 Alembic）
├── core/                        # 共享基础设施 + 跨模块业务逻辑
│   ├── database.py              # Base + 引擎配置 + get_db_session
│   ├── deps.py                  # 认证 + 权限校验（HTTP → Airvana /auth/me）
│   ├── utils.py                 # extract_keywords（纯工具函数）
│   └── services/                # 跨模块共享业务逻辑
│       ├── avatar.py            # get_avatar, update_avatar_profile
│       └── memory.py            # 历史记忆(中期) + 长期记忆 CRUD/缓存
├── api/                         # 功能模块（模块间无 service 依赖）
│   ├── __init__.py              # register_routers() + import_all_models()
│   ├── avatar/                  # 分身画像: models, schemas, service, router, tests/
│   ├── chat/                    # 聊天: models, schemas, service, router, tests/
│   ├── game_memory/             # 游戏记忆: models, schemas, service, router, tests/（独立三层蒸馏）
│   ├── memory/                  # 记忆: models, tests/（无 HTTP 端点）
│   ├── reflection/              # 反思: models, schemas, service, router, tests/
│   └── task/                    # SDD 任务面板: schemas, service, router, tests/（纯文件系统，无 DB）
├── layers/                      # 外部服务层（各文件自管理配置和 API Key）
│   ├── mysql_manage.py          # MySQL 异步连接池 + 数据库配置
│   ├── gpt_manage.py            # GPT API 封装 + OpenAI 配置
│   ├── claude_service.py        # Claude API 封装 + Claude 配置
│   └── gemini_service.py        # Gemini API 封装 + Gemini 配置
├── migrations/                  # Alembic 迁移目录
│   ├── env.py                   # 迁移环境配置
│   └── versions/                # 迁移版本文件
├── tasks/                       # 任务追踪（根目录存放待执行的任务）
│   ├── checking/                # 待审查: 规划阶段生成，待 reviewer 审查或人 Sign-off
│   ├── running/                 # 进行中: developer 正在执行
│   ├── success/                 # 已完成: 全流程成功
│   └── failed/                  # 失败: 测试/部署失败（已 git 回滚）
├── reports/                     # 巡检报告输出目录（Agent 自动生成，按类型+时间戳命名）
#   arch-review-*.md / doc-align-*.md / test-coverage-*.md / ops-health-*.md
├── experience/                  # 经验积累目录（失败教训和巡检洞察，长期保留）
│   ├── pipeline/                # 部署/CI 失败经验（deploy 失败时自动记录）
│   └── inspection/              # 巡检发现的经验（架构/文档/测试巡检洞察）
├── .run/                        # 运行时环境（PID 文件 + 日志，git ignored）
#   <服务名>.pid / <服务名>-<YYYYMMDD>-<HHMMSS>.log
├── specs/                       # 规范层（业务设计图纸 / SDD 源码，长期维护）
│   ├── 系统设计文档.md           # 详细设计规范（按需读取）
│   ├── 分身画像.md
│   ├── 聊天.md
│   ├── 反思.md
│   └── 记忆管理.md
└── docs/                        # 项目文档（SDD 框架文档、技术全景、参考资料）
    ├── SDD/                     # SDD 框架设计（agent/skill 设计文档）
    └── SDD全自动开发系统设计文档-V1.md
```

### <span style="color:#DA70D6">解耦规则</span>

1. api 模块只依赖 `core/` 和 `layers/`，不依赖其他 api 模块的 service
2. 跨模块数据读取：导入其他模块的 ORM 模型直接查库
3. 跨模块共享业务逻辑：放在 `core/services/`
4. 唯一例外：chat 后台触发反思用 lazy import（后台任务触发，非业务逻辑依赖）

<br>

## <span style="color:orange">API 接口</span>

| 接口 | 方法 | 功能 | 认证 |
|------|------|------|------|
| `/avatar/create` | POST | 创建分身画像 | Bearer |
| `/avatar/list` | GET | 获取当前用户的所有角色列表 | Bearer |
| `/avatar/{role_id}` | GET | 获取分身画像 | Bearer |
| `/avatar/{role_id}` | PUT | 更新分身画像基础信息 | Bearer |
| `/avatar/{role_id}` | DELETE | 删除分身（软删除，标记 status=deleted） | Bearer |
| `/avatar/{role_id}/memories` | GET | 获取分身记忆（长期记忆 + 未反思历史记忆） | Bearer |
| `/avatar/{role_id}/upload-avatar` | POST | 上传分身头像（jpg/png/webp，最大 5MB） | Bearer |
| `/avatar/{role_id}/regenerate` | POST | 重新生成画像（可选传新 description） | Bearer |
| `/avatar/chat` | POST | 流式聊天（SSE） | Bearer |
| `/avatar/chat/sessions/{role_id}` | GET | 获取聊天会话列表 | Bearer |
| `/avatar/chat/history/{role_id}/{session_id}` | GET | 获取聊天历史 | Bearer |
| `/avatar/reflect` | POST | 手动触发每日反思（调试接口，生产环境由 APScheduler 每日 1:00 AM 自动执行） | Bearer |
| `/avatar/game-event` | POST | 接收游戏事件（支持批量） | Bearer |
| `/avatar/game-memory/events/{game_id}` | GET | 查看原始游戏事件（按 game_id + user_id） | Bearer |
| `/avatar/game-memory/historical/{game_id}` | GET | 查看游戏中期记忆（按 game_id + user_id） | Bearer |
| `/avatar/game-memory/long-term` | GET | 查看游戏长期记忆（跨游戏，按 user_id） | Bearer |
| `/avatar/game-memory/all` | GET | 游戏记忆三层全量展示 | Bearer |
| `/avatar/game-memory/distill` | POST | 手动触发游戏事件蒸馏（调试接口） | Bearer |
| `/avatar/game-memory/reflect` | POST | 手动触发游戏记忆反思（调试接口） | Bearer |
| `/task/list` | GET | 列出所有任务卡片（含解析后的元信息、进度） | Bearer |
| `/task/{filename}` | GET | 获取单个任务详情（含原始 Markdown） | Bearer |
| `/task/{filename}` | PUT | 更新任务文件内容 | Bearer |
| `/task/{filename}/move` | POST | 移动任务到目标状态目录 | Bearer |
| `/task/{filename}/metadata` | PATCH | 局部更新任务元信息（动态字段白名单） | Bearer |
| `/task/trigger-run` | POST | 标记任务为 running（实际执行由 CLI 完成） | Bearer |

<br>

## <span style="color:orange">本项目开发采用的SDD开发规范</span>

<b style="color:#FFD700; font-size:1.1em">SDD 核心原则</b>：
- **文档即源码，代码是编译产物** — 自然语言文档是"源代码"，对应房子建造的设计图纸，代码是"编译产物"，也就是建造好的房屋，LLM 是"编译器"，对应的是建造团队。方向永远是 **文档 → 代码**，永远通过图纸的指导来建造房屋。
- **人做决策，AI 做执行** — 人 = Navigator（需求定义、架构决策、验收），AI = Driver（写代码、测试、debug、部署）
- **多轮沟通，确认后再动手** — 针对用户决策进行多轮沟通，明确做什么和不做什么，由用户完全确定后再制定任务，根据任务再操作
- **经验积累是核心壁垒** — 持续积累经验到 `experience/`，定期分析，将高价值经验提炼为规则、Agent 或 Skill
- **自验证闭环** — Agent 自己写代码，自己运行，自己测试，自己 debug。人只在关键 Gate 介入
- **文件即协议，过程即消耗** — 每个步骤的产出都是文件，文件是所有参与者之间的通用通信协议。多轮推理是工作记忆，用完即释放；结果文件是蒸馏后的精华，持久传递给下游
- **一切开发围绕任务文件** — 任务文件（tasks/*.md）是开发的最小执行单元。需求通过对话蒸馏为任务文件，任务文件驱动 Agent 流水线执行，执行结果追加回任务文件。不存在脱离任务文件的开发活动（快速通道除外）
- **交互用 Skill，自治用 Agent** — 需要人交互（对话、确认）→ Skill；可独立执行（检查、开发、部署）→ Agent
- **先计划后执行** — 先写计划再审核计划，规划阶段完成所有决策，执行阶段只管干活
- **串行流水线** — 开发流程串行执行（tester → developer → deployer），避免并发冲突；全局巡检可并行
- **容错与回滚** — 每一步都有失败处理路径，支持断点续传和自动回滚
- **结果即上下文** — 下游任务只读上游的结果文件，不继承过程上下文；过程是消耗品，结果是资产

<b style="color:#FFD700; font-size:1.1em">开发流程</b>：
- **阶段一：任务规划**（主对话，人参与）— `/sdd-task-create` 多轮沟通 → 更新 specs/ → 生成 tasks/ → 按需 task-reviewer 审查 → 人 Sign-off
- **阶段二：任务执行**（人触发，全自动）— `/sdd-task-run` → tester 先写测试 → developer 编码实现 → deployer 部署（按任务配置）
- **TDD 顺序**：tester 先行（基于 spec 写测试），developer 后行（写代码使测试通过）

<b style="color:#FFD700; font-size:1.1em">自动触发规则</b>（Claude 必须遵守）：
- **收到用户消息后，先匹配 Skill/Agent 触发场景（见下方清单），再行动** — 不要先探索代码或直接动手
- 快速通道的小改动除外（见下方标准）

<b style="color:#FFD700; font-size:1.1em">快速通道</b>（小改动无需走完整流水线）：

| 变更类型 | 判断标准 | 流程 |
|---------|---------|------|
| 单文件 bugfix | 改动 ≤1 文件，不涉及 API/数据库 | 直接修改 → 运行测试 → commit |
| 配置修改 | settings.py / .env 等 | 直接修改 → 验证服务启动 → commit |
| 文档修正 | specs/ / docs/ 或 CLAUDE.md 的文字修正 | 直接修改 → commit |

<b style="color:#FFD700; font-size:1.1em">文档体系三层分工</b>：

| 层级 | 文件 | 定位                                 | 何时读取 | 生命周期 |
|------|------|------------------------------------|----------|----------|
| 全局入口 | `CLAUDE.md` | 项目全貌：架构、目录、接口、规范                   | 每次操作 | 长期 |
| 规范层 | `specs/*.md` | 特定领域的详细设计（SDD 的"源码"、图纸）            | 修改对应模块时按需读取 | 长期 |
| 文档层 | `docs/*.md` | 项目通用文档（技术全景、参考资料）                    | 需要背景知识时按需读取 | 长期 |
| 执行层 | `tasks/*.md` | AI 的工作指令和进度追踪                      | 启动/恢复任务时 | 临时，完成即归档 |
| 报告层 | `reports/*.md` | 巡检 Agent 自动生成的检查报告                 | 查看巡检结果时 | 中期，定期清理 |
| 经验层 | `experience/` | 失败教训和巡检洞察（pipeline/ + inspection/） | 部署/巡检失败时自动写入，排查问题时参考 | 长期 |

> specs/ 回答"要建什么"（设计真相），docs/ 回答"背景知识"（通用文档），tasks/ 回答"在建什么、建到哪了"（执行状态），reports/ 回答"检查了什么"（巡检快照），experience/ 回答"踩过什么坑"（经验积累）。

<b style="color:#FFD700; font-size:1.1em">tasks/ 使用规则</b>：
- **生成方式**：`/sdd-task-create`（规划→任务）
- **命名格式**：`<YYYYMMDD>-<HHMMSS>-<类型>-<简述>.md`（日期前置，ls 自动按时间排序；类型：fix / feature / optimize / refactor / chore / hotfix / doc-only）
- **元信息格式**：YAML frontmatter（`---` 分隔），包含 12 个标准字段（静态 6: title/type/source/deploy/related_docs/created_at/create_duration + 动态 6: current_phase/started_at/finished_at/execution_time/test_result/progress）。动态字段由流水线通过 `PATCH /task/{filename}/metadata` 或直接编辑更新
- **状态流转**：待审查(checking/) → 待执行(根目录) → 进行中(running/) → 已完成(success/) / 失败(failed/)
- **恢复执行**：新会话中说"执行任务：tasks/xxx.md"，AI 读取上下文后继续工作
- **维护规则**：生成文件前必须 `date` 获取真实时间 | 每完成一个子任务立刻更新 checkbox | 单个 task 不超过 100 行 | 设计决策须同步到 specs/

<br>


## <span style="color:orange">Skill + Agent 体系</span>

> <b style="color:#FFD700; font-size:1.1em">划界原则：需要人交互 → Skill，可自治执行 → Agent</b>

### <span style="color:#DA70D6">Skill 清单（6 个，运行在主对话上下文）</span>

| Skill | 触发命令 | 自动触发场景 |
|-------|----------|-------------|
| `sdd-task-create` | `/sdd-task-create` | 用户提出新需求/功能请求（"需求"、"新功能"、"我想要"、"能不能加"、"增加"、"添加"、"支持"、"优化"、"重构"等），且不属于快速通道 |
| `sdd-task-run` | `/sdd-task-run` | 用户说"执行任务"、"跑任务"、"run task"，或指定 `tasks/*.md` 文件 |
| `sdd-init` | `/sdd-init` | 用户说"初始化 SDD"、"SDD 健康检查"，或新项目首次接入 SDD 框架 |
| `drawio-to-img` | `/drawio-to-img` | 用户要求导出 .drawio 文件为图片，或文档中需要嵌入 drawio 图 |
| `img-compress` | `/img-compress` | 用户要求压缩图片，或图片文件 >500KB 需要优化 |
| `skill-creator` | `/skill-creator` | 用户要求创建/修改/测试 Skill |

### <span style="color:#DA70D6">Agent 清单（8 个，运行在独立上下文，可自治执行）</span>

| Agent | 触发场景 | 触发方式 |
|-------|---------|---------|
| `sdd-arch-reviewer` | 用户说"架构审查"、"检查解耦"、"全局巡检"，或完成大功能后需要架构验证 | 手动 / 全局巡检并行 |
| `sdd-doc-aligner` | 用户说"文档对齐"、"检查文档"、"全局巡检"，或代码改动后需确认文档同步 | 手动 / 全局巡检并行 |
| `sdd-test-checker` | 用户说"测试覆盖"、"检查测试"、"全局巡检"，或新增模块后需确认测试完整性 | 手动 / 全局巡检并行 |
| `sdd-ops-checker` | 用户说"线上检查"、"服务状态"、"全局巡检"，或部署后需确认服务健康 | 手动 / 全局巡检并行 |
| `sdd-task-reviewer` | 任务文件涉及多模块 / 数据库变更 / 新增 API 端点时，由 `/sdd-task-create` 自动判断调用 | `/sdd-task-create` 自动 |
| `sdd-tester` | 任务进入执行阶段，TDD 先行写测试 | `/sdd-task-run` 自动 |
| `sdd-developer` | 测试就绪后，编码实现使测试通过 | `/sdd-task-run` 自动 |
| `sdd-deployer` | 任务标记"需要部署=是"且开发完成后，自动部署+健康检查 | `/sdd-task-run` 自动 |



### <span style="color:#DA70D6">文档编写样式规范</span>

```html
# <span style="color:red">一级标题</span>
## <span style="color:orange">二级标题</span>
### <span style="color:#DA70D6">三级标题</span>
<b style="color:#FFD700; font-size:1.1em">重点文字</b>
```
**格式要点**：对比/列表类优先用表格 | 代码块标注语言 | 最多三级标题 | 开门见山说明目的
**要求**：生成任何文档，md格式文件，都要满足这个样式规范。


<br>

## <span style="color:orange">线上环境</span>

- 服务器: `ubuntu@34.220.119.9`
- 端口: `8485`
- API 地址: http://34.220.119.9:8485
- API 文档: http://34.220.119.9:8485/docs
- 虚拟环境: `/home/ubuntu/Airvana_env`
- 项目目录: `/home/ubuntu/AIADAvatarAgentAIGPrj`

<br>


### <span style="color:#DA70D6">Commands</span>

```bash
# 本地服务管理（PID 和日志输出到 .run/ 目录）
./service_api.sh start                      # 启动（后台运行）
./service_api.sh stop                       # 停止
./service_api.sh restart                    # 重启
./service_api.sh status                     # 查看状态

# 部署到线上
./deploy.sh

# 数据库迁移
alembic revision --autogenerate -m "描述"  # 生成迁移
alembic upgrade head                        # 应用迁移
alembic downgrade -1                        # 回滚一个版本
alembic history                             # 查看迁移历史

# 测试
pytest api/ -v                              # 运行所有测试
pytest api/avatar/tests/ -v                 # 运行单个模块测试
pytest api/chat/tests/test_service.py -v    # 运行单个测试文件
```

<br>

## <span style="color:orange">设计文档索引</span>

| 文档                    | 何时读取                                       |
|-------------------------|------------------------------------------------|
| `specs/系统设计文档.md`  | 实现新功能、修改服务层/数据库设计时             |
| `specs/分身画像.md`      | 修改画像创建/编辑逻辑时                        |
| `specs/聊天.md`          | 修改聊天、会话列表、聊天历史逻辑时             |
| `specs/反思.md`          | 修改每日定时反思/记忆晋升逻辑时                   |
| `specs/记忆管理.md`      | 修改对话记忆三层蒸馏/CRUD/缓存逻辑时               |
| `specs/游戏记忆.md`      | 修改游戏记忆模块（事件上报/蒸馏/反思/对话集成）时    |
| `Airvana/docs/AI分身前端页面.md` | 修改前端三视图/会话管理/流式渲染时（文档在 Airvana 项目） |
