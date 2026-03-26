# {游戏名称} 修改指南

> 此文件由 /game-spec 自动生成，是 Claude Code 修改游戏的操作手册

## 游戏概述

| 项目 | 值 |
|------|---|
| 类型 | {游戏类型，如三消/跑酷/塔防} |
| 引擎 | {phaser3/react/vanilla-js} |
| 画布 | {宽}x{高}px |

## 修改图片

资源清单在 `assets/manifest.json`，按 category 分类。

| 修改目标 | 文件路径 | 约束 |
|---------|---------|------|
| 游戏元素 | `assets/images/tiles/tile_{n}.png` | 64x64 PNG, 透明背景 |
| 背景图 | `assets/images/backgrounds/background.png` | 320x480 PNG |
| UI 元素 | `assets/images/ui/*.png` | 尺寸见 manifest.json |

**批量风格化**：读 `manifest.json` 找对应 category 的图片，循环调用 `/game-image`

```
/game-image {风格描述}{元素描述} --save assets/images/tiles/tile_0.png --transparent
```

## 修改文案

所有文案在 `config/texts.json`，直接编辑 JSON 即可。

## 修改关卡难度

关卡配置在 `config/levels.json`，每关一个对象。

常用操作：
- 调整时间：修改 `levels[n].time_limit`
- 调整难度：修改 `levels[n].target_score` 或 `element_types`
- 新增关卡：在 `levels` 数组末尾追加新对象

## 修改玩法参数

`config/gameplay.json` 中调整数值，如速度、HP、得分倍率等。

## 数据收集

已集成 GameAnalytics SDK，自动上报到 `/game-analytics/events`。

支持的事件：
- `level_start` — 关卡开始
- `level_complete` — 关卡完成（含分数、用时）
- `level_fail` — 关卡失败（含原因、用时）
- `game_over` — 游戏结束（含总分、关卡、时长）

详见 `docs/analytics.md`。
