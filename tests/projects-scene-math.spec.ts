import { describe, expect, it, vi } from 'vitest';
import {
  createDprGovernor,
  DPR_LIMITS,
  getInitialDpr,
  isCoarsePointer,
  supportsWebGL2,
} from '@/lib/projects/capability';
import {
  computeExhibitPlacements,
  createSeededRandom,
  getScenePalette,
  OVERVIEW_CAMERA_PRESET,
  SCENE_THEME_PALETTES,
  STAGE_RADII,
} from '@/lib/projects/scene-theme';
import type {
  ExhibitShape,
  ProjectTier,
  ResolvedProject,
} from '@/types/projects';

function makeProject(
  id: string,
  tier: ProjectTier,
  order: number,
  exhibitShape: ExhibitShape = 'monolith',
): ResolvedProject {
  return {
    id,
    name: id,
    fullName: `XueHua-s/${id}`,
    displayName: id,
    tier,
    domain: 'acg-web',
    order,
    pinned: tier === 'hero',
    summary: `${id} summary`,
    highlights: [],
    repoUrl: `https://github.com/XueHua-s/${id}`,
    demoUrl: null,
    blogPostUrl: null,
    cover: null,
    icon: null,
    accentColor: '#e9536a',
    exhibitShape,
    description: `${id} description`,
    stars: 10,
    forks: 1,
    primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
    languages: [{ name: 'TypeScript', color: '#3178c6', share: 1 }],
    topics: [],
    license: 'MIT',
    latestRelease: null,
    isFork: false,
    isPinnedOnProfile: tier === 'hero',
    createdAt: '2025-01-01T00:00:00Z',
    pushedAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

function pointToSegmentDistance2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq === 0) return Math.hypot(px - ax, pz - az);
  const t = Math.max(
    0,
    Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq),
  );
  return Math.hypot(px - (ax + t * abx), pz - (az + t * abz));
}

describe('scene-theme tokens and deterministic PRNG', () => {
  it('provides complete light and dark palettes harmonized with astro-snow', () => {
    const light = getScenePalette(false);
    const dark = getScenePalette(true);

    expect(light).toEqual(SCENE_THEME_PALETTES.light);
    expect(dark).toEqual(SCENE_THEME_PALETTES.dark);
    expect(light.mode).toBe('light');
    expect(dark.mode).toBe('dark');
    expect(light.canvasBg).toBe('#f3f3f7');
    expect(dark.canvasBg).toBe('#141925');
    expect(light.sakuraPrimary).toBe('#e9536a');
    expect(dark.sakuraPrimary).toBe('#f18bb3');
    expect(light.skyPrimary).toBe('#38a3db');
    expect(dark.skyPrimary).toBe('#9ad5f2');

    const hexRegex = /^#[0-9a-f]{6}$/i;
    for (const palette of [light, dark]) {
      expect(palette.fogNear).toBeLessThan(palette.fogFar);
      expect(palette.ambientIntensity).toBeGreaterThan(0);
      expect(palette.hemiIntensity).toBeGreaterThan(0);
      expect(palette.keyLightIntensity).toBeGreaterThan(0);
      expect(palette.petalColors).toHaveLength(3);
      for (const hex of [
        palette.canvasBg,
        palette.sakuraPrimary,
        palette.sakuraGlow,
        palette.skyPrimary,
        palette.skyIce,
        palette.crystalCore,
        palette.crystalTint,
        palette.stageBase,
        palette.stageEdge,
        palette.floorInner,
        palette.floorOuter,
        palette.ambientColor,
        palette.hemiSkyColor,
        palette.hemiGroundColor,
        palette.keyLightColor,
        palette.sakuraFillColor,
        palette.cyanFillColor,
        palette.fogColor,
        ...palette.petalColors,
      ]) {
        expect(hex).toMatch(hexRegex);
      }
    }
  });

  it('generates identical deterministic sequences from createSeededRandom', () => {
    const a = createSeededRandom(202605);
    const b = createSeededRandom(202605);
    const c = createSeededRandom(999999);

    const seqA = Array.from({ length: 120 }, () => a());
    const seqB = Array.from({ length: 120 }, () => b());
    const seqC = Array.from({ length: 120 }, () => c());

    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
    for (const value of seqA) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }

    // Negative and zero seeds remain bounded and finite
    const neg = createSeededRandom(-42);
    const zero = createSeededRandom(0);
    expect(neg()).toBeGreaterThanOrEqual(0);
    expect(zero()).toBeGreaterThanOrEqual(0);
  });
});

describe('computeExhibitPlacements', () => {
  it('returns an empty array for empty projects input', () => {
    expect(computeExhibitPlacements([])).toEqual([]);
  });

  it('places 5 hero exhibits on the elevated inner arc and 0 showcase exhibits cleanly', () => {
    const heroes = [
      makeProject('fast-md5-web', 'hero', 1, 'prism'),
      makeProject('svg2lottie', 'hero', 2, 'ribbons'),
      makeProject('DroidXRay', 'hero', 3, 'radar'),
      makeProject('dsh-bybit-ai-quant', 'hero', 4, 'towers'),
      makeProject('RaidenShinBoot', 'hero', 5, 'orb'),
    ];

    const placements = computeExhibitPlacements(heroes);
    expect(placements).toHaveLength(5);

    // Center hero is highest crown on the concave arc
    expect(placements[2].position[0]).toBeCloseTo(0, 2);
    expect(placements[2].position[1]).toBeGreaterThan(
      placements[0].position[1],
    );
    expect(placements[0].position[0]).toBeCloseTo(
      -placements[4].position[0],
      2,
    );
  });

  it('dynamically spaces outer showcase exhibits by 2π / n with unobstructed sightlines', () => {
    const projects = [
      makeProject('hero-1', 'hero', 1, 'prism'),
      makeProject('hero-2', 'hero', 2, 'ribbons'),
      makeProject('hero-3', 'hero', 3, 'radar'),
      makeProject('hero-4', 'hero', 4, 'towers'),
      makeProject('hero-5', 'hero', 5, 'orb'),
      makeProject('show-1', 'showcase', 6),
      makeProject('show-2', 'showcase', 7),
      makeProject('show-3', 'showcase', 8),
      makeProject('show-4', 'showcase', 9),
      makeProject('show-5', 'showcase', 10),
    ];

    const placements = computeExhibitPlacements(projects);
    expect(placements).toHaveLength(10);

    const outer = placements.filter((p) => p.tier === 'showcase');
    expect(outer).toHaveLength(5);

    const angles = outer.map((p) => Math.atan2(p.position[0], p.position[2]));
    const normalized = angles
      .map((a) => (a < 0 ? a + Math.PI * 2 : a))
      .sort((a, b) => a - b);
    const expectedStep = (Math.PI * 2) / 5;
    for (let i = 1; i < normalized.length; i += 1) {
      expect(normalized[i] - normalized[i - 1]).toBeCloseTo(expectedStep, 2);
    }

    // Every outer exhibit stays on the outer crystal ring and off both +Z front
    // and -Z rear centerlines so no monolith hides behind the center Hero.
    for (const item of outer) {
      const radius = Math.hypot(item.position[0], item.position[2]);
      expect(radius).toBeCloseTo(STAGE_RADII.outerOrbitRing, 2);
      const isFrontCenterline =
        Math.abs(item.position[0]) < 0.5 && item.position[2] > 0;
      const isRearCenterline =
        Math.abs(item.position[0]) < 1.0 && item.position[2] < 0;
      expect(isFrontCenterline).toBe(false);
      expect(isRearCenterline).toBe(false);
    }

    // Unobstructed camera sightline guarantee: no other exhibit pedestal
    // intersects the segment from cameraPosition to cameraTarget.
    for (const current of placements) {
      expect(current.cameraPosition[1]).toBeGreaterThan(0.5);
      const camDist = Math.hypot(
        current.cameraPosition[0] - current.cameraTarget[0],
        current.cameraPosition[1] - current.cameraTarget[1],
        current.cameraPosition[2] - current.cameraTarget[2],
      );
      expect(camDist).toBeGreaterThanOrEqual(4.0);
      expect(camDist).toBeLessThanOrEqual(10.0);

      for (const other of placements) {
        if (other.projectId === current.projectId) continue;
        const clearance = pointToSegmentDistance2D(
          other.position[0],
          other.position[2],
          current.cameraPosition[0],
          current.cameraPosition[2],
          current.cameraTarget[0],
          current.cameraTarget[2],
        );
        expect(clearance).toBeGreaterThan(other.pedestalRadius + 0.5);
      }
    }

    // Overview camera preset sits above stage with positive Z framing
    expect(OVERVIEW_CAMERA_PRESET.position[1]).toBeGreaterThan(5);
    expect(OVERVIEW_CAMERA_PRESET.position[2]).toBeGreaterThan(10);
  });

  it('handles a single hero project and variable outer ring counts with zero blank slots', () => {
    const oneHero = computeExhibitPlacements([makeProject('solo', 'hero', 1)]);
    expect(oneHero).toHaveLength(1);
    expect(oneHero[0].position[0]).toBe(0);

    const sixOuter = computeExhibitPlacements(
      Array.from({ length: 6 }, (_, i) => makeProject(`s-${i}`, 'showcase', i)),
    );
    expect(sixOuter).toHaveLength(6);
    const uniqueKeys = new Set(sixOuter.map((p) => p.position.join(',')));
    expect(uniqueKeys.size).toBe(6);
  });
});

describe('capability probes and DPR governor', () => {
  it('fails closed cleanly in Node when browser APIs are absent', () => {
    expect(supportsWebGL2()).toBe(false);
    expect(isCoarsePointer()).toBe(false);
    expect(getInitialDpr(false)).toBe(DPR_LIMITS.desktopMax);
    expect(getInitialDpr(true)).toBe(DPR_LIMITS.mobileMax);
  });

  it('caps initial DPR by pointer type and native devicePixelRatio', () => {
    expect(getInitialDpr(false, 2)).toBe(1.6);
    expect(getInitialDpr(true, 3)).toBe(1.2);
    expect(getInitialDpr(false, 1)).toBe(1);
    expect(getInitialDpr(true, 0.5)).toBe(0.85);
  });

  it('releases WebGL2 probe context cleanly when available', () => {
    const loseContext = vi.fn();
    const mockDoc = {
      createElement: () => ({
        getContext: () => ({
          getExtension: () => ({ loseContext }),
        }),
      }),
    } as unknown as Document;

    expect(supportsWebGL2(mockDoc)).toBe(true);
    expect(loseContext).toHaveBeenCalledTimes(1);

    const failingDoc = {
      createElement: () => ({
        getContext: () => null,
      }),
    } as unknown as Document;
    expect(supportsWebGL2(failingDoc)).toBe(false);
  });

  it('detects coarse pointers via matchMedia safely', () => {
    const coarseWin = {
      matchMedia: (query: string) => ({
        matches: query === '(pointer: coarse)',
      }),
    } as unknown as Window;
    expect(isCoarsePointer(coarseWin)).toBe(true);
  });

  it('respects 4s warmup, steps DPR down by 0.2 when FPS < 27, and clamps at 0.85', () => {
    const governor = createDprGovernor({ initialDpr: 1.6 });

    // Ignore invalid deltas without mutating state
    expect(governor.recordFrame(0)).toEqual({
      dpr: 1.6,
      changed: false,
      fps: null,
    });
    expect(governor.recordFrame(-0.05)).toEqual({
      dpr: 1.6,
      changed: false,
      fps: null,
    });
    expect(governor.recordFrame(Number.NaN)).toEqual({
      dpr: 1.6,
      changed: false,
      fps: null,
    });

    // 4 seconds of low FPS (20fps -> dt = 0.05) during warmup must NOT downgrade DPR
    for (let i = 0; i < 80; i += 1) {
      const sample = governor.recordFrame(0.05);
      expect(sample.changed).toBe(false);
      expect(sample.dpr).toBe(1.6);
    }

    // Healthy 60fps window after warmup keeps DPR at 1.6
    for (let i = 0; i < 100; i += 1) {
      const sample = governor.recordFrame(1 / 60);
      expect(sample.changed).toBe(false);
      expect(sample.dpr).toBe(1.6);
    }

    // Sustained 20fps (dt = 0.05) steps down cleanly: 1.6 -> 1.4 -> 1.2 -> 1.0 -> 0.85
    const expectedSteps = [1.4, 1.2, 1.0, 0.85];
    const observedSteps: number[] = [];
    for (let i = 0; i < 500; i += 1) {
      const sample = governor.recordFrame(0.05);
      if (sample.changed) {
        observedSteps.push(sample.dpr);
      }
    }

    expect(observedSteps).toEqual(expectedSteps);
    expect(governor.getDpr()).toBe(0.85);

    // Continued low FPS never drops below floor 0.85
    for (let i = 0; i < 180; i += 1) {
      const sample = governor.recordFrame(0.08);
      expect(sample.changed).toBe(false);
      expect(sample.dpr).toBe(0.85);
    }

    governor.reset(1.2);
    expect(governor.getDpr()).toBe(1.2);
  });
});
