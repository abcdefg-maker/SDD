# 资源替换指南

> 此文件由 /game-spec 从 manifest.json 自动生成

## 资源清单

所有资源记录在 `assets/manifest.json` 中，包含路径、用途和替换约束。

## 替换规则

1. **保持文件名不变** — 游戏代码通过文件名引用资源
2. **遵守尺寸约束** — manifest.json 中标注了每个资源的推荐尺寸
3. **遵守格式约束** — PNG 透明背景的资源必须保持透明
4. **替换后刷新** — 替换文件后刷新页面即可看到效果

## 批量替换

使用 `/game-image` 批量生成同风格资源：

```
# 读取 manifest.json 中 category="game-element" 的所有资源
# 对每个资源调用 /game-image 生成替换图
/game-image {风格描述}{元素描述} --save {资源路径} --transparent
```

## 资源分类

| 分类 | 目录 | 说明 |
|------|------|------|
| game-element | images/tiles/ | 游戏核心元素（方块、棋子等） |
| background | images/backgrounds/ | 背景图 |
| character | images/characters/ | 角色 |
| effect | images/effects/ | 特效 |
| ui | images/ui/ | UI 元素（按钮、图标等） |
