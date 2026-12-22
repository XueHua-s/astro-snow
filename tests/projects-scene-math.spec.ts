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
  computeExhibitPlacements,
  computeInspectorViewOffset,
  computeStageExhibitPlacements,
  createSeededRandom,
  getScenePalette,
  MOBILE_OVERVIEW_CAMERA_PRESET,
  OVERVIEW_CAMERA_PRESET,
  SCENE_THEME_PALETTES,
  STAGE_ARCH_PILLARS,
  STAGE_CAMERA_FOV,
  STAGE_CENTERPIECE_POSITION,
  STAGE_RADII,
} from '@/lib/projects/scene-theme';
import type {
  ExhibitShape,
  ProjectTier,
  ResolvedProject,
  StageExhibitItem,
  StageExhibitOrigin,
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
  it('provides IBL-calibrated light and dark palettes harmonized with astro-snow', () => {
    const light = getScenePalette(false);
    const dark = getScenePalette(true);

    expect(light).toEqual(SCENE_THEME_PALETTES.light);
    expect(dark).toEqual(SCENE_THEME_PALETTES.dark);
    expect(light.mode).toBe('light');
    expect(dark.mode).toBe('dark');
    expect(light.canvasBg).toBe('#edf2fa');
    expect(light.stageBase).toBe('#dce6f7');
    expect(light.stageEdge).toBe('#9bb7df');
    expect(light.porcelainColor).toBe('#e5edf9');
    expect(dark.canvasBg).toBe('#141925');
    expect(dark.stageBase).toBe('#162038');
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

describe('computeStageExhibitPlacements (9-exhibit museum stage)', () => {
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

  it('places 6 owned on bilateral horseshoe and 3 upstream with clear centerpiece sightlines', () => {
    const placements = computeStageExhibitPlacements(nineExhibits);
    expect(placements).toHaveLength(9);

    const owned = placements.filter((p) => p.origin === 'owned');
    const upstream = placements.filter((p) => p.origin === 'upstream');
    expect(owned).toHaveLength(6);
    expect(upstream).toHaveLength(3);

    // Exact bilateral angles on Hero Horseshoe Arc (R=4.85, zOffset=0.35)
    const expectedDeg = [-102, -61.2, -20.4, 20.4, 61.2, 102];
    for (let i = 0; i < 6; i += 1) {
      const p = owned[i];
      const rad = (expectedDeg[i] * Math.PI) / 180;
      expect(p.position[0]).toBeCloseTo(Math.sin(rad) * 4.85, 2);
      expect(p.position[2]).toBeCloseTo(-Math.cos(rad) * 4.85 + 0.35, 2);
      expect(p.position[1]).toBeGreaterThanOrEqual(0.42);
      // No owned exhibit sits directly at 0deg behind centerpiece
      expect(Math.abs(p.position[0])).toBeGreaterThan(1.4);
      // Tight pin anchor sits cleanly 0.42u above nominal 1.25u icon top
      expect(p.pinAnchor[1]).toBeCloseTo(p.iconBaseY + 1.25 + 0.42, 2);
    }

    // Bilateral symmetry
    expect(owned[0].position[0]).toBeCloseTo(-owned[5].position[0], 2);
    expect(owned[1].position[0]).toBeCloseTo(-owned[4].position[0], 2);
    expect(owned[2].position[0]).toBeCloseTo(-owned[3].position[0], 2);

    // 3 Upstream satellite islands at R=7.35 + elevated rear crown
    expect(upstream[0].position[1]).toBe(0.28);
    expect(upstream[0].position[0]).toBeCloseTo(-7.332, 2);
    expect(upstream[1].position).toEqual([0, 0.68, -7.15]);
    expect(upstream[2].position[1]).toBe(0.28);
    expect(upstream[2].position[0]).toBeCloseTo(7.332, 2);

    // Sightline from desktop overview [0, 6.6, 14.4] over centerpiece top (2.77)
    // clears rear-crown Upstream #2 icon center by > 1.0 unit
    const camY = OVERVIEW_CAMERA_PRESET.position[1];
    const camZ = OVERVIEW_CAMERA_PRESET.position[2];
    const centerTopY = STAGE_CENTERPIECE_POSITION[1] + 2.35;
    const centerZ = STAGE_CENTERPIECE_POSITION[2];
    const sightlineYAtRear =
      camY +
      ((centerTopY - camY) * (camZ - upstream[1].position[2])) /
        (camZ - centerZ);
    expect(upstream[1].sculpturePosition[1] - sightlineYAtRear).toBeGreaterThan(
      1.0,
    );

    // Zero overlap between any pair of exhibits, centerpiece, or rear pillars
    for (let i = 0; i < placements.length; i += 1) {
      const a = placements[i];
      const distCenter = Math.hypot(
        a.position[0] - STAGE_CENTERPIECE_POSITION[0],
        a.position[2] - STAGE_CENTERPIECE_POSITION[2],
      );
      expect(distCenter).toBeGreaterThan(a.pedestalRadius + 1.4);

      for (const pillar of STAGE_ARCH_PILLARS) {
        const distPillar = Math.hypot(
          a.position[0] - pillar.position[0],
          a.position[2] - pillar.position[2],
        );
        expect(distPillar).toBeGreaterThan(a.pedestalRadius + 0.8);
      }

      for (let j = i + 1; j < placements.length; j += 1) {
        const b = placements[j];
        const dist = Math.hypot(
          a.position[0] - b.position[0],
          a.position[2] - b.position[2],
        );
        expect(dist).toBeGreaterThan(a.pedestalRadius + b.pedestalRadius + 0.6);
      }
    }

    // Unobstructed focus camera corridor for every exhibit (clears centerpiece & peers)
    for (const current of placements) {
      const centerClearance = pointToSegmentDistance2D(
        STAGE_CENTERPIECE_POSITION[0],
        STAGE_CENTERPIECE_POSITION[2],
        current.cameraPosition[0],
        current.cameraPosition[2],
        current.cameraTarget[0],
        current.cameraTarget[2],
      );
      expect(centerClearance).toBeGreaterThan(1.45);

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

    // Tighter cinematic camera presets & 4 rear framing pillars
    expect(STAGE_CAMERA_FOV.desktop).toBe(34);
    expect(STAGE_CAMERA_FOV.mobile).toBe(38);
    expect(OVERVIEW_CAMERA_PRESET.position).toEqual([0, 6.6, 14.4]);
    expect(MOBILE_OVERVIEW_CAMERA_PRESET.position).toEqual([0, 8.2, 18.6]);
    expect(STAGE_ARCH_PILLARS).toHaveLength(4);
    for (const pillar of STAGE_ARCH_PILLARS) {
      expect(pillar.position[2]).toBeLessThan(-4);
    }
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
    const zoomedIn = computeSteppedZoomDistance(14, 1);
    const zoomedOut = computeSteppedZoomDistance(14, -1);
    expect(zoomedIn).toBeLessThan(14);
    expect(zoomedOut).toBeGreaterThan(14);

    expect(computeSteppedZoomDistance(4, 3)).toBeGreaterThanOrEqual(
      CAMERA_LIMITS.minDistance,
    );
    expect(computeSteppedZoomDistance(25, -3)).toBeLessThanOrEqual(
      CAMERA_LIMITS.maxDistance,
    );

    expect(computeWheelZoomDistance(14, -120)).toBeLessThan(14);
    expect(computeWheelZoomDistance(14, 120)).toBeGreaterThan(14);
  });
});

describe('computeExhibitPlacements (legacy compatibility)', () => {
  it('returns an empty array for empty projects input', () => {
    expect(computeExhibitPlacements([])).toEqual([]);
  });

  it('places 5 hero exhibits on the elevated inner arc and outer exhibits dynamically', () => {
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
    for (const item of outer) {
      const radius = Math.hypot(item.position[0], item.position[2]);
      expect(radius).toBeCloseTo(STAGE_RADII.outerOrbitRing, 2);
    }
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
