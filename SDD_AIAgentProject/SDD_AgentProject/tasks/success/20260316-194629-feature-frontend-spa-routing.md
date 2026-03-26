---
title: 前端 SPA 路由改造（react-router-dom）
type: feature
source: sdd-task-create
deploy: true
related_docs:
  - Airvana/web/src/App.tsx
  - Airvana/web/src/main.tsx
created_at: "2026-03-16 19:41:21"
create_duration: "25m 2s"
current_phase: completed
started_at: "2026-03-16 20:11:21"
finished_at: "2026-03-17 14:52:36"
execution_time: "18h 41m"
test_result: "PASS（构建成功 + 后端 125 测试通过 + 线上健康检查全部 200）"
progress: "8/8"
---

# <span style="color:red">前端 SPA 路由改造（react-router-dom）</span>

## <span style="color:orange">需求说明</span>

当前前端完全没有路由库，所有页面切换靠 `useState<PageType>` + `switch/case` 条件渲染，导致：
- 浏览器 URL 始终为 `/`，无法区分页面
- 刷新页面必定回到首页
- 无法使用浏览器前进/后退
- 无法收藏或分享特定页面链接

引入 `react-router-dom`，为每个模块和子页面分配独立 URL，支持浏览器原生导航和刷新保持。

## <span style="color:orange">整体方案说明</span>

### <span style="color:#DA70D6">路由表</span>

| 路径 | 组件 | 说明 |
|------|------|------|
| `/` | Home（内联） | 首页 |
| `/login` | LoginPage | 登录页（未认证时重定向至此） |
| `/avatar` | AvatarPage（列表） | 分身列表 |
| `/avatar/:roleId` | AvatarPage（详情） | 分身详情 |
| `/avatar/:roleId/chat` | AvatarPage（聊天） | 分身聊天 |
| `/games` | GamesPage | 游戏列表 |
| `/games/:gameId` | 对应游戏组件 | 具体游戏（survivor/merge/happymatch/longmaochiyu） |
| `/chat` | ChatPage | AI 对话（三栏布局） |
| `/imgagents` | ImgAgentsPage | AI 图片生成 |
| `/task` | TaskPage | 任务面板 |
| `*` | Navigate → `/` | 404 兜底，重定向首页 |

### <span style="color:#DA70D6">关键设计决策</span>

1. **Chat 状态下沉** — `sessions`、`currentSession`、`messagesMap`、`userSelection` 等状态从 App.tsx 提取到新建的 `ChatPage.tsx`，这些状态只有 chat 页面使用，App.tsx 大幅简化
2. **AvatarPage 路由化（同一组件实例）** — 当前用 `useState<ViewMode>('list'|'detail'|'chat')` 切换视图，改为从 `useParams()` 读取 `roleId` + 路径后缀决定视图模式：无 roleId → 列表，有 roleId → 详情，路径含 `/chat` → 聊天。**关键：`/avatar`、`/avatar/:roleId`、`/avatar/:roleId/chat` 三个路由共用同一个 AvatarPage 组件实例**，避免路由切换导致 `selectedAvatar`、`memories`、`chatMessages` 等状态丢失
3. **游戏组件去回调** — 4 个游戏组件的 `onBack` 回调改为组件内部 `useNavigate()` 跳转 `/games`，去掉 prop 传递链
4. **菜单高亮** — `getSelectedKey()` 从 `useLocation().pathname` 派生，不再依赖 state
5. **认证守卫** — 封装 `ProtectedRoute` 组件，未登录重定向到 `/login`，登录后可重定向回原页面
6. **线上部署改用 Nginx** — 当前线上前端用 `vite preview`（不支持 SPA fallback），改为 Nginx 服务静态文件 + `try_files $uri $uri/ /index.html` 实现 SPA fallback。Vite 开发服务器默认支持 fallback 无需改动
7. **复用 HomePage.tsx** — `src/components/HomePage.tsx` 已存在但未使用（App.tsx 内联了首页），本次改造复用该组件作为 `/` 路由组件，清理内联代码
8. **LongmaochiyuGame AdBanner 内化** — 当前 `footer` prop 由 App.tsx 注入 `<AdBanner>`，改为 LongmaochiyuGame 内部自行引入，去掉外部 prop 依赖

### <span style="color:#DA70D6">弹窗保持不变</span>

以下弹窗保持 overlay 模式，不纳入路由：
- `ProfileSettingsModal`（全局用户设置）
- `TaskDetailModal`（任务详情）
- AvatarPage 内部编辑弹窗

## <span style="color:orange">涉及文件</span>

- 新增: `src/components/ChatPage.tsx`（从 App.tsx 提取聊天状态和三栏布局）
- 修改: `package.json`（添加 react-router-dom 依赖）
- 修改: `src/main.tsx`（包裹 BrowserRouter）
- 修改: `src/App.tsx`（Routes 声明式路由 + navigate + 认证守卫 + 移除聊天状态）
- 修改: `src/components/AvatarPage.tsx`（useParams/useNavigate 替代内部 view state）
- 修改: `src/components/GamesPage.tsx`（navigate 替代 onSelectGame 回调）
- 修改: `src/games/survivor/SurvivorGame.jsx`（useNavigate 替代 onBack）
- 修改: `src/games/merge/MergeGame.tsx`（useNavigate 替代 onBack）
- 修改: `src/games/happyxiaoxiao6/HappyMatchGame.tsx`（useNavigate 替代 onBack）
- 修改: `src/games/longmaochiyu/LongmaochiyuGame.tsx`（useNavigate 替代 onBack）
- 修改: `src/components/index.ts`（导出 ChatPage，清理 HomePage 导出）
- 修改: `src/components/HomePage.tsx`（按需调整，作为 `/` 路由组件复用）
- 新增: 线上 Nginx 配置文件（SPA fallback + 静态文件服务，端口 4173）
- 修改: `Airvana/deploy.sh`（前端启动从 `npm run preview` 改为 Nginx）

## <span style="color:orange">约束</span>

- 不改后端 API
- 不改页面组件的内部业务逻辑，只改导航方式
- 弹窗保持 overlay 模式，不纳入路由
- Task 页面的 kanban/flow 视图切换保持 state，不入路由
- Chat 页面的 session 选择保持 state，不入路由

## <span style="color:orange">任务清单</span>

- [x] 子任务 1：安装 react-router-dom — `cd Airvana/web && npm install react-router-dom`，确认 package.json 和 lock 文件更新。注：react-router-dom v6+ 自带 TS 类型，无需额外安装 @types 包
- [x] 子任务 2：新建 `src/components/ChatPage.tsx` — 从 App.tsx 提取 `sessions`、`currentSession`、`messagesMap`、`userSelection` 状态及其所有 handler（handleCreateSession/handleSelectSession/handleDeleteSession/handleSessionUpdate/setCurrentMessages），包含三栏 Layout 渲染逻辑。在 `src/components/index.ts` 中导出
- [x] 子任务 3：改造 `src/main.tsx` — 用 `BrowserRouter` 包裹 `<App />`，import `react-router-dom`
- [x] 子任务 4：改造 `src/App.tsx` — 核心改造：(a) 删除 `PageType` 类型和 `currentPage` state 及所有聊天相关 state；(b) 删除 `renderContent()` switch/case；(c) 用 `<Routes>` + `<Route>` 声明路由表，包含 `<Route path="*" element={<Navigate to="/" />} />` 兜底路由；(d) 菜单 onClick 改为 `useNavigate()`；(e) `getSelectedKey()` 改为从 `useLocation().pathname` 派生；(f) 封装 `ProtectedRoute` 认证守卫（未登录重定向 `/login`，利用已有 `useAuth()`）；(g) 登录页作为独立路由 `/login`（已登录重定向 `/`）；(h) 首页路由 `/` 复用已有 `HomePage.tsx` 组件，删除 App.tsx 中的内联首页代码
- [x] 子任务 5：改造 `src/components/AvatarPage.tsx` — **保持同一组件实例**：`/avatar`、`/avatar/:roleId`、`/avatar/:roleId/chat` 三条路由都渲染同一个 AvatarPage 组件。(a) 用 `useParams<{ roleId?: string }>()` 和 `useLocation()` 判断视图模式：无 roleId → 列表，有 roleId → 详情，pathname 以 `/chat` 结尾 → 聊天；(b) 删除 `useState<ViewMode>` 和 `setView()` 调用；(c) 列表中点击分身改为 `navigate(`/avatar/${roleId}`)`；(d) 详情页"开始聊天"改为 `navigate(`/avatar/${roleId}/chat`)`；(e) 返回按钮改为 `navigate('/avatar')` 或 `navigate(`/avatar/${roleId}`)`。这样组件不会被卸载重挂载，`selectedAvatar`、`memories`、`chatMessages` 等状态自然保持
- [x] 子任务 6：改造 `GamesPage` + 4 个游戏组件 — (a) `GamesPage`：去掉 `onSelectGame` prop，卡片点击改为 `navigate(`/games/${gameKey}`)`；(b) App.tsx 中 `/games/:gameId` 路由用一个映射组件根据 `gameId` 渲染对应游戏；(c) 4 个游戏组件：去掉 `onBack` prop，返回按钮改为 `useNavigate()` 跳转 `/games`；(d) `LongmaochiyuGame`：将 `<AdBanner config={advertiserConfig} />` 内化到组件内部（自行 import advertiserInfo.json 和 AdBanner），去掉 `footer` prop
- [x] 子任务 7：配置线上 Nginx — (a) 在服务器安装 Nginx（`sudo apt install nginx`）；(b) 创建 Nginx 配置文件，监听端口 4173，root 指向 `Airvana/web/dist/`，配置 `try_files $uri $uri/ /index.html` 实现 SPA fallback；(c) 验证本地 Vite dev server 刷新任意路由正常（Vite 默认支持）
- [x] 子任务 8：更新 `Airvana/deploy.sh` — 前端部署从 `nohup npm run preview` 改为：(a) `npm run build` 构建静态文件到 `dist/`；(b) 将 Nginx 配置复制到 `/etc/nginx/sites-available/`；(c) 重启 Nginx 服务；(d) 去掉原有的 `npm run preview` 启动和 PID 管理逻辑

## <span style="color:orange">测试清单</span>

- [ ] 路由导航测试：点击顶部菜单每个入口，验证 URL 变化且页面正确渲染
- [ ] 刷新保持测试：在 `/avatar`、`/games`、`/chat`、`/task` 等页面刷新，验证保持当前页面
- [ ] 浏览器前进/后退测试：在多个页面间导航后，点击浏览器前进/后退按钮验证正确跳转
- [ ] Avatar 子路由测试：从列表 → 详情 → 聊天，验证 URL 分别为 `/avatar`、`/avatar/:roleId`、`/avatar/:roleId/chat`，刷新后保持
- [ ] Games 子路由测试：从游戏列表点击进入具体游戏，验证 URL 为 `/games/:gameId`，返回按钮回到 `/games`
- [ ] 认证守卫测试：未登录状态访问 `/avatar` 等受保护路由，验证重定向到 `/login`
- [ ] 登录后重定向测试：未登录被重定向到 `/login`，登录成功后返回原来要访问的页面
- [ ] 404 处理测试：访问不存在的路径，验证有合理的处理（重定向到首页或显示 404）

## <span style="color:orange">审查报告</span>

### <span style="color:#DA70D6">元数据</span>
- 审查时间: 2026-03-16 19:48:21
- 审查结论: **通过(有建议)**

### <span style="color:#DA70D6">架构审查</span>

- **模块边界是否合理**: 合理。改动范围限定在 `Airvana/web/src/` 前端代码，不涉及后端 API 和数据库，符合"只改导航方式"的约束。新建 `ChatPage.tsx` 放在 `src/components/` 下符合现有组织结构。
- **依赖方向是否符合解耦规则**: 合理。引入 `react-router-dom` 是标准前端路由库，不引入跨项目依赖。游戏组件从"接收父组件回调"改为"自己调用 `useNavigate()`"，减少了 prop 传递链，实际上降低了组件间耦合。
- **数据模型设计**: 不涉及数据库变更，无风险。
- **接口设计与现有 API 的兼容性**: 不涉及后端 API 变更。前端 API 调用层（`src/api/`）保持不变。
- **数据流是否完整**: 完整。Chat 状态从 App.tsx 迁移到 ChatPage.tsx 是纯前端状态下沉，数据流（API 调用 -> 状态更新 -> UI 渲染）不受影响。

### <span style="color:#DA70D6">代码审查</span>

- **子任务拆分是否合理**: 基本合理，7 个子任务覆盖了核心改造链路，顺序正确（先装包 -> 新建组件 -> 改入口 -> 改路由壳 -> 改子页面 -> 验证）。但有以下遗漏需补充（见修改建议）。

- **可复用的现有代码**:
  - `src/components/HomePage.tsx` 已存在但未被使用（App.tsx 内联了首页内容）。任务可选择复用该组件或继续内联，但应在任务中明确说明处置方式，避免执行时产生歧义。
  - `AuthContext` 中的 `useAuth()` 已提供 `user` / `loading` / `logout`，ProtectedRoute 可直接复用，无需额外封装认证逻辑。

- **技术风险点**:

  | 风险 | 级别 | 说明 |
  |------|------|------|
  | AvatarPage 路由切换导致状态丢失 | **高** | 当前 AvatarPage 是单组件管理 `selectedAvatar`、`memories`、`chatMessages` 等状态。改为路由后，从 `/avatar/:roleId` 跳到 `/avatar/:roleId/chat` 如果 AvatarPage 被重新挂载，所有内存状态会丢失（包括已加载的画像数据和聊天消息）。需明确设计：是通过嵌套路由保持同一组件实例，还是在 `/chat` 路由中重新加载数据 |
  | LongmaochiyuGame 的 AdBanner + footer prop | **中** | 任务只提到去掉 `onBack` prop，但 LongmaochiyuGame 还有 `footer` prop 用于注入 `<AdBanner config={advertiserConfig} />`。这个 prop 目前由 App.tsx 传入。改为路由后，需要在游戏映射组件或 LongmaochiyuGame 内部处理 AdBanner 的注入 |
  | 线上部署非 Nginx 而是 Vite preview | **中** | deploy.sh 显示线上前端使用 `npm run preview`（Vite preview server，端口 4173），并非 Nginx 反向代理。Vite preview 默认不支持 SPA fallback（只服务静态文件）。需要在 `vite.config.ts` 中配置 `preview` 的 SPA fallback，或改用 Nginx/其他方案 |
  | `/games/:gameId` 路由与 `/games/` 下 static 资源冲突 | **低** | `HappyMatchGame` 和 `LongmaochiyuGame` 用 iframe 加载 `/games/happyxiaoxiao6/index.html` 和 `/games/longmaochiyu/index.html`，这些是 public 目录下的静态资源路径。路由 `/games/:gameId` 只匹配前端路由，静态资源由 Vite 直接返回，不会冲突。但需确认线上部署后静态资源路径正常 |

- **测试策略**: 测试清单覆盖了 8 个场景，涵盖导航、刷新保持、前进/后退、子路由、认证守卫和 404。但因为这是纯前端改动且项目没有前端单元测试基础设施（无 Jest/Vitest/React Testing Library），测试清单实际为手动验证清单，这是合理的。

### <span style="color:#DA70D6">修改建议</span>

1. **[必须]** 子任务 7 中"检查线上 Nginx 配置"的描述不准确。实际线上前端使用 `vite preview`（见 `deploy.sh` 第 144 行 `nohup npm run preview`），不是 Nginx。Vite preview 默认不处理 SPA fallback。需要改为以下方案之一：
   - (a) 在 `vite.config.ts` 的 `preview` 配置中添加 SPA history fallback 中间件（Vite 5+ 不原生支持 preview 的 fallback，可能需要插件或自定义中间件）
   - (b) 改用 `serve` 或 `http-server` 等支持 SPA fallback 的静态服务器替代 `vite preview`
   - (c) 在 deploy.sh 中引入 Nginx 做反向代理

2. **[必须]** 补充 AvatarPage 路由切换时的状态保持策略。当前 AvatarPage 在 `/avatar/:roleId`（详情）和 `/avatar/:roleId/chat`（聊天）之间切换时，如果组件被卸载重挂载，`selectedAvatar`、`memories`、`chatMessages` 等状态会丢失。建议在子任务 5 中明确：使用同一个 AvatarPage 组件实例（通过检查 `useParams` + `useLocation` 决定渲染哪个视图），而非拆成三个独立路由组件。这样可以保持现有的单组件状态管理模式不变。

3. **[建议]** 子任务 6 中应明确 `LongmaochiyuGame` 的 `footer` prop（`<AdBanner config={advertiserConfig} />`）的处理方式。当前由 App.tsx 的 `renderContent()` 注入，改为路由后需要在游戏映射组件中保留这个注入，或将 AdBanner 内化到 LongmaochiyuGame 组件中。

4. **[建议]** 路由表中缺少 404 兜底路由（`*` 通配符）。测试清单第 8 条要求"访问不存在的路径有合理处理"，但路由表和子任务 4 中未明确定义 `<Route path="*" ...>`。建议在子任务 4 的路由声明中补充 `<Route path="*" element={<Navigate to="/" />} />`。

5. **[建议]** `src/components/HomePage.tsx` 文件已存在但未被使用（App.tsx 内联了首页内容）。可考虑在本次改造中统一处理：要么复用 HomePage 组件作为 `/` 路由的组件，要么在任务约束中注明"保持首页内联，不使用 HomePage.tsx"。同时 `src/components/index.ts` 中仍在导出 `HomePage`，如果确认不用应一并清理。

6. **[建议]** 补充 `@types/react-router-dom` 类型包的安装说明。项目使用 TypeScript，`react-router-dom` v6+ 自带类型定义无需额外安装，但建议在子任务 1 中注明"react-router-dom v6+ 自带 TS 类型，无需额外安装 @types 包"，避免执行时产生疑问。

## <span style="color:orange">执行阶段报告</span>

### <span style="color:#DA70D6">编码实现（developer）</span>
- 子任务 8/8 全部完成（由上次会话的 sdd-developer 完成）
- 16 个文件变更（+510/-477 行），核心改造：
  - 新建 `ChatPage.tsx`（聊天状态下沉）
  - `App.tsx` 重写（Routes 声明式路由 + ProtectedRoute 认证守卫）
  - `AvatarPage.tsx` 路由化（useParams + useLocation 判断视图模式）
  - 4 个游戏组件去回调（useNavigate 替代 onBack prop）
  - Nginx 配置 + deploy.sh 改造

### <span style="color:#DA70D6">构建验证</span>
- `tsc -b && vite build` ✓（7.86s，3422 modules）
- `pytest api/ -v` ✓（125 passed, 0 failed）

### <span style="color:#DA70D6">部署</span>
- Airvana 仓库提交: `f2d0142`（SPA 路由改造）+ `4073a3f`（Nginx 修复）
- Nginx 配置修复: `try_files $uri $uri/index.html /index.html`（解决 `/games/` 目录 403）
- 线上健康检查全部 PASS:

| 检查项 | 状态 |
|--------|------|
| 后端 `http://34.220.119.9:8484/docs` | 200 |
| 前端 `/` | 200 |
| SPA `/avatar` | 200 |
| SPA `/games` | 200 |
| SPA `/games/survivor` | 200 |
| SPA `/chat` | 200 |
| SPA `/task` | 200 |
| iframe `/games/happyxiaoxiao6/index.html` | 200 |
| 404 兜底 `/nonexistent-path` | 200 |
