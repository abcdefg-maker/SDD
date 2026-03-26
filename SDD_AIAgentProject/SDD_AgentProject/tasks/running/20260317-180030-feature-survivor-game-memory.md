# <span style="color:red">Survivor 游戏接入游戏记忆 API</span>

## <span style="color:orange">元信息</span>

| 属性 | 值 |
|------|-----|
| 任务类型 | feature |
| 来源 | sdd-task-create |
| 需要部署 | 是 |
| 关联文档 | specs/游戏记忆.md |
| 创建时间 | 2026-03-17 18:00:30 |
| 创建用时 | 64m（含需求澄清 + 方案设计） |

## <span style="color:orange">需求说明</span>

改造 Survivor 游戏（`Airvana/web/src/games/survivor/`），接入 Avatar(8485) 的游戏记忆 API（`POST /avatar/game-event`），在关键游戏时刻自动上报玩家行为数据，为三层记忆蒸馏提供数据源。

<b style="color:#FFD700; font-size:1.1em">采集 3 种事件类型</b>：

| event_type | 触发时机 | 频率 |
|------------|---------|------|
| `game_start` | 每局开始 / 点击重玩 | 极低 |
| `level_pass` | 每次升级 | 低（每局约 5-15 次） |
| `game_end` | 每局结束（死亡） | 极低 |

## <span style="color:orange">整体方案说明</span>

### <span style="color:#DA70D6">架构</span>

```
SurvivorGame.jsx（React 壳）
    │ 组件卸载时 destroy SDK
    ▼
MainScene.js（Phaser 游戏核心）
    │ create() 初始化 SDK + game_start
    │ levelUp() → level_pass
    │ takeDamage() → hitCount++
    │ gameOver() → game_end（含 hitCount）
    │ restart → game_start（is_retry=true）
    ▼
_shared/game-memory-sdk.js（新建）
    │ 事件缓冲 → 批量上报 → 自动重试
    ▼
POST /avatar/game-event（Avatar 8485）
```

### <span style="color:#DA70D6">新建 `_shared/game-memory-sdk.js`</span>

复用 analytics-sdk.js 的核心模式（事件缓冲 + 5 秒批量上报 + 满 50 条立即发 + 失败重试 3 次），适配游戏记忆 API：

| 维度 | analytics-sdk（现有） | game-memory-sdk（新建） |
|------|----------------------|------------------------|
| 后端 | `VITE_API_BASE` (8484) | `VITE_AVATAR_API_BASE` (8485) |
| 端点 | `/game-analytics/events` | `/avatar/game-event` |
| payload | `{game_id, session_id, events: [{event_type, event_data, client_timestamp}]}` | `{events: [{game_id, game_type, game_session_id, event_type, event_data}]}` |
| 无 token | 可以上报 | **静默跳过**（API 需 Bearer 认证） |

<b style="color:#FFD700; font-size:1.1em">关键方法</b>：

```javascript
class GameMemorySDK {
  constructor(gameId, gameType)     // 初始化，gameId='survivor', gameType='survivor'
  startSession()                    // 每局开始时调用，生成新 game_session_id
  track(eventType, eventData)       // 推入缓冲区
  flush()                           // 批量上报（无 token 时静默跳过）
  destroy()                         // 停定时器 + flush 剩余
}
```

### <span style="color:#DA70D6">事件 event_data 定义</span>

**game_start**：
```json
{
  "is_retry": false,
  "prev_level": null,
  "prev_kills": null,
  "prev_duration_sec": null
}
```
重玩时 `is_retry=true`，携带上一局的 level/kills/duration。

**level_pass**：
```json
{
  "level": 3,
  "time_sec": 45,
  "kills": 12,
  "hp": 80,
  "max_hp": 200,
  "damage": 35,
  "speed": 210,
  "cooldown": 360
}
```
升级瞬间的完整玩家属性快照。

**game_end**：
```json
{
  "result": "death",
  "duration_sec": 125,
  "level": 7,
  "kills": 48,
  "max_hp": 400,
  "attack_damage": 60,
  "speed": 235,
  "hit_count": 15
}
```
`hit_count` 为本局累计受伤次数（聚合自 `takeDamage()` 中的计数器，不逐条上报）。

### <span style="color:#DA70D6">MainScene.js 改造</span>

在已有函数中插入采集代码，**不改变游戏逻辑**：

| 函数 | 新增代码 | 说明 |
|------|---------|------|
| `create()` | `this.hitCount = 0` + `this._initGameMemory()` | 初始化 SDK、发 game_start |
| `levelUp()` | `this._trackLevelPass()` | 发 level_pass（含当前属性快照） |
| `takeDamage()` | `this.hitCount++` | 仅计数，不发事件 |
| `gameOver()` | `this._trackGameEnd()` | 发 game_end（含 hitCount 聚合） |
| restart 点击回调 | `this._trackGameStart(true)` | 发 game_start(is_retry=true) |

新增 3 个私有方法：`_initGameMemory()`、`_trackLevelPass()`、`_trackGameEnd()`，以及 `_trackGameStart(isRetry)` 复用逻辑。

### <span style="color:#DA70D6">SurvivorGame.jsx 改造</span>

组件卸载时通过 Phaser `game.registry` 获取 SDK 引用并销毁：

```javascript
return () => {
  if (gameRef.current) {
    const sdk = gameRef.current.registry?.get('gameMemory');
    if (sdk) sdk.destroy();
    gameRef.current.destroy(true);
  }
};
```

MainScene 在 `_initGameMemory()` 中将 SDK 实例注册到 `this.game.registry.set('gameMemory', sdk)`。

## <span style="color:orange">涉及文件</span>

- 新增: `Airvana/web/src/games/_shared/game-memory-sdk.js`
- 修改: `Airvana/web/src/games/survivor/scenes/MainScene.js`
- 修改: `Airvana/web/src/games/survivor/SurvivorGame.jsx`

## <span style="color:orange">约束</span>

- 不修改现有 analytics-sdk.js
- 不改变游戏玩法和逻辑
- 不改造其他游戏（longmaochiyu、merge、happyxiaoxiao6）
- 不涉及后端 API 变更（API 已实现）
- 无 token 时静默跳过上报，不影响游戏体验
- SDK 上报失败不阻塞游戏运行（catch 内静默处理）
- 前端代码在 Airvana 项目中，不在 AIADAvatarAgentAIGPrj 项目中

## <span style="color:orange">任务清单</span>

- [x] 子任务 1：新建 `_shared/game-memory-sdk.js` — 实现 GameMemorySDK 类，包含 constructor（gameId, gameType）、startSession()、track(eventType, eventData)、flush()（无 token 静默跳过）、destroy()。复用 analytics-sdk 的缓冲+批量+重试模式，对接 `VITE_AVATAR_API_BASE` + `/avatar/game-event`
- [x] 子任务 2：修改 `MainScene.js` — 新增 `this.hitCount` 状态变量 + 新增 `_initGameMemory()` 方法（创建 SDK 实例、注册到 game.registry、调用 startSession、发送 game_start）+ 在 `create()` 末尾调用
- [x] 子任务 3：修改 `MainScene.js` — 新增 `_trackLevelPass()` 方法（采集 level/time_sec/kills/hp/max_hp/damage/speed/cooldown）+ 在 `levelUp()` 末尾调用
- [x] 子任务 4：修改 `MainScene.js` — 在 `takeDamage()` 中实际扣血后新增 `this.hitCount++` 计数
- [x] 子任务 5：修改 `MainScene.js` — 新增 `_trackGameEnd()` 方法（采集 result/duration_sec/level/kills/max_hp/attack_damage/speed/hit_count）+ 在 `gameOver()` 中调用；修改 restart 点击回调，在 scene.restart() 前保存当前局数据并发 game_start(is_retry=true)
- [x] 子任务 6：修改 `SurvivorGame.jsx` — 在组件卸载清理函数中，从 `game.registry` 获取 SDK 并调用 `destroy()`

## <span style="color:orange">测试清单</span>

- [ ] 测试 1：GameMemorySDK 缓冲机制 — 调用 track() 多次后 flush()，验证 fetch 发送的 payload 格式匹配后端 GameEventRequest schema
- [ ] 测试 2：无 token 静默跳过 — 清除 localStorage.airvana_token 后调用 flush()，验证不发送请求且不报错
- [ ] 测试 3：game_start 事件 — 启动游戏，验证 SDK 缓冲区包含 event_type=game_start 且 event_data.is_retry=false
- [ ] 测试 4：level_pass 事件 — 触发升级，验证缓冲区包含 event_type=level_pass 且 event_data 含 level/hp/damage 等属性快照
- [ ] 测试 5：game_end 事件 — 触发游戏结束，验证缓冲区包含 event_type=game_end 且 event_data.hit_count 为累计受伤次数
- [ ] 测试 6：重玩 game_start — 游戏结束后点击重玩，验证新的 game_start 事件 is_retry=true 且携带上一局数据
- [ ] 测试 7：SDK destroy — 调用 destroy() 后验证定时器停止且剩余事件已 flush

## <span style="color:orange">前端验证清单</span>

### <span style="color:#DA70D6">前置条件</span>
- 前端地址: http://localhost:4173
- 登录账号: 使用已有测试账号登录
- 前置操作: 登录后进入游戏列表页，点击 Survivor 进入游戏

### <span style="color:#DA70D6">验证步骤</span>
- [ ] 步骤 1：打开浏览器 DevTools Network 面板，进入 Survivor 游戏，检查 5 秒内发出 POST /avatar/game-event 请求，payload 含 event_type=game_start
- [ ] 步骤 2：游玩至升级（约 20-30 秒），检查 Network 中出现 event_type=level_pass 事件
- [ ] 步骤 3：等待角色死亡（或故意不躲避），检查 game_end 事件的 event_data 包含 duration_sec、level、kills、hit_count
- [ ] 步骤 4：点击"点击重新开始"，检查新的 game_start 事件 is_retry=true 且包含上局 prev_level/prev_kills
- [ ] 步骤 5：点击返回按钮退出游戏，检查 Network 中有一次 flush（组件卸载触发 SDK destroy）
- [ ] 步骤 6：退出登录后再进入 Survivor，检查 Network 中无 /avatar/game-event 请求（无 token 静默跳过）

## <span style="color:orange">审查报告</span>

（由 task-reviewer Agent 自动追加，如无审查则标注"无需审查"）

## <span style="color:orange">执行阶段报告</span>

### 执行报告（由 developer 追加）

- 执行时间: 2026-03-18 18:01:53
- 完成项: 5/5（子任务 2-6）
- 新增/修改文件:
  - 修改: `Airvana/web/src/games/survivor/scenes/MainScene.js`（+137 行：SDK import、hitCount 状态、_initGameMemory、_trackGameStart、_trackLevelPass、_trackGameEnd 方法、hitCount++ 计数、restart 回调集成）
  - 修改: `Airvana/web/src/games/survivor/SurvivorGame.jsx`（+7 行：组件卸载时 SDK destroy）
- 测试结果: 9 通过, 0 失败
- 自修复轮数: 0
- 最终版本: Airvana git 41b9bbb, AIADAvatarAgentAIGPrj git 91b7853
- 主要实现:
  - 子任务 2: 在 create() 末尾初始化 SDK（_initGameMemory），创建实例、注册到 game.registry、startSession、发送 game_start
  - 子任务 3: 在 levelUp() 末尾调用 _trackLevelPass()，采集完整属性快照
  - 子任务 4: 在 takeDamage() 扣血后新增 hitCount++ 计数
  - 子任务 5: 在 gameOver() 中调用 _trackGameEnd()（含 _lastGameData 保存），restart 回调中 startSession + _trackGameStart(true)
  - 子任务 6: SurvivorGame.jsx 卸载清理中通过 registry.get('gameMemory') 获取 SDK 并 destroy
- 设计决策: 所有采集代码均用 try/catch 包裹，SDK 异常不影响游戏逻辑

### 恢复点

- Airvana git HEAD: 41b9bbb
- AIADAvatarAgentAIGPrj git HEAD: 91b7853
- 已完成子任务: 1, 2, 3, 4, 5, 6
- 时间戳: 2026-03-18 18:01:53

---

## 测试报告（由 tester Agent 追加）

### 元数据
- 测试时间: 2026-03-17 18:10:43
- 测试文件: `Airvana/web/src/games/_shared/__tests__/game-memory-sdk.test.js`
- 测试用例数: 9（7 核心 + 2 补充）
- 运行方式: `node --test src/games/_shared/__tests__/game-memory-sdk.test.js`
- 覆盖范围: GameMemorySDK 核心 happy path

### 测试设计说明

**环境分析**: 前端项目 (Airvana/web) 无测试框架（无 vitest/jest），使用 Node.js v24 内置 `node:test` 运行器 + `assert` 模块，零外部依赖。

**TDD 策略**: 采用 Contract Test 模式。由于实现代码尚不存在，基于任务文件中定义的 `GameMemorySDK` 接口规格和 `analytics-sdk.js` 的已知模式，编写行为契约测试。测试文件中包含一个 `GameMemorySDKContract` 类作为 test double，验证 SDK 的核心行为规格。developer 实现真正的 SDK 后，需将测试中的 contract class 替换为真正的 import，确保实现满足契约。

**Mock 策略**: 自建轻量 mock（`createMockFetch` / `createMockLocalStorage`），通过构造函数注入 SDK，不修改全局状态。

### 关键测试用例

| 编号 | 用例名 | 验证点 | 对应测试清单 |
|------|--------|--------|------------|
| TEST-1 | 缓冲机制 + payload 格式 | track() 缓冲事件，flush() 发送 `{events: [GameEventItem]}` 格式，含 Authorization header | 测试 1 |
| TEST-2 | 无 token 静默跳过 | localStorage 无 airvana_token 时 flush() 不调用 fetch，不抛错，事件保留缓冲区 | 测试 2 |
| TEST-3 | game_start 事件 | event_type=game_start，event_data 含 is_retry=false + prev_level/kills/duration=null | 测试 3 |
| TEST-4 | level_pass 事件 | event_data 包含完整属性快照: level/time_sec/kills/hp/max_hp/damage/speed/cooldown | 测试 4 |
| TEST-5 | game_end 事件 | event_data 包含 hit_count=15（累计受伤次数），以及 result/duration_sec/level/kills 等 | 测试 5 |
| TEST-6 | 重玩 game_start | is_retry=true，携带 prev_level/prev_kills/prev_duration_sec，新 game_session_id | 测试 6 |
| TEST-7 | SDK destroy | timer=null，剩余缓冲事件被 flush，fetch 被调用 | 测试 7 |
| 补充-1 | 缓冲区满自动 flush | 推入 50 条事件时自动触发 flush（MAX_BUFFER_SIZE=50） | - |
| 补充-2 | Session 唯一性 | startSession() 每次调用生成不同 ID | - |

### developer 注意事项

1. **SDK 实现后需调整测试的 import**: 当前测试使用内联的 `GameMemorySDKContract` 类。实现真正的 `game-memory-sdk.js` 后，由于该文件使用 `import.meta.env`（浏览器 ESM），Node.js 无法直接 import。developer 需选择以下方案之一:
   - (a) SDK 构造函数接受 `apiBase` 参数（推荐），测试直接 import
   - (b) 使用 `--experimental-vm-modules` 或简单的构建步骤转换
   - (c) 保持 contract test 模式，配合浏览器端手动验证清单
2. **Mock 注入接口**: 建议 SDK 构造函数支持 `{ fetch, localStorage }` 可选参数注入，便于测试（analytics-sdk.js 直接使用全局变量，测试不够友好）
3. **无 token 行为**: 测试断言无 token 时事件保留缓冲区（不丢弃），等待后续有 token 时发送。如果设计变更（丢弃事件），需同步更新 TEST-2
