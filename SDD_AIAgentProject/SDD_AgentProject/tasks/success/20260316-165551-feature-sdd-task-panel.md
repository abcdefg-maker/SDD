---
title: SDD 任务面板 — Web 可视化界面
type: feature
source: sdd-task-create
deploy: false
related_docs: []
created_at: '2026-03-16 16:55:51'
create_duration: null
current_phase: done
started_at: '2026-03-16 16:40:00'
finished_at: '2026-03-16 16:55:51'
execution_time: ~15m
test_result: passed
progress: 14/14
---
# <span style="color:red">SDD 任务面板 — Web 可视化界面</span>


## <span style="color:orange">需求说明</span>

为 SDD 任务系统（tasks/ 目录）增加 Web 可视化界面。在 AIADAvatarAgentAIGPrj 后端新增 `api/task/` 模块（纯文件系统，无数据库），在 Airvana 前端新增任务面板页面（看板 + 流程图 + 详情弹窗）。

## <span style="color:orange">整体方案说明</span>

### <span style="color:#DA70D6">后端</span>

- 新增 `api/task/` 模块：schemas.py（6 个 Pydantic 模型）、service.py（文件扫描 + Markdown 解析 + 路径安全校验）、router.py（5 个 API 端点）
- 状态 ↔ 目录映射：checking → tasks/checking/、pending → tasks/（根目录）、running → tasks/running/、success → tasks/success/、failed → tasks/failed/
- 文件名校验 `^[\w\-]+\.md$`，禁止 `..` 防路径穿越
- 所有端点需 Bearer 认证，任务是项目级资源不做用户过滤

### <span style="color:#DA70D6">前端</span>

- 新增类型定义 `src/types/task.ts` + API 层 `src/api/task.ts`
- TaskPage：主页面骨架 + 轮询（running 时 5s / 否则 30s）
- TaskKanbanBoard：五列看板（待审查/待执行/进行中/已完成/失败）
- TaskFlowChart：纯 SVG 流程图（不引入 @xyflow/react，减少依赖）
- TaskDetailModal：查看/编辑双 Tab + 状态流转操作按钮
- App.tsx 集成：新增 task 页面入口 + 菜单项

## <span style="color:orange">涉及文件</span>

**新增（后端）：**
- `api/task/__init__.py`
- `api/task/schemas.py`
- `api/task/service.py`
- `api/task/router.py`
- `api/task/tests/__init__.py`
- `api/task/tests/test_router.py`

**新增（前端 Airvana/web）：**
- `src/types/task.ts`
- `src/api/task.ts`
- `src/components/TaskPage.tsx`
- `src/components/TaskPage.css`
- `src/components/TaskKanbanBoard.tsx`
- `src/components/TaskFlowChart.tsx`
- `src/components/TaskDetailModal.tsx`

**修改：**
- `api/__init__.py` — 注册 task router
- `CLAUDE.md` — 更新 API 接口表 + 目录结构
- `src/App.tsx` — 新增 task 页面入口
- `src/components/index.ts` — 导出 TaskPage

## <span style="color:orange">任务清单</span>

### 阶段一：后端

- [x] 子任务 1：创建 `api/task/schemas.py` — 6 个 Pydantic 模型
- [x] 子任务 2：创建 `api/task/service.py` — 5 个核心函数 + 4 个辅助函数
- [x] 子任务 3：创建 `api/task/router.py` — 5 个端点
- [x] 子任务 4：修改 `api/__init__.py` — 注册 task router
- [x] 子任务 5：创建 `api/task/tests/test_router.py` — 13 个测试用例

### 阶段二：前端类型 + API

- [x] 子任务 6：创建 `src/types/task.ts` — TypeScript 接口
- [x] 子任务 7：创建 `src/api/task.ts` — 5 个 API 函数

### 阶段三：前端页面

- [x] 子任务 8：创建 TaskPage.tsx + TaskPage.css — 主页面骨架 + 轮询
- [x] 子任务 9：创建 TaskKanbanBoard.tsx — 五列看板
- [x] 子任务 10：创建 TaskDetailModal.tsx — 查看/编辑双 Tab + 操作按钮
- [x] 子任务 11：创建 TaskFlowChart.tsx — 纯 SVG 流程图

### 阶段四：集成 + 收尾

- [x] 子任务 12：修改 App.tsx — PageType/menuItems/renderContent 新增 task
- [x] 子任务 13：修改 components/index.ts — 导出 TaskPage
- [x] 子任务 14：更新 CLAUDE.md — API 接口表 + 目录结构

## <span style="color:orange">执行阶段报告</span>

### 元数据
| 属性 | 值 |
|------|-----|
| 执行开始 | 2026-03-16 16:40:00 |
| 执行结束 | 2026-03-16 16:55:51 |
| 执行用时 | ~15m |
| 最终状态 | 成功 |

### 验证结果

| 验证项 | 状态 | 说明 |
|--------|------|------|
| 后端测试 | PASS | `pytest api/ -v` — 114 passed（含 13 个新测试） |
| 前端编译 | PASS | `npm run build` — 成功，无 TS 错误 |
| 全量回归 | PASS | 原有 101 个测试未受影响 |

### 设计决策

- 流程图用纯 SVG 实现，不引入 `@xyflow/react`，减少约 300KB 外部依赖
- 任务模块为纯文件系统操作，无 models.py、无数据库依赖、无 Alembic 迁移
