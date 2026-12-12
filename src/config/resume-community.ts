import type {
  ResumeFeaturedOpenSource,
  ResumePersonalProject,
  ResumeUpstreamContribution,
} from '@/types/resume';

export const resumeFeaturedOpenSource: ResumeFeaturedOpenSource = {
  id: 'oss-fast-md5-web',
  icon: '/img/resume/fast-md5-web.jpeg',
  name: 'fast-md5-web',
  roleBadge: '独立开发',
  releaseBadge: '已发布到 npm',
  repoUrl: 'https://github.com/XueHua-s/fast-md5-web',
  repoLabel: 'XueHua-s/fast-md5-web',
  stack: [
    'Rust',
    'WebAssembly',
    'SharedArrayBuffer',
    'Web Worker Pool',
    'TypeScript',
    'Vitest / Playwright',
  ],
  highlights: [
    {
      title: '在浏览器中计算大文件的 MD5',
      description:
        '用 Rust 和 WebAssembly 实现分块计算，让 Web Worker 在后台处理 200 MB 以上的文件。浏览器不支持共享内存时，自动改用消息传递。',
    },
    {
      title: '174 个文件的批量计算测试',
      description:
        '在同一批文件上，spark-md5 耗时 109.27 秒，fast-md5-web 使用多个 Web Worker 并行计算耗时 6.33 秒。174 个文件的 MD5 结果全部一致。',
      link: {
        label: '查看基准测试',
        href: 'https://github.com/XueHua-s/fast-md5-web/blob/main/docs/a3d25c4789a9937d8a1fc76c12b61152.png',
      },
    },
  ],
};

export const resumeUpstreamContributions: ResumeUpstreamContribution[] = [
  {
    project: 'Cherry Studio',
    icon: '/img/resume/cherry.png',
    prs: [
      {
        label: '#23831',
        href: 'https://github.com/CherryHQ/cherry-studio/pull/23831',
      },
    ],
    description:
      '接入新版 Doc2X 接口，将文档版式数据转换为 Markdown。重启应用后保留用户选择的模型和导出设置。',
  },
  {
    project: 'office-open-xml-viewer',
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
      '按实际显示尺寸解码 TIFF 和大图，减少内存占用。修复了后台线程传递图片时的内存释放问题。',
  },
  {
    project: 'Naive UI',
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
      '支持通过代码控制分割面板的大小，自定义表单校验提示的位置和对齐方式，并补充中英文文档与示例。',
  },
  {
    project: 'moe-copy-ai',
    icon: '/img/resume/moe-copy-ai.png',
    prs: [
      {
        label: '#19',
        href: 'https://github.com/yusixian/moe-copy-ai/pull/19',
      },
    ],
    description:
      '重写网页转 Markdown 的处理流程，清理无关内容，统一链接格式，并支持异步转换。',
  },
  {
    project: 'node-unzipper',
    icon: 'ri:file-zip-line',
    prs: [
      {
        label: '#350',
        href: 'https://github.com/ZJONSSON/node-unzipper/pull/350',
      },
    ],
    description: '修正文档中的解压示例，改用 close 事件判断解压完成。',
  },
];

export const resumePersonalProjects: ResumePersonalProject[] = [
  {
    id: 'project-raidenshinboot',
    icon: 'ri:sparkling-line',
    name: 'RaidenShinBoot',
    roleBadge: 'Telegram 智能助手与管理后台',
    repo: {
      href: 'https://github.com/XueHua-s/RaidenShinBoot',
      label: 'XueHua-s/RaidenShinBoot',
    },
    stack: [
      'TypeScript',
      'grammY',
      'React',
      'Refine',
      'Hono',
      'PostgreSQL',
      'Drizzle',
      'pgvector',
      'Redis',
      'BullMQ',
      'Docker',
    ],
    highlights: [
      {
        title: '消息处理与工具调用',
        description:
          '用 TypeScript 自行设计并实现机器人的核心调度逻辑（Agent Harness），不依赖现成的 Agent 框架。机器人直接回复普通消息，用规则识别“查一下天气”“帮我画一张夜景”等明确的搜索和生图请求。需要进一步判断时，才由模型决定是否调用工具。调用前校验参数和权限。',
      },
      {
        title: '对话记忆与后台任务',
        description:
          '用 pgvector 检索与当前问题相关的长期记忆，按用户隔离缓存。用 Redis 和 BullMQ 在后台处理图片生成和提醒。根据 Telegram 消息生成稳定的任务 ID，避免消息重投时任务重复入队。',
      },
      {
        title: '机器人接入与后台管理',
        description:
          '用 grammY 接入 Telegram，用 Hono 和 React 搭建管理后台。设计 PostgreSQL 数据表和角色权限，支持撤销登录会话和查询操作记录。用 Docker Compose 部署服务。',
      },
    ],
  },
];
