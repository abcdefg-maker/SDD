---
name: game-analyze
description: 分析外部游戏源码，生成结构化分析报告（game-analysis.json）
argument-hint: <游戏源码目录路径>
---

# Game Analyzer — 游戏源码分析

分析任意休闲游戏源码，输出结构化的 `game-analysis.json` 分析报告。

## 输入

```
$ARGUMENTS
```

用户提供的游戏源码目录路径。

## 分析步骤

### Step 1: 识别引擎/框架

按优先级检测：
1. `package.json` 的 dependencies（phaser、pixi、three、react 等）
2. HTML 文件中的 `<script>` 标签引用
3. 代码特征搜索：
   - `new Phaser.Game` → Phaser 3
   - `Phaser.Game` + `preload/create/update` → Phaser 2
   - `React.createElement` / `jsx` → React
   - `new PIXI.Application` → PixiJS
   - 无以上特征 → vanilla-js

### Step 2: 提取配置项

搜索以下模式：
1. **独立配置文件**: `config/`、`*.config.js`、`settings.json`
2. **顶级 const 声明**: `const GRID_SIZE = 5`、`const SPEED = 200` 等
3. **JSON 数据文件**: `levels.json`、`maps.json` 等
4. **魔法数字**: 代码中的硬编码数值（在函数体内反复使用的字面量）

对每个配置项记录：名称、当前值、文件位置（file:line）、类型（hardcoded/config-file）

### Step 3: 扫描资源清单

1. 查找所有图片文件（`*.png`、`*.jpg`、`*.gif`、`*.svg`、`*.webp`）
2. 查找所有音频文件（`*.mp3`、`*.wav`、`*.ogg`、`*.m4a`）
3. 查找精灵图集（`*.json` + 同名 `*.png`）
4. 对每个资源：推断用途分类（game-element / background / ui / character / effect）
5. 记录图片尺寸信息（如能从代码中获取）

### Step 4: 收集文案

1. 搜索字符串字面量（引号内的中英文文本）
2. 查找 i18n 相关文件（`locale/`、`i18n/`、`lang/`）
3. 查找 UI 文本（按钮文字、标题、提示信息等）
4. 记录每个文案的 key、value、所在位置

### Step 5: 分析关卡结构

1. 搜索 `level`、`map`、`stage` 相关的数据结构
2. 判断关卡格式：独立 JSON 文件 / 内联数组 / 混合
3. 记录关卡数量、数据结构

### Step 6: 可修改性评估

对四个维度评分（1-5）：

| 维度 | 5 分标准 | 1 分标准 |
|------|---------|---------|
| config_score | 所有参数在独立配置文件中 | 全部硬编码在源码里 |
| asset_score | 资源按类型分目录，有清晰引用 | 资源散落各处，引用关系不明 |
| text_score | 文案集中管理，支持 i18n | 文案硬编码在代码各处 |
| level_score | 关卡在独立数据文件中 | 关卡逻辑和数据混在代码里 |

给出具体的改进建议（recommendations）。

## 输出

在游戏目录下生成 `game-analysis.json`：

```json
{
  "meta": {
    "game_name": "游戏名",
    "analyzed_at": "2026-03-12T...",
    "source_dir": "..."
  },
  "engine_info": {
    "engine": "phaser3|phaser2|react|vanilla-js|pixi",
    "version": "..."
  },
  "config_items": {
    "parameters": [
      { "name": "GRID_SIZE", "value": 5, "location": "src/game.js:42", "type": "hardcoded" }
    ],
    "levels": {
      "count": 15,
      "location": "levels.json 或 src/game.js:100-200",
      "format": "json-file|inline-array|mixed",
      "structure": {}
    },
    "texts": [
      { "key": "title", "value": "Game Title", "location": "src/ui.js:10" }
    ]
  },
  "assets": [
    {
      "path": "images/tile_0.png",
      "type": "image",
      "category": "game-element",
      "dimensions": "64x64"
    }
  ],
  "modifiability": {
    "config_score": 2,
    "asset_score": 4,
    "text_score": 3,
    "level_score": 2,
    "recommendations": [
      "关卡配置需从代码中抽取到独立 JSON",
      "文案散落在 3 个文件中，需集中到 texts.json"
    ]
  }
}
```

## 复杂游戏

如果游戏结构复杂（文件数 > 50 或包含 minified 代码），使用 Agent 工具启动 `game-analyzer` agent 进行深度分析：

```
Agent(subagent_type="general-purpose", description="深度分析游戏源码", prompt="...")
```

## 完成后

1. 确认 `game-analysis.json` 已生成
2. 用中文向用户展示分析摘要：引擎、配置项数量、资源数量、可修改性评分
3. 给出标准化建议（下一步是 `/game-normalize`）