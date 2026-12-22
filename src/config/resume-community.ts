import type {
  ResumeFeaturedOpenSource,
  ResumePersonalProject,
  ResumeUpstreamContribution,
} from '@/types/resume';

export const resumeUpstreamContributions: ResumeUpstreamContribution[] = [
  {
    project: 'CherryHQ/cherry-studio',
    scaleBadge: '5 万+ Star · 主流开源 AI 桌面客户端',
    icon: '/img/resume/cherry.png',
    prs: [
      {
        label: '#23831',
        href: 'https://github.com/CherryHQ/cherry-studio/pull/23831',
      },
    ],
    description:
      '接入新版 Doc2X 接口实现文档版式转 Markdown，修复应用重启后模型与导出配置丢失问题。',
  },
  {
    project: 'tusen-ai/naive-ui',
    scaleBadge: '1.8 万+ Star · 主流 Vue 3 组件库',
    icon: '/img/resume/naive-ui.svg',
    prs: [
      {
        label: '#5582',
        href: 'https://github.com/tusen-ai/naive-ui/pull/5582',
      },
      {
        label: '#5669',
        href: 'https://github.com/tusen-ai/naive-ui/pull/5669',
      },
    ],
    description:
      '新增分割面板受控尺寸与自定义表单校验提示定位能力，同步贡献中英双语文档与示例。',
  },
  {
    project: 'yukiyokotani/office-open-xml-viewer',
    scaleBadge: '浏览器 Office 文档引擎',
    icon: '/img/resume/ooxml.png',
    prs: [
      {
        label: '#1425',
        href: 'https://github.com/yukiyokotani/office-open-xml-viewer/pull/1425',
      },
      {
        label: '#1437',
        href: 'https://github.com/yukiyokotani/office-open-xml-viewer/pull/1437',
      },
    ],
    description:
      '实现按显示尺寸解码 TIFF 及大图，并修复后台线程传递图片时的内存释放问题，降低长文档预览内存占用。',
  },
];

export const resumeFeaturedOpenSource: ResumeFeaturedOpenSource = {
  id: 'oss-fast-md5-web',
  icon: '/img/resume/fast-md5-web.jpeg',
  name: 'fast-md5-web',
  roleBadge: '独立开发',
  releaseBadge: '已发布至 npm',
  repoUrl: 'https://github.com/XueHua-s/fast-md5-web',
  repoLabel: 'XueHua-s/fast-md5-web',
  stack: ['Rust / WebAssembly', 'Web Worker'],
  highlights: [
    {
      title: '浏览器端大文件并行哈希校验',
      metric: '109 秒 → 6 秒',
      description:
        '基于 Rust + WebAssembly + 多 Web Worker 实现浏览器端 200 MB+ 大文件并行分块 MD5 计算，支持无共享内存环境自动降级并配套 Vitest / Playwright 测试；174 文件实测较 spark-md5 由 109 秒缩至 6 秒且结果完全一致。',
      link: {
        label: '基准测试实录',
        href: 'https://github.com/XueHua-s/fast-md5-web/blob/main/docs/a3d25c4789a9937d8a1fc76c12b61152.png',
      },
    },
  ],
};

export const resumePersonalProjects: ResumePersonalProject[] = [
  {
    id: 'project-raidenshinboot',
    icon: 'ri:sparkling-line',
    name: 'RaidenShinBoot',
    roleBadge: 'Telegram AI 助手与管理后台',
    repo: {
      href: 'https://github.com/XueHua-s/RaidenShinBoot',
      label: 'XueHua-s/RaidenShinBoot',
    },
    summary:
      '基于 TypeScript 自研轻量 AI Agent 调度与异步任务的个人开源实验项目。',
  },
];
