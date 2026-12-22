import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
} from 'react';
import { Canvas, type RootState } from '@react-three/fiber';
import * as THREE from 'three';
import { getIsDarkTheme } from '@/hooks/useIsDarkTheme';
import { getInitialDpr, isCoarsePointer } from '@/lib/projects/capability';
import { getScenePalette } from '@/lib/projects/scene-theme';
import type { StageDioramaProps } from '@/types/projects';
import CameraRig from './CameraRig';
import CrystalStage from './CrystalStage';
import { clearGlbCache } from './glb-loader';
import PetalSnowField from './PetalSnowField';
import { createSceneThemeBridge, SceneThemeContext } from './scene-context';
import { createIdempotentDisposer, disposeObjectTree } from './scene-dispose';
import SceneEnvironment from './SceneEnvironment';
import SceneLighting, {
  FocusLight,
  type FocusLightTarget,
} from './SceneLighting';
import {
  MOBILE_OVERVIEW_CAMERA_PRESET,
  OVERVIEW_CAMERA_PRESET,
  STAGE_CAMERA_FOV,
} from './stage-constants';
import { computeStageExhibitPlacements } from './stage-placements';
import {
  StagePinProjector,
  StageProjectedPinsOverlay,
  useIsStagePinsSuppressed,
  type StagePinElementMap,
} from './StageProjectedPins';
import {
  DprGovernorDriver,
  useIsStageRuntimePaused,
} from './StageRuntimeDrivers';
import StageSculptures from './StageSculptures';

/** 3D Inazuma Mountaintop Sakura Shrine stage with GLB exhibits, IBL, and inspector framing. */
const StageDioramaCanvas: FC<StageDioramaProps> = memo(
  function StageDioramaCanvas({
    exhibits,
    activeScope,
    selectedExhibitId,
    hoveredExhibitId,
    isInStageInspectorOpen,
    onSelectExhibit,
    onHoverExhibit,
    resetSignal,
    zoomSignal,
    reducedMotion = false,
    paused = false,
    onContextLost,
    onModelsProgress,
  }) {
    const [coarsePointer] = useState(() => isCoarsePointer());
    const [initialDpr] = useState(() => getInitialDpr(coarsePointer));
    const [initialThemeMix] = useState(() =>
      typeof document !== 'undefined' && getIsDarkTheme() ? 1 : 0,
    );
    const [dpr, setDpr] = useState(initialDpr);
    const [isInViewport, setIsInViewport] = useState(true);
    const [contextLost, setContextLost] = useState(false);

    const isRuntimePaused = useIsStageRuntimePaused();
    const pinsSuppressed = useIsStagePinsSuppressed(selectedExhibitId);

    const containerRef = useRef<HTMLDivElement | null>(null);
    const pinElementsRef = useRef<StagePinElementMap>(new Map());
    const onContextLostRef = useRef(onContextLost);
    const selectedExhibitIdRef = useRef(selectedExhibitId);
    const disposeRef = useRef<(() => void) | null>(null);
    const themeMixRef = useRef<number>(initialThemeMix);

    useEffect(() => {
      onContextLostRef.current = onContextLost;
    }, [onContextLost]);

    useEffect(() => {
      selectedExhibitIdRef.current = selectedExhibitId;
    }, [selectedExhibitId]);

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

    const initialExposure = getScenePalette(
      initialThemeMix > 0.5,
    ).toneMappingExposure;

    const cameraConfig = useMemo(() => {
      const preset = coarsePointer
        ? MOBILE_OVERVIEW_CAMERA_PRESET
        : OVERVIEW_CAMERA_PRESET;
      return {
        fov: coarsePointer ? STAGE_CAMERA_FOV.mobile : STAGE_CAMERA_FOV.desktop,
        near: 0.1,
        far: 260,
        position: [
          preset.position[0],
          preset.position[1],
          preset.position[2],
        ] as [number, number, number],
      };
    }, [coarsePointer]);

    const glConfig = useMemo(
      () => ({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance' as const,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: initialExposure,
      }),
      [initialExposure],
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

    const handleCreated = useCallback(
      (state: RootState) => {
        const { gl, scene } = state;
        const canvas = gl.domElement;

        // FIXED: Make gl.forceContextLoss null-safe and idempotent so swap/unmount
        // or real context loss never logs `context already lost`.
        const rawForceContextLoss = gl.forceContextLoss.bind(gl);
        gl.forceContextLoss = () => {
          if (!gl.getContext()?.isContextLost()) rawForceContextLoss();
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
          canvas.removeEventListener(
            'webglcontextlost',
            handleContextLost,
            false,
          );
          themeBridge.runCleanups();
          disposeObjectTree(scene);
          clearGlbCache();
          gl.dispose();
          gl.forceContextLoss();
        });
      },
      [themeBridge],
    );

    const handleStageMiss = useCallback(() => {
      if (selectedExhibitIdRef.current !== null) onSelectExhibit(null);
    }, [onSelectExhibit]);

    const isRunning =
      !paused && !isRuntimePaused && isInViewport && !contextLost;

    return (
      <div
        ref={containerRef}
        className="relative h-full w-full select-none"
        data-pagefind-ignore=""
        role="region"
        aria-label="3D 樱雪神社展台">
        {/* FIXED: Use percentage (THREE.PCFShadowMap) for soft Vogel-disk PCF shadows without r182 PCFSoftShadowMap deprecation warnings. */}
        {/* FIXED: Keep onPointerMissed as a belt-and-suspenders fallback before anime-sky-dome mounts; CrystalStage owns drag-filtered clicks thereafter. */}
        <Canvas
          frameloop={isRunning ? 'always' : 'demand'}
          dpr={dpr}
          shadows="percentage"
          camera={cameraConfig}
          gl={glConfig}
          onPointerMissed={handleStageMiss}
          onCreated={handleCreated}>
          <SceneThemeContext.Provider value={themeBridge}>
            <SceneEnvironment />
            <SceneLighting />
            <FocusLight focusTarget={focusLightTarget} />
            <CrystalStage onStageMiss={handleStageMiss} />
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
              reducedMotion={reducedMotion}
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
          hoveredExhibitId={hoveredExhibitId}
          hidden={pinsSuppressed}
          onSelectExhibit={onSelectExhibit}
          onHoverExhibit={onHoverExhibit}
          pinElementsRef={pinElementsRef}
        />
      </div>
    );
  },
);

export default StageDioramaCanvas;
