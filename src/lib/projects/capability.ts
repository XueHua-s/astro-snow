export const DPR_LIMITS = {
  desktopMax: 2,
  mobileMax: 1.2,
  floor: 0.85,
  step: 0.2,
  warmupSeconds: 4,
  windowFrames: 90,
  minFps: 27,
  maxFrameDt: 0.25,
} as const;

export interface DprGovernorOptions {
  initialDpr?: number;
  floor?: number;
  step?: number;
  warmupSeconds?: number;
  windowFrames?: number;
  minFps?: number;
}

export interface DprSampleResult {
  readonly dpr: number;
  readonly changed: boolean;
  readonly fps: number | null;
}

export interface DprGovernor {
  recordFrame(dtSeconds: number): DprSampleResult;
  getDpr(): number;
  reset(nextDpr?: number): void;
}

/**
 * Probes WebGL2 availability safely without leaking an active context slot.
 * Safe to invoke in SSR / Node environments.
 */
export function supportsWebGL2(doc?: Document): boolean {
  const targetDoc =
    doc ?? (typeof document !== 'undefined' ? document : undefined);
  if (!targetDoc) return false;

  try {
    const canvas = targetDoc.createElement('canvas');
    const gl = canvas.getContext('webgl2', {
      failIfMajorPerformanceCaveat: false,
    });
    if (!gl) return false;

    const loseExt = gl.getExtension('WEBGL_lose_context');
    loseExt?.loseContext();
    return true;
  } catch {
    return false;
  }
}

let cachedWebGLSupport: boolean | null = null;

/** Cached WebGL2 probe for React runtime hydration without repeated context creation. */
export function defaultCheckWebGL(): boolean {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  cachedWebGLSupport = supportsWebGL2();
  return cachedWebGLSupport;
}

/** Detects coarse touch pointers safely (returns false in SSR/Node). */
export function isCoarsePointer(win?: Window): boolean {
  const targetWin = win ?? (typeof window !== 'undefined' ? window : undefined);
  if (!targetWin || typeof targetWin.matchMedia !== 'function') return false;
  return targetWin.matchMedia('(pointer: coarse)').matches;
}

/**
 * Returns capped initial canvas DPR: 2.0 max on desktop (crisp Retina), 1.2 max
 * on coarse mobile pointers, clamped by native devicePixelRatio when available.
 */
export function getInitialDpr(
  coarse: boolean,
  devicePixelRatio?: number,
): number {
  const maxDpr = coarse ? DPR_LIMITS.mobileMax : DPR_LIMITS.desktopMax;
  const resolvedNative =
    devicePixelRatio ??
    (typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
      ? window.devicePixelRatio
      : undefined);

  if (resolvedNative === undefined || resolvedNative <= 0) {
    return maxDpr;
  }

  return roundDpr(Math.min(maxDpr, Math.max(DPR_LIMITS.floor, resolvedNative)));
}

function roundDpr(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Adaptive DPR governor: waits 4s warmup, then evaluates a 90-frame rolling
 * FPS window and steps DPR down by 0.2 (to floor 0.85) whenever FPS < 27.
 */
export function createDprGovernor(
  options: DprGovernorOptions = {},
): DprGovernor {
  const floor = options.floor ?? DPR_LIMITS.floor;
  const step = options.step ?? DPR_LIMITS.step;
  const warmupSeconds = options.warmupSeconds ?? DPR_LIMITS.warmupSeconds;
  const windowFrames = Math.max(
    1,
    options.windowFrames ?? DPR_LIMITS.windowFrames,
  );
  const minFps = options.minFps ?? DPR_LIMITS.minFps;

  let currentDpr = roundDpr(
    Math.max(floor, options.initialDpr ?? DPR_LIMITS.desktopMax),
  );
  let warmupElapsed = 0;
  const samples: number[] = [];
  let sampleSum = 0;
  let cursor = 0;

  function clearWindow() {
    samples.length = 0;
    sampleSum = 0;
    cursor = 0;
  }

  function recordFrame(dtSeconds: number): DprSampleResult {
    if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) {
      return { dpr: currentDpr, changed: false, fps: null };
    }

    const dt = Math.min(dtSeconds, DPR_LIMITS.maxFrameDt);
    if (warmupElapsed < warmupSeconds) {
      warmupElapsed += dt;
      return { dpr: currentDpr, changed: false, fps: null };
    }

    if (samples.length < windowFrames) {
      samples.push(dt);
      sampleSum += dt;
    } else {
      sampleSum += dt - samples[cursor];
      samples[cursor] = dt;
      cursor = (cursor + 1) % windowFrames;
    }

    if (samples.length < windowFrames || sampleSum <= 0) {
      return { dpr: currentDpr, changed: false, fps: null };
    }

    const avgFps = samples.length / sampleSum;
    if (avgFps < minFps && currentDpr > floor) {
      const nextDpr = roundDpr(Math.max(floor, currentDpr - step));
      const changed = nextDpr !== currentDpr;
      currentDpr = nextDpr;
      clearWindow();
      return { dpr: currentDpr, changed, fps: avgFps };
    }

    return { dpr: currentDpr, changed: false, fps: avgFps };
  }

  function getDpr(): number {
    return currentDpr;
  }

  function reset(nextDpr?: number): void {
    if (nextDpr !== undefined && Number.isFinite(nextDpr)) {
      currentDpr = roundDpr(Math.max(floor, nextDpr));
    }
    warmupElapsed = 0;
    clearWindow();
  }

  return { recordFrame, getDpr, reset };
}
