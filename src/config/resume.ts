import type { ResumeData } from '@/types/resume';
import {
  resumeFeaturedOpenSource,
  resumePersonalProjects,
  resumeUpstreamContributions,
} from './resume-community';
import { resumeExperiences } from './resume-experience';

export const resumeSections = {
  skills: { text: '专业技能', icon: 'ri:equalizer-line' },
  experience: { text: '工作经历与核心交付', icon: 'ri:briefcase-4-line' },
  'open-source': { text: '开源贡献与个人项目', icon: 'ri:git-branch-line' },
  education: { text: '教育背景', icon: 'ri:graduation-cap-line' },
} as const;

function sectionHeading(slug: keyof typeof resumeSections) {
  return { depth: 2, slug, text: resumeSections[slug].text };
}

export const resumeData: ResumeData = {
  profile: {
    pageTitle: 'snow · AI 应用全栈工程师',
    description:
      'snow 的 AI 应用全栈工程师简历。4 年+ 全栈研发经验，主攻 TypeScript / React / Node.js 与 AI 产品交付，兼具 Go / Rust 服务端与 Electron 跨端能力。曾任 Doc2X（武汉智识无垠）全栈工程师 · C 端开发负责人（平台累计处理数十亿页文档，C 端日活 5 万），2024 年带 2 人小组搭建多端共享架构，2025 年起借共享组件与 AI 工具提效独立负责全端及 AI 后端交付，先后上线 RAG 问答、PPT 生成、图片「魔法消除」等核心功能；此前为上汽集团、现代牧业、上海城建交付企业级系统。',
    displayName: 'snow',
    role: 'AI 应用全栈工程师 · 主攻 TypeScript / React · Node.js 全栈与 AI 交付 · 纵深 Go / Rust / Electron',
    positioning:
      '4 年+ AI 应用全栈工程师，主攻 TypeScript / React / Node.js，兼具 Go / Rust 后端与 Electron 跨端能力。任 Doc2X C 端开发负责人（平台累计处理数十亿页文档，C 端日活 5 万），2024 年带 2 人小组搭建多端共享架构，2025 年起借共享组件与 AI 工具提效独立负责全端及 AI 后端交付，先后上线 RAG 问答、PPT 生成、魔法消除，并将长文档 PDF 体积减重 94%、桌面冷启动提速 80%；此前为上汽、现代牧业、上海城建交付企业级全栈系统。',
    experienceBadge: '4 年以上经验',
    updated: '2026-12',
    privacyNote: '这是公开版简历。如需完整 PDF，欢迎邮件联系。',
    contact: {
      email: 'xuehualjx@gmail.com',
      githubUrl: 'https://github.com/XueHua-s',
      githubHandle: 'github.com/XueHua-s',
    },
  },
  skills: [
    {
      title: 'Web 全栈主栈',
      icon: 'ri:code-s-slash-line',
      summary:
        '主用 React 与 TypeScript 构建高密度文档编辑与多语言国际站，基于 NestJS 与 Vue 3 交付企业级系统，以 Monorepo 治理多端共享架构。',
      coreSkills: ['TypeScript', 'React', 'Node.js (NestJS)', 'Vue 3'],
      ecosystemSkills: [
        'Canvas / Web Worker / IndexedDB',
        'i18n / SEO',
        'Nx / Turborepo',
      ],
    },
    {
      title: 'AI 应用与后端',
      icon: 'ri:server-line',
      summary:
        '独立开发流式 RAG 对话、PPT 编排与 Rust 图像修复微服务，落地前后端协议契约、安全授权及 MCP / Agent Skills 开发者生态。',
      coreSkills: [
        'RAG / 流式对话',
        'AI Agent (MCP / Skills)',
        'Go (Gin)',
        'Rust (Actix / N-API / WASM)',
      ],
      ecosystemSkills: ['Protobuf', 'OAuth 2.0 / PKCE'],
    },
    {
      title: '跨端、数据与工程',
      icon: 'ri:database-2-line',
      summary:
        '主导 Electron 桌面端启动优化与发版交付，负责关系型/缓存数据建模、容器化上线以及自动化回归测试门禁。',
      coreSkills: ['Electron', 'PostgreSQL', 'Redis', 'Docker'],
      ecosystemSkills: ['MySQL', 'CI/CD', 'Playwright / Vitest'],
    },
  ],
  experiences: resumeExperiences,
  featuredOpenSource: resumeFeaturedOpenSource,
  upstreamContributions: resumeUpstreamContributions,
  personalProjects: resumePersonalProjects,
  education: [
    {
      school: '国家开放大学',
      degree: '计算机科学与技术 · 非全日制本科',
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
    sectionHeading('skills'),
    sectionHeading('experience'),
    ...resumeExperiences.flatMap((experience) => [
      { depth: 3 as const, slug: experience.id, text: experience.company },
      ...(experience.deliverableGroups ?? []).map((group) => ({
        depth: 3 as const,
        slug: group.id,
        text: group.title,
      })),
    ]),
    sectionHeading('open-source'),
    { depth: 3, slug: 'oss-upstream-prs', text: '已合并的主流开源贡献' },
    {
      depth: 3,
      slug: resumeFeaturedOpenSource.id,
      text: resumeFeaturedOpenSource.name,
    },
    ...resumePersonalProjects.map((project) => ({
      depth: 3 as const,
      slug: project.id,
      text: project.name,
    })),
    sectionHeading('education'),
  ],
};
