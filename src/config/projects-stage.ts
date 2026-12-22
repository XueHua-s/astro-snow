import type {
  ExhibitShape,
  ProjectDomain,
  ProjectTier,
} from '@/types/projects';

export interface OwnedStageExhibitSpec {
  repoName: string;
  order: number;
  pinLabel: string;
  modelUrl: string;
}

export interface UpstreamStageExhibitSpec {
  fullName: string;
  displayName: string;
  pinLabel: string;
  order: number;
  domain: ProjectDomain;
  tier: ProjectTier;
  accentColor: string;
  exhibitShape: ExhibitShape;
  icon: string;
  modelUrl: string;
  fallbackSummary: string;
  highlights: string[];
}

export const OWNED_STAGE_EXHIBITS: readonly OwnedStageExhibitSpec[] = [
  {
    repoName: 'fast-md5-web',
    order: 1,
    pinLabel: 'fast-md5-web',
    modelUrl: '/models/projects/icon-fast-md5-web.glb',
  },
  {
    repoName: 'svg2lottie',
    order: 2,
    pinLabel: 'svg2lottie',
    modelUrl: '/models/projects/icon-svg2lottie.glb',
  },
  {
    repoName: 'DroidXRay',
    order: 3,
    pinLabel: 'DroidXRay',
    modelUrl: '/models/projects/icon-droidxray.glb',
  },
  {
    repoName: 'dsh-bybit-ai-quant',
    order: 4,
    pinLabel: 'bybit-quant',
    modelUrl: '/models/projects/icon-dsh-bybit-ai-quant.glb',
  },
  {
    repoName: 'astro-snow',
    order: 5,
    pinLabel: 'astro-snow',
    modelUrl: '/models/projects/icon-astro-snow.glb',
  },
  {
    repoName: 'PixelOS-17-Xiaomi-Mi6-sagit',
    order: 6,
    pinLabel: 'PixelOS 17',
    modelUrl: '/models/projects/icon-pixelos-mi6-sagit.glb',
  },
];

export const OWNED_STAGE_EXHIBIT_MAP: ReadonlyMap<
  string,
  OwnedStageExhibitSpec
> = new Map(OWNED_STAGE_EXHIBITS.map((spec) => [spec.repoName, spec]));

// Cross-module contract: keep UPSTREAM_STAGE_EXHIBITS.length <= MAX_EXTRA_REPOS
// (3) in `src/lib/projects/live-stars-cache.ts` so all upstream exhibits sync live.
export const UPSTREAM_STAGE_EXHIBITS: readonly UpstreamStageExhibitSpec[] = [
  {
    fullName: 'CherryHQ/cherry-studio',
    displayName: 'Cherry Studio',
    pinLabel: 'Cherry Studio',
    order: 7,
    domain: 'ai-agent',
    tier: 'showcase',
    accentColor: '#ea5e5d',
    exhibitShape: 'orb',
    icon: '/img/projects/icons/cherry-studio.svg',
    modelUrl: '/models/projects/icon-cherry-studio.glb',
    fallbackSummary:
      '接入新版 Doc2X 接口，将文档版式数据转换为 Markdown。重启应用后保留用户选择的模型和导出设置。',
    highlights: [
      'PR #23831：接入新版 Doc2X 解析接口，将复杂文档版式数据转换为结构化 Markdown',
      '持久化用户选择的模型与导出参数，重启桌面端后自动恢复工作流配置',
      '开源跨平台 AI 模型与 Agent 桌面工作台，支持多模型、知识库与 MCP 工具生态',
    ],
  },
  {
    fullName: 'tusen-ai/naive-ui',
    displayName: 'Naive UI',
    pinLabel: 'Naive UI',
    order: 8,
    domain: 'acg-web',
    tier: 'showcase',
    accentColor: '#5fbc21',
    exhibitShape: 'prism',
    icon: '/img/projects/icons/naive-ui.svg',
    modelUrl: '/models/projects/icon-naive-ui.glb',
    fallbackSummary:
      '支持通过代码控制分割面板的大小，自定义表单校验提示的位置和对齐方式，并补充中英文文档与示例。',
    highlights: [
      'PR #5582：为 Split 分割面板增加受控尺寸能力，支持以代码精确调节区域比例',
      'PR #5669：支持自定义 Form 表单校验提示的位置与对齐方式',
      '同步补充中英文交互文档与 TypeScript 使用示例，覆盖完整组件主题体系',
    ],
  },
  {
    fullName: 'yukiyokotani/office-open-xml-viewer',
    displayName: 'OOXML Viewer',
    pinLabel: 'OOXML Viewer',
    order: 9,
    domain: 'wasm-perf',
    tier: 'showcase',
    accentColor: '#38bdf8',
    exhibitShape: 'monolith',
    icon: '/img/projects/icons/office-open-xml-viewer.png',
    modelUrl: '/models/projects/icon-office-open-xml-viewer.glb',
    fallbackSummary:
      '按实际显示尺寸解码 TIFF 和大图，减少内存占用。修复了后台线程传递图片时的内存释放问题。',
    highlights: [
      'PR #1425：按实际显示尺寸解码 TIFF 与大图资源，显著降低浏览器端内存峰值',
      'PR #1437：修复后台 Worker 线程传递图片数据时的内存释放与生命周期问题',
      '基于 TypeScript 与 Rust/WASM 的浏览器端 Canvas Office Open XML 文档渲染引擎',
    ],
  },
];

export const UPSTREAM_ICON_OVERRIDES: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    UPSTREAM_STAGE_EXHIBITS.map((item) => [
      item.fullName.toLowerCase(),
      item.icon,
    ]),
  ),
  'pycqa/isort': '/img/projects/icons/isort.png',
};

export const STAGE_UPSTREAM_FULL_NAMES: readonly string[] =
  UPSTREAM_STAGE_EXHIBITS.map((item) => item.fullName);
