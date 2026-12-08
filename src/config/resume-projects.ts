import type {
  ResumeEnterprisePortfolio,
  ResumeFeaturedProject,
} from '@/types/resume';

export const resumeFeaturedProjects: ResumeFeaturedProject[] = [
  {
    id: 'project-doc2x-web',
    index: '01',
    title: 'Doc2X C 端 Web / 国际站与 AI 文档工作流平台',
    role: '核心前端研发',
    links: [
      { label: '国际站 doc2x.com', href: 'https://doc2x.com/' },
      {
        label: '国内站 doc2x.noedgeai.com',
        href: 'https://doc2x.noedgeai.com/',
      },
    ],
    stack: [
      'React',
      'TypeScript',
      'Vite',
      'Ant Design',
      'Zustand',
      'unified / MathJax / Temml',
      'OOXML / PDFium',
      'Canvas',
      'Web Worker',
      'Protobuf',
    ],
    summary:
      '面向科研与办公人群的商业化 AI 文档解析与双语翻译产品，用户上传 PDF / Office / 图片即可完成高精度版式还原、AI 对照翻译、画板图层精修与多格式可编辑导出，覆盖国内及海外市场。',
    highlights: [
      {
        title: '高性能 Markdown 与数学公式渲染引擎',
        metric: '大文档提速 160%+',
        description:
          '针对长篇公式文档主线程解析卡顿痛点，基于 unified 兼容 MathJax / Temml 双引擎，通过 Web Worker Pool 将 AST 解析与公式渲染移出主线程；自研公式、表格、转义与 HTML 导出净化插件。',
      },
      {
        title: '双栏 PDF 导出体积优化',
        metric: '1.78 GB → 108 MB（↓94%）',
        description:
          '定位双栏 PDF 合并时共享资源重复复制导致的体积膨胀问题，重构资源去重与合并链路；在 216 页真实样本中压降体积约 94%，同时完整保留版式、左右顺序与书签。',
      },
      {
        title: 'Office 文档本地虚拟化预览与双文档同步',
        description:
          '基于 OOXML / PDFium / Web Worker 封装 DOCX / PPTX 渐进式分页与虚拟化预览；隔离双文档滚动协调器并合并状态更新，消除双向同步回环抖动；为旧版 DOC / PPT 提供文本 / HTML 提取式降级方案，保障历史格式可读性。',
      },
      {
        title: 'Canvas 图层画板与「魔法消除」状态机',
        metric: 'IndexedDB 本地优先',
        description:
          '支持 OCR / 公式 / 文本编辑与多格式导出，落地 IndexedDB 本地优先 + 云端回退，保障异常刷新 / 中断后编辑进度可恢复；以 Canvas mask 驱动 idle / scheduled / inpainting 三态机，通过防抖调度、绘制追加与快照落盘消除连续涂抹竞态。',
      },
      {
        title: 'PPT AI Agent 多阶段编排与 LLM 对话',
        description:
          '打通主题大纲 AI 优化 → 批量生图 → 人工干预 → 解析入画板的完整链路，落地并发控流、重试取消、已解析复用与失效关系清理，降低重复调用开销并稳定导出可编辑 PPTX；基于 @bufbuild/protobuf/codegenv2 对接类型安全大模型对话 RPC 与会话管理。',
      },
      {
        title: '海外国际站工程化与异步状态治理',
        description:
          '负责多语言路由 / hreflang SEO、global task API 迁移、账户隔离与上传队列 / 缓存 / 轮询清理及跨页恢复治理；落地 Google 登录兜底、401 token 无感刷新重试与 Playwright E2E / Lighthouse 回归校验，保障海外登录与核心转化链路稳定。',
      },
    ],
  },
  {
    id: 'project-doc2x-desktop',
    index: '02',
    title: 'Doc2X 跨端桌面端（Electron + Rust）与 CLI / MCP 工具链',
    role: '跨端核心研发',
    links: [
      {
        label: 'NoEdgeAI/doc2x-mcp',
        href: 'https://github.com/NoEdgeAI/doc2x-mcp',
      },
      {
        label: 'NoEdgeAI/doc2x-cli-skills',
        href: 'https://github.com/NoEdgeAI/doc2x-cli-skills',
      },
    ],
    prLinks: [
      {
        label: 'PR #1',
        href: 'https://github.com/NoEdgeAI/doc2x-cli-skills/pull/1',
      },
      {
        label: 'PR #7',
        href: 'https://github.com/NoEdgeAI/doc2x-cli-skills/pull/7',
      },
      {
        label: 'PR #8',
        href: 'https://github.com/NoEdgeAI/doc2x-cli-skills/pull/8',
      },
    ],
    stack: [
      'Electron',
      'Rust (N-API / WASM)',
      'Nx / Turbo Monorepo',
      'Changesets',
      'OAuth 2.0 / PKCE',
      'CLI / Agent Skills',
      'MCP',
      'Vitest',
    ],
    summary:
      '面向高频本地批量文档处理的跨端客户端与开发者工具链，涵盖 Electron + Rust 原生桌面端、Zotero 7 学术插件及 CLI / Agent Skills / MCP 生态，打通本地批处理与 AI 自动化工作流。',
    highlights: [
      {
        title: 'Rust 双端原生内核与防 OOM 治理',
        metric: '批量扫描提速 5–10×',
        description:
          '同一 Rust 核心分别编译适配浏览器 WASM 与桌面端 N-API；桌面端基于 N-API 实现跨平台批量文件扫描（较纯 Node.js 提速 5–10 倍），并承载原图提取、区域回退渲染与资源替换，通过并发互斥、背压与归档 / 像素上限控制峰值内存。',
      },
      {
        title: 'Electron 桌面架构与系统工具闭环',
        description:
          '维护 Main / Preload / Renderer 类型安全 IPC 桥接、本地文件系统与批量任务暂停恢复；集成截图层、取色器、划词翻译与本地服务，维护 macOS updater helper 与 electron-builder 打包及自动更新发布。',
      },
      {
        title: 'CLI、Agent Skills 与 MCP 工具链',
        metric: 'npm 已发布',
        description:
          '维护已发布至 npm 的 @noedgeai/doc2x-cli 与公开仓库 doc2x-cli-skills，支持 PDF / 图片解析与保留排版翻译、OAuth 2.0 / PKCE 浏览器登录、桌面端本地服务 session 复用及串行批处理控流；参与 stdio / Streamable HTTP MCP 服务的 submit / status / wait 异步任务模型、schema 契约单测与下载白名单安全边界建设。',
      },
      {
        title: '多端 Monorepo、共享库与 Zotero 7 插件',
        description:
          '基于 Nx + pnpm 治理 Web / 桌面 Monorepo，以 Turbo + Changesets + GitHub Packages 维护 doc2x-sdk、markdown-renderer、canvas-richtext、pdf-viewer-core 等核心共享包支撑多端复用；维护 Doc2X Zotero 7 插件，优化 SSE / Socket 连接稳定性及 IndexedDB / pdf-lib / async-mutex 本地解析链路。',
      },
    ],
  },
];

export const resumeEnterprisePortfolio: ResumeEnterprisePortfolio = {
  id: 'project-enterprise',
  index: '03',
  title: '大型政企全栈与复杂 B 端交付',
  role: '前端 / 全栈交付',
  period: '2022.03 – 2024.03',
  stack: [
    'Vue 3',
    'TypeScript',
    'NestJS',
    'Node.js',
    'TCP',
    'WebSocket / MQTT',
    'ECharts / Cesium',
    'iframe 微前端',
  ],
  cases: [
    {
      title: '大型农牧企业智慧牧场',
      category: '全栈交付',
      icon: 'fa-solid fa-globe',
      stack: ['NestJS', 'TCP', 'Cesium / GIS'],
      description:
        '负责核心前端与 NestJS 服务端中间层研发，完成与 Java SSO 微服务鉴权对接，并通过 TCP 实时接收处理海量地理坐标与三维路径数据，稳定支撑前端 GIS / Cesium 空间可视化大屏。',
    },
    {
      title: '大型车企车联网 / 营销 Portal',
      category: '微前端门户',
      icon: 'fa-solid fa-cubes',
      stack: ['iframe 微前端', 'IDASS SSO', 'vue-i18n'],
      description:
        '对接 IDASS 统一身份认证（SSO），基于 iframe 微前端整合多业务子系统，落地 :root 动态主题定制、可拖拽工作台布局与 vue-i18n 多语言切换。',
    },
    {
      title: '大型建材企业 PMIS 管理系统',
      category: '复杂 B 端 + CI/CD',
      icon: 'fa-solid fa-diagram-project',
      stack: ['Vue 3', 'Gantt', 'Node SFTP'],
      description:
        '交付多条件审批流、开源甘特图二次开发与手写 DOM、ResizeObserver + ECharts 响应式适配、KeepAlive + Pinia 页签缓存及扫码登录；搭建 Node.js + node-sftp + Vite 多环境一键自动化部署流水线。',
    },
    {
      title: '工业 IoT 平台设备监控系统',
      category: '实时监控',
      icon: 'fa-solid fa-microchip',
      stack: ['WebSocket', 'MQTT', 'ECharts'],
      description:
        '基于 WebSocket / MQTT 实现设备运行状态实时监控与告警联动，交付 ECharts 可视化看板、工单巡检保养流程及前端导出 Excel，支撑设备日常运维与数据留痕。',
    },
  ],
};
