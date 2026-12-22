export {
  MOBILE_OVERVIEW_CAMERA_PRESET,
  OVERVIEW_CAMERA_PRESET,
  STAGE_CAMERA_FOV,
  STAGE_CENTERPIECE_POSITION,
  STAGE_RADII,
  type CameraPreset,
  type StageExhibitPlacement,
  type Vec3Tuple,
} from '@/components/projects/scene/stage-constants';
export {
  computeInspectorViewOffset,
  computeStageExhibitPlacements,
} from '@/components/projects/scene/stage-placements';

export interface SceneThemePalette {
  readonly mode: 'light' | 'dark';
  readonly canvasBg: string;
  readonly sakuraPrimary: string;
  readonly sakuraGlow: string;
  readonly skyPrimary: string;
  readonly skyIce: string;
  readonly crystalCore: string;
  readonly crystalTint: string;
  readonly stageBase: string;
  readonly stageEdge: string;
  readonly porcelainColor: string;
  readonly contactShadowColor: string;
  readonly floorInner: string;
  readonly floorOuter: string;
  readonly ambientColor: string;
  readonly ambientIntensity: number;
  readonly hemiSkyColor: string;
  readonly hemiGroundColor: string;
  readonly hemiIntensity: number;
  readonly keyLightColor: string;
  readonly keyLightIntensity: number;
  readonly rimLightColor: string;
  readonly rimLightIntensity: number;
  readonly sakuraFillColor: string;
  readonly sakuraFillIntensity: number;
  readonly cyanFillColor: string;
  readonly cyanFillIntensity: number;
  readonly focusLightIntensity: number;
  readonly envIntensity: number;
  readonly toneMappingExposure: number;
  readonly fogColor: string;
  readonly fogNear: number;
  readonly fogFar: number;
  readonly petalColors: readonly [string, string, string];
  readonly emissiveScale: number;
  readonly fresnelOpacity: number;
}

/**
 * Light and Dark 3D palettes calibrated for procedural RoomEnvironment IBL:
 * Light Mode preserves a 4-step pearl-lavender-blue luminance hierarchy without
 * chalky white-out; Dark Mode delivers glossy sapphire reflections.
 */
export const SCENE_THEME_PALETTES: Readonly<
  Record<'light' | 'dark', SceneThemePalette>
> = {
  light: {
    mode: 'light',
    canvasBg: '#edf2fa',
    sakuraPrimary: '#e9536a',
    sakuraGlow: '#ffafd9',
    skyPrimary: '#38a3db',
    skyIce: '#80dbff',
    crystalCore: '#ffffff',
    crystalTint: '#cfe0f7',
    stageBase: '#dce6f7',
    stageEdge: '#9bb7df',
    porcelainColor: '#e5edf9',
    contactShadowColor: '#283558',
    floorInner: '#f5cfe0',
    floorOuter: '#b6d8f7',
    ambientColor: '#f6f5ff',
    ambientIntensity: 0.26,
    hemiSkyColor: '#eef6ff',
    hemiGroundColor: '#a4cef4',
    hemiIntensity: 0.68,
    keyLightColor: '#fff8f0',
    keyLightIntensity: 1.72,
    rimLightColor: '#ffd6ec',
    rimLightIntensity: 1.2,
    sakuraFillColor: '#ff9ec8',
    sakuraFillIntensity: 0.55,
    cyanFillColor: '#6ecfff',
    cyanFillIntensity: 0.52,
    focusLightIntensity: 1.4,
    envIntensity: 0.78,
    toneMappingExposure: 0.94,
    fogColor: '#edf2fa',
    fogNear: 30,
    fogFar: 74,
    petalColors: ['#f799c4', '#72c8f7', '#ffffff'],
    emissiveScale: 0.55,
    fresnelOpacity: 0.72,
  },
  dark: {
    mode: 'dark',
    canvasBg: '#141925',
    sakuraPrimary: '#f18bb3',
    sakuraGlow: '#ff9cc8',
    skyPrimary: '#9ad5f2',
    skyIce: '#6cc9fa',
    crystalCore: '#e8f4ff',
    crystalTint: '#243454',
    stageBase: '#162038',
    stageEdge: '#324872',
    porcelainColor: '#1d2944',
    contactShadowColor: '#040712',
    floorInner: '#24233f',
    floorOuter: '#141925',
    ambientColor: '#5c6f9c',
    ambientIntensity: 0.26,
    hemiSkyColor: '#92c4f8',
    hemiGroundColor: '#2e548a',
    hemiIntensity: 0.74,
    keyLightColor: '#cce2ff',
    keyLightIntensity: 1.48,
    rimLightColor: '#f5a6d2',
    rimLightIntensity: 1.55,
    sakuraFillColor: '#f18bb3',
    sakuraFillIntensity: 1.45,
    cyanFillColor: '#76d2ff',
    cyanFillIntensity: 1.35,
    focusLightIntensity: 2.4,
    envIntensity: 0.62,
    toneMappingExposure: 1.08,
    fogColor: '#141925',
    fogNear: 28,
    fogFar: 70,
    petalColors: ['#f18bb3', '#80dbff', '#eef6ff'],
    emissiveScale: 0.98,
    fresnelOpacity: 0.86,
  },
};

export function getScenePalette(isDark: boolean): SceneThemePalette {
  return isDark ? SCENE_THEME_PALETTES.dark : SCENE_THEME_PALETTES.light;
}

/**
 * Mulberry32 deterministic PRNG in [0, 1). Avoids Math.random() inside React
 * render/useMemo paths while producing well-distributed organic variation.
 */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
