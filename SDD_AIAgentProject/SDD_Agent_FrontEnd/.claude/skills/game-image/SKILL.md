---
name: game-image
description: 使用 Gemini AI 生成游戏图片素材
argument-hint: <图片描述> --save <保存路径> [--transparent]
---

# Game Image - AI 游戏图片生成

根据用户描述，使用 Gemini API 生成游戏素材图片。

## 环境要求

1. **安装依赖**:
```bash
pip install google-genai pillow
```

2. **设置环境变量**:
```bash
export GEMINI_API_KEY='your-gemini-api-key'
```

## 用户输入

```
$ARGUMENTS
```

## 执行步骤

### 1. 解析参数

从用户输入中提取：
- **图片描述**: `--save` 之前的所有内容
- **保存路径**: `--save` 后面的路径
- **透明背景**: 是否包含 `--transparent` 参数

示例: `鲨鱼图案的消消乐方块 --save game/tile.png --transparent`
- 描述: `鲨鱼图案的消消乐方块`
- 路径: `game/tile.png`
- 透明: 是

### 2. 优化提示词

根据用户描述中的关键词选择合适的提示词模板：

**游戏方块/图标类** (包含: 方块、tile、图标、icon、道具、宝石):
```
生成一个游戏方块图标：
- 内容：{用户描述}
- 风格：卡通、可爱、色彩鲜艳
- 要求：清晰轮廓，有立体感，适合消消乐游戏
- 禁止：文字、水印、logo
```

**游戏背景类** (包含: 背景、background、场景):
```
生成一个游戏背景图片：
- 主题：{用户描述}
- 风格：游戏背景，有层次感
- 颜色：柔和渐变，不刺眼
- 禁止：文字、水印、角色
```

**游戏角色类** (包含: 角色、character、人物、怪物):
```
生成一个游戏角色：
- 描述：{用户描述}
- 风格：卡通、可爱
- 要求：全身立绘，清晰轮廓
- 禁止：文字、水印、logo
```

**通用类** (其他情况):
```
生成游戏素材图片：{用户描述}，卡通风格，清晰轮廓，禁止文字水印logo
```

### 3. 调用生成脚本

使用 skill 目录下的 `gen_image.py` 脚本：

```bash
python3 {skill_dir}/gen_image.py "{优化后的提示词}" --save "{保存路径}" [--transparent]
```

其中 `{skill_dir}` 是此 skill 所在目录的路径。

### 4. 输出结果

- 生成成功：显示保存路径，如可能则预览图片
- 生成失败：显示错误信息

## 参数说明

| 参数 | 必填 | 说明 |
|------|------|------|
| 图片描述 | 是 | 要生成的图片内容描述 |
| --save | 是 | 图片保存路径 |
| --transparent | 否 | 将白色背景转为透明 |

## 示例

| 用户输入 | 生成内容 |
|---------|---------|
| `鲨鱼图案的方块 --save tile.png --transparent` | 鲨鱼主题游戏方块，透明背景 |
| `海洋背景 --save bg.png` | 海洋主题游戏背景 |
| `金币道具 --save coin.png --transparent` | 金币图标，透明背景 |
| `可爱的小猫角色 --save cat.png --transparent` | 卡通小猫角色，透明背景 |