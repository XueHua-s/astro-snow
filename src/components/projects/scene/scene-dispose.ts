import * as THREE from 'three';

// FIXED: WeakSet guards prevent double-disposing shared GLB textures/geometries
// when disposeObjectTree(scene) runs right before clearGlbCache().
const disposedGeometryRegistry = new WeakSet<THREE.BufferGeometry>();
const disposedMaterialRegistry = new WeakSet<THREE.Material>();
const disposedTextureRegistry = new WeakSet<THREE.Texture>();

function disposeTextureOnce(texture: THREE.Texture): void {
  if (disposedTextureRegistry.has(texture)) return;
  disposedTextureRegistry.add(texture);
  texture.dispose();
}

function disposeMaterial(material: THREE.Material): void {
  if (disposedMaterialRegistry.has(material)) return;
  disposedMaterialRegistry.add(material);

  const record = material as unknown as Record<string, unknown>;
  for (const value of Object.values(record)) {
    if (value instanceof THREE.Texture) {
      disposeTextureOnce(value);
    }
  }

  if (material instanceof THREE.ShaderMaterial) {
    for (const uniform of Object.values(material.uniforms)) {
      if (uniform && uniform.value instanceof THREE.Texture) {
        disposeTextureOnce(uniform.value);
      }
    }
  }

  material.dispose();
}

/**
 * Recursively disposes every geometry, material, and texture attached to a
 * Three.js scene graph once so shared GLB buffers are never double-disposed.
 */
export function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    // FIXED: Release InstancedMesh instanceMatrix/instanceColor GPU buffers.
    if (obj instanceof THREE.InstancedMesh) {
      obj.dispose();
    }

    const meshLike = obj as THREE.Object3D & {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };

    if (meshLike.geometry && !disposedGeometryRegistry.has(meshLike.geometry)) {
      disposedGeometryRegistry.add(meshLike.geometry);
      meshLike.geometry.dispose();
    }

    if (meshLike.material) {
      const materials = Array.isArray(meshLike.material)
        ? meshLike.material
        : [meshLike.material];
      for (const material of materials) {
        disposeMaterial(material);
      }
    }
  });
}

/**
 * Wraps a teardown callback so it executes at most once across dual lifecycle
 * hooks (React unmount + Astro ClientRouter `astro:before-swap`).
 */
export function createIdempotentDisposer(onDispose: () => void): () => void {
  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    onDispose();
  };
}
