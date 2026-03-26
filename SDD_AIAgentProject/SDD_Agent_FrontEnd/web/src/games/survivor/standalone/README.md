# 幸存者大作战 - 独立版

一个基于 Phaser 3 的俯视角生存射击游戏。

## 快速开始

### 方式 1：直接打开（需要联网）

直接双击 `index.html` 用浏览器打开即可游玩。

> 注意：需要联网加载 Phaser 库（从 CDN）

### 方式 2：本地服务器（推荐）

```bash
# 方法 A：Python
cd standalone
python -m http.server 8080
# 然后访问 http://localhost:8080

# 方法 B：Node.js
npx serve .
# 然后访问显示的地址
```

## 游戏操作

| 按键 | 功能 |
|------|------|
| WASD / 方向键 | 移动 |
| 自动 | 攻击最近敌人 |

## 文件结构

```
standalone/
├── index.html        # 主页面
├── js/
│   ├── gameConfig.js # 游戏数值配置
│   ├── MainScene.js  # 主游戏逻辑
│   ├── UIScene.js    # UI 界面
│   └── main.js       # 启动入口
└── README.md         # 本说明
```

## 自定义配置

编辑 `js/gameConfig.js` 可以调整：

- 玩家速度、血量、大小
- 攻击伤害、范围、冷却
- 敌人属性
- 升级奖励
- 调试模式（显示 FPS 和碰撞体）

## 离线使用

如需完全离线使用，下载 Phaser 库：

1. 下载 https://cdn.jsdelivr.net/npm/phaser@3.60.0/dist/phaser.min.js
2. 保存到 `js/phaser.min.js`
3. 修改 `index.html` 中的引用：
   ```html
   <script src="js/phaser.min.js"></script>
   ```

## 技术栈

- Phaser 3.60.0
- 纯 JavaScript（无构建工具）
