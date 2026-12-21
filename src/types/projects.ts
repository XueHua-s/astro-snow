export type ProjectTier = 'hero' | 'showcase' | 'experiment';

export type ProjectDomain =
  | 'wasm-perf'
  | 'ai-agent'
  | 'acg-web'
  | 'systems'
  | 'tooling';

export type ExhibitShape =
  | 'prism'
  | 'ribbons'
  | 'radar'
  | 'towers'
  | 'orb'
  | 'monolith';

export interface ProjectLanguage {
  name: string;
  color: string;
  share: number;
}

export interface GitHubRepoSnapshot {
  name: string;
  fullName: string;
  url: string;
  homepageUrl: string | null;
  description: string | null;
  stars: number;
  forks: number;
  primaryLanguage: Pick<ProjectLanguage, 'name' | 'color'> | null;
  languages: ProjectLanguage[];
  topics: string[];
  license: string | null;
  latestRelease: string | null;
  isFork: boolean;
  isArchived: boolean;
  isPinnedOnProfile: boolean;
  usesCustomOgImage: boolean;
  createdAt: string;
  pushedAt: string;
  updatedAt: string;
}

export interface GitHubProjectsCache {
  schemaVersion: 1;
  generatedAt: string;
  username: string;
  repos: Record<string, GitHubRepoSnapshot>;
  pinnedExternal: GitHubRepoSnapshot[];
}

export interface ProjectExhibitOverride {
  tier?: ProjectTier;
  domain?: ProjectDomain;
  order?: number;
  hidden?: boolean;
  pinned?: boolean;
  displayName?: string;
  summaryZh?: string;
  highlights?: string[];
  demoUrl?: string;
  blogPostUrl?: string;
  cover?: string;
  icon?: string;
  accentColor?: string;
  exhibitShape?: ExhibitShape;
}

export interface ProjectsConfig {
  username: string;
  includeForks: string[];
  excludeRepos: string[];
  overrides: Record<string, ProjectExhibitOverride>;
}

export interface ResolvedProject extends Omit<
  GitHubRepoSnapshot,
  'url' | 'homepageUrl' | 'isArchived' | 'usesCustomOgImage'
> {
  id: string;
  displayName: string;
  tier: ProjectTier;
  domain: ProjectDomain;
  order: number;
  pinned: boolean;
  summary: string;
  highlights: string[];
  repoUrl: string;
  demoUrl: string | null;
  blogPostUrl: string | null;
  cover: string | null;
  icon: string | null;
  accentColor: string;
  exhibitShape: ExhibitShape;
}

export interface UpstreamProjectItem {
  id: string;
  name: string;
  fullName: string;
  url: string;
  description: string;
  stars?: number;
  primaryLanguage?: Pick<ProjectLanguage, 'name' | 'color'> | null;
  icon?: string;
  prs?: { label: string; href: string }[];
  source: 'github-pinned' | 'resume';
}

export interface ProjectsPageData {
  username: string;
  profileUrl: string;
  generatedAt: string;
  totalStars: number;
  totalForks: number;
  hero: ResolvedProject[];
  showcase: ResolvedProject[];
  experiments: ResolvedProject[];
  allProjects: ResolvedProject[];
  upstream: UpstreamProjectItem[];
}

export interface DioramaCanvasProps {
  projects: ResolvedProject[];
  activeDomain: ProjectDomain | 'all';
  selectedProjectId: string | null;
  onSelectProject: (id: string | null) => void;
  resetSignal: number;
  paused?: boolean;
  onContextLost?: () => void;
}

export const PROJECT_DOMAIN_LABELS: Record<ProjectDomain | 'all', string> = {
  all: '全部',
  'wasm-perf': 'WASM 性能',
  'ai-agent': 'AI 与 Agent',
  'acg-web': 'ACG 与 Web',
  systems: '系统底层',
  tooling: '工具链',
};
