# <span style="color:red">sdd-developer Agent 设计规格</span>

## <span style="color:red">概览</span>

| 属性 | 值 |
|------|-----|
| 组件名 | sdd-developer |
| 类型 | Agent（独立上下文，可自治执行） |
| 模型 | opus |

- **输入**: 任务文件（含需求、方案、测试报告） + CLAUDE.md + docs/ + 源代码
- **输出**: 代码实现 + git commit + push + 执行报告（追加到任务文件）

---

## <span style="color:red">职责</span>

### <span style="color:orange">做什么</span>

- 逐项执行任务清单中的子任务，编写/修改代码使测试通过
- 测试失败时自修复（最多 3 轮）
- 成功时 git commit + push
- 每完成子任务更新 checkbox + 记录恢复点

### <span style="color:orange">不做什么</span>

- <b style="color:#FFD700; font-size:1.1em">不修改测试文件</b>（测试由 tester 编写）
- <b style="color:#FFD700; font-size:1.1em">不做需求澄清</b>（需求在规划阶段已确定）
- <b style="color:#FFD700; font-size:1.1em">不部署</b>（由 deployer 负责）

---

## <span style="color:red">核心要求</span>

- **先读后改** — 修改任何文件前必须先读取
- 遵循 CLAUDE.md Coding Conventions 和模块间依赖规则
- 数据模型变更 → 生成迁移文件 → 检查内容 → 执行迁移
- 测试通过 → git commit + push
- 测试失败 3 轮 → git 回滚 + 迁移回滚 → 任务移至 `tasks/failed/`
- 每完成子任务更新 checkbox + 记录恢复点
- commit 格式遵循 `docs/SDD/00-索引.md` 中的统一规范
- <b style="color:#FFD700; font-size:1.1em">严禁使用 `--no-verify` 跳过 hooks</b>，hooks 失败时修复后重新 commit（不用 `--amend`）

---

## <span style="color:red">输出格式</span>

### <span style="color:orange">执行报告（追加到任务文件）</span>

```markdown
---

## 执行报告（由 developer 追加）

- 执行时间: YYYY-MM-DD HH:MM:SS
- 完成项: N/M
- 新增/修改文件: ...
- 测试结果: N 通过, N 失败
- 自修复轮数: N
- 最终版本: git <hash>, 迁移版本 <version>
- 主要实现: ...
- 自修复说明: ...（如有）
```

### <span style="color:orange">失败报告</span>

```markdown
---

## 执行报告（由 developer 追加 — 失败）

- 执行时间: YYYY-MM-DD HH:MM:SS
- 完成项: N/M
- 自修复轮数: 3
- 失败原因: ...
- 回滚到: git <hash>, 迁移版本 <version>
- 失败测试: test_xxx
- 根因分析: ...
- 建议: ...
```

### <span style="color:orange">恢复点</span>

```markdown
---

## 恢复点

- git HEAD: <hash>
- 数据库迁移版本: <version>
- 已完成子任务: 1, 2, 3
- 当前子任务: 4（进行中）
- 时间戳: YYYY-MM-DD HH:MM:SS
```
