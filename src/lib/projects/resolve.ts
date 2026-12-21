import { projectsConfig } from '@/config/projects';
import { resumeUpstreamContributions } from '@/config/resume-community';
import type {
  GitHubProjectsCache,
  GitHubRepoSnapshot,
  ProjectDomain,
  ProjectExhibitOverride,
  ProjectsConfig,
  ProjectsPageData,
  ResolvedProject,
  UpstreamProjectItem,
} from '@/types/projects';
import type { ResumeUpstreamContribution } from '@/types/resume';

export interface ProjectLanguageStat {
  name: string;
  color: string;
  count: number;
}

export interface ProjectStatsSummary {
  totalRepos: number;
  totalStars: number;
  totalForks: number;
  primaryLanguages: ProjectLanguageStat[];
}

const DOMAIN_ACCENTS: Record<ProjectDomain, string> = {
  'wasm-perf': '#e9536a',
  'ai-agent': '#38a3db',
  'acg-web': '#ed6ea0',
  systems: '#4cc3f7',
  tooling: '#60a5fa',
};

const DOMAIN_RULES: Array<[RegExp, ProjectDomain]> = [
  [/\b(wasm|webassembly|md5|lottie)\b/, 'wasm-perf'],
  [/\b(ai|agent|mcp|llm|quant|bot|prompt)\b/, 'ai-agent'],
  [/\b(android|pixelos|kernel|linux|rom|sagit)\b/, 'systems'],
  [/\b(astro|blog|acg|sfacg|nuxt|vue|novel)\b/, 'acg-web'],
];

let cachedProjects: GitHubProjectsCache | null = null;
try {
  // FIXED: Dynamic import handles missing or ungenerated cache gracefully.
  const data = await import('@/cache/github-projects.json');
  cachedProjects = data.default;
} catch {
  cachedProjects = null;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isValidRepo = (v: unknown): v is GitHubRepoSnapshot =>
  isRecord(v) &&
  typeof v.name === 'string' &&
  Boolean(v.name.trim()) &&
  typeof v.fullName === 'string' &&
  typeof v.url === 'string' &&
  typeof v.stars === 'number' &&
  Number.isFinite(v.stars) &&
  typeof v.forks === 'number' &&
  Number.isFinite(v.forks);

function inferDomain(repo: GitHubRepoSnapshot): ProjectDomain {
  const topics = Array.isArray(repo.topics) ? repo.topics : [];
  const text = `${repo.name} ${repo.description ?? ''} ${topics.join(' ')} ${repo.primaryLanguage?.name ?? ''}`;
  const lower = text.toLowerCase();
  return DOMAIN_RULES.find(([re]) => re.test(lower))?.[1] ?? 'tooling';
}

function normalizeDemoUrl(
  overrideDemo: string | undefined,
  repoHomepage: string | null,
  repoUrl: string,
): string | null {
  if (overrideDemo?.trim()) return overrideDemo.trim();
  const homepage = repoHomepage?.trim();
  if (!homepage) return null;
  const strip = (u: string) =>
    u.split('#')[0].replace(/\/+$/, '').toLowerCase();
  return strip(homepage) === strip(repoUrl) ? null : homepage;
}

function toResolvedProject(
  repo: GitHubRepoSnapshot,
  override?: ProjectExhibitOverride,
): ResolvedProject {
  const domain = override?.domain ?? inferDomain(repo);
  const displayName = override?.displayName?.trim() || repo.name;
  const summary =
    override?.summaryZh?.trim() ||
    repo.description?.trim() ||
    `${displayName} 开源项目仓库。`;

  return {
    id: repo.name,
    name: repo.name,
    fullName: repo.fullName,
    displayName,
    tier: override?.tier ?? 'experiment',
    domain,
    order: override?.order ?? Number.MAX_SAFE_INTEGER,
    pinned: override?.pinned ?? Boolean(repo.isPinnedOnProfile),
    description: repo.description ?? null,
    summary,
    highlights: override?.highlights ? [...override.highlights] : [],
    stars: Math.max(0, repo.stars),
    forks: Math.max(0, repo.forks),
    primaryLanguage: repo.primaryLanguage ?? null,
    languages: Array.isArray(repo.languages) ? repo.languages : [],
    topics: Array.isArray(repo.topics) ? repo.topics : [],
    license: repo.license ?? null,
    latestRelease: repo.latestRelease ?? null,
    isFork: Boolean(repo.isFork),
    isPinnedOnProfile: Boolean(repo.isPinnedOnProfile),
    createdAt: repo.createdAt ?? '',
    pushedAt: repo.pushedAt ?? '',
    updatedAt: repo.updatedAt ?? '',
    repoUrl: repo.url,
    demoUrl: normalizeDemoUrl(override?.demoUrl, repo.homepageUrl, repo.url),
    blogPostUrl: override?.blogPostUrl?.trim() || null,
    cover: override?.cover?.trim() || null,
    icon: override?.icon?.trim() || null,
    accentColor: override?.accentColor?.trim() || DOMAIN_ACCENTS[domain],
    exhibitShape: override?.exhibitShape ?? 'monolith',
  };
}

const compareProjects = (a: ResolvedProject, b: ResolvedProject): number =>
  a.order - b.order ||
  b.stars - a.stars ||
  b.pushedAt.localeCompare(a.pushedAt) ||
  a.name.localeCompare(b.name);

function parseGitHubRepoUrl(url: string) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const [owner, repo] = parsed.pathname.split('/').filter(Boolean);
    if ((host !== 'github.com' && host !== 'www.github.com') || !owner || !repo)
      return null;
    const fullName = `${owner}/${repo}`;
    return { fullName, repoUrl: `https://github.com/${fullName}` };
  } catch {
    return null;
  }
}

function mergeUpstreamProjects(
  pinnedExternal: unknown[],
  resumeItems: ResumeUpstreamContribution[],
): UpstreamProjectItem[] {
  const merged = new Map<string, UpstreamProjectItem>();
  const toId = (key: string) => `upstream-${key.replace(/[^a-z0-9]+/g, '-')}`;

  for (const repo of pinnedExternal) {
    if (!isValidRepo(repo)) continue;
    const key = repo.fullName.toLowerCase();
    merged.set(key, {
      id: toId(key),
      name: repo.name,
      fullName: repo.fullName,
      url: repo.url,
      description:
        repo.description?.trim() || `${repo.fullName} 开源社区项目。`,
      stars: Math.max(0, repo.stars),
      primaryLanguage: repo.primaryLanguage ?? null,
      source: 'github-pinned',
    });
  }

  for (const item of resumeItems) {
    const meta = item.prs[0]?.href
      ? parseGitHubRepoUrl(item.prs[0].href)
      : null;
    const key = (meta?.fullName ?? item.project).toLowerCase();
    const existing = merged.get(key);
    const prs = item.prs.map((pr) => ({ ...pr }));
    const desc = item.description.trim();
    merged.set(
      key,
      existing
        ? {
            ...existing,
            name: item.project,
            description: desc || existing.description,
            icon: item.icon,
            prs,
          }
        : {
            id: toId(key),
            name: item.project,
            fullName: meta?.fullName ?? item.project,
            url: meta?.repoUrl ?? item.prs[0]?.href ?? '',
            description: desc,
            icon: item.icon,
            prs,
            source: 'resume',
          },
    );
  }

  return [...merged.values()].sort((a, b) => {
    const aHas = typeof a.stars === 'number';
    const bHas = typeof b.stars === 'number';
    if (aHas && bHas) return (b.stars ?? 0) - (a.stars ?? 0);
    return aHas === bHas ? 0 : aHas ? -1 : 1;
  });
}

export function computeProjectStats(
  projects: ResolvedProject[],
): ProjectStatsSummary {
  let totalStars = 0;
  let totalForks = 0;
  const counts = new Map<string, ProjectLanguageStat>();
  for (const p of projects) {
    totalStars += p.stars;
    totalForks += p.forks;
    if (!p.primaryLanguage?.name) continue;
    const { name, color } = p.primaryLanguage;
    const prev = counts.get(name);
    counts.set(name, {
      name,
      color: prev?.color ?? color,
      count: (prev?.count ?? 0) + 1,
    });
  }
  const primaryLanguages = [...counts.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );
  return {
    totalRepos: projects.length,
    totalStars,
    totalForks,
    primaryLanguages,
  };
}

export function resolveProjectsData(
  cache: GitHubProjectsCache | null | undefined,
  config: ProjectsConfig = projectsConfig,
  resumeUpstream: ResumeUpstreamContribution[] = resumeUpstreamContributions,
): ProjectsPageData {
  const valid = isRecord(cache) ? cache : null;
  const username =
    (typeof valid?.username === 'string' && valid.username.trim()) ||
    config.username;
  const generatedAt =
    typeof valid?.generatedAt === 'string' ? valid.generatedAt : '';
  const excludeSet = new Set(config.excludeRepos.map((n) => n.trim()));
  const includeForkSet = new Set(config.includeForks.map((n) => n.trim()));
  const rawRepos =
    valid && isRecord(valid.repos) ? Object.values(valid.repos) : [];

  const resolved: ResolvedProject[] = [];
  for (const entry of rawRepos) {
    if (!isValidRepo(entry) || excludeSet.has(entry.name)) continue;
    if (entry.isFork && !includeForkSet.has(entry.name)) continue;
    const override = config.overrides[entry.name];
    if (!override?.hidden) resolved.push(toResolvedProject(entry, override));
  }

  const byTier = (tier: ResolvedProject['tier']) =>
    resolved.filter((p) => p.tier === tier).sort(compareProjects);
  const hero = byTier('hero');
  const showcase = byTier('showcase');
  const experiments = byTier('experiment');
  const allProjects = [...hero, ...showcase, ...experiments];
  const stats = computeProjectStats(allProjects);
  const pinnedExternal =
    valid && Array.isArray(valid.pinnedExternal) ? valid.pinnedExternal : [];

  return {
    username,
    profileUrl: `https://github.com/${encodeURIComponent(username)}`,
    generatedAt,
    totalStars: stats.totalStars,
    totalForks: stats.totalForks,
    hero,
    showcase,
    experiments,
    allProjects,
    upstream: mergeUpstreamProjects(pinnedExternal, resumeUpstream),
  };
}

export function getProjectsPageData(): ProjectsPageData {
  return resolveProjectsData(cachedProjects, projectsConfig);
}
