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

## 已知问题及解决方案

### 问题1：游戏加载时全屏闪烁

**现象**：页面刚加载时，游戏会短暂全屏显示，然后立刻恢复到正常的 9:16 比例。

**原因**：Phaser 游戏初始化时（`core.js:41`）：
```javascript
game = new Phaser.Game('100', '100', Phaser.AUTO, 'game');
```
`'100', '100'` 表示游戏初始为 100% 宽度和 100% 高度（全屏）。然后 `resize()` 函数才会将其调整为正确的 9:16 比例。

时序问题：
1. Phaser 创建 canvas，初始尺寸 = 全屏
2. 浏览器渲染这个全屏 canvas（用户看到全屏）
3. `resize()` 执行，调整为正确比例

**解决方案**：

1. **index.html** - 初始隐藏游戏容器：
```html
<style>
    #game {
        visibility: hidden;
    }
    #game.ready {
        visibility: visible;
    }
</style>
```

2. **js/core.js** - 在 `resize()` 函数末尾添加（检查 canvas 尺寸稳定后显示）：
```javascript
// 布局完成后显示游戏容器（检查 canvas 尺寸已稳定）
var gameContainer = document.getElementById('game');
var canvas = gameContainer ? gameContainer.querySelector('canvas') : null;
if (gameContainer && canvas && !gameContainer.classList.contains('ready')) {
    var canvasWidth = canvas.getBoundingClientRect().width;
    // 只有当 canvas 宽度小于视口宽度的 95% 时才显示（说明布局已完成）
    if (canvasWidth < window.innerWidth * 0.95) {
        gameContainer.classList.add('ready');
    }
}
```

---

### 问题2：广告位宽度闪烁

**现象**：页面加载时，广告横幅的宽度会和浏览器宽度一样，然后立刻缩小为和游戏宽度一致。

**原因**：广告组件使用 `position: fixed` 定位，并根据游戏 canvas 的尺寸计算自身位置和缩放比例。在 canvas 尺寸稳定之前，`updatePosition()` 方法计算出错误的尺寸。

**解决方案**：

**components/ad-banner.js** - 在 `updatePosition()` 方法中添加尺寸检查：
```javascript
updatePosition() {
    if (!this.element) return;

    var canvas = document.querySelector('#game canvas') || document.querySelector('canvas');
    if (!canvas) return;

    var canvasRect = canvas.getBoundingClientRect();

    // 检查 canvas 尺寸是否稳定（宽度应该小于视口宽度，说明布局已完成）
    // 如果 canvas 宽度等于或接近视口宽度，说明布局还没完成，不显示广告
    if (canvasRect.width >= window.innerWidth * 0.95) {
        this.element.style.visibility = 'hidden';
        return;
    }

    // ... 后续计算位置和缩放的代码 ...

    // 定位完成后显示广告
    this.element.style.visibility = 'visible';
}
```

同时在 `render()` 方法中初始隐藏广告：
```javascript
wrapper.style.visibility = 'hidden';
```

---

### 解决方案原理总结

两个问题的根本原因相同：**Phaser 游戏使用 100% 尺寸初始化，然后通过 JS 调整为正确比例，导致初始渲染时出现闪烁**。

统一的解决思路：
1. 初始隐藏元素（`visibility: hidden`）
2. 检测 canvas 宽度是否小于视口宽度的 95%（说明布局已完成）
3. 条件满足后显示元素（`visibility: visible` 或添加 `.ready` 类）

使用 `visibility` 而不是 `display: none` 的原因：
- `visibility: hidden` 保留元素的布局空间，不影响 Phaser 的尺寸计算
- `display: none` 会导致元素尺寸为 0，可能影响游戏初始化

---

### 修改3：教程提示优化（方向键改为滑动手势）

**需求**：将第一关教程中的方向键按钮（上下左右箭头）改为滑动手势提示（小手+箭头动画）。

**修改文件**：`js/screens_windows_buttons.js`

**修改内容**：

1. **禁用方向键按钮创建**（约第 2048-2053 行）：
```javascript
// 教程方向键按钮已禁用
// for (var i = 0; i < arrowsControlData.length; i++) {
//     var d = arrowsControlData[i];
//     var a = game.add.sprite(d.x, d.y, 'texture_atlas', 'tutorial/arrow_' + d.name);
//     groupArrowsControl.add(a);
//     a.anchor.setTo(0.5);
// }
```

2. **桌面端也显示滑动提示**（约第 2062-2077 行）：
```javascript
tutorial.do = function(action, data) {
    if (action == 'start') {
        arrowLine.visible = true;
        self.app.level.field.setChildIndex(arrowLine, 1);

        // 桌面端和移动端都显示滑动提示（小手+箭头）
        swipeHelp.root.visible = true;
        self.app.level.field.bringToTop(swipeHelp.root);
        // 位置上移到猫的位置（y: 620 -> 420）
        swipeHelp.play('right', 300, 420);

        tutorial.isSwipeShow = true;
        self.app.level.field.cat.addOnMoveListener(tutorial.onCatMoveListener, self);
    }
    // ...
};
```

3. **缩小滑动手势动画到 2/3**（约第 1864 行）：
```javascript
swipe.root.alpha = 0;
// 缩小到 2/3
swipe.root.scale.setTo(0.67, 0.67);
```

**效果**：
- 第一关教程不再显示方向键按钮
- 改为显示小手向右滑动的动画提示
- 小手大小为原来的 2/3
- 小手位置在猫的右侧

## 许可证

本游戏仅供学习和内部使用。
