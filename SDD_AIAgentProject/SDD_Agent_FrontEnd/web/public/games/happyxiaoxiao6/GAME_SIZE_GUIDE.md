# 游戏尺寸配置说明

## 📐 当前游戏尺寸

### 游戏窗口尺寸
- **宽度**: 320px
- **高度**: 416px
- **配置位置**: game.min.js 第 443-444 行

```javascript
g.width = g.width || 320;   // 游戏窗口宽度
g.height = g.height || 416; // 游戏窗口高度
```

### 游戏区域（方块区域）尺寸
- **宽度**: 306px
- **高度**: 306px
- **配置位置**: game.min.js 第 1066 行

```javascript
"root.main.logic:Logic": "left: 50%; top: 40px; width: 306px; height: 306px; margin-left: -153px;"
```

---

## 🎮 游戏布局结构

```
┌────────────────────────────┐  ← 320px 宽
│       游戏标题区域          │
│     (title.png)            │  40px 高
├────────────────────────────┤
│    顶部信息栏              │
│  等级 | 时间 | 分数        │  54px 高
├────────────────────────────┤
│                            │
│    游戏方块区域            │  306px × 306px
│    (9×9 格子)             │
│                            │
├────────────────────────────┤
│    底部按钮区域            │
│  [成就] [菜单]            │  108px 高
└────────────────────────────┘
      ↑ 总高度 416px
```

---

## 📏 详细尺寸配置

### 1. 游戏窗口 (320×416)
**位置**: game.min.js 第 443-444 行

这是游戏的整体窗口大小，包含所有UI元素。

**修改示例**:
```javascript
// 原配置
g.width = g.width || 320;
g.height = g.height || 416;

// 修改为更大的窗口 (480×624)
g.width = g.width || 480;
g.height = g.height || 624;
```

---

### 2. 游戏方块区域 (306×306)
**位置**: game.min.js 第 1066 行

这是实际玩游戏的方块区域。

**当前配置**:
```javascript
"root.main.logic:Logic": "left: 50%; top: 40px; width: 306px; height: 306px; margin-left: -153px;"
```

**参数说明**:
- `width: 306px` - 方块区域宽度
- `height: 306px` - 方块区域高度
- `top: 40px` - 距离顶部的距离
- `margin-left: -153px` - 居中偏移（= 宽度 ÷ 2）

**修改示例**:
```javascript
// 放大方块区域到 400×400
"root.main.logic:Logic": "left: 50%; top: 40px; width: 400px; height: 400px; margin-left: -200px;"
//                                                  ↑           ↑              ↑ 改为 -200px
```

---

### 3. 主菜单背景 (320×320)
**位置**: game.min.js 第 118 行（已注释）

```javascript
// -webkit-background-size: 320px 320px !important;
```

这是原来加载界面的背景尺寸。

---

### 4. 各UI元素尺寸

#### 顶部信息栏 (第 1052-1054 行)
```javascript
// 信息条背景
"root.main.infotip:Unknown": "width: 100%; height: 54px;"

// 时钟显示
"root.main.clock:Clock": "width: 100px; margin-left: -50px;"

// 等级显示
"root.main.level:Level": "width: 110px; margin-left: -160px;"

// 分数显示
"root.main.score:Score": "width: 110px; margin-left: 50px;"
```

#### 底部操作区 (第 1059 行)
```javascript
"root.main.operate:Unknown": "width: 100%; height: 108px;"
```

#### 按钮尺寸 (通用)
```javascript
width: 140px;   // 按钮宽度
height: 55px;   // 按钮高度
```

---

## 🔧 如何调整游戏尺寸

### 方案一：等比例放大（推荐）

如果要将游戏放大 1.5 倍：

1. **修改游戏窗口** (第 443-444 行)
```javascript
g.width = g.width || 480;    // 320 × 1.5 = 480
g.height = g.height || 624;  // 416 × 1.5 = 624
```

2. **修改方块区域** (第 1066 行)
```javascript
"root.main.logic:Logic": "left: 50%; top: 40px; width: 459px; height: 459px; margin-left: -230px;"
// 306 × 1.5 = 459
// margin-left = -(459 ÷ 2) ≈ -230
```

3. **调整其他元素位置和大小**（可选）
   - 按钮大小: 140px → 210px
   - 按钮高度: 55px → 83px
   - 顶部信息栏: 54px → 81px

---

### 方案二：只放大方块区域

如果只想让方块区域更大，其他UI保持不变：

1. **保持游戏窗口不变** (第 443-444 行)
```javascript
g.width = g.width || 320;
g.height = g.height || 520;  // 增加高度以容纳更大的方块区域
```

2. **放大方块区域** (第 1066 行)
```javascript
"root.main.logic:Logic": "left: 50%; top: 40px; width: 400px; height: 400px; margin-left: -200px;"
```

3. **调整底部操作区位置**
   - 由于方块区域变大，可能需要调整底部按钮的位置

---

### 方案三：使用CSS缩放（最简单）

不修改代码，只用CSS放大整个游戏：

在 **index.html** 中的 `<style>` 标签里添加：

```css
#spilgames-root {
    transform: scale(1.5);  /* 放大1.5倍 */
    transform-origin: top center;
}
```

**优点**:
- 不需要修改复杂的配置
- 所有元素自动等比例缩放
- 容易恢复

**缺点**:
- 可能导致图片模糊
- 不会改变实际的点击区域大小

---

## 📱 响应式设计

当前游戏是固定尺寸的。如果想让游戏自适应屏幕，需要：

1. **使用百分比宽度**
```javascript
g.width = window.innerWidth > 480 ? 480 : window.innerWidth;
g.height = g.width * 1.3;  // 保持宽高比
```

2. **添加窗口大小监听**
```javascript
window.addEventListener('resize', function() {
    // 重新计算尺寸
});
```

---

## 🎯 常见尺寸配置

### 手机竖屏 (当前配置)
```
320×416 (游戏窗口)
306×306 (方块区域)
```

### 平板尺寸
```
480×624 (游戏窗口)
459×459 (方块区域)
```

### 桌面尺寸
```
640×832 (游戏窗口)
612×612 (方块区域)
```

---

## ⚠️ 修改注意事项

1. **保持比例**: 修改尺寸时尽量保持原有比例
2. **居中对齐**: 修改宽度时，记得更新 `margin-left`（= -宽度÷2）
3. **测试游戏**: 修改后一定要进游戏测试所有界面
4. **备份文件**: 修改前先备份 game.min.js
5. **图片资源**: 如果大幅放大，可能需要更高清的图片资源

---

## 🔍 相关配置位置速查

| 配置项 | 行号 | 当前值 |
|-------|------|--------|
| 游戏窗口宽度 | 443 | 320px |
| 游戏窗口高度 | 444 | 416px |
| 方块区域尺寸 | 1066 | 306×306px |
| 顶部信息栏高度 | 1052 | 54px |
| 底部操作区高度 | 1059 | 108px |
| 按钮尺寸 | 1054-1056 | 140×55px |

---

## 💡 实用工具

### 在浏览器控制台中查看当前尺寸

```javascript
// 查看游戏窗口尺寸
var root = document.getElementById('spilgames-root');
console.log('宽度:', root.offsetWidth, '高度:', root.offsetHeight);

// 查看方块区域尺寸
var logic = document.querySelector('[local="logic"]');
if(logic) console.log('方块区域:', logic.offsetWidth, '×', logic.offsetHeight);
```

---

**相关文档**:
- [CODE_GUIDE.md](CODE_GUIDE.md) - 完整代码说明
- [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - 快速参考
- [LEVEL_CONFIG_GUIDE.md](LEVEL_CONFIG_GUIDE.md) - 关卡配置

**最后更新**: 2026-01-04
