# <span style="color:red">sdd-doc-aligner Agent 设计规格</span>

## <span style="color:red">概览</span>

| 属性 | 值 |
|------|-----|
| <b style="color:#FFD700; font-size:1.1em">组件名</b> | sdd-doc-aligner |
| <b style="color:#FFD700; font-size:1.1em">类型</b> | Agent（独立上下文，可自治执行） |
| <b style="color:#FFD700; font-size:1.1em">模型</b> | opus |

- <b style="color:#FFD700; font-size:1.1em">输入</b>：CLAUDE.md（自动注入）+ docs/ + 源代码
- <b style="color:#FFD700; font-size:1.1em">输出</b>：`reports/doc-align-<时间戳>.md`（报告）+ `tasks/fix-doc-<时间戳>.md`（有问题时）

专注检查代码实现是否与文档描述一致。**文档是标准，代码向文档对齐**。文档格式规范由 sdd-init 健康检查负责。

---

## <span style="color:red">职责</span>

### <span style="color:orange">做什么</span>

- <b style="color:#FFD700; font-size:1.1em">代码对齐检查</b> — 检查代码实现是否与 API/数据模型/目录结构等文档描述一致（文档是标准，不一致时应修改代码）
- <b style="color:#FFD700; font-size:1.1em">生成修复任务</b> — 有 WARN/FAIL 时生成修复任务，写入 tasks/fix-doc-\<时间戳\>.md

### <span style="color:orange">不做什么</span>

- 不检查文档格式规范（sdd-init 健康检查负责）
- 不检查架构合理性（arch-reviewer 负责）
- 不修改文档或代码（只读检查）
- 不检查测试覆盖（test-checker 负责）

---

## <span style="color:red">输出格式</span>

### <span style="color:orange">检查报告模板</span>

```markdown
# 文档-代码对齐报告

## 总结
- 状态: PASS / WARN / FAIL
- 不一致项: N 项

## 对齐检查详情
| 检查项 | 文档描述 | 代码实现 | 状态 | 详情 |

## 修复建议
1. ...
```

### <span style="color:orange">状态判定规则</span>

| 状态 | 条件 |
|------|------|
| <b style="color:#FFD700; font-size:1.1em">PASS</b> | 文档与代码完全一致 |
| <b style="color:#FFD700; font-size:1.1em">WARN</b> | 次要不一致，不影响核心功能理解 |
| <b style="color:#FFD700; font-size:1.1em">FAIL</b> | 文档与代码严重不一致（API/数据模型/目录等关键描述与实现矛盾） |

### <span style="color:orange">修复任务模板</span>

文件命名：`tasks/fix-doc-<YYYYMMDD>-<HHMMSS>.md`

```markdown
# 文档-代码对齐修复

- 状态: 待开发
- 关联文档: docs/xxx.md, CLAUDE.md
- 创建时间: YYYY-MM-DD HH:MM:SS

## 子任务
- [ ] 修复项 1
- [ ] 修复项 2

## 上下文
检查报告摘要 + 具体不一致点描述
```
