import type {
  ResumeFeaturedOpenSource,
  ResumePersonalProject,
  ResumeUpstreamContribution,
} from '@/types/resume';

export const resumeFeaturedOpenSource: ResumeFeaturedOpenSource = {
  id: 'oss-fast-md5-web',
  name: 'fast-md5-web',
  roleBadge: '独立开源作者',
  stars: '★98',
  releaseBadge: 'npm 已发布性能库',
  repoUrl: 'https://github.com/XueHua-s/fast-md5-web',
  repoLabel: 'XueHua-s/fast-md5-web',
  kpis: [
    '单线程 8×',
    '多线程 16×',
    '200 MB+ 零拷贝流式',
    'Browser / Node / Deno',
  ],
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
      title: '零拷贝并行流式哈希架构',
      description:
        '基于 Rust WASM 与 SharedArrayBuffer 零拷贝（受限环境自动回退消息传递）结合 Web Worker Pool，实现 200 MB+ 大文件流式并行 MD5 计算，消除大文件哈希对主线程阻塞。',
    },
    {
      title: '量化性能基准与多运行时质量保障',
      description:
        '实测较主流 spark-md5 实现单线程快 8×、多线程快 16×，兼容 Browser / Node / Deno 多运行时，配套完整 Vitest 单元测试、Playwright E2E 校验与中英文规范文档并公开发布至 npm。',
    },
  ],
};

export const resumeUpstreamContributions: ResumeUpstreamContribution[] = [
  {
    project: 'Cherry Studio',
    stars: '★54k+',
    scale: '33 files · +1.2k 行',
    prs: [
      {
        label: '#23831',
        href: 'https://github.com/CherryHQ/cherry-studio/pull/23831',
      },
    ],
    description:
      '升级 Doc2X v3-2026 文档处理链，支持结构化版式输出、layout.blocks → Markdown 转换、模型与导出选项跨重启持久化及完整测试覆盖。',
  },
  {
    project: 'office-open-xml-viewer',
    stars: '★900+',
    scale: '93 files · +8.8k 行',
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
      '贡献 TIFF 与大图按显示分辨率有界解码、按绘制几何尺寸分配位图，并修复跨格式 Worker 图像交接与内存释放缺陷。',
  },
  {
    project: 'Naive UI',
    stars: '★18.6k',
    scale: '17 files',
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
      '为 NSplit 分割面板新增受控 size / on-update:size 属性；为 NFormItem 扩展表单校验反馈位置与对齐配置，补齐中英文文档与交互示例。',
  },
  {
    project: 'moe-copy-ai',
    prs: [
      {
        label: '#19',
        href: 'https://github.com/yusixian/moe-copy-ai/pull/19',
      },
    ],
    description:
      '使用 unified / rehype / remark 重构 HTML → Markdown 转换管线，完善内容清理、链接规范化与异步处理。',
  },
];

export const resumePersonalProjects: ResumePersonalProject[] = [
  {
    id: 'project-raidenshinboot',
    name: 'RaidenShinBoot',
    roleBadge: '个人全栈项目',
    repoUrl: 'https://github.com/XueHua-s/RaidenShinBoot',
    repoLabel: 'XueHua-s/RaidenShinBoot',
    stack: [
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
        title: '全栈架构与安全鉴权',
        description:
          '基于 React / Refine 与 Hono 构建运营管理后台、类型化 API 与机器人服务，以 Drizzle 管理数据建模与迁移；落地角色权限、scrypt 密码哈希、HttpOnly 会话 Cookie、CSRF 校验、会话撤销与操作审计。',
      },
      {
        title: 'AI 记忆检索与幂等异步队列',
        description:
          '基于 pgvector 实现长期记忆向量检索，通过 Redis / BullMQ 调度图片、提醒与记忆异步任务；按用户隔离缓存并以稳定任务标识幂等去重，避免消息重投导致重复创建，配套 Docker Compose 部署与核心链路测试。',
      },
    ],
  },
];
