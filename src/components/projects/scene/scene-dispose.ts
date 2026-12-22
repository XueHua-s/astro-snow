import * as THREE from 'three';

function disposeMaterial(
  material: THREE.Material,
  disposedTextures: Set<THREE.Texture>,
): void {
  const record = material as unknown as Record<string, unknown>;
  for (const value of Object.values(record)) {
    if (value instanceof THREE.Texture && !disposedTextures.has(value)) {
      disposedTextures.add(value);
      value.dispose();
    }
  }

  if (material instanceof THREE.ShaderMaterial) {
    for (const uniform of Object.values(material.uniforms)) {
      if (
        uniform &&
        uniform.value instanceof THREE.Texture &&
        !disposedTextures.has(uniform.value)
      ) {
        disposedTextures.add(uniform.value);
        uniform.value.dispose();
      }
    }
  }

  material.dispose();
}

/**
 * Recursively disposes every geometry, material, and texture attached to a
 * Three.js scene graph so WebGL GPU memory is freed deterministically.
 */
export function disposeObjectTree(root: THREE.Object3D): void {
  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    // FIXED: Release InstancedMesh instanceMatrix/instanceColor GPU buffers.
    if (obj instanceof THREE.InstancedMesh) {
      obj.dispose();
    }

    const meshLike = obj as THREE.Object3D & {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };

    if (meshLike.geometry && !disposedGeometries.has(meshLike.geometry)) {
      disposedGeometries.add(meshLike.geometry);
      meshLike.geometry.dispose();
    }

    if (meshLike.material) {
      const materials = Array.isArray(meshLike.material)
        ? meshLike.material
        : [meshLike.material];
      for (const material of materials) {
        if (!disposedMaterials.has(material)) {
          disposedMaterials.add(material);
          disposeMaterial(material, disposedTextures);
        }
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
