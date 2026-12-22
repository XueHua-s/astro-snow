import type { ResolvedProject, StageExhibitItem } from '@/types/projects';
import {
  STAGE_RADII,
  type ExhibitPlacement,
  type StageExhibitPlacement,
} from './stage-constants';

const OWNED_ARC_ANGLES_6_DEG = [-102, -61.2, -20.4, 20.4, 61.2, 102] as const;
const ICON_NOMINAL_HEIGHT = 1.25;
const PIN_CLEARANCE_ABOVE_ICON = 0.42;
const OWNED_PEDESTAL_HEIGHT = 0.58;
const OWNED_PEDESTAL_RADIUS = 0.96;
const OWNED_HOVER_CLEARANCE = 0.3;
const UPSTREAM_PEDESTAL_HEIGHT = 0.48;
const UPSTREAM_PEDESTAL_RADIUS = 0.84;
const UPSTREAM_HOVER_CLEARANCE = 0.28;
const STAGE_FOCUS_DISTANCE = 4.65;

const HERO_FOCUS_DISTANCE = 5.35;
const HERO_PLAZA_ANCHOR_Z = 1.9;
const OUTER_FOCUS_DISTANCE = 4.85;
const OUTER_BASE_Y = 0.14;

function roundCoord(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Computes horizontal perspective frustum offset (px) that centers a focused
 * 3D exhibit inside the unobstructed left canvas region when the right In-Stage
 * Inspector panel is open on desktop/tablet.
 */
export function computeInspectorViewOffset(
  canvasWidth: number,
  isInStageInspectorOpen: boolean,
): number {
  if (
    !isInStageInspectorOpen ||
    !Number.isFinite(canvasWidth) ||
    canvasWidth <= 0
  ) {
    return 0;
  }
  const panelWidth = Math.min(368, Math.max(300, canvasWidth * 0.39));
  const inspectorOccupiedPx = panelWidth + 12;
  return roundCoord(Math.min(inspectorOccupiedPx / 2, canvasWidth * 0.35));
}

function resolveOwnedAngleRad(index: number, total: number): number {
  if (total === 6) {
    return (OWNED_ARC_ANGLES_6_DEG[index] * Math.PI) / 180;
  }
  if (total <= 1) return (-20.4 * Math.PI) / 180;
  const maxHalfDeg = Math.min(102, Math.max(24, (total - 1) * 20.4));
  const t = index / (total - 1);
  return ((-maxHalfDeg + t * maxHalfDeg * 2) * Math.PI) / 180;
}

function computeOwnedStagePlacement(
  exhibit: StageExhibitItem,
  index: number,
  total: number,
): StageExhibitPlacement {
  const angle = resolveOwnedAngleRad(index, total);
  const absDeg = Math.abs((angle * 180) / Math.PI);
  const crownBoost = roundCoord(
    Math.max(0, 0.14 * Math.cos((absDeg / 102) * (Math.PI / 2))),
  );

  const x = roundCoord(Math.sin(angle) * STAGE_RADII.heroArc);
  const z = roundCoord(
    -Math.cos(angle) * STAGE_RADII.heroArc + STAGE_RADII.heroArcZOffset,
  );
  const y = roundCoord(STAGE_RADII.heroTerraceBaseY + crownBoost);

  const iconBaseY = roundCoord(
    y + OWNED_PEDESTAL_HEIGHT + OWNED_HOVER_CLEARANCE,
  );
  const sculptureY = roundCoord(iconBaseY + ICON_NOMINAL_HEIGHT * 0.5);
  const pinY = roundCoord(
    iconBaseY + ICON_NOMINAL_HEIGHT + PIN_CLEARANCE_ABOVE_ICON,
  );

  // FIXED: Steer focus camera along a clear front corridor around the central
  // monument (radius 1.38) and neighboring horseshoe pedestals.
  const lateralBias =
    absDeg < 35
      ? Math.sign(x || 1) * 0.22
      : absDeg < 85
        ? -Math.sign(x || 1) * 0.48
        : -Math.sign(x || 1) * 0.28;
  const len = Math.hypot(lateralBias, 1);
  const camX = roundCoord(x + (lateralBias / len) * STAGE_FOCUS_DISTANCE);
  const camY = roundCoord(y + 2.22);
  const camZ = roundCoord(z + (1 / len) * STAGE_FOCUS_DISTANCE);

  return {
    exhibitId: exhibit.id,
    projectId: exhibit.id,
    origin: exhibit.origin,
    tier: exhibit.tier,
    position: [x, y, z],
    sculpturePosition: [x, sculptureY, z],
    pinAnchor: [x, pinY, z],
    iconBaseY,
    crownBoost,
    rotationY: roundCoord(-angle * 0.45),
    pedestalRadius: OWNED_PEDESTAL_RADIUS,
    pedestalHeight: OWNED_PEDESTAL_HEIGHT,
    cameraPosition: [camX, camY, camZ],
    cameraTarget: [x, roundCoord(sculptureY - 0.04), z],
  };
}

function computeUpstreamStagePlacement(
  exhibit: StageExhibitItem,
  index: number,
  total: number,
): StageExhibitPlacement {
  let x = 0;
  let y = 0.68;
  let z = -7.15;
  let rotationY = 0;
  let camOffsetX = 0;
  let camOffsetZ = 1;

  if (total === 3) {
    const flankX = roundCoord(
      Math.sin((86 * Math.PI) / 180) * STAGE_RADII.outerOrbitRing,
    );
    const flankZ = roundCoord(
      Math.cos((86 * Math.PI) / 180) * STAGE_RADII.outerOrbitRing,
    );
    if (index === 0) {
      x = -flankX;
      y = 0.28;
      z = flankZ;
      rotationY = 0.42;
      camOffsetX = -0.25;
      camOffsetZ = 0.97;
    } else if (index === 2) {
      x = flankX;
      y = 0.28;
      z = flankZ;
      rotationY = -0.42;
      camOffsetX = 0.25;
      camOffsetZ = 0.97;
    }
  } else if (total > 1) {
    const t = index / (total - 1);
    const angle = (-94 + t * 188) * (Math.PI / 180);
    x = roundCoord(Math.sin(angle) * STAGE_RADII.outerOrbitRing);
    z = roundCoord(-Math.cos(angle) * STAGE_RADII.outerOrbitRing);
    y = roundCoord(0.28 + 0.4 * Math.max(0, Math.cos(angle)));
    rotationY = roundCoord(-angle * 0.4);
    camOffsetX = Math.sin(angle) * 0.24;
    camOffsetZ = 0.97;
  }

  const iconBaseY = roundCoord(
    y + UPSTREAM_PEDESTAL_HEIGHT + UPSTREAM_HOVER_CLEARANCE,
  );
  const sculptureY = roundCoord(iconBaseY + ICON_NOMINAL_HEIGHT * 0.5);
  const pinY = roundCoord(
    iconBaseY + ICON_NOMINAL_HEIGHT + PIN_CLEARANCE_ABOVE_ICON,
  );
  const dirLen = Math.hypot(camOffsetX, camOffsetZ) || 1;

  return {
    exhibitId: exhibit.id,
    projectId: exhibit.id,
    origin: exhibit.origin,
    tier: exhibit.tier,
    position: [x, y, z],
    sculpturePosition: [x, sculptureY, z],
    pinAnchor: [x, pinY, z],
    iconBaseY,
    crownBoost: 0,
    rotationY,
    pedestalRadius: UPSTREAM_PEDESTAL_RADIUS,
    pedestalHeight: UPSTREAM_PEDESTAL_HEIGHT,
    cameraPosition: [
      roundCoord(x + (camOffsetX / dirLen) * STAGE_FOCUS_DISTANCE),
      roundCoord(y + 2.28),
      roundCoord(z + (camOffsetZ / dirLen) * STAGE_FOCUS_DISTANCE),
    ],
    cameraTarget: [x, roundCoord(sculptureY - 0.04), z],
  };
}

/**
 * Computes unobstructed 9-exhibit placements for StageDioramaCanvas:
 * 6 owned exhibits on the bilateral Hero Horseshoe Arc + 3 upstream exhibits
 * on tighter Satellite Crystal Islands with elevated rear crown clearance.
 */
export function computeStageExhibitPlacements(
  exhibits: readonly StageExhibitItem[],
): StageExhibitPlacement[] {
  if (exhibits.length === 0) return [];
  const owned = exhibits.filter((item) => item.origin === 'owned');
  const upstream = exhibits.filter((item) => item.origin === 'upstream');

  return [
    ...owned.map((item, i) =>
      computeOwnedStagePlacement(item, i, owned.length),
    ),
    ...upstream.map((item, i) =>
      computeUpstreamStagePlacement(item, i, upstream.length),
    ),
  ];
}

/** Legacy diorama placement calculator kept for DioramaCanvas compatibility. */
export function computeExhibitPlacements(
  projects: readonly ResolvedProject[],
): ExhibitPlacement[] {
  if (projects.length === 0) return [];
  const heroes = projects.filter((p) => p.tier === 'hero');
  const outer = projects.filter((p) => p.tier !== 'hero');
  const placements: ExhibitPlacement[] = [];

  for (let i = 0; i < heroes.length; i += 1) {
    const project = heroes[i];
    const maxSpan = Math.min(
      Math.PI * 0.88,
      Math.max(0.62, (heroes.length - 1) * 0.5),
    );
    const t = heroes.length <= 1 ? 0.5 : i / (heroes.length - 1);
    const angle = heroes.length <= 1 ? 0 : -maxSpan / 2 + t * maxSpan;
    const boost =
      heroes.length <= 1 ? 0.16 : 0.16 * Math.cos((t - 0.5) * Math.PI);
    const x = roundCoord(Math.sin(angle) * STAGE_RADII.heroArc);
    const z = roundCoord(
      -Math.cos(angle) * STAGE_RADII.heroArc + STAGE_RADII.heroArcZOffset,
    );
    const y = roundCoord(STAGE_RADII.heroTerraceBaseY + boost);
    const sculptureY = roundCoord(y + 0.54 + 1.05);
    const dx = -x;
    const dz = HERO_PLAZA_ANCHOR_Z - z;
    const len = Math.hypot(dx, dz) || 1;
    placements.push({
      projectId: project.id,
      tier: project.tier,
      position: [x, y, z],
      sculpturePosition: [x, sculptureY, z],
      pinAnchor: [x, roundCoord(sculptureY + 1.04), z],
      rotationY: roundCoord(-angle * 0.85),
      pedestalRadius: OWNED_PEDESTAL_RADIUS,
      pedestalHeight: 0.54,
      cameraPosition: [
        roundCoord(x + (dx / len) * HERO_FOCUS_DISTANCE),
        roundCoord(y + 2.55),
        roundCoord(z + (dz / len) * HERO_FOCUS_DISTANCE),
      ],
      cameraTarget: [x, roundCoord(sculptureY - 0.08), z],
    });
  }

  for (let i = 0; i < outer.length; i += 1) {
    const project = outer[i];
    const oddShift =
      outer.length % 2 === 1 ? Math.PI / (outer.length * 3.2) : 0;
    const angle =
      (Math.PI * 2 * i) / outer.length + Math.PI / outer.length + oddShift;
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    const x = roundCoord(sinA * STAGE_RADII.outerOrbitRing);
    const z = roundCoord(cosA * STAGE_RADII.outerOrbitRing);
    const y = roundCoord(OUTER_BASE_Y + 0.14 * Math.sin(angle * 2));
    const sculptureY = roundCoord(y + 0.42 + 0.96);
    placements.push({
      projectId: project.id,
      tier: project.tier,
      position: [x, y, z],
      sculpturePosition: [x, sculptureY, z],
      pinAnchor: [x, roundCoord(sculptureY + 0.96), z],
      rotationY: roundCoord(angle + Math.PI),
      pedestalRadius: 0.72,
      pedestalHeight: 0.42,
      cameraPosition: [
        roundCoord(x + sinA * OUTER_FOCUS_DISTANCE),
        roundCoord(y + 2.38),
        roundCoord(z + cosA * OUTER_FOCUS_DISTANCE),
      ],
      cameraTarget: [x, roundCoord(sculptureY - 0.05), z],
    });
  }

  return placements;
}
