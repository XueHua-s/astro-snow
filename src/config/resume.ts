import type { ResumeData } from '@/types/resume';
import {
  resumeFeaturedOpenSource,
  resumePersonalProjects,
  resumeUpstreamContributions,
} from './resume-community';
import {
  resumeEnterprisePortfolio,
  resumeFeaturedProjects,
} from './resume-projects';

export const resumeData: ResumeData = {
  profile: {
    pageTitle: 'snow Resume',
    description:
      'snow 的公开简历：前端 / 全栈工程师，React / TypeScript、Electron / Rust 跨端与 AI 文档工作流工程实践。',
    displayName: 'snow',
    role: '前端 / 全栈工程师 · React / TypeScript · Electron / Rust · Node.js',
    positioning:
      '4 年+ 商业化全栈与跨端研发经验，深耕 AI 文档解析翻译平台（Web / Electron + Rust / CLI & MCP），专注底层渲染性能攻坚与可验证的开源工程落地。',
    experienceBadge: '4 年+ 经验',
    updated: '2026-12',
    privacyNote:
      '本页为公网脱敏简历；如需完整 PDF 简历或交流合作，欢迎通过邮件联系。',
    contact: {
      email: 'xuehualjx@gmail.com',
      githubUrl: 'https://github.com/XueHua-s',
      githubHandle: 'github.com/XueHua-s',
    },
  },
  metrics: [
    {
      value: '4+ 年',
      label: '商业化研发',
      detail: 'Web / Electron / 全栈交付',
    },
    {
      value: '160%+',
      label: '公式渲染提速',
      detail: 'Web Worker Pool 离主线程',
    },
    {
      value: '94% ↓',
      label: 'PDF 导出瘦身',
      detail: '1.78 GB → 108 MB（216 页）',
    },
    {
      value: '5–10× / 16×',
      label: 'Rust 原生提速',
      detail: 'N-API 扫描 & WASM 哈希 ★98',
    },
  ],
  strengths: [
    {
      icon: 'fa-solid fa-layer-group',
      title: '商业化 AI 产品深度落地',
      metric: 'Web · Electron · CLI / MCP',
      body: '核心深耕 AI 文档解析与双语翻译产品 Doc2X（国内 / 国际站、Electron 桌面端、Zotero 7 插件及 CLI / MCP 工具链），兼具 Node.js / NestJS 全栈交付与 Rust 跨端原生能力。',
    },
    {
      icon: 'fa-solid fa-gauge-high',
      title: '底层性能与复杂架构攻坚',
      metric: 'Worker Pool · 状态机 · 防 OOM',
      body: '主导离主线程公式渲染、Canvas 魔法消除三态机与 PPT AI Agent 多阶段编排；落地双栏 PDF 导出体积压降约 94% 及 Rust N-API 批量扫描防 OOM 背压治理。',
    },
    {
      icon: 'fa-solid fa-code-branch',
      title: '开源工程力公开可验',
      metric: '★98 · ★54k+ · ★18.6k',
      body: '独立开源 npm 性能库 fast-md5-web（较 spark-md5 提速 8–16×）；向 Cherry Studio、office-open-xml-viewer、Naive UI 与 moe-copy-ai 合入多项核心改进。',
    },
  ],
  skills: [
    {
      title: '前端与交互',
      icon: 'fa-solid fa-code',
      summary:
        '复杂文档本地预览、Canvas 图层画板、双文档同步、iframe 微前端、i18n / hreflang SEO 与渲染性能优化商业实战。',
      coreSkills: [
        'React',
        'TypeScript',
        'Vue 3',
        'Tailwind CSS',
        'Ant Design',
        'Zustand / Pinia',
        'Vite',
      ],
      ecosystemSkills: [
        'Canvas',
        'Web Worker',
        'IndexedDB',
        'Next.js',
        'i18n / hreflang SEO',
      ],
    },
    {
      title: '桌面与 Rust',
      icon: 'fa-solid fa-desktop',
      summary:
        'Electron 类型安全 IPC 与本地服务闭环，Rust N-API / WASM 双端原生内核、跨平台批量扫描与零拷贝内存治理。',
      coreSkills: [
        'Electron',
        'Main / Preload / Renderer IPC',
        'Rust (N-API / WASM)',
        'SharedArrayBuffer',
      ],
      ecosystemSkills: [
        '跨平台文件扫描',
        'electron-builder',
        '自动更新',
        'Tauri 架构与迁移边界',
      ],
    },
    {
      title: '全栈与数据',
      icon: 'fa-solid fa-server',
      summary:
        'Node.js / NestJS 服务端中间层、TCP 实时流、OAuth 2.0 / PKCE 与 CLI 服务；数据建模、向量检索与幂等任务队列。',
      coreSkills: [
        'Node.js',
        'NestJS',
        'OAuth 2.0 / PKCE',
        'PostgreSQL',
        'Redis / BullMQ',
        'Supabase (Auth / RLS / Edge Functions)',
      ],
      ecosystemSkills: [
        'Drizzle',
        'pgvector',
        'Hono',
        'Bun / Elysia',
        'Rust Actix-Web / SQLx',
        'MySQL',
      ],
    },
    {
      title: 'AI 与工程化',
      icon: 'fa-solid fa-wand-magic-sparkles',
      summary:
        'AI Agent 多阶段工作流编排、Protobuf RPC 对话与 CLI / Agent Skills / MCP 工具链；深度使用 Claude Code / Codex CLI / Antigravity / n8n 提效。',
      coreSkills: [
        'AI Agent 编排',
        'Protobuf RPC',
        'CLI / Agent Skills',
        'MCP (stdio / Streamable HTTP)',
        'Nx / Turbo Monorepo',
      ],
      ecosystemSkills: [
        'Claude Code / Codex / Antigravity / n8n',
        'Changesets',
        'Vitest / Playwright E2E',
        'Docker / CI/CD',
      ],
    },
  ],
  experiences: [
    {
      id: 'exp-doc2x',
      company: 'Doc2X / NoEdgeAI',
      role: '前端开发工程师 · 核心 Web / 跨端桌面研发',
      period: '2024.04 – 2026.10',
      summary:
        '担任 Doc2X C 端前端与跨端核心研发，覆盖国内站、国际站、Electron 桌面端、Zotero 7 学术插件及 CLI / Agent Skills / MCP 工具链；负责复杂文档渲染引擎、画板与 AI Agent 交互架构、Rust 双端原生内核及多端 Monorepo 工程治理（详见项目 01–02）。',
      scopes: [
        '国内站 & 国际站',
        'Electron + Rust 桌面端',
        'Zotero 7 学术插件',
        'CLI / Agent Skills / MCP',
        'Nx / Turbo Monorepo',
      ],
    },
    {
      id: 'exp-enterprise',
      company: '政企 B 端与全栈项目交付',
      role: '前端 / 全栈开发工程师',
      period: '2022.03 – 2024.03',
      summary:
        '负责大型政企 B 端与全栈项目多阶段交付，覆盖农牧、车企、建材与工业 IoT 场景的核心前端架构、NestJS 服务端中间层研发及多环境自动化部署落地（详见项目 03）。',
      scopes: [
        'NestJS 全栈中间层',
        'GIS / Cesium 空间大屏',
        'iframe 微前端门户',
        '工业 IoT 实时监控',
        '多环境自动化部署',
      ],
    },
  ],
  featuredProjects: resumeFeaturedProjects,
  enterprisePortfolio: resumeEnterprisePortfolio,
  featuredOpenSource: resumeFeaturedOpenSource,
  upstreamContributions: resumeUpstreamContributions,
  personalProjects: resumePersonalProjects,
  education: [
    {
      school: '国家开放大学',
      degree: '非全日制本科',
      period: '2025.09 – 2028.01（预计）',
      status: '在读',
    },
    {
      school: '襄阳汽车职业技术学院',
      degree: '移动通信 · 全日制专科',
      period: '2020.06 – 2022.09',
      status: '已毕业',
    },
  ],
  headings: [
    { depth: 2, slug: 'skills', text: '专业技能' },
    { depth: 2, slug: 'experience', text: '工作经历' },
    { depth: 3, slug: 'exp-doc2x', text: 'Doc2X / NoEdgeAI' },
    { depth: 3, slug: 'exp-enterprise', text: '政企 B 端与全栈项目交付' },
    { depth: 2, slug: 'projects', text: '核心商业项目' },
    ...resumeFeaturedProjects.map((project) => ({
      depth: 3 as const,
      slug: project.id,
      text: project.title,
    })),
    {
      depth: 3,
      slug: resumeEnterprisePortfolio.id,
      text: resumeEnterprisePortfolio.title,
    },
    { depth: 2, slug: 'open-source', text: '开源与社区贡献' },
    {
      depth: 3,
      slug: resumeFeaturedOpenSource.id,
      text: resumeFeaturedOpenSource.name,
    },
    { depth: 3, slug: 'oss-upstream-prs', text: '已合并外部 PR' },
    { depth: 2, slug: 'personal-projects', text: '个人全栈作品' },
    ...resumePersonalProjects.map((project) => ({
      depth: 3 as const,
      slug: project.id,
      text: project.name,
    })),
    { depth: 2, slug: 'education', text: '教育背景' },
  ],
};
