# AI 开发范式指南

> Claude Code + 规格驱动开发 + 渐进式测试 + API 契约协作

本文档定义了一套适用于 **AI 辅助开发** 的完整开发范式，适用于：
- 使用 Claude Code 进行开发
- FastAPI / Python 后端项目
- 单人负责制的项目协作模式
- 项目间通过 API 通信

---

## 一、范式概览

```
┌─────────────────────────────────────────────────────────────┐
│                      AI 开发范式                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   需求 → 规格 → 编码 → 测试 → 提交 → 部署                   │
│                                                             │
│   ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐       │
│   │ 需求描述 │→│ 规格定义 │→│ Claude  │→│ 渐进式  │→ 部署  │
│   │         │  │ Schema  │  │  Code   │  │  测试   │       │
│   └─────────┘  └─────────┘  └─────────┘  └─────────┘       │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 核心原则

| 原则 | 说明 |
|------|------|
| 规格先行 | 先定义接口规格（Schema），再实现代码 |
| AI 驱动 | 用 Claude Code 加速编码，人工把控方向 |
| 渐进测试 | 先跑通核心，逐步补充测试，不追求覆盖率 |
| 契约协作 | 项目间通过 API 规格协作，各自独立开发 |

---

## 二、开发流程

### 阶段 1：需求描述

用清晰的结构描述需求，便于 Claude Code 理解。

**需求模板**：

```markdown
## 功能：[功能名称]

### 背景
为什么要做这个功能，解决什么问题

### 输入
- 参数1: 类型, 是否必填, 说明
- 参数2: 类型, 是否必填, 说明

### 输出
- 正常响应: 返回数据结构
- 异常响应: 错误码和说明

### 边界情况
- 情况1 → 预期行为
- 情况2 → 预期行为

### 依赖
- 依赖的外部 API（如有）
- 依赖的数据库表（如有）
```

---

### 阶段 2：规格定义（Spec-Driven）

**先定义 Schema，再写实现代码。**

#### 2.1 定义请求/响应 Schema

```python
from pydantic import BaseModel, Field

# 请求规格
class CreateOrderRequest(BaseModel):
    user_id: int = Field(..., description="用户ID")
    product_id: int = Field(..., description="商品ID")
    quantity: int = Field(1, ge=1, description="数量，默认1")

# 响应规格
class CreateOrderResponse(BaseModel):
    order_id: str = Field(..., description="订单号")
    total_price: float = Field(..., description="总价")
    status: str = Field(..., description="订单状态")

# 错误响应规格
class ErrorResponse(BaseModel):
    code: int = Field(..., description="错误码")
    message: str = Field(..., description="错误信息")
```

#### 2.2 定义错误码

```python
class ErrorCode:
    # 通用错误 1xxx
    PARAM_ERROR = 1001        # 参数错误
    UNAUTHORIZED = 1002       # 未授权

    # 业务错误 2xxx
    USER_NOT_FOUND = 2001     # 用户不存在
    PRODUCT_SOLD_OUT = 2002   # 商品售罄
```

#### 2.3 定义接口骨架

```python
from fastapi import APIRouter

router = APIRouter()

@router.post("/orders", response_model=CreateOrderResponse)
async def create_order(req: CreateOrderRequest):
    """创建订单"""
    # TODO: 实现逻辑
    pass
```

**此时可以**：
- 生成 API 文档（FastAPI 自动生成）
- 与前端/其他项目对齐接口
- 前后端并行开发

---

### 阶段 3：编码实现（Claude Code）

基于已定义的规格，使用 Claude Code 实现逻辑。

#### Claude Code 使用要点

```markdown
1. 提供上下文
   - 告诉 Claude 项目结构
   - 说明依赖的服务和约定

2. 分步实现
   - 一次只做一件事
   - 复杂功能拆分成小步骤

3. 明确指令
   - "实现 create_order 函数，调用 mysql_manage 插入订单"
   - 而不是 "帮我写个创建订单的功能"

4. 验证后继续
   - 每步完成后手动验证
   - 确认无误再进行下一步
```

---

### 阶段 4：渐进式测试

**不要求一开始写完整测试，随功能迭代逐步补充。**

#### 4.1 测试优先级

```
优先级从高到低：

1. 核心路径测试（必须）
   └── 正常输入 → 正常输出

2. 参数校验测试（推荐）
   └── 缺少必填参数、类型错误

3. 边界情况测试（逐步补充）
   └── 空列表、超大数值、特殊字符

4. 异常处理测试（逐步补充）
   └── 外部服务失败、数据库异常
```

#### 4.2 测试编写时机

```
✅ 功能完成后：补充 1-2 个核心测试
✅ 发现 Bug 时：先写测试复现，再修复
✅ 功能稳定后：补充边界测试
❌ 不要：追求覆盖率指标
❌ 不要：为简单 CRUD 写大量测试
```

#### 4.3 测试目录结构

```
project/
├── app/
│   ├── orders.py
│   └── schemas/
│       └── orders.py
├── tests/
│   ├── conftest.py        # 公共 fixtures
│   ├── test_orders.py     # 对应 app/orders.py
│   └── fixtures/          # 测试数据
│       └── orders.json
└── pytest.ini
```

#### 4.4 测试示例

```python
# tests/test_orders.py
import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

class TestCreateOrder:
    """创建订单测试"""

    def test_create_order_success(self):
        """核心路径：正常创建订单"""
        response = client.post("/orders", json={
            "user_id": 1,
            "product_id": 100,
            "quantity": 2
        })
        assert response.status_code == 200
        assert "order_id" in response.json()

    def test_create_order_missing_user_id(self):
        """参数校验：缺少 user_id"""
        response = client.post("/orders", json={
            "product_id": 100
        })
        assert response.status_code == 422
```

---

### 阶段 5：提交规范

#### Git Commit 格式

```
<type>: <subject>

type 类型：
- feat: 新功能
- fix: Bug 修复
- refactor: 重构（不影响功能）
- docs: 文档
- test: 测试
- chore: 构建/工具

示例：
feat: 添加创建订单接口
fix: 修复订单金额计算错误
refactor: 抽取订单校验逻辑到 validator
```

#### 提交前检查

```bash
# 1. 代码能运行
python main.py

# 2. 测试通过（如有）
pytest tests/ -v

# 3. 检查改动
git diff
```

---

### 阶段 6：部署

```bash
# 一键部署脚本
./deploy.sh
```

部署后：
- 验证线上服务正常
- 通知依赖方（如有 API 变更）

---

## 三、项目协作规范

### 协作模式

```
┌─────────────┐      API       ┌─────────────┐
│   项目 A    │ ←───────────→ │   项目 B    │
│  (开发者1)  │               │  (开发者2)  │
└─────────────┘               └─────────────┘

特点：
- 每人负责独立项目
- 项目间通过 API 通信
- 边界清晰，互不干扰
```

### API 契约协作

#### 新增 API

```
1. 定义 Schema（请求/响应）
2. 生成文档（FastAPI /docs）
3. 通知调用方
4. 实现逻辑
5. 部署上线
```

#### 修改 API

```
1. 评估影响范围
2. 通知所有调用方
3. 保持向后兼容（或约定切换时间）
4. 更新文档
5. 部署后确认
```

#### 向后兼容原则

```python
# ✅ 兼容：新增可选字段
class OrderRequest(BaseModel):
    user_id: int
    product_id: int
    note: str | None = None  # 新增可选字段，不影响旧调用

# ❌ 不兼容：删除字段、修改类型、新增必填字段
```

### 接口文档

```
方案1：FastAPI 自动生成（推荐）
       每个项目：http://xxx:port/docs

方案2：统一文档仓库
       所有项目 API 规格集中管理
```

---

## 四、前端开发方案

当一个人同时负责前后端开发时，推荐以下方案。

### 技术栈选择

| 交互复杂度 | 推荐方案 | 说明 |
|------------|----------|------|
| 简单（后台、表单） | htmx + Alpine.js | 无需构建，后端开发者友好 |
| 复杂（聊天、实时更新） | Vue 3 + TypeScript | 单文件组件，上手快 |

### 推荐：Vue 3 + TypeScript + Vite

```
┌─────────────┐                    ┌─────────────┐
│   FastAPI   │  ← OpenAPI JSON →  │   Vue 3     │
│   后端      │                    │   前端      │
│  Pydantic   │                    │  TypeScript │
└─────────────┘                    └─────────────┘
```

**为什么选 Vue 3**：
- 比 React 概念少，单人开发效率高
- 单文件组件（.vue）结构清晰
- 响应式数据自动更新视图

### Vite 简介

Vite 是前端的开发服务器 + 打包工具，类似后端的 uvicorn。

| 后端 (Python) | 前端 (Vite) |
|---------------|-------------|
| `python main.py` | `npm run dev` |
| uvicorn 热重载 | Vite 热更新 |
| 直接部署 .py | 打包成 dist/ 再部署 |

```bash
# 创建 Vue 项目
npm create vue@latest frontend

# 开发模式
cd frontend && npm run dev

# 打包发布
npm run build  # → 生成 dist/ 目录
```

### 项目结构（前后端同仓库）

```
project/
├── main.py              # FastAPI 后端入口
├── app/                 # 后端业务逻辑
├── layers/              # 后端服务层
├── frontend/            # Vue 3 前端
│   ├── src/
│   │   ├── api/
│   │   │   ├── types.ts     # 自动生成，勿手动改
│   │   │   └── client.ts    # API 调用封装
│   │   ├── components/
│   │   ├── pages/
│   │   └── App.vue
│   ├── package.json
│   └── vite.config.ts
├── deploy.sh
└── requirements.txt
```

### API 类型自动生成

后端 Pydantic Schema → OpenAPI → 前端 TypeScript 类型

```bash
# 安装工具
npm install -D openapi-typescript

# 生成类型（添加到 package.json scripts）
npx openapi-typescript http://localhost:8484/openapi.json -o src/api/types.ts
```

**package.json**：
```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "gen:api": "openapi-typescript http://localhost:8484/openapi.json -o src/api/types.ts"
  }
}
```

**效果**：

后端定义：
```python
class ChatRequest(BaseModel):
    session_id: str
    message: str
```

自动生成 TypeScript：
```typescript
export interface ChatRequest {
  session_id: string;
  message: string;
}
```

### API 调用封装

```typescript
// src/api/client.ts
import type { ChatRequest } from './types';

const BASE_URL = import.meta.env.VITE_API_URL || '';

// 普通请求
export async function createOrder(req: CreateOrderRequest) {
  const res = await fetch(`${BASE_URL}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  return res.json();
}

// SSE 流式请求
export async function* chatStream(req: ChatRequest) {
  const res = await fetch(`${BASE_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });

  const reader = res.body?.getReader();
  const decoder = new TextDecoder();

  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;

    const text = decoder.decode(value);
    for (const line of text.split('\n\n')) {
      if (line.startsWith('data:')) {
        yield line.slice(5);
      }
    }
  }
}
```

### 前后端开发流程

```
1. 后端定义 Schema，启动服务
2. 前端执行 npm run gen:api 生成类型
3. 前端基于类型开发（IDE 自动提示）
4. 后端改 API → 前端重新生成 → TypeScript 报错提示改动点
```

### 统一部署

```bash
# deploy.sh
#!/bin/bash

# 1. 构建前端
cd frontend && npm run build

# 2. 前端产物复制到后端静态目录
cp -r dist/* ../static/

# 3. 部署后端（同时提供 API 和前端页面）
cd .. && ./deploy.sh
```

FastAPI 配置静态文件：
```python
from fastapi.staticfiles import StaticFiles

# API 路由优先，静态文件兜底
app.mount("/", StaticFiles(directory="static", html=True), name="static")
```

一个端口同时提供：
- `/chat`、`/orders` → API
- `/` → 前端页面

---

## 五、CLAUDE.md 模板

每个项目根目录应包含 `CLAUDE.md`，帮助 Claude Code 理解项目。

```markdown
# CLAUDE.md

## Project Overview
项目简介，做什么的

## Architecture
项目结构说明

## Commands
常用命令（启动、测试、部署）

## API Endpoints
接口列表

## Dependencies
依赖的外部服务/API

## Coding Conventions
编码约定（使用的库、命名规范等）

## Database
数据库信息（如有）
```

---

## 六、检查清单

### 新功能开发

- [ ] 需求描述清晰
- [ ] Schema 已定义（Request/Response）
- [ ] 接口文档已生成
- [ ] 核心逻辑已实现
- [ ] 手动验证通过
- [ ] 核心测试已补充
- [ ] 代码已提交
- [ ] 已部署上线

### API 变更

- [ ] 已评估影响范围
- [ ] 已通知调用方
- [ ] 保持向后兼容
- [ ] 文档已更新
- [ ] 部署后已验证

---

## 七、总结

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│   Claude Code      规格驱动       渐进式测试     API 契约   │
│       ↓              ↓              ↓             ↓        │
│   加速编码      定义清晰边界    务实不教条     简洁协作     │
│                                                             │
│   核心理念：先定义规格，AI 辅助实现，逐步完善测试           │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**适用场景**：
- API 服务开发
- 快速迭代项目
- 单人负责制团队
- Claude Code 辅助开发