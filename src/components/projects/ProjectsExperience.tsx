import { useRef, useSyncExternalStore } from 'react';
import { useStore } from '@nanostores/react';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { drawerOpen, searchOpen } from '@/store/ui';
import type { ProjectsPageData } from '@/types/projects';
import ProjectInspector from './hud/ProjectInspector';
import ProjectsLiteGrid from './hud/ProjectsLiteGrid';
import StageHudHeader from './hud/StageHudHeader';
import StageViewport from './hud/StageViewport';
import UpstreamStrip from './hud/UpstreamStrip';
import {
  defaultCheckWebGL,
  defaultLoadStageDiorama,
  emptySubscribe,
  getReducedMotionSnapshot,
  subscribeToReducedMotion,
  type StageDioramaLoader,
} from './hud/stage-runtime';
import { useLiveStars } from './hud/useLiveStars';
import { useProjectsStageState } from './hud/useProjectsStageState';

export type { StageDioramaLoader };

export interface ProjectsExperienceProps {
  data: ProjectsPageData;
  loadDiorama?: StageDioramaLoader;
  checkWebGL?: () => boolean;
}

export default function ProjectsExperience({
  data,
  loadDiorama = defaultLoadStageDiorama,
  checkWebGL,
}: ProjectsExperienceProps) {
  const isSearchOpen = useStore(searchOpen);
  const isDrawerOpen = useStore(drawerOpen);
  const isMobile = useIsMobile();
  const stageFrameRef = useRef<HTMLElement | null>(null);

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

  const isModalBlocked = hasHydrated && (isSearchOpen || isDrawerOpen);
  const { resolvedData, starsSource, starsSyncedAt } = useLiveStars(data);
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

  const selectedStageId =
    state.selection?.source === 'stage' ? state.selection.id : null;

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
            exhibits={resolvedData.stageExhibits}
            visibleExhibits={state.visibleStageExhibits}
            activeScope={state.activeScope}
            scopeCounts={state.scopeCounts}
            selectedStageId={selectedStageId}
            hoveredExhibitId={state.hoveredExhibitId}
            inStageItem={
              state.inspectorMode === 'in-stage' ? state.selectedItem : null
            }
            isInStageInspectorOpen={state.isInStageInspectorOpen}
            isModalBlocked={isModalBlocked}
            stageStep={state.stageStep}
            reducedMotion={prefersReducedMotion}
            hintDismissed={state.hintDismissed}
            modelsProgress={state.modelsProgress}
            resetSignal={state.resetSignal}
            zoomSignal={state.zoomSignal}
            onDismissHint={state.dismissHint}
            onScopeChange={state.changeScope}
            onSelectExhibit={state.selectStageExhibit}
            onHoverExhibit={state.setHoveredExhibitId}
            onResetCamera={state.resetCamera}
            onZoomIn={state.zoomIn}
            onZoomOut={state.zoomOut}
            onStageFallback={state.triggerStageFallback}
            onModelsProgress={state.reportModelsProgress}
            onCloseInspector={state.closeInspector}
          />
        )}
      </div>

      <ProjectsLiteGrid
        projects={state.filteredFeatured}
        experiments={state.filteredExperiments}
        totalStars={resolvedData.totalStars}
        activeDomain={state.activeDomain}
        domainCounts={state.domainCounts}
        selectedProjectId={state.selection?.id ?? null}
        onDomainChange={state.changeDomain}
        onSelectProject={state.selectCatalogItem}
        onResetDomain={state.resetDomain}
      />

      <UpstreamStrip
        items={resolvedData.upstream}
        stageUpstreamIds={state.stageUpstreamIds}
        selectedId={state.selection?.id ?? null}
        canJumpToStage={state.viewMode === '3d'}
        onInspectUpstream={state.selectCatalogItem}
        onJumpToStage={state.jumpToStage}
      />

      <ProjectInspector
        item={state.inspectorMode !== 'in-stage' ? state.selectedItem : null}
        mode={state.inspectorMode === 'sheet' ? 'sheet' : 'modal'}
        isBlocked={isModalBlocked}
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
