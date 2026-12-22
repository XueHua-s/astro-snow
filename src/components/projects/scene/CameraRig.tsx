import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  CAMERA_LIMITS,
  computeSteppedZoomDistance,
  computeWheelZoomDistance,
  syncCameraViewOffset,
} from './camera-helpers';
import {
  MOBILE_OVERVIEW_CAMERA_PRESET,
  OVERVIEW_CAMERA_PRESET,
  type Vec3Tuple,
} from './stage-constants';
import { computeInspectorViewOffset } from './stage-placements';

interface CameraTargetPlacement {
  readonly cameraPosition: Vec3Tuple;
  readonly cameraTarget: Vec3Tuple;
}

interface CameraRigProps {
  selectedPlacement: CameraTargetPlacement | null;
  resetSignal: number;
  coarsePointer: boolean;
  reducedMotion?: boolean;
  isInStageInspectorOpen?: boolean;
  zoomSignal?: { seq: number; delta: number };
}

const FLY_TO_RATE = 4.4;
const VIEW_OFFSET_RATE = 8.5;
const DOLLY_LERP_RATE = 10;
const SETTLE_EPSILON = 0.02;

const CameraRig = memo(function CameraRig({
  selectedPlacement,
  resetSignal,
  coarsePointer,
  reducedMotion = false,
  isInStageInspectorOpen = false,
  zoomSignal,
}: CameraRigProps) {
  const { camera, gl, size, invalidate } = useThree();
  const controlsRef = useRef<OrbitControls | null>(null);
  const flyingRef = useRef(false);
  const hasMountedRef = useRef(false);
  const prevResetRef = useRef(resetSignal);
  const prevZoomSeqRef = useRef(zoomSignal?.seq ?? 0);
  const dollyTargetDistRef = useRef<number | null>(null);
  const currentViewOffsetRef = useRef(0);
  const hasViewOffsetRef = useRef(false);
  const lastAppliedViewRef = useRef({ width: 0, height: 0, offsetX: -1 });
  const reducedMotionRef = useRef(reducedMotion);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  const overviewPreset = coarsePointer
    ? MOBILE_OVERVIEW_CAMERA_PRESET
    : OVERVIEW_CAMERA_PRESET;
  const goalPosition = useMemo(
    () => new THREE.Vector3(...overviewPreset.position),
    [overviewPreset.position],
  );
  const goalTarget = useMemo(
    () => new THREE.Vector3(...overviewPreset.target),
    [overviewPreset.target],
  );
  const scratchOffset = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const dom = gl.domElement;
    const controls = new OrbitControls(camera, dom);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    // FIXED: Disable raw wheel zoom so plain scroll navigates the blog page;
    // Ctrl/Meta+wheel and HUD +/- buttons provide explicit smooth zoom.
    controls.enableZoom = false;
    controls.rotateSpeed = 0.56;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.minDistance = CAMERA_LIMITS.minDistance;
    controls.maxDistance = CAMERA_LIMITS.maxDistance;
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;

    // FIXED: Unconditionally set touchAction = 'pan-y' after OrbitControls init
    // so vertical touch scroll works on hybrid laptops and iPads with keyboards.
    dom.style.touchAction = 'pan-y';
    if (!coarsePointer) dom.style.cursor = 'grab';
    camera.position.set(...overviewPreset.position);
    controls.target.set(...overviewPreset.target);
    controls.update();

    const handleStart = () => {
      flyingRef.current = false;
      dollyTargetDistRef.current = null;
      if (!coarsePointer) dom.style.cursor = 'grabbing';
    };
    const handleEnd = () => {
      if (!coarsePointer) dom.style.cursor = 'grab';
    };
    const handleChange = () => invalidate();
    const handleWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      flyingRef.current = false;
      const dist =
        dollyTargetDistRef.current ??
        camera.position.distanceTo(controls.target);
      dollyTargetDistRef.current = computeWheelZoomDistance(dist, event.deltaY);
      invalidate();
    };

    controls.addEventListener('start', handleStart);
    controls.addEventListener('end', handleEnd);
    controls.addEventListener('change', handleChange);
    dom.addEventListener('wheel', handleWheel, { passive: false });
    controlsRef.current = controls;

    return () => {
      controls.removeEventListener('start', handleStart);
      controls.removeEventListener('end', handleEnd);
      controls.removeEventListener('change', handleChange);
      dom.removeEventListener('wheel', handleWheel);
      if (camera instanceof THREE.PerspectiveCamera) camera.clearViewOffset();
      dom.style.cursor = '';
      dom.style.touchAction = '';
      controls.dispose();
      controlsRef.current = null;
      hasViewOffsetRef.current = false;
      currentViewOffsetRef.current = 0;
      lastAppliedViewRef.current = { width: 0, height: 0, offsetX: -1 };
    };
  }, [camera, coarsePointer, gl.domElement, invalidate, overviewPreset]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevResetRef.current = resetSignal;
      if (!selectedPlacement) return;
    }

    const resetTriggered = resetSignal !== prevResetRef.current;
    prevResetRef.current = resetSignal;
    dollyTargetDistRef.current = null;

    if (selectedPlacement && !resetTriggered) {
      goalPosition.set(...selectedPlacement.cameraPosition);
      goalTarget.set(...selectedPlacement.cameraTarget);
    } else {
      goalPosition.set(...overviewPreset.position);
      goalTarget.set(...overviewPreset.target);
    }

    if (reducedMotionRef.current && controlsRef.current) {
      camera.position.copy(goalPosition);
      controlsRef.current.target.copy(goalTarget);
      controlsRef.current.update();
      flyingRef.current = false;
    } else {
      flyingRef.current = true;
    }
    invalidate();
  }, [
    camera,
    goalPosition,
    goalTarget,
    invalidate,
    overviewPreset,
    resetSignal,
    selectedPlacement,
  ]);

  useEffect(() => {
    if (!zoomSignal || zoomSignal.seq === prevZoomSeqRef.current) return;
    prevZoomSeqRef.current = zoomSignal.seq;
    const controls = controlsRef.current;
    if (!controls || zoomSignal.delta === 0) return;

    flyingRef.current = false;
    const currentDist =
      dollyTargetDistRef.current ?? camera.position.distanceTo(controls.target);
    dollyTargetDistRef.current = computeSteppedZoomDistance(
      currentDist,
      zoomSignal.delta,
    );
    invalidate();
  }, [camera, invalidate, zoomSignal]);

  useEffect(() => {
    const targetOffset = isInStageInspectorOpen
      ? computeInspectorViewOffset(size.width, true)
      : 0;
    if (reducedMotionRef.current) currentViewOffsetRef.current = targetOffset;
    const offsetX = currentViewOffsetRef.current;
    hasViewOffsetRef.current = syncCameraViewOffset(
      camera,
      size.width,
      size.height,
      offsetX,
      hasViewOffsetRef.current,
    );
    lastAppliedViewRef.current = {
      width: size.width,
      height: size.height,
      offsetX,
    };
    invalidate();
  }, [camera, invalidate, isInStageInspectorOpen, size.height, size.width]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const dt = Math.min(delta, 0.1);

    if (flyingRef.current) {
      const alpha = 1 - Math.exp(-FLY_TO_RATE * dt);
      camera.position.lerp(goalPosition, alpha);
      controls.target.lerp(goalTarget, alpha);
      if (
        camera.position.distanceTo(goalPosition) < SETTLE_EPSILON &&
        controls.target.distanceTo(goalTarget) < SETTLE_EPSILON
      ) {
        camera.position.copy(goalPosition);
        controls.target.copy(goalTarget);
        flyingRef.current = false;
      } else {
        invalidate();
      }
    } else if (dollyTargetDistRef.current !== null) {
      scratchOffset.subVectors(camera.position, controls.target);
      const nextDist = THREE.MathUtils.lerp(
        scratchOffset.length(),
        dollyTargetDistRef.current,
        1 - Math.exp(-DOLLY_LERP_RATE * dt),
      );
      if (Math.abs(nextDist - dollyTargetDistRef.current) < 0.015) {
        scratchOffset.setLength(dollyTargetDistRef.current);
        dollyTargetDistRef.current = null;
      } else {
        scratchOffset.setLength(nextDist);
        invalidate();
      }
      camera.position.copy(controls.target).add(scratchOffset);
    }

    const targetOffset = isInStageInspectorOpen
      ? computeInspectorViewOffset(size.width, true)
      : 0;
    const currentOffset = currentViewOffsetRef.current;
    if (Math.abs(currentOffset - targetOffset) >= 0.35) {
      const nextOffset = reducedMotionRef.current
        ? targetOffset
        : THREE.MathUtils.lerp(
            currentOffset,
            targetOffset,
            1 - Math.exp(-VIEW_OFFSET_RATE * dt),
          );
      currentViewOffsetRef.current =
        Math.abs(nextOffset - targetOffset) < 0.4 ? targetOffset : nextOffset;
      invalidate();
    } else {
      currentViewOffsetRef.current = targetOffset;
    }

    // FIXED: Only call setViewOffset/updateProjectionMatrix when dimensions or
    // horizontal inspector offset actually changed since the previous frame.
    const offsetX = currentViewOffsetRef.current;
    const prev = lastAppliedViewRef.current;
    if (
      prev.width !== size.width ||
      prev.height !== size.height ||
      prev.offsetX !== offsetX
    ) {
      hasViewOffsetRef.current = syncCameraViewOffset(
        camera,
        size.width,
        size.height,
        offsetX,
        hasViewOffsetRef.current,
      );
      lastAppliedViewRef.current = {
        width: size.width,
        height: size.height,
        offsetX,
      };
    }
    controls.update();
  });

  return null;
});

export default CameraRig;
