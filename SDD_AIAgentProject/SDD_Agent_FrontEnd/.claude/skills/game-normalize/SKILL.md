---
name: game-normalize
description: 将游戏源码标准化为可通过 Claude Code 对话修改的项目结构
argument-hint: <游戏目录路径>
---

# Game Normalizer — 游戏标准化处理

读取 `game-analysis.json`，将游戏源码转换为标准化项目结构。

## 输入

```
$ARGUMENTS
```

游戏目录路径（应已有 `game-analysis.json`，如无则先运行 `/game-analyze`）。

## 前置检查

1. 读取 `game-analysis.json`，如不存在则提示用户先运行 `/game-analyze`
2. 确认可修改性评分，选择对应策略

## 分级转换策略

根据 `modifiability` 评分的平均值：

| 类型 | 平均分 | 策略 |
|------|--------|------|
| 高配置化 | >= 4 | 仅做目录重组 + JS config → JSON 格式转换 |
| 中配置化 | 2-3 | 补充 manifest.json + 部分参数从代码抽取到 config/ |
| 低配置化 | < 2 | 大量重构：硬编码 → config 引用 + 资源清单化 |
| minified | 特殊 | 包装策略：保持 min.js 不动，外层注入配置桥接层 |

## 转换步骤

### Step 1: 创建标准目录

```
{game-name}/
├── config/
├── assets/
│   └── images/
│       ├── tiles/
│       ├── backgrounds/
│       ├── characters/
│       ├── effects/
│       └── ui/
├── docs/
└── src/
```

参考 `web/src/games/_template/` 中的标准结构。

### Step 2: 配置外提

根据 `game-analysis.json` 中的 `config_items`：

1. **创建 `config/game.json`** — 画布尺寸、物理引擎、渲染设置
2. **创建 `config/gameplay.json`** — 从代码中提取的游戏性参数
   - 找到 `config_items.parameters` 中 `type: "hardcoded"` 的项
   - 在源码中将硬编码值替换为配置读取
   - JS 项目：`import gameplay from '../config/gameplay.json'` 或运行时 fetch
3. **创建 `config/levels.json`** — 从代码中提取关卡数据
4. **创建 `config/texts.json`** — 从代码中提取文案

**替换模式示例：**

```javascript
// 修改前
const GRID_SIZE = 5;
const TIME_LIMIT = 60;

// 修改后
import gameplay from '../config/gameplay.json';
const GRID_SIZE = gameplay.grid_size;
const TIME_LIMIT = gameplay.time_limit;
```

### Step 3: 资源清单化

1. 按类型将资源移到标准目录 `assets/images/{category}/`
2. 更新源码中的资源引用路径
3. 生成 `assets/manifest.json`，参考模板格式

### Step 4: 数据收集 SDK 注入

在 React 包装组件（如 `{GameName}Game.jsx`）中集成 analytics：

```javascript
import { GameAnalytics } from '../../_shared/analytics-sdk';

useEffect(() => {
  const analytics = new GameAnalytics('{game-id}', userId);
  // 将 analytics 实例传递给游戏逻辑
  // ...
  return () => analytics.destroy();
}, []);
```

如果游戏没有 React 包装组件，创建一个。

### Step 5: 验证

每步重构后，**必须**确认：
- 游戏文件结构正确
- 配置文件 JSON 格式合法（使用 `JSON.parse` 验证）
- 资源引用路径正确

## Minified 代码特殊策略

当 `game-analysis.json` 中检测到 minified 代码时：

1. **保持 min.js 不动** — 不尝试重写
2. **创建 `config-bridge.js`** — 在游戏加载前通过全局变量注入配置

```javascript
// config-bridge.js
import texts from './config/texts.json';
import gameplay from './config/gameplay.json';

// 通过全局变量桥接到 min.js
window.__GAME_CONFIG__ = { texts, gameplay };
```

3. **图片替换** — 直接替换同名文件即可（最简单）
4. **关卡注入** — 如有需要，通过 monkey-patch `window` 对象注入

## 使用 Agent

标准化涉及代码重构，需要高质量推理。使用 `game-normalizer` agent：

```
Agent(
  subagent_type="general-purpose",
  model="opus",
  description="标准化游戏项目",
  prompt="读取 {游戏目录}/game-analysis.json，按照标准化流程重构..."
)
```

## 完成后

1. 验证标准目录结构完整
2. 验证所有 JSON 配置文件格式正确
3. 用中文向用户展示：
   - 采用了哪种转换策略
   - 提取了多少个配置项
   - 生成了多少个资源清单条目
   - 注入了 analytics SDK
4. 提示下一步：运行 `/game-spec` 生成规格文档