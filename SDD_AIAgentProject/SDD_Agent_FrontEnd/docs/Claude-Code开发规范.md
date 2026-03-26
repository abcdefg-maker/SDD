# Claude Code 开发技术规范

本文档定义 Claude Code 工具的使用最佳实践，帮助开发者高效地与 AI 协作。

> **相关文档**：
> - CLAUDE.md 编写规范见 `docs/文档维护规范.md`
> - 游戏开发规范见 `docs/GAME_DEV_GUIDE.md`

---

## 目录

1. [使用 Task Agent](#1-使用-task-agent)
2. [使用 Skills](#2-使用-skills)
3. [使用 MCP](#3-使用-mcp-model-context-protocol)
4. [高效协作技巧](#4-高效协作技巧)
5. [项目级配置](#5-项目级配置)
6. [工作流示例](#6-工作流示例)
7. [代码解耦规范](#7-代码解耦规范)
8. [常见问题](#8-常见问题)
9. [检查清单](#9-检查清单)

---

## 1. 使用 Task Agent

Task 工具可启动专门的子代理处理复杂任务，提高效率。

### Agent 类型

| Agent 类型 | 用途 | 适用场景 |
|-----------|------|---------|
| `Explore` | 快速探索代码库 | "这个功能在哪实现的？"、"代码结构是什么？" |
| `Plan` | 设计实现方案 | 复杂功能的架构规划、多文件修改 |
| `Bash` | 执行命令 | git 操作、构建任务、脚本执行 |
| `general-purpose` | 通用任务 | 多步骤复杂搜索、需要多轮迭代的任务 |

### 最佳实践

```
# 探索代码时优先用 Explore agent
用户: "错误处理逻辑在哪？"
Claude: [使用 Task tool, subagent_type=Explore]

# 复杂实现先用 Plan agent
用户: "添加用户认证功能"
Claude: [使用 Task tool, subagent_type=Plan 或 EnterPlanMode]
```

**要点**：
- 探索代码时优先用 `Explore` agent，而非直接 grep/glob
- 可并行启动多个 agent 提高效率
- 明确告诉 agent 是要研究还是要写代码

---

## 2. 使用 Skills

Skills 是预定义的工作流，通过 `/skill-name` 调用。

### 内置 Skills 示例

```bash
/commit              # 自动生成 commit message 并提交
/review-pr 123       # 审查指定 PR
```

### 自定义 Skill

在 `~/.claude/skills/` 或项目 `.claude/skills/` 创建 Markdown 文件：

```markdown
# .claude/skills/deploy.md
---
name: deploy
description: 部署应用到生产环境
---

执行以下步骤部署应用：
1. 运行测试确保通过
2. 构建生产版本
3. 推送到服务器
```

调用方式：`/deploy`

---

## 3. 使用 MCP (Model Context Protocol)

MCP 扩展 Claude Code 能力，连接外部工具和数据源。

### 配置位置

- 全局配置：`~/.claude/mcp.json`
- 项目配置：`.claude/mcp.json`

### 配置示例

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@anthropic/mcp-server-filesystem", "/path/to/allowed/dir"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@anthropic/mcp-server-github"],
      "env": {
        "GITHUB_TOKEN": "ghp_xxxxxxxxxxxx"
      }
    },
    "postgres": {
      "command": "npx",
      "args": ["-y", "@anthropic/mcp-server-postgres"],
      "env": {
        "DATABASE_URL": "postgresql://user:pass@localhost/db"
      }
    }
  }
}
```

### 常用 MCP 服务器

| 服务器 | 用途 |
|--------|------|
| `@anthropic/mcp-server-filesystem` | 文件系统访问 |
| `@anthropic/mcp-server-github` | GitHub 操作（PR、Issue、代码搜索） |
| `@anthropic/mcp-server-postgres` | PostgreSQL 数据库查询 |
| `@anthropic/mcp-server-sqlite` | SQLite 数据库查询 |
| `@anthropic/mcp-server-puppeteer` | 浏览器自动化 |

---

## 4. 高效协作技巧

### 任务管理

| 技巧 | 说明 |
|------|------|
| **Plan Mode** | 复杂任务先进入计划模式，确认方案再实现 |
| **Todo List** | 多步骤任务使用 TodoWrite 追踪进度 |
| **分批处理** | 大任务拆分，每次专注一个子任务 |

### 指令优化

| 技巧 | 说明 |
|------|------|
| **精确指令** | 明确指定文件路径和行号，如 `修改 src/api.py:42` |
| **提供上下文** | 说明修改原因和期望效果 |
| **并行操作** | 告诉 Claude "并行执行" 可同时处理多个独立任务 |

### 示例

```
# 差的指令
"修复登录 bug"

# 好的指令
"修复 src/auth/login.py:85 的登录 bug，当用户名包含特殊字符时会报 500 错误，
期望返回友好的错误提示"
```

---

## 5. 项目级配置

### 目录结构

```
.claude/
├── settings.json    # 项目级设置
├── commands/        # 自定义命令（/project:xxx 调用）
│   └── build.md
└── skills/          # 项目级 skills
    └── deploy.md
```

### settings.json 配置

```json
{
  "permissions": {
    "allow": [
      "Bash(npm run *)",
      "Bash(python manage.py *)",
      "Bash(pytest *)"
    ],
    "deny": [
      "Bash(rm -rf *)",
      "Bash(* --force)"
    ]
  }
}
```

### 自定义命令

创建 `.claude/commands/test.md`：

```markdown
运行项目测试并生成覆盖率报告：
1. 执行 pytest --cov
2. 如有失败，分析原因并修复
```

调用方式：`/project:test`

---

## 6. 工作流示例

### 新功能开发流程

```
1. 用户描述需求
2. Claude 进入 Plan Mode，设计方案
3. 用户确认方案
4. Claude 创建 Todo List，逐步实现
5. 实现完成后运行测试
6. 使用 /commit 提交代码
```

### 代码审查流程

```
1. /review-pr 123
2. Claude 分析 PR 变更
3. 提出改进建议
4. 用户确认后，Claude 修改代码
```

### 问题排查流程

```
1. 用户描述问题
2. Claude 使用 Explore agent 定位相关代码
3. 分析问题原因
4. 提出修复方案
5. 用户确认后实施修复
```

---

## 7. 代码解耦规范

> **核心原则：修改业务逻辑时，最好只需要改一个文件**

解耦的代码更容易维护、测试，也让 AI 更容易理解和修改。

### 7.1 文件职责分离

每个文件只做一件事，修改时只需关注一个地方：

```
需求变更                          只需修改的文件
───────────────────────────────────────────────────────────
调整配置参数（数值、开关）   →     config.py / config.js
修改业务逻辑               →     对应的业务模块
修改 UI 展示               →     对应的 UI 组件
修改数据库操作             →     对应的 repository / dao
修改 API 接口              →     对应的 router / controller
```

### 7.2 解耦关键技巧

#### 技巧 1：配置与逻辑分离

```python
# ❌ 错误：数值硬编码
class Player:
    def __init__(self):
        self.speed = 200  # 魔法数字
        self.hp = 100

# ✅ 正确：配置分离
# config.py
PLAYER_SPEED = 200
PLAYER_HP = 100

# player.py
from config import PLAYER_SPEED, PLAYER_HP
class Player:
    def __init__(self):
        self.speed = PLAYER_SPEED
        self.hp = PLAYER_HP
```

#### 技巧 2：通过接口/事件通信

```python
# ❌ 错误：直接依赖具体实现
class OrderService:
    def create_order(self):
        email_service = EmailService()  # 强耦合
        email_service.send("订单创建成功")

# ✅ 正确：依赖抽象/事件
class OrderService:
    def __init__(self, notifier):  # 依赖注入
        self.notifier = notifier

    def create_order(self):
        self.notifier.notify("订单创建成功")
```

#### 技巧 3：抽取可复用函数

```python
# ❌ 错误：重复代码
user1 = {"name": name1, "email": email1, "created_at": now()}
validate_email(email1)
db.insert(user1)

user2 = {"name": name2, "email": email2, "created_at": now()}
validate_email(email2)
db.insert(user2)

# ✅ 正确：抽取函数
def create_user(name, email):
    validate_email(email)
    user = {"name": name, "email": email, "created_at": now()}
    db.insert(user)
    return user
```

### 7.3 Airvana 项目示例

```
Airvana/
├── config/
│   └── system_prompt.txt    # 配置：系统提示词
├── app/
│   ├── chat.py              # 业务：聊天模块
│   ├── aiad.py              # 业务：广告模块
│   └── core/
│       └── auth.py          # 业务：认证模块
├── layers/
│   ├── claude_service.py    # 服务：Claude API
│   ├── mysql_manage.py      # 服务：数据库操作
│   └── gemini_manage.py     # 服务：Gemini API
└── web/
    └── src/games/survivor/
        ├── config/
        │   └── gameConfig.js    # 配置：游戏数值
        └── scenes/
            ├── MainScene.js     # 业务：游戏逻辑
            └── UIScene.js       # UI：界面显示
```

**修改对应关系**：
- 改聊天系统提示词 → `config/system_prompt.txt`
- 改聊天业务逻辑 → `app/chat.py`
- 改数据库操作 → `layers/mysql_manage.py`
- 改游戏数值 → `web/src/games/survivor/config/gameConfig.js`

### 7.4 解耦检查清单

| 检查项 | 不满足时的处理 |
|--------|---------------|
| 修改配置是否只改配置文件？ | 把硬编码的值移到配置 |
| 修改 UI 是否不用改业务逻辑？ | 用接口/事件解耦 |
| 每个函数是否只做一件事？ | 拆分成多个小函数 |
| 模块间是否通过接口通信？ | 抽象依赖，依赖注入 |

### 7.5 AI 协作优势

解耦的代码对 AI 更友好：

```
用户: "把玩家速度改成 300"
AI: 只需要改 config/gameConfig.js，一处修改

用户: "添加新的 API 接口"
AI: 只需要在对应的 router 文件添加，不影响其他模块

用户: "修改邮件发送逻辑"
AI: 只需要改 email_service.py，业务层代码不用动
```

---

## 8. 常见问题

### Q: 大型项目如何高效导航？

1. 使用 Explore agent 而非手动搜索
2. 在 CLAUDE.md 中维护模块索引
3. 为核心模块编写独立文档

### Q: 如何让 Claude 执行特定工作流？

创建自定义 Skill 或 Command，定义步骤后通过 `/skill-name` 调用。

### Q: 如何限制 Claude 的命令执行权限？

在 `.claude/settings.json` 中配置 `permissions.allow` 和 `permissions.deny`。

---

## 9. 检查清单

项目接入 Claude Code 时，确保：

- [ ] 创建 `CLAUDE.md` 项目说明文件（参考 `docs/文档维护规范.md`）
- [ ] 配置 `.claude/settings.json` 权限
- [ ] 添加常用 MCP 服务器（如需要）
- [ ] 创建项目级 skills（如需要）
- [ ] 创建自定义命令（如需要）

代码提交前，检查解耦规范：

- [ ] 配置参数是否集中在配置文件？
- [ ] 业务逻辑修改是否只涉及一个模块？
- [ ] 模块间是否通过接口/事件通信？
- [ ] 是否有重复代码需要抽取？