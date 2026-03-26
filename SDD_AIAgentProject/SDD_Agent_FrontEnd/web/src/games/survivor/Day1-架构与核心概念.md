# Day 1：架构与核心概念

> 本文档是游戏开发 3 天速成方案的第一天内容，详细讲解所有知识点。
>
> 学习目标：理解整体架构，知道代码在哪，能用正确术语与 AI 沟通

---

## 目录

1. [技术栈概述](#1-技术栈概述)
2. [整体架构](#2-整体架构)
3. [项目结构](#3-项目结构)
4. [React 基础（游戏壳）](#4-react-基础游戏壳)
5. [Phaser 3 基础](#5-phaser-3-基础)
6. [场景生命周期](#6-场景生命周期)
7. [多场景协作](#7-多场景协作)
8. [JavaScript 核心语法](#8-javascript-核心语法)
9. [术语表](#9-术语表)
10. [与 AI 沟通技巧](#10-与-ai-沟通技巧)
11. [练习任务](#11-练习任务)
12. [开发规范](#12-开发规范)

---

## 1. 技术栈概述

### 1.1 我们用什么技术

| 技术 | 作用 | 类比后端 |
|------|------|----------|
| **JavaScript** | 编程语言 | Java / Python |
| **React** | 页面框架（游戏的壳） | Spring MVC |
| **Phaser 3** | 游戏引擎（游戏逻辑） | 业务逻辑层 |
| **Vite** | 构建工具 | Maven / Gradle |

### 1.2 为什么选择这个组合

```
┌─────────────────────────────────────────────────────────────┐
│  选择理由                                                    │
├─────────────────────────────────────────────────────────────┤
│  JavaScript                                                  │
│  - 无需编译，改完刷新就能看效果                               │
│  - AI 生成代码质量高（训练数据最多的语言之一）                 │
│  - 前后端通用，学一门语言搞定全栈                             │
├─────────────────────────────────────────────────────────────┤
│  React                                                       │
│  - 组件化开发，代码复用性强                                   │
│  - 生态完善，UI 库丰富（Ant Design）                         │
│  - AI 代码生成最成熟的前端框架                                │
├─────────────────────────────────────────────────────────────┤
│  Phaser 3                                                    │
│  - 专业 2D 游戏引擎，功能完整                                 │
│  - 文档丰富，社区活跃                                        │
│  - 轻量级（~300KB），手机端流畅                               │
└─────────────────────────────────────────────────────────────┘
```

### 1.3 技术栈分工

```
用户请求
    │
    ▼
┌─────────────────┐
│    React        │  ← 负责：路由、外层 UI、状态管理
│  (页面框架)      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Phaser 3      │  ← 负责：游戏画面、物理引擎、游戏逻辑
│  (游戏引擎)      │
└─────────────────┘
```

---

## 2. 整体架构

### 2.1 架构图解

```
┌─────────────────────────────────────────────────────────────────┐
│                          浏览器                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                     React 应用层                           │  │
│  │                                                            │  │
│  │  ┌──────────────────────────────────────────────────────┐ │  │
│  │  │  职责：                                               │ │  │
│  │  │  1. 页面路由 - 首页、游戏页、设置页的切换              │ │  │
│  │  │  2. 外层 UI - 返回按钮、标题、说明文字                 │ │  │
│  │  │  3. 全局状态 - 用户登录状态、历史分数                  │ │  │
│  │  │  4. 生命周期 - 创建和销毁 Phaser 游戏实例             │ │  │
│  │  └──────────────────────────────────────────────────────┘ │  │
│  │                            │                               │  │
│  │                            ▼                               │  │
│  │  ┌──────────────────────────────────────────────────────┐ │  │
│  │  │  <div id="game-container">                           │ │  │
│  │  │                                                       │ │  │
│  │  │  ┌─────────────────────────────────────────────────┐ │ │  │
│  │  │  │              Phaser 游戏引擎                      │ │ │  │
│  │  │  │                                                  │ │ │  │
│  │  │  │  职责：                                          │ │ │  │
│  │  │  │  1. 游戏画面渲染 - Canvas/WebGL 绑制             │ │ │  │
│  │  │  │  2. 物理系统 - 碰撞检测、速度、重力              │ │ │  │
│  │  │  │  3. 输入处理 - 键盘、鼠标、触摸                  │ │ │  │
│  │  │  │  4. 游戏逻辑 - 敌人 AI、计分、升级               │ │ │  │
│  │  │  │  5. 动画特效 - 粒子效果、缓动动画                │ │ │  │
│  │  │  │  6. 音频管理 - 背景音乐、音效                    │ │ │  │
│  │  │  └─────────────────────────────────────────────────┘ │ │  │
│  │  │                                                       │ │  │
│  │  └──────────────────────────────────────────────────────┘ │  │
│  │                                                            │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 关键理解

| 要点 | 详细说明 |
|------|----------|
| **React 是"壳"** | React 只负责创建一个 div 容器，提供挂载点，游戏逻辑完全不碰 |
| **Phaser 独立运行** | Phaser 在 div 里创建 Canvas 画布，自己管理渲染循环，与 React 互不干扰 |
| **通过 DOM id 关联** | React 创建 `<div id="game-container">`，Phaser 配置 `parent: 'game-container'` |
| **各司其职** | 页面级别的事（路由、登录）找 React，游戏内的事（移动、攻击）找 Phaser |

### 2.3 类比后端架构

如果你有后端开发经验，可以这样理解：

```
前端架构                          后端架构
─────────────────────────────────────────────────────
React (路由/UI)          ≈        Nginx (反向代理/静态资源)
    │                                 │
    ▼                                 ▼
Phaser (游戏逻辑)        ≈        Java/Python (业务逻辑)
    │                                 │
    ▼                                 ▼
Canvas (渲染输出)        ≈        数据库 (数据存储)
```

```
场景生命周期                      后端生命周期
─────────────────────────────────────────────────────
preload()                ≈        应用启动加载配置
create()                 ≈        @PostConstruct / init()
update()                 ≈        定时任务 / 消息循环
destroy()                ≈        @PreDestroy / shutdown()
```

### 2.4 数据流向

```
用户操作（键盘/鼠标）
        │
        ▼
┌───────────────────┐
│  Phaser 输入系统   │  ← 捕获输入
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│  游戏逻辑处理      │  ← 更新状态（位置、血量、分数）
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│  Phaser 渲染系统   │  ← 绘制画面
└─────────┬─────────┘
          │
          ▼
     Canvas 画布
        │
        ▼
    用户看到画面
```

---

## 3. 项目结构

### 3.1 目录结构总览

```
web/src/games/survivor/
│
├── index.js                 # 导出入口（统一对外暴露）
│
├── SurvivorGame.jsx         # React 组件（游戏的"壳"）
├── SurvivorGame.css         # 页面样式（外层 UI 样式）
│
├── config/                  # 配置目录
│   ├── index.js             # Phaser 引擎配置
│   └── gameConfig.js        # 游戏数值配置
│
└── scenes/                  # Phaser 场景目录
    ├── MainScene.js         # 主场景（核心游戏逻辑）
    └── UIScene.js           # UI 场景（血条、等级显示）
```

### 3.2 每个文件的作用

#### index.js - 导出入口

```javascript
// 作用：统一导出，让其他文件可以方便地引用

export { gameConfig } from './config';
export { MainScene } from './scenes/MainScene';
export { UIScene } from './scenes/UIScene';

// 其他文件引用时：
// import { MainScene, UIScene } from './games/survivor';
```

#### SurvivorGame.jsx - React 组件

```javascript
// 作用：游戏的"壳"，负责创建和销毁 Phaser 实例

import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { gameConfig } from './config';
import './SurvivorGame.css';

export const SurvivorGame = ({ onBack }) => {
  const gameRef = useRef(null);

  useEffect(() => {
    // 组件挂载：创建游戏
    gameRef.current = new Phaser.Game(gameConfig);

    // 组件卸载：销毁游戏
    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  return (
    <div className="survivor-container">
      {/* 外层 UI */}
      <button onClick={onBack}>← 返回首页</button>
      <h1>幸存者大作战</h1>

      {/* 游戏挂载点 */}
      <div id="game-container" />

      {/* 说明文字 */}
      <p>使用 WASD 移动，自动攻击</p>
    </div>
  );
};
```

#### SurvivorGame.css - 样式文件

```css
/* 作用：外层 UI 的样式（不是游戏内的样式） */

.survivor-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 100vh;
  background-color: #1a1a2e;
  padding: 20px;
}

.survivor-back-btn {
  padding: 10px 20px;
  background-color: #4a4a6a;
  color: #fff;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.survivor-game-wrapper {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
}
```

#### config/index.js - Phaser 引擎配置

```javascript
// 作用：告诉 Phaser 如何初始化游戏引擎

import Phaser from 'phaser';
import { MainScene } from '../scenes/MainScene';
import { UIScene } from '../scenes/UIScene';

export const gameConfig = {
  // 渲染模式：自动选择 WebGL 或 Canvas
  type: Phaser.AUTO,

  // 游戏画布尺寸
  width: 800,
  height: 600,

  // 背景色
  backgroundColor: '#2d5a27',

  // 挂载到哪个 DOM 元素（对应 JSX 中的 id）
  parent: 'game-container',

  // 物理引擎配置
  physics: {
    default: 'arcade',      // 使用 Arcade 物理引擎
    arcade: {
      gravity: { x: 0, y: 0 },  // 无重力（俯视角游戏）
      debug: false              // 调试模式：true 显示碰撞框
    }
  },

  // 场景列表（第一个是默认启动场景）
  scene: [MainScene, UIScene]
};
```

#### config/gameConfig.js - 游戏数值配置

```javascript
// 作用：所有可调整的游戏数值，方便平衡性调整

export const gameConfig = {
  // ===== 玩家配置 =====
  player: {
    speed: 200,        // 移动速度（像素/秒）
    hp: 100,           // 初始生命值
    size: 15,          // 圆形半径（像素）
    color: '0x4488ff'  // 颜色（蓝色，16进制）
  },

  // ===== 攻击配置 =====
  attack: {
    damage: 25,           // 基础伤害
    range: 200,           // 攻击范围（像素）
    cooldown: 400,        // 攻击间隔（毫秒）
    bulletSpeed: 300,     // 子弹速度（像素/秒）
    bulletSize: 5,        // 子弹半径
    bulletColor: '0xffff00'  // 子弹颜色（黄色）
  },

  // ===== 敌人配置 =====
  enemy: {
    baseHP: 30,              // 基础生命值
    hpGrowthPerMinute: 10,   // 每分钟生命值增长
    baseSpeed: 60,           // 基础移动速度
    speedVariation: 40,      // 速度随机浮动
    size: 12,                // 敌人半径
    color: '0xff4444',       // 敌人颜色（红色）
    damage: 10,              // 碰撞伤害
    spawnCooldown: 2000,     // 生成间隔（毫秒）
    minSpawnCooldown: 500,   // 最小生成间隔
    spawnAcceleration: 100   // 生成加速因子
  },

  // ===== 经验系统 =====
  exp: {
    baseValue: 1,            // 每个经验球基础值
    orbSize: 6,              // 经验球半径
    orbColor: '0x00ff00',    // 经验球颜色（绿色）
    pickupRange: 30,         // 拾取范围
    baseToLevelUp: 10,       // 1级升2级所需经验
    levelUpMultiplier: 1.1   // 每级经验需求倍率
  },

  // ===== 升级奖励 =====
  levelUp: {
    damageBonus: 5,          // 每级增加伤害
    cooldownReduction: 20,   // 每级减少冷却（毫秒）
    minCooldown: 200,        // 最小攻击冷却
    maxHPBonus: 50,          // 每级增加最大生命
    healAmount: 100,         // 升级回复生命值
    speedBonus: 5            // 每级增加移动速度
  },

  // ===== 游戏设置 =====
  game: {
    width: 800,              // 游戏宽度
    height: 600,             // 游戏高度
    backgroundColor: '0x2d5a27',
    initialEnemyCount: 5     // 初始敌人数量
  }
};
```

#### scenes/MainScene.js - 主场景

```javascript
// 作用：核心游戏逻辑（玩家、敌人、攻击、碰撞）

import Phaser from 'phaser';
import { gameConfig as CONFIG } from '../config/gameConfig';

export class MainScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainScene' });
  }

  create() {
    // 初始化游戏...
  }

  update(time, delta) {
    // 游戏主循环...
  }

  // ... 其他方法
}
```

#### scenes/UIScene.js - UI 场景

```javascript
// 作用：游戏内 UI 显示（血条、等级、时间）

import Phaser from 'phaser';

export class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene' });
  }

  create() {
    // 创建血条、文字等 UI 元素...
  }

  // 接收 MainScene 的数据更新 UI...
}
```

### 3.3 文件职责速查表

| 你想做什么 | 改哪个文件 |
|------------|------------|
| 调整玩家速度、伤害、血量 | `config/gameConfig.js` |
| 添加新技能、新敌人、新机制 | `scenes/MainScene.js` |
| 修改血条样式、添加新 UI 元素 | `scenes/UIScene.js` |
| 修改返回按钮、游戏说明文字 | `SurvivorGame.jsx` |
| 修改游戏画布大小、物理参数 | `config/index.js` |
| 修改外层页面背景色、布局 | `SurvivorGame.css` |

---

## 4. React 基础（游戏壳）

### 4.1 什么是 React 组件

React 组件就是一个**返回 HTML 结构的 JavaScript 函数**。

```javascript
// 最简单的 React 组件
function Hello() {
  return <h1>Hello World</h1>;
}

// 带参数的组件（props）
function Greeting({ name }) {
  return <h1>Hello, {name}!</h1>;
}

// 使用组件
<Greeting name="张三" />
// 渲染结果：<h1>Hello, 张三!</h1>
```

### 4.2 JSX 语法

JSX 是 JavaScript 的扩展语法，让你可以在 JS 中写 HTML。

```javascript
// ===== 基本语法 =====
return (
  <div className="container">    {/* class 要写成 className */}
    <h1>{title}</h1>              {/* {} 中写 JS 表达式 */}
    <p>{1 + 1}</p>                {/* 结果：2 */}
    <p>{isLogin ? '已登录' : '未登录'}</p>  {/* 三元表达式 */}
  </div>
);

// ===== 事件处理 =====
<button onClick={handleClick}>点击</button>   {/* 事件用 camelCase */}
<input onChange={handleChange} />

// ===== 条件渲染 =====
{isShow && <div>显示的内容</div>}

// ===== 列表渲染 =====
{items.map(item => (
  <li key={item.id}>{item.name}</li>
))}
```

### 4.3 React Hooks

Hooks 是 React 的核心功能，让函数组件能够管理状态和生命周期。

#### useState - 状态管理

```javascript
import { useState } from 'react';

function Counter() {
  // 声明状态：count 是值，setCount 是更新函数
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>+1</button>
    </div>
  );
}
```

#### useRef - 保存引用

```javascript
import { useRef } from 'react';

function Game() {
  // useRef 保存的值在组件重新渲染时不会丢失
  const gameRef = useRef(null);

  // 访问：gameRef.current
  gameRef.current = new Phaser.Game(config);

  return <div id="game" />;
}
```

#### useEffect - 生命周期

```javascript
import { useEffect } from 'react';

function Game() {
  useEffect(() => {
    // 组件挂载时执行（类似 componentDidMount）
    console.log('组件加载');
    const game = new Phaser.Game(config);

    // 返回的函数在组件卸载时执行（类似 componentWillUnmount）
    return () => {
      console.log('组件卸载');
      game.destroy(true);
    };
  }, []);  // 空数组表示只在挂载/卸载时执行

  return <div id="game" />;
}
```

### 4.4 SurvivorGame 组件详解

```javascript
import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { gameConfig } from './config';
import './SurvivorGame.css';

// 组件函数，接收 onBack 回调（点击返回时调用）
export const SurvivorGame = ({ onBack }) => {

  // 用 useRef 保存游戏实例，避免重新渲染时丢失
  const gameRef = useRef(null);

  // useEffect 处理生命周期
  useEffect(() => {
    // ===== 挂载时：创建 Phaser 游戏 =====
    gameRef.current = new Phaser.Game(gameConfig);

    // ===== 卸载时：销毁游戏，释放资源 =====
    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true);  // true 表示移除 Canvas
        gameRef.current = null;
      }
    };
  }, []);  // 空依赖数组，只执行一次

  // 返回 JSX 结构
  return (
    <div className="survivor-container">
      {/* 头部：返回按钮和标题 */}
      <div className="survivor-header">
        <button className="survivor-back-btn" onClick={onBack}>
          ← 返回首页
        </button>
        <h1 className="survivor-title">幸存者大作战</h1>
      </div>

      {/* 游戏容器：Phaser 会在这里创建 Canvas */}
      <div id="game-container" className="survivor-game-wrapper" />

      {/* 底部说明 */}
      <div className="survivor-instructions">
        <p>使用 WASD 或方向键移动角色</p>
        <p>自动攻击范围内的敌人</p>
      </div>
    </div>
  );
};

export default SurvivorGame;
```

### 4.5 React 与 Phaser 的关系图

```
React 组件生命周期               Phaser 游戏生命周期
─────────────────────────────────────────────────────────
组件挂载 (mount)
    │
    ├──────────────────────────▶ new Phaser.Game(config)
    │                                   │
    │                                   ├──▶ preload()
    │                                   ├──▶ create()
    │                                   └──▶ update() 循环
    │                                          │
组件存活期间                              游戏运行中
    │                                          │
组件卸载 (unmount)                             │
    │                                          │
    └──────────────────────────▶ game.destroy()
                                        │
                                        └──▶ 停止循环，释放资源
```

---

## 5. Phaser 3 基础

### 5.1 什么是 Phaser

Phaser 是一个 2D 游戏引擎，提供：

- **渲染系统**：在 Canvas 上绘制图形、图片、文字
- **物理系统**：处理碰撞、速度、重力
- **输入系统**：处理键盘、鼠标、触摸
- **音频系统**：播放背景音乐和音效
- **动画系统**：精灵动画、补间动画
- **场景系统**：管理游戏的不同状态（菜单、游戏中、结束）

### 5.2 Phaser 架构

```
┌─────────────────────────────────────────────────────────────┐
│                       Phaser.Game                            │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │                     场景管理器                          │ │
│  │                                                         │ │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐       │ │
│  │  │ BootScene   │ │ MainScene   │ │ UIScene     │       │ │
│  │  │ (启动场景)   │ │ (游戏场景)  │ │ (UI场景)    │       │ │
│  │  └─────────────┘ └─────────────┘ └─────────────┘       │ │
│  │                                                         │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │                      核心系统                           │ │
│  │                                                         │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │ │
│  │  │ 渲染系统  │ │ 物理系统  │ │ 输入系统  │ │ 音频系统  │  │ │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │ │
│  │                                                         │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐               │ │
│  │  │ 资源加载  │ │ 定时器    │ │ 动画系统  │               │ │
│  │  └──────────┘ └──────────┘ └──────────┘               │ │
│  │                                                         │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 5.3 创建 Phaser 游戏

```javascript
// 1. 引入 Phaser
import Phaser from 'phaser';

// 2. 定义场景类
class MainScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainScene' });
  }

  preload() { /* 加载资源 */ }
  create() { /* 初始化 */ }
  update() { /* 游戏循环 */ }
}

// 3. 配置游戏
const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  scene: [MainScene]
};

// 4. 创建游戏实例
const game = new Phaser.Game(config);
```

### 5.4 游戏配置详解

```javascript
const config = {
  // ===== 渲染设置 =====
  type: Phaser.AUTO,        // AUTO 自动选择 WebGL 或 Canvas
                            // Phaser.WEBGL 强制 WebGL
                            // Phaser.CANVAS 强制 Canvas

  // ===== 画布尺寸 =====
  width: 800,               // 游戏宽度（像素）
  height: 600,              // 游戏高度（像素）

  // ===== 挂载位置 =====
  parent: 'game-container', // DOM 元素的 id
                            // Phaser 会在这个元素内创建 Canvas

  // ===== 背景色 =====
  backgroundColor: '#2d5a27',  // CSS 颜色值

  // ===== 物理引擎 =====
  physics: {
    default: 'arcade',      // 默认物理引擎
                            // 'arcade' - 简单物理（推荐）
                            // 'matter' - 复杂物理
    arcade: {
      gravity: { x: 0, y: 0 },  // 重力设置
                                // { x: 0, y: 300 } 向下重力（平台游戏）
                                // { x: 0, y: 0 } 无重力（俯视角游戏）
      debug: false              // 调试模式
                                // true 显示碰撞框和速度向量
    }
  },

  // ===== 场景列表 =====
  scene: [MainScene, UIScene],  // 场景类数组
                                // 第一个是默认启动场景

  // ===== 缩放设置（可选） =====
  scale: {
    mode: Phaser.Scale.FIT,     // 适应容器
    autoCenter: Phaser.Scale.CENTER_BOTH  // 居中
  }
};
```

---

## 6. 场景生命周期

### 6.1 三大生命周期函数

```javascript
class MainScene extends Phaser.Scene {

  constructor() {
    super({ key: 'MainScene' });  // 场景唯一标识
  }

  // ========================================
  // 1. preload - 加载资源
  // ========================================
  // 时机：场景启动前，自动调用
  // 用途：加载图片、音频、JSON 等资源
  // 特点：Phaser 会等所有资源加载完才进入 create
  preload() {
    // 加载图片
    this.load.image('player', 'assets/player.png');
    this.load.image('enemy', 'assets/enemy.png');

    // 加载精灵图集（多帧动画）
    this.load.spritesheet('explosion', 'assets/explosion.png', {
      frameWidth: 64,
      frameHeight: 64
    });

    // 加载音频
    this.load.audio('bgm', 'assets/music.mp3');
    this.load.audio('shoot', 'assets/shoot.wav');

    // 加载 JSON 数据
    this.load.json('levels', 'assets/levels.json');
  }

  // ========================================
  // 2. create - 初始化
  // ========================================
  // 时机：资源加载完成后，只执行一次
  // 用途：创建游戏对象、设置初始状态、绑定事件
  create() {
    // 创建游戏对象
    this.player = this.add.sprite(400, 300, 'player');
    this.enemies = this.add.group();

    // 启用物理
    this.physics.add.existing(this.player);

    // 初始化状态
    this.score = 0;
    this.isGameOver = false;

    // 绑定键盘输入
    this.cursors = this.input.keyboard.createCursorKeys();

    // 启动其他场景
    this.scene.launch('UIScene');

    // 创建定时器
    this.time.addEvent({
      delay: 2000,
      callback: this.spawnEnemy,
      callbackScope: this,
      loop: true
    });
  }

  // ========================================
  // 3. update - 游戏循环
  // ========================================
  // 时机：每帧执行（默认 60fps，即每秒 60 次）
  // 用途：处理输入、更新位置、检测碰撞
  // 参数：
  //   time - 游戏启动至今的总毫秒数
  //   delta - 上一帧到这一帧的毫秒数（约 16.67ms）
  update(time, delta) {
    if (this.isGameOver) return;

    this.handleMovement();    // 处理移动
    this.handleAttack(time);  // 处理攻击
    this.updateEnemies();     // 更新敌人
    this.checkCollisions();   // 检测碰撞
    this.updateUI();          // 更新 UI
  }
}
```

### 6.2 生命周期时序图

```
游戏启动
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│  preload()                                                   │
│  - 加载图片、音频等资源                                       │
│  - 显示加载进度（可选）                                       │
│  - 可能需要几秒钟                                            │
└─────────────────────────────────────────────────────────────┘
    │
    │ 所有资源加载完成
    ▼
┌─────────────────────────────────────────────────────────────┐
│  create()                                                    │
│  - 创建所有游戏对象                                          │
│  - 初始化状态变量                                            │
│  - 绑定输入事件                                              │
│  - 只执行一次                                                │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│  update(time, delta)                          ◀────────┐    │
│  - 处理输入                                           │    │
│  - 更新游戏状态                                       │    │
│  - 检测碰撞                                           │    │
│  - 渲染画面                                           │    │
│                                                       │    │
│  每 16.67ms 执行一次（60fps）─────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
    │
    │ 场景切换或游戏结束
    ▼
┌─────────────────────────────────────────────────────────────┐
│  shutdown() / destroy()                                      │
│  - 清理资源                                                  │
│  - 移除事件监听                                              │
└─────────────────────────────────────────────────────────────┘
```

### 6.3 Survivor 中的实际代码

#### create() 示例

```javascript
create() {
  // 1. 初始化游戏状态
  this.level = 1;
  this.exp = 0;
  this.gameTime = 0;
  this.isGameOver = false;
  this.killCount = 0;
  this.lastAttackTime = 0;
  this.lastSpawnTime = 0;

  // 2. 从配置加载数值
  this.initFromConfig();

  // 3. 创建玩家（蓝色圆形）
  this.player = this.add.circle(
    400, 300,                           // 位置
    CONFIG.player.size,                 // 半径
    parseInt(CONFIG.player.color)       // 颜色
  );
  this.physics.add.existing(this.player);
  this.player.body.setCollideWorldBounds(true);

  // 4. 创建分组
  this.enemies = this.add.group();
  this.bullets = this.add.group();
  this.expOrbs = this.add.group();

  // 5. 初始化键盘控制
  this.cursors = this.input.keyboard.createCursorKeys();
  this.wasd = {
    W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
    A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
    S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
    D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D)
  };

  // 6. 启动 UI 场景（并行运行）
  this.scene.launch('UIScene');

  // 7. 生成初始敌人
  for (let i = 0; i < CONFIG.game.initialEnemyCount; i++) {
    this.spawnEnemy();
  }
}
```

#### update() 示例

```javascript
update(time, delta) {
  // 游戏结束就不更新
  if (this.isGameOver) return;

  // 累计游戏时间
  this.gameTime += delta;

  // 每帧执行的操作（按顺序）
  this.handlePlayerMovement();  // 1. 处理玩家移动
  this.handleAutoAttack(time);  // 2. 自动攻击
  this.handleEnemySpawn(time);  // 3. 生成新敌人
  this.updateEnemies();         // 4. 敌人追踪玩家
  this.checkCollisions();       // 5. 碰撞检测
  this.updateUI();              // 6. 更新 UI
}
```

### 6.4 常见误区

| 错误做法 | 正确做法 | 原因 |
|----------|----------|------|
| 在 update 中创建对象 | 在 create 中创建 | update 每秒执行 60 次，会产生大量对象 |
| 在 update 中加载资源 | 在 preload 中加载 | 加载是异步的，会导致资源缺失 |
| 在 preload 中创建对象 | 在 create 中创建 | 资源还没加载完 |
| 直接修改对象位置 | 使用 velocity | 直接修改会跳过物理计算 |

---

## 7. 多场景协作

### 7.1 为什么要多场景

```
单场景的问题：
- 代码都堆在一个文件，难以维护
- UI 更新和游戏逻辑混在一起
- 难以实现复杂的游戏状态切换

多场景的好处：
- 职责分离，代码清晰
- UI 独立更新，性能更好
- 容易实现菜单、暂停、结束等状态
```

### 7.2 Survivor 的场景设计

```
┌─────────────────────────────────────────────────────────────┐
│                      Phaser.Game                             │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │                      场景管理器                         │ │
│  │                                                         │ │
│  │  ┌─────────────────────┐  ┌─────────────────────────┐  │ │
│  │  │     MainScene       │  │       UIScene           │  │ │
│  │  │                     │  │                         │  │ │
│  │  │  - 玩家控制         │  │  - 血条显示             │  │ │
│  │  │  - 敌人生成与AI     │  │  - 等级显示             │  │ │
│  │  │  - 子弹发射         │  │  - 经验条               │  │ │
│  │  │  - 碰撞检测         │  │  - 时间显示             │  │ │
│  │  │  - 经验与升级       │  │  - 击杀数               │  │ │
│  │  │  - 游戏结束判定     │  │                         │  │ │
│  │  │                     │  │                         │  │ │
│  │  └──────────┬──────────┘  └────────────▲────────────┘  │ │
│  │             │                          │               │ │
│  │             │      事件通信             │               │ │
│  │             └──────────────────────────┘               │ │
│  │                                                         │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘

MainScene 和 UIScene 同时运行（并行场景）
MainScene 通过事件把数据发给 UIScene
```

### 7.3 场景管理 API

```javascript
// ===== 启动场景（并行运行） =====
// 当前场景继续运行，同时启动另一个场景
this.scene.launch('UIScene');

// ===== 切换场景 =====
// 停止当前场景，启动新场景
this.scene.start('GameOverScene');

// 带参数切换
this.scene.start('GameOverScene', { score: 100, level: 5 });

// 在新场景中接收参数
create(data) {
  console.log(data.score);  // 100
  console.log(data.level);  // 5
}

// ===== 暂停/恢复场景 =====
this.scene.pause('MainScene');   // 暂停（update 停止执行）
this.scene.resume('MainScene');  // 恢复

// ===== 停止场景 =====
this.scene.stop('UIScene');  // 完全停止并销毁

// ===== 重启场景 =====
this.scene.restart();  // 重新执行 create()

// ===== 获取其他场景实例 =====
const uiScene = this.scene.get('UIScene');
uiScene.someMethod();  // 调用其方法
```

### 7.4 场景间通信

#### 方式 1：事件通信（推荐）

```javascript
// ===== MainScene.js - 发送事件 =====
updateUI() {
  // 发送 updateUI 事件，携带数据
  this.events.emit('updateUI', {
    hp: this.playerHP,
    maxHP: this.maxHP,
    level: this.level,
    exp: this.exp,
    expToNext: this.expToNext,
    time: Math.floor(this.gameTime / 1000),
    kills: this.killCount
  });
}

// ===== UIScene.js - 接收事件 =====
create() {
  // 创建 UI 元素...

  // 获取 MainScene 实例
  const mainScene = this.scene.get('MainScene');

  // 监听 updateUI 事件
  mainScene.events.on('updateUI', this.onUpdateUI, this);
}

onUpdateUI(data) {
  // 更新 UI 显示
  this.hpText.setText(`HP: ${Math.ceil(data.hp)}/${data.maxHP}`);
  this.levelText.setText(`Lv.${data.level}`);
  this.updateHPBar(data.hp, data.maxHP);
  this.updateExpBar(data.exp, data.expToNext);

  // 格式化时间
  const minutes = Math.floor(data.time / 60);
  const seconds = data.time % 60;
  this.timeText.setText(
    `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  );
}
```

#### 方式 2：直接调用（简单场景）

```javascript
// MainScene 直接调用 UIScene 的方法
const uiScene = this.scene.get('UIScene');
uiScene.showGameOver(this.score);

// 或者直接修改属性
uiScene.scoreText.setText(`Score: ${this.score}`);
```

### 7.5 常见场景模式

```javascript
// ===== 模式 1：菜单 → 游戏 → 结束 =====
// MenuScene
this.scene.start('MainScene');

// MainScene
if (this.playerHP <= 0) {
  this.scene.start('GameOverScene', { score: this.score });
}

// GameOverScene
this.scene.start('MenuScene');  // 返回菜单


// ===== 模式 2：游戏 + UI 并行 =====
// MainScene
create() {
  this.scene.launch('UIScene');  // 启动 UI 层
}


// ===== 模式 3：暂停菜单 =====
// MainScene
this.input.keyboard.on('keydown-ESC', () => {
  this.scene.pause();
  this.scene.launch('PauseScene');
});

// PauseScene
resumeGame() {
  this.scene.stop();
  this.scene.resume('MainScene');
}
```

---

## 8. JavaScript 核心语法

> 有后端基础的话，这部分可以快速浏览，重点关注与其他语言的差异

### 8.1 变量声明

```javascript
// ===== const - 常量（推荐优先使用） =====
const MAX_HEALTH = 100;     // 不能重新赋值
const config = { a: 1 };    // 对象本身不能改，但属性可以改
config.a = 2;               // OK
// config = {};             // 错误！

// ===== let - 变量 =====
let score = 0;
score = 100;                // OK

// ===== var - 旧语法（不推荐） =====
// 存在变量提升等问题，不要使用
```

### 8.2 箭头函数

```javascript
// 传统函数
function add(a, b) {
  return a + b;
}

// 箭头函数（推荐）
const add = (a, b) => a + b;

// 多行箭头函数
const calculate = (a, b) => {
  const sum = a + b;
  return sum * 2;
};

// 在游戏代码中的应用
this.enemies.getChildren().forEach((enemy) => {
  enemy.x += 1;
});

// 箭头函数的 this 绑定
// 传统函数的 this 会变，箭头函数的 this 保持外层
this.time.delayedCall(1000, () => {
  this.player.x = 0;  // this 正确指向场景
});
```

### 8.3 模板字符串

```javascript
const name = '张三';
const score = 100;

// 传统拼接
const msg1 = 'Hello, ' + name + '! Score: ' + score;

// 模板字符串（推荐）
const msg2 = `Hello, ${name}! Score: ${score}`;

// 支持表达式
const msg3 = `HP: ${hp}/${maxHP} (${Math.round(hp/maxHP*100)}%)`;

// 支持多行
const multiLine = `
  第一行
  第二行
  第三行
`;
```

### 8.4 解构赋值

```javascript
// ===== 对象解构 =====
const player = { x: 100, y: 200, hp: 100 };

// 传统方式
const x = player.x;
const y = player.y;

// 解构方式
const { x, y, hp } = player;

// 重命名
const { x: playerX, y: playerY } = player;

// 默认值
const { speed = 100 } = player;  // player 没有 speed，使用默认值

// ===== 数组解构 =====
const [first, second] = [1, 2, 3];
console.log(first);   // 1
console.log(second);  // 2

// ===== 函数参数解构 =====
function showPlayer({ x, y, hp }) {
  console.log(x, y, hp);
}
showPlayer(player);
```

### 8.5 类（Class）

```javascript
// ===== 定义类 =====
class Player {
  // 构造函数
  constructor(name, hp) {
    this.name = name;
    this.hp = hp;
    this.maxHP = hp;
  }

  // 方法
  takeDamage(damage) {
    this.hp -= damage;
    if (this.hp <= 0) {
      this.die();
    }
  }

  heal(amount) {
    this.hp = Math.min(this.hp + amount, this.maxHP);
  }

  die() {
    console.log(`${this.name} 死亡`);
  }
}

// 使用类
const player = new Player('英雄', 100);
player.takeDamage(30);

// ===== 继承 =====
class MainScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainScene' });  // 调用父类构造函数
  }

  // 重写父类方法
  create() {
    // ...
  }
}
```

### 8.6 模块系统

```javascript
// ===== 导出 =====

// 命名导出（可以有多个）
export const gameConfig = { ... };
export function helper() { ... }
export class MainScene { ... }

// 默认导出（只能有一个）
export default MainScene;

// ===== 导入 =====

// 导入命名导出
import { gameConfig, helper } from './config';

// 导入默认导出
import MainScene from './MainScene';

// 导入全部并命名
import * as Config from './config';
console.log(Config.gameConfig);

// 导入第三方库
import Phaser from 'phaser';
```

### 8.7 数组方法

```javascript
const enemies = [
  { id: 1, hp: 100 },
  { id: 2, hp: 50 },
  { id: 3, hp: 0 }
];

// ===== forEach - 遍历 =====
enemies.forEach(enemy => {
  console.log(enemy.hp);
});

// ===== map - 转换 =====
const hps = enemies.map(enemy => enemy.hp);
// [100, 50, 0]

// ===== filter - 过滤 =====
const alive = enemies.filter(enemy => enemy.hp > 0);
// [{ id: 1, hp: 100 }, { id: 2, hp: 50 }]

// ===== find - 查找单个 =====
const target = enemies.find(enemy => enemy.id === 2);
// { id: 2, hp: 50 }

// ===== some - 是否存在 =====
const hasAlive = enemies.some(enemy => enemy.hp > 0);
// true

// ===== every - 是否全部满足 =====
const allAlive = enemies.every(enemy => enemy.hp > 0);
// false

// ===== reduce - 累加 =====
const totalHP = enemies.reduce((sum, enemy) => sum + enemy.hp, 0);
// 150
```

### 8.8 常用技巧

```javascript
// ===== 可选链 ?.  =====
// 避免 Cannot read property of undefined
const hp = player?.stats?.hp;  // 如果中间有 undefined，返回 undefined

// ===== 空值合并 ?? =====
const name = player.name ?? '未知';  // 只有 null/undefined 时使用默认值

// ===== 逻辑或 || =====
const name = player.name || '未知';  // 0、''、false 也会使用默认值

// ===== 短路求值 =====
isAlive && player.update();     // isAlive 为 true 才执行
isAlive || console.log('死亡'); // isAlive 为 false 才执行

// ===== 对象展开 =====
const defaults = { speed: 100, hp: 100 };
const player = { ...defaults, hp: 200 };  // { speed: 100, hp: 200 }

// ===== 数组展开 =====
const arr1 = [1, 2];
const arr2 = [...arr1, 3, 4];  // [1, 2, 3, 4]
```

---

## 9. 术语表

### 9.1 Phaser 核心术语

| 术语 | 英文 | 含义 | 示例 |
|------|------|------|------|
| 游戏 | Game | Phaser 实例，整个游戏的容器 | `new Phaser.Game(config)` |
| 场景 | Scene | 游戏的一个独立状态 | MainScene、UIScene、MenuScene |
| 游戏对象 | GameObject | 场景中的可见元素 | 精灵、图形、文字 |
| 精灵 | Sprite | 可以播放动画的图片对象 | 玩家、敌人、NPC |
| 图片 | Image | 静态图片对象 | 背景、装饰物 |
| 图形 | Graphics | 动态绘制的形状 | 血条、进度条 |
| 文字 | Text | 显示文本的对象 | 分数、提示信息 |
| 分组 | Group | 管理同类对象的容器 | enemies 组、bullets 组 |

### 9.2 物理系统术语

| 术语 | 英文 | 含义 | 代码示例 |
|------|------|------|----------|
| 物理体 | Body | 对象的物理属性 | `sprite.body` |
| 速度 | Velocity | 移动速度和方向 | `body.setVelocity(100, 0)` |
| 重力 | Gravity | 持续的加速度 | `gravity: { y: 300 }` |
| 碰撞 | Collision | 两个物体接触 | `physics.add.collider()` |
| 重叠 | Overlap | 两个物体重叠（穿透） | `physics.add.overlap()` |
| 弹跳 | Bounce | 碰撞后的反弹系数 | `body.setBounce(0.5)` |
| 世界边界 | World Bounds | 游戏世界的边界 | `setCollideWorldBounds(true)` |

### 9.3 输入系统术语

| 术语 | 英文 | 含义 | 代码示例 |
|------|------|------|----------|
| 光标键 | Cursor Keys | 方向键 | `createCursorKeys()` |
| 指针 | Pointer | 鼠标/触摸点 | `input.activePointer` |
| 按下 | isDown | 按键是否按下 | `cursors.left.isDown` |
| 刚按下 | justDown | 是否刚刚按下 | `Phaser.Input.Keyboard.JustDown(key)` |

### 9.4 动画术语

| 术语 | 英文 | 含义 | 用途 |
|------|------|------|------|
| 精灵图集 | Sprite Sheet | 包含多帧的图片 | 角色行走动画 |
| 帧动画 | Animation | 连续播放的帧 | 爆炸效果 |
| 补间动画 | Tween | 属性渐变动画 | 淡入淡出、缩放 |
| 缓动函数 | Easing | 动画的速度曲线 | 弹性、反弹效果 |

### 9.5 场景术语

| 术语 | 英文 | 含义 | 代码示例 |
|------|------|------|----------|
| 启动 | Launch | 并行启动场景 | `scene.launch('UI')` |
| 切换 | Start | 切换到新场景 | `scene.start('Menu')` |
| 暂停 | Pause | 暂停场景更新 | `scene.pause()` |
| 恢复 | Resume | 恢复场景更新 | `scene.resume()` |
| 停止 | Stop | 停止并销毁场景 | `scene.stop()` |
| 重启 | Restart | 重新初始化场景 | `scene.restart()` |

---

## 10. 与 AI 沟通技巧

### 10.1 描述需求的基本原则

```
1. 说明位置：告诉 AI 代码在哪个文件、哪个函数
2. 说明现状：当前代码是什么样的
3. 说明期望：你想要什么效果
4. 使用术语：用 Phaser 的专业术语描述
```

### 10.2 错误示范 ❌

```
"让敌人动起来"
"加个技能"
"做个血条"
"游戏有 bug"
```

问题：太模糊，AI 不知道你要什么效果，可能给出完全不相关的答案

### 10.3 正确示范 ✅

```markdown
需求：让敌人追踪玩家

位置：web/src/games/survivor/scenes/MainScene.js
函数：updateEnemies()

当前：敌人不会移动

期望：
1. 遍历 enemies 分组的所有敌人
2. 用 Phaser.Math.Angle.Between 计算敌人到玩家的角度
3. 用 body.setVelocity 设置敌人速度，方向指向玩家
4. 速度值从 config/gameConfig.js 的 enemy.baseSpeed 读取
```

### 10.4 需求模板

```markdown
## 需求
[一句话描述要做什么]

## 当前状态
- 文件：[文件路径]
- 函数：[函数名]
- 现有逻辑：[简述]

## 期望效果
[详细描述，最好分步骤]

## 技术约束
- 使用 Phaser 3 的 [具体 API]
- 配置参数放到 gameConfig.js
- 在 [create/update/其他位置] 实现
```

### 10.5 常见需求的描述方式

#### 添加新功能

```markdown
## 需求
玩家受伤后有 1 秒无敌时间

## 当前状态
- 文件：scenes/MainScene.js
- 函数：takeDamage()、checkCollisions()
- 现有逻辑：碰到敌人就扣血，没有无敌判断

## 期望效果
1. 玩家受伤后，设置 isInvincible = true
2. 1 秒内再碰到敌人不扣血
3. 无敌期间玩家闪烁（用 setAlpha 实现）
4. 1 秒后 isInvincible = false，停止闪烁

## 技术约束
- 无敌时长配置到 gameConfig.js 的 player.invincibleTime
- 用 this.time.delayedCall 控制无敌结束
- 用 this.tweens.add 实现闪烁效果
```

#### 修复 Bug

```markdown
## 问题
敌人有时会卡在屏幕边缘不动

## 复现步骤
1. 玩家移动到屏幕左边缘
2. 等待敌人从左边生成
3. 敌人会卡在 x=0 的位置

## 当前代码
- 文件：scenes/MainScene.js
- 函数：spawnEnemy()、updateEnemies()

## 我的猜测
可能是 setCollideWorldBounds(true) 导致的
敌人从屏幕外生成时被边界挡住了

## 期望
敌人从屏幕外生成，能够正常进入屏幕追踪玩家
```

#### 优化性能

```markdown
## 问题
游戏玩 2 分钟后开始卡顿

## 观察到的现象
- 开局流畅，60 FPS
- 2 分钟后掉到 30 FPS
- 敌人数量持续增加

## 当前代码
- 敌人击杀后在 onEnemyKilled() 中 destroy
- 经验球在 checkCollisions() 中 destroy

## 需要帮助
1. 排查是否有对象没被正确销毁
2. 碰撞检测是否可以优化（目前是双重 forEach）
3. 是否需要限制同屏敌人数量
```

---

## 11. 练习任务

### 11.1 基础练习（验证理解）

| 序号 | 任务 | 验证方式 |
|------|------|----------|
| 1 | 找到玩家速度配置 | 打开 `config/gameConfig.js`，找到 `player.speed: 200` |
| 2 | 把速度改成 400 | 修改数值，运行游戏，玩家移动明显变快 |
| 3 | 找到敌人生成逻辑 | 打开 `scenes/MainScene.js`，找到 `spawnEnemy()` 函数 |
| 4 | 找到碰撞检测逻辑 | 同上，找到 `checkCollisions()` 函数 |
| 5 | 开启物理调试 | 修改 `config/index.js` 的 `debug: true`，能看到碰撞框 |

### 11.2 进阶练习（动手修改）

| 序号 | 任务 | 提示 |
|------|------|------|
| 1 | 把玩家颜色改成红色 | 修改 `gameConfig.js` 的 `player.color` |
| 2 | 增加初始敌人数量到 10 | 修改 `gameConfig.js` 的 `game.initialEnemyCount` |
| 3 | 让子弹变大 | 修改 `gameConfig.js` 的 `attack.bulletSize` |
| 4 | 关闭玩家边界碰撞 | 在 `MainScene.js` 的 `create` 中找到 `setCollideWorldBounds`，改成 `false` |

### 11.3 完成后检验

你应该能回答以下问题：

1. **改数值去哪个文件？**
   - 答：`config/gameConfig.js`

2. **改游戏逻辑去哪个文件？**
   - 答：`scenes/MainScene.js`

3. **游戏每帧执行的是哪个函数？**
   - 答：`update(time, delta)`

4. **场景之间怎么通信？**
   - 答：通过 `this.events.emit()` 发送事件，`events.on()` 接收

5. **React 和 Phaser 是什么关系？**
   - 答：React 是壳，负责创建 div 容器；Phaser 在容器里独立运行游戏

6. **preload、create、update 分别做什么？**
   - 答：preload 加载资源，create 初始化，update 每帧循环执行

---

## 12. 开发规范

### 12.1 核心原则：代码解耦

> **修改业务逻辑时，最好只需要改一个文件**

这是最重要的开发规范。解耦的代码更容易维护、测试和让 AI 理解。

### 12.2 Survivor 项目的解耦设计

```
需求变更                          只需修改的文件
───────────────────────────────────────────────────────────
调整玩家速度/伤害/血量     →     config/gameConfig.js
添加新敌人类型             →     scenes/MainScene.js
修改血条样式               →     scenes/UIScene.js
修改游戏外层 UI            →     SurvivorGame.jsx
修改页面样式               →     SurvivorGame.css
修改物理引擎参数           →     config/index.js
```

### 12.3 解耦的关键技巧

#### 技巧 1：配置与逻辑分离

```javascript
// ❌ 错误：数值硬编码在逻辑中
this.player.speed = 200;
this.enemy.hp = 30;

// ✅ 正确：数值放配置文件
// config/gameConfig.js
export const gameConfig = {
  player: { speed: 200 },
  enemy: { hp: 30 }
};

// scenes/MainScene.js
import { gameConfig as CONFIG } from '../config/gameConfig';
this.player.speed = CONFIG.player.speed;
```

**好处**：调整数值不用看逻辑代码，直接改配置文件。

#### 技巧 2：职责单一

```
每个文件只做一件事：

config/gameConfig.js    - 只存数值
config/index.js         - 只配置引擎
scenes/MainScene.js     - 只处理游戏逻辑
scenes/UIScene.js       - 只处理 UI 显示
SurvivorGame.jsx        - 只管生命周期
```

**判断标准**：如果一个文件的修改原因超过一种，考虑拆分。

#### 技巧 3：通过事件通信，不直接引用

```javascript
// ❌ 错误：MainScene 直接操作 UIScene
const uiScene = this.scene.get('UIScene');
uiScene.hpText.setText(`HP: ${hp}`);
uiScene.hpBar.clear();
uiScene.hpBar.fillRect(...);

// ✅ 正确：通过事件传递数据
// MainScene.js
this.events.emit('updateUI', { hp, maxHP, level });

// UIScene.js
mainScene.events.on('updateUI', (data) => {
  this.updateHPBar(data.hp, data.maxHP);
});
```

**好处**：两个场景互不依赖，可以独立修改。

#### 技巧 4：抽取可复用函数

```javascript
// ❌ 错误：重复代码
const enemy1 = this.add.circle(x1, y1, 12, 0xff4444);
this.physics.add.existing(enemy1);
enemy1.hp = 30;
enemy1.speed = 60;

const enemy2 = this.add.circle(x2, y2, 12, 0xff4444);
this.physics.add.existing(enemy2);
enemy2.hp = 30;
enemy2.speed = 60;

// ✅ 正确：抽取函数
spawnEnemy(x, y) {
  const enemy = this.add.circle(x, y, CONFIG.enemy.size, parseInt(CONFIG.enemy.color));
  this.physics.add.existing(enemy);
  enemy.hp = CONFIG.enemy.baseHP;
  enemy.speed = CONFIG.enemy.baseSpeed;
  return enemy;
}
```

### 12.4 解耦检查清单

在提交代码前，问自己这些问题：

| 检查项 | 如果"否"，需要重构 |
|--------|-------------------|
| 修改数值是否只需改 gameConfig.js？ | 把硬编码的数值移到配置 |
| 修改 UI 是否不用动游戏逻辑？ | 用事件通信代替直接引用 |
| 每个函数是否只做一件事？ | 拆分成多个小函数 |
| 新增功能是否不用改已有代码？ | 考虑用扩展而非修改 |

### 12.5 类比 Python

```python
# Python 中的解耦思想是一样的

# ❌ 硬编码
class Player:
    def __init__(self):
        self.speed = 200  # 魔法数字

# ✅ 配置分离
# config.py
PLAYER_SPEED = 200

# player.py
from config import PLAYER_SPEED
class Player:
    def __init__(self):
        self.speed = PLAYER_SPEED
```

### 12.6 AI 友好

解耦的代码对 AI 更友好：

```markdown
# 当你对 AI 说：

"把玩家速度改成 300"
→ AI 只需要改 gameConfig.js 一个地方

"添加一个新的敌人类型"
→ AI 只需要在 MainScene.js 添加代码，不影响其他文件

"血量低于 20% 时血条闪烁"
→ AI 只需要改 UIScene.js，不用碰游戏逻辑
```

---

## 版本记录

| 版本 | 日期 | 说明 |
|------|------|------|
| 1.0.0 | 2025-01-30 | 初始版本 |
