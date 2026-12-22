import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SHRINE_LANDMARKS } from '@/lib/projects/scene-theme';
import { useSceneThemeBridge } from './scene-context';

/**
 * Lightweight grounded Japanese shrine courtyard & hillside fallback rendered
 * while `shrine-grounds.glb` streams in or if asset loading fails.
 */
export function ShrineGroundsFallback() {
  const themeBridge = useSceneThemeBridge();
  const hillMatRef = useRef<THREE.MeshToonMaterial | null>(null);
  const stoneMatRef = useRef<THREE.MeshToonMaterial | null>(null);

  const colors = useMemo(
    () => ({
      lightHill: new THREE.Color('#6ec052'),
      darkHill: new THREE.Color('#1d3444'),
      lightStone: new THREE.Color('#dad6e2'),
      darkStone: new THREE.Color('#4a4c74'),
    }),
    [],
  );

  const applyTheme = useMemo(
    () => (mix: number) => {
      if (hillMatRef.current) {
        hillMatRef.current.color
          .copy(colors.lightHill)
          .lerp(colors.darkHill, mix);
      }
      if (stoneMatRef.current) {
        stoneMatRef.current.color
          .copy(colors.lightStone)
          .lerp(colors.darkStone, mix);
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
    <group name="shrine-grounds-fallback">
      <mesh position={[0, -0.35, -2]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[36, 48]} />
        <meshToonMaterial ref={hillMatRef} color="#6ec052" />
      </mesh>
      <mesh position={[0, 0.24, -0.6]}>
        <cylinderGeometry args={[9.8, 10.6, 0.48, 32]} />
        <meshToonMaterial ref={stoneMatRef} color="#dad6e2" />
      </mesh>
    </group>
  );
}

/**
 * Lightweight procedural Central Shrine & Grand Torii silhouette fallback
 * rendered while `shrine-architecture.glb` streams in or on load error.
 */
export function ShrineArchitectureFallback() {
  const { centralShrine, grandTorii } = SHRINE_LANDMARKS;

  return (
    <group name="shrine-architecture-fallback">
      <group position={[...centralShrine.position]}>
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[2.8, 1.5, 2.0]} />
          <meshToonMaterial color="#e84e3d" />
        </mesh>
        <mesh position={[0, 1.95, 0]}>
          <coneGeometry args={[2.6, 1.1, 4]} />
          <meshToonMaterial color="#314c7e" />
        </mesh>
      </group>

      <group position={[...grandTorii.position]}>
        <mesh position={[-1.46, 1.3, 0]}>
          <cylinderGeometry args={[0.14, 0.17, 2.6, 12]} />
          <meshToonMaterial color="#e84e3d" />
        </mesh>
        <mesh position={[1.46, 1.3, 0]}>
          <cylinderGeometry args={[0.14, 0.17, 2.6, 12]} />
          <meshToonMaterial color="#e84e3d" />
        </mesh>
        <mesh position={[0, 2.62, 0]}>
          <boxGeometry args={[3.9, 0.24, 0.36]} />
          <meshToonMaterial color="#314c7e" />
        </mesh>
      </group>
    </group>
  );
}
