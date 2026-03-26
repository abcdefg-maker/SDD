# 用户认证模块

> **相关文档**：
> - 项目入口见 `CLAUDE.md`
> - 前端页面见 `Airvana/web/src/` 中的 `LoginPage` 和 `AuthContext`
> - AI 分身项目通过 HTTP 调用本模块验证 token，见 `AIADAvatarAgentAIGPrj/router/deps.py`

---

## 概述

用户认证模块为 Airvana 平台提供统一的用户注册、登录、JWT 鉴权、资料管理和密码管理功能。该模块部署在 Airvana 主服务（端口 8484），同时为 AI 分身后台（端口 8485）提供跨项目认证服务。

### 核心特性

| 特性 | 说明 |
|------|------|
| **JWT 认证** | PyJWT 签发/解码，token_version 机制支持主动失效 |
| **密码安全** | passlib bcrypt 哈希，永不存储明文 |
| **跨项目认证** | AI 分身项目通过 HTTP 调用 `/auth/me` 验证 token |
| **头像上传** | 支持 jpg/png/webp，最大 5MB，静态文件服务 |
| **用户名/邮箱登录** | 支持两种方式登录 |

### 关键设计决策

| 决策 | 原因 |
|------|------|
| 认证集中在 Airvana 主项目 | 统一认证入口，Avatar 项目只关注分身业务 |
| Avatar 通过 HTTP 调 `/auth/me` | 解耦 JWT 密钥依赖，Avatar 不需要知道密钥 |
| 两个项目共享 `airvana_ai` 数据库 | 使用不同 Alembic version_table 避免迁移冲突 |
| SQLAlchemy + aiomysql | 与 Avatar 项目技术栈一致，全异步 |

---

## 文档索引

| 文档 | 内容 | 何时参考 |
|------|------|----------|
| [产品需求.md](产品需求.md) | 功能列表、用户故事、验收标准 | 理解需求范围时 |
| [业务逻辑.md](业务逻辑.md) | 每个接口的完整流程、业务规则、错误处理 | 实现具体功能时 |
| [架构设计.md](架构设计.md) | 系统架构、文件结构、技术选型、跨项目方案 | 搭建框架或改架构时 |
| [数据结构.md](数据结构.md) | 数据库表、API 请求/响应、JWT 结构、配置参数 | 实现数据层和接口时 |

---

## 文件清单

### Airvana 项目（认证服务端）

```
Airvana/
├── app/
│   └── auth/                   # 认证模块（聚合）
│       ├── __init__.py         # 公共 API（auth_router, verify_token, get_current_user, User）
│       ├── utils.py            # 密码哈希 + JWT 签发/解码
│       ├── models.py           # User 模型（users 表）
│       ├── service.py          # 7 个认证业务函数
│       ├── deps.py             # get_current_user 依赖（JWT → 查库 → 校验）
│       ├── verify.py           # verify_token（业务接口鉴权：开发模式/白名单/缓存/JWT）
│       └── router.py           # 7 个认证端点
├── models/
│   └── base.py                 # SQLAlchemy Base + 异步引擎 + Session 工厂
├── static/
│   └── user-avatars/           # 用户头像文件存储
└── main.py                     # 注册 auth_router + 挂载静态文件
```

### AI 分身项目（认证消费端）

```
AIADAvatarAgentAIGPrj/
├── config/
│   └── settings.py             # AIRVANA_BASE_URL 配置
└── router/
    └── deps.py                 # get_current_user → HTTP 调用 Airvana /auth/me
```

### 前端

```
Airvana/web/src/
├── api/
│   └── auth.ts                 # 8 个认证 API 函数
├── types/
│   └── auth.ts                 # TypeScript 类型定义
├── contexts/
│   └── AuthContext.tsx          # 全局认证状态管理
└── components/
    └── LoginPage.tsx            # 登录/注册页面
```
