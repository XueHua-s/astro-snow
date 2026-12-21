import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Canvas, useFrame, type RootState } from '@react-three/fiber';
import * as THREE from 'three';
import { getIsDarkTheme } from '@/hooks/useIsDarkTheme';
import {
  createDprGovernor,
  getInitialDpr,
  isCoarsePointer,
} from '@/lib/projects/capability';
import {
  computeExhibitPlacements,
  MOBILE_OVERVIEW_CAMERA_PRESET,
  OVERVIEW_CAMERA_PRESET,
} from '@/lib/projects/scene-theme';
import type { DioramaCanvasProps } from '@/types/projects';
import CameraRig from './CameraRig';
import CrystalStage from './CrystalStage';
import PetalSnowField from './PetalSnowField';
import {
  PinProjector,
  ProjectedPinsOverlay,
  useIsPinsSuppressed,
  type PinElementMap,
} from './ProjectedPins';
import ProjectSculptures from './ProjectSculptures';
import { createSceneThemeBridge, SceneThemeContext } from './scene-context';
import { createIdempotentDisposer, disposeObjectTree } from './scene-dispose';
import SceneLighting from './SceneLighting';

interface DprGovernorDriverProps {
  initialDpr: number;
  active: boolean;
  onDprChange: (nextDpr: number) => void;
}

function subscribeVisibility(onChange: () => void): () => void {
  if (typeof document === 'undefined') return () => {};
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}

function getIsDocumentHidden(): boolean {
  return typeof document !== 'undefined' ? document.hidden : false;
}

function getServerHidden(): boolean {
  return false;
}

function DprGovernorDriver({
  initialDpr,
  active,
  onDprChange,
}: DprGovernorDriverProps) {
  const governor = useMemo(
    () => createDprGovernor({ initialDpr }),
    [initialDpr],
  );

  useFrame((_, delta) => {
    if (!active) return;
    const sample = governor.recordFrame(delta);
    if (sample.changed) {
      onDprChange(sample.dpr);
    }
  });

  return null;
}

/**
 * 3D "樱雪浮空展台 · Crystal Diorama Stage" powered by R3F v9 + Three.js
 * with zero Drei/postprocessing dependencies and dual-hook WebGL disposal.
 */
export default function DioramaCanvas({
  projects,
  activeDomain,
  selectedProjectId,
  onSelectProject,
  resetSignal,
  paused = false,
  onContextLost,
}: DioramaCanvasProps) {
  const [coarsePointer] = useState(() => isCoarsePointer());
  const [initialDpr] = useState(() => getInitialDpr(coarsePointer));
  const [initialThemeMix] = useState(() =>
    typeof document !== 'undefined' && getIsDarkTheme() ? 1 : 0,
  );
  const [dpr, setDpr] = useState(initialDpr);
  const [isInViewport, setIsInViewport] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const isTabHidden = useSyncExternalStore(
    subscribeVisibility,
    getIsDocumentHidden,
    getServerHidden,
  );
  const pinsSuppressed = useIsPinsSuppressed(selectedProjectId);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const pinElementsRef = useRef<PinElementMap>(new Map());
  const onContextLostRef = useRef(onContextLost);
  const disposeRef = useRef<(() => void) | null>(null);
  const themeMixRef = useRef<number>(initialThemeMix);

  useEffect(() => {
    onContextLostRef.current = onContextLost;
  }, [onContextLost]);

  const themeBridge = useMemo(
    () => createSceneThemeBridge(initialThemeMix, themeMixRef),
    [initialThemeMix],
  );

  const placements = useMemo(
    () => computeExhibitPlacements(projects),
    [projects],
  );

  const selectedPlacement = useMemo(
    () =>
      selectedProjectId
        ? (placements.find((item) => item.projectId === selectedProjectId) ??
          null)
        : null,
    [placements, selectedProjectId],
  );

  const initialCameraPos = useMemo<[number, number, number]>(() => {
    const preset = coarsePointer
      ? MOBILE_OVERVIEW_CAMERA_PRESET
      : OVERVIEW_CAMERA_PRESET;
    return [preset.position[0], preset.position[1], preset.position[2]];
  }, [coarsePointer]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInViewport(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // FIXED: Idempotent dual-hook WebGL teardown covers both React unmount
  // and Astro ClientRouter `astro:before-swap` so WebGL contexts never leak.
  useEffect(() => {
    const handleBeforeSwap = () => {
      disposeRef.current?.();
    };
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

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setContextLost(true);
      onContextLostRef.current?.();
    };

    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    disposeRef.current = createIdempotentDisposer(() => {
      // FIXED: Stop R3F & Three.js animation loops before freeing GPU resources
      // so no stray render tick runs between astro:before-swap and unmount.
      state.set({ frameloop: 'never' });
      gl.setAnimationLoop(null);
      canvas.removeEventListener('webglcontextlost', handleContextLost, false);
      disposeObjectTree(scene);
      gl.renderLists.dispose();
      gl.dispose();
      gl.forceContextLoss();
    });
  }, []);

  const handleStageMiss = useCallback(() => {
    if (selectedProjectId !== null) {
      onSelectProject(null);
    }
  }, [onSelectProject, selectedProjectId]);

  const isRunning = !paused && !isTabHidden && isInViewport && !contextLost;

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full select-none"
      data-pagefind-ignore=""
      role="region"
      aria-label="3D 樱雪浮空展台">
      <Canvas
        frameloop={isRunning ? 'always' : 'demand'}
        dpr={dpr}
        shadows={false}
        camera={{
          fov: 38,
          near: 0.1,
          far: 120,
          position: initialCameraPos,
        }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        onCreated={handleCreated}>
        <SceneThemeContext.Provider value={themeBridge}>
          <SceneLighting />
          <CrystalStage onStageMiss={handleStageMiss} />
          <ProjectSculptures
            projects={projects}
            placements={placements}
            activeDomain={activeDomain}
            selectedProjectId={selectedProjectId}
            onSelectProject={onSelectProject}
          />
          <PetalSnowField coarsePointer={coarsePointer} />
          <CameraRig
            selectedPlacement={selectedPlacement}
            resetSignal={resetSignal}
            coarsePointer={coarsePointer}
          />
          <PinProjector
            placements={placements}
            activeDomain={activeDomain}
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

      <ProjectedPinsOverlay
        projects={projects}
        placements={placements}
        activeDomain={activeDomain}
        selectedProjectId={selectedProjectId}
        onSelectProject={onSelectProject}
        pinElementsRef={pinElementsRef}
      />
    </div>
  );
}
