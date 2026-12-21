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
import type { ExhibitPlacement } from '@/lib/projects/scene-theme';
import { cn } from '@/lib/utils';
import { drawerOpen, searchOpen } from '@/store/ui';
import type { ProjectDomain, ResolvedProject } from '@/types/projects';

export type PinElementMap = Map<string, HTMLButtonElement>;

interface PinProjectorProps {
  placements: ExhibitPlacement[];
  activeDomain: ProjectDomain | 'all';
  pinElementsRef: RefObject<PinElementMap>;
  hidden: boolean;
}

interface ProjectedPinsOverlayProps {
  projects: ResolvedProject[];
  placements: ExhibitPlacement[];
  activeDomain: ProjectDomain | 'all';
  selectedProjectId: string | null;
  onSelectProject: (id: string) => void;
  pinElementsRef: RefObject<PinElementMap>;
}

const PROJECTION_INTERVAL_SECONDS = 1 / 18;
const MOBILE_QUERY = '(max-width: 768px)';
const PIN_COLLISION_X = 138;
const PIN_COLLISION_Y = 30;
const PIN_MIN_Y = 34;
const PIN_BOTTOM_CLEARANCE = 56;

interface ProjectedPinCandidate {
  button: HTMLButtonElement;
  x: number;
  y: number;
  distance: number;
  tier: 'near' | 'mid' | 'far';
  scale: number;
  opacity: number;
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

export function useIsPinsSuppressed(selectedProjectId: string | null): boolean {
  const isSearchOpen = useStore(searchOpen);
  const isDrawerOpen = useStore(drawerOpen);
  const isMobile = useSyncExternalStore(
    subscribeMobileQuery,
    getIsMobileViewport,
    getServerIsMobile,
  );
  return selectedProjectId !== null || isSearchOpen || isDrawerOpen || isMobile;
}

/**
 * Runs inside R3F <Canvas> and projects 3D pin anchors to 2D pixel transforms
 * directly on DOM refs (~18fps) with zero React re-renders per frame.
 */
export function PinProjector({
  placements,
  activeDomain,
  pinElementsRef,
  hidden,
}: PinProjectorProps) {
  const { camera, size, invalidate } = useThree();
  const accumulatorRef = useRef(PROJECTION_INTERVAL_SECONDS);
  const projectedVec = useMemo(() => new THREE.Vector3(), []);
  const anchorVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (hidden) return;
    accumulatorRef.current = PROJECTION_INTERVAL_SECONDS;
    invalidate();
  }, [activeDomain, hidden, invalidate, placements]);

  useFrame((_, delta) => {
    if (hidden || placements.length === 0) return;

    accumulatorRef.current += delta;
    if (accumulatorRef.current < PROJECTION_INTERVAL_SECONDS) return;
    accumulatorRef.current = 0;

    const elements = pinElementsRef.current;
    const width = size.width;
    const height = size.height;
    const visiblePins: ProjectedPinCandidate[] = [];

    for (let i = 0; i < placements.length; i += 1) {
      const placement = placements[i];
      const button = elements.get(placement.projectId);
      if (!button) continue;

      anchorVec.set(
        placement.pinAnchor[0],
        placement.pinAnchor[1],
        placement.pinAnchor[2],
      );
      const distance = camera.position.distanceTo(anchorVec);
      projectedVec.copy(anchorVec).project(camera);

      const inFront = projectedVec.z >= -1 && projectedVec.z <= 1;
      const x = (projectedVec.x * 0.5 + 0.5) * width;
      const y = (-projectedVec.y * 0.5 + 0.5) * height;
      const withinBounds =
        inFront && x >= -48 && x <= width + 48 && y >= 24 && y <= height + 24;

      if (!withinBounds) {
        button.style.visibility = 'hidden';
        continue;
      }

      const tier = distance < 13.8 ? 'near' : distance < 20.5 ? 'mid' : 'far';
      const scale = tier === 'near' ? 1 : tier === 'mid' ? 0.93 : 0.85;
      const baseOpacity = tier === 'near' ? 1 : tier === 'mid' ? 0.86 : 0.62;
      const dimmed = button.dataset.dimmed === 'true';

      visiblePins.push({
        button,
        x,
        y: Math.max(PIN_MIN_Y, Math.min(height - PIN_BOTTOM_CLEARANCE, y)),
        distance,
        tier,
        scale,
        opacity: dimmed ? baseOpacity * 0.42 : baseOpacity,
      });
    }

    // FIXED: Screen-space de-collision keeps nearer/foreground pins anchored
    // and nudges overlapping farther pins upward so labels never collide.
    visiblePins.sort((a, b) => a.distance - b.distance);
    const placed: ProjectedPinCandidate[] = [];
    for (let i = 0; i < visiblePins.length; i += 1) {
      const pin = visiblePins[i];
      for (let pass = 0; pass < 4; pass += 1) {
        let collided = false;
        for (let j = 0; j < placed.length; j += 1) {
          const other = placed[j];
          if (
            Math.abs(pin.x - other.x) < PIN_COLLISION_X &&
            Math.abs(pin.y - other.y) < PIN_COLLISION_Y
          ) {
            pin.y = Math.max(PIN_MIN_Y, other.y - PIN_COLLISION_Y);
            collided = true;
          }
        }
        if (!collided) break;
      }
      placed.push(pin);

      pin.button.dataset.distance = pin.tier;
      pin.button.style.visibility = 'visible';
      pin.button.style.opacity = String(pin.opacity);
      pin.button.style.transform = `translate3d(${pin.x.toFixed(1)}px, ${pin.y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${pin.scale})`;
    }
  });

  return null;
}

function formatPinMeta(project: ResolvedProject): string {
  if (project.stars > 0) return `★ ${project.stars}`;
  if (project.latestRelease) return project.latestRelease;
  if (project.primaryLanguage) return project.primaryLanguage.name;
  return project.tier === 'hero' ? '精选' : '展示';
}

/**
 * Single-root 2D projected badges rendered as a sibling over <Canvas>.
 * Replaces Drei <Html> completely to avoid React 19 nested createRoot errors.
 */
export function ProjectedPinsOverlay({
  projects,
  placements,
  activeDomain,
  selectedProjectId,
  onSelectProject,
  pinElementsRef,
}: ProjectedPinsOverlayProps) {
  const hidden = useIsPinsSuppressed(selectedProjectId);

  const projectMap = useMemo(() => {
    const map = new Map<string, ResolvedProject>();
    for (const project of projects) {
      map.set(project.id, project);
    }
    return map;
  }, [projects]);

  if (hidden || placements.length === 0) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden md:hidden"
      data-pagefind-ignore=""
      aria-label="3D 展台项目标签">
      {placements.map((placement) => {
        const project = projectMap.get(placement.projectId);
        if (!project) return null;
        const isDimmed =
          activeDomain !== 'all' && project.domain !== activeDomain;

        return (
          <button
            key={project.id}
            type="button"
            ref={(node) => {
              if (node) {
                pinElementsRef.current.set(project.id, node);
              } else {
                pinElementsRef.current.delete(project.id);
              }
            }}
            data-dimmed={isDimmed ? 'true' : 'false'}
            data-tier={project.tier}
            onClick={() => onSelectProject(project.id)}
            style={{
              visibility: 'hidden',
              willChange: 'transform, opacity',
            }}
            className={cn(
              'glass glass-card pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 px-2.5 py-1 text-left text-xs font-medium text-foreground transition-opacity duration-200 hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              project.tier === 'hero' ? 'font-semibold' : 'opacity-90',
            )}>
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: project.accentColor }}
              aria-hidden="true"
            />
            <span className="max-w-[140px] truncate">
              {project.displayName}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {formatPinMeta(project)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
