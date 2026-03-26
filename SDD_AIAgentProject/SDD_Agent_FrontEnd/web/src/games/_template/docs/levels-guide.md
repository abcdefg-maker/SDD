# 关卡设计指南

> 此文件由 /game-spec 从 levels.json 自动生成

## 关卡配置格式

每关是 `config/levels.json` 中 `levels` 数组的一个对象：

```json
{
  "id": 1,
  "name": "第1关",
  "time_limit": 60,
  "target_score": 100,
  "grid_size": 5,
  "element_types": 4,
  "special_rules": {}
}
```

## 字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| id | number | 关卡序号（从 1 开始） |
| name | string | 关卡名称 |
| time_limit | number | 时间限制（秒） |
| target_score | number | 目标分数 |
| grid_size | number | 网格大小 |
| element_types | number | 元素种类数（越多越难） |
| special_rules | object | 特殊规则（游戏特定） |

## 难度曲线

{由 /game-spec 分析生成，展示现有关卡的难度递进}

## 新增关卡

在 `levels` 数组末尾追加新对象即可。建议：
- 参考相邻关卡的参数范围
- 新关卡难度不要跳跃太大
- 先减少时间，再增加元素种类
