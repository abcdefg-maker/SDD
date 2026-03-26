# 游戏广告位接入指南

本文档说明如何在游戏中接入广告横幅组件。

---

## 文件结构

```
longmaochiyu/
├── AdBanner.tsx          # 广告组件
├── AdBanner.css          # 广告样式
├── advertiserInfo.json   # 广告配置
├── LongmaochiyuGame.tsx  # 游戏组件（已集成广告插槽）
├── LongmaochiyuGame.css  # 游戏样式（已集成广告定位）
└── ...
```

---

## 广告配置

**advertiserInfo.json**：

```json
{
  "gameName": "Wuthering Waves",
  "iconUrl": "https://example.com/icon.png",
  "gameAdUrl": "https://example.com/game",
  "score": 300
}
```

| 字段 | 说明 |
|------|------|
| `gameName` | 广告游戏名称 |
| `iconUrl` | 游戏图标 URL |
| `gameAdUrl` | 点击跳转链接 |
| `score` | 显示的积分数值 |

---

## 组件使用

### 方式一：直接传入配置对象

```tsx
import { AdBanner } from './AdBanner';
import advertiserConfig from './advertiserInfo.json';

<AdBanner config={advertiserConfig} />
```

### 方式二：通过 URL 加载配置

```tsx
<AdBanner configUrl="/path/to/config.json" />
```

---

## 游戏组件集成

### 1. 游戏组件（TSX）

增加 `footer` 插槽：

```tsx
interface GameProps {
  onBack?: () => void;
  footer?: React.ReactNode;  // 广告插槽
}

export const Game: React.FC<GameProps> = ({ onBack, footer }) => {
  return (
    <div className="game">
      <div className="game-header">...</div>
      <div className="game-container">
        <iframe src="..." />
        {footer && (
          <div className="game-ad">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
```

### 2. 游戏样式（CSS）

增加容器定位和广告位样式：

```css
.game-container {
  position: relative;   /* 必须：作为广告定位参照 */
  overflow: hidden;     /* 必须：裁剪圆角 */
  /* 其他样式... */
}

.game-ad {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 0 10px 10px 10px;
  z-index: 10;
}
```

### 3. 调用方（App.tsx）

```tsx
import { AdBanner } from './games/longmaochiyu/AdBanner';
import advertiserConfig from './games/longmaochiyu/advertiserInfo.json';

<LongmaochiyuGame
  onBack={() => setCurrentPage('games')}
  footer={<AdBanner config={advertiserConfig} />}
/>
```

---

## 样式定制

**AdBanner.css** 关键样式：

```css
.ad-banner-react {
  height: 106px;              /* 广告高度，根据游戏底部区域调整 */
  border-radius: 0 0 10px 10px; /* 底部圆角，配合容器 */
  background: #ffffff;
  border: 2px solid #5b9bd5;
}
```

如需调整，修改以下属性：

| 属性 | 说明 |
|------|------|
| `height` | 广告高度，需匹配游戏底部预留区域 |
| `border-radius` | 圆角，通常只设置底部 |
| `background` | 背景色 |
| `border` | 边框样式 |

---

## 复制到其他游戏

1. **复制文件**：将 `AdBanner.tsx`、`AdBanner.css`、`advertiserInfo.json` 复制到目标游戏目录

2. **修改游戏组件**：
   - 增加 `footer?: React.ReactNode` 属性
   - 在容器内渲染 `{footer && <div className="xxx-ad">{footer}</div>}`

3. **修改游戏样式**：
   - 容器增加 `position: relative` 和 `overflow: hidden`
   - 新增 `.xxx-ad` 定位样式

4. **修改广告配置**：更新 `advertiserInfo.json` 中的广告内容

5. **调用处传入广告**：`<Game footer={<AdBanner config={...} />} />`

---

## 设计优势

| 特性 | 说明 |
|------|------|
| 解耦 | 游戏组件不知道广告内容，只提供插槽 |
| 自包含 | 复制游戏目录即包含完整广告功能 |
| 可复用 | AdBanner 组件可用于任何游戏 |
| 灵活 | 调用方决定是否显示广告、显示什么广告 |
