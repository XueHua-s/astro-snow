import {
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import { useStore } from '@nanostores/react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StageExhibitPlacement } from '@/lib/projects/scene-theme';
import { cn } from '@/lib/utils';
import { drawerOpen, searchOpen } from '@/store/ui';
import type { StageExhibitItem, StageScopeFilter } from '@/types/projects';
import { layoutProjectedPins, type PinLayoutCandidate } from './pin-layout';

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
  selectedExhibitId: string | null;
  hoveredExhibitId: string | null;
  onSelectExhibit: (id: string) => void;
  onHoverExhibit: (id: string | null) => void;
  pinElementsRef: RefObject<StagePinElementMap>;
}

const PROJECTION_INTERVAL_SECONDS = 1 / 20;
const MOBILE_QUERY = '(max-width: 768px)';

interface PinVisualMeta {
  button: HTMLButtonElement;
  tier: 'near' | 'mid' | 'far';
  scale: number;
  opacity: number;
  hovered: boolean;
}

function subscribeMobileQuery(onChange: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const media = window.matchMedia(MOBILE_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function getIsMobileViewport(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia(MOBILE_QUERY).matches;
}

function getServerIsMobile(): boolean {
  return false;
}

export function useIsStagePinsSuppressed(
  selectedExhibitId: string | null,
): boolean {
  const isSearchOpen = useStore(searchOpen);
  const isDrawerOpen = useStore(drawerOpen);
  const isMobile = useSyncExternalStore(
    subscribeMobileQuery,
    getIsMobileViewport,
    getServerIsMobile,
  );
  return selectedExhibitId !== null || isSearchOpen || isDrawerOpen || isMobile;
}

function formatCompactStars(stars: number): string {
  return stars >= 1000 ? `${(stars / 1000).toFixed(1)}k` : String(stars);
}

/**
 * Projects 3D icon pin anchors into 2D overlay transforms directly on DOM refs,
 * delegating safe-zone exclusion, edge clamping, and de-collision to pin-layout.
 */
export function StagePinProjector({
  placements,
  activeScope,
  hoveredExhibitId,
  pinElementsRef,
  hidden,
}: StagePinProjectorProps) {
  const { camera, size, invalidate } = useThree();
  const accumulatorRef = useRef(PROJECTION_INTERVAL_SECONDS);
  const halfWidthCacheRef = useRef<Map<string, number>>(new Map());
  const projectedVec = useMemo(() => new THREE.Vector3(), []);
  const anchorVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    halfWidthCacheRef.current.clear();
  }, [placements, size.width]);

  useEffect(() => {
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
    const { width, height } = size;
    const candidates: PinLayoutCandidate[] = [];
    const visualById = new Map<string, PinVisualMeta>();
    const hiddenButtons: HTMLButtonElement[] = [];

    // Pass 1 (DOM reads only): reuse cached widths and project anchors cleanly.
    for (let i = 0; i < placements.length; i += 1) {
      const placement = placements[i];
      const button = elements.get(placement.exhibitId);
      if (!button) continue;

      anchorVec.set(...placement.pinAnchor);
      const distance = camera.position.distanceTo(anchorVec);
      projectedVec.copy(anchorVec).project(camera);

      const inFront = projectedVec.z >= -1 && projectedVec.z <= 1;
      const x = (projectedVec.x * 0.5 + 0.5) * width;
      const y = (-projectedVec.y * 0.5 + 0.5) * height;
      if (!inFront || x < -40 || x > width + 40 || y < 20 || y > height + 20) {
        hiddenButtons.push(button);
        continue;
      }

      const hovered = placement.exhibitId === hoveredExhibitId;
      const tier = distance < 13.8 ? 'near' : distance < 20.5 ? 'mid' : 'far';
      const baseScale = tier === 'near' ? 1 : tier === 'mid' ? 0.93 : 0.86;
      const baseOpacity = tier === 'near' ? 0.96 : tier === 'mid' ? 0.86 : 0.68;
      const dimmed = button.dataset.dimmed === 'true';
      let halfWidth = halfWidthCacheRef.current.get(placement.exhibitId);
      if (halfWidth === undefined && button.offsetWidth > 0) {
        halfWidth = button.offsetWidth / 2;
        halfWidthCacheRef.current.set(placement.exhibitId, halfWidth);
      }

      candidates.push({
        id: placement.exhibitId,
        x,
        y,
        distance,
        halfWidth,
      });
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
    for (const button of hiddenButtons) {
      button.style.visibility = 'hidden';
    }
    for (const pin of resolvedPins) {
      const meta = visualById.get(pin.id);
      if (!meta) continue;
      meta.button.dataset.distance = meta.tier;
      meta.button.style.visibility = 'visible';
      meta.button.style.opacity = String(meta.opacity);
      meta.button.style.zIndex = meta.hovered ? '20' : '1';
      meta.button.style.transform = `translate3d(${pin.x.toFixed(1)}px, ${pin.y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${meta.scale.toFixed(3)})`;
    }
  });

  return null;
}

export function StageProjectedPinsOverlay({
  exhibits,
  placements,
  activeScope,
  selectedExhibitId,
  hoveredExhibitId,
  onSelectExhibit,
  onHoverExhibit,
  pinElementsRef,
}: StageProjectedPinsOverlayProps) {
  const hidden = useIsStagePinsSuppressed(selectedExhibitId);
  const exhibitMap = useMemo(
    () => new Map(exhibits.map((item) => [item.id, item])),
    [exhibits],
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
            ref={(node) => {
              if (node) pinElementsRef.current.set(exhibit.id, node);
              else pinElementsRef.current.delete(exhibit.id);
            }}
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
            style={{ visibility: 'hidden', willChange: 'transform, opacity' }}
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
                ★ {formatCompactStars(exhibit.stars)}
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
}
