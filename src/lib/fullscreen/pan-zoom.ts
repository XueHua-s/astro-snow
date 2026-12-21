const MIN_SCALE = 0.5;
const MAX_SCALE = 5;
const WHEEL_ZOOM_OUT = 0.9;
const WHEEL_ZOOM_IN = 1.1;

export interface PanZoomTarget {
  /** Receives wheel, drag and pinch input. */
  viewport: HTMLElement;
  /** Receives the transform. */
  content: HTMLElement;
  /** Shows the current zoom as a percentage. */
  zoomLevel: HTMLElement;
}

const clampScale = (scale: number) =>
  Math.min(Math.max(MIN_SCALE, scale), MAX_SCALE);

function touchDistance(touches: TouchList): number {
  return Math.hypot(
    touches[0].clientX - touches[1].clientX,
    touches[0].clientY - touches[1].clientY,
  );
}

/**
 * Wheel-to-cursor zoom, mouse drag panning and two-finger pinch for one
 * viewport. All listeners end with `signal`; `reset()` returns to 100%.
 */
export function bindPanZoom(
  { viewport, content, zoomLevel }: PanZoomTarget,
  signal: AbortSignal,
): { reset: () => void } {
  let scale = 1;
  let translateX = 0;
  let translateY = 0;
  let drag: { x: number; y: number; fromX: number; fromY: number } | null =
    null;
  let pinch = { distance: 0, scale: 1 };

  const apply = () => {
    content.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
    zoomLevel.textContent = `${Math.round(scale * 100)}%`;
  };

  const reset = () => {
    scale = 1;
    translateX = 0;
    translateY = 0;
    apply();
  };

  // Non-passive: these handlers must stop the page from scrolling/zooming.
  viewport.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const nextScale = clampScale(
        scale * (e.deltaY > 0 ? WHEEL_ZOOM_OUT : WHEEL_ZOOM_IN),
      );
      const rect = viewport.getBoundingClientRect();
      const cursorX = e.clientX - rect.left - rect.width / 2;
      const cursorY = e.clientY - rect.top - rect.height / 2;
      const factor = nextScale / scale;
      translateX = cursorX - (cursorX - translateX) * factor;
      translateY = cursorY - (cursorY - translateY) * factor;
      scale = nextScale;
      apply();
    },
    { passive: false, signal },
  );

  viewport.addEventListener(
    'mousedown',
    (e) => {
      if (e.button !== 0) return;
      drag = {
        x: e.clientX,
        y: e.clientY,
        fromX: translateX,
        fromY: translateY,
      };
    },
    { signal },
  );
  document.addEventListener(
    'mousemove',
    (e) => {
      if (!drag) return;
      translateX = drag.fromX + (e.clientX - drag.x);
      translateY = drag.fromY + (e.clientY - drag.y);
      apply();
    },
    { passive: true, signal },
  );
  document.addEventListener(
    'mouseup',
    () => {
      drag = null;
    },
    { passive: true, signal },
  );

  viewport.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      pinch = { distance: touchDistance(e.touches), scale };
    },
    { passive: false, signal },
  );
  viewport.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      // FIXED: Two touches that start on the same point have no baseline; the
      // 0/0 ratio used to poison `scale` with NaN for the rest of the session.
      if (pinch.distance === 0) {
        pinch = { distance: touchDistance(e.touches), scale };
        return;
      }
      scale = clampScale(
        pinch.scale * (touchDistance(e.touches) / pinch.distance),
      );
      apply();
    },
    { passive: false, signal },
  );

  return { reset };
}
