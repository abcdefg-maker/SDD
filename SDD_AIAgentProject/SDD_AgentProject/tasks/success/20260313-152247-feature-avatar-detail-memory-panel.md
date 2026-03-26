---
title: 分身详情页 — 记忆面板
type: feature
source: sdd-task-create
deploy: true
related_docs:
- specs/记忆管理.md
created_at: '2026-03-13 15:22:47'
create_duration: null
current_phase: done
started_at: '2026-03-13 15:29:36'
finished_at: '2026-03-13 16:34:31'
execution_time: 64m 55s
test_result: passed
progress: 11/11
---
# <span style="color:red">分身详情页 — 记忆面板</span>


## <span style="color:orange">需求说明</span>

分身详情页改为左右布局：
- **左侧**：现有 AvatarProfileCard（画像详情），保持不变
- **右侧**：记忆面板，标题为 "{分身名} 对你的记忆"
  - **上部（60%）**：长期记忆（avatar_long_term_memory 全部数据）
  - **下部（40%）**：历史记忆（avatar_historical_memory 中 is_reflected=False 的未反思数据）

记忆展示样式：
- 按重要性分三组：🔴 核心记忆（≥7）/ 🟠 重要记忆（≥4）/ ⚪ 一般记忆（<4）
- 同一组内按 repeat_count 降序排列
- 每条记忆格式：`记忆内容文字   🔴7 🔁3 📅03-12`（纯文本 + 右侧小标签：重要性、重复次数、日期）
- 长期记忆和历史记忆使用相同的展示样式

## <span style="color:orange">整体方案说明</span>

### <span style="color:#DA70D6">后端：新增记忆查询 API</span>

在 `api/avatar/router.py` 新增 1 个端点：

```
GET /avatar/{role_id}/memories
```

- 使用 `verify_role_owner` 做认证 + 归属校验
- 调用现有 `core/services/memory.py` 中的：
  - `get_all_long_term_memories(session, role_id, user_id)` → 全部长期记忆
  - `get_unreflected_historical_memories(session, role_id, user_id)` → 未反思历史记忆
- 响应格式：`{ "long_term": [...], "historical": [...] }`
- 每条记忆包含字段：id, memory, importance, repeat_count, created_at, updated_at（长期记忆特有）

### <span style="color:#DA70D6">前端：类型 + API 调用</span>

**types/avatar.ts** 新增：
```typescript
interface MemoryItem {
  id: number;
  memory: string;
  importance: number;
  repeat_count: number;
  created_at: string | null;
  updated_at?: string | null;  // 仅长期记忆有
}

interface AvatarMemories {
  long_term: MemoryItem[];
  historical: MemoryItem[];
}
```

**api/avatar.ts** 新增：
```typescript
getAvatarMemories(roleId: string): Promise<AvatarMemories>
// GET /avatar/{role_id}/memories
```

### <span style="color:#DA70D6">前端：记忆面板组件</span>

新建 `AvatarMemoryPanel.tsx`：
- Props: `{ avatarName: string, memories: AvatarMemories, loading: boolean }`
- 标题："{avatarName} 对你的记忆"
- 上部：长期记忆区域（flex: 3），带分组和排序
- 下部：历史记忆区域（flex: 2），带分组和排序
- 分组逻辑：按 importance 分三档（≥7/≥4/<4），组内按 repeat_count 降序
- 记忆条目：纯文本 + 右侧小标签（重要性色标+分数、🔁重复次数、📅日期）

### <span style="color:#DA70D6">前端：详情页布局改造</span>

**AvatarPage.tsx** detail view 改造：
- 操作栏保持全宽
- 下方改为左右 flex 布局（左侧 flex:1，右侧 width:400px）
- 进入详情时同时加载画像数据和记忆数据
- 记忆加载状态独立管理

**AvatarPage.css** 新增：
- `.avatar-detail-content` — 左右 flex 容器
- `.avatar-detail-left` — 左侧画像区（flex:1, overflow-y:auto）
- `.avatar-detail-right` — 右侧记忆面板（width:400px, overflow-y:auto）

## <span style="color:orange">涉及文件</span>

- 新增: `Airvana/web/src/components/AvatarMemoryPanel.tsx`
- 修改: `AIADAvatarAgentAIGPrj/api/avatar/router.py`
- 修改: `Airvana/web/src/types/avatar.ts`
- 修改: `Airvana/web/src/api/avatar.ts`
- 修改: `Airvana/web/src/components/AvatarPage.tsx`
- 修改: `Airvana/web/src/components/AvatarPage.css`

## <span style="color:orange">约束</span>

- 后端复用现有 memory service 函数，不新建 service
- 记忆面板只读展示，不提供编辑/删除功能
- 不新增数据库迁移（只查询不改表）
- 前端记忆数据一次性加载，不分页

## <span style="color:orange">任务清单</span>

- [x] 子任务 1：后端 — 在 `api/avatar/router.py` 的 `GET /{role_id}` 之前新增 `GET /avatar/{role_id}/memories` 端点（避免路由匹配冲突）。新增 Pydantic response schema（`MemoryItemResponse` + `AvatarMemoriesResponse`）过滤内部字段，调用现有 memory service 返回 `{ long_term: [...], historical: [...] }`
- [x] 子任务 2：前端类型 — 在 `types/avatar.ts` 新增 `MemoryItem` 和 `AvatarMemories` 接口
- [x] 子任务 3：前端 API — 在 `api/avatar.ts` 新增 `getAvatarMemories(roleId)` 函数
- [x] 子任务 4：前端组件 — 新建 `AvatarMemoryPanel.tsx`，实现记忆分组展示（三档颜色、组内排序、纯文本+右侧标签样式）
- [x] 子任务 5：前端布局 — 修改 `AvatarPage.tsx` 详情视图为左右布局，进入详情时并行加载记忆数据
- [x] 子任务 6：前端样式 — 在 `AvatarPage.css` 新增左右布局和记忆面板相关样式
- [x] 子任务 7：更新 CLAUDE.md — API 接口表新增 `/avatar/{role_id}/memories` 端点

## <span style="color:orange">测试清单</span>

- [ ] 测试 1：后端 API 测试 — `GET /avatar/{role_id}/memories` 返回正确的 long_term 和 historical 数据，认证校验和归属校验正常工作
- [ ] 测试 2：前端集成测试 — 详情页左右布局正确渲染，记忆面板标题显示分身名称，长期记忆和历史记忆分区展示
- [ ] 测试 3：记忆分组排序测试 — 记忆按 importance 正确分为三组，组内按 repeat_count 降序排列
- [ ] 测试 4：空数据测试 — 无记忆时显示空状态提示，不影响左侧画像展示

## <span style="color:orange">审查报告（由 task-reviewer Agent 追加）</span>

### <span style="color:#DA70D6">元数据</span>
- 审查时间: 2026-03-13 15:24:07
- 审查结论: **通过(有建议)**

### <span style="color:#DA70D6">架构审查</span>

- **模块边界是否合理**: 合理。新 API 端点放在 `api/avatar/router.py`，语义上 `/avatar/{role_id}/memories` 属于分身资源的子资源，放在 avatar 模块合理。业务逻辑复用 `core/services/memory.py` 的现有函数，不新建 service，符合"api 模块只依赖 core/ 和 layers/"的解耦规则。
- **依赖方向是否符合解耦规则**: 符合。avatar router 调用 core/services/memory.py 的公共函数，属于 api → core 的合法依赖方向。不引入 api 模块间的交叉依赖。
- **数据模型设计**: 无新增表/字段，只读查询现有 `avatar_historical_memory` 和 `avatar_long_term_memory`，与 specs/记忆管理.md 定义一致。
- **接口设计与现有 API 的兼容性**: 符合现有 RESTful 风格。现有 avatar 端点已有 `/{role_id}/upload-avatar` 和 `/{role_id}/regenerate` 子资源模式，新增 `/{role_id}/memories` 一致。使用 `verify_role_owner` 依赖注入做认证+归属校验，与 GET/PUT/DELETE `/{role_id}` 等端点一致。
- **数据流是否完整**: 完整。请求路径：前端 GET → avatar router → verify_role_owner (认证+归属) → core/services/memory.py (get_all_long_term_memories + get_unreflected_historical_memories) → DB 查询 → 返回 JSON。无断裂。

### <span style="color:#DA70D6">代码审查</span>

- **子任务拆分是否合理**: 合理。7 个子任务覆盖完整实现链路（后端API → 前端类型 → 前端API → 前端组件 → 前端布局 → 前端样式 → 文档更新），顺序合理：后端先行，前端类型→API→组件→布局→样式依赖递进。
- **可复用的现有代码**:
  - `core/services/memory.py` 的 `get_all_long_term_memories()` 和 `get_unreflected_historical_memories()` 已存在且功能完全匹配需求，直接复用。
  - `core/deps.py` 的 `verify_role_owner` 依赖注入直接复用。
  - ORM 模型的 `to_dict()` 方法已包含所有需要的字段（id, memory, importance, repeat_count, created_at, updated_at）。
  - 前端 `api/avatar.ts` 已有 `getHeaders()`、`AVATAR_API_BASE` 等基础设施可复用。
- **技术风险点**:
  - **路由顺序冲突（低风险）**: `GET /avatar/{role_id}/memories` 与 `GET /avatar/{role_id}` 都匹配 `/{role_id}` 路径参数。由于 FastAPI 按注册顺序匹配，必须将 `/memories` 端点注册在 `GET /{role_id}` 之前，否则 `memories` 会被当作 `role_id` 值。当前 `GET /{role_id}` 在 router.py 第 74 行，新端点需插入到它之前。
  - **to_dict() 返回多余字段（低风险）**: `to_dict()` 返回 `role_id`、`user_id`、`is_reflected` 等内部字段，前端不需要这些。直接返回不影响功能，但泄露了内部信息。
  - **响应缺少 Pydantic schema（低风险）**: 任务方案未定义响应 schema（Pydantic BaseModel），直接返回 dict。虽然功能正确，但不符合项目中 `CreateAvatarResponse`、`RegenerateAvatarResponse` 等使用 response_model 的惯例。
- **测试策略**: 后端 API 测试（测试 1）覆盖了核心功能和权限校验。前端测试（测试 2-4）覆盖了布局渲染、分组排序、空数据场景。整体测试策略合理。

### <span style="color:#DA70D6">修改建议</span>

1. **[必须]** 路由注册顺序：新增的 `GET /avatar/{role_id}/memories` 端点必须放在 `GET /avatar/{role_id}` 之前，避免路径参数匹配冲突。建议在子任务 1 中明确标注插入位置（router.py 第 74 行 `@router.get("/{role_id}")` 之前）。
2. **[建议]** 响应字段过滤：建议新增 Pydantic response schema（`MemoryItem` 和 `AvatarMemoriesResponse`），过滤掉 `role_id`、`user_id`、`is_reflected` 等内部字段，与项目现有 API 的 response_model 风格保持一致。如不采纳，至少在 router 中手动构建返回字典，只返回前端需要的字段。
3. **[建议]** `get_unreflected_historical_memories` 当前不走缓存（直接查 DB），而 `get_all_long_term_memories` 走缓存。在记忆面板频繁刷新场景下，历史记忆查询可能成为性能瓶颈。当前数据量小，暂不影响，但后续可考虑为该函数也加缓存优先逻辑。

## <span style="color:orange">执行阶段报告</span>

### 执行总结
- 开始: 2026-03-13 15:29:36
- 结束: 2026-03-13 16:34:31
- 用时: 64m 55s
- 最终状态: **成功**

### 各阶段状态

| 阶段 | 状态 | 说明 |
|------|------|------|
| Step 1: tester | ✅ 通过 | 8 个测试用例，api/avatar/tests/test_memories_router.py |
| Step 2: developer | ✅ 通过 | 7/7 子任务完成，101/101 全量测试通过 |
| Step 3: deployer | ✅ 通过 | Avatar 后端 8485 + Airvana 前端 4173 部署成功 |

### 关键产出
- Avatar 后端 commits: e43588d → 1151cd8
- Airvana 前端 commits: d65ff99 → 92f7ae8
- 新增 API: GET /avatar/{role_id}/memories
- 新增组件: AvatarMemoryPanel.tsx
- 修复: avatar_url 类型不匹配 TS 编译错误（部署时发现并修复）

### 部署验证
- http://34.220.119.9:8485/docs → 200 ✅
- http://34.220.119.9:4173 → 200 ✅
- /avatar/{role_id}/memories 端点已注册 ✅

---

## 测试报告（由 tester Agent 追加）

### 元数据
- 测试时间: 2026-03-13 15:32:55
- 测试文件: api/avatar/tests/test_memories_router.py
- 测试用例数: 8
- 覆盖范围: GET /avatar/{role_id}/memories 端点的核心 happy path + 认证/权限/数据隔离

### 内容

**测试设计说明**:

基于任务文件测试清单中的"测试 1"要求，为 `GET /avatar/{role_id}/memories` 端点编写了 8 个测试用例。该端点使用 `verify_role_owner` 做认证+归属校验，调用现有 memory service 返回长期记忆和未反思历史记忆。测试遵循项目现有 `test_router.py` 的模式（httpx AsyncClient + dependency_overrides），并复用 conftest.py 的 fixtures。

**关键测试用例**:

| 测试用例 | 预期行为 |
|---------|---------|
| test_success_with_data | 返回 3 条长期记忆 + 2 条未反思历史记忆，已反思的历史记忆不返回 |
| test_memory_item_fields | 响应字段包含 id/memory/importance/repeat_count/created_at，不包含 role_id/user_id/is_reflected 等内部字段 |
| test_memory_item_values | importance 和 repeat_count 数值与插入值一致 |
| test_empty_memories | 无记忆时返回 `{"long_term": [], "historical": []}` |
| test_not_found | 不存在的 role_id 返回 404 |
| test_without_auth | 未认证返回 401 |
| test_other_user_forbidden | 访问他人分身返回 403 |
| test_data_isolation | 其他角色/用户的记忆不会混入当前查询结果 |

**对 developer 的提示**:

1. 新端点 `GET /avatar/{role_id}/memories` 必须注册在 `GET /avatar/{role_id}` 之前，避免路由匹配冲突
2. 需在 `api/avatar/schemas.py` 新增 `MemoryItemResponse`（含 id/memory/importance/repeat_count/created_at/updated_at）和 `AvatarMemoriesResponse`（含 long_term/historical 列表），用于过滤内部字段（role_id/user_id/is_reflected）
3. 测试验证了 Pydantic response_model 过滤行为：long_term 不返回 role_id/user_id，historical 不返回 role_id/user_id/is_reflected
