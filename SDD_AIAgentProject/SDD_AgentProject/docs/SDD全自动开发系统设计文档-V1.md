# <span style="color:red">SDD 全自动开发系统设计文档</span>

> 基于 Claude Code Agents + Skills 的 Spec-Driven Development 全自动开发体系
>
> 版本: v1.0

---

## <span style="color:red">§0 文档概览</span>

### <span style="color:orange">本文档定位</span>

> ⚠️ 本文档是 SDD 全自动开发系统的**设计蓝图**，描述目标架构和完整流程设计。
> 文档中的 Skill / Agent / 流程编排等内容为规划设计，不代表当前项目已实施状态。

本文档是 SDD 全自动开发系统的**顶层架构设计**，定义了：
- Skill + Agent 混合架构的完整拓扑（3 Skill + 8 Agent）
- 两个核心流程（全局巡检 + 开发流程）的详细编排
- 每个 Agent / Skill 的职责边界与交互协议
- 自进化机制（经验积累 + 定期分析进化）
- Context Window 管理、成本管理、中断恢复等运行时策略

### <span style="color:orange">关键术语</span>

| 术语 | 定义 |
|------|------|
| Navigator | 人类角色，负责意图定义、架构决策、验收 |
| Driver | AI 角色，负责写代码、测试、debug、部署 |
| Orchestrator | 主对话（Claude Code 主线程），负责串联 Agent 流水线 |
| Skill | 运行在主对话上下文中的能力包（SKILL.md + 支持文件），适合需要人交互的场景 |
| Subagent | 独立上下文中运行的专门 AI 助手（.claude/agents/*.md），适合可自动执行的场景 |
| Sign-off | 人类确认点，规划阶段结束时人审核并确认任务文件，之后执行全自动 |
| 上下文蒸馏 | 任务执行中的多轮对话/推理是工作记忆，结束时蒸馏为结果文件；下游任务只读结果，不继承过程上下文 |
| 结果文件 | 每个步骤的持久化产出（文档/任务/报告），是人与 AI、AI 与 AI 之间的通用通信协议 |
| 快速通道 | 单文件 bugfix / 配置修改 / 文档修正等小改动，无需完整流水线 |

---

## <span style="color:red">§1 核心理念</span>

### <span style="color:orange">1.1 AI Native 开发范式</span>

```
传统开发:  人写代码 → 人测试 → 人部署 → 人维护文档
SDD 开发:  人定义意图 → AI 生成 Spec → AI 生成代码 → AI 测试 → AI 部署
          ↑ 人 Sign-off                                        ↑ 人验收
```

- <b style="color:#FFD700; font-size:1.1em">文档即源码，代码是编译产物</b> — 自然语言文档是"源代码"，代码是"编译产物"，LLM 是"编译器"。方向永远是 **文档 → 代码**
- <b style="color:#FFD700; font-size:1.1em">人做决策，AI 做执行</b> — 人 = Navigator（需求定义、架构决策、验收），AI = Driver（写代码、测试、debug、部署）
- <b style="color:#FFD700; font-size:1.1em">经验积累是核心壁垒</b> — 持续积累经验到 `docs/experience/`，定期分析，将高价值经验提炼为规则、Agent 或 Skill
- <b style="color:#FFD700; font-size:1.1em">自验证闭环</b> — Agent 自己写代码，自己运行，自己测试，自己 debug。人只在关键 Gate 介入
- <b style="color:#FFD700; font-size:1.1em">文件即协议，过程即消耗</b> — 每个步骤的产出都是文件，文件是所有参与者之间的通用通信协议。任务执行中的多轮推理是工作记忆，用完即释放；结果文件是蒸馏后的精华，持久传递给下游

### <span style="color:orange">1.2 设计原则</span>

| # | 原则 | 说明 |
|---|------|------|
| 1 | No Doc, No Code | 禁止在没有文档支撑的情况下直接修改代码 |
| 2 | 交互用 Skill，自治用 Agent | 需要人交互（对话、确认）→ Skill；可独立执行（检查、开发、部署）→ Agent |
| 3 | 先计划后执行 | 让一个 Agent 先写计划，再开另一个 Agent 审核计划 |
| 4 | 最小权限 | 每个 Agent 只拥有完成任务所需的最少工具 |
| 5 | 串行流水线 | 开发流程串行执行，避免并发冲突；全局巡检可并行 |
| 6 | 渐进式披露 | 文档和上下文按需加载，不浪费 context window |
| 7 | 可移植性 | Agent/Skill 不含项目特定信息，从 CLAUDE.md 动态读取 |
| 8 | 容错与回滚 | 每一步都有失败处理路径，支持断点续传和自动回滚 |
| 9 | 结果即上下文 | 下游任务只读上游的结果文件，不继承过程上下文；过程是消耗品，结果是资产 |
| 10 | 成本意识 | 简单任务用低成本模型，复杂任务用高能力模型 |

### <span style="color:orange">1.3 角色模型</span>

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Human (Navigator)                            │
│  定义 Intent · 设计约束 · Review 结果 · Sign-off · Gate 确认        │
└──────────────────────────────┬──────────────────────────────────────┘
                               │ 意图 + 约束
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   Orchestrator (主对话)                               │
│  读取 CLAUDE.md · 串联 Agent 流水线 · 汇总结果 · 向人汇报             │
│  类比: 项目经理，调度所有 Agent 的执行顺序                              │
└───┬─────────────────────────────────────────────────────────────────┘
    │
    ├─── 全局巡检（§3，独立流程，随时触发）
    │     4 个巡检 Agent 并行: arch-reviewer + doc-aligner + test-checker + ops-checker
    │
    └─── 开发流水线（§4）
          │
          ├─ 阶段一：规划（人参与，主对话）
          │   sdd-task-create(Skill) → 按需 Task-Reviewer(Agent)
          │
          └─ 阶段二：执行（全自动，无需人参与）
              Tester(Agent) → Developer(Agent) → Deployer(Agent，按任务文件配置)
```

8 个 Agent 分属两条流程：全局巡检（4 个，并行）+ 开发流水线（4 个，串行）。完整清单见 §2.3。

### <span style="color:orange">1.4 文件驱动架构：上下文蒸馏与流水线解耦</span>

大模型的根本工作方式是**根据输入生成输出**。一个任务的执行过程中，会经历多轮对话、工具调用、逐步推理，产生大量中间上下文，最终收敛为一个结果。对后续任务而言，只需要这个结果，不需要重走推理路径。

#### <span style="color:#DA70D6">为什么要蒸馏：上下文-性能曲线</span>

大模型的输出准确率**不是上下文越多越好**，而是存在一个最优区间：

<img src="images/context-performance-curve.png" width="400" />

曲线呈现**不对称倒 U 型**，分为三个阶段：

| 阶段 | 上下文特征 | 模型表现 |
|------|-----------|---------|
| 急速上升期（左侧） | 从几乎无到关键信息补齐 | 每增加一点精准上下文，准确率大幅跃升 |
| 最优平台期（顶部） | 任务所需的精准上下文恰好覆盖 | 注意力集中，输出准确率达到峰值并维持 |
| 过载衰减期（右侧） | 无关信息持续累积 | 注意力被稀释，先缓慢下降，后加速恶化 |

**上下文蒸馏的作用**：每一步只传递蒸馏后的结果文件（不传递过程上下文），把下游 Agent 锁定在最优平台期，避免滑入过载衰减区。

#### <span style="color:#DA70D6">蒸馏机制</span>

```
任务 A 执行过程:
┌──────────────────────────────────────────────────────────┐
│ 多轮沟通 → 需求澄清 → 工具调用 → 推理 → 修正 → 再推理   │  ← 工作记忆
│                                                          │    （过程，用完即弃）
│ 最终产出: result.md                                       │  ← 蒸馏后的精华
└──────────────────────────────────────────────────────────┘     （结果，持久保存）

任务 B 启动:
┌──────────────────────────────────────────────────────────┐
│ 读取 result.md  ← 只需要结果，不需要 A 的过程上下文       │
│ 新的多轮推理 → ... → 新的 result.md                       │
└──────────────────────────────────────────────────────────┘
```

#### <span style="color:#DA70D6">三层价值</span>

| 层次 | 机制 | 效果 |
|------|------|------|
| 效率层 | 下游只读结果文件，不继承过程上下文 | 每个 Agent 工作在上下文最优区间，注意力不被稀释 |
| 解耦层 | 文件是步骤间的唯一通信协议 | 规划与执行异步解耦，Agent 间无需共享会话 |
| 持久层 | 每步产出一个文件（文档/任务/报告） | 协作成果不随会话消失，可追溯、可恢复、可审核 |

<b style="color:#FFD700; font-size:1.1em">在流水线中的体现</b>：

```
规划阶段:
sdd-task-create        → tasks/<任务>.md         （需求蒸馏为任务文件）
task-reviewer   → 追加审查报告到任务文件   （审查结论蒸馏为文字）

执行阶段（全自动）:
tester          → 追加测试报告到任务文件   （测试用例蒸馏为报告）
developer       → 追加执行报告到任务文件   （编码过程蒸馏为报告）
deployer        → 追加部署报告到任务文件   （部署过程蒸馏为报告，按任务配置触发）

全局巡检        → reports/<类型>-<时间戳>.md （检查过程蒸馏为报告）
```

每个 Agent 启动时读文件获取上下文，结束时把结论写回文件。<b style="color:#FFD700; font-size:1.1em">目录即状态，文件即上下文，过程即消耗，结果即资产。</b>

---

## <span style="color:red">§2 系统架构</span>

### <span style="color:orange">2.1 Skill + Agent 混合架构总览</span>

```
┌─────────────────────────────────────────────────────────────────────────┐
│                       SDD 全自动开发系统 v3.0                             │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─── Human Layer ───────────────────────────────────────────────────┐  │
│  │  Intent 定义（sdd-task-create 对话）· Sign-off（确认任务文件）            │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                               │                                         │
│  ┌─── Orchestrator Layer (主对话) ───────────────────────────────────┐  │
│  │                                                                   │  │
│  │  读取 CLAUDE.md → 判断流程类型 → 调度 Agent/Skill → 汇总结果     │  │
│  │                                                                   │  │
│  │  可调度的 Skill（主对话上下文）:                                  │  │
│  │  ┌───────────────┬────────────┬────────────┐                        │  │
│  │  │sdd-task-create│sdd-task-run│sdd-init    │                        │  │
│  │  │(需求→任务)    │(执行流水线)│(初始化)    │                        │  │
│  │  └───────────────┴────────────┴────────────┘                        │  │
│  │  （文档格式标准统一写在 CLAUDE.md，无需额外 Skill 依赖）            │  │
│  │                                                                   │  │
│  │  可调度的 Agent（规划阶段，按需）:                                  │  │
│  │  ┌─────────────────────────────────────────┐                          │  │
│  │  │ task-reviewer（架构+代码双维度审查任务）  │                          │  │
│  │  └─────────────────────────────────────────┘                          │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                               │                                         │
│  ┌─── Agent Layer (独立上下文，可自治执行) ─────────────────────────┐  │
│  │                                                                   │  │
│  │  ┌── 全局巡检 (并行) ─────────────────────────────────────────┐  │  │
│  │  │ arch-reviewer   doc-aligner   test-checker   ops-checker   │  │  │
│  │  │ (架构+代码)     (文档+对齐)   (测试覆盖)     (线上健康)    │  │  │
│  │  └────────────────────────────────────────────────────────────┘  │  │
│  │                                                                   │  │
│  │  ┌── 开发流水线 (串行, 全自动) ────────────────────────────────┐  │  │
│  │  │ tester → developer → deployer(按配置触发)                  │  │  │
│  │  │ (写测试)  (编码实现)   (部署+回滚)                         │  │  │
│  │  └────────────────────────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                                                                         │
│  ┌─── Knowledge Layer (共享基础) ────────────────────────────────────┐  │
│  │                                                                   │  │
│  │  CLAUDE.md          docs/              docs/experience/            │  │
│  │  (项目上下文+格式标准) (设计规范)        (经验积累)                  │  │
│  │                                                                   │  │
│  │  tasks/             reports/           .claude/agents/             │  │
│  │  (执行状态追踪)     (审查/巡检报告)    (Agent 定义)               │  │
│  │                                                                   │  │
│  │  .claude/skills/                                                  │  │
│  │  (Skill 定义)                                                     │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### <span style="color:orange">2.2 Skill vs Agent 划界原则</span>

> <b style="color:#FFD700; font-size:1.1em">需要人交互 → Skill，可自治执行 → Agent</b>

| 维度 | Skill（交互式） | Agent（自治式） |
|------|----------------|----------------|
| 交互模式 | 需要多轮人机对话 | 可独立执行，不需交互 |
| 上下文 | 依赖当前对话上下文 | 独立上下文足够 |
| 并行能力 | 占用主对话，无法并行 | 后台运行，可多个并行 |
| 典型场景 | 需求对话、任务生成、执行触发 | 架构检查、文档对齐、测试、编码、部署 |

### <span style="color:orange">2.3 完整组件清单</span>

#### <span style="color:#DA70D6">Skill 清单（3 个，运行在主对话上下文）</span>

| Skill | 触发方式 | 定位 |
|-------|---------|------|
| sdd-init | `/sdd-init` | 项目 SDD 初始化 / 健康检查 |
| sdd-task-create | `/sdd-task-create` | 统一的需求对话 → 任务生成（自适应深度：轻量/中等/重度） |
| sdd-task-run | `/sdd-task-run` | 执行任务流水线：读取任务文件 → 按类型编排 tester → developer → deployer（按配置触发） |

#### <span style="color:#DA70D6">Agent 清单（8 个，可自治执行，运行在独立上下文）</span>

| 流程 | 阶段 | Agent | 职责 | 输入 | 文件 | 模型 |
|------|------|-------|------|------|------|------|
| 巡检 | — | sdd-arch-reviewer | 架构设计审查 + 代码是否遵循设计 | CLAUDE.md + docs/ + 源代码 | `.claude/agents/sdd-arch-reviewer.md` | opus |
| 巡检 | — | sdd-doc-aligner | 文档-代码对齐检查 | CLAUDE.md + docs/ + 源代码 | `.claude/agents/sdd-doc-aligner.md` | opus |
| 巡检 | — | sdd-test-checker | 测试覆盖分析 | CLAUDE.md + 源代码 + 测试文件 | `.claude/agents/sdd-test-checker.md` | opus |
| 巡检 | — | sdd-ops-checker | SSH 线上健康检查 | CLAUDE.md（线上环境章节） | `.claude/agents/sdd-ops-checker.md` | opus |
| 开发 | 规划 | sdd-task-reviewer | 架构+代码双维度审查任务（按需） | 任务文件 + CLAUDE.md + 源代码 | `.claude/agents/sdd-task-reviewer.md` | opus |
| 开发 | 执行 | sdd-tester | 基于 spec + 项目约定编写测试（非必要不读本次新增的实现代码） | 任务文件 + docs/ + schemas + models + router 签名 + conftest + 现有代码 | `.claude/agents/sdd-tester.md` | opus |
| 开发 | 执行 | sdd-developer | 编码实现，使 tester 的测试通过 | 任务文件 + 测试文件 + CLAUDE.md + docs/ + 源代码 | `.claude/agents/sdd-developer.md` | opus |
| 开发 | 执行 | sdd-deployer | 部署 + 健康检查 + 自动回滚 | 任务文件 + CLAUDE.md（部署/线上环境章节） | `.claude/agents/sdd-deployer.md` | opus |

### <span style="color:orange">2.4 技术约束与应对</span>

| 约束 | 来源 | 影响 | 应对策略 |
|------|------|------|---------|
| Subagent 不能生成 Subagent | Claude Code 架构限制 | 开发流水线不能由 Agent 自动串联 | 主对话作为 Orchestrator，根据返回结果决定下一步 |
| Subagent 不继承父对话 Skill | Claude Code 架构限制 | Agent 无法使用主对话的 Skill | 检查类已全部 Agent 化，无需 Skill；Agent body 内联核心逻辑 |
| Context Window 有效利用率有限 | LLM 固有限制 | 大项目可能超出单个 Agent 的 context | 按模块拆分分析、结果写文件（Claude Code 自动压缩管理） |
| Subagent 不接收对话历史 | 独立上下文设计 | Agent 不知道之前讨论了什么 | 所有必要上下文通过任务文件传递 |
| 后台 Agent 无法向人提问 | 后台运行限制 | 遇到模糊情况无法澄清 | 任务文件必须足够详细；遇到无法决策的情况写入报告标注 |

### <span style="color:orange">2.5 Context Window 管理策略</span>

大项目中，单个 Agent 的 context 可能不足以一次性加载所有代码和文档。以下策略确保 Agent 在有限 context 内高效工作：

> <b style="color:#FFD700; font-size:1.1em">硬指标：传给模型的上下文总大小控制在 100K tokens 以内</b>（当前 Opus 最大 200K，100K 约为 50%，留出余量给模型推理和输出，避免进入注意力衰减区）。

#### <span style="color:#DA70D6">按模块分批检查</span>

```
巡检 Agent 工作模式（以 arch-reviewer 为例）:
  ├─ 读 CLAUDE.md → 获取模块列表和解耦规则
  ├─ 逐模块检查: api/avatar/ → api/chat/ → api/memory/ → api/reflection/
  │   每个模块: 读代码 → 检查 → 记录结果到内存 → 释放代码 context
  └─ 汇总所有模块结果 → 生成报告
```

#### <span style="color:#DA70D6">Context 预算分配</span>

> **注意**：CLAUDE.md 全文由 Claude Code 系统自动注入，所有 Agent/Skill 启动时即拥有完整 CLAUDE.md，无需主动读取，也无法选择性加载。以下预算分配仅针对需要 Agent 主动用 Read 工具加载的内容。

| Agent | 自动注入（无需管理） | 主动加载的内容（预算管理重点） |
|-------|-------------------|--------------------------|
| sdd-arch-reviewer | CLAUDE.md 全文 | docs/ 设计文档 (必读) + 逐模块源代码对照 (按需) |
| sdd-doc-aligner | CLAUDE.md 全文 | docs/ (必读) + 逐模块源代码对照 (按需) |
| sdd-test-checker | CLAUDE.md 全文 | 逐模块测试文件 + 源代码 (按需) |
| sdd-ops-checker | CLAUDE.md 全文 | 无额外文件（SSH 命令获取信息） |
| sdd-developer | CLAUDE.md 全文 | 任务文件 (必读) + 测试文件 (必读) + 关联 docs/ + 源代码 (按需) |
| sdd-task-reviewer | CLAUDE.md 全文 | 任务文件 (必读) + 关联源代码 (按需) |

### <span style="color:orange">2.6 成本管理</span>

#### <span style="color:#DA70D6">模型选择策略</span>

所有 Agent 统一使用 opus 最强模型，充分发挥 LLM 的推理和判断能力。后续根据实际使用经验，按需降级到 sonnet 以优化成本。

---

## <span style="color:red">§3 全局巡检流程</span>

全局巡检是项目健康度的"定期体检"，可随时触发，不依赖开发流程。

### <span style="color:orange">3.1 触发方式</span>

| 方式 | 命令 | 说明 |
|------|------|------|
| 人工触发 | "全局巡检" / "项目健康检查" | 主对话按 §3.2 编排流程执行 |
| 自动建议 | `/sdd-init` 健康检查发现问题时 | 建议执行全量巡检 |

### <span style="color:orange">3.2 巡检编排流程</span>

```
人触发: "全局巡检"
    │
    ▼
Orchestrator (主对话)
    │
    ├─── Phase 1: 并行启动 4 个巡检 Agent ───────────────────────┐
    │                                                             │
    │  ┌─ [后台] sdd-arch-reviewer ──────────────────────────┐   │
    │  │  Phase 1: docs/ 设计自洽（模块边界/依赖/数据流）     │   │
    │  │  Phase 2: 代码 vs 设计（实现是否偏离设计文档）        │   │
    │  │  报告 → reports/arch-review-<时间戳>.md               │   │
    │  │  有问题 → 写入 tasks/fix-arch-<时间戳>.md             │   │
    │  └──────────────────────────────────────────────────────┘   │
    │                                                             │
    │  ┌─ [后台] sdd-doc-aligner ────────────────────────────┐   │
    │  │  API/数据模型/目录 vs 代码对齐 + 文档格式规范检查     │   │
    │  │  报告 → reports/doc-align-<时间戳>.md                 │   │
    │  │  有问题 → 写入 tasks/fix-doc-<时间戳>.md              │   │
    │  └──────────────────────────────────────────────────────┘   │
    │                                                             │
    │  ┌─ [后台] sdd-test-checker ───────────────────────────┐   │
    │  │  测试覆盖分析 / 测试质量 / 未覆盖方法               │   │
    │  │  报告 → reports/test-coverage-<时间戳>.md             │   │
    │  │  有问题 → 写入 tasks/fix-test-<时间戳>.md             │   │
    │  └──────────────────────────────────────────────────────┘   │
    │                                                             │
    │  ┌─ [后台] sdd-ops-checker ────────────────────────────┐   │
    │  │  读 CLAUDE.md → 获取线上环境信息（动态，不硬编码）    │   │
    │  │  SSH → 进程 / API / 版本 / 日志 / 资源                │   │
    │  │  报告 → reports/ops-health-<时间戳>.md                │   │
    │  │  有问题 → 写入 tasks/fix-ops-<时间戳>.md              │   │
    │  └──────────────────────────────────────────────────────┘   │
    │                                                             │
    ├─── Phase 2: 等待全部完成 ───────────────────────────────────┘
    │
    ▼
Orchestrator 汇总报告
    │
    ├─ 读取 reports/ 下 4 份报告，生成巡检总览 → reports/inspection-summary-<时间戳>.md
    │   架构健康: PASS/WARN/FAIL (N 项问题)
    │   文档对齐: PASS/WARN/FAIL (N 项问题)
    │   测试覆盖: PASS/WARN/FAIL (覆盖率 X%, N 个未覆盖)
    │   线上健康: PASS/WARN/FAIL (N 项问题)
    │
    ├─ 有问题时:
    │   汇总所有 tasks/ 中的新增任务文件
    │   按优先级排序展示给人
    │
    └─ 可选: 人选择立即修复 → 进入开发流水线
```

### <span style="color:orange">3.3 reports/ 目录约定</span>

所有巡检报告输出到 `reports/` 目录，持久化便于追溯和对比。

```
reports/
├── arch-review-<时间戳>.md        # 架构审查报告（sdd-arch-reviewer）
├── doc-align-<时间戳>.md          # 文档对齐报告（sdd-doc-aligner）
├── test-coverage-<时间戳>.md      # 测试覆盖报告（sdd-test-checker）
├── ops-health-<时间戳>.md         # 线上健康报告（sdd-ops-checker）
└── inspection-summary-<时间戳>.md # 巡检总览（Orchestrator 汇总）
```

命名规则：`<报告类型>-<YYYYMMDD>-<HHMMSS>.md`，时间戳用 `date '+%Y%m%d-%H%M%S'` 获取。

### <span style="color:orange">3.4 巡检总览报告格式</span>

Orchestrator 汇总 4 份报告后生成 `reports/inspection-summary-<时间戳>.md`：

```markdown
# 全局巡检报告 - YYYY-MM-DD HH:MM:SS

## 总览
| 维度 | Agent | 状态 | 问题数 | 报告 | 生成任务 |
|------|-------|------|--------|------|---------|
| 架构健康 | sdd-arch-reviewer | PASS/WARN/FAIL | N | reports/arch-review-*.md | tasks/fix-arch-*.md |
| 文档对齐 | sdd-doc-aligner | PASS/WARN/FAIL | N | reports/doc-align-*.md | tasks/fix-doc-*.md |
| 测试覆盖 | sdd-test-checker | PASS/WARN/FAIL | N | reports/test-coverage-*.md | tasks/fix-test-*.md |
| 线上健康 | sdd-ops-checker | PASS/WARN/FAIL | N | reports/ops-health-*.md | tasks/fix-ops-*.md |

## 建议的下一步行动
1. ...
2. ...
```

---

## <span style="color:red">§4 开发流程</span>

开发流程分为两个阶段：**任务规划**（主对话，人参与对话确认）和**任务执行**（人触发，全自动完成）。两个阶段通过 `tasks/` 目录解耦。

### <span style="color:orange">4.1 两阶段总览</span>

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
阶段一：任务规划（主对话，人参与）
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

人 ↔ 主对话（多轮沟通）
      │
      ├─ 理解需求（正例/反例澄清），更新设计文档
      ├─ 自动判断：是否需要审查？
      │   ├─ 需要 → 调用 task-reviewer Agent → 审查报告写入任务文件
      │   └─ 不需要 → 直接生成
      ├─ 人确认：需求和计划合理？
      └─ 输出: tasks/<任务>.md（待执行）

可重复 ↑ 连续规划多个任务，tasks/ 积累待执行队列

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
阶段二：任务执行（人触发，全自动）
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

人: "执行 tasks/feature-xxx.md" 或 /sdd-task-run
      │
      ▼
  全自动: 测试 → 编码 → 部署（按任务配置） → 结果/失败
```

> <b style="color:#FFD700; font-size:1.1em">核心设计</b>：规划阶段完成时，所有决策已做完（需求确认、审查优化、方案锁定、是否部署）。执行阶段只管干活，不再做决策，无需人参与。两个阶段通过 `tasks/` 目录解耦 — 人可以连续规划多个任务积累在 tasks/，再根据时间安排逐个触发执行。

### <span style="color:orange">4.2 阶段一：任务规划</span>

在主对话中执行，人通过对话确认需求和计划。可连续规划多个任务。

#### <span style="color:#DA70D6">规划流程</span>

```
人: "我想给分身增加收藏功能"
    │
    ▼
主对话启动 /sdd-task-create
    │
    ├─ Phase 1: 正例/反例澄清需求（多轮对话）
    │  AI: "收藏功能 — 确认边界：
    │       正例：✅ 用户可收藏某个分身到列表 / ✅ 收藏列表可排序
    │       反例：❌ 不是收藏聊天消息 / ❌ 不需要收藏分类功能
    │       你的需求更接近哪边？有需要调整的吗？"
    │  人选择/修正 → AI 调整理解 → 循环直到需求边界清晰
    │
    ├─ Phase 2: 更新设计文档
    │  需求确认后，直接修改 docs/<模块>.md（设计真相）
    │
    ├─ Phase 3: 人 Review 文档变更
    │  展示 docs/ 的 diff → 人确认或修正 → 循环直到满意
    │
    ├─ Phase 4: 生成任务文件（草案）
    │  含: 任务清单、技术方案、涉及文件、约束
    │
    ├─ Phase 5: 按需审查（主对话自动判断）
    │  评估任务复杂度:
    │    ✓ 涉及多模块 / 数据库变更 / API 新增 → 调用 task-reviewer Agent
    │    ✓ 简单 bugfix / 文档修改 / 单文件改动 → 跳过审查
    │
    └─ Phase 6: 人 Sign-off → 任务文件存入 tasks/
       输出 1: docs/ 中更新的设计文档（设计真相）
       输出 2: tasks/<type>-<desc>-<YYYYMMDD>-<HHMMSS>.md（待执行）
```

#### <span style="color:#DA70D6">按需审查判断规则</span>

| 任务特征 | 是否审查 | 理由 |
|---------|---------|------|
| 涉及多个 api/ 模块 | 是 | 需要检查模块边界和依赖方向 |
| 新增/修改数据库表 | 是 | 需要审查数据模型设计 |
| 新增 API 端点 | 是 | 需要审查接口设计和兼容性 |
| 单模块内 bugfix | 否 | 影响范围小，无架构风险 |
| 文档修改 / 配置调整 | 否 | 无代码风险 |

### <span style="color:orange">4.3 阶段二：任务执行</span>

人选择一个待执行任务，说"执行 tasks/xxx.md"或使用 `/sdd-task-run`。主对话按任务类型自动编排。

#### <span style="color:#DA70D6">分级流水线配置</span>

任务文件的 `任务类型` 字段决定走哪条流水线：

```
doc-only:   编码
bugfix:     测试 → 编码
feature:    测试 → 编码 → 部署（任务文件中"需要部署: 是"时自动触发）
hotfix:     测试 → 编码 → 部署
```

> **TDD 顺序**：tester 先行（基于 spec 写测试），developer 后行（写代码使测试通过）。测试是需求的可执行表达，不是代码的镜像。

#### <span style="color:#DA70D6">执行编排流程</span>

```
人: "执行 tasks/feature-xxx.md" 或 /sdd-task-run
    │
    ▼
主对话（Orchestrator）
    │
    ├─ 读取任务文件 → 获取任务类型和流水线配置
    │
    ├─ Step 0: 准备
    │     git pull + 记录 HEAD hash + alembic version → 写入任务文件
    │     移动任务到 tasks/running/ → 更新状态: 进行中
    │
    ├─ Step 1: 编写测试（sdd-tester Agent, 后台）
    │     读取: 任务文件 + docs/ + schemas + router 签名 + models + conftest + 现有代码
    │     不读: 本次任务将新增/修改的实现代码
    │     基于 spec + 项目约定编写核心功能测试
    │     输出: 测试文件 + 追加测试报告到任务文件
    │     → 返回结果给主对话
    │
    ├─ Step 2: 编码实现（sdd-developer Agent × N, 按子任务循环调用）
    │     Orchestrator 解析子任务清单，逐个调用 developer:
    │     ┌─ 对每个未完成的子任务:
    │     │   启动 developer → prompt 指定只执行这一个子任务
    │     │   成功 → 确认 checkbox 更新 → 下一个
    │     │   失败 → 重试（最多 5 次），全部失败 → 回滚 + failed/
    │     └─ 全部子任务完成后:
    │         运行完整测试 pytest api/ -v
    │         通过 → git commit + push → 追加执行报告
    │         失败 → developer 自修复（最多 3 轮）→ 仍失败则回滚
    │     → 返回结果给主对话
    │
    ├─ Step 3: 部署（sdd-deployer Agent, 后台, 按任务文件"需要部署"字段自动触发）
    │     1. SSH 记录回滚点
    │     2. 执行 deploy.sh
    │     3. 健康检查（等待 15 秒 → 进程/API/日志/资源）
    │     4a. 通过: 追加部署报告 → tasks/success/
    │     4b. 失败: SSH 回滚 + 追加失败报告 → tasks/failed/
    │
    └─ 向人汇报最终结果
```

#### <span style="color:#DA70D6">测试策略</span>

前期聚焦核心功能测试（主流程 happy path），确保基本功能正确。后期根据实际经验逐步补充边界条件和异常场景测试。

tester 基于 spec 和文档编写测试，**非必要不读本次将新增/修改的实现代码**（重写型重构中可读旧代码理解被替换的接口），确保测试基于需求而非实现。

#### <span style="color:#DA70D6">3 轮自修复失败策略</span>

developer 运行 tester 写的测试，失败时只修改实现代码，不修改测试：
1. 第 1 轮失败 → 分析错误信息，修复实现代码
2. 第 2 轮失败 → 继续分析修复
3. 第 3 轮仍失败 → 回滚全部变更，任务移到 `tasks/failed/`，报告中记录失败详情和根因分析

### <span style="color:orange">4.4 快速通道</span>

小改动无需走完整流水线，直接在主对话中完成：

| 变更类型 | 判断标准 | 流程 |
|---------|---------|------|
| 单文件 bugfix | 改动 ≤1 个文件，不涉及 API/数据库 | 直接修改 → 运行相关测试 → commit |
| 配置修改 | settings.py / .env 等配置文件 | 直接修改 → 验证服务启动 → commit |
| 文档修正 | docs/ 或 CLAUDE.md 的文字修正 | 直接修改 → commit |
| 样式调整 | 不影响逻辑的代码格式化 | 直接修改 → 运行 pytest → commit |

快速通道**不生成** tasks/ 文件，不启动 Agent，在主对话中人机协作快速完成。

### <span style="color:orange">4.5 中断恢复机制</span>

任务执行可能因会话断开、网络中断等原因中断。恢复机制确保可以从断点继续：

#### <span style="color:#DA70D6">恢复点记录</span>

sdd-developer 在任务文件中记录恢复点信息：

```markdown
## 恢复点
- git HEAD: abc1234
- alembic version: 3f2a1b4c5d6e
- 已完成子任务: 1, 2, 3
- 当前子任务: 4（进行中）
- 时间戳: 2026-03-07 19:30:00
```

#### <span style="color:#DA70D6">恢复流程</span>

```
新会话启动:
  │
  ├─ SessionStart hook 检测 tasks/running/ 中的文件
  │   → 提醒: "发现未完成任务 <文件名>，是否继续？"
  │
  ├─ 人确认继续
  │
  └─ Orchestrator 读取恢复点:
      1. 检查当前 git HEAD 是否与恢复点一致
         ├─ 一致 → 从未完成的子任务继续
         └─ 不一致 → 展示 diff，让人确认是否安全继续
      2. 检查 alembic version 是否一致
         ├─ 一致 → 正常继续
         └─ 不一致 → 先对齐迁移状态再继续
      3. 启动 sdd-developer，传入任务文件（含恢复点）
```

### <span style="color:orange">4.6 人类介入点与协作节奏</span>

人只在三个点介入，其余全自动：

| 介入点 | 动作 | 说明 |
|--------|------|------|
| Intent 定义 | `/sdd-task-create` 多轮对话 | 描述需求，正例/反例确认边界 |
| Sign-off | 审核 docs/ 变更 + 任务文件 | 确认后任务存入 tasks/ |
| 触发执行 | "执行 tasks/xxx.md" 或 `/sdd-task-run` | 触发后全自动，人做其他事 |

> **节奏特点**：规划和执行完全解耦。人可以一口气规划多个任务积累在 tasks/，再根据时间安排逐个触发执行。任务完成后可选复盘，沉淀经验到 `docs/experience/`。

---

## <span style="color:red">§5 tasks/ 状态机</span>

### <span style="color:orange">5.1 目录结构</span>

```
tasks/
├── checking/       # 待审查: 规划阶段生成，待 reviewer 审查或人 Sign-off
├── (根目录)        # 待执行: 审查通过，人已 Sign-off
├── running/        # 进行中: developer 正在处理
├── success/        # 已完成: 全流程成功
└── failed/         # 失败: 测试/部署失败（已 git 回滚）
```

### <span style="color:orange">5.2 状态流转图</span>

```
任务规划（主对话，人参与）:

  /sdd-task-create 对话
        │
        ▼
  tasks/checking/<任务>.md（待审查）
        │
  按需审查（task-reviewer Agent）+ 人 Sign-off
        │
        ▼
  tasks/<任务>.md（待执行，从 checking/ 移到根目录）

─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─

任务执行（人触发，全自动）:

  tasks/<任务>.md（待执行）
        │
        ▼
  tasks/running/<任务>.md（移到 running/，状态: 进行中）
        │
  tester → developer 接手
        │
  测试 → 编码 → 运行测试
        │
  ┌─────┴─────┐
  │           │
测试通过    测试失败（3 轮修复后）
  │         git 回滚
  │         tasks/failed/
  │
需要部署?（读取任务文件配置）
┌────┴────┐
│        │
是       否
│        tasks/success/ → git commit + push
│
deployer（自动触发）
│
┌────┴────┐
│        │
成功     失败
│      SSH 回滚
│      tasks/failed/
tasks/success/ → git commit + push
```

### <span style="color:orange">5.3 任务文件状态值</span>

| 状态 | 说明 | 所在目录 | 任务文件已含内容 |
|------|------|---------|-----------------|
| 待审查 | 规划生成，待 reviewer 审查或人 Sign-off | tasks/checking/ | 需求 + 方案 |
| 待执行 | 审查通过，人已 Sign-off | tasks/ | 需求 + 方案 + 审查报告（如有） |
| 进行中 | developer 正在执行 | tasks/running/ | + 恢复点 + 执行进度 |
| 已完成 | 全流程成功 | tasks/success/ | + 执行报告 + 部署报告（完整记录） |
| 失败 | 测试/部署失败（已 git 回滚） | tasks/failed/ | + 失败报告（含根因分析） |

### <span style="color:orange">5.4 任务文件结构</span>

```markdown
# <任务标题>

- 任务类型: feature / bugfix / hotfix / doc-only
- 来源: /sdd-task-create
- 需要部署: 是 / 否
- 关联文档: docs/<模块>.md

## 状态变更记录

| 时间 | 状态变更 | 操作者 |
|------|---------|--------|
| YYYY-MM-DD HH:MM:SS | 创建 → 待审查 | sdd-task-create |
| YYYY-MM-DD HH:MM:SS | 待审查 → 待执行 | 人 Sign-off |
| YYYY-MM-DD HH:MM:SS | 待执行 → 进行中 | sdd-task-run |
| YYYY-MM-DD HH:MM:SS | 进行中 → 已完成/失败 | developer/deployer |

---

## 任务清单

- [ ] 1. 创建数据模型 (models.py)
- [ ] 2. 创建 Schema (schemas.py)
- [ ] 3. 实现 Service 层 (service.py)
- [ ] 4. 注册路由 (router.py)
- [ ] 5. 数据库迁移 (Alembic)
- [ ] 6. 更新 CLAUDE.md 索引

---

## 上下文

### 需求描述
（从正例/反例对话提炼的清晰需求）

### 技术方案摘要
（接口定义、数据模型、关键流程）

### 涉及文件
- 新增: api/<module>/models.py, schemas.py, service.py, router.py
- 修改: api/__init__.py, CLAUDE.md

### 约束
- 遵循 api/ 模块结构规范
- 只依赖 core/ 和 layers/

---

## 审查报告（如有，由 task-reviewer Agent 追加）

### 元数据
- 审查时间: YYYY-MM-DD HH:MM:SS
- 审查结论: 通过 / 通过(有建议) / 需修改

### 架构审查
- 模块边界是否合理: ...
- 依赖方向是否符合解耦规则: ...
- 数据流是否完整: ...
- 与现有 API 的兼容性: ...

### 代码审查
- 子任务拆分是否合理: ...
- 可复用的现有代码: ...
- 技术风险点: ...
- 修改建议: ...

---

## 测试报告（由 tester Agent 追加）

### 元数据
- 测试时间: YYYY-MM-DD HH:MM:SS
- 测试文件: api/<module>/tests/test_xxx.py
- 测试用例数: N
- 覆盖范围: （核心功能点列表）

### 内容
- 测试设计说明: 为什么选择这些测试用例，覆盖了哪些关键路径
- 关键测试用例: 列出核心测试点和预期行为

---

## 恢复点（由 developer 写入，用于中断恢复）

- git HEAD: <commit-hash>
- alembic version: <version>
- 已完成子任务: 1, 2, 3
- 当前子任务: 4
- 时间戳: YYYY-MM-DD HH:MM:SS

---

## 执行报告（由 developer 追加）

### 元数据
- 执行时间: YYYY-MM-DD HH:MM:SS
- 完成项: N/M
- 新增文件: ...
- 修改文件: ...
- 测试结果: N 通过, N 失败
- 自修复轮数: N
- 最终版本: git <commit-hash>, alembic <version>

### 内容
- 主要实现: 每个子任务做了什么，关键实现决策
- 自修复说明: 如有修复，说明失败原因和修复方式

---

## 部署报告（由 deployer 追加）

### 元数据
- 部署时间: YYYY-MM-DD HH:MM:SS
- 部署方式: deploy.sh
- 健康检查: PASS/FAIL
- 回滚点: <commit-hash>

### 内容
- 部署过程: 执行了哪些步骤，是否有异常
- 健康检查详情: 进程状态、API 响应、日志是否有错误
```

### <span style="color:orange">5.5 任务文件的逐步充实</span>

任务文件在生命周期中逐步积累内容 — 每个阶段在底部追加自己的产出，下游阶段读取前序内容即获得全部上下文。

| 规则 | 说明 |
|------|------|
| 只追加不覆盖 | 每个阶段只在任务文件底部追加自己的报告，绝不修改前序内容 |
| 每段自带元数据 | 每个报告包含执行时间、执行者标识，确保可追溯 |
| 下游只读不猜 | 下游 Agent 从任务文件读取前序报告，不需要猜测或重新推导上游的决策 |
| 完成即快照 | 归档到 `success/` 或 `failed/` 后，任务文件成为不可变的历史记录 |

### <span style="color:orange">5.6 并发写入保护</span>

多个 Agent 并行运行时（如巡检），必须避免对同一文件的并发写入：

| 场景 | 保护策略 |
|------|---------|
| 巡检 Agent 并行输出 | 报告和任务均用不同前缀：`reports/arch-review-*` / `reports/doc-align-*` 等 + `tasks/fix-arch-*` / `tasks/fix-doc-*` 等 |
| 并行 Agent 写经验 | 各 Agent 写独立经验文件到 `docs/experience/`，文件名含时间戳天然无冲突 |
| 执行链写任务文件 | 执行链串行（developer → deployer），天然无并发 |
| 多人同时触发 | 每个任务文件独立，不同任务不互相干扰 |

---

## <span style="color:red">§6 自进化机制</span>

### <span style="color:orange">6.1 核心理念</span>

> 持续积累经验，定期分析，将高价值经验提炼为规则、Agent 或 Skill。

采用 **append-only 经验积累 + 定期分析进化** 模式：经验先记录到 `docs/experience/`，积累到一定量后由专门的 Agent 分析，判断是否需要更新规则、生成新 Agent 或新 Skill。

<b style="color:#FFD700; font-size:1.1em">设计决策</b>：不允许 Agent 自动修改规则文件（SKILL.md / CLAUDE.md），防止错误规则被自动引入。经验先积累，由人触发分析和进化。

### <span style="color:orange">6.2 经验记录机制</span>

经验记录存放在独立目录 `docs/experience/`，与 project memory 分离，便于积累、检索和分析。

```
docs/experience/
├── pipeline/          # 开发流水线经验（成功和失败都记录）
├── inspection/        # 巡检经验（反复出现的问题模式）
└── *.md               # 不好分类的经验直接放根目录
```

**写入规则**：任何 Skill 和 Agent 发现值得沉淀的经验，都可以写入 `docs/experience/`，每次单独写一个文件。

**文件命名**：`<YYYYMMDD>-<HHMMSS>-<简述>.md`

**写入格式**：

```markdown
# <日期> pipeline: <任务名>

## 结果
成功 / 失败

## 发生了什么
- <简述事件>

## 根因（失败时必填）
- <根因分析>

## 教训
- <可复用的经验>

## 建议改进
- <对流程/Agent/规则的改进建议>
```

**经验利用**：当 `docs/experience/` 中同类问题累积 ≥ 3 条时，人触发复盘，将经验提炼为规则更新到 CLAUDE.md、Agent 定义或 Skill 定义中。

### <span style="color:orange">6.3 触发机制</span>

人主动说"复盘"或"分析经验"时，调用经验分析 Agent，回顾 `docs/experience/` 中积累的经验，输出进化建议。

**经验分析 Agent**：读取 `docs/experience/` 全部经验，识别重复模式，输出进化建议报告（建议更新哪些规则、是否需要新建 Agent/Skill），由人确认后执行。

---

*本文档是 SDD 全自动开发系统 v1.0 的设计蓝图。*
