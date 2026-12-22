export const PIN_LAYOUT = {
  collisionX: 126,
  collisionY: 28,
  pinHeight: 26,
  minY: 30,
  bottomClearance: 62,
  edgePadding: 8,
  defaultHalfWidth: 68,
  // FIXED: Match upgraded prominent StageOverlayControls bounds (~408px wide
  // including labeled 重置视角 + 32px zoom controls + scope group, ~88px tall
  // with desktop interaction hint pill) plus breathing room.
  topLeftSafeX: 430,
  topLeftSafeY: 98,
} as const;

export interface PinLayoutCandidate {
  id: string;
  x: number;
  y: number;
  distance: number;
  halfWidth?: number;
}

export interface PinLayoutBounds {
  width: number;
  height: number;
  safeZone?: { x: number; y: number };
}

export interface PinLayoutResult {
  id: string;
  x: number;
  y: number;
  halfWidth: number;
}

function resolveHalfWidth(halfWidth: number | undefined): number {
  return typeof halfWidth === 'number' &&
    Number.isFinite(halfWidth) &&
    halfWidth > 0
    ? halfWidth
    : PIN_LAYOUT.defaultHalfWidth;
}

/**
 * Clamps a centered pin anchor (`translate(-50%, -100%)`) so neither edge is
 * clipped by the stage frame's `overflow-hidden` boundary.
 */
export function clampPinX(x: number, halfW: number, width: number): number {
  const margin = halfW + PIN_LAYOUT.edgePadding;
  if (width <= margin * 2) return width / 2;
  return Math.max(margin, Math.min(width - margin, x));
}

/**
 * Returns true if a pin centered at `x` with bottom edge `y` overlaps the
 * top-left StageOverlayControls safe zone `[0, safeX] x [0, safeY]`.
 */
export function hitsTopLeftSafeZone(
  x: number,
  y: number,
  halfW: number,
  safeX: number = PIN_LAYOUT.topLeftSafeX,
  safeY: number = PIN_LAYOUT.topLeftSafeY,
): boolean {
  return x - halfW < safeX && y - PIN_LAYOUT.pinHeight < safeY;
}

function pinsOverlap(
  ax: number,
  ay: number,
  aHalfW: number,
  bx: number,
  by: number,
  bHalfW: number,
): boolean {
  const minDx = Math.max(PIN_LAYOUT.collisionX, aHalfW + bHalfW + 6);
  return Math.abs(ax - bx) < minDx && Math.abs(ay - by) < PIN_LAYOUT.collisionY;
}

function findNonOverlappingY(
  x: number,
  initialY: number,
  halfW: number,
  effectiveMinY: number,
  maxY: number,
  placed: readonly PinLayoutResult[],
): number {
  const findCollider = (
    y: number,
    pick: 'min' | 'max',
  ): PinLayoutResult | null => {
    let chosen: PinLayoutResult | null = null;
    for (const other of placed) {
      if (!pinsOverlap(x, y, halfW, other.x, other.y, other.halfWidth)) {
        continue;
      }
      if (
        !chosen ||
        (pick === 'min' ? other.y < chosen.y : other.y > chosen.y)
      ) {
        chosen = other;
      }
    }
    return chosen;
  };

  if (!findCollider(initialY, 'min')) return initialY;

  let upY = initialY;
  for (let step = 0; step <= placed.length; step += 1) {
    const hit = findCollider(upY, 'min');
    if (!hit) return upY;
    const nextY = hit.y - PIN_LAYOUT.collisionY;
    if (nextY < effectiveMinY) break;
    upY = nextY;
  }

  // FIXED: Fall back to a strictly monotonic downward slot search when upward
  // pushing reaches PIN_MIN_Y or the top-left safe-zone ceiling so multiple
  // pins never stack at y=30 or oscillate against the safe zone.
  let downY = initialY;
  for (let step = 0; step <= placed.length; step += 1) {
    const hit = findCollider(downY, 'max');
    if (!hit) return downY;
    const nextY = hit.y + PIN_LAYOUT.collisionY;
    if (nextY > maxY) break;
    downY = nextY;
  }

  let bestY = initialY;
  let bestClearance = -1;
  const stepSize = PIN_LAYOUT.collisionY / 2;
  for (let y = effectiveMinY; y <= maxY; y += stepSize) {
    let minDy = Infinity;
    for (const other of placed) {
      const minDx = Math.max(
        PIN_LAYOUT.collisionX,
        halfW + other.halfWidth + 6,
      );
      if (Math.abs(x - other.x) < minDx) {
        minDy = Math.min(minDy, Math.abs(y - other.y));
      }
    }
    if (minDy > bestClearance) {
      bestClearance = minDy;
      bestY = y;
    }
  }
  return bestY;
}

/**
 * Resolves 2D screen-space positions for projected 3D exhibit pins with:
 * - horizontal half-width edge clamping (`[halfW + 8, width - halfW - 8]`),
 * - top-left safe-zone exclusion accounting for pin half-width and height,
 * - nearest-first de-collision with upward-then-downward non-oscillating search.
 */
export function layoutProjectedPins(
  candidates: readonly PinLayoutCandidate[],
  bounds: PinLayoutBounds,
): PinLayoutResult[] {
  const { width, height } = bounds;
  if (candidates.length === 0 || width <= 0 || height <= 0) return [];

  const minY = PIN_LAYOUT.minY;
  const maxY = Math.max(minY, height - PIN_LAYOUT.bottomClearance);
  const safeX = bounds.safeZone?.x ?? PIN_LAYOUT.topLeftSafeX;
  const safeY = bounds.safeZone?.y ?? PIN_LAYOUT.topLeftSafeY;
  const safeClearY = Math.min(maxY, safeY + PIN_LAYOUT.pinHeight);

  const ordered = [...candidates].sort((a, b) => a.distance - b.distance);
  const placed: PinLayoutResult[] = [];

  for (const candidate of ordered) {
    const halfWidth = resolveHalfWidth(candidate.halfWidth);
    const x = clampPinX(candidate.x, halfWidth, width);
    const effectiveMinY =
      x - halfWidth < safeX ? Math.max(minY, safeClearY) : minY;
    const initialY = Math.max(effectiveMinY, Math.min(maxY, candidate.y));
    const y = findNonOverlappingY(
      x,
      initialY,
      halfWidth,
      effectiveMinY,
      maxY,
      placed,
    );
    placed.push({ id: candidate.id, x, y, halfWidth });
  }

  return placed;
}
