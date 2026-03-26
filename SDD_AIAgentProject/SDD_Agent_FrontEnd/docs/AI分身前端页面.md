# <span style="color:red">前端页面</span>

<br>

## <span style="color:red">视图状态机</span>

```
┌──────────┐  点击卡片   ┌──────────┐  开始聊天  ┌──────────┐
│   list   │ ──────────→ │  detail  │ ────────→ │   chat   │
│ (列表视图) │            │ (详情视图) │           │ (聊天视图) │
└──────────┘  ←────────── └──────────┘ ←──────── └──────────┘
               返回按钮                  画像按钮
```

<br>

## <span style="color:red">list 视图</span>

```
1. 分身列表:
   │ 数据源: listAvatars API → useState（含 avatar_url）
   │ useEffect 组件挂载时调 listAvatars() 从后端加载
   │ 卡片显示: 头像(AntAvatar 32px) + 名称 + 状态标签 + 描述 + 创建日期
   │   └─ 头像: getAvatarImageUrl(avatar_url)，无头像时 fallback UserOutlined
   │ 点击卡片 → handleViewDetail(avatar)
   │   └─ getAvatar API → setSelectedAvatar → setView('detail')
   │       └─ 同步 avatar_url 到列表状态
   │
2. 创建区域:
   │ 输入 description → createAvatar API
   │ 成功 → 新增角色到列表头部
   │ status == 'generating' → startPolling(role_id)
   │   └─ setInterval 每 3s 调 getAvatar API
   │      └─ status != 'generating' → clearInterval + 更新列表状态
```

<br>

## <span style="color:red">detail 视图</span>

```
头部操作栏:
├── 返回按钮 → 回到列表
├── 编辑按钮 (EditOutlined) → 打开编辑弹窗
└── 开始聊天按钮 → 进入 chat 视图

AvatarProfileCard 组件:
├── 基础信息: Descriptions 组件 (姓名/性别/职业/...)
├── 核心价值观 + 兴趣爱好 (Tag 标签)
├── 大五人格: 5 个 Progress 进度条 (O/C/E/A/N)
│   └─ 颜色区分: 蓝/绿/橙/粉/紫
└── Schwartz 价值观: Tag 标签
    └─ 颜色: score>=70 绿色, >=50 蓝色, <50 默认灰

编辑弹窗 (Modal + Form):
├── 基础信息区: 11 个字段
│   ├── 性别: Select (男/女/其他)
│   ├── 出生日期: DatePicker
│   └── 其余: Input / TextArea
├── 大五人格区: 5 个维度
│   ├── Slider (1-100) 拖动调节 score
│   └── Input 编辑 desc
├── Schwartz 价值观区: 10 个维度
│   ├── Slider (1-100) 拖动调节 score
│   └── Input 编辑 desc
├── 保存: 只提交有变更的字段 → updateAvatar API
└── 成功后: 刷新画像数据 + 同步列表名称
```

<br>

## <span style="color:red">chat 视图</span>

```
进入聊天:
    │ handleEnterChat()
    │ 1. getChatSessions API → 加载历史会话列表
    │    ├─ 有历史 → 选最近一个，加载 100 条消息
    │    └─ 无历史 → 新建空会话
    │
发送消息:
    │ 1. 创建 user ChatMsg → 追加到 chatMessages
    │ 2. 创建空 assistant ChatMsg → 追加（占位）
    │ 3. streamAvatarChat():
    │    │ fetch POST /avatar/chat
    │    │ ReadableStream 逐块读取:
    │    │   解析 "data:xxx\n\n" → 过滤 "[DONE]"
    │    │   onChunk → setChatMessages 更新 assistant 消息的 content
    │    │   └─ 实现打字机效果
    │    │ onDone → setChatSending(false) + 乐观更新会话 preview/count
    │    └─ onError → message.error()
    │
会话管理:
    │ Select 下拉切换 session → handleLoadHistory(sessionId)
    │   └─ getChatHistory API (limit=100) → 转换为 ChatMsg[] → setChatMessages
    │ Select 显示: preview + 消息条数，如 "你好世界... (12条)"
    │ "新会话" → 生成新 UUID → 插入列表头部 → 清空消息列表
    │
手动反思:
    │ "反思" 按钮 → triggerReflection API
    │ 成功 → getAvatar 刷新画像 → message.success
```

<br>

## <span style="color:red">关键设计</span>

- <b style="color:#FFD700; font-size:1.1em">持久化</b>：分身列表从后端 `listAvatars` API 加载，数据持久化在数据库中
- <b style="color:#FFD700; font-size:1.1em">会话持久化</b>：聊天会话列表从后端 API 加载，刷新页面后仍可恢复所有历史会话
- <b style="color:#FFD700; font-size:1.1em">轮询机制</b>：创建后每 3s 检查状态，generating 结束后自动停止
- <b style="color:#FFD700; font-size:1.1em">流式渲染</b>：通过 `setChatMessages` 实时更新指定消息 ID 的 content
- <b style="color:#FFD700; font-size:1.1em">快捷键</b>：`Ctrl/Cmd + Enter` 发送消息
- <b style="color:#FFD700; font-size:1.1em">自动滚动</b>：`useRef + scrollIntoView` 消息更新时自动滚到底部
- <b style="color:#FFD700; font-size:1.1em">乐观更新</b>：发送消息后立即更新会话的 preview 和 message_count，无需重新请求

