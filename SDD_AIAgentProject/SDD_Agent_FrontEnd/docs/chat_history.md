# 聊天历史存储方案

> **相关文档**：
> - 项目入口见 `CLAUDE.md`
> - SSE 流式输出规范见 `CLAUDE.md` 中的"流式输出规范"章节

---

## 概述

聊天历史采用 **内存缓存 + 异步队列 + 数据库持久化** 的三层存储架构，支持滚动摘要生成以优化长对话的上下文管理。

### 核心特性

| 特性 | 说明 |
|------|------|
| **三层架构** | 内存缓存 → 异步队列 → 数据库持久化 |
| **滚动摘要** | 消息超过阈值自动生成摘要，保持上下文窗口 |
| **批量写入** | 队列累积后批量入库，降低 DB 压力 |
| **优雅关闭** | 服务关闭时刷新所有未写入数据 |

## 架构图

```
┌─────────────────────────────────────────────────────────────┐
│                        /chat 请求                            │
│                   (user_id + session_id)                    │
└─────────────────────────┬───────────────────────────────────┘
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                  ChatHistoryManager                          │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                    内存缓存                          │    │
│  │  _cache[user_id][session_id] = {                    │    │
│  │      messages: [...]          // 当前消息(≤16)      │    │
│  │      summaries: [...]         // 累积摘要列表       │    │
│  │      expire: timestamp        // 过期时间           │    │
│  │  }                                                  │    │
│  └─────────────────────────────────────────────────────┘    │
│                          │                                   │
│                          ▼                                   │
│  ┌─────────────────────────────────────────────────────┐    │
│  │               asyncio.Queue                          │    │
│  │  [PendingItem, PendingItem, ...]                    │    │
│  │                                                      │    │
│  │  PendingItem = {                                    │    │
│  │      type: "message" | "summary"                    │    │
│  │      user_id, session_id, data                      │    │
│  │  }                                                  │    │
│  └─────────────────────────────────────────────────────┘    │
│                          │                                   │
│         ┌────────────────┼────────────────┐                 │
│         ▼                ▼                ▼                 │
│   ┌──────────┐    ┌──────────────┐  ┌──────────────┐       │
│   │ 摘要转化  │    │ 队列 worker  │  │ 过期清理     │       │
│   │ (16条时) │    │ (后台协程)   │  │ (10分钟检查) │       │
│   └──────────┘    └──────────────┘  └──────────────┘       │
│                          │                                   │
│                          ▼                                   │
│                   累积20条 或 超时30秒                        │
│                          │                                   │
└──────────────────────────┼──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                       数据库                                 │
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │  chat_message   │  │  chat_summary   │                   │
│  │  (完整历史)     │  │  (所有摘要)     │                   │
│  └─────────────────┘  └─────────────────┘                   │
└─────────────────────────────────────────────────────────────┘
```

## 数据库表设计

### chat_message（聊天消息表）

存储完整的聊天历史，不删除。

| 字段       | 类型        | 说明                      |
|------------|-------------|---------------------------|
| id         | BIGINT      | 主键，自增                |
| user_id    | BIGINT      | 用户ID                    |
| session_id | VARCHAR(64) | 会话ID                    |
| role       | VARCHAR(20) | 消息角色：user / assistant |
| content    | TEXT        | 消息内容                  |
| created_at | TIMESTAMP   | 创建时间                  |

### chat_summary（聊天摘要表）

存储所有已转化的摘要。

| 字段       | 类型        | 说明       |
|------------|-------------|------------|
| id         | BIGINT      | 主键，自增 |
| user_id    | BIGINT      | 用户ID     |
| session_id | VARCHAR(64) | 会话ID     |
| content    | TEXT        | 摘要内容   |
| created_at | TIMESTAMP   | 创建时间   |

### chat_session（聊天会话表）

存储会话元数据（标题等）。

| 字段       | 类型         | 说明       |
|------------|--------------|------------|
| id         | BIGINT       | 主键，自增 |
| user_id    | BIGINT       | 用户ID     |
| session_id | VARCHAR(64)  | 会话ID     |
| title      | VARCHAR(100) | 会话标题   |
| created_at | TIMESTAMP    | 创建时间   |
| updated_at | TIMESTAMP    | 更新时间   |

## 核心配置参数

| 参数                 | 默认值  | 说明                           |
|----------------------|---------|--------------------------------|
| `CACHE_TTL`          | 1800秒  | 内存缓存过期时间（30分钟）     |
| `MAX_MESSAGES`       | 16条    | 消息数达到此值触发摘要转化     |
| `KEEP_MESSAGES`      | 10条    | 转化后保留的消息数             |
| `CONVERT_COUNT`      | 6条     | 每次转化的消息数               |
| `BATCH_SIZE`         | 20条    | 队列累积此数量触发批量写入     |
| `FLUSH_TIMEOUT`      | 30秒    | 队列超时时间，触发写入         |
| `LOAD_MESSAGES_LIMIT`| 16条    | 从数据库加载的最新消息数       |

## 摘要转化流程

```
消息数    内存状态                    传给AI的上下文
──────────────────────────────────────────────────────────────────
1-15     messages=[1-15]             [msg1-15] + 当前消息
         summaries=[]

16       触发转化!                   [摘要1] + [msg7-16] + 当前消息
         messages=[7-16] (10条)
         summaries=[摘要1]

17-21    messages=[7-21] (15条)      [摘要1] + [msg7-21] + 当前消息
         summaries=[摘要1]

22       触发转化!                   [摘要1,2] + [msg13-22] + 当前消息
         messages=[13-22] (10条)
         summaries=[摘要1, 摘要2]

...      循环继续
```

## 数据流详解

### 1. 新消息写入流程

```
用户发送消息
    │
    ▼
add_message(user_id, session_id, role, content)
    │
    ├──→ messages.append(msg)        // 加入当前消息列表
    ├──→ queue.put(PendingItem)      // 放入异步队列
    ├──→ 刷新 expire 时间
    │
    ▼
len(messages) >= 16 ?
    │
    ├─ 否 → 结束
    │
    └─ 是 → _convert_to_summary()
              │
              ├──→ 取 messages[:6] 生成摘要
              ├──→ summaries.append(摘要)
              ├──→ queue.put(PendingItem)  // 摘要也放入队列
              └──→ messages = messages[6:]  // 保留后10条
```

### 2. 历史读取流程

```
get_history(user_id, session_id)
    │
    ▼
缓存存在?
    │
    ├─ 是 → 刷新 expire → 返回 (messages, summaries)
    │
    └─ 否 → 从数据库加载
              │
              ├──→ 加载最新16条 chat_message
              ├──→ 加载所有 chat_summary
              ├──→ 创建缓存条目
              └──→ 返回 (messages, summaries)
```

### 3. 队列消费流程（后台 worker 协程）

```
_flush_worker() [后台持续运行]
    │
    ▼
等待队列数据 (最多等 FLUSH_TIMEOUT 秒)
    │
    ├─ 收到数据 → batch.append(item)
    │               │
    │               ▼
    │           len(batch) >= BATCH_SIZE ?
    │               │
    │               ├─ 否 → 继续等待
    │               └─ 是 → _flush_batch(batch) → batch = []
    │
    └─ 超时 → batch 不为空?
                │
                ├─ 否 → 继续等待
                └─ 是 → _flush_batch(batch) → batch = []

_flush_batch(batch):
    │
    ├──→ 分离 messages 和 summaries
    ├──→ batch_insert messages 到 chat_message
    └──→ batch_insert summaries 到 chat_summary
```

### 4. 过期清理流程（每10分钟检查）

```
cleanup_expired()
    │
    ▼
遍历所有缓存条目
    │
    ▼
now >= expire ?
    │
    ├─ 否 → 跳过
    │
    └─ 是 → 删除缓存条目
            (队列中的数据由 worker 负责写入)
```

### 5. 应用生命周期

```
应用启动
    │
    ├──→ history_manager.start_worker()   // 启动队列 worker
    └──→ 启动 periodic_cleanup 任务        // 启动定时清理

应用关闭
    │
    ├──→ 取消 periodic_cleanup 任务
    └──→ history_manager.stop_worker()
              │
              ├──→ 取消 worker 协程
              ├──→ 刷新 worker 中未完成的 batch
              └──→ 刷新队列中剩余的所有数据
```

## AI 上下文构建

### 无摘要时

```json
[
  {"role": "user", "content": "消息1"},
  {"role": "assistant", "content": "回复1"},
  {"role": "user", "content": "消息2"},
  {"role": "assistant", "content": "回复2"},
  {"role": "user", "content": "当前消息"}
]
```

### 有摘要时

```json
[
  {"role": "user", "content": "[之前的对话摘要]\n【摘要1】\n用户想做消除类游戏...\n\n【摘要2】\n确定了游戏模版..."},
  {"role": "assistant", "content": "好的，我已了解之前的对话内容。请继续。"},
  {"role": "user", "content": "消息7"},
  {"role": "assistant", "content": "回复7"},
  {"role": "user", "content": "当前消息"}
]
```

## API 接口

### POST /chat

请求参数：

| 参数         | 类型   | 必填 | 说明                    |
|--------------|--------|------|-------------------------|
| session_id   | string | 是   | 会话ID（前端生成的UUID）|
| message      | string | 是   | 用户消息                |
| user_context | string | 否   | 用户上下文信息          |

请求示例：

```bash
curl -X POST http://localhost:8484/chat \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "session_id": "550e8400-e29b-41d4-a716-446655440000",
    "message": "我想做一个消除类游戏"
  }'
```

响应格式：SSE 流式响应

```
data:你好
data:！
data:我是
data: Airvana
data: AI
data: 助手
```

## 文件结构

```
Airvana/
├── app/
│   ├── chat.py              # 聊天接口
│   └── chat_history.py      # 聊天历史管理模块
├── layers/
│   └── mysql_manage.py      # 数据库操作（含 batch_insert）
├── main.py                  # 应用入口（含 worker 启动/停止）
└── docs/
    └── chat_history.md      # 本文档
```

## 验证数据库存储

```sql
-- 查看消息
SELECT id, role, LEFT(content, 50) as content, created_at
FROM chat_message
WHERE user_id = 8 AND session_id = 'test-session-001'
ORDER BY created_at;

-- 查看摘要
SELECT id, LEFT(content, 100) as content, created_at
FROM chat_summary
WHERE user_id = 8 AND session_id = 'test-session-001'
ORDER BY created_at;

-- 统计
SELECT
  (SELECT COUNT(*) FROM chat_message WHERE user_id = 8 AND session_id = 'test-session-001') as msg_count,
  (SELECT COUNT(*) FROM chat_summary WHERE user_id = 8 AND session_id = 'test-session-001') as summary_count;
```

## 测试验证结果

```
测试场景: 连续发送16条消息

Initial: messages=0, summaries=0
After 15: messages=15, summaries=0    ← 未触发转化
After 16: messages=10, summaries=1    ← 触发转化，6条→摘要
Context: 12 messages                   ← 2(摘要上下文) + 10(消息)
DB: messages=16, summaries=1          ← 数据库完整保存
```

## 边界情况处理

| 场景                     | 处理方式                              |
|--------------------------|---------------------------------------|
| 新会话首次请求           | 从DB加载（空），创建缓存              |
| 缓存过期后再次请求       | 从DB加载最新16条消息 + 所有摘要       |
| 服务重启                 | 启动时无缓存，首次请求时从DB加载      |
| 摘要生成失败             | 保留原消息，不转化，打印错误日志      |
| 队列写入失败             | 打印错误日志，数据丢失                |
| 服务正常关闭             | stop_worker 刷新所有剩余数据          |
| 服务异常崩溃             | 最多丢失 30 秒或 20 条未写入的数据    |

## 新旧方案对比

| 特性           | 旧方案（定时刷新）      | 新方案（异步队列）        |
|----------------|-------------------------|---------------------------|
| 写入延迟       | 固定 10 分钟            | 最多 30 秒                |
| 触发条件       | 仅定时                  | 定时 + 数量阈值           |
| 数据丢失风险   | 最多 10 分钟            | 最多 30 秒或 20 条        |
| DB 负担        | 低                      | 中等（可通过参数调节）    |
| 代码复杂度     | 简单                    | 稍复杂                    |