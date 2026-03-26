# <span style="color:red">sdd-arch-reviewer Agent 设计规格</span>

---

## <span style="color:red">概览</span>

| 属性 | 值 |
|------|-----|
| 组件名 | `sdd-arch-reviewer` |
| 类型 | Agent（独立上下文，可自治执行） |
| 文件位置 | `.claude/agents/sdd-arch-reviewer.md` |
| 模型 | opus |

<b style="color:#FFD700; font-size:1.1em">输入</b>：CLAUDE.md（自动注入）、docs/ 设计文档、项目源代码

<b style="color:#FFD700; font-size:1.1em">输出</b>：
- 审查报告 → `reports/arch-review-<时间戳>.md`
- 修复任务 → `tasks/fix-arch-<YYYYMMDD>-<HHMMSS>.md`（有问题时生成）

---

## <span style="color:red">职责</span>

### <span style="color:orange">做什么</span>

- <b style="color:#FFD700; font-size:1.1em">Phase 1: 设计架构审查</b> — 读取 CLAUDE.md + docs/，审查架构设计本身是否合理
- <b style="color:#FFD700; font-size:1.1em">Phase 2: 代码架构审查</b> — 读取源代码，审查代码层面的架构质量
- <b style="color:#FFD700; font-size:1.1em">生成修复任务</b> — 问题输出到 tasks/，供人决策后执行

### <span style="color:orange">不做什么</span>

- 不修改代码或文档（只读审查，架构问题需要人决策）
- 不做代码风格 / 测试覆盖 / 文档格式 / 代码文档一致性检查（各有专属 Agent）

---

## <span style="color:red">核心要求</span>

### <span style="color:orange">架构审查原则</span>

| 原则 | 关注点 |
|------|--------|
| 高内聚 | 模块内部职责是否聚焦，不掺杂无关逻辑 |
| 低耦合 | 模块间依赖是否最小化，变更不扩散 |
| 单一职责 | 每个模块/类/service 是否只做一件事 |
| 依赖方向 | 依赖是否单向（路由 → 业务 → 基础设施），无反向或循环依赖 |
| 关注点分离 | 路由/业务/数据访问/外部调用是否分层清晰 |
| 目录规范 | 目录组织是否按功能模块划分，业务间物理隔离 |

Agent 应基于以上原则 + CLAUDE.md 中的项目规则，自主判断具体检查项和审查深度。

---

## <span style="color:red">输出格式</span>

### <span style="color:orange">审查报告</span>

```markdown
# 架构审查报告

## 总结
- 状态: PASS / WARN / FAIL
- 检查模块数: N
- 问题数: N (FAIL: X, WARN: Y)

## Phase 1: 设计架构审查
| 检查项 | 状态 | 详情 | 修改建议 |
|--------|------|------|----------|

## Phase 2: 代码架构审查
| 检查项 | 状态 | 详情 | 修改建议 |
|--------|------|------|----------|

## 修复建议汇总
1. [FAIL] ...
2. [WARN] ...
```

### <span style="color:orange">修复任务</span>

```markdown
# 架构问题修复

- 任务类型: fix
- 来源: sdd-arch-reviewer
- 关联文档: docs/xxx.md
- 创建时间: YYYY-MM-DD HH:MM:SS

## 子任务
- [ ] 修复项 1: 描述 + 建议
- [ ] 修复项 2: 描述 + 建议

## 上下文
审查报告中发现的问题摘要。
```

### <span style="color:orange">状态判定规则</span>

| 总状态 | 条件 |
|--------|------|
| PASS | 所有检查项均为 PASS |
| WARN | 无 FAIL，但存在 WARN（有改进空间但不影响功能） |
| FAIL | 至少一项为 FAIL（存在架构违规或严重不合理） |
