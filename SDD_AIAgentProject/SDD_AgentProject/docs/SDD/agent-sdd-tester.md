# <span style="color:red">sdd-tester Agent 设计规格</span>

## <span style="color:red">概览</span>

| 属性 | 值 |
|------|-----|
| <b style="color:#FFD700; font-size:1.1em">组件名</b> | sdd-tester |
| <b style="color:#FFD700; font-size:1.1em">类型</b> | Agent（独立上下文，可自治执行） |
| <b style="color:#FFD700; font-size:1.1em">模型</b> | opus |

- <b style="color:#FFD700; font-size:1.1em">输入</b>：任务文件路径（由 Orchestrator 传入）+ CLAUDE.md（自动注入）
- <b style="color:#FFD700; font-size:1.1em">输出</b>：测试文件 + 测试报告（追加到任务文件末尾）

---

## <span style="color:red">职责</span>

### <span style="color:orange">做什么</span>

- <b style="color:#FFD700; font-size:1.1em">TDD 先行</b> — 基于 spec 和文档编写测试，在实现代码之前完成
- <b style="color:#FFD700; font-size:1.1em">覆盖核心 happy path</b> — 聚焦主流程正常路径验证
- <b style="color:#FFD700; font-size:1.1em">遵循项目测试约定</b> — 使用已有 fixtures、mock 策略、测试风格
- <b style="color:#FFD700; font-size:1.1em">生成测试报告</b> — 追加到任务文件末尾，供 developer 参考

### <span style="color:orange">不做什么</span>

- 不读本次将新增/修改的实现代码（TDD 原则 — 测试基于需求而非实现）
- 不写实现代码（由 sdd-developer 负责）
- 不做边界条件全覆盖（后期由 test-checker 分析缺失再补充）
- 不运行测试（实现不存在，只用 `pytest --collect-only` 验证结构）

---

## <span style="color:red">核心要求</span>

- **必读**：任务文件、docs/ 设计文档、现有测试文件和测试配置、数据模型和接口定义
- **不读**：本次任务将新增/修改的实现代码（TDD 原则 — 测试基于需求而非实现）
- 遵循项目现有的测试目录结构、命名风格、fixtures 和 mock 策略
- 用 collect-only 验证测试文件结构（不运行测试，实现代码尚不存在）

---

## <span style="color:red">输出格式</span>

### <span style="color:orange">测试报告（追加到任务文件末尾）</span>

```markdown
---

## 测试报告（由 tester Agent 追加）

### 元数据
- 测试时间: YYYY-MM-DD HH:MM:SS
- 测试文件: <模块测试目录>/test_xxx.py
- 测试用例数: N
- 覆盖范围: （核心功能点列表）

### 内容
- 测试设计说明: 为什么选择这些测试用例，覆盖了哪些关键路径
- 关键测试用例: 列出核心测试点和预期行为
```
