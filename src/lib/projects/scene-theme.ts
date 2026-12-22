export {
  MOBILE_OVERVIEW_CAMERA_PRESET,
  OVERVIEW_CAMERA_PRESET,
  SHRINE_LANDMARKS,
  STAGE_CAMERA_FOV,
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
  readonly fireflyColors: readonly [string, string, string];
  readonly emissiveScale: number;
  readonly fresnelOpacity: number;
}

/**
 * Makoto Shinkai / Genshin Impact Inazuma dual-theme 3D palettes:
 * Light Mode delivers crisp cerulean spring daylight with cool pastel
 * lavender-blue shadow bounce and luminous sakura horizon mist;
 * Dark Mode shifts to an Inazuma Night Sakura Festival with deep indigo-violet
 * moonlight, glowing amber lanterns/shoji, and warm golden fireflies.
 */
export const SCENE_THEME_PALETTES: Readonly<
  Record<'light' | 'dark', SceneThemePalette>
> = {
  light: {
    mode: 'light',
    canvasBg: '#88ceff',
    sakuraPrimary: '#e9536a',
    sakuraGlow: '#ffb4d6',
    skyPrimary: '#38a3db',
    skyIce: '#88ceff',
    crystalCore: '#ffffff',
    crystalTint: '#cfe0f7',
    stageBase: '#3d3e4a',
    stageEdge: '#cfa358',
    porcelainColor: '#3f404c',
    contactShadowColor: '#485284',
    floorInner: '#f7d9e6',
    floorOuter: '#c2dff9',
    ambientColor: '#dde7ff',
    ambientIntensity: 0.36,
    hemiSkyColor: '#bfe2ff',
    hemiGroundColor: '#aca6de',
    hemiIntensity: 0.86,
    keyLightColor: '#fff5e0',
    keyLightIntensity: 1.92,
    rimLightColor: '#ffd9ec',
    rimLightIntensity: 0.92,
    sakuraFillColor: '#ffd4e7',
    sakuraFillIntensity: 0.45,
    cyanFillColor: '#9edbff',
    cyanFillIntensity: 0.45,
    focusLightIntensity: 1.5,
    envIntensity: 0.78,
    toneMappingExposure: 0.96,
    fogColor: '#c4e0fa',
    fogNear: 25,
    fogFar: 55,
    petalColors: ['#ffbdd8', '#ffdce9', '#fff6fa'],
    fireflyColors: ['#fff4cc', '#ffe49e', '#ffffff'],
    emissiveScale: 0.55,
    fresnelOpacity: 0.72,
  },
  dark: {
    mode: 'dark',
    canvasBg: '#12172f',
    sakuraPrimary: '#f18bb3',
    sakuraGlow: '#ff9cc8',
    skyPrimary: '#9ad5f2',
    skyIce: '#6cc9fa',
    crystalCore: '#e8f4ff',
    crystalTint: '#243454',
    stageBase: '#232436',
    stageEdge: '#d9aa5b',
    porcelainColor: '#252638',
    contactShadowColor: '#090b1d',
    floorInner: '#242342',
    floorOuter: '#141730',
    ambientColor: '#484c86',
    ambientIntensity: 0.36,
    hemiSkyColor: '#6f89dd',
    hemiGroundColor: '#332454',
    hemiIntensity: 0.74,
    keyLightColor: '#bfd4ff',
    keyLightIntensity: 1.38,
    rimLightColor: '#f5a6d2',
    rimLightIntensity: 1.28,
    sakuraFillColor: '#ffb878',
    sakuraFillIntensity: 2.2,
    cyanFillColor: '#8ebeff',
    cyanFillIntensity: 1.5,
    focusLightIntensity: 2.6,
    envIntensity: 0.62,
    toneMappingExposure: 1.12,
    fogColor: '#171936',
    fogNear: 24,
    fogFar: 56,
    petalColors: ['#f8a4cc', '#ffcae3', '#ffe5f3'],
    fireflyColors: ['#ffe484', '#ffbe55', '#fff4bd'],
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
