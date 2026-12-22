import { describe, expect, it, vi } from 'vitest';
import {
  CAMERA_LIMITS,
  computeSteppedZoomDistance,
  computeWheelZoomDistance,
} from '@/components/projects/scene/camera-helpers';
import {
  createDprGovernor,
  DPR_LIMITS,
  getInitialDpr,
  isCoarsePointer,
  supportsWebGL2,
} from '@/lib/projects/capability';
import {
  computeInspectorViewOffset,
  computeStageExhibitPlacements,
  createSeededRandom,
  getScenePalette,
  MOBILE_OVERVIEW_CAMERA_PRESET,
  OVERVIEW_CAMERA_PRESET,
  SCENE_THEME_PALETTES,
  SHRINE_LANDMARKS,
  STAGE_CAMERA_FOV,
  STAGE_RADII,
} from '@/lib/projects/scene-theme';
import type {
  ExhibitShape,
  StageExhibitItem,
  StageExhibitOrigin,
} from '@/types/projects';

function makeStageExhibit(
  id: string,
  origin: StageExhibitOrigin,
  order: number,
  exhibitShape: ExhibitShape = 'prism',
): StageExhibitItem {
  return {
    id,
    origin,
    name: id,
    fullName: origin === 'owned' ? `XueHua-s/${id}` : `upstream/${id}`,
    displayName: id,
    pinLabel: id,
    domain: 'acg-web',
    tier: origin === 'owned' ? 'hero' : 'showcase',
    order,
    summary: `${id} summary`,
    highlights: [],
    stars: origin === 'owned' ? 12 : 1200,
    forks: 2,
    primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
    languages: [{ name: 'TypeScript', color: '#3178c6', share: 1 }],
    topics: [],
    license: 'MIT',
    latestRelease: null,
    pushedAt: '2026-01-01T00:00:00Z',
    repoUrl: `https://github.com/XueHua-s/${id}`,
    demoUrl: null,
    blogPostUrl: null,
    cover: null,
    icon: null,
    accentColor: origin === 'owned' ? '#e9536a' : '#38bdf8',
    exhibitShape,
    modelUrl: `/models/projects/icon-${id}.glb`,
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
  it('provides Makoto Shinkai / Inazuma dual-theme palettes harmonized with astro-snow', () => {
    const light = getScenePalette(false);
    const dark = getScenePalette(true);

    expect(light).toEqual(SCENE_THEME_PALETTES.light);
    expect(dark).toEqual(SCENE_THEME_PALETTES.dark);
    expect(light.mode).toBe('light');
    expect(dark.mode).toBe('dark');
    expect(light.sakuraPrimary).toBe('#e9536a');
    expect(dark.sakuraPrimary).toBe('#f18bb3');
    expect(light.skyPrimary).toBe('#38a3db');
    expect(dark.skyPrimary).toBe('#9ad5f2');
    expect(light.toneMappingExposure).toBeLessThan(dark.toneMappingExposure);
    expect(light.envIntensity).toBeGreaterThan(dark.envIntensity);

    const hexRegex = /^#[0-9a-f]{6}$/i;
    for (const palette of [light, dark]) {
      expect(palette.fogNear).toBeLessThan(palette.fogFar);
      expect(palette.ambientIntensity).toBeGreaterThan(0);
      expect(palette.hemiIntensity).toBeGreaterThan(0);
      expect(palette.keyLightIntensity).toBeGreaterThan(0);
      expect(palette.rimLightIntensity).toBeGreaterThan(0);
      expect(palette.focusLightIntensity).toBeGreaterThan(0);
      expect(palette.petalColors).toHaveLength(3);
      expect(palette.fireflyColors).toHaveLength(3);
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
        palette.porcelainColor,
        palette.contactShadowColor,
        palette.floorInner,
        palette.floorOuter,
        palette.ambientColor,
        palette.hemiSkyColor,
        palette.hemiGroundColor,
        palette.keyLightColor,
        palette.rimLightColor,
        palette.sakuraFillColor,
        palette.cyanFillColor,
        palette.fogColor,
        ...palette.petalColors,
        ...palette.fireflyColors,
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

    expect(createSeededRandom(-42)()).toBeGreaterThanOrEqual(0);
    expect(createSeededRandom(0)()).toBeGreaterThanOrEqual(0);
  });
});

describe('computeStageExhibitPlacements (Inazuma Shrine v3 layout)', () => {
  const nineExhibits: StageExhibitItem[] = [
    makeStageExhibit('fast-md5-web', 'owned', 1, 'prism'),
    makeStageExhibit('svg2lottie', 'owned', 2, 'ribbons'),
    makeStageExhibit('DroidXRay', 'owned', 3, 'radar'),
    makeStageExhibit('dsh-bybit-ai-quant', 'owned', 4, 'towers'),
    makeStageExhibit('astro-snow', 'owned', 5, 'orb'),
    makeStageExhibit('PixelOS-17-Xiaomi-Mi6-sagit', 'owned', 6, 'monolith'),
    makeStageExhibit('upstream-cherry-studio', 'upstream', 7, 'orb'),
    makeStageExhibit('upstream-naive-ui', 'upstream', 8, 'prism'),
    makeStageExhibit('upstream-ooxml-viewer', 'upstream', 9, 'monolith'),
  ];

  it('returns empty array for empty exhibits input', () => {
    expect(computeStageExhibitPlacements([])).toEqual([]);
  });

  it('matches exact shrine_layout.json v3 coordinates with unobstructed shrine & peer sightlines', () => {
    const placements = computeStageExhibitPlacements(nineExhibits);
    expect(placements).toHaveLength(9);

    const owned = placements.filter((p) => p.origin === 'owned');
    const upstream = placements.filter((p) => p.origin === 'upstream');
    expect(owned).toHaveLength(6);
    expect(upstream).toHaveLength(3);

    // Exact 6 owned courtyard plinths (bilateral symmetry around Central Shrine)
    expect(owned[0].position).toEqual([-3.45, 0.48, 3.35]);
    expect(owned[1].position).toEqual([-6.75, 0.56, -1.25]);
    expect(owned[2].position).toEqual([-4.65, 0.72, -4.85]);
    expect(owned[3].position).toEqual([4.65, 0.72, -4.85]);
    expect(owned[4].position).toEqual([6.75, 0.56, -1.25]);
    expect(owned[5].position).toEqual([3.45, 0.48, 3.35]);

    for (const p of owned) {
      expect(p.pedestalRadius).toBe(0.92);
      expect(p.pedestalHeight).toBe(0.46);
      expect(p.iconBaseY).toBeCloseTo(p.position[1] + 0.46 + 0.26, 3);
      expect(p.pinAnchor[1]).toBeCloseTo(p.iconBaseY + 1.25 + 0.38, 2);
    }

    // Bilateral symmetry for all 3 owned pairs
    expect(owned[0].position[0]).toBeCloseTo(-owned[5].position[0], 3);
    expect(owned[1].position[0]).toBeCloseTo(-owned[4].position[0], 3);
    expect(owned[2].position[0]).toBeCloseTo(-owned[3].position[0], 3);

    // Exact 3 upstream sanctuary plinths
    expect(upstream[0].position).toEqual([-8.35, 0.46, 2.45]);
    expect(upstream[1].position).toEqual([10.35, 0.86, -4.95]);
    expect(upstream[2].position).toEqual([8.35, 0.46, 2.45]);
    for (const p of upstream) {
      expect(p.pedestalRadius).toBe(0.82);
      expect(p.pedestalHeight).toBe(0.42);
      expect(p.iconBaseY).toBeCloseTo(p.position[1] + 0.42 + 0.24, 3);
    }

    // Zero overlap between any pair of exhibits, Central Shrine, or Grand Torii
    const shrinePos = SHRINE_LANDMARKS.centralShrine.position;
    const toriiPos = SHRINE_LANDMARKS.grandTorii.position;
    for (let i = 0; i < placements.length; i += 1) {
      const a = placements[i];
      const distShrine = Math.hypot(
        a.position[0] - shrinePos[0],
        a.position[2] - shrinePos[2],
      );
      expect(distShrine).toBeGreaterThan(a.pedestalRadius + 3.2);

      const distTorii = Math.hypot(
        a.position[0] - toriiPos[0],
        a.position[2] - toriiPos[2],
      );
      expect(distTorii).toBeGreaterThan(a.pedestalRadius + 2.5);

      for (let j = i + 1; j < placements.length; j += 1) {
        const b = placements[j];
        const dist = Math.hypot(
          a.position[0] - b.position[0],
          a.position[2] - b.position[2],
        );
        expect(dist).toBeGreaterThan(a.pedestalRadius + b.pedestalRadius + 1.8);
      }
    }

    // Unobstructed focus camera corridor for every exhibit
    for (const current of placements) {
      const shrineClearance = pointToSegmentDistance2D(
        shrinePos[0],
        shrinePos[2],
        current.cameraPosition[0],
        current.cameraPosition[2],
        current.cameraTarget[0],
        current.cameraTarget[2],
      );
      expect(shrineClearance).toBeGreaterThan(2.2);

      for (const other of placements) {
        if (other.exhibitId === current.exhibitId) continue;
        const clearance = pointToSegmentDistance2D(
          other.position[0],
          other.position[2],
          current.cameraPosition[0],
          current.cameraPosition[2],
          current.cameraTarget[0],
          current.cameraTarget[2],
        );
        expect(clearance).toBeGreaterThan(other.pedestalRadius + 0.45);
      }
    }

    // Inazuma Shrine v3 overview camera & sky dome bounds
    expect(STAGE_CAMERA_FOV.desktop).toBe(35);
    expect(STAGE_CAMERA_FOV.mobile).toBe(40);
    expect(OVERVIEW_CAMERA_PRESET.position).toEqual([0, 7.65, 20.8]);
    expect(OVERVIEW_CAMERA_PRESET.target).toEqual([0, 1.48, -0.7]);
    expect(MOBILE_OVERVIEW_CAMERA_PRESET.position).toEqual([0, 9.6, 25.4]);
    expect(STAGE_RADII.skyDomeRadius).toBeGreaterThanOrEqual(60);
    expect(STAGE_RADII.waterSurfaceY).toBe(0.42);
  });

  it('handles dynamic owned and upstream counts cleanly without position collisions', () => {
    const cases: StageExhibitItem[][] = [
      [makeStageExhibit('solo-owned', 'owned', 1)],
      [makeStageExhibit('solo-up', 'upstream', 1)],
      [
        makeStageExhibit('o1', 'owned', 1),
        makeStageExhibit('o2', 'owned', 2),
        makeStageExhibit('u1', 'upstream', 3),
        makeStageExhibit('u2', 'upstream', 4),
      ],
      Array.from({ length: 5 }, (_, i) =>
        makeStageExhibit(`up-${i}`, 'upstream', i + 1),
      ),
    ];

    for (const input of cases) {
      const result = computeStageExhibitPlacements(input);
      expect(result).toHaveLength(input.length);
      const uniqueCoords = new Set(
        result.map((item) => item.position.join(',')),
      );
      expect(uniqueCoords.size).toBe(input.length);
      for (const item of result) {
        for (const coord of [
          ...item.position,
          ...item.cameraPosition,
          ...item.pinAnchor,
        ]) {
          expect(Number.isFinite(coord)).toBe(true);
        }
      }
    }
  });
});

describe('computeInspectorViewOffset and camera zoom helpers', () => {
  it('computes exact horizontal frustum offset when In-Stage Inspector is open', () => {
    expect(computeInspectorViewOffset(1200, false)).toBe(0);
    expect(computeInspectorViewOffset(0, true)).toBe(0);
    expect(computeInspectorViewOffset(-100, true)).toBe(0);
    expect(computeInspectorViewOffset(Number.NaN, true)).toBe(0);

    // 1200 * 0.39 = 468 -> clamped 368 + 12 = 380 -> 190px
    expect(computeInspectorViewOffset(1200, true)).toBe(190);
    // 850 * 0.39 = 331.5 -> + 12 = 343.5 -> 171.75px
    expect(computeInspectorViewOffset(850, true)).toBe(171.75);
    // 720 * 0.39 = 280.8 -> clamped min 300 + 12 = 312 -> 156px
    expect(computeInspectorViewOffset(720, true)).toBe(156);
    // Narrow container caps at 35% of canvas width
    expect(computeInspectorViewOffset(400, true)).toBe(140);
  });

  it('steps zoom in on positive delta and out on negative delta within limits', () => {
    const zoomedIn = computeSteppedZoomDistance(18, 1);
    const zoomedOut = computeSteppedZoomDistance(18, -1);
    expect(zoomedIn).toBeLessThan(18);
    expect(zoomedOut).toBeGreaterThan(18);

    expect(computeSteppedZoomDistance(4, 3)).toBeGreaterThanOrEqual(
      CAMERA_LIMITS.minDistance,
    );
    expect(computeSteppedZoomDistance(32, -3)).toBeLessThanOrEqual(
      CAMERA_LIMITS.maxDistance,
    );

    expect(computeWheelZoomDistance(18, -120)).toBeLessThan(18);
    expect(computeWheelZoomDistance(18, 120)).toBeGreaterThan(18);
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
    expect(governor.recordFrame(0)).toEqual({
      dpr: 1.6,
      changed: false,
      fps: null,
    });
    for (let i = 0; i < 80; i += 1) {
      expect(governor.recordFrame(0.05).changed).toBe(false);
    }
    for (let i = 0; i < 100; i += 1) {
      expect(governor.recordFrame(1 / 60).changed).toBe(false);
    }
    const observedSteps: number[] = [];
    for (let i = 0; i < 500; i += 1) {
      const sample = governor.recordFrame(0.05);
      if (sample.changed) observedSteps.push(sample.dpr);
    }
    expect(observedSteps).toEqual([1.4, 1.2, 1.0, 0.85]);
    expect(governor.getDpr()).toBe(0.85);
    governor.reset(1.2);
    expect(governor.getDpr()).toBe(1.2);
  });
});
