import { useMemo, useRef, useSyncExternalStore } from 'react';
import { useStore } from '@nanostores/react';
import { useIsMobile, usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { defaultCheckWebGL } from '@/lib/projects/capability';
import { drawerOpen, searchOpen } from '@/store/ui';
import type { ProjectsPageData } from '@/types/projects';
import ProjectInspector from './hud/ProjectInspector';
import ProjectsLiteGrid from './hud/ProjectsLiteGrid';
import StageHudHeader from './hud/StageHudHeader';
import StageViewport, {
  defaultLoadStageDiorama,
  type StageDioramaLoader,
} from './hud/StageViewport';
import UpstreamStrip from './hud/UpstreamStrip';
import { useLiveStars } from './hud/useLiveStars';
import { useProjectsStageState } from './hud/useProjectsStageState';

export type { StageDioramaLoader };

export interface ProjectsExperienceProps {
  data: ProjectsPageData;
  loadDiorama?: StageDioramaLoader;
  checkWebGL?: () => boolean;
}

const emptySubscribe = () => () => {};
const getTrueSnapshot = () => true;
const getFalseSnapshot = () => false;

export default function ProjectsExperience({
  data,
  loadDiorama = defaultLoadStageDiorama,
  checkWebGL,
}: ProjectsExperienceProps) {
  const isSearchOpen = useStore(searchOpen);
  const isDrawerOpen = useStore(drawerOpen);
  const isMobile = useIsMobile();
  const prefersReducedMotion = usePrefersReducedMotion();
  const stageFrameRef = useRef<HTMLElement | null>(null);

  const hasHydrated = useSyncExternalStore(
    emptySubscribe,
    getTrueSnapshot,
    getFalseSnapshot,
  );
  const webglSupported = useSyncExternalStore(
    emptySubscribe,
    checkWebGL ?? defaultCheckWebGL,
    getFalseSnapshot,
  );

  // FIXED: Reconstruct `allProjects` once when Astro SSR strips the duplicate
  // array from serialized island props (`src/pages/blog/projects.astro`).
  const normalizedData = useMemo<ProjectsPageData>(
    () =>
      data.allProjects.length > 0
        ? data
        : {
            ...data,
            allProjects: [...data.hero, ...data.showcase, ...data.experiments],
          },
    [data],
  );

  const isModalBlocked = hasHydrated && (isSearchOpen || isDrawerOpen);
  const { resolvedData, starsSource, starsSyncedAt } =
    useLiveStars(normalizedData);
  const state = useProjectsStageState({
    data: resolvedData,
    hasHydrated,
    prefersReducedMotion,
    webglSupported,
    hasDioramaLoader: Boolean(loadDiorama),
    isMobile,
    isModalBlocked,
    stageFrameRef,
  });

  return (
    <div className="flex flex-col gap-8 md:gap-6">
      <div className="flex flex-col gap-7 md:gap-5">
        <StageHudHeader
          stageExhibitCount={resolvedData.stageExhibits.length}
          totalStars={resolvedData.totalStars}
          starsSource={starsSource}
          starsSyncedAt={starsSyncedAt}
          viewMode={state.viewMode}
          canUse3D={state.canUse3D}
          fallbackReason={state.fallbackReason}
          onSelectViewMode={state.selectViewMode}
        />

        {state.viewMode === '3d' && loadDiorama && (
          <StageViewport
            stageFrameRef={stageFrameRef}
            loadDiorama={loadDiorama}
            scene={state.stageScene}
            controls={state.stageControls}
            inspector={state.stageInspector}
            onStageFallback={state.triggerStageFallback}
          />
        )}
      </div>

      <ProjectsLiteGrid
        projects={state.filteredFeatured}
        experiments={state.filteredExperiments}
        totalStars={resolvedData.totalStars}
        activeDomain={state.activeDomain}
        domainCounts={state.domainCounts}
        selectedProjectId={state.selectedProjectId}
        onDomainChange={state.changeDomain}
        onSelectProject={state.selectCatalogItem}
        onResetDomain={state.resetDomain}
      />

      <UpstreamStrip
        items={resolvedData.upstream}
        stageUpstreamIds={state.stageUpstreamIds}
        selectedId={state.selectedProjectId}
        canJumpToStage={state.viewMode === '3d'}
        onInspectUpstream={state.selectCatalogItem}
        onJumpToStage={state.jumpToStage}
      />

      <ProjectInspector
        item={state.inspectorMode !== 'in-stage' ? state.selectedItem : null}
        mode={state.inspectorMode === 'sheet' ? 'sheet' : 'modal'}
        isBlocked={isModalBlocked}
        suppressFocusRestore={state.inspectorMode === 'in-stage'}
        stageStep={state.inspectorMode === 'sheet' ? state.stageStep : null}
        canJumpToStage={Boolean(
          state.selectedItem?.isStageExhibit && state.viewMode === '3d',
        )}
        onJumpToStage={state.jumpToStage}
        onClose={state.closeInspector}
      />
    </div>
  );
}
