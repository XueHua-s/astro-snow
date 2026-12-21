import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createSeededRandom,
  SCENE_THEME_PALETTES,
} from '@/lib/projects/scene-theme';
import { useSceneThemeBridge } from './scene-context';

interface ShardSeed {
  x: number;
  y: number;
  z: number;
  scaleX: number;
  scaleY: number;
  phase: number;
  speed: number;
  spin: number;
  colorIndex: number;
}

const UNDER_SHARD_COUNT = 28;

/**
 * Suspended faceted crystal fragments hovering beneath the floating diorama
 * terrace rim, animated via a single InstancedMesh with seeded deterministic motion.
 */
export default function StageUnderShards() {
  const themeBridge = useSceneThemeBridge();
  const shardsRef = useRef<THREE.InstancedMesh | null>(null);
  const shardMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const geometry = useMemo(() => new THREE.OctahedronGeometry(0.32, 0), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colors = useMemo(
    () => ({
      lightShard: new THREE.Color(SCENE_THEME_PALETTES.light.crystalTint),
      darkShard: new THREE.Color(SCENE_THEME_PALETTES.dark.crystalTint),
      lightSky: new THREE.Color(SCENE_THEME_PALETTES.light.skyPrimary),
      darkSakura: new THREE.Color(SCENE_THEME_PALETTES.dark.sakuraPrimary),
    }),
    [],
  );

  const seeds = useMemo<ShardSeed[]>(() => {
    const rand = createSeededRandom(202604);
    const items: ShardSeed[] = [];
    for (let i = 0; i < UNDER_SHARD_COUNT; i += 1) {
      const angle = (Math.PI * 2 * i) / UNDER_SHARD_COUNT + rand() * 0.24;
      const radius = 3.8 + rand() * 5.6;
      items.push({
        x: Math.sin(angle) * radius,
        y: -0.55 - rand() * 1.85,
        z: Math.cos(angle) * radius,
        scaleX: 0.45 + rand() * 0.65,
        scaleY: 1.05 + rand() * 1.35,
        phase: rand() * Math.PI * 2,
        speed: 0.45 + rand() * 0.55,
        spin: (rand() - 0.5) * 0.7,
        colorIndex: i % 3,
      });
    }
    return items;
  }, []);

  const applyTheme = useMemo(
    () => (mix: number) => {
      if (!shardMatRef.current) return;
      shardMatRef.current.color
        .copy(colors.lightShard)
        .lerp(colors.darkShard, mix);
      shardMatRef.current.emissive
        .copy(colors.lightSky)
        .lerp(colors.darkSakura, mix * 0.55);
      shardMatRef.current.emissiveIntensity = 0.12 + mix * 0.28;
    },
    [colors],
  );

  useEffect(() => {
    const mesh = shardsRef.current;
    if (mesh) {
      const palette = [
        new THREE.Color('#ffafd9'),
        new THREE.Color('#80dbff'),
        new THREE.Color('#ffffff'),
      ];
      for (let i = 0; i < seeds.length; i += 1) {
        mesh.setColorAt(i, palette[seeds[i].colorIndex]);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    applyTheme(themeBridge.mixRef.current);
    const unsub = themeBridge.subscribeSnap(applyTheme);
    return () => {
      unsub();
      geometry.dispose();
    };
  }, [applyTheme, geometry, seeds, themeBridge]);

  useFrame((state) => {
    const mesh = shardsRef.current;
    if (!mesh) return;

    const elapsed = state.clock.elapsedTime;
    applyTheme(themeBridge.mixRef.current);

    for (let i = 0; i < seeds.length; i += 1) {
      const seed = seeds[i];
      const bob = Math.sin(elapsed * seed.speed + seed.phase) * 0.18;
      dummy.position.set(seed.x, seed.y + bob, seed.z);
      dummy.rotation.set(
        Math.sin(elapsed * 0.3 + seed.phase) * 0.2,
        elapsed * seed.spin + seed.phase,
        0,
      );
      dummy.scale.set(seed.scaleX, seed.scaleY, seed.scaleX);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={shardsRef}
      args={[geometry, undefined, UNDER_SHARD_COUNT]}
      frustumCulled={false}>
      <meshStandardMaterial
        ref={shardMatRef}
        color={SCENE_THEME_PALETTES.light.crystalTint}
        roughness={0.22}
        metalness={0.26}
        flatShading
        transparent
        opacity={0.82}
      />
    </instancedMesh>
  );
}
