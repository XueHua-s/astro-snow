import type {
  ResumeEnterprisePortfolio,
  ResumeFeaturedProject,
} from '@/types/resume';

export const resumeFeaturedProjects: ResumeFeaturedProject[] = [
  {
    id: 'project-doc2x-web',
    icon: '/img/resume/doc2x.png',
    index: '01',
    title: 'Doc2X 智能文档处理与在线编辑',
    role: 'C 端开发负责人 · AI Agent 后端与 Web 客户端开发',
    links: [
      { label: '产品官网 · 国际站', href: 'https://doc2x.com/' },
      {
        label: '产品官网 · 国内站',
        href: 'https://doc2x.noedgeai.com/',
      },
    ],
    stack: [
      'Go',
      'Gin',
      'Rust',
      'Actix Web',
      'RAG',
      'React',
      'TypeScript',
      'Canvas',
      'Puppeteer',
      'Docker',
    ],
    summary:
      '负责文档问答、PPT 生成和图片「魔法消除」等功能的 AI Agent 后端开发。用 React 和 TypeScript 开发 Doc2X Web 客户端，实现双语预览和画板编辑，优化双语 PDF 导出。',
    highlights: [
      {
        title: '文档问答与流式对话',
        description:
          '用 Go 和 Gin 开发流式对话微服务。用户提问后，服务从知识库检索相关原文，交给模型生成回答（RAG），再将回答逐段推送到页面。根据 Protobuf 接口定义生成 TypeScript RPC 客户端，在前端发送对话请求并管理会话。',
      },
      {
        title: '从主题生成可编辑的 PPT',
        description:
          '设计并实现 PPT 生成的后端流程，支持按主题生成大纲和批量配图。用户可以修改大纲、更换配图，在画板中编辑并导出 PPTX，也可以中途取消任务。后端限制同时生成的图片数量，失败重试时复用已解析的页面，减少重复处理。',
      },
      {
        title: '图片「魔法消除」',
        description:
          '用 Rust 和 Actix Web 开发图像修复微服务，自动填补用户涂抹的区域。用户在画板上涂抹时，前端根据 Canvas 笔迹生成遮罩并提交给服务。等待修复结果时保留新增笔迹，防止旧结果覆盖后续修改。',
      },
      {
        title: '对话服务部署',
        description:
          '用 Docker 打包对话服务，部署到 Cloudflare，并接入团队已有的分布式网关。',
      },
      {
        title: '双栏 PDF 导出',
        description:
          '合并原文和译文时，同一份资源会被重复写入。改为复用共享资源后，导出的 PDF 体积缩小，版式和书签保持不变。',
      },
      {
        title: '长文档与双语预览',
        description:
          '将 Markdown 解析和数学公式渲染移到 Web Worker，加快长文档的公式渲染，减少页面卡顿。按需加载 Word 和 PPT 页面，合并原文与译文的滚动更新，解决同步滚动时的抖动。',
      },
      {
        title: '画板编辑与进度恢复',
        description:
          '支持编辑 OCR 识别出的文字和公式，撤销或重做修改。用 IndexedDB 保存画板编辑历史，刷新后优先恢复本地进度，记录缺失时再读取云端数据。',
      },
      {
        title: '国际站与翻译进度恢复',
        description:
          '开发多语言页面，接入 Google 登录。用户切换页面后可以继续查看翻译进度，切换账号时清理上一位用户的缓存。',
      },
      {
        title: '论文翻译与搜索引擎优化（SEO）',
        description:
          '用 Puppeteer 自动采集论文，调用翻译服务生成译文，再将结果发布为可供搜索引擎收录的静态页面。',
      },
    ],
  },
  {
    id: 'project-doc2x-desktop',
    icon: '/img/resume/doc2x.png',
    index: '02',
    title: 'Doc2X 桌面客户端与开发者工具',
    role: 'Electron 桌面客户端与 Rust 开发',
    links: [
      {
        label: 'API 文档',
        href: 'https://doc2x.noedgeai.com/help/zh-cn/api/doc2x-api-interface.html',
      },
      {
        label: '公开工具仓库 · doc2x-mcp',
        href: 'https://github.com/NoEdgeAI/doc2x-mcp',
      },
      {
        label: '公开工具仓库 · doc2x-cli-skills',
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
      'Rust',
      'N-API',
      'WebAssembly',
      'CLI',
      'MCP',
      'OAuth 2.0 / PKCE',
      'Agent Skills',
    ],
    summary:
      '面向批量处理论文的用户开发桌面客户端，并为命令行、Zotero 和 AI 工具提供文档解析与翻译功能。',
    highlights: [
      {
        title: '桌面端批量文件扫描',
        description:
          '用 Rust 重写文件扫描模块，供 Electron 通过 N-API 调用。与原来的 Node.js 实现相比，批量扫描文件更快。',
      },
      {
        title: '网页与桌面端共用的 Rust 图像处理模块',
        description:
          '用 Rust 实现原图提取、局部渲染和导出时的图片替换。Electron 调用原生扩展，浏览器使用同一套代码编译出的 WebAssembly 模块。批量处理大图时限制同时处理的文件数和像素总量，控制峰值内存。',
      },
      {
        title: '命令行批量翻译',
        metric: 'CLI 已发布到 npm',
        description:
          '维护 Doc2X CLI，支持通过浏览器登录或复用桌面端的登录状态。按服务端并发限制逐个提交文件，可跳过已有结果，也可在单项失败后继续处理，最后汇总失败项。',
      },
      {
        title: 'Agent Skills 与 MCP 服务',
        description:
          '编写 Agent Skills，让 Claude Code 和 Codex 调用 CLI 解析和翻译文档。参与开发 MCP 服务，支持提交任务、查询进度和获取结果。',
      },
      {
        title: '桌面客户端与共享组件',
        description:
          '用 Nx 管理网页和桌面端工程，维护共享 SDK、文档渲染、画板和 PDF 预览组件。实现文件读写、任务暂停与恢复、截图、取色和划词翻译。维护进程间通信、应用打包和 macOS 自动更新。改善 Zotero 7 插件长时间解析论文时的连接稳定性。',
      },
    ],
  },
];

export const resumeEnterprisePortfolio: ResumeEnterprisePortfolio = {
  id: 'project-enterprise',
  icon: 'ri:building-4-line',
  index: '03',
  title: '智慧牧场与企业管理系统',
  role: 'NestJS 后端与 Web 前端开发',
  period: '2022.03 – 2024.03',
  stack: [
    'NestJS',
    'Node.js',
    'Vue 3',
    'TypeScript',
    'TCP',
    'WebSocket / MQTT',
    'ECharts / Cesium',
    'iframe 微前端',
  ],
  cases: [
    {
      title: '智慧牧场定位系统',
      category: '全栈开发',
      icon: 'ri:global-line',
      stack: ['NestJS', 'TCP', 'Cesium / GIS'],
      description:
        '在 NestJS 中间层对接已有的 Java 单点登录服务，通过 TCP 接收并处理坐标和三维轨迹数据。用 Cesium 在地图上实时展示位置和移动路线。',
    },
    {
      title: '车联网与营销门户',
      category: '微前端门户',
      icon: 'ri:car-line',
      stack: ['iframe 微前端', 'IDASS SSO', 'vue-i18n'],
      description:
        '接入统一登录，把多个业务系统整合到同一个工作台。用户可以拖动模块调整布局，切换主题和语言。',
    },
    {
      title: '建材企业项目管理系统',
      category: '业务开发与部署',
      icon: 'ri:building-2-line',
      stack: ['Vue 3', 'Gantt', 'Node SFTP'],
      description:
        '用 Vue 3 开发多条件审批、甘特图和扫码登录功能。用 Node.js 和 SFTP 编写部署脚本，将打包和上传合并为一步，支持多个环境。',
    },
    {
      title: '工业设备监控平台',
      category: '实时监控',
      icon: 'ri:cpu-line',
      stack: ['WebSocket', 'MQTT', 'ECharts'],
      description:
        '用 WebSocket 和 MQTT 接收设备状态并展示告警。运维人员可以在看板查看异常、安排巡检和保养，并导出记录。',
    },
  ],
};
