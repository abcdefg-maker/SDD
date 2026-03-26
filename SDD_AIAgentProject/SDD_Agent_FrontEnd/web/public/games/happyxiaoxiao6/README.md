# 开心消消乐

## 如何启动游戏

### 方法一：使用启动脚本（推荐）

**Mac/Linux:**
```bash
./start.sh
```

**Windows:**
双击运行 `start.bat`

然后在浏览器中访问：http://localhost:8000

### 方法二：手动启动

在项目目录下运行：
```bash
python3 -m http.server 8000
```

然后在浏览器中访问：http://localhost:8000

## 注意事项

- **不要直接双击打开 index.html 文件**，这会导致 favicon 和其他资源加载错误
- 必须通过 HTTP 服务器访问游戏才能正常运行
- 确保端口 8000 没有被其他程序占用
- 需要安装 Python 3

## 游戏特性

- 经典消消乐玩法
- 无加载等待界面
- 移除了所有外部统计代码
- 优化的按钮布局

## 技术说明

- 游戏使用纯 JavaScript 开发
- 资源文件位于 `bitmap/` 和 `audio/` 目录
- 主游戏逻辑在 `SeaTreasureMatch_files/game.min.js`

## 📚 开发文档

想要修改游戏或了解代码结构？查看详细的开发文档：

**[CODE_GUIDE.md - 代码说明文档](CODE_GUIDE.md)**

文档内容包括：
- 📁 完整的项目结构说明
- 🎮 UI 配置详解（按钮位置、对话框等）
- 🔍 快速查找代码的技巧
- 🎯 常见修改任务教程
- 🛠️ 调试技巧和问题排查

## 停止服务器

**Mac/Linux:**
```bash
lsof -ti:8000 | xargs kill -9
```

**Windows:**
```bash
netstat -ano | findstr :8000
taskkill /PID <进程ID> /F
```

或直接在运行服务器的终端按 `Ctrl+C`
