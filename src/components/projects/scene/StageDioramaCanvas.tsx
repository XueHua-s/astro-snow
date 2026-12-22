import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Canvas, type RootState } from '@react-three/fiber';
import * as THREE from 'three';
import { getIsDarkTheme } from '@/hooks/useIsDarkTheme';
import { getInitialDpr, isCoarsePointer } from '@/lib/projects/capability';
import {
  computeStageExhibitPlacements,
  getScenePalette,
  MOBILE_OVERVIEW_CAMERA_PRESET,
  OVERVIEW_CAMERA_PRESET,
  STAGE_CAMERA_FOV,
} from '@/lib/projects/scene-theme';
import type { StageDioramaProps } from '@/types/projects';
import CameraRig from './CameraRig';
import CrystalStage from './CrystalStage';
import { clearGlbCache } from './glb-loader';
import PetalSnowField from './PetalSnowField';
import { createSceneThemeBridge, SceneThemeContext } from './scene-context';
import { createIdempotentDisposer, disposeObjectTree } from './scene-dispose';
import SceneEnvironment from './SceneEnvironment';
import SceneLighting, { type FocusLightTarget } from './SceneLighting';
import {
  StagePinProjector,
  StageProjectedPinsOverlay,
  useIsStagePinsSuppressed,
  type StagePinElementMap,
} from './StageProjectedPins';
import { DprGovernorDriver, useIsDocumentHidden } from './StageRuntimeDrivers';
import StageSculptures from './StageSculptures';

const MISS_DRAG_THRESHOLD_PX = 6;

/**
 * Museum-grade 3D Crystal Diorama Stage powering 9 curated GLB icon exhibits,
 * procedural RoomEnvironment IBL, 3-tier contact shadows, and asymmetric-frustum
 * camera framing for the right-hand In-Stage Spatial Inspector.
 */
const StageDioramaCanvas: FC<StageDioramaProps> = ({
  exhibits,
  activeScope,
  selectedExhibitId,
  hoveredExhibitId,
  isInStageInspectorOpen,
  onSelectExhibit,
  onHoverExhibit,
  resetSignal,
  zoomSignal,
  paused = false,
  onContextLost,
  onModelsProgress,
}) => {
  const [coarsePointer] = useState(() => isCoarsePointer());
  const [initialDpr] = useState(() => getInitialDpr(coarsePointer));
  const [initialThemeMix] = useState(() =>
    typeof document !== 'undefined' && getIsDarkTheme() ? 1 : 0,
  );
  const [dpr, setDpr] = useState(initialDpr);
  const [isInViewport, setIsInViewport] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const isTabHidden = useIsDocumentHidden();
  const pinsSuppressed = useIsStagePinsSuppressed(selectedExhibitId);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const pinElementsRef = useRef<StagePinElementMap>(new Map());
  const onContextLostRef = useRef(onContextLost);
  const disposeRef = useRef<(() => void) | null>(null);
  const themeMixRef = useRef<number>(initialThemeMix);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    onContextLostRef.current = onContextLost;
  }, [onContextLost]);

  const themeBridge = useMemo(
    () => createSceneThemeBridge(initialThemeMix, themeMixRef),
    [initialThemeMix],
  );
  const placements = useMemo(
    () => computeStageExhibitPlacements(exhibits),
    [exhibits],
  );
  const selectedPlacement = useMemo(
    () =>
      selectedExhibitId
        ? (placements.find((item) => item.exhibitId === selectedExhibitId) ??
          null)
        : null,
    [placements, selectedExhibitId],
  );

  const focusLightTarget = useMemo<FocusLightTarget | null>(() => {
    const activeId = hoveredExhibitId ?? selectedExhibitId;
    if (!activeId) return null;
    const placement = placements.find((item) => item.exhibitId === activeId);
    const exhibit = exhibits.find((item) => item.id === activeId);
    if (!placement || !exhibit) return null;
    return {
      position: placement.sculpturePosition,
      color: exhibit.accentColor,
    };
  }, [exhibits, hoveredExhibitId, placements, selectedExhibitId]);

  const initialCameraPos = useMemo<[number, number, number]>(() => {
    const preset = coarsePointer
      ? MOBILE_OVERVIEW_CAMERA_PRESET
      : OVERVIEW_CAMERA_PRESET;
    return [preset.position[0], preset.position[1], preset.position[2]];
  }, [coarsePointer]);

  const initialExposure = useMemo(
    () => getScenePalette(initialThemeMix > 0.5).toneMappingExposure,
    [initialThemeMix],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInViewport(entry.isIntersecting),
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // FIXED: Idempotent dual-hook WebGL + IBL + GLB cache teardown covers both
  // React unmount and Astro ClientRouter `astro:before-swap`.
  useEffect(() => {
    const handleBeforeSwap = () => disposeRef.current?.();
    document.addEventListener('astro:before-swap', handleBeforeSwap);
    return () => {
      document.removeEventListener('astro:before-swap', handleBeforeSwap);
      disposeRef.current?.();
      disposeRef.current = null;
    };
  }, []);

  const handleCreated = useCallback((state: RootState) => {
    const { gl, scene } = state;
    const canvas = gl.domElement;

    // FIXED: Make gl.forceContextLoss idempotent so astro:before-swap + R3F v9
    // teardown or real context loss never logs `context already lost`.
    const rawForceContextLoss = gl.forceContextLoss.bind(gl);
    gl.forceContextLoss = () => {
      if (!gl.getContext().isContextLost()) rawForceContextLoss();
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setContextLost(true);
      onContextLostRef.current?.();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    disposeRef.current = createIdempotentDisposer(() => {
      state.set({ frameloop: 'never' });
      gl.setAnimationLoop(null);
      canvas.removeEventListener('webglcontextlost', handleContextLost, false);
      if (scene.environment) {
        scene.environment.dispose();
        scene.environment = null;
      }
      disposeObjectTree(scene);
      clearGlbCache();
      gl.dispose();
      gl.forceContextLoss();
    });
  }, []);

  const handlePointerDownCapture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      pointerDownRef.current = { x: event.clientX, y: event.clientY };
    },
    [],
  );

  const handlePointerMissed = useCallback(
    (event: MouseEvent) => {
      if (selectedExhibitId === null) return;
      const down = pointerDownRef.current;
      pointerDownRef.current = null;
      if (down) {
        const moved = Math.hypot(
          event.clientX - down.x,
          event.clientY - down.y,
        );
        if (moved > MISS_DRAG_THRESHOLD_PX) return;
      }
      onSelectExhibit(null);
    },
    [onSelectExhibit, selectedExhibitId],
  );

  const handleStageMiss = useCallback(() => {
    if (selectedExhibitId !== null) onSelectExhibit(null);
  }, [onSelectExhibit, selectedExhibitId]);

  const isRunning = !paused && !isTabHidden && isInViewport && !contextLost;

  return (
    <div
      ref={containerRef}
      onPointerDownCapture={handlePointerDownCapture}
      className="relative h-full w-full select-none"
      data-pagefind-ignore=""
      role="region"
      aria-label="3D 樱雪浮空展台">
      <Canvas
        frameloop={isRunning ? 'always' : 'demand'}
        dpr={dpr}
        shadows={false}
        camera={{
          fov: coarsePointer
            ? STAGE_CAMERA_FOV.mobile
            : STAGE_CAMERA_FOV.desktop,
          near: 0.1,
          far: 120,
          position: initialCameraPos,
        }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: initialExposure,
        }}
        onPointerMissed={handlePointerMissed}
        onCreated={handleCreated}>
        <SceneThemeContext.Provider value={themeBridge}>
          <SceneEnvironment />
          <SceneLighting focusTarget={focusLightTarget} />
          <CrystalStage
            onStageMiss={handleStageMiss}
            enhanced
            hasSelection={selectedExhibitId !== null}
          />
          <StageSculptures
            exhibits={exhibits}
            placements={placements}
            activeScope={activeScope}
            selectedExhibitId={selectedExhibitId}
            hoveredExhibitId={hoveredExhibitId}
            coarsePointer={coarsePointer}
            onSelectExhibit={onSelectExhibit}
            onHoverExhibit={onHoverExhibit}
            onModelsProgress={onModelsProgress}
          />
          <PetalSnowField coarsePointer={coarsePointer} />
          <CameraRig
            selectedPlacement={selectedPlacement}
            resetSignal={resetSignal}
            coarsePointer={coarsePointer}
            isInStageInspectorOpen={isInStageInspectorOpen}
            zoomSignal={zoomSignal}
          />
          <StagePinProjector
            placements={placements}
            activeScope={activeScope}
            hoveredExhibitId={hoveredExhibitId}
            pinElementsRef={pinElementsRef}
            hidden={pinsSuppressed}
          />
          <DprGovernorDriver
            initialDpr={initialDpr}
            active={isRunning}
            onDprChange={setDpr}
          />
        </SceneThemeContext.Provider>
      </Canvas>

      <StageProjectedPinsOverlay
        exhibits={exhibits}
        placements={placements}
        activeScope={activeScope}
        selectedExhibitId={selectedExhibitId}
        hoveredExhibitId={hoveredExhibitId}
        onSelectExhibit={onSelectExhibit}
        onHoverExhibit={onHoverExhibit}
        pinElementsRef={pinElementsRef}
      />
    </div>
  );
};

export default StageDioramaCanvas;
