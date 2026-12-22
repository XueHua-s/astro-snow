import { memo, useEffect, useMemo, useRef, type RefObject } from 'react';
import { useStore } from '@nanostores/react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';
import { drawerOpen, searchOpen } from '@/store/ui';
import type { StageExhibitItem, StageScopeFilter } from '@/types/projects';
import { formatCompactCount } from '../hud/project-meta';
import { layoutProjectedPins, type PinLayoutCandidate } from './pin-layout';
import type { StageExhibitPlacement } from './stage-constants';

export type StagePinElementMap = Map<string, HTMLButtonElement>;

interface StagePinProjectorProps {
  placements: StageExhibitPlacement[];
  activeScope: StageScopeFilter;
  hoveredExhibitId: string | null;
  pinElementsRef: RefObject<StagePinElementMap>;
  hidden: boolean;
}

interface StageProjectedPinsOverlayProps {
  exhibits: StageExhibitItem[];
  placements: StageExhibitPlacement[];
  activeScope: StageScopeFilter;
  hoveredExhibitId: string | null;
  hidden: boolean;
  onSelectExhibit: (id: string) => void;
  onHoverExhibit: (id: string | null) => void;
  pinElementsRef: RefObject<StagePinElementMap>;
}

const PROJECTION_INTERVAL_SECONDS = 1 / 20;
const MATRIX_EPSILON = 1e-6;
const INITIAL_PIN_STYLE = {
  visibility: 'hidden',
  willChange: 'transform, opacity',
} as const;

interface PinVisualMeta {
  button: HTMLButtonElement;
  tier: 'near' | 'mid' | 'far';
  scale: number;
  opacity: number;
  hovered: boolean;
}

function matricesMatch(a: THREE.Matrix4, b: THREE.Matrix4): boolean {
  const ea = a.elements;
  const eb = b.elements;
  for (let i = 0; i < 16; i += 1) {
    if (Math.abs(ea[i] - eb[i]) > MATRIX_EPSILON) return false;
  }
  return true;
}

export function useIsStagePinsSuppressed(
  selectedExhibitId: string | null,
): boolean {
  const isSearchOpen = useStore(searchOpen);
  const isDrawerOpen = useStore(drawerOpen);
  const isMobile = useIsMobile();
  return selectedExhibitId !== null || isSearchOpen || isDrawerOpen || isMobile;
}

/**
 * Projects 3D icon pin anchors into 2D overlay transforms directly on DOM refs,
 * short-circuiting completely at idle when camera projection and state match
 * the previous frame (0 allocations and 0 DOM writes/sec when stationary).
 */
export const StagePinProjector = memo(function StagePinProjector({
  placements,
  activeScope,
  hoveredExhibitId,
  pinElementsRef,
  hidden,
}: StagePinProjectorProps) {
  const { camera, size, invalidate } = useThree();
  const accumulatorRef = useRef(PROJECTION_INTERVAL_SECONDS);
  const dirtyRef = useRef(true);
  const prevPinCountRef = useRef(-1);
  const halfWidthCacheRef = useRef<Map<string, number>>(new Map());
  const candidatesRef = useRef<PinLayoutCandidate[]>([]);
  const visualByIdRef = useRef<Map<string, PinVisualMeta>>(new Map());
  const hiddenButtonsRef = useRef<HTMLButtonElement[]>([]);

  const scratch = useMemo(() => {
    const prevViewProjMat = new THREE.Matrix4();
    prevViewProjMat.elements[0] = Number.NaN;
    return {
      projectedVec: new THREE.Vector3(),
      anchorVec: new THREE.Vector3(),
      viewProjMat: new THREE.Matrix4(),
      prevViewProjMat,
    };
  }, []);

  useEffect(() => {
    halfWidthCacheRef.current.clear();
  }, [placements, size.width]);

  useEffect(() => {
    dirtyRef.current = true;
    if (hidden) return;
    accumulatorRef.current = PROJECTION_INTERVAL_SECONDS;
    invalidate();
  }, [
    activeScope,
    hidden,
    hoveredExhibitId,
    invalidate,
    placements,
    size.height,
    size.width,
  ]);

  useFrame((_, delta) => {
    if (hidden || placements.length === 0) return;

    accumulatorRef.current += delta;
    if (accumulatorRef.current < PROJECTION_INTERVAL_SECONDS) return;
    accumulatorRef.current = 0;

    const elements = pinElementsRef.current;
    scratch.viewProjMat.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    if (
      !dirtyRef.current &&
      elements.size === prevPinCountRef.current &&
      matricesMatch(scratch.viewProjMat, scratch.prevViewProjMat)
    ) {
      return;
    }

    dirtyRef.current = false;
    prevPinCountRef.current = elements.size;
    scratch.prevViewProjMat.copy(scratch.viewProjMat);

    const { width, height } = size;
    const candidates = candidatesRef.current;
    const visualById = visualByIdRef.current;
    const hiddenButtons = hiddenButtonsRef.current;
    candidates.length = 0;
    visualById.clear();
    hiddenButtons.length = 0;

    // Pass 1 (DOM reads only): reuse cached widths and project anchors cleanly.
    for (const placement of placements) {
      const button = elements.get(placement.exhibitId);
      if (!button) continue;

      scratch.anchorVec.set(...placement.pinAnchor);
      const distance = camera.position.distanceTo(scratch.anchorVec);
      scratch.projectedVec.copy(scratch.anchorVec).project(camera);

      const inFront =
        scratch.projectedVec.z >= -1 && scratch.projectedVec.z <= 1;
      const x = (scratch.projectedVec.x * 0.5 + 0.5) * width;
      const y = (-scratch.projectedVec.y * 0.5 + 0.5) * height;
      if (!inFront || x < -40 || x > width + 40 || y < 20 || y > height + 20) {
        hiddenButtons.push(button);
        continue;
      }

      const hovered = placement.exhibitId === hoveredExhibitId;
      const tier = distance < 20.5 ? 'near' : distance < 25.5 ? 'mid' : 'far';
      const baseScale = tier === 'near' ? 1 : tier === 'mid' ? 0.93 : 0.86;
      const baseOpacity = tier === 'near' ? 0.96 : tier === 'mid' ? 0.86 : 0.68;
      const dimmed = activeScope !== 'all' && placement.origin !== activeScope;
      let halfWidth = halfWidthCacheRef.current.get(placement.exhibitId);
      if (halfWidth === undefined && button.offsetWidth > 0) {
        halfWidth = button.offsetWidth / 2;
        halfWidthCacheRef.current.set(placement.exhibitId, halfWidth);
      }

      candidates.push({ id: placement.exhibitId, x, y, distance, halfWidth });
      visualById.set(placement.exhibitId, {
        button,
        tier,
        scale: hovered ? Math.min(1.06, baseScale * 1.06) : baseScale,
        opacity: hovered ? 1 : dimmed ? baseOpacity * 0.38 : baseOpacity,
        hovered,
      });
    }

    const resolvedPins = layoutProjectedPins(candidates, { width, height });

    // Pass 2 (DOM writes only): apply resolved layout transforms cleanly.
    for (const button of hiddenButtons) button.style.visibility = 'hidden';
    for (const pin of resolvedPins) {
      const meta = visualById.get(pin.id);
      if (!meta) continue;
      const { style } = meta.button;
      meta.button.dataset.distance = meta.tier;
      style.visibility = 'visible';
      style.opacity = String(meta.opacity);
      style.zIndex = meta.hovered ? '20' : '1';
      style.transform = `translate3d(${pin.x.toFixed(1)}px, ${pin.y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${meta.scale.toFixed(3)})`;
    }
  });

  return null;
});

export const StageProjectedPinsOverlay = memo(
  function StageProjectedPinsOverlay({
    exhibits,
    placements,
    activeScope,
    hoveredExhibitId,
    hidden,
    onSelectExhibit,
    onHoverExhibit,
    pinElementsRef,
  }: StageProjectedPinsOverlayProps) {
    const exhibitMap = useMemo(
      () => new Map(exhibits.map((item) => [item.id, item])),
      [exhibits],
    );
    const refCallbacks = useMemo(
      () =>
        new Map(
          exhibits.map((item) => [
            item.id,
            (node: HTMLButtonElement | null) => {
              if (node) pinElementsRef.current.set(item.id, node);
              else pinElementsRef.current.delete(item.id);
            },
          ]),
        ),
      [exhibits, pinElementsRef],
    );

    if (hidden || placements.length === 0) return null;

    return (
      <div
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden md:hidden"
        data-pagefind-ignore=""
        aria-label="3D 展台项目标签">
        {placements.map((placement) => {
          const exhibit = exhibitMap.get(placement.exhibitId);
          if (!exhibit) return null;
          const isDimmed =
            activeScope !== 'all' && exhibit.origin !== activeScope;
          const isHovered = hoveredExhibitId === exhibit.id;
          const isUpstream = exhibit.origin === 'upstream';

          return (
            <button
              key={exhibit.id}
              type="button"
              ref={refCallbacks.get(exhibit.id)}
              data-dimmed={isDimmed ? 'true' : 'false'}
              data-hovered={isHovered ? 'true' : 'false'}
              data-origin={exhibit.origin}
              onClick={() => onSelectExhibit(exhibit.id)}
              onMouseEnter={() => onHoverExhibit(exhibit.id)}
              onMouseLeave={() => {
                // FIXED: Only clear hover when this pin still owns hoveredExhibitId.
                if (hoveredExhibitId === exhibit.id) onHoverExhibit(null);
              }}
              onFocus={() => onHoverExhibit(exhibit.id)}
              onBlur={() => {
                if (hoveredExhibitId === exhibit.id) onHoverExhibit(null);
              }}
              style={INITIAL_PIN_STYLE}
              className={cn(
                'glass glass-card pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1 text-left text-xs font-medium text-foreground transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                isHovered && 'ring-1 ring-primary/70',
                !isUpstream && 'font-semibold',
              )}>
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: exhibit.accentColor }}
                aria-hidden="true"
              />
              <span>{exhibit.pinLabel}</span>
              {exhibit.stars > 0 && (
                <span className="text-[10px] font-normal text-muted-foreground">
                  ★ {formatCompactCount(exhibit.stars)}
                </span>
              )}
              {isUpstream && (
                <span className="rounded bg-sky-500/15 px-1 py-px text-[9px] font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-300">
                  PR
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  },
);
