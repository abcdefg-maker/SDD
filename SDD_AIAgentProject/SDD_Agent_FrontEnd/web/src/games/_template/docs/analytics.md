# 数据收集说明

## SDK 集成

游戏已集成 `GameAnalytics` SDK（`_shared/analytics-sdk.js`），在 React 包装组件中自动初始化。

## 支持的事件

| 事件 | 方法 | 数据字段 | 分析价值 |
|------|------|---------|---------|
| level_start | `trackLevelStart(levelId)` | levelId | 各关卡进入人数 |
| level_complete | `trackLevelComplete(levelId, score, timeSpent)` | levelId, score, timeSpent | 通关率、平均用时 |
| level_fail | `trackLevelFail(levelId, reason, timeSpent)` | levelId, reason, timeSpent | 失败率、失败原因 |
| level_retry | `trackLevelRetry(levelId, retryCount)` | levelId, retryCount | 重试率（难度指标） |
| game_over | `trackGameOver(score, level, playTime)` | score, level, playTime | 总游戏时长、到达关卡分布 |
| 自定义 | `track(eventName, data)` | 自定义 | 自定义分析 |

## 上报机制

- 事件先缓冲到内存，每 5 秒批量上报
- 缓冲区满 50 条时立即上报
- 上报失败自动重试（最多 3 次）
- 组件卸载时自动刷新剩余事件

## 后端 API

| 端点 | 方法 | 功能 |
|------|------|------|
| `/game-analytics/events` | POST | 批量上报事件 |
| `/game-analytics/summary` | GET | 游戏分析概要（会话数、平均时长） |
| `/game-analytics/levels` | GET | 关卡通过率数据 |

## 查询示例

```bash
# 获取游戏概要
curl "http://localhost:8484/game-analytics/summary?game_id=happyxiaoxiao6" \
  -H "Authorization: Bearer <token>"

# 获取关卡统计
curl "http://localhost:8484/game-analytics/levels?game_id=happyxiaoxiao6" \
  -H "Authorization: Bearer <token>"
```
