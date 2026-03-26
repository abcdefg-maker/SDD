# CLAUDE.md

本文件为 Claude Code 提供项目导航和开发指引。

---

## 项目概述

Airvana 是一个 AI 驱动的游戏创作平台，包含：

- **后端服务**：FastAPI + Claude/GPT API，提供 AI 聊天和配置管理
- **前端应用**：React + TypeScript + Ant Design，包含 AI 对话和小游戏模块
- **游戏引擎**：Phaser 3 + Three.js，支持多类型休闲游戏开发

## 文档索引

| 文档 | 说明 |
|------|------|
| `CLAUDE.md` | 项目入口（本文件） |
| `docs/文档维护规范.md` | 文档编写规范 |
| `docs/Claude-Code开发规范.md` | Claude Code 使用技巧 |
| `docs/AI_DEV_GUIDE.md` | AI 开发范式指南（规格驱动、渐进测试） |
| `docs/GAME_DEV_GUIDE.md` | 游戏开发技术方案 |
| `docs/chat_history.md` | 聊天历史存储方案 |

---

## Repository

- Remote: https://codeup.aliyun.com/64db4609ba97c6b2e76c0a2d/Airvana/Airvana.git

## 线上环境

- 服务器: `ubuntu@34.220.119.9`
- 前端页面: http://34.220.119.9:4173
- 后端 API 文档: http://34.220.119.9:8484/docs
## 用户验证

项目存在两套鉴权机制，各司其职：

### 1. `get_current_user`（`app/auth/deps.py`）— 本项目用户鉴权

用于 `/auth/*` 端点（me / 上传头像 / 修改资料 / 修改密码）。

```
请求 → HTTPBearer 提取 token → JWT 本地解码 → 查库验证（用户存在 + token_version + is_active）
```

### 2. `verify_token`（`app/auth/verify.py`）— 外部平台用户鉴权

用于业务接口（`/chat`、`/aiad/config`、`/game/*`、`/game-save/*`）。

```
请求 → 开发模式检查 → 白名单检查 → 缓存检查 → JWT 本地解码 + 查库验证
```

- 开发模式（`DEV_MODE=true`，默认开启）跳过鉴权，返回测试用户
- 前端统一使用 `airvana_token`

#### 预留用户白名单

白名单用户永不过期。配置位置：`app/auth/verify.py` 的 `RESERVED_TOKENS`

| 用户名 | userId | Token |
|--------|--------|-------|
| lijianli_ai_front | 10001 | `Bearer reserved-lijianli-ai-front-a1b2c3d4e5f6` |

## Commands

### Install dependencies
```bash
pip install -r requirements.txt
```

### Run the server
```bash
python main.py
```
Server starts at http://0.0.0.0:8484

### Run with auto-reload (development)
```bash
uvicorn main:app --host 0.0.0.0 --port 8484 --reload
```

### Test the endpoint
```bash
curl -X POST http://localhost:8484/chat -H "Content-Type: application/json" -d '{"message":"hello"}'
```

## Architecture

```
Airvana/
├── main.py                  # FastAPI 入口
├── config/
│   └── system_prompt.txt    # 系统提示词配置文件
├── app/                     # ⭐ 业务逻辑层
│   ├── auth/                # ⭐ 认证模块（聚合）
│   │   ├── __init__.py      # 公共 API（auth_router, verify_token, get_current_user, User）
│   │   ├── utils.py         # 密码哈希 + JWT 签发/解码
│   │   ├── models.py        # User 模型
│   │   ├── service.py       # 认证业务逻辑（注册/登录/改密码等）
│   │   ├── deps.py          # FastAPI 依赖注入（get_current_user）
│   │   ├── verify.py        # Token 验证（开发模式/白名单/缓存/JWT）
│   │   └── router.py        # 认证路由（/auth/* 端点）
│   ├── chat.py              # 聊天模块（路由 + Schema + 提示词管理）
│   └── aiad.py              # AI广告模块（路由 + Schema + Repository）
├── models/                  # 共享数据库基础设施
│   ├── __init__.py          # 导出 Base, User
│   └── base.py              # SQLAlchemy Base + 异步引擎
├── layers/                  # 底层服务层
│   ├── claude_service.py    # Claude API 封装
│   ├── mysql_manage.py      # MySQL 数据库操作
│   ├── gemini_manage.py     # Gemini API
│   └── gpt_manage.py        # GPT API
├── docs/                    # ⭐ 项目文档
│   ├── 文档维护规范.md
│   ├── Claude-Code开发规范.md
│   ├── AI_DEV_GUIDE.md      # AI 开发范式指南
│   ├── GAME_DEV_GUIDE.md    # 游戏开发方案
│   └── chat_history.md
├── runtime/                 # 运行时文件（日志、PID，不提交）
└── web/                     # ⭐ 前端项目 (React + Vite)
    ├── src/
    │   ├── api/             # API 调用（含 avatar.ts 分身 API）
    │   ├── types/           # TypeScript 类型（含 avatar.ts）
    │   ├── components/      # React 组件（含 AvatarPage 分身页面）
    │   ├── games/           # ⭐ 游戏模块
    │   │   ├── survivor/    # 幸存者大作战 (Phaser)
    │   │   ├── merge/       # 元素合成 (React)
    │   │   ├── happyxiaoxiao6/  # Happy Match (静态)
    │   │   └── longmaochiyu/    # 龙猫吃鱼 (静态)
    │   └── App.tsx          # 主应用
    ├── public/games/        # 静态游戏资源
    └── .env.production      # 生产环境配置
```

**API 接口** (端口 8484):
| 接口 | 方法 | 功能 |
|------|------|------|
| `/chat` | POST | GPT 流式聊天 |
| `/chat/title` | POST | 生成会话标题 |
| `/chat/system-prompt` | GET | 获取系统提示词 |
| `/chat/system-prompt` | POST | 更新系统提示词 |
| `/aiad/config` | POST | 获取 AI 广告配置 |

**AI 分身 API** (端口 8485，由 AIADAvatarAgentAIGPrj 提供):
| 接口 | 方法 | 功能 |
|------|------|------|
| `/avatar/create` | POST | 创建分身画像 |
| `/avatar/{role_id}` | GET | 获取分身画像 |
| `/avatar/chat` | POST | 流式聊天（SSE） |
| `/avatar/chat/history/{role_id}/{session_id}` | GET | 获取聊天历史 |
| `/avatar/reflect` | POST | 手动触发反思 |

## Tech Stack

- Python 3 with FastAPI
- Uvicorn ASGI server
- Pydantic for request validation
- Claude API for AI chat

## Coding Conventions

- HTTP requests: 同步用 `requests`，异步用 `httpx`
- Date/time handling: use `arrow` library (not datetime, pendulum)
- MySQL: use `pymysql` library

## 流式输出规范 (SSE)

所有 AI 流式输出接口统一使用 **SSE (Server-Sent Events)** 标准：

### 配置方式

```python
from fastapi.responses import StreamingResponse

async def generate_response():
    async for chunk in ai_client.stream():
        yield f"data:{chunk}\n\n"  # SSE 格式

return StreamingResponse(
    generate_response(),
    media_type="text/event-stream"  # SSE Content-Type
)
```

### 数据格式

```
data:第一条消息\n\n
data:第二条消息\n\n
data:最后一条消息\n\n
```

### 前端解析

```javascript
// 方式1: EventSource (GET 请求)
const source = new EventSource('/stream');
source.onmessage = (e) => console.log(e.data);

// 方式2: fetch + ReadableStream (POST 请求)
const response = await fetch('/chat', { method: 'POST', body: data });
const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  const text = decoder.decode(value);
  // 解析 "data:xxx\n\n" 格式
  const lines = text.split('\n\n');
  lines.forEach(line => {
    if (line.startsWith('data:')) {
      const content = line.slice(5);
      console.log(content);
    }
  });
}
```

### 为什么用 SSE

| 特性 | SSE | WebSocket | 纯文本流 |
|------|-----|-----------|----------|
| 协议 | HTTP | WS | HTTP |
| 方向 | 单向 | 双向 | 单向 |
| 浏览器支持 | 原生 | 原生 | 需手动解析 |
| 自动重连 | 支持 | 需实现 | 不支持 |
| 消息边界 | 明确 (`\n\n`) | 明确 | 不明确 |
| 适用场景 | AI 流式输出 | 实时聊天 | 简单场景 |

**结论**: AI 流式输出场景，SSE 是最佳选择（ChatGPT、Claude 官方均采用此方案）。

## 系统提示词管理

系统提示词支持在线编辑，修改后立即生效。

### 文件位置

```
config/system_prompt.txt
```

### 占位符

提示词中可使用以下占位符，运行时会被自动替换：

| 占位符 | 说明 |
|--------|------|
| `{game_config}` | 游戏配置信息（分类、模版、广告游戏） |
| `{user_context}` | 用户上下文信息 |

### 缓存机制

```
服务启动
    ↓
首次聊天请求 → 从文件加载提示词到内存缓存
    ↓
后续聊天请求 → 直接返回缓存（零开销）
    ↓
用户通过页面修改 → 写入文件 + 清空缓存
    ↓
下次聊天请求 → 重新从文件加载（新提示词生效）
```

### 前端入口

在 AI 对话页面右侧面板，点击"系统提示词设置"按钮即可编辑。

## 部署

### 部署命令

```bash
./deploy.sh
```

### 部署流程

1. SSH 连接服务器
2. 停止旧的后端和前端进程
3. 拉取最新代码
4. 安装后端依赖，启动 FastAPI 服务 (端口 8484)
5. 安装前端依赖，构建并启动前端服务 (端口 4173)
f
### 初始化服务器环境

更换服务器或首次部署时，需将本地 `~/.zshrc` 中 `# === Airvana 环境变量 ===` 部分的配置，添加到生产服务器的 `~/.bashrc` 文件开头（`case $-` 守卫之前），确保非交互式 shell 也能加载。

```bash
# 1. 查看本地配置
grep -A 20 '# === Airvana 环境变量 ===' ~/.zshrc

# 2. SSH 到服务器，编辑 .bashrc，将上述配置粘贴到文件开头
ssh ubuntu@34.220.119.9
vi ~/.bashrc
# 粘贴到文件第一行，保存退出

# 3. 验证
source ~/.bashrc && echo $OPENAI_API_KEY
```

### 服务管理

```bash
# 查看服务状态
ssh ubuntu@34.220.119.9 "ps aux | grep -E 'uvicorn|vite' | grep -v grep"

# 查看后端日志
ssh ubuntu@34.220.119.9 "tail -f /home/ubuntu/Airvana/server.log"

# 查看前端日志
ssh ubuntu@34.220.119.9 "tail -f /home/ubuntu/Airvana/frontend.log"
```