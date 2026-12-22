import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ExhibitShape } from '@/types/projects';
import {
  ORB_GEMS,
  PRISM_SHARD_OFFSETS,
  TOWER_SPIRES,
  type SculptureGeometrySet,
} from './sculpture-geometries';

interface SculptureShapeProps {
  shape: ExhibitShape;
  geometries: SculptureGeometrySet;
  bodyMaterial: THREE.MeshStandardMaterial;
  accentMaterial: THREE.MeshStandardMaterial;
  fresnelMaterial: THREE.ShaderMaterial;
  phase: number;
  energyRef: RefObject<number>;
}

export default function SculptureShape({
  shape,
  geometries,
  bodyMaterial,
  accentMaterial,
  fresnelMaterial,
  phase,
  energyRef,
}: SculptureShapeProps) {
  const coreRef = useRef<THREE.Group | null>(null);
  const ringARef = useRef<THREE.Group | null>(null);
  const ringBRef = useRef<THREE.Group | null>(null);
  const beaconRef = useRef<THREE.Mesh | null>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    const speedBoost = 1 + energyRef.current * 1.15;
    const t = state.clock.elapsedTime + phase;

    if (coreRef.current) {
      coreRef.current.rotation.y += dt * 0.48 * speedBoost;
      if (shape === 'ribbons') {
        coreRef.current.rotation.x = Math.sin(t * 0.7) * 0.24;
      }
    }

    if (ringARef.current) {
      ringARef.current.rotation.z += dt * 0.72 * speedBoost;
      ringARef.current.rotation.y += dt * 0.36 * speedBoost;
    }

    if (ringBRef.current) {
      ringBRef.current.rotation.z -= dt * 0.92 * speedBoost;
      ringBRef.current.rotation.x += dt * 0.28 * speedBoost;
    }

    if (beaconRef.current) {
      beaconRef.current.position.y = 0.86 + Math.sin(t * 2.6) * 0.09;
      beaconRef.current.rotation.y += dt * 1.4 * speedBoost;
      const pulse = 1 + Math.sin(t * 3.2) * 0.12 + energyRef.current * 0.18;
      beaconRef.current.scale.setScalar(pulse);
    }
  });

  if (shape === 'prism') {
    return (
      <group>
        <group ref={coreRef}>
          <mesh geometry={geometries.prismCore} material={bodyMaterial} />
          <mesh geometry={geometries.prismAura} material={fresnelMaterial} />
        </group>
        <group ref={ringARef} rotation={[Math.PI * 0.36, 0.2, 0]}>
          <mesh
            geometry={geometries.prismOuterRing}
            material={accentMaterial}
          />
          {PRISM_SHARD_OFFSETS.map((pos, idx) => (
            <mesh
              key={idx}
              position={pos}
              geometry={geometries.microCrystal}
              material={idx % 2 === 0 ? accentMaterial : bodyMaterial}
            />
          ))}
        </group>
        <group ref={ringBRef} rotation={[-Math.PI * 0.34, 0.4, 0.3]}>
          <mesh
            geometry={geometries.prismInnerRing}
            material={fresnelMaterial}
          />
        </group>
      </group>
    );
  }

  if (shape === 'ribbons') {
    return (
      <group>
        <group ref={coreRef}>
          <mesh geometry={geometries.ribbonKnot} material={fresnelMaterial} />
          <mesh
            geometry={geometries.ribbonKnot}
            material={bodyMaterial}
            scale={0.86}
          />
          <mesh geometry={geometries.ribbonCore} material={accentMaterial} />
        </group>
        <group ref={ringARef} rotation={[Math.PI * 0.42, 0.3, 0]}>
          <mesh geometry={geometries.ribbonRing} material={accentMaterial} />
          <mesh
            position={[0.82, 0, 0]}
            geometry={geometries.microCrystal}
            material={accentMaterial}
          />
          <mesh
            position={[-0.82, 0, 0]}
            geometry={geometries.microCrystal}
            material={bodyMaterial}
          />
        </group>
      </group>
    );
  }

  if (shape === 'radar') {
    return (
      <group>
        <group ref={coreRef}>
          <mesh geometry={geometries.radarFrame} material={bodyMaterial} />
          <mesh
            geometry={geometries.radarFrame}
            material={fresnelMaterial}
            scale={1.06}
          />
          <mesh
            position={[0, 0, 0.085]}
            geometry={geometries.radarScreen}
            material={accentMaterial}
          />
          <mesh
            position={[0, 0, -0.085]}
            rotation={[0, Math.PI, 0]}
            geometry={geometries.radarScreen}
            material={accentMaterial}
          />
        </group>
        <group ref={ringARef} rotation={[Math.PI * 0.32, 0.25, 0]}>
          <mesh
            geometry={geometries.radarOuterRing}
            material={accentMaterial}
          />
        </group>
        <group ref={ringBRef} rotation={[-Math.PI * 0.28, -0.35, 0.2]}>
          <mesh
            geometry={geometries.radarInnerRing}
            material={fresnelMaterial}
          />
        </group>
        <mesh
          ref={beaconRef}
          position={[0, 0.86, 0]}
          geometry={geometries.radarBeacon}
          material={accentMaterial}
        />
      </group>
    );
  }

  if (shape === 'towers') {
    return (
      <group>
        <group ref={coreRef} position={[0, -0.45, 0]}>
          <mesh
            position={[0, 0, 0]}
            geometry={geometries.towerBase}
            material={bodyMaterial}
          />
          {TOWER_SPIRES.map((spire, idx) => (
            <group
              key={idx}
              position={[spire.x, spire.height / 2 + 0.05, spire.z]}>
              <mesh
                geometry={geometries.towerSpire}
                material={spire.accent ? accentMaterial : bodyMaterial}
                scale={[1, spire.height, 1]}
              />
              <mesh
                geometry={geometries.towerSpire}
                material={fresnelMaterial}
                scale={[1.18, spire.height * 1.04, 1.18]}
              />
            </group>
          ))}
        </group>
        <group ref={ringARef} rotation={[Math.PI * 0.44, 0.28, 0]}>
          <mesh geometry={geometries.towerRing} material={accentMaterial} />
        </group>
        <mesh
          ref={beaconRef}
          position={[0, 0.88, 0]}
          geometry={geometries.towerApex}
          material={accentMaterial}
        />
      </group>
    );
  }

  if (shape === 'orb') {
    return (
      <group>
        <group ref={coreRef}>
          <mesh geometry={geometries.orbCore} material={accentMaterial} />
          <mesh geometry={geometries.orbAura} material={fresnelMaterial} />
        </group>
        {/* Stylized twin sakura-electro resonance arcs & shrine crest */}
        <group ref={ringARef} rotation={[0.25, 0, Math.PI * 0.14]}>
          <mesh geometry={geometries.orbArc} material={bodyMaterial} />
          <mesh
            rotation={[0, 0, Math.PI]}
            geometry={geometries.orbArc}
            material={accentMaterial}
          />
          <mesh
            position={[0, 0.14, 0]}
            rotation={[0, 0, Math.PI * 0.22]}
            geometry={geometries.orbCrest}
            material={fresnelMaterial}
          />
        </group>
        <group ref={ringBRef} rotation={[Math.PI * 0.36, 0.4, 0]}>
          {ORB_GEMS.map((pos, idx) => (
            <mesh
              key={idx}
              position={pos}
              geometry={geometries.microCrystal}
              material={idx === 0 ? accentMaterial : bodyMaterial}
            />
          ))}
        </group>
      </group>
    );
  }

  // 'monolith' (Showcase outer crystalline ring)
  return (
    <group>
      <group ref={coreRef}>
        <mesh geometry={geometries.monolithSpire} material={bodyMaterial} />
        <mesh geometry={geometries.monolithAura} material={fresnelMaterial} />
      </group>
      <group ref={ringARef} rotation={[Math.PI * 0.38, 0.25, 0]}>
        <mesh geometry={geometries.monolithRing} material={accentMaterial} />
        <mesh
          position={[0.66, 0, 0]}
          geometry={geometries.microCrystal}
          material={accentMaterial}
        />
        <mesh
          position={[-0.66, 0, 0]}
          geometry={geometries.microCrystal}
          material={bodyMaterial}
        />
      </group>
    </group>
  );
}
