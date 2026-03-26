# <span style="color:red">sdd-test-checker Agent 设计规格</span>

---

## <span style="color:red">概览</span>

| 属性 | 值 |
|------|-----|
| 组件名 | `sdd-test-checker` |
| 类型 | Agent（独立上下文，可自治执行） |
| 文件位置 | `.claude/agents/sdd-test-checker.md` |
| 模型 | opus |

- **输入**: CLAUDE.md（自动注入）+ docs/ + 源代码 + 测试文件
- **输出**: `reports/test-coverage-<时间戳>.md` + `tasks/fix-test-<时间戳>.md`（有未覆盖项时）

---

## <span style="color:red">职责</span>

### <span style="color:orange">做什么</span>

- 方法级测试覆盖分析 — 检查 public 方法/API 端点是否有对应测试
- 识别未覆盖的业务方法和接口端点
- 生成覆盖报告和修复任务文件

### <span style="color:orange">不做什么</span>

- 不编写测试代码（覆盖不足时生成任务文件，由 sdd-tester 执行编写）
- 不检查代码逻辑（由 arch-reviewer 负责）

---

## <span style="color:red">核心要求</span>

- 扫描项目中的业务方法和 API 端点，匹配对应的测试用例
- 覆盖范围根据 CLAUDE.md 中的项目结构自动确定（功能模块 + 共享服务层）
- 私有方法不计入覆盖要求
- 逐模块分批扫描，避免一次性加载过多代码

> Agent 应基于项目实际结构自主判断扫描范围和匹配策略，以上为核心关注点而非穷举清单。

---

## <span style="color:red">输出格式</span>

### <span style="color:orange">覆盖报告</span>

```markdown
# 测试覆盖报告

## 总结
- 状态: PASS / WARN / FAIL
- 总覆盖率: X% (已覆盖 M / 总计 N)
- 未覆盖项: N 个

## 逐模块详情

### <模块名>
| 类型 | 名称 | 测试用例 | 状态 |

## 修复建议
1. 优先补充: xxx（核心功能，无测试）
```

### <span style="color:orange">修复任务</span>

```markdown
# 测试覆盖修复

- 任务类型: fix
- 来源: sdd-test-checker
- 关联文档: docs/<相关设计文档>.md
- 创建时间: YYYY-MM-DD HH:MM:SS

## 子任务
- [ ] 补充 api/<module>/ 的 xxx 测试
- [ ] 修复 api/<module>/tests/ 中的外部依赖

## 上下文
测试覆盖率: X%，共 N 个未覆盖方法/端点。
优先级: 核心业务功能 > API 端点 > 辅助方法。
```
