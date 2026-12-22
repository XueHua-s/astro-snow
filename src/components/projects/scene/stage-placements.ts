import type { StageExhibitItem } from '@/types/projects';
import {
  EXHIBIT_ICON_HEIGHT,
  STAGE_RADII,
  type StageExhibitPlacement,
  type Vec3Tuple,
} from './stage-constants';

interface ShrineExhibitSlotPreset {
  readonly position: Vec3Tuple;
  readonly yaw: number;
  readonly pedestalRadius: number;
  readonly pedestalHeight: number;
  readonly hoverClearance: number;
  readonly iconBaseY: number;
  readonly pinClearance?: number;
  readonly cameraPosition: Vec3Tuple;
  readonly cameraTarget: Vec3Tuple;
}

const PIN_CLEARANCE_ABOVE_ICON = 0.38;
const FALLBACK_FOCUS_DISTANCE = 4.7;

// Exact 6 owned courtyard exhibit slots from shrine_layout.json v3, seated
// flush atop the carved octagonal mossy-granite foundations in shrine-grounds.glb.
const OWNED_SHRINE_SLOTS_6: readonly ShrineExhibitSlotPreset[] = [
  {
    // 1. fast-md5-web (front-left courtyard beside sando stairs)
    position: [-3.45, 0.48, 3.35],
    yaw: 0.34,
    pedestalRadius: 0.92,
    pedestalHeight: 0.46,
    hoverClearance: 0.26,
    iconBaseY: 1.2,
    cameraPosition: [-2.25, 2.55, 7.8],
    cameraTarget: [-3.45, 1.78, 3.35],
  },
  {
    // 2. svg2lottie (mid-left terrace behind Koi pond)
    position: [-6.75, 0.56, -1.25],
    yaw: 0.48,
    pedestalRadius: 0.92,
    pedestalHeight: 0.46,
    hoverClearance: 0.26,
    iconBaseY: 1.28,
    cameraPosition: [-4.85, 2.65, 3.05],
    cameraTarget: [-6.75, 1.86, -1.25],
  },
  {
    // 3. DroidXRay (rear-left flanking Central Shrine)
    position: [-4.65, 0.72, -4.85],
    yaw: 0.24,
    pedestalRadius: 0.92,
    pedestalHeight: 0.46,
    hoverClearance: 0.26,
    iconBaseY: 1.44,
    cameraPosition: [-3.65, 2.84, -0.3],
    cameraTarget: [-4.65, 2.02, -4.85],
  },
  {
    // 4. dsh-bybit-ai-quant (rear-right flanking Central Shrine)
    position: [4.65, 0.72, -4.85],
    yaw: -0.24,
    pedestalRadius: 0.92,
    pedestalHeight: 0.46,
    hoverClearance: 0.26,
    iconBaseY: 1.44,
    cameraPosition: [3.65, 2.84, -0.3],
    cameraTarget: [4.65, 2.02, -4.85],
  },
  {
    // 5. astro-snow (mid-right terrace — 3D Snow crab-girl standee)
    position: [6.75, 0.56, -1.25],
    yaw: -0.48,
    pedestalRadius: 0.92,
    pedestalHeight: 0.46,
    hoverClearance: 0.26,
    iconBaseY: 1.28,
    cameraPosition: [4.85, 2.65, 3.05],
    cameraTarget: [6.75, 1.86, -1.25],
  },
  {
    // 6. PixelOS-17-Xiaomi-Mi6-sagit (front-right courtyard beside sando stairs)
    position: [3.45, 0.48, 3.35],
    yaw: -0.34,
    pedestalRadius: 0.92,
    pedestalHeight: 0.46,
    hoverClearance: 0.26,
    iconBaseY: 1.2,
    cameraPosition: [2.25, 2.55, 7.8],
    cameraTarget: [3.45, 1.78, 3.35],
  },
];

// Exact 3 upstream sanctuary exhibit slots from shrine_layout.json v3.
const UPSTREAM_SHRINE_SLOTS_3: readonly ShrineExhibitSlotPreset[] = [
  {
    // 7. CherryHQ/cherry-studio (outer-left lakeside terrace)
    position: [-8.35, 0.46, 2.45],
    yaw: 0.44,
    pedestalRadius: 0.82,
    pedestalHeight: 0.42,
    hoverClearance: 0.24,
    iconBaseY: 1.12,
    cameraPosition: [-6.95, 2.52, 6.85],
    cameraTarget: [-8.35, 1.7, 2.45],
  },
  {
    // 8. tusen-ai/naive-ui (elevated outer-right upper hillside sanctuary)
    position: [10.35, 0.86, -4.95],
    yaw: -0.52,
    pedestalRadius: 0.82,
    pedestalHeight: 0.42,
    hoverClearance: 0.24,
    iconBaseY: 1.52,
    pinClearance: 0.72,
    cameraPosition: [8.4, 2.94, -0.6],
    cameraTarget: [10.35, 2.1, -4.95],
  },
  {
    // 9. yukiyokotani/office-open-xml-viewer (outer-right front garden terrace)
    position: [8.35, 0.46, 2.45],
    yaw: -0.44,
    pedestalRadius: 0.82,
    pedestalHeight: 0.42,
    hoverClearance: 0.24,
    iconBaseY: 1.12,
    cameraPosition: [6.95, 2.52, 6.85],
    cameraTarget: [8.35, 1.7, 2.45],
  },
];

function roundCoord(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Computes horizontal perspective frustum offset (px) that centers a focused
 * 3D exhibit inside the unobstructed left canvas region when the right In-Stage
 * Inspector panel is open on desktop/tablet.
 * Cross-module contract: panel width clamp (`300..368px`, `39%`) + `12px` right
 * inset MUST stay synchronized with `.projects-stage-inspector` in
 * `src/styles/projects.css`.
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

function buildPlacementFromPreset(
  exhibit: StageExhibitItem,
  preset: ShrineExhibitSlotPreset,
): StageExhibitPlacement {
  const [x, , z] = preset.position;
  const sculptureY = roundCoord(preset.iconBaseY + EXHIBIT_ICON_HEIGHT * 0.5);
  const pinY = roundCoord(
    preset.iconBaseY +
      EXHIBIT_ICON_HEIGHT +
      (preset.pinClearance ?? PIN_CLEARANCE_ABOVE_ICON),
  );
  return {
    exhibitId: exhibit.id,
    origin: exhibit.origin,
    tier: exhibit.tier,
    position: preset.position,
    sculpturePosition: [x, sculptureY, z],
    pinAnchor: [x, pinY, z],
    iconBaseY: preset.iconBaseY,
    rotationY: preset.yaw,
    pedestalRadius: preset.pedestalRadius,
    pedestalHeight: preset.pedestalHeight,
    cameraPosition: preset.cameraPosition,
    cameraTarget: preset.cameraTarget,
  };
}

function buildDynamicFallbackPlacement(
  exhibit: StageExhibitItem,
  index: number,
  total: number,
  isOwned: boolean,
): StageExhibitPlacement {
  const radius = isOwned ? STAGE_RADII.heroArc : STAGE_RADII.outerOrbitRing;
  const maxHalfDeg = isOwned ? 105 : 100;
  const t = total <= 1 ? 0.5 : index / (total - 1);
  const angle = ((-maxHalfDeg + t * maxHalfDeg * 2) * Math.PI) / 180;
  const x = roundCoord(Math.sin(angle) * radius);
  const z = roundCoord(
    -Math.cos(angle) * radius + STAGE_RADII.courtyardCenterZ,
  );
  const y = roundCoord(isOwned ? 0.56 : 0.48);
  const pedestalRadius = isOwned ? 0.92 : 0.82;
  const pedestalHeight = isOwned ? 0.46 : 0.42;
  const hoverClearance = isOwned ? 0.26 : 0.24;
  const iconBaseY = roundCoord(y + pedestalHeight + hoverClearance);
  const sculptureY = roundCoord(iconBaseY + EXHIBIT_ICON_HEIGHT * 0.5);
  const pinY = roundCoord(
    iconBaseY + EXHIBIT_ICON_HEIGHT + PIN_CLEARANCE_ABOVE_ICON,
  );

  const camDirX = -Math.sign(x || 1) * 0.28;
  const len = Math.hypot(camDirX, 1);
  return {
    exhibitId: exhibit.id,
    origin: exhibit.origin,
    tier: exhibit.tier,
    position: [x, y, z],
    sculpturePosition: [x, sculptureY, z],
    pinAnchor: [x, pinY, z],
    iconBaseY,
    rotationY: roundCoord(-angle * 0.36),
    pedestalRadius,
    pedestalHeight,
    cameraPosition: [
      roundCoord(x + (camDirX / len) * FALLBACK_FOCUS_DISTANCE),
      roundCoord(y + 2.1),
      roundCoord(z + (1 / len) * FALLBACK_FOCUS_DISTANCE),
    ],
    cameraTarget: [x, roundCoord(sculptureY - 0.04), z],
  };
}

/**
 * Computes unobstructed Inazuma Shrine courtyard placements matching exact
 * `shrine_layout.json` plinth coordinates for the canonical 6 owned + 3
 * upstream exhibits, with deterministic arc fallbacks for dynamic counts.
 */
export function computeStageExhibitPlacements(
  exhibits: readonly StageExhibitItem[],
): StageExhibitPlacement[] {
  if (exhibits.length === 0) return [];
  const owned = exhibits.filter((item) => item.origin === 'owned');
  const upstream = exhibits.filter((item) => item.origin === 'upstream');

  const ownedPlacements = owned.map((item, i) =>
    owned.length === OWNED_SHRINE_SLOTS_6.length
      ? buildPlacementFromPreset(item, OWNED_SHRINE_SLOTS_6[i])
      : buildDynamicFallbackPlacement(item, i, owned.length, true),
  );
  const upstreamPlacements = upstream.map((item, i) =>
    upstream.length === UPSTREAM_SHRINE_SLOTS_3.length
      ? buildPlacementFromPreset(item, UPSTREAM_SHRINE_SLOTS_3[i])
      : buildDynamicFallbackPlacement(item, i, upstream.length, false),
  );

  return [...ownedPlacements, ...upstreamPlacements];
}
