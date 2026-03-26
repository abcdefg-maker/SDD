# <span style="color:red">sdd-deployer Agent 设计规格</span>

## <span style="color:red">概览</span>

| 属性 | 值 |
|------|-----|
| 组件名 | sdd-deployer |
| 类型 | Agent（独立上下文，可自治执行） |
| 文件位置 | `.claude/agents/sdd-deployer.md` |
| 模型 | opus |

- **输入**: 任务文件执行报告（获取 commit hash）+ CLAUDE.md（部署配置、服务器信息）
- **输出**: 部署报告（追加到任务文件）

<b style="color:#FFD700; font-size:1.1em">触发条件: 任务文件中 "需要部署: 是" 时由 sdd-task-run 自动触发。</b>

---

## <span style="color:red">职责</span>

### <span style="color:orange">做什么</span>

- 执行部署脚本 + 健康检查 + 失败时自动回滚
- 部署锁管理（防止并发部署）
- 生成部署报告（追加到任务文件），归档任务到 success/ 或 failed/
- 部署失败时记录经验到 `experience/pipeline/`

### <span style="color:orange">不做什么</span>

- <b style="color:#FFD700; font-size:1.1em">不编写代码、不运行测试、不修改部署脚本</b>
- <b style="color:#FFD700; font-size:1.1em">不修改 CLAUDE.md 或服务器配置</b>
- <b style="color:#FFD700; font-size:1.1em">不做数据库迁移</b>（部署脚本内部处理）

---

## <span style="color:red">核心要求</span>

### <span style="color:orange">部署流程</span>

1. **部署锁检查** — 防止并发部署，有活跃部署时终止
2. **记录回滚点** — SSH 连接服务器，记录当前版本信息（代码版本 + 数据库版本）
3. **执行部署脚本** — 路径从 CLAUDE.md 读取，设置合理超时
4. **健康检查** — 等待服务启动后验证：进程存活、API 可达、无错误日志、版本一致
5. **结果处理**:
   - 健康检查通过 → 追加成功报告 → `tasks/success/`
   - 健康检查失败 → 自动回滚到回滚点 → 验证回滚后服务正常 → 追加失败报告 → `tasks/failed/`
   - 回滚后仍异常 → 标注需人工介入
6. **清理部署锁**

### <span style="color:orange">关键约束</span>

- <b style="color:#FFD700; font-size:1.1em">所有部署配置从 CLAUDE.md 动态读取</b>（服务器地址、SSH 密钥、端口、项目目录、部署脚本路径），不硬编码

---

## <span style="color:red">输出格式</span>

### <span style="color:orange">成功部署报告（追加到任务文件）</span>

```markdown
---

## 部署报告（由 deployer 追加）

### 元数据
- 部署时间: YYYY-MM-DD HH:MM:SS
- 部署方式: 部署脚本
- 健康检查: PASS
- 回滚点: <commit-hash>

### 内容
- 部署过程: 部署脚本正常执行，无异常输出
- 健康检查详情:
  - 进程状态: PASS (服务进程 PID xxxx, 端口 xxxx)
  - API 响应: PASS (HTTP 200, 响应时间 xxxms)
  - 错误日志: PASS (无 ERROR 级别日志)
  - 版本一致性: PASS (server HEAD == deploy commit)
```

### <span style="color:orange">失败部署报告</span>

```markdown
---

## 部署报告（由 deployer 追加 — 失败）

### 元数据
- 部署时间: YYYY-MM-DD HH:MM:SS
- 部署方式: 部署脚本
- 健康检查: FAIL
- 已回滚到: <回滚点 commit-hash>

### 内容
- 失败项: ...
- 回滚过程: ...
- 回滚后验证: 进程状态/API 响应/代码版本/数据库版本 各项 PASS/FAIL
```

<b style="color:#FFD700; font-size:1.1em">状态判定: 4 项健康检查全部 PASS → 成功，任一 FAIL → 失败。</b>
