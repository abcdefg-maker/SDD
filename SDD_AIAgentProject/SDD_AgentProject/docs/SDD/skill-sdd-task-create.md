# <span style="color:red">sdd-task-create Skill 设计规格</span>

> 统一的需求对话 → 任务生成 Skill，自适应深度：轻量/中等/重度。

---

## <span style="color:red">概览</span>

| 属性 | 值 |
|------|-----|
| 组件名 | `sdd-task-create` |
| 类型 | Skill（运行在主对话上下文） |
| 触发 | `/sdd-task-create` |
| 文件位置 | `.claude/skills/sdd-task-create/SKILL.md` |

- <b style="color:#FFD700; font-size:1.1em">输入</b>：用户需求描述（自然语言）
- <b style="color:#FFD700; font-size:1.1em">输出</b>：① `docs/` 中更新的设计文档 ② `tasks/<type>-<desc>-<YYYYMMDD>-<HHMMSS>.md` 任务文件

---

## <span style="color:red">核心流程</span>

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6
需求澄清    更新文档    人 Review    生成任务    按需审查    人 Sign-off
 ↺ 多轮                 ↺ 循环      (草案)     (复杂任务)   → tasks/
```

### <span style="color:orange">Phase 1: 需求澄清</span>

用 <b style="color:#FFD700; font-size:1.1em">正例</b>（✅ 要做的）和 <b style="color:#FFD700; font-size:1.1em">反例</b>（❌ 不做的）明确需求边界，多轮循环直到用户确认。

开始前先做快速通道检测：单文件修改 / 配置调整 / 文档修正等小改动建议跳过完整流程。

### <span style="color:orange">Phase 2: 更新设计文档</span>

<b style="color:#FFD700; font-size:1.1em">No Doc, No Code</b> — 在 `docs/<模块>.md` 中新增/修改设计内容（数据模型、接口定义、流程描述），确保 AI 能仅凭文档生成代码。

### <span style="color:orange">Phase 3: 人 Review 文档变更</span>

展示 `docs/` 的 diff，用户确认或修正，循环直到满意。方向否决或放弃时执行 `git checkout -- docs/<涉及文件>` 回滚。

### <span style="color:orange">Phase 4: 生成任务文件（草案）</span>

基于已确认的设计文档，生成结构化任务文件，存入 `tasks/checking/<任务>.md`（草案状态）。

### <span style="color:orange">Phase 5: 按需审查</span>

主对话自动判断复杂度，决定是否调用 <b style="color:#FFD700; font-size:1.1em">task-reviewer Agent</b>。

| 触发审查 | 跳过审查 |
|---------|---------|
| 涉及多个功能模块 | 单模块内 bugfix |
| 新增/修改数据库表 | 文档修改/配置调整 |
| 新增 API 端点 | |

| 审查结论 | 动作 |
|---------|------|
| 通过 | 直接进入 Phase 6 |
| 通过(有建议) | 展示建议给用户，用户决定后进入 Phase 6 |
| 需修改 | 回到 Phase 2，重新走 Phase 3-5 |

### <span style="color:orange">Phase 6: 人 Sign-off</span>

人最终确认后，任务文件从 `tasks/checking/` 移入 `tasks/` 根目录，状态变为"待执行"。

---

## <span style="color:red">输出格式</span>

### <span style="color:orange">任务文件模板</span>

```markdown
# 任务名称

## 元信息

| 属性 | 值 |
|------|-----|
| 任务类型 | feature / bugfix / hotfix / doc-only |
| 来源 | sdd-task-create |
| 需要部署 | 是 / 否 |
| 关联文档 | docs/xxx.md |
| 创建时间 | YYYY-MM-DD HH:MM:SS |

## 任务清单

- [ ] 子任务 1：描述
- [ ] 子任务 2：描述

## 上下文

### 需求描述
（Phase 1 确认的正例/反例边界）

### 技术方案摘要
（关键设计决策、数据模型、接口定义）

### 涉及文件
- `<模块>/models.py` — 新增/修改模型
- `<模块>/service.py` — 业务逻辑
- `<模块>/router.py` — 路由

### 约束
- 约束条件

## 审查报告
（由 task-reviewer Agent 自动追加，如无审查则标注"无需审查"）
```

<b style="color:#FFD700; font-size:1.1em">"需要部署"判断</b>：涉及 API 变更 / 数据库迁移 / 配置变更 / 依赖变更 → 是；纯重构 / 补测试 / 改文档 → 否。有任一"是"则整体为"是"。
