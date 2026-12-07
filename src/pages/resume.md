---
layout: ../layouts/ResumeLayout.astro
title: 'snow Resume'
description: 'snow 的公开简历：前端 / 全栈工程师，React / TypeScript、Electron / Rust 跨端与 AI 文档工作流工程实践。'
updated: '2026-12'
---

## 专业技能

- **前端与交互**：**深入掌握** React / TypeScript，**熟练掌握** Vue 3，具备复杂文档本地预览、Canvas 图层画板、双文档同步、iframe 微前端、i18n / hreflang SEO 与渲染性能优化商业实战；熟练使用 Tailwind CSS、Ant Design、Zustand / Pinia、Vite，熟悉 Next.js。
- **桌面与 Rust**：**熟练掌握** Electron 桌面架构（Main / Preload / Renderer 类型安全 IPC、本地服务、打包与自动更新），**实践落地** Rust 跨端原生开发（N-API / WASM、跨平台文件扫描与 SharedArrayBuffer 零拷贝）；了解 Tauri 架构与迁移边界。
- **全栈与数据**：**熟练掌握** Node.js / NestJS 全栈（服务端中间层、TCP 实时流、OAuth 2.0 / PKCE 与 CLI 服务）；**实践接入** Supabase（Auth / PostgreSQL / RLS / Edge Functions）及 PostgreSQL / Drizzle / pgvector / Redis / BullMQ；了解 Bun / Elysia、Hono、Rust Actix-Web / SQLx 与 MySQL。
- **AI 与工程化**：**熟练掌握** AI Agent 多阶段工作流编排、LLM 对话（Protobuf RPC）与流式交互、CLI / Agent Skills 与 MCP（stdio / Streamable HTTP）工具链开发；熟悉 Nx / Turbo Monorepo、Changesets、Vitest / Playwright E2E、Docker 及自动化部署。

## 工作经历

### Doc2X / NoEdgeAI

**前端开发工程师 · 核心 Web / 跨端桌面研发** · `2024.04 – 2026.10`

担任 Doc2X C 端前端与跨端核心研发，覆盖国内站、国际站、Electron 桌面端、Zotero 7 学术插件及 CLI / Agent Skills / MCP 工具链；负责复杂文档渲染引擎、画板与 AI Agent 交互架构、Rust 双端原生内核及多端 Monorepo 工程治理（详见项目 01–02）。

### 政企 B 端与全栈项目交付

**前端 / 全栈开发工程师** · `2022.03 – 2024.03`

负责大型政企 B 端与全栈项目的多阶段交付，覆盖农牧、车企、建材与工业 IoT 场景的核心前端架构、NestJS 服务端中间层研发及多环境自动化部署落地（详见项目 03）。

## 核心商业项目

### 01｜Doc2X C 端 Web / 国际站与 AI 文档工作流平台

**核心前端研发** · [国际站 doc2x.com](https://doc2x.com) · [国内站 doc2x.noedgeai.com](https://doc2x.noedgeai.com)  
`React` `TypeScript` `Vite` `Ant Design` `Zustand` `unified / MathJax / Temml` `OOXML / PDFium` `Canvas` `Web Worker` `Protobuf`

> 面向科研与办公人群的商业化 AI 文档解析与双语翻译产品，用户上传 PDF / Office / 图片即可完成高精度版式还原、AI 对照翻译、画板图层精修与多格式可编辑导出，覆盖国内及海外市场。

- **高性能 Markdown 与数学公式渲染引擎**：针对长篇公式文档主线程解析卡顿痛点，基于 `unified` 兼容 `MathJax / Temml` 双引擎，通过 `Web Worker Pool` 将 AST 解析与公式渲染移出主线程；自研公式、表格、转义与 HTML 导出净化插件，**大文档处理提速 160%+**。
- **双栏 PDF 导出体积优化**：定位双栏 PDF 合并时共享资源重复复制导致的体积膨胀问题，重构资源去重与合并链路；在 216 页真实样本中将导出体积由 **1.78 GB 降至 108 MB（降幅约 94%）**，同时完整保留版式、左右顺序与书签。
- **Office 文档本地虚拟化预览与双文档同步**：基于 `OOXML / PDFium / Web Worker` 封装 DOCX / PPTX 渐进式分页与虚拟化预览；隔离双文档滚动协调器并合并状态更新，消除双向同步回环抖动；为旧版 DOC / PPT 提供文本 / HTML 提取式降级方案，保障历史格式可读性。
- **Canvas 图层画板与「魔法消除」状态机**：支持 OCR / 公式 / 文本编辑与多格式导出，落地 `IndexedDB` 本地优先 + 云端回退，保障异常刷新 / 中断后编辑进度可恢复；以 `Canvas mask` 驱动 `idle / scheduled / inpainting` 三态机，通过防抖调度、绘制追加与快照落盘消除连续涂抹竞态。
- **PPT AI Agent 多阶段编排与 LLM 对话**：打通主题大纲 AI 优化 → 批量生图 → 人工干预 → 解析入画板的完整链路，落地并发控流、重试取消、已解析复用与失效关系清理，降低重复调用开销并保障长链路稳定导出可编辑 PPTX；基于 `@bufbuild/protobuf/codegenv2` 对接类型安全大模型对话 RPC 与会话管理。
- **海外国际站工程化与异步状态治理**：负责多语言路由 / `hreflang` SEO、`global task API` 迁移、账户隔离与上传队列 / 缓存 / 轮询清理及跨页恢复治理；落地 Google 登录兜底、`401 token` 无感刷新重试与 `Playwright E2E / Lighthouse` 回归校验，保障海外登录与核心转化链路稳定。

### 02｜Doc2X 跨端桌面端（Electron + Rust）与 CLI / MCP 工具链

**跨端核心研发** · [NoEdgeAI/doc2x-mcp](https://github.com/NoEdgeAI/doc2x-mcp) · [NoEdgeAI/doc2x-cli-skills](https://github.com/NoEdgeAI/doc2x-cli-skills) · 公开协作 PR：[#1](https://github.com/NoEdgeAI/doc2x-cli-skills/pull/1) · [#7](https://github.com/NoEdgeAI/doc2x-cli-skills/pull/7) · [#8](https://github.com/NoEdgeAI/doc2x-cli-skills/pull/8)  
`Electron` `Rust (N-API / WASM)` `Nx / Turbo Monorepo` `Changesets` `OAuth 2.0 / PKCE` `CLI / Agent Skills` `MCP` `Vitest`

> 面向高频本地批量文档处理的跨端客户端与开发者工具链，涵盖 Electron + Rust 原生桌面端、Zotero 7 学术插件及 CLI / Agent Skills / MCP 生态，打通本地批处理与 AI 自动化工作流。

- **Rust 双端原生内核与防 OOM 治理**：同一 Rust 核心分别编译适配浏览器 WASM 与桌面端 N-API；桌面端基于 N-API 实现跨平台批量文件扫描，**较纯 Node.js 提速 5–10 倍**，并承载原图提取、区域回退渲染与资源替换，通过并发互斥、背压与归档 / 像素上限控制峰值内存。
- **Electron 桌面架构与系统工具闭环**：维护 `Main / Preload / Renderer` 类型安全 IPC 桥接、本地文件系统与批量任务暂停恢复；集成截图层、取色器、划词翻译与本地服务，维护 `macOS updater helper` 与 `electron-builder` 打包及自动更新发布。
- **CLI、Agent Skills 与 MCP 工具链**：维护已发布至 npm 的 `@noedgeai/doc2x-cli` 与公开仓库 `doc2x-cli-skills`，支持 PDF / 图片解析与保留排版翻译、`OAuth 2.0 / PKCE` 浏览器登录、桌面端本地服务 session 复用及串行批处理控流；参与 `stdio / Streamable HTTP` MCP 服务的 `submit / status / wait` 异步任务模型、schema 契约单测与**下载白名单安全边界**建设。
- **多端 Monorepo、共享库与 Zotero 7 插件**：基于 `Nx + pnpm` 治理 Web / 桌面 Monorepo，以 `Turbo + Changesets + GitHub Packages` 维护 `doc2x-sdk`、`markdown-renderer`、`canvas-richtext`、`pdf-viewer-core` 等核心共享包支撑多端复用；维护 Doc2X Zotero 7 插件，优化 `SSE / Socket` 连接稳定性及 `IndexedDB / pdf-lib / async-mutex` 本地解析链路。

### 03｜大型政企全栈与复杂 B 端交付

**前端 / 全栈交付** · `2022.03 – 2024.03`  
`Vue 3` `TypeScript` `NestJS` `Node.js` `TCP` `WebSocket / MQTT` `ECharts / Cesium` `微前端`

- **大型农牧企业智慧牧场（全栈交付）**：负责核心前端与 NestJS 服务端中间层研发，完成与 Java SSO 微服务鉴权对接，并通过 TCP 实时接收处理海量地理坐标与三维路径数据，稳定支撑前端 GIS / Cesium 空间可视化大屏。
- **大型车企车联网 / 营销 Portal**：对接 IDASS 统一身份认证（SSO），基于 `iframe` 微前端整合多业务子系统，落地 `:root` 动态主题定制、可拖拽工作台布局与 `vue-i18n` 多语言切换。
- **大型建材企业 PMIS 管理系统**：交付多条件审批流、开源甘特图二次开发与手写 DOM、`ResizeObserver + ECharts` 响应式适配、`KeepAlive + Pinia` 页签缓存及扫码登录；搭建 `Node.js + node-sftp + Vite` 多环境一键自动化部署流水线。
- **工业 IoT 平台设备监控系统**：基于 `WebSocket / MQTT` 实现设备运行状态实时监控与告警联动，交付 ECharts 可视化看板、工单巡检保养流程及前端导出 Excel，支撑设备日常运维与数据留痕。

## 开源与社区贡献

### fast-md5-web

**独立开源作者 · ★98 · npm 已发布性能库** · [XueHua-s/fast-md5-web](https://github.com/XueHua-s/fast-md5-web)  
`Rust` `WebAssembly` `SharedArrayBuffer` `Web Worker Pool` `TypeScript` `Vitest / Playwright`

- **零拷贝并行流式哈希架构**：基于 Rust WASM 与 `SharedArrayBuffer` 零拷贝（受限环境自动回退消息传递）结合 `Web Worker Pool`，实现 **200 MB+** 大文件流式并行 MD5 计算，消除大文件哈希对主线程的阻塞。
- **量化性能基准与多运行时质量保障**：实测较主流 `spark-md5` 实现**单线程快 8×、多线程快 16×**，兼容 Browser / Node / Deno 多运行时，配套完整 Vitest 单元测试、Playwright E2E 校验与中英文规范文档并公开发布至 npm。

### 已合并外部 PR

- **Cherry Studio**（**★54k+** · `33 files +1.2k 行` · [#23831](https://github.com/CherryHQ/cherry-studio/pull/23831)）：升级 Doc2X `v3-2026` 文档处理链，支持结构化版式输出、`layout.blocks → Markdown` 转换、模型与导出选项跨重启持久化及完整测试覆盖。
- **office-open-xml-viewer**（**★900+** · 两笔共 `93 files +8.8k 行` · [#1425](https://github.com/yukiyokotani/office-open-xml-viewer/pull/1425) · [#1437](https://github.com/yukiyokotani/office-open-xml-viewer/pull/1437)）：贡献 TIFF 与大图按显示分辨率有界解码、按绘制几何尺寸分配位图，并修复跨格式 Worker 图像交接与内存释放缺陷。
- **Naive UI**（**★18.6k** · 两笔共 `17 files` · [#5582](https://github.com/tusen-ai/naive-ui/pull/5582) · [#5669](https://github.com/tusen-ai/naive-ui/pull/5669)）：为 `NSplit` 分割面板新增受控 `size / on-update:size` 属性；为 `NFormItem` 扩展表单校验反馈位置与对齐配置，补齐中英文文档与交互示例。
- **moe-copy-ai**（[#19](https://github.com/yusixian/moe-copy-ai/pull/19)）：使用 `unified / rehype / remark` 重构 HTML → Markdown 转换管线，完善内容清理、链接规范化与异步处理。

## 个人全栈作品

### RaidenShinBoot

**个人全栈项目** · [XueHua-s/RaidenShinBoot](https://github.com/XueHua-s/RaidenShinBoot)  
`React` `Refine` `Hono` `PostgreSQL` `Drizzle` `pgvector` `Redis` `BullMQ` `Docker`

- **全栈架构与安全鉴权**：基于 React / Refine 与 Hono 构建运营管理后台、类型化 API 与机器人服务，以 Drizzle 管理数据建模与迁移；落地角色权限、`scrypt` 密码哈希、`HttpOnly` 会话 Cookie、CSRF 校验、会话撤销与操作审计。
- **AI 记忆检索与幂等异步队列**：基于 `pgvector` 实现长期记忆向量检索，通过 `Redis / BullMQ` 调度图片、提醒与记忆异步任务；按用户隔离缓存并以稳定任务标识幂等去重，避免消息重投导致重复创建，配套 Docker Compose 部署与核心链路测试。
