import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  MOBILE_OVERVIEW_CAMERA_PRESET,
  OVERVIEW_CAMERA_PRESET,
  type ExhibitPlacement,
} from '@/lib/projects/scene-theme';

interface CameraRigProps {
  selectedPlacement: ExhibitPlacement | null;
  resetSignal: number;
  coarsePointer: boolean;
}

const FLY_TO_RATE = 4;
const SETTLE_EPSILON = 0.025;

export default function CameraRig({
  selectedPlacement,
  resetSignal,
  coarsePointer,
}: CameraRigProps) {
  const { camera, gl, invalidate } = useThree();
  const controlsRef = useRef<OrbitControls | null>(null);
  const flyingRef = useRef(false);
  const hasMountedRef = useRef(false);
  const prevResetRef = useRef(resetSignal);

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

  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    controls.rotateSpeed = 0.56;
    controls.zoomSpeed = 0.78;

    // Clamped polar & distance prevent clipping beneath the floating crystal stage;
    // full 360deg azimuth lets users reach every exhibit on the outer orbit ring.
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI / 2 - 0.14;
    controls.minDistance = 4.0;
    controls.maxDistance = 28.0;
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;

    camera.position.set(...overviewPreset.position);
    controls.target.set(...overviewPreset.target);
    controls.update();

    const handleStart = () => {
      // User drag or wheel immediately cancels any in-flight auto-focus lerp.
      flyingRef.current = false;
    };
    const handleChange = () => {
      invalidate();
    };

    controls.addEventListener('start', handleStart);
    controls.addEventListener('change', handleChange);
    controlsRef.current = controls;

    return () => {
      controls.removeEventListener('start', handleStart);
      controls.removeEventListener('change', handleChange);
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl.domElement, invalidate, overviewPreset]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevResetRef.current = resetSignal;
      if (!selectedPlacement) return;
    }

    const resetTriggered = resetSignal !== prevResetRef.current;
    prevResetRef.current = resetSignal;

    if (selectedPlacement && !resetTriggered) {
      goalPosition.set(...selectedPlacement.cameraPosition);
      goalTarget.set(...selectedPlacement.cameraTarget);
    } else {
      goalPosition.set(...overviewPreset.position);
      goalTarget.set(...overviewPreset.target);
    }

    flyingRef.current = true;
    invalidate();
  }, [
    goalPosition,
    goalTarget,
    invalidate,
    overviewPreset,
    resetSignal,
    selectedPlacement,
  ]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (flyingRef.current) {
      const dt = Math.min(delta, 0.1);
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
    }

    controls.update();
  });

  return null;
}
