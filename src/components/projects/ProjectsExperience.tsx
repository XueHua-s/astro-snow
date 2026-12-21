import {
  Suspense,
  createElement,
  use,
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { useStore } from '@nanostores/react';
import { ErrorBoundary } from 'react-error-boundary';
import type {
  DioramaCanvasProps,
  ProjectDomain,
  ProjectsPageData,
  ResolvedProject,
} from '@/types/projects';
import { drawerOpen, searchOpen } from '@/store/ui';
import StageHudHeader, { type StageFallbackReason } from './hud/StageHudHeader';
import StageDock from './hud/StageDock';
import ProjectInspector from './hud/ProjectInspector';
import ProjectsLiteGrid from './hud/ProjectsLiteGrid';
import UpstreamStrip from './hud/UpstreamStrip';
import { computeDomainCounts } from './hud/project-meta';
import {
  defaultCheckWebGL,
  emptySubscribe,
  getDioramaPromise,
  getReducedMotionSnapshot,
  subscribeToReducedMotion,
  type DioramaLoader,
} from './hud/stage-runtime';

export type { DioramaLoader };

const defaultLoadDiorama: DioramaLoader = () => import('./scene/DioramaCanvas');

export interface ProjectsExperienceProps {
  data: ProjectsPageData;
  loadDiorama?: DioramaLoader;
  checkWebGL?: () => boolean;
}

function LazyDioramaHost({
  loader,
  canvasProps,
}: {
  loader: DioramaLoader;
  canvasProps: DioramaCanvasProps;
}) {
  const DioramaComponent = use(getDioramaPromise(loader));
  return createElement(DioramaComponent, canvasProps);
}

function StageLoadingFallback() {
  return (
    <div
      data-pagefind-ignore
      className="flex-center h-full w-full flex-col gap-3 px-6 text-center">
      <div className="flex-center size-12 rounded-2xl bg-[hsl(var(--glass-primary-hsl)/0.14)] text-[hsl(var(--glass-primary-hsl))]">
        <i
          className="fa-solid fa-cubes animate-pulse text-xl"
          aria-hidden="true"
        />
      </div>
      <p className="text-sm font-medium text-foreground">
        正在唤醒 3D 晶体展台…
      </p>
      <p className="text-xs text-muted-foreground">
        展品目录已就绪，可先浏览下方项目卡片
      </p>
    </div>
  );
}

export default function ProjectsExperience({
  data,
  loadDiorama = defaultLoadDiorama,
  checkWebGL,
}: ProjectsExperienceProps) {
  const isSearchOpen = useStore(searchOpen);
  const isDrawerOpen = useStore(drawerOpen);

  const hasHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
  const webglSupported = useSyncExternalStore(
    emptySubscribe,
    () => (checkWebGL ? checkWebGL() : defaultCheckWebGL()),
    () => false,
  );

  const [activeDomain, setActiveDomain] = useState<ProjectDomain | 'all'>(
    'all',
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );
  const [resetSignal, setResetSignal] = useState(0);
  const [userModeOverride, setUserModeOverride] = useState<
    '3d' | 'lite' | null
  >(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const isModalBlocked = hasHydrated && (isSearchOpen || isDrawerOpen);
  const canUse3D =
    Boolean(loadDiorama) && hasHydrated && webglSupported && !webglFailed;

  const viewMode: '3d' | 'lite' = !canUse3D
    ? 'lite'
    : (userModeOverride ?? (prefersReducedMotion ? 'lite' : '3d'));

  const fallbackReason: StageFallbackReason = webglFailed
    ? 'error'
    : !loadDiorama
      ? 'unavailable'
      : hasHydrated && !webglSupported
        ? 'no-webgl'
        : prefersReducedMotion
          ? 'reduced-motion'
          : null;

  const featuredProjects = useMemo(
    () => [...data.hero, ...data.showcase],
    [data.hero, data.showcase],
  );

  const projectById = useMemo(() => {
    const map = new Map<string, ResolvedProject>();
    for (const item of data.allProjects) map.set(item.id, item);
    for (const item of featuredProjects) map.set(item.id, item);
    for (const item of data.experiments) map.set(item.id, item);
    return map;
  }, [data.allProjects, data.experiments, featuredProjects]);

  const domainCounts = useMemo(
    () => computeDomainCounts(featuredProjects),
    [featuredProjects],
  );

  const filteredFeatured = useMemo(
    () =>
      activeDomain === 'all'
        ? featuredProjects
        : featuredProjects.filter((item) => item.domain === activeDomain),
    [activeDomain, featuredProjects],
  );

  const filteredExperiments = useMemo(
    () =>
      activeDomain === 'all'
        ? data.experiments
        : data.experiments.filter((item) => item.domain === activeDomain),
    [activeDomain, data.experiments],
  );

  const selectedProject = selectedProjectId
    ? (projectById.get(selectedProjectId) ?? null)
    : null;

  const handleDomainChange = useCallback(
    (domain: ProjectDomain | 'all') => {
      setActiveDomain(domain);
      if (domain !== 'all' && selectedProjectId) {
        const current = projectById.get(selectedProjectId);
        if (current && current.domain !== domain) {
          setSelectedProjectId(null);
        }
      }
    },
    [projectById, selectedProjectId],
  );

  const handleSelectProject = useCallback((id: string | null) => {
    setSelectedProjectId(id);
  }, []);

  const handleCloseInspector = useCallback(() => {
    setSelectedProjectId(null);
  }, []);

  const handleResetDomain = useCallback(() => {
    setActiveDomain('all');
  }, []);

  const handleResetCamera = useCallback(() => {
    setSelectedProjectId(null);
    setResetSignal((count) => count + 1);
  }, []);

  const handleToggleViewMode = useCallback(() => {
    if (!canUse3D) return;
    setUserModeOverride(viewMode === '3d' ? 'lite' : '3d');
  }, [canUse3D, viewMode]);

  const handleStageFallback = useCallback(() => {
    setWebglFailed(true);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <StageHudHeader
        totalRepos={featuredProjects.length}
        totalStars={data.totalStars}
        activeDomain={activeDomain}
        domainCounts={domainCounts}
        onDomainChange={handleDomainChange}
        viewMode={viewMode}
        canUse3D={canUse3D}
        fallbackReason={fallbackReason}
        onToggleViewMode={handleToggleViewMode}
        onResetCamera={handleResetCamera}
      />

      {viewMode === '3d' && loadDiorama && (
        <section
          aria-label="交互式 3D 项目晶体展台"
          data-pagefind-ignore
          className="projects-stage-frame glass glass-panel relative isolate z-0 h-[68svh] min-h-[500px] max-h-[760px] w-full overflow-hidden md:h-[58svh] md:min-h-[360px] md:max-h-[460px]">
          <ErrorBoundary onError={handleStageFallback} fallback={null}>
            <Suspense fallback={<StageLoadingFallback />}>
              <LazyDioramaHost
                loader={loadDiorama}
                canvasProps={{
                  projects: featuredProjects,
                  activeDomain,
                  selectedProjectId,
                  onSelectProject: handleSelectProject,
                  resetSignal,
                  paused: isModalBlocked,
                  onContextLost: handleStageFallback,
                }}
              />
            </Suspense>
          </ErrorBoundary>

          <div
            data-pagefind-ignore
            className="glass-tint pointer-events-none absolute bottom-3 left-3 z-10 rounded-full px-3 py-1 text-[11px] font-medium text-muted-foreground md:hidden">
            拖拽旋转 · 滚轮缩放 · 点击展品查看详情
          </div>

          <StageDock
            projects={filteredFeatured}
            selectedProjectId={selectedProjectId}
            onSelectProject={handleSelectProject}
          />
        </section>
      )}

      <ProjectsLiteGrid
        projects={filteredFeatured}
        experiments={filteredExperiments}
        activeDomain={activeDomain}
        selectedProjectId={selectedProjectId}
        onSelectProject={handleSelectProject}
        onResetDomain={handleResetDomain}
      />

      <UpstreamStrip items={data.upstream} />

      <ProjectInspector
        project={selectedProject}
        isBlocked={isModalBlocked}
        onClose={handleCloseInspector}
      />
    </div>
  );
}
