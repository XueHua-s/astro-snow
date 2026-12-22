import type {
  ExhibitShape,
  ProjectDomain,
  ProjectLanguage,
  ProjectTier,
  ProjectsPageData,
  ResolvedProject,
  StageExhibitItem,
  StageExhibitOrigin,
  StageScopeFilter,
  UpstreamProjectItem,
} from '@/types/projects';

export const STAGE_SCOPES: readonly StageScopeFilter[] = [
  'all',
  'owned',
  'upstream',
] as const;

export const STAGE_SCOPE_LABELS: Record<StageScopeFilter, string> = {
  all: '全部',
  owned: '原创',
  upstream: '贡献',
};

export interface InspectableItem {
  id: string;
  origin: StageExhibitOrigin;
  name: string;
  fullName: string;
  displayName: string;
  domain: ProjectDomain | null;
  tier: ProjectTier;
  summary: string;
  highlights: string[];
  stars: number;
  forks: number;
  primaryLanguage: Pick<ProjectLanguage, 'name' | 'color'> | null;
  languages: ProjectLanguage[];
  topics: string[];
  license: string | null;
  latestRelease: string | null;
  pushedAt: string;
  repoUrl: string;
  demoUrl: string | null;
  blogPostUrl: string | null;
  cover: string | null;
  icon: string | null;
  accentColor: string;
  exhibitShape: ExhibitShape;
  isStageExhibit: boolean;
  prs?: Array<{ label: string; href: string }>;
}

export function computeStageScopeCounts(
  exhibits: readonly StageExhibitItem[],
): Record<StageScopeFilter, number> {
  let owned = 0;
  let upstream = 0;
  for (const exhibit of exhibits) {
    if (exhibit.origin === 'upstream') upstream += 1;
    else owned += 1;
  }
  return { all: exhibits.length, owned, upstream };
}

export function fromStageExhibit(exhibit: StageExhibitItem): InspectableItem {
  return {
    id: exhibit.id,
    origin: exhibit.origin,
    name: exhibit.name,
    fullName: exhibit.fullName,
    displayName: exhibit.displayName,
    domain: exhibit.domain,
    tier: exhibit.tier,
    summary: exhibit.summary,
    highlights: exhibit.highlights,
    stars: exhibit.stars,
    forks: exhibit.forks,
    primaryLanguage: exhibit.primaryLanguage,
    languages: exhibit.languages,
    topics: exhibit.topics,
    license: exhibit.license,
    latestRelease: exhibit.latestRelease,
    pushedAt: exhibit.pushedAt,
    repoUrl: exhibit.repoUrl,
    demoUrl: exhibit.demoUrl,
    blogPostUrl: exhibit.blogPostUrl,
    cover: exhibit.cover,
    icon: exhibit.icon,
    accentColor: exhibit.accentColor,
    exhibitShape: exhibit.exhibitShape,
    isStageExhibit: true,
    prs: exhibit.prs,
  };
}

export function fromResolvedProject(
  project: ResolvedProject,
  stageIds: ReadonlySet<string>,
): InspectableItem {
  return {
    id: project.id,
    origin: 'owned',
    name: project.name,
    fullName: project.fullName,
    displayName: project.displayName,
    domain: project.domain,
    tier: project.tier,
    summary: project.summary,
    highlights: project.highlights,
    stars: project.stars,
    forks: project.forks,
    primaryLanguage: project.primaryLanguage,
    languages: project.languages,
    topics: project.topics,
    license: project.license,
    latestRelease: project.latestRelease,
    pushedAt: project.pushedAt,
    repoUrl: project.repoUrl,
    demoUrl: project.demoUrl,
    blogPostUrl: project.blogPostUrl,
    cover: project.cover,
    icon: project.icon,
    accentColor: project.accentColor,
    exhibitShape: project.exhibitShape,
    isStageExhibit: Boolean(project.isStageExhibit || stageIds.has(project.id)),
  };
}

export function fromUpstreamProject(
  item: UpstreamProjectItem,
  stageByFullName: ReadonlyMap<string, StageExhibitItem>,
): InspectableItem {
  const stageMatch = stageByFullName.get(item.fullName.toLowerCase());
  if (stageMatch) return fromStageExhibit(stageMatch);
  return {
    id: item.id,
    origin: 'upstream',
    name: item.name,
    fullName: item.fullName,
    displayName: item.name,
    domain: null,
    tier: 'showcase',
    summary: item.description || `${item.fullName} 开源社区项目。`,
    highlights: [],
    stars: Math.max(0, item.stars ?? 0),
    forks: Math.max(0, item.forks ?? 0),
    primaryLanguage: item.primaryLanguage ?? null,
    languages: [],
    topics: [],
    license: null,
    latestRelease: null,
    pushedAt: '',
    repoUrl: item.url,
    demoUrl: null,
    blogPostUrl: null,
    cover: null,
    icon: item.icon ?? null,
    accentColor: item.primaryLanguage?.color ?? '#38a3db',
    exhibitShape: 'orb',
    isStageExhibit: false,
    prs: item.prs,
  };
}

export function buildInspectableCatalog(data: ProjectsPageData) {
  const exhibits = data.stageExhibits;
  const stageExhibitIds = new Set(exhibits.map((item) => item.id));
  const stageUpstreamIds = new Set(
    exhibits
      .filter((item) => item.origin === 'upstream')
      .map((item) => item.id),
  );
  const byFullName = new Map<string, StageExhibitItem>(
    exhibits.map((item) => [item.fullName.toLowerCase(), item]),
  );
  const inspectableById = new Map<string, InspectableItem>();

  for (const item of data.allProjects) {
    inspectableById.set(item.id, fromResolvedProject(item, stageExhibitIds));
  }
  for (const item of exhibits) {
    inspectableById.set(item.id, fromStageExhibit(item));
  }
  for (const item of data.upstream) {
    inspectableById.set(item.id, fromUpstreamProject(item, byFullName));
  }

  return {
    stageExhibitIds,
    stageUpstreamIds,
    inspectableById,
    scopeCounts: computeStageScopeCounts(exhibits),
  };
}
