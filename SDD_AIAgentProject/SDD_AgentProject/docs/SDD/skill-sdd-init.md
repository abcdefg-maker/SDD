# <span style="color:red">sdd-init Skill 设计规格</span>

> 项目 SDD 初始化 / 健康检查 — 所有 SDD 工作流的入口。

---

## <span style="color:red">概览</span>

| 属性 | 值 |
|------|-----|
| 组件名 | `sdd-init` |
| 类型 | Skill（主对话上下文） |
| 触发 | `/sdd-init` |
| 文件位置 | `.claude/skills/sdd-init/SKILL.md` |

<b style="color:#FFD700; font-size:1.1em">输入</b>：项目代码仓库（自动扫描）

<b style="color:#FFD700; font-size:1.1em">输出</b>：

| 模式 | 输出产物                                                              |
|------|-------------------------------------------------------------------|
| 初始化模式 | CLAUDE.md + docs/ 骨架 + tasks/ 目录 + reports/ 目录 + experience/ 目录 等 |
| 健康检查模式 | 检查报告（`reports/sdd-health-*.md`）+ 待修复任务（`tasks/fix-*.md`，有问题时生成） |

Skill 内置参考资料（`.claude/skills/sdd-init/references/`，执行时按需读取）：

| 文件 | 用途 |
|------|------|
| `sdd-principles.md` | SDD 核心原则，生成 CLAUDE.md 时参照的规范标准 |
| `claudemd-template.md` | CLAUDE.md 结构模板，确保输出格式合规 |
| `init-questions.md` | 初始化多轮对话的问题清单（项目定位、技术栈、架构等） |

---

## <span style="color:red">触发与模式</span>

<b style="color:#FFD700; font-size:1.1em">模式判断</b>：检查项目根目录是否有 `CLAUDE.md`

| 条件 | 模式 |
|------|------|
| 无 CLAUDE.md | 初始化模式 |
| 有 CLAUDE.md | 健康检查模式 |

---

## <span style="color:red">核心流程</span>

### <span style="color:orange">初始化模式</span>

1. **探测项目现状**（自动）— 扫描文件结构、技术栈、API 端点、数据库模型、Git 信息；判断新项目/老项目
2. **多轮对话确认** — 每轮 3-5 问题，逐步确认：项目定位、技术栈、系统架构、目录结构、API、数据模型、线上环境、编码规范
3. **生成输出** — 用户确认后写入：
   - `CLAUDE.md`（读取 references/ 确保符合 SDD 规范）
   - `docs/` 骨架文档
   - `tasks/` 目录（running/ success/ failed/）
   - `reports/` 目录 — 巡检 Agent 报告输出目录（arch-review / doc-align / test-coverage / ops-health）
   - `experience/` 目录（pipeline/ + inspection/）— 失败经验和巡检洞察的长期积累
   - `.run/` 目录 — 运行时环境（PID 文件 + 日志文件）
   - `service_api.sh` — 后端服务管理脚本（仅当项目含后端服务时）
   - `service_web.sh` — 前端服务管理脚本（仅当项目含前端服务时）
   - `deploy.sh`（仅当用户提供部署信息时）
   - **不生成业务代码**

<b style="color:#FFD700; font-size:1.1em">服务脚本规范</b>：

| 项目 | 说明 |
|------|------|
| 统一命令 | `./service_*.sh start\|stop\|restart\|status` |
| PID 文件 | `.run/<服务名>.pid` |
| 日志文件 | `.run/<服务名>-<YYYYMMDD>-<HHMMSS>.log` |
| 日志写入 | 服务启动后 stdout + stderr 重定向到日志文件 |

<b style="color:#FFD700; font-size:1.1em">文件冲突处理</b>：CLAUDE.md 提示覆盖或合并；docs/ 提示覆盖或跳过；tasks/ 仅创建缺失子目录不清空。

### <span style="color:orange">健康检查模式</span>

**Step 1 — 自检：文档规范检查**（每项标记 PASS / WARN / FAIL）：
- CLAUDE.md 结构完整性（必要章节：项目概述/技术栈/架构/目录/API/开发规范/Commands）
- SDD 核心原则、SDD 五步流程、Skill 调用表
- docs/ 目录存在性、文档结构规范（概览 + 数据模型 + 功能章节）
- tasks/ 目录存在性（含 running/ success/ failed/ 子目录）
- reports/ 目录存在性（巡检报告输出目录）
- experience/ 目录存在性（含 pipeline/ inspection/ 子目录）
- .run/ 目录存在性（运行时 PID + 日志）
- 服务脚本存在性（service_api.sh / service_web.sh，根据项目性质判断应有哪些）
- 设计文档索引与实际文件匹配
- 代码块标注语言、标题样式正确

**Step 2 — 调用巡检 Agent**（并行执行）：
- `sdd-arch-reviewer`（必选）— 架构健康度
- `sdd-doc-aligner`（必选）— 文档与代码对齐
- `sdd-test-checker`（可选）— 仅当项目存在 tests/ 目录或测试框架配置时调用

**Step 3** — 汇总检查报告 → `reports/`，有待修复项时生成任务 → `tasks/`

---

## <span style="color:red">输出格式</span>

### <span style="color:orange">检查报告（reports/）</span>

文件：`reports/sdd-health-<YYYYMMDD>-<HHMMSS>.md`

```markdown
# SDD 健康检查报告

- 创建时间: YYYY-MM-DD HH:MM:SS
- 来源: /sdd-init 健康检查

## 自检结果

- PASS: CLAUDE.md 结构完整性
- WARN: SDD 核心原则 — 缺少 xxx
- PASS: docs/ 目录

## sdd-arch-reviewer 检查结果

（Agent 输出内容）

## sdd-doc-aligner 检查结果

（Agent 输出内容）

## sdd-test-checker 检查结果（可选）

（Agent 输出内容）

## 总结

PASS: X 项 | WARN: X 项 | FAIL: X 项
```

### <span style="color:orange">修复任务（tasks/，仅有 WARN/FAIL 时生成）</span>

文件：`fix-sdd-health-<YYYYMMDD>-<HHMMSS>.md`

```markdown
# SDD 健康检查修复

- 状态: 待开发
- 关联报告: reports/sdd-health-<时间戳>.md
- 创建时间: YYYY-MM-DD HH:MM:SS

## 子任务

- [ ] 修复项 1（来源: 自检 WARN）
- [ ] 修复项 2（来源: sdd-arch-reviewer FAIL）
```
