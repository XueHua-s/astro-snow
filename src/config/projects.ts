import type { ProjectsConfig } from '@/types/projects';

export const projectsConfig: ProjectsConfig = {
  username: 'XueHua-s',
  includeForks: ['PixelOS-17-Xiaomi-Mi6-sagit'],
  excludeRepos: [
    'XueHua-s.github.io',
    'XueHua-s',
    'issue-assets',
    '-',
    'snow-new-api',
    'rustlings',
    'LeetCodeJournal',
  ],
  overrides: {
    'fast-md5-web': {
      tier: 'hero',
      domain: 'wasm-perf',
      order: 1,
      pinned: true,
      exhibitShape: 'prism',
      accentColor: '#e9536a',
      icon: '/img/projects/icons/fast-md5-web.svg',
      demoUrl: 'https://www.npmjs.com/package/fast-md5-web',
      summaryZh:
        '基于 Rust WebAssembly 与 Web Worker Pool 的浏览器端大文件 MD5 引擎，174 个文件实测较 spark-md5 提速 16 倍。',
      highlights: [
        'Rust 编译 WASM 分块流式计算，后台无阻塞处理 200 MB 以上大文件哈希',
        '优先使用 SharedArrayBuffer 零拷贝传输，不支持时自动降级为消息通道',
        '已发布 ESM-only npm 包，174 文件批量基准测试 6.33 秒且校验结果全量一致',
      ],
    },
    svg2lottie: {
      tier: 'hero',
      domain: 'wasm-perf',
      order: 2,
      exhibitShape: 'ribbons',
      accentColor: '#38a3db',
      icon: '/img/projects/icons/svg2lottie.svg',
      demoUrl: 'https://svg2lottie.pages.dev/',
      blogPostUrl: '/blog/post/50',
      cover: '/img/svg2lottie/playground-icon-dogfood.webp',
      summaryZh:
        '用 Rust + WASM 打造的 CSS 动画 SVG 转 Lottie JSON 编译器，专为 AI Coding Agent、Web 与 React Native 动效工作流设计。',
      highlights: [
        '人与 AI 仅维护可读 SVG + CSS 源码，构建期确定性输出标准 Lottie v5 JSON',
        '修复 lottie-android 流式解析键序陷阱（ty 置顶），通过 Android / iOS 真机模拟器验证',
        '配套在线实时 Playground、中文动效示例库、/llms.txt 及可安装的 Agent Skill',
      ],
    },
    DroidXRay: {
      tier: 'hero',
      domain: 'ai-agent',
      order: 3,
      exhibitShape: 'radar',
      accentColor: '#56b4e9',
      icon: '/img/projects/icons/droidxray.svg',
      blogPostUrl: '/blog/post/52',
      cover: '/img/droidxray/overview-mi6-topology.webp',
      summaryZh:
        '一行依赖零侵入接入的 Android 进程内调试微内核：对 Claude Code / Cursor 暴露 14 个 MCP 工具，同时内嵌 113 KB 浏览器调试台。',
      highlights: [
        '100% 纯 Kotlin 零三方运行时依赖，自研内置 HTTP/SSE 服务，Release 切换 noop 空壳零残留',
        '6 大进程内探针：抓包并在线 Mock OkHttp、编辑 Room/SQLite 与 MMKV/DataStore、透视 Compose 树',
        '已发布 Maven Central、npm bridge 与 JitPack，在小米 6 Android 17 真机完成端到端验收',
      ],
    },
    'dsh-bybit-ai-quant': {
      tier: 'hero',
      domain: 'ai-agent',
      order: 4,
      exhibitShape: 'towers',
      accentColor: '#f18bb3',
      icon: '/img/projects/icons/dsh-bybit-ai-quant.svg',
      summaryZh:
        '安全优先的 Bybit 量化研究、多角色 AI 投研与 NautilusTrader 离线回测插件，结合 TypeScript 面板与独立 Python 策略引擎。',
      highlights: [
        'Nx + pnpm + uv 混合工程，联动浏览器量化看板与 NautilusTrader 确定性离线回测引擎',
        '默认 Testnet 只读预览模式，托管宿主与下单路径物理隔离，严格门控风险边界',
        '内置多角色 AI 投研技能包与可验证的 GitHub 源码审计链路',
      ],
    },
    RaidenShinBoot: {
      tier: 'hero',
      domain: 'ai-agent',
      order: 5,
      exhibitShape: 'orb',
      accentColor: '#a78bfa',
      summaryZh:
        '《原神》雷电真人格驱动的 Telegram AI Agent Monorepo，自研轻量调度引擎与 pgvector 向量记忆检索，配套 React 19 管理后台。',
      highlights: [
        '自研 TypeScript Agent Harness：规则快速分流搜索与生图，复杂意图由模型带权限校验调用工具',
        'PostgreSQL + Drizzle + pgvector 长期记忆，搭配本地 BGE-small-zh embedding 与 BullMQ 队列',
        'grammY Bot + Hono 类型安全 API + React 19 / Refine v4 审计后台，支持按群独立切换模型',
      ],
    },
    sfacgSaveForMarkdown: {
      tier: 'showcase',
      domain: 'acg-web',
      order: 1,
      exhibitShape: 'monolith',
      accentColor: '#ff7fa8',
      summaryZh:
        '菠萝包轻小说（SFACG）整本 Markdown 导出工具，支持多线程并发抓取、按卷自动归档与单文件/分目录双导出模式。',
      highlights: [
        '可配置并发线程数，大幅提升长篇轻小说整本导出效率',
        '自动按卷册结构组织章节，支持单文件合并与分章节文件夹两种输出模式',
        '内置跨平台文件名安全清洗，方便导入本地阅读器或知识库',
      ],
    },
    sfCollectionHistory: {
      tier: 'showcase',
      domain: 'acg-web',
      order: 2,
      exhibitShape: 'monolith',
      accentColor: '#38bdf8',
      summaryZh:
        '菠萝包轻小说收藏趋势与竞品对比分析站，Rust Actix-Web 后端驱动定时采集，Next.js SSG 呈现多维榜单与增长曲线。',
      highlights: [
        'Actix-Web + SQLx + MySQL 三层服务端架构，通过 Cron 每日定时维护收藏快照',
        'Cheerio 采集脚本配合 Next.js + TailwindCSS + Ant Design 静态分析前端',
        '为轻小说作者提供实时收藏涨幅追踪与同品类作品对比视图',
      ],
    },
    'astro-snow': {
      tier: 'showcase',
      domain: 'acg-web',
      order: 3,
      exhibitShape: 'monolith',
      accentColor: '#ed6ea0',
      icon: '/img/projects/icons/astro-snow.webp',
      demoUrl: 'https://xhblog.top/',
      blogPostUrl: '/blog/post/40',
      summaryZh:
        '你正在浏览的二次元粉蓝液态玻璃个人博客主题，基于 Astro 5 + React 19 + TypeScript 打造，集成 3D 展台、AI 摘要与离线搜索。',
      highlights: [
        'Astro 5 静态优先架构搭配 React 19 交互岛屿与自定义 Liquid Glass 视觉系统',
        '内置构建期 LQIP 渐变占位、AI 文章摘要、语义相似度推荐与 Pagefind 检索',
        '支持明暗主题圆形 View Transition 过渡与 GitHub Actions 自动化缓存部署',
      ],
    },
    'PixelOS-17-Xiaomi-Mi6-sagit': {
      tier: 'showcase',
      domain: 'systems',
      order: 4,
      exhibitShape: 'monolith',
      accentColor: '#4cc3f7',
      icon: '/img/projects/icons/pixelos-mi6-sagit.svg',
      blogPostUrl: '/blog/post/51',
      cover: '/img/pixelos-mi6-a17/geek-panel-hud.webp',
      summaryZh:
        '为 2017 年经典机型小米 6（骁龙 835 / Linux 4.4 内核）移植的 Android 17 PixelOS 非官方系统，累计 65 份内核与系统补丁。',
      highlights: [
        '向 Linux 4.4.302 反向移植 MADV_WIPEONFORK、SELinux v30 与 F_SEAL_FUTURE_WRITE 等关键特性',
        '打通基于 F2FS uncrypt 的 GitHub 在线一键 OTA 升级，绕开旧版 TWRP 解密限制',
        '集成免 Root 极客性能浮窗、游戏旁路供电、充电上限保护与耳机开盖弹窗',
      ],
    },
    'Server-Status-Panel': {
      tier: 'showcase',
      domain: 'tooling',
      order: 5,
      exhibitShape: 'monolith',
      accentColor: '#60a5fa',
      summaryZh:
        '面向公网的轻量免登录 Linux 服务器遥测面板，基于 React + Elysia + Bun，通过 WebSocket 每秒实时推送主机基础指标。',
      highlights: [
        '实时监测 CPU 每核频率/温度、内存、语义化 SSD/eMMC 存储及主网/Docker/Tailscale 流量',
        '全链路 WebSocket 推送与指数退避断线重连，零 HTTP 轮询开销',
        '中文霓虹界面配合 Canvas 粒子背景与移动端响应式布局',
      ],
    },
    // 默认隐藏；如需在开源展台中公开展示，将 hidden 改为 false 即可立即生效。
    'ouchn-learn': {
      tier: 'showcase',
      domain: 'ai-agent',
      order: 99,
      hidden: true,
      exhibitShape: 'monolith',
      accentColor: '#f472b6',
      summaryZh: '国家开放教育平台辅助学习与 AI 答题 Agent 油猴脚本。',
      highlights: [
        'TypeScript 油猴脚本搭配 Python 辅助服务',
        '支持自动化学习进度管理与 AI 题库辅助解析',
      ],
    },
  },
};
