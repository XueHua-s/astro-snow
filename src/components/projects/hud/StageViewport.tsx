import {
  memo,
  Suspense,
  createElement,
  use,
  type ComponentType,
  type RefObject,
} from 'react';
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

export type StageDioramaLoader = () => Promise<{
  default: ComponentType<StageDioramaProps>;
}>;

// FIXED: Lazy-load StageDioramaCanvas so Three.js/R3F stays isolated to /blog/projects.
export const defaultLoadStageDiorama: StageDioramaLoader = () =>
  import('../scene/StageDioramaCanvas');

const stageDioramaPromiseCache = new WeakMap<
  StageDioramaLoader,
  Promise<ComponentType<StageDioramaProps>>
>();

function getStageDioramaPromise(
  loader: StageDioramaLoader,
): Promise<ComponentType<StageDioramaProps>> {
  const cached = stageDioramaPromiseCache.get(loader);
  if (cached) return cached;
  const promise = loader()
    .then((mod) => mod.default)
    .catch((error: unknown) => {
      stageDioramaPromiseCache.delete(loader);
      throw error;
    });
  stageDioramaPromiseCache.set(loader, promise);
  return promise;
}

const LazyStageDioramaHost = memo(function LazyStageDioramaHost({
  loader,
  ...canvasProps
}: StageDioramaProps & { loader: StageDioramaLoader }) {
  const StageComponent = use(getStageDioramaPromise(loader));
  return createElement(StageComponent, canvasProps);
});

const STAGE_LOADING_FALLBACK = (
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
    <p className="text-sm font-medium text-foreground">正在唤醒 3D 晶体展台…</p>
    <p className="text-xs text-muted-foreground">
      下方个人作品全览已就绪，可先行浏览
    </p>
  </div>
);

export interface StageSceneGroup {
  readonly exhibits: StageExhibitItem[];
  readonly visibleExhibits: StageExhibitItem[];
  readonly activeScope: StageScopeFilter;
  readonly selectedStageId: string | null;
  readonly hoveredExhibitId: string | null;
  readonly isInStageInspectorOpen: boolean;
  readonly isModalBlocked: boolean;
  readonly reducedMotion: boolean;
  readonly resetSignal: number;
  readonly zoomSignal: { seq: number; delta: number };
  readonly onSelectExhibit: (id: string | null) => void;
  readonly onHoverExhibit: (id: string | null) => void;
  readonly onModelsProgress: (loaded: number, total: number) => void;
}

export interface StageControlsGroup {
  readonly activeScope: StageScopeFilter;
  readonly scopeCounts: Record<StageScopeFilter, number>;
  readonly hintDismissed: boolean;
  readonly modelsProgress: ModelsProgressState | null;
  readonly onDismissHint: () => void;
  readonly onScopeChange: (scope: StageScopeFilter) => void;
  readonly onResetCamera: () => void;
  readonly onZoomIn: () => void;
  readonly onZoomOut: () => void;
}

export interface StageInspectorGroup {
  readonly item: InspectableItem | null;
  readonly isBlocked: boolean;
  readonly stageStep: StageStepControls | null;
  readonly onClose: () => void;
}

export interface StageViewportProps {
  stageFrameRef: RefObject<HTMLElement | null>;
  loadDiorama: StageDioramaLoader;
  scene: StageSceneGroup;
  controls: StageControlsGroup;
  inspector: StageInspectorGroup;
  onStageFallback: () => void;
}

const StageViewport = memo(function StageViewport({
  stageFrameRef,
  loadDiorama,
  scene,
  controls,
  inspector,
  onStageFallback,
}: StageViewportProps) {
  return (
    <section
      ref={stageFrameRef}
      aria-label="交互式 3D 项目晶体展台"
      data-pagefind-ignore
      onPointerDown={controls.onDismissHint}
      className="projects-stage-frame glass glass-panel relative isolate z-0 w-full overflow-hidden">
      <ErrorBoundary onError={onStageFallback} fallback={null}>
        <Suspense fallback={STAGE_LOADING_FALLBACK}>
          <LazyStageDioramaHost
            loader={loadDiorama}
            exhibits={scene.exhibits}
            activeScope={scene.activeScope}
            selectedExhibitId={scene.selectedStageId}
            hoveredExhibitId={scene.hoveredExhibitId}
            isInStageInspectorOpen={scene.isInStageInspectorOpen}
            onSelectExhibit={scene.onSelectExhibit}
            onHoverExhibit={scene.onHoverExhibit}
            resetSignal={scene.resetSignal}
            zoomSignal={scene.zoomSignal}
            reducedMotion={scene.reducedMotion}
            paused={scene.isModalBlocked}
            onContextLost={onStageFallback}
            onModelsProgress={scene.onModelsProgress}
          />
        </Suspense>
      </ErrorBoundary>

      <StageOverlayControls
        activeScope={controls.activeScope}
        scopeCounts={controls.scopeCounts}
        hintDismissed={controls.hintDismissed}
        modelsProgress={controls.modelsProgress}
        onScopeChange={controls.onScopeChange}
        onResetCamera={controls.onResetCamera}
        onZoomIn={controls.onZoomIn}
        onZoomOut={controls.onZoomOut}
      />

      <StageDock
        exhibits={scene.visibleExhibits}
        selectedExhibitId={scene.selectedStageId}
        hoveredExhibitId={scene.hoveredExhibitId}
        reducedMotion={scene.reducedMotion}
        onSelectExhibit={scene.onSelectExhibit}
        onHoverExhibit={scene.onHoverExhibit}
      />

      <ProjectInspector
        item={inspector.item}
        mode="in-stage"
        isBlocked={inspector.isBlocked}
        stageStep={inspector.stageStep}
        onClose={inspector.onClose}
      />
    </section>
  );
});

export default StageViewport;
