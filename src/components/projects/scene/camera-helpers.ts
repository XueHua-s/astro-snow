import * as THREE from 'three';

export const CAMERA_LIMITS = {
  minDistance: 3.6,
  maxDistance: 34.0,
  buttonZoomFactor: 0.84,
} as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function computeSteppedZoomDistance(
  currentDistance: number,
  delta: number,
): number {
  const factor =
    delta > 0
      ? CAMERA_LIMITS.buttonZoomFactor
      : 1 / CAMERA_LIMITS.buttonZoomFactor;
  const steps = Math.min(3, Math.max(1, Math.abs(delta)));
  return THREE.MathUtils.clamp(
    currentDistance * Math.pow(factor, steps),
    CAMERA_LIMITS.minDistance,
    CAMERA_LIMITS.maxDistance,
  );
}

export function computeWheelZoomDistance(
  currentDistance: number,
  deltaY: number,
): number {
  const scale = Math.exp(THREE.MathUtils.clamp(deltaY, -160, 160) * 0.0028);
  return THREE.MathUtils.clamp(
    currentDistance * scale,
    CAMERA_LIMITS.minDistance,
    CAMERA_LIMITS.maxDistance,
  );
}

export function syncCameraViewOffset(
  camera: THREE.Camera,
  width: number,
  height: number,
  offsetX: number,
  hadOffset: boolean,
): boolean {
  if (
    !(camera instanceof THREE.PerspectiveCamera) ||
    width <= 0 ||
    height <= 0
  ) {
    return hadOffset;
  }
  if (offsetX >= 0.5) {
    camera.setViewOffset(width, height, offsetX, 0, width, height);
    return true;
  }
  if (hadOffset) {
    camera.clearViewOffset();
  }
  return false;
}
