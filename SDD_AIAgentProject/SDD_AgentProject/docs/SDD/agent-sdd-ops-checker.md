# <span style="color:red">sdd-ops-checker Agent 设计规格</span>

---

## <span style="color:red">概览</span>

| 属性 | 值 |
|------|-----|
| 组件名 | `sdd-ops-checker` |
| 类型 | Agent（独立上下文，可自治执行） |
| 文件位置 | `.claude/agents/sdd-ops-checker.md` |
| 模型 | opus |

- **输入**: CLAUDE.md（自动注入）— 动态读取线上环境信息（服务器地址、端口、SSH 密钥、项目目录）
- **输出**: 健康报告 `reports/ops-health-<时间戳>.md` + 有问题时生成 `tasks/fix-ops-<YYYYMMDD>-<HHMMSS>.md`

---

## <span style="color:red">职责</span>

### <span style="color:orange">做什么</span>

- SSH 连接线上服务器，执行只读健康检查
- 从 CLAUDE.md「线上环境」章节动态提取所有环境配置（**不硬编码任何服务器信息**）
- 生成标准化健康报告（PASS / WARN / FAIL）
- 有问题时生成 `tasks/fix-ops-*.md` 修复任务

### <span style="color:orange">不做什么</span>

- 不修改线上服务器配置（只读检查）
- 不重启服务、不部署代码（修复由人决定）

---

## <span style="color:red">核心检查项</span>

核心关注维度（Agent 根据项目实际情况自主决定具体检查项和判定标准）：

- **进程与端口** — 服务进程是否存活、端口是否监听
- **API 可用性** — 接口是否正常响应
- **代码版本** — 线上版本与本地是否一致
- **错误日志** — 近期日志中是否有异常
- **系统资源** — 磁盘、内存等是否在健康范围
- **部署状态** — 是否有进行中的部署

关键约束:
- CLAUDE.md 无「线上环境」章节时终止检查
- 若检测到部署中，其他检查结果应标注"可能受部署影响"

---

## <span style="color:red">输出格式</span>

### <span style="color:orange">健康报告</span>

```markdown
# 线上健康报告

## 总结
- 状态: PASS / WARN / FAIL
- 服务器: <host>
- 检查时间: YYYY-MM-DD HH:MM:SS

## 检查详情
| # | 检查项 | 状态 | 详情 |
|---|--------|------|------|
| 1 | 部署锁状态 | PASS | 无活跃部署 |
| ... | ... | ... | ... |

## 修复建议
1. [WARN/FAIL] 问题描述 — 建议措施
```

### <span style="color:orange">修复任务</span>

```markdown
# 线上服务问题修复

- 任务类型: fix
- 来源: sdd-ops-checker
- 关联文档: CLAUDE.md（线上环境章节）
- 创建时间: YYYY-MM-DD HH:MM:SS

## 子任务
- [ ] 修复项 1: 具体描述

## 上下文
服务器地址、问题现象、建议修复方式。
```

### <span style="color:orange">状态判定</span>

| 总状态 | 条件 |
|--------|------|
| PASS | 所有检查项 PASS |
| WARN | 有 WARN 无 FAIL |
| FAIL | 至少一项 FAIL |
