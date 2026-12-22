import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_THEME_PALETTES } from '@/lib/projects/scene-theme';
import { useSceneThemeBridge } from './scene-context';

/**
 * Multi-tiered procedural Sakura-Snow Astrolabe fallback rendered while
 * stage-centerpiece.glb streams in or if the asset fails to load.
 */
export function CenterpieceProceduralFallback() {
  const themeBridge = useSceneThemeBridge();
  const coreRef = useRef<THREE.Mesh | null>(null);
  const outerRingRef = useRef<THREE.Mesh | null>(null);
  const innerRingRef = useRef<THREE.Mesh | null>(null);
  const baseMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);

  const colors = useMemo(
    () => ({
      lightPorcelain: new THREE.Color(
        SCENE_THEME_PALETTES.light.porcelainColor,
      ),
      darkPorcelain: new THREE.Color(SCENE_THEME_PALETTES.dark.porcelainColor),
    }),
    [],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    const t = state.clock.elapsedTime;
    if (coreRef.current) {
      coreRef.current.rotation.y += dt * 0.42;
      coreRef.current.position.y = 1.18 + Math.sin(t * 1.4) * 0.06;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.y += dt * 0.28;
      outerRingRef.current.rotation.x = 0.45 + Math.sin(t * 0.5) * 0.12;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y -= dt * 0.4;
      innerRingRef.current.rotation.z = -0.5 + Math.cos(t * 0.6) * 0.12;
    }
    if (baseMatRef.current) {
      baseMatRef.current.color
        .copy(colors.lightPorcelain)
        .lerp(colors.darkPorcelain, themeBridge.mixRef.current);
    }
  });

  return (
    <group name="centerpiece-fallback">
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.92, 1.18, 0.32, 12]} />
        <meshPhysicalMaterial
          ref={baseMatRef}
          color={SCENE_THEME_PALETTES.light.porcelainColor}
          roughness={0.28}
          metalness={0.08}
          clearcoat={0.55}
        />
      </mesh>
      <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.92, 0.032, 12, 48]} />
        <meshPhysicalMaterial
          color="#d8e6f8"
          metalness={0.88}
          roughness={0.22}
          clearcoat={0.4}
        />
      </mesh>
      <mesh ref={coreRef} position={[0, 1.18, 0]}>
        <octahedronGeometry args={[0.42, 0]} />
        <meshPhysicalMaterial
          color="#ffd4e8"
          emissive="#e9536a"
          emissiveIntensity={0.38}
          roughness={0.08}
          metalness={0.06}
          clearcoat={1}
          ior={1.48}
          transparent
          opacity={0.86}
        />
      </mesh>
      <mesh ref={outerRingRef} position={[0, 1.18, 0]}>
        <torusGeometry args={[0.88, 0.026, 12, 64]} />
        <meshPhysicalMaterial
          color="#e6ecf5"
          metalness={0.9}
          roughness={0.2}
          clearcoat={0.35}
        />
      </mesh>
      <mesh ref={innerRingRef} position={[0, 1.18, 0]}>
        <torusGeometry args={[0.66, 0.02, 12, 56]} />
        <meshPhysicalMaterial
          color="#f0c4d4"
          emissive="#ffafd9"
          emissiveIntensity={0.45}
          metalness={0.84}
          roughness={0.22}
        />
      </mesh>
      <mesh position={[0, 1.96, 0]}>
        <octahedronGeometry args={[0.2, 0]} />
        <meshPhysicalMaterial
          color="#cfeaff"
          emissive="#80dbff"
          emissiveIntensity={0.65}
          roughness={0.08}
          metalness={0.1}
          clearcoat={1}
        />
      </mesh>
    </group>
  );
}

/** Procedural hexagonal quartz spire fallback for rear framing pillars. */
export function ArchPillarFallback({ scale }: { scale: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 1.45, 0]}>
        <cylinderGeometry args={[0.16, 0.34, 2.9, 6]} />
        <meshPhysicalMaterial
          color="#dce6f7"
          roughness={0.26}
          metalness={0.12}
          clearcoat={0.6}
        />
      </mesh>
      <mesh position={[0, 3.22, 0]}>
        <octahedronGeometry args={[0.22, 0]} />
        <meshPhysicalMaterial
          color="#bfe8ff"
          emissive="#38a3db"
          emissiveIntensity={0.55}
          roughness={0.08}
          metalness={0.1}
          clearcoat={1}
        />
      </mesh>
    </group>
  );
}
