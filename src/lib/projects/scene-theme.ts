import type { ProjectTier, ResolvedProject } from '@/types/projects';

export type Vec3Tuple = readonly [number, number, number];

export interface CameraPreset {
  readonly position: Vec3Tuple;
  readonly target: Vec3Tuple;
}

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
  readonly floorInner: string;
  readonly floorOuter: string;
  readonly ambientColor: string;
  readonly ambientIntensity: number;
  readonly hemiSkyColor: string;
  readonly hemiGroundColor: string;
  readonly hemiIntensity: number;
  readonly keyLightColor: string;
  readonly keyLightIntensity: number;
  readonly sakuraFillColor: string;
  readonly sakuraFillIntensity: number;
  readonly cyanFillColor: string;
  readonly cyanFillIntensity: number;
  readonly fogColor: string;
  readonly fogNear: number;
  readonly fogFar: number;
  readonly petalColors: readonly [string, string, string];
  readonly emissiveScale: number;
  readonly fresnelOpacity: number;
}

export interface ExhibitPlacement {
  readonly projectId: string;
  readonly tier: ProjectTier;
  readonly position: Vec3Tuple;
  readonly sculpturePosition: Vec3Tuple;
  readonly pinAnchor: Vec3Tuple;
  readonly rotationY: number;
  readonly pedestalRadius: number;
  readonly pedestalHeight: number;
  readonly cameraPosition: Vec3Tuple;
  readonly cameraTarget: Vec3Tuple;
}

/**
 * Light and Dark 3D palettes harmonized with astro-snow's ACG Sakura-Pink
 * (#e9536a / #ffafd9) and Sky-Blue (#38a3db / #80dbff) Liquid Glass tokens.
 */
export const SCENE_THEME_PALETTES: Readonly<
  Record<'light' | 'dark', SceneThemePalette>
> = {
  light: {
    mode: 'light',
    canvasBg: '#f3f3f7',
    sakuraPrimary: '#e9536a',
    sakuraGlow: '#ffafd9',
    skyPrimary: '#38a3db',
    skyIce: '#80dbff',
    crystalCore: '#ffffff',
    crystalTint: '#dde9fa',
    stageBase: '#f4f7fd',
    stageEdge: '#bfd7f5',
    floorInner: '#ffdbe9',
    floorOuter: '#cde7fc',
    ambientColor: '#fff6fa',
    ambientIntensity: 0.86,
    hemiSkyColor: '#eef6ff',
    hemiGroundColor: '#cde4fa',
    hemiIntensity: 1.18,
    keyLightColor: '#ffffff',
    keyLightIntensity: 1.5,
    sakuraFillColor: '#ff9ec8',
    sakuraFillIntensity: 0.96,
    cyanFillColor: '#6ecfff',
    cyanFillIntensity: 0.92,
    fogColor: '#eef3fb',
    fogNear: 26,
    fogFar: 66,
    petalColors: ['#ffafd9', '#80dbff', '#ffffff'],
    emissiveScale: 0.56,
    fresnelOpacity: 0.76,
  },
  dark: {
    mode: 'dark',
    canvasBg: '#141925',
    sakuraPrimary: '#f18bb3',
    sakuraGlow: '#ff9cc8',
    skyPrimary: '#9ad5f2',
    skyIce: '#6cc9fa',
    crystalCore: '#e8f4ff',
    crystalTint: '#1f2a42',
    stageBase: '#182135',
    stageEdge: '#2e3f60',
    floorInner: '#24233f',
    floorOuter: '#141925',
    ambientColor: '#5c6d94',
    ambientIntensity: 0.58,
    hemiSkyColor: '#98c4f2',
    hemiGroundColor: '#1b1f33',
    hemiIntensity: 0.92,
    keyLightColor: '#eaf3ff',
    keyLightIntensity: 1.45,
    sakuraFillColor: '#f18bb3',
    sakuraFillIntensity: 1.2,
    cyanFillColor: '#80dbff',
    cyanFillIntensity: 1.15,
    fogColor: '#141925',
    fogNear: 24,
    fogFar: 62,
    petalColors: ['#f18bb3', '#80dbff', '#eef6ff'],
    emissiveScale: 0.95,
    fresnelOpacity: 0.86,
  },
};

export const OVERVIEW_CAMERA_PRESET: CameraPreset = {
  position: [0, 7.6, 15.6],
  target: [0, 0.9, -0.35],
};

export const MOBILE_OVERVIEW_CAMERA_PRESET: CameraPreset = {
  position: [0, 9.2, 19.2],
  target: [0, 0.85, -0.25],
};

export const STAGE_RADII = {
  heroArc: 4.65,
  heroArcZOffset: 0.55,
  heroTerraceBaseY: 0.42,
  heroSanctuaryRing: 5.75,
  outerOrbitRing: 8.4,
  floorRadius: 11.4,
} as const;

const HERO_FOCUS_DISTANCE = 5.35;
const HERO_PLAZA_ANCHOR_Z = 1.9;
const OUTER_FOCUS_DISTANCE = 4.85;
const OUTER_BASE_Y = 0.14;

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

function roundCoord(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function computeHeroPlacement(
  project: ResolvedProject,
  index: number,
  total: number,
): ExhibitPlacement {
  const maxSpan = Math.min(Math.PI * 0.88, Math.max(0.62, (total - 1) * 0.5));
  const t = total <= 1 ? 0.5 : index / (total - 1);
  const angle = total <= 1 ? 0 : -maxSpan / 2 + t * maxSpan;
  const crownBoost = total <= 1 ? 0.16 : 0.16 * Math.cos((t - 0.5) * Math.PI);

  const x = roundCoord(Math.sin(angle) * STAGE_RADII.heroArc);
  const z = roundCoord(
    -Math.cos(angle) * STAGE_RADII.heroArc + STAGE_RADII.heroArcZOffset,
  );
  const y = roundCoord(STAGE_RADII.heroTerraceBaseY + crownBoost);

  const pedestalHeight = 0.54;
  const pedestalRadius = 0.96;
  const sculptureY = roundCoord(y + pedestalHeight + 1.05);
  const pinY = roundCoord(sculptureY + 1.42);

  // Place focus camera inside the open front crystal plaza so sightlines are
  // geometrically guaranteed clear of every other pedestal on the concave arc.
  const dx = -x;
  const dz = HERO_PLAZA_ANCHOR_Z - z;
  const len = Math.hypot(dx, dz) || 1;
  const camX = roundCoord(x + (dx / len) * HERO_FOCUS_DISTANCE);
  const camY = roundCoord(y + 2.55);
  const camZ = roundCoord(z + (dz / len) * HERO_FOCUS_DISTANCE);

  return {
    projectId: project.id,
    tier: project.tier,
    position: [x, y, z],
    sculpturePosition: [x, sculptureY, z],
    pinAnchor: [x, pinY, z],
    rotationY: roundCoord(-angle * 0.85),
    pedestalRadius,
    pedestalHeight,
    cameraPosition: [camX, camY, camZ],
    cameraTarget: [x, roundCoord(sculptureY - 0.08), z],
  };
}

function computeOuterPlacement(
  project: ResolvedProject,
  index: number,
  total: number,
): ExhibitPlacement {
  // FIXED: Phase-shift odd counts off both 0 (+Z front) and π (-Z rear behind
  // center Hero) so outer monoliths stay visible in open gaps from overview.
  const oddShift = total % 2 === 1 ? Math.PI / (total * 3.2) : 0;
  const angle = (Math.PI * 2 * index) / total + Math.PI / total + oddShift;
  const sinA = Math.sin(angle);
  const cosA = Math.cos(angle);

  const x = roundCoord(sinA * STAGE_RADII.outerOrbitRing);
  const z = roundCoord(cosA * STAGE_RADII.outerOrbitRing);
  const y = roundCoord(OUTER_BASE_Y + 0.14 * Math.sin(angle * 2));

  const pedestalHeight = 0.42;
  const pedestalRadius = 0.72;
  const sculptureY = roundCoord(y + pedestalHeight + 0.96);
  const pinY = roundCoord(sculptureY + 1.24);

  // Place focus camera radially outward so no exhibit can stand between the
  // camera and the monolith while keeping the glowing Hero terrace behind it.
  const camX = roundCoord(x + sinA * OUTER_FOCUS_DISTANCE);
  const camY = roundCoord(y + 2.38);
  const camZ = roundCoord(z + cosA * OUTER_FOCUS_DISTANCE);

  return {
    projectId: project.id,
    tier: project.tier,
    position: [x, y, z],
    sculpturePosition: [x, sculptureY, z],
    pinAnchor: [x, pinY, z],
    rotationY: roundCoord(angle + Math.PI),
    pedestalRadius,
    pedestalHeight,
    cameraPosition: [camX, camY, camZ],
    cameraTarget: [x, roundCoord(sculptureY - 0.05), z],
  };
}

/**
 * Computes unobstructed 3D diorama placements for Hero (inner elevated terrace)
 * and Showcase/other projects (dynamic 2π * i / n outer crystalline ring).
 */
export function computeExhibitPlacements(
  projects: readonly ResolvedProject[],
): ExhibitPlacement[] {
  if (projects.length === 0) return [];

  const heroes = projects.filter((project) => project.tier === 'hero');
  const outer = projects.filter((project) => project.tier !== 'hero');

  const placements: ExhibitPlacement[] = [];
  for (let i = 0; i < heroes.length; i += 1) {
    placements.push(computeHeroPlacement(heroes[i], i, heroes.length));
  }
  for (let i = 0; i < outer.length; i += 1) {
    placements.push(computeOuterPlacement(outer[i], i, outer.length));
  }
  return placements;
}
