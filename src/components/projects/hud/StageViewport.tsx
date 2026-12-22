import { Suspense, createElement, use, type RefObject } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import type {
  StageDioramaProps,
  StageExhibitItem,
  StageScopeFilter,
} from '@/types/projects';
import ProjectInspector, { type StageStepControls } from './ProjectInspector';
import StageDock from './StageDock';
import StageOverlayControls, {
  type ModelsProgressState,
} from './StageOverlayControls';
import type { InspectableItem } from './inspectable';
import {
  getStageDioramaPromise,
  type StageDioramaLoader,
} from './stage-runtime';

function LazyStageDioramaHost({
  loader,
  canvasProps,
}: {
  loader: StageDioramaLoader;
  canvasProps: StageDioramaProps;
}) {
  const StageComponent = use(getStageDioramaPromise(loader));
  return createElement(StageComponent, canvasProps);
}

function StageLoadingFallback() {
  return (
    <div
      data-pagefind-ignore
      className="flex-center h-full w-full flex-col gap-3 px-6 text-center">
      <div className="flex-center relative size-20">
        <span
          className="absolute inset-0 animate-ping rounded-full border border-[hsl(var(--glass-primary-hsl)/0.28)]"
          aria-hidden="true"
        />
        <span
          className="absolute inset-2 rounded-full border border-[hsl(var(--shoka-blue)/0.35)]"
          aria-hidden="true"
        />
        <span className="flex-center size-11 rounded-2xl bg-[hsl(var(--glass-primary-hsl)/0.14)] text-[hsl(var(--glass-primary-hsl))]">
          <i
            className="fa-solid fa-cubes animate-pulse text-lg"
            aria-hidden="true"
          />
        </span>
      </div>
      <p className="text-sm font-medium text-foreground">
        正在唤醒 3D 晶体展台…
      </p>
      <p className="text-xs text-muted-foreground">
        下方个人作品全览已就绪，可先行浏览
      </p>
    </div>
  );
}

export interface StageViewportProps {
  stageFrameRef: RefObject<HTMLElement | null>;
  loadDiorama: StageDioramaLoader;
  exhibits: StageExhibitItem[];
  visibleExhibits: StageExhibitItem[];
  activeScope: StageScopeFilter;
  scopeCounts: Record<StageScopeFilter, number>;
  selectedStageId: string | null;
  hoveredExhibitId: string | null;
  inStageItem: InspectableItem | null;
  isInStageInspectorOpen: boolean;
  isModalBlocked: boolean;
  stageStep: StageStepControls | null;
  reducedMotion: boolean;
  hintDismissed: boolean;
  modelsProgress: ModelsProgressState | null;
  resetSignal: number;
  zoomSignal: { seq: number; delta: number };
  onDismissHint: () => void;
  onScopeChange: (scope: StageScopeFilter) => void;
  onSelectExhibit: (id: string | null) => void;
  onHoverExhibit: (id: string | null) => void;
  onResetCamera: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onStageFallback: () => void;
  onModelsProgress: (loaded: number, total: number) => void;
  onCloseInspector: () => void;
}

export default function StageViewport({
  stageFrameRef,
  loadDiorama,
  exhibits,
  visibleExhibits,
  activeScope,
  scopeCounts,
  selectedStageId,
  hoveredExhibitId,
  inStageItem,
  isInStageInspectorOpen,
  isModalBlocked,
  stageStep,
  reducedMotion,
  hintDismissed,
  modelsProgress,
  resetSignal,
  zoomSignal,
  onDismissHint,
  onScopeChange,
  onSelectExhibit,
  onHoverExhibit,
  onResetCamera,
  onZoomIn,
  onZoomOut,
  onStageFallback,
  onModelsProgress,
  onCloseInspector,
}: StageViewportProps) {
  return (
    <section
      ref={stageFrameRef}
      aria-label="交互式 3D 项目晶体展台"
      data-pagefind-ignore
      onPointerDown={onDismissHint}
      className="projects-stage-frame glass glass-panel relative isolate z-0 w-full overflow-hidden">
      <ErrorBoundary onError={onStageFallback} fallback={null}>
        <Suspense fallback={<StageLoadingFallback />}>
          <LazyStageDioramaHost
            loader={loadDiorama}
            canvasProps={{
              exhibits,
              activeScope,
              selectedExhibitId: selectedStageId,
              hoveredExhibitId,
              isInStageInspectorOpen,
              onSelectExhibit,
              onHoverExhibit,
              resetSignal,
              zoomSignal,
              paused: isModalBlocked,
              onContextLost: onStageFallback,
              onModelsProgress,
            }}
          />
        </Suspense>
      </ErrorBoundary>

      <StageOverlayControls
        activeScope={activeScope}
        scopeCounts={scopeCounts}
        hintDismissed={hintDismissed}
        modelsProgress={modelsProgress}
        onScopeChange={onScopeChange}
        onResetCamera={onResetCamera}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
      />

      <StageDock
        exhibits={visibleExhibits}
        selectedExhibitId={selectedStageId}
        hoveredExhibitId={hoveredExhibitId}
        reducedMotion={reducedMotion}
        onSelectExhibit={onSelectExhibit}
        onHoverExhibit={onHoverExhibit}
      />

      <ProjectInspector
        item={inStageItem}
        mode="in-stage"
        isBlocked={isModalBlocked}
        stageStep={stageStep}
        onClose={onCloseInspector}
      />
    </section>
  );
}
