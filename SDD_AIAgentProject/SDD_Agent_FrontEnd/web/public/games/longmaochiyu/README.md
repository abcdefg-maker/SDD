# 龙猫吃鱼 (Longcat Journey)

一款基于 Phaser 引擎的休闲益智 H5 小游戏。

## 游戏简介

爱吃鱼的龙猫怎么才能吃掉小鱼呢？重重关卡等你解密，快来玩一把！

## 目录结构

```
longmaochiyu/
├── index.html              # 游戏入口
├── README.md               # 说明文档
├── js/                     # 游戏脚本
│   ├── phaser.min.js       # Phaser 2.x 游戏引擎
│   ├── boot.js             # 启动配置
│   ├── load.js             # 资源加载
│   ├── app.js              # 游戏主应用
│   ├── core.js             # 核心逻辑
│   ├── cat.js              # 龙猫角色
│   ├── tummy.js            # 龙猫肚子（吃鱼逻辑）
│   ├── field_objects.js    # 场景物体
│   ├── screens_windows_buttons.js  # UI 界面和按钮
│   ├── editor.js           # 关卡编辑器
│   ├── util.js             # 工具函数
│   ├── api.js              # API 接口
│   ├── game.js             # 游戏配置
│   └── developer.js        # 开发者工具
├── libs/                   # 第三方库
│   ├── jquery.min.js       # jQuery
│   └── jweixin-1.2.0.js    # 微信 JS-SDK（分享功能）
├── assets/                 # 游戏资源
│   ├── atlas.png           # 精灵图集
│   ├── atlas.xml           # 精灵图集配置
│   ├── background_main.png # 主背景
│   ├── logo.png            # 游戏 Logo
│   ├── levels.json         # 关卡数据（所有关卡配置）
│   ├── help_rotate.png     # 旋转提示图
│   ├── help_use_chrome.png # 浏览器提示图
│   ├── audio/              # 音效文件
│   └── preloader/          # 加载界面资源
└── images/                 # 其他图片
    └── icon.jpg            # 游戏图标
```

## 技术栈

| 技术 | 版本 | 说明 |
|------|------|------|
| Phaser | 2.x | HTML5 游戏引擎 |
| jQuery | 1.x | DOM 操作 |
| 微信 JS-SDK | 1.2.0 | 微信分享（可选） |

## 快速开始

### 本地运行

```bash
# 方法1: Python 简易服务器
cd longmaochiyu
python -m http.server 8080

# 方法2: Node.js
npx serve .

# 方法3: PHP
php -S localhost:8080
```

访问 http://localhost:8080/index.html

### 嵌入到其他项目

1. 将整个 `longmaochiyu/` 目录拷贝到项目的静态资源目录
2. 使用 iframe 嵌入：

```html
<iframe
  src="/games/longmaochiyu/index.html"
  width="100%"
  height="100%"
  frameBorder="0"
  allowFullScreen
></iframe>
```

## 自包含说明

本游戏目录是**完全自包含**的，无需外部依赖：

- 所有 JS 库（Phaser、jQuery）已内置
- 所有图片、音效资源已内置
- 关卡数据（levels.json）已内置
- 微信分享 API 调用失败不影响游戏运行

## 定制修改

### 隐藏/显示 UI 按钮

编辑 `js/screens_windows_buttons.js`，找到按钮创建代码后添加 `alpha = 0` 隐藏：

```javascript
// 隐藏更多游戏按钮
this.buttonMoreGames.alpha = 0;

// 隐藏信息按钮
this.buttonCredits.alpha = 0;

// 隐藏声音按钮
this.buttonAudio.alpha = 0;
```

### 修改关卡

编辑 `assets/levels.json` 文件，包含所有关卡的配置数据。

### 替换资源

- 精灵图：替换 `assets/atlas.png` 和 `assets/atlas.xml`
- 背景：替换 `assets/background_main.png`
- Logo：替换 `assets/logo.png`
- 音效：替换 `assets/audio/` 目录下的文件

## 游戏截图

```
┌─────────────────────────────┐
│      LONGCAT JOURNEY        │
│           🐱                │
│                             │
│          ▶️ Play            │
│                             │
│    ℹ️      🎮      🔊       │
└─────────────────────────────┘
```

## 浏览器兼容性

| 浏览器 | 支持 |
|--------|------|
| Chrome | ✅ |
| Safari | ✅ |
| Firefox | ✅ |
| Edge | ✅ |
| 微信内置浏览器 | ✅ |
| IE | ❌ |

## 许可证

本游戏仅供学习和内部使用。
