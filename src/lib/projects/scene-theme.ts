export interface SceneThemePalette {
  readonly mode: 'light' | 'dark';
  readonly crystalCore: string;
  readonly stageEdge: string;
  readonly porcelainColor: string;
  readonly contactShadowColor: string;
  readonly ambientColor: string;
  readonly ambientIntensity: number;
  readonly hemiSkyColor: string;
  readonly hemiGroundColor: string;
  readonly hemiIntensity: number;
  readonly keyLightColor: string;
  readonly keyLightIntensity: number;
  readonly rimLightColor: string;
  readonly rimLightIntensity: number;
  readonly focusLightIntensity: number;
  readonly envIntensity: number;
  readonly toneMappingExposure: number;
  readonly fogColor: string;
  readonly fogNear: number;
  readonly fogFar: number;
  readonly petalColors: readonly [string, string, string];
  readonly fireflyColors: readonly [string, string, string];
  readonly emissiveScale: number;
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
    crystalCore: '#ffffff',
    stageEdge: '#cfa358',
    porcelainColor: '#3f404c',
    contactShadowColor: '#485284',
    ambientColor: '#dde7ff',
    ambientIntensity: 0.36,
    hemiSkyColor: '#bfe2ff',
    hemiGroundColor: '#aca6de',
    hemiIntensity: 0.86,
    keyLightColor: '#fff5e0',
    keyLightIntensity: 1.92,
    rimLightColor: '#ffd9ec',
    rimLightIntensity: 0.92,
    focusLightIntensity: 1.5,
    envIntensity: 0.78,
    toneMappingExposure: 0.96,
    fogColor: '#c9dff8',
    fogNear: 31,
    fogFar: 74,
    petalColors: ['#ffbdd8', '#ffdce9', '#fff6fa'],
    fireflyColors: ['#fff4cc', '#ffe49e', '#ffffff'],
    emissiveScale: 0.55,
  },
  dark: {
    mode: 'dark',
    crystalCore: '#e8f4ff',
    stageEdge: '#d9aa5b',
    porcelainColor: '#252638',
    contactShadowColor: '#090b1d',
    ambientColor: '#484c86',
    ambientIntensity: 0.36,
    hemiSkyColor: '#6f89dd',
    hemiGroundColor: '#332454',
    hemiIntensity: 0.74,
    keyLightColor: '#bfd4ff',
    keyLightIntensity: 1.38,
    rimLightColor: '#f5a6d2',
    rimLightIntensity: 1.28,
    focusLightIntensity: 2.6,
    envIntensity: 0.62,
    toneMappingExposure: 1.12,
    fogColor: '#191a3a',
    fogNear: 30,
    fogFar: 76,
    petalColors: ['#f8a4cc', '#ffcae3', '#ffe5f3'],
    fireflyColors: ['#ffe484', '#ffbe55', '#fff4bd'],
    emissiveScale: 0.98,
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
