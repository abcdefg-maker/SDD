# <span style="color:red">sdd-init Spec</span>

sdd-init 是一个可移植的 SDD 项目初始化 Skill，支持初始化模式（新项目/老项目）和健康检查模式。复制 `.claude/skills/` 到任何项目，执行 `/sdd-init` 即可按 SDD 方式工作。

---

## <span style="color:red">§0. Skill 概览</span>

### <span style="color:orange">文件职责</span>

| 文件 | 职责 | 被谁调用 |
|------|------|----------|
| `.claude/skills/sdd-init/SKILL.md` | 工作流程定义（两种模式的入口） | Claude Code 框架 |
| `references/sdd-principles.md` | SDD 核心理念 + 原则 | SKILL.md Phase 3 生成 CLAUDE.md 时 |
| `references/claudemd-template.md` | CLAUDE.md 结构模板 + 各章节生成指引 | SKILL.md Phase 3 生成 CLAUDE.md 时 |
| `references/init-questions.md` | 对话阶段的问题清单（新项目/老项目） | SKILL.md Phase 2 对话时 |

### <span style="color:orange">调用关系</span>

```
/sdd-init
    ├→ references/init-questions.md       # Phase 2 对话
    ├→ references/sdd-principles.md       # Phase 3 生成 SDD 内容
    ├→ references/claudemd-template.md    # Phase 3 生成 CLAUDE.md
    └→ 健康检查模式时调用:
         ├→ /doc-check
         ├→ /code-doc-align
         └→ /arch-review
```

---

## <span style="color:red">§1. 两种模式</span>

```
/sdd-init
    |
    v
检查项目是否有 CLAUDE.md
    |-- 无 --> 初始化模式（Phase 1-3）
    +-- 有 --> 健康检查模式（Phase 4）
```

---

## <span style="color:red">§2. 初始化模式</span>

### <span style="color:orange">Phase 1: 探测项目现状</span>

自动扫描（不需用户输入）：

- 文件结构和目录组织
- 技术栈（package.json / requirements.txt / go.mod 等）
- 已有文档（README.md、docs/ 等）
- API 端点（router 文件）
- 数据库模型（ORM 模型）
- Git 信息（remote URL、分支）

```
扫描结果
    |-- 无/少量代码文件 --> 新项目（对话侧重从零定义）
    +-- 有代码结构     --> 老项目（对话侧重确认 AI 推断 + 补齐缺失）
```

### <span style="color:orange">Phase 2: 多轮对话确认</span>

核心原则：**多轮沟通，明确做什么和不做什么，由用户完全确定后再操作。**

每轮 3-5 个问题，分批推进。需要确认的信息（参考现有 CLAUDE.md 章节）：

| 分类 | 新项目（需定义） | 老项目（需确认/补齐） |
|------|-----------------|---------------------|
| 项目定位 | 一句话描述、核心功能列表 | AI 推断是否准确 |
| 技术栈 | 语言/框架选型 | 自动检测结果是否完整 |
| 系统架构 | 模块划分、组件关系 | 推断的架构是否准确 |
| 目录结构 | 约定目录组织方式 | 现有结构是否需要调整 |
| API 接口 | 初始端点规划（如有） | 扫描结果是否完整 |
| 数据模型 | 核心表设计（如有） | 扫描结果是否完整 |
| 线上环境 | 服务器、端口、部署方式（可选跳过） | 补充部署信息 |
| 编码规范 | 命名风格、commit 风格等 | 现有习惯是否要固化为规范 |

问题清单详见 `references/init-questions.md`。

### <span style="color:orange">Phase 3: 生成输出</span>

| 生成物 | 条件 | 说明 |
|--------|------|------|
| `CLAUDE.md` | 始终生成 | 项目入口文档（结构见 §3） |
| `docs/` 目录 | 始终生成 | 按已识别的模块创建骨架文档 |
| `tasks/` 目录 | 始终生成 | 空目录 |
| `deploy.sh` | 用户提供了服务器信息时 | 部署脚本 |

**不生成**：业务代码文件（main.py、requirements.txt 等）。

---

## <span style="color:red">§3. CLAUDE.md 生成结构</span>

### <span style="color:orange">整体结构</span>

```markdown
# CLAUDE.md

项目导航和开发指引。

## 项目概述
  功能需求列表

## 技术栈

## 系统架构
  架构图 + 解耦规则（如适用）

## 目录结构
  精简目录树（渐进式披露，不展开细节）

## ER 关系图
  （如有数据库）

## API 接口
  （如有）

## 开发规范
  SDD 核心原则（4 条）
  SDD 五步流程
  开发流程（必须遵守）
  文档体系三层分工

## 线上环境
  （如有）

## 部署
  （如有）

## Commands

## Coding Conventions

## Skill 工具
  skill 表（名字 + 触发命令 + 一句话说明）
  协作流程图

## 设计文档索引
```

各章节按项目实际情况裁剪，没有数据库则省略 ER 关系图，没有服务器则省略线上环境和部署。

结构模板和生成指引详见 `references/claudemd-template.md`。

### <span style="color:orange">开发规范章节（SDD 内容）</span>

以下内容由 sdd-init 写入每个项目的 CLAUDE.md 开发规范章节：

```markdown
**SDD 核心原则**：
- **文档即源码，代码是编译产物** — 文档是唯一真相，代码由 AI 基于文档生成
- **No Doc, No Code** — 修改前先更新文档，文档是规范的唯一真相
- **人做决策，AI 做执行** — 人 = Navigator（需求定义、架构决策、验收），AI = Driver（写代码、测试、debug）
- **多轮沟通，确认后再动手** — 针对用户需求进行多轮沟通，明确做什么和不做什么，由用户完全确定后再操作

**SDD 五步流程**：
1. Intent（意图定义）→ 人描述需求
2. Spec（规范生成）→ AI 草拟文档，人审核 Sign-off
3. Generate（AI 生成）→ AI 基于文档生成代码
4. Validate（验证校准）→ AI 自主测试，循环直到通过
5. Sync（文档同步）→ 代码变更后同步更新文档

**开发流程（必须遵守）**：
1. 新功能/重大变更 → 先执行 /sdd-spec 完成设计 → 人 Sign-off → 再编码
2. 实现完成后 → /doc-update 同步文档 → /code-doc-align + /doc-check + /test-check 并行验证
3. 禁止未经设计直接编码新功能，bugfix 和小调整除外

**文档体系三层分工**：
- docs/（规范层）→ 设计真相，长期维护
- tasks/（执行层）→ AI 工作指令和进度追踪，完成即归档/删除
- 设计决策写 docs/，执行状态写 tasks/，绝不混淆
```

SDD 理念详见 `references/sdd-principles.md`。

### <span style="color:orange">Skill 工具章节</span>

```markdown
## Skill 工具

| Skill | 触发命令 | 说明 |
|-------|----------|------|
| sdd-init | /sdd-init | 项目 SDD 初始化 / 健康检查 |
| sdd-spec | /sdd-spec <功能描述> | 交互式设计会话，生成 SDD 规格文档 |
| doc-update | /doc-update | 代码变更后同步更新文档 |
| code-doc-align | /code-doc-align | 检查代码实现与文档是否一致 |
| doc-check | /doc-check | 检查文档格式规范与逻辑自洽 |
| test-check | /test-check | 方法/接口级测试覆盖分析 |
| arch-review | /arch-review | 架构健康度分析 |
| ops-check | /ops-check | SSH 远程检查线上服务健康状态 |

### 协作流程

设计阶段:  /sdd-spec → 人确认 → 锁定 spec 到 docs/
实现阶段:  人/AI 根据 spec 编码 → /doc-update 同步文档
验证阶段:  /code-doc-align + /doc-check + /test-check 并行检查
维护阶段:  /arch-review 架构审计 + /ops-check 线上巡检
```

---

## <span style="color:red">§4. 健康检查模式</span>

当项目已有 CLAUDE.md 时自动进入。

### <span style="color:orange">Step 1: 自检</span>

sdd-init 自身检查（不依赖其他 skill）：

| 检查项 | 规则 |
|--------|------|
| CLAUDE.md 结构 | 是否包含 §3 定义的必要章节 |
| SDD 核心原则 | 开发规范章节是否包含 4 条核心原则 |
| SDD 五步流程 | 开发规范章节是否包含五步流程 |
| Skill 调用表 | 是否列出所有可用 skill |
| docs/ 目录 | 是否存在 |
| tasks/ 目录 | 是否存在 |
| 设计文档索引 | 索引的文件是否实际存在 |

### <span style="color:orange">Step 2: 调用其他 skill</span>

自动触发以下检查（只读，只输出报告）：

| Skill | 检查内容 |
|-------|----------|
| `/doc-check` | 文档格式规范与逻辑自洽 |
| `/code-doc-align` | 代码实现与文档是否一致 |
| `/arch-review` | 架构健康度 |

### <span style="color:orange">Step 3: 输出报告 + 修复任务</span>

汇总所有检查结果，生成 `tasks/sdd-health-<日期>.md`：

```markdown
# SDD 健康检查

- 状态: 待修复
- 创建时间: YYYY-MM-DD
- 来源: /sdd-init 健康检查

## 自检结果

- [x] CLAUDE.md 结构完整
- [ ] 开发规范缺少 SDD 五步流程
- [x] docs/ 目录存在
- [x] tasks/ 目录存在

## doc-check 结果

- [ ] docs/聊天.md: 接口定义缺少错误响应
- ...

## code-doc-align 结果

- [ ] CLAUDE.md ER 图缺少字段: ...
- ...

## arch-review 结果

- [x] 架构健康度: 优
```

---

## <span style="color:red">§5. 关键原则</span>

| 原则 | 说明 |
|------|------|
| **不写业务代码** | 只生成文档和目录骨架 |
| **人做决策** | 所有信息由用户多轮确认后才写入 |
| **渐进式披露** | CLAUDE.md 只放精简原则，详细规范在 skill references 中按需加载 |
| **幂等安全** | 健康检查模式只读不改，问题输出到 tasks/ |
| **自包含** | sdd-init 的 references 独立于其他 skill，不依赖 doc-update 的文档 |
