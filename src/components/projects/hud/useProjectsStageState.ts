import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type RefObject,
} from 'react';
import type {
  ProjectDomain,
  ProjectsPageData,
  StageScopeFilter,
} from '@/types/projects';
import type { ModelsProgressState } from './StageOverlayControls';
import type {
  StageControlsGroup,
  StageInspectorGroup,
  StageSceneGroup,
} from './StageViewport';
import {
  buildInspectableCatalog,
  buildStageStepControls,
  clearIncompatibleDomainSelection,
  clearIncompatibleScopeSelection,
  resolveStagePresentation,
  type StageSelectionState,
} from './inspectable';
import {
  computeDomainCounts,
  filterProjectsByDomain,
  isStageResetKey,
} from './project-meta';

export interface UseProjectsStageStateArgs {
  data: ProjectsPageData;
  hasHydrated: boolean;
  prefersReducedMotion: boolean;
  webglSupported: boolean;
  hasDioramaLoader: boolean;
  isMobile: boolean;
  isModalBlocked: boolean;
  stageFrameRef: RefObject<HTMLElement | null>;
}

const clearStageSelection = (prev: StageSelectionState | null) =>
  prev?.source === 'stage' ? null : prev;

export function useProjectsStageState(args: UseProjectsStageStateArgs) {
  const { data, isModalBlocked, prefersReducedMotion, stageFrameRef } = args;
  const [activeDomain, setActiveDomain] = useState<ProjectDomain | 'all'>(
    'all',
  );
  const [activeScope, setActiveScope] = useState<StageScopeFilter>('all');
  const [selection, setSelection] = useState<StageSelectionState | null>(null);
  const [hoveredExhibitId, setHoveredExhibitId] = useState<string | null>(null);
  const [cameraSignals, setCameraSignals] = useState({
    reset: 0,
    zoom: { seq: 0, delta: 0 },
  });
  const [hintDismissed, setHintDismissed] = useState(false);
  const [modelsProgress, setModelsProgress] =
    useState<ModelsProgressState | null>(null);
  const [userModeOverride, setUserModeOverride] = useState<
    '3d' | 'lite' | null
  >(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const featuredProjects = useMemo(
    () => [...data.hero, ...data.showcase],
    [data.hero, data.showcase],
  );
  const catalog = useMemo(() => buildInspectableCatalog(data), [data]);
  const visibleStageExhibits = useMemo(
    () =>
      activeScope === 'all'
        ? data.stageExhibits
        : data.stageExhibits.filter((item) => item.origin === activeScope),
    [activeScope, data.stageExhibits],
  );

  // Split derived catalog memos so switching activeDomain never recomputes domainCounts.
  const domainCounts = useMemo(
    () => computeDomainCounts(featuredProjects),
    [featuredProjects],
  );
  const filteredFeatured = useMemo(
    () => filterProjectsByDomain(featuredProjects, activeDomain),
    [activeDomain, featuredProjects],
  );
  const filteredExperiments = useMemo(
    () => filterProjectsByDomain(data.experiments, activeDomain),
    [activeDomain, data.experiments],
  );

  const presentation = resolveStagePresentation({
    ...args,
    webglFailed,
    userModeOverride,
    selection,
    inspectableById: catalog.inspectableById,
  });
  const { viewMode, canUse3D } = presentation;

  const stageStep = useMemo(
    () =>
      buildStageStepControls(selection, visibleStageExhibits, (id) =>
        setSelection({ id, source: 'stage' }),
      ),
    [selection, visibleStageExhibits],
  );

  // Stable zero-dep handlers bundled once so React.memo children keep identity.
  const handlers = useMemo(() => {
    const stepZoom = (delta: number) => {
      setHintDismissed(true);
      setCameraSignals((prev) => ({
        ...prev,
        zoom: { seq: prev.zoom.seq + 1, delta },
      }));
    };
    return {
      dismissHint: () => setHintDismissed(true),
      selectStageExhibit: (id: string | null) => {
        setHintDismissed(true);
        // FIXED: Clear hover state on selection change because projected pins
        // unmount immediately without firing mouseleave/blur.
        setHoveredExhibitId(null);
        setSelection(id ? { id, source: 'stage' } : null);
      },
      selectCatalogItem: (id: string) =>
        setSelection({ id, source: 'catalog' }),
      closeInspector: () => setSelection(null),
      resetDomain: () => setActiveDomain('all'),
      resetCamera: () => {
        setSelection(clearStageSelection);
        setCameraSignals((prev) => ({ ...prev, reset: prev.reset + 1 }));
      },
      zoomIn: () => stepZoom(1),
      zoomOut: () => stepZoom(-1),
      reportModelsProgress: (loaded: number, total: number) =>
        setModelsProgress((prev) =>
          prev?.loaded === loaded && prev.total === total
            ? prev
            : { loaded, total },
        ),
      triggerStageFallback: () => {
        setWebglFailed(true);
        setModelsProgress(null);
        setSelection(clearStageSelection);
      },
    };
  }, []);

  const changeScope = useCallback(
    (scope: StageScopeFilter) => {
      setActiveScope(scope);
      setSelection((prev) =>
        clearIncompatibleScopeSelection(prev, scope, catalog.inspectableById),
      );
    },
    [catalog.inspectableById],
  );

  const changeDomain = useCallback(
    (domain: ProjectDomain | 'all') => {
      setActiveDomain(domain);
      setSelection((prev) =>
        clearIncompatibleDomainSelection(prev, domain, catalog.inspectableById),
      );
    },
    [catalog.inspectableById],
  );

  const jumpToStage = useCallback(
    (id: string) => {
      if (viewMode !== '3d' || !catalog.stageExhibitIds.has(id)) return;
      const target = catalog.inspectableById.get(id);
      if (target) {
        setActiveScope((prev) =>
          prev !== 'all' && target.origin !== prev ? 'all' : prev,
        );
      }
      setHintDismissed(true);
      setSelection({ id, source: 'stage' });
      stageFrameRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? 'instant' : 'smooth',
        block: 'center',
      });
    },
    [catalog, prefersReducedMotion, stageFrameRef, viewMode],
  );

  const selectViewMode = useCallback(
    (mode: '3d' | 'lite') => {
      if (mode === '3d' && !canUse3D) return;
      setUserModeOverride(mode);
      setModelsProgress(null);
      setHoveredExhibitId(null);
      setSelection(clearStageSelection);
    },
    [canUse3D],
  );

  useEffect(() => {
    if (viewMode !== '3d' || isModalBlocked || selection?.source === 'catalog')
      return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isStageResetKey(e)) return;
      e.preventDefault();
      handlers.resetCamera();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [handlers, isModalBlocked, selection?.source, viewMode]);

  const stageScene = useMemo<StageSceneGroup>(
    () => ({
      exhibits: data.stageExhibits,
      visibleExhibits: visibleStageExhibits,
      activeScope,
      selectedStageId: presentation.selectedStageId,
      hoveredExhibitId,
      isInStageInspectorOpen: presentation.isInStageInspectorOpen,
      isModalBlocked,
      reducedMotion: prefersReducedMotion,
      resetSignal: cameraSignals.reset,
      zoomSignal: cameraSignals.zoom,
      onSelectExhibit: handlers.selectStageExhibit,
      onHoverExhibit: setHoveredExhibitId,
      onModelsProgress: handlers.reportModelsProgress,
    }),
    [
      activeScope,
      cameraSignals,
      data.stageExhibits,
      handlers,
      hoveredExhibitId,
      isModalBlocked,
      prefersReducedMotion,
      presentation.isInStageInspectorOpen,
      presentation.selectedStageId,
      visibleStageExhibits,
    ],
  );

  const stageControls = useMemo<StageControlsGroup>(
    () => ({
      activeScope,
      scopeCounts: catalog.scopeCounts,
      hintDismissed,
      modelsProgress,
      onDismissHint: handlers.dismissHint,
      onScopeChange: changeScope,
      onResetCamera: handlers.resetCamera,
      onZoomIn: handlers.zoomIn,
      onZoomOut: handlers.zoomOut,
    }),
    [
      activeScope,
      catalog.scopeCounts,
      changeScope,
      handlers,
      hintDismissed,
      modelsProgress,
    ],
  );

  const stageInspector = useMemo<StageInspectorGroup>(
    () => ({
      item: presentation.inStageItem,
      isBlocked: isModalBlocked,
      stageStep,
      onClose: handlers.closeInspector,
    }),
    [handlers, isModalBlocked, presentation.inStageItem, stageStep],
  );

  return {
    ...presentation,
    ...handlers,
    activeDomain,
    domainCounts,
    filteredExperiments,
    filteredFeatured,
    selectedProjectId: selection?.id ?? null,
    stageControls,
    stageInspector,
    stageScene,
    stageStep,
    stageUpstreamIds: catalog.stageUpstreamIds,
    changeDomain,
    jumpToStage,
    selectViewMode,
  };
}
