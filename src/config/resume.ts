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

const experiences: ResumeData['experiences'] = [
  {
    id: 'exp-doc2x',
    company: '武汉市智识无根科技有限公司',
    brand: 'Doc2X / NoEdgeAI',
    icon: '/img/resume/doc2x.png',
    role: 'C 端开发负责人 · 后端开发 · Web 客户端开发 · 桌面客户端开发',
    period: '2024.04 – 2026.10',
    summary:
      '负责 Doc2X 面向个人用户的国内站、国际站和桌面客户端开发。用户可以对照阅读论文原文和译文，边读边提问，按大纲生成可编辑的演示文稿，也能擦除图片中的多余内容。',
  },
  {
    id: 'exp-enterprise',
    company: '苏州奔雷云信息科技有限公司',
    icon: 'ri:building-4-line',
    role: 'Node.js 全栈工程师',
    period: '2022.03 – 2024.03',
    summary:
      '开发智慧牧场定位系统，让管理人员能在地图上实时查看位置和移动轨迹。为车企、建材企业和工业客户开发业务门户、项目管理系统和设备监控看板。',
  },
];

export const resumeSections = {
  experience: { text: '工作经历', icon: 'ri:briefcase-4-line' },
  skills: { text: '专业技能', icon: 'ri:equalizer-line' },
  projects: { text: '核心商业项目', icon: 'ri:folder-3-line' },
  'personal-projects': {
    text: '个人全栈项目',
    icon: 'ri:sparkling-line',
  },
  'open-source': { text: '开源与社区贡献', icon: 'ri:git-branch-line' },
  education: { text: '教育背景', icon: 'ri:graduation-cap-line' },
} as const;

function sectionHeading(slug: keyof typeof resumeSections) {
  return { depth: 2, slug, text: resumeSections[slug].text };
}

export const resumeData: ResumeData = {
  profile: {
    pageTitle: 'snow · AI 应用全栈工程师',
    description:
      'snow 的 AI 应用全栈工程师简历。曾任 Doc2X C 端开发负责人，负责文档问答、PPT 生成、图片「魔法消除」等功能的 AI Agent 后端开发，以及 React 网页端和桌面客户端开发。此前在苏州奔雷云担任 Node.js 全栈工程师。',
    displayName: 'snow',
    role: 'AI 应用全栈工程师 · Go / Rust / TypeScript · React / Electron / Gin',
    positioning:
      '我曾任 Doc2X C 端开发负责人，负责 AI Agent 后端开发，涵盖文档问答、PPT 生成和图片「魔法消除」等功能。我还用 React 开发了 Web 客户端，并在桌面端实现了论文批量处理。',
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
      title: '后端与 AI 应用',
      icon: 'ri:server-line',
      summary:
        '开发 AI Agent 后端服务，将知识库检索接入流式对话，处理 PPT 批量配图和图像修复任务。为 Telegram 机器人实现工具调用、权限校验和长期记忆检索。',
      coreSkills: ['Go', 'Gin', 'Rust', 'Actix Web', 'Node.js', 'NestJS'],
      ecosystemSkills: [
        'RAG',
        'Hono',
        'Protobuf',
        'MCP',
        'Agent Skills',
        'n8n',
      ],
    },
    {
      title: '数据与部署',
      icon: 'ri:database-2-line',
      summary:
        '设计数据表与角色权限，用队列处理后台任务并去重，部署容器化服务。',
      coreSkills: ['PostgreSQL', 'MySQL', 'Redis', 'BullMQ', 'Docker'],
      ecosystemSkills: [
        'pgvector',
        'Drizzle',
        'SQLx',
        'Supabase',
        'Cloudflare',
      ],
    },
    {
      title: 'Web 前端',
      icon: 'ri:code-s-slash-line',
      summary:
        '在 Doc2X 主要用 React 和 TypeScript 优化原文与译文的同步滚动，开发画板编辑和进度恢复功能。此前在奔雷云用 Vue 3 开发建材企业项目管理系统。',
      coreSkills: ['React', 'TypeScript', 'Canvas'],
      ecosystemSkills: [
        'Vue 3',
        'Web Worker',
        'IndexedDB',
        'Puppeteer',
        'Playwright',
      ],
    },
    {
      title: '桌面客户端与开发工具',
      icon: 'ri:computer-line',
      summary:
        '用 Rust 加速桌面端文件扫描，让网页和桌面端共用图像处理代码。开发批量翻译工具。',
      coreSkills: ['Electron', 'Rust', 'N-API', 'WebAssembly'],
      ecosystemSkills: ['IPC', 'CLI', 'OAuth 2.0', 'Vitest', 'Nx', 'Turborepo'],
    },
  ],
  experiences,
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
    sectionHeading('experience'),
    ...experiences.map(({ id, company }) => ({
      depth: 3,
      slug: id,
      text: company,
    })),
    sectionHeading('skills'),
    sectionHeading('projects'),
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
    sectionHeading('personal-projects'),
    ...resumePersonalProjects.map((project) => ({
      depth: 3 as const,
      slug: project.id,
      text: project.name,
    })),
    sectionHeading('open-source'),
    {
      depth: 3,
      slug: resumeFeaturedOpenSource.id,
      text: resumeFeaturedOpenSource.name,
    },
    { depth: 3, slug: 'oss-upstream-prs', text: '已合并的开源贡献' },
    sectionHeading('education'),
  ],
};
