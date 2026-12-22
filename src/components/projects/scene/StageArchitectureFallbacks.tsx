import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_THEME_PALETTES, STAGE_RADII } from '@/lib/projects/scene-theme';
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

const FALLBACK_SATELLITES: readonly { pos: [number, number, number] }[] = [
  { pos: [-7.332, 0.14, 0.513] },
  { pos: [0, 0.54, -7.15] },
  { pos: [7.332, 0.14, 0.513] },
];

/**
 * Lightweight procedural sanctuary terrace fallback rendered while
 * world-island.glb streams in or if the asset ever fails to load.
 */
export function WorldIslandFallback() {
  const themeBridge = useSceneThemeBridge();
  const deckMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const cliffMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const colors = useMemo(
    () => ({
      lightDeck: new THREE.Color('#e9f0fb'),
      darkDeck: new THREE.Color('#233356'),
      lightCliff: new THREE.Color('#4f628a'),
      darkCliff: new THREE.Color('#1b2642'),
    }),
    [],
  );

  const applyTheme = useMemo(
    () => (mix: number) => {
      if (deckMatRef.current) {
        deckMatRef.current.color
          .copy(colors.lightDeck)
          .lerp(colors.darkDeck, mix);
      }
      if (cliffMatRef.current) {
        cliffMatRef.current.color
          .copy(colors.lightCliff)
          .lerp(colors.darkCliff, mix);
      }
    },
    [colors],
  );

  useEffect(() => {
    applyTheme(themeBridge.mixRef.current);
    return themeBridge.subscribeSnap(applyTheme);
  }, [applyTheme, themeBridge]);

  useFrame(() => {
    applyTheme(themeBridge.mixRef.current);
  });

  return (
    <group name="world-island-fallback">
      <group position={[0, 0, STAGE_RADII.heroArcZOffset]}>
        <mesh position={[0, 0.21, 0]}>
          <cylinderGeometry args={[5.55, 5.75, 0.42, 48]} />
          <meshPhysicalMaterial
            ref={deckMatRef}
            color="#e9f0fb"
            roughness={0.28}
            metalness={0.06}
            clearcoat={0.5}
          />
        </mesh>
        <mesh position={[0, -0.75, 0]}>
          <coneGeometry args={[5.2, 1.5, 10]} />
          <meshStandardMaterial
            ref={cliffMatRef}
            color="#4f628a"
            roughness={0.8}
            metalness={0.06}
            flatShading
          />
        </mesh>
      </group>

      {FALLBACK_SATELLITES.map((item, index) => (
        <mesh key={index} position={item.pos}>
          <cylinderGeometry args={[1.38, 1.2, 0.28, 24]} />
          <meshPhysicalMaterial
            color="#d8e5f8"
            roughness={0.34}
            metalness={0.06}
            clearcoat={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}
