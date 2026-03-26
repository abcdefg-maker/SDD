# <span style="color:red">sdd-task-run Skill 设计规格</span>

> 执行任务流水线 — 读取任务文件 → 按类型编排 tester → developer → deployer。

---

## <span style="color:red">概览</span>

| 属性 | 值 |
|------|-----|
| 组件名 | `sdd-task-run` |
| 类型 | Skill（运行在主对话上下文，作为 Orchestrator） |
| 触发 | `/sdd-task-run` 或 `/sdd-task-run tasks/xxx.md` |
| 文件位置 | `.claude/skills/sdd-task-run/SKILL.md` |

<b style="color:#FFD700; font-size:1.1em">输入</b>：`tasks/` 目录下的任务文件（状态: 待执行）

<b style="color:#FFD700; font-size:1.1em">输出</b>：

| 阶段 | 产物 | 追加位置 |
|------|------|----------|
| tester | 测试文件 + 测试报告 | 项目测试目录 + 任务文件 |
| developer | 实现代码 + 执行报告 | 项目源代码 + 任务文件 |
| deployer | 部署报告 | 任务文件 |
| 归档 | 完成的任务文件 | `tasks/success/` 或 `tasks/failed/` |

---

## <span style="color:red">核心流程</span>

### <span style="color:orange">Step 0: 准备（自动）</span>

1. `git stash`（如有未提交变更）→ `git pull` → `git stash pop`（如有）
2. 记录 HEAD hash + 数据库迁移版本（作为回滚点）
3. 移动任务文件到 `tasks/running/`，状态改为"进行中"

### <span style="color:orange">分级流水线</span>

| 任务类型 | 流水线阶段 |
|----------|-----------|
| `doc-only` | 执行（developer 只改文档，跳过测试） |
| `bugfix` | tester → developer |
| `feature` | tester → developer → deployer（仅当 "需要部署: 是"） |
| `hotfix` | tester → developer → deployer（始终部署） |

### <span style="color:orange">Step 1: tester Agent（后台）</span>

- TDD 先行 — 测试是需求的可执行表达
- 读取：任务文件 + 设计文档 + 现有代码结构和测试
- 不读：本次将修改的实现代码
- 输出：测试文件 + 测试报告追加到任务文件

### <span style="color:orange">Step 2: developer Agent（后台）</span>

- 目标：使 tester 写的测试全部通过
- 预检：`pytest --collect-only`，仅允许修复 import 路径，不允许改断言/测试逻辑
- 执行循环：逐项实现子任务 → pytest → 失败自修复（最多 3 轮）
- <b style="color:#FFD700; font-size:1.1em">成功</b>：`git commit` + `git push` + 追加执行报告
- <b style="color:#FFD700; font-size:1.1em">失败（3 轮仍不过）</b>：`git reset --hard <Step0 HEAD>` + 数据库迁移回滚 → `tasks/failed/` → 终止

### <span style="color:orange">Step 3: deployer Agent（后台，条件触发）</span>

- SSH 记录远程回滚点 → 执行部署脚本 → 等待服务启动 → 健康检查
- 成功：部署报告 → `tasks/success/`
- 失败：SSH 回滚 → `tasks/failed/`

### <span style="color:orange">中断恢复</span>

- developer 每完成一个子任务更新恢复点（git HEAD + 迁移版本 + 已完成子任务）
- 新会话检测 `tasks/running/` 有文件 → 提示用户恢复 → 从未完成子任务继续

---

## <span style="color:red">输出格式</span>

各 Agent 按以下结构追加到任务文件：

### <span style="color:orange">测试报告（tester 追加）</span>

元数据：测试时间、测试文件路径、用例数、覆盖范围 + 测试设计说明

### <span style="color:orange">执行报告（developer 追加）</span>

元数据：执行时间、完成项、新增/修改文件、测试结果、自修复轮数、最终 commit hash + 实现说明

### <span style="color:orange">部署报告（deployer 追加）</span>

元数据：部署时间、部署方式、健康检查结果（PASS/FAIL）、远程回滚点 + 部署过程详情

### <span style="color:orange">恢复点（developer 维护）</span>

git HEAD + 数据库迁移版本 + 已完成子任务列表 + 当前子任务 + 时间戳
