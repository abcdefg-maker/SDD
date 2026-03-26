# 代码架构

> 此文件由 /game-spec 自动生成

## 目录结构

```
{game-name}/
├── CLAUDE.md               # Claude Code 修改指南
├── config/                  # 配置（纯 JSON）
│   ├── game.json            # 画布、物理、全局设置
│   ├── gameplay.json        # 玩法数值
│   ├── levels.json          # 关卡配置
│   └── texts.json           # 文案
├── assets/                  # 资源
│   ├── manifest.json        # 资源清单
│   └── images/              # 图片（按用途分子目录）
├── docs/                    # 文档
└── src/                     # 源码
```

## 模块关系

{由 /game-spec 分析生成，描述各源码模块的依赖关系}

## 关键函数索引

{由 /game-spec 分析生成，列出关键函数及其位置}

## 配置加载方式

游戏启动时从 `config/*.json` 加载配置，运行时通过配置对象访问参数。
修改 JSON 文件后刷新页面即可生效。
