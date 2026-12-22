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
import type { InspectorMode, StageStepControls } from './ProjectInspector';
import type { StageFallbackReason } from './StageHudHeader';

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

function computeStageScopeCounts(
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

function fromStageExhibit(exhibit: StageExhibitItem): InspectableItem {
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

function fromResolvedProject(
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

function fromUpstreamProject(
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

export interface StageSelectionState {
  id: string;
  source: 'stage' | 'catalog';
}

export function resolveStagePresentation(args: {
  webglFailed: boolean;
  hasDioramaLoader: boolean;
  hasHydrated: boolean;
  webglSupported: boolean;
  prefersReducedMotion: boolean;
  userModeOverride: '3d' | 'lite' | null;
  isMobile: boolean;
  isModalBlocked: boolean;
  selection: StageSelectionState | null;
  inspectableById: ReadonlyMap<string, InspectableItem>;
}) {
  const canUse3D =
    args.hasDioramaLoader &&
    args.hasHydrated &&
    args.webglSupported &&
    !args.webglFailed;
  const viewMode: '3d' | 'lite' = !canUse3D
    ? 'lite'
    : (args.userModeOverride ?? (args.prefersReducedMotion ? 'lite' : '3d'));
  const fallbackReason: StageFallbackReason = args.webglFailed
    ? 'error'
    : !args.hasDioramaLoader
      ? 'unavailable'
      : args.hasHydrated && !args.webglSupported
        ? 'no-webgl'
        : args.prefersReducedMotion
          ? 'reduced-motion'
          : null;
  const selectedItem = args.selection
    ? (args.inspectableById.get(args.selection.id) ?? null)
    : null;
  const inspectorMode: InspectorMode = args.isMobile
    ? 'sheet'
    : args.selection?.source === 'stage' && viewMode === '3d'
      ? 'in-stage'
      : 'modal';
  const isInStageInspectorOpen =
    Boolean(selectedItem) &&
    inspectorMode === 'in-stage' &&
    !args.isModalBlocked;
  const selectedStageId =
    args.selection?.source === 'stage' ? args.selection.id : null;
  const inStageItem = inspectorMode === 'in-stage' ? selectedItem : null;
  return {
    canUse3D,
    viewMode,
    fallbackReason,
    selectedItem,
    inStageItem,
    inspectorMode,
    isInStageInspectorOpen,
    selectedStageId,
  };
}

export function buildStageStepControls(
  selection: StageSelectionState | null,
  visibleStageExhibits: readonly StageExhibitItem[],
  onSelectStageId: (id: string) => void,
): StageStepControls | null {
  if (selection?.source !== 'stage' || visibleStageExhibits.length <= 1) {
    return null;
  }
  const index = visibleStageExhibits.findIndex((i) => i.id === selection.id);
  if (index < 0) return null;
  const total = visibleStageExhibits.length;
  const stepTo = (delta: number) =>
    onSelectStageId(visibleStageExhibits[(index + delta + total) % total].id);
  return { index, total, onPrev: () => stepTo(-1), onNext: () => stepTo(1) };
}

export function clearIncompatibleScopeSelection(
  prev: StageSelectionState | null,
  scope: StageScopeFilter,
  inspectableById: ReadonlyMap<string, InspectableItem>,
): StageSelectionState | null {
  if (scope === 'all' || prev?.source !== 'stage') return prev;
  return inspectableById.get(prev.id)?.origin !== scope ? null : prev;
}

export function clearIncompatibleDomainSelection(
  prev: StageSelectionState | null,
  domain: ProjectDomain | 'all',
  inspectableById: ReadonlyMap<string, InspectableItem>,
): StageSelectionState | null {
  if (domain === 'all' || prev?.source !== 'catalog') return prev;
  const cur = inspectableById.get(prev.id);
  return cur?.origin === 'owned' && cur.domain !== domain ? null : prev;
}
