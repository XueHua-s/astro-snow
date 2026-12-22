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
import type { InspectorMode, StageStepControls } from './ProjectInspector';
import type { StageFallbackReason } from './StageHudHeader';
import type { ModelsProgressState } from './StageOverlayControls';
import { buildInspectableCatalog } from './inspectable';
import { computeDomainCounts, isEditableTarget } from './project-meta';

interface SelectionState {
  id: string;
  source: 'stage' | 'catalog';
}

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

export function useProjectsStageState({
  data,
  hasHydrated,
  prefersReducedMotion,
  webglSupported,
  hasDioramaLoader,
  isMobile,
  isModalBlocked,
  stageFrameRef,
}: UseProjectsStageStateArgs) {
  const [activeDomain, setActiveDomain] = useState<ProjectDomain | 'all'>(
    'all',
  );
  const [activeScope, setActiveScope] = useState<StageScopeFilter>('all');
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [hoveredExhibitId, setHoveredExhibitId] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [zoomSignal, setZoomSignal] = useState({ seq: 0, delta: 0 });
  const [hintDismissed, setHintDismissed] = useState(false);
  const [modelsProgress, setModelsProgress] =
    useState<ModelsProgressState | null>(null);
  const [userModeOverride, setUserModeOverride] = useState<
    '3d' | 'lite' | null
  >(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const canUse3D =
    hasDioramaLoader && hasHydrated && webglSupported && !webglFailed;
  const viewMode: '3d' | 'lite' = !canUse3D
    ? 'lite'
    : (userModeOverride ?? (prefersReducedMotion ? 'lite' : '3d'));

  const fallbackReason: StageFallbackReason = webglFailed
    ? 'error'
    : !hasDioramaLoader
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
  const { stageExhibitIds, stageUpstreamIds, inspectableById, scopeCounts } =
    useMemo(() => buildInspectableCatalog(data), [data]);
  const visibleStageExhibits = useMemo(
    () =>
      activeScope === 'all'
        ? data.stageExhibits
        : data.stageExhibits.filter((item) => item.origin === activeScope),
    [activeScope, data.stageExhibits],
  );
  const { domainCounts, filteredFeatured, filteredExperiments } = useMemo(
    () => ({
      domainCounts: computeDomainCounts(featuredProjects),
      filteredFeatured:
        activeDomain === 'all'
          ? featuredProjects
          : featuredProjects.filter((item) => item.domain === activeDomain),
      filteredExperiments:
        activeDomain === 'all'
          ? data.experiments
          : data.experiments.filter((item) => item.domain === activeDomain),
    }),
    [activeDomain, data.experiments, featuredProjects],
  );

  const selectedItem = selection
    ? (inspectableById.get(selection.id) ?? null)
    : null;
  const inspectorMode: InspectorMode = isMobile
    ? 'sheet'
    : selection?.source === 'stage' && viewMode === '3d'
      ? 'in-stage'
      : 'modal';
  const isInStageInspectorOpen =
    Boolean(selectedItem) && inspectorMode === 'in-stage' && !isModalBlocked;

  const stageStep = useMemo<StageStepControls | null>(() => {
    if (selection?.source !== 'stage' || visibleStageExhibits.length <= 1) {
      return null;
    }
    const index = visibleStageExhibits.findIndex(
      (item) => item.id === selection.id,
    );
    if (index < 0) return null;
    const total = visibleStageExhibits.length;
    return {
      index,
      total,
      onPrev: () =>
        setSelection({
          id: visibleStageExhibits[(index - 1 + total) % total].id,
          source: 'stage',
        }),
      onNext: () =>
        setSelection({
          id: visibleStageExhibits[(index + 1) % total].id,
          source: 'stage',
        }),
    };
  }, [selection, visibleStageExhibits]);

  const dismissHint = useCallback(() => setHintDismissed(true), []);
  const selectStageExhibit = useCallback((id: string | null) => {
    setHintDismissed(true);
    // FIXED: Clear hover state on selection change because projected pins unmount
    // immediately without firing mouseleave/blur, which otherwise strands hover.
    setHoveredExhibitId(null);
    setSelection(id ? { id, source: 'stage' } : null);
  }, []);
  const selectCatalogItem = useCallback((id: string) => {
    setSelection({ id, source: 'catalog' });
  }, []);
  const closeInspector = useCallback(() => setSelection(null), []);
  const resetDomain = useCallback(() => setActiveDomain('all'), []);
  const resetCamera = useCallback(() => {
    setSelection((prev) => (prev?.source === 'stage' ? null : prev));
    setResetSignal((count) => count + 1);
  }, []);
  const zoomIn = useCallback(() => {
    setHintDismissed(true);
    setZoomSignal((prev) => ({ seq: prev.seq + 1, delta: 1 }));
  }, []);
  const zoomOut = useCallback(() => {
    setHintDismissed(true);
    setZoomSignal((prev) => ({ seq: prev.seq + 1, delta: -1 }));
  }, []);

  const changeScope = useCallback(
    (scope: StageScopeFilter) => {
      setActiveScope(scope);
      if (scope !== 'all' && selection?.source === 'stage') {
        const current = inspectableById.get(selection.id);
        if (current && current.origin !== scope) setSelection(null);
      }
    },
    [inspectableById, selection],
  );

  const changeDomain = useCallback(
    (domain: ProjectDomain | 'all') => {
      setActiveDomain(domain);
      if (domain !== 'all' && selection?.source === 'catalog') {
        const current = inspectableById.get(selection.id);
        if (current?.origin === 'owned' && current.domain !== domain) {
          setSelection(null);
        }
      }
    },
    [inspectableById, selection],
  );

  const jumpToStage = useCallback(
    (id: string) => {
      if (viewMode !== '3d' || !stageExhibitIds.has(id)) return;
      const target = inspectableById.get(id);
      if (target && activeScope !== 'all' && target.origin !== activeScope) {
        setActiveScope('all');
      }
      setHintDismissed(true);
      setSelection({ id, source: 'stage' });
      stageFrameRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? 'instant' : 'smooth',
        block: 'center',
      });
    },
    [
      activeScope,
      inspectableById,
      prefersReducedMotion,
      stageExhibitIds,
      stageFrameRef,
      viewMode,
    ],
  );

  const selectViewMode = useCallback(
    (mode: '3d' | 'lite') => {
      if (mode === '3d' && !canUse3D) return;
      setUserModeOverride(mode);
      setHoveredExhibitId(null);
      setSelection((prev) => (prev?.source === 'stage' ? null : prev));
    },
    [canUse3D],
  );

  const reportModelsProgress = useCallback((loaded: number, total: number) => {
    setModelsProgress((prev) =>
      prev?.loaded === loaded && prev.total === total
        ? prev
        : { loaded, total },
    );
  }, []);

  const triggerStageFallback = useCallback(() => {
    setWebglFailed(true);
    setSelection((prev) => (prev?.source === 'stage' ? null : prev));
  }, []);

  useEffect(() => {
    if (viewMode !== '3d' || isModalBlocked || selection?.source === 'catalog')
      return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.key === 'r' || event.key === 'R') &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        resetCamera();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isModalBlocked, resetCamera, selection?.source, viewMode]);

  return {
    activeDomain,
    activeScope,
    canUse3D,
    domainCounts,
    fallbackReason,
    filteredExperiments,
    filteredFeatured,
    hintDismissed,
    hoveredExhibitId,
    inspectorMode,
    isInStageInspectorOpen,
    modelsProgress,
    resetSignal,
    scopeCounts,
    selectedItem,
    selection,
    stageStep,
    stageUpstreamIds,
    viewMode,
    visibleStageExhibits,
    zoomSignal,
    changeDomain,
    changeScope,
    closeInspector,
    dismissHint,
    jumpToStage,
    reportModelsProgress,
    resetCamera,
    resetDomain,
    selectCatalogItem,
    selectStageExhibit,
    selectViewMode,
    setHoveredExhibitId,
    triggerStageFallback,
    zoomIn,
    zoomOut,
  };
}
