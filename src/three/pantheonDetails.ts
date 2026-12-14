import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PBRTextureSet } from './pantheonTextures';

export type PantheonMat = (
  id: string, textures: PBRTextureSet | null, options?: {
    color?: number; roughness?: number; metalness?: number; bumpScale?: number;
    side?: THREE.Side; map?: THREE.Texture;
  }
) => THREE.MeshStandardMaterial;
export type PantheonTag = <T extends THREE.Object3D>(
  object: T, id: string, cast?: boolean, receive?: boolean
) => T;

// Assign metric UVs to the larger revetment panels. Preserve custom layouts
// on reliefs, extrusions, angular sectors and the inscribed frieze.
function scalePanelUV(g: THREE.BufferGeometry) {
  const { position: p, normal: n, uv } = g.attributes;
  if (!uv || !n) return;
  if (g instanceof THREE.BoxGeometry) {
    const { width, height, depth } = g.parameters;
    if (Math.max(width, height, depth) < 3) return;
    for (let i = 0; i < p.count; i++) {
      const w = Math.abs(n.getX(i)) > .5 ? depth : width;
      const h = Math.abs(n.getY(i)) > .5 ? depth : height;
      uv.setXY(i, uv.getX(i) * Math.max(.15, w / 2.8), uv.getY(i) * Math.max(.15, h / 2.8));
    }
  } else if (g instanceof THREE.CylinderGeometry && g.parameters.openEnded) {
    const { radiusTop, height, thetaLength } = g.parameters;
    if (radiusTop < 1.5 || thetaLength * radiusTop < 4) return;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * Math.round(radiusTop * thetaLength / 3), uv.getY(i) * height / 3);
  }
}

// Reduce draw calls without mixing visible layers, attic periods, object IDs,
// vertex occlusion, or shadow behaviour. Individual sculptural meshes shared
// by capitals stay instanced, even across differently rotated parent groups.
export function batchPantheon(group: THREE.Group, protectedGroups: Set<THREE.Object3D>) {
  group.updateWorldMatrix(true, true);
  const inverse = group.matrixWorld.clone().invert();
  const buckets = new Map<string, THREE.Mesh[]>();
  const visited = new Set<THREE.BufferGeometry>();
  const walk = (o: THREE.Object3D) => {
    if (!o.visible || protectedGroups.has(o)) return;
    if (o instanceof THREE.Mesh && !Array.isArray(o.material) && !o.children.length &&
        !(o instanceof THREE.InstancedMesh) && !o.material.transparent && o.userData.elementId) {
      const g = o.geometry as THREE.BufferGeometry;
      if (group.name === 'interiorOrder' || group.name.startsWith('attic')) {
        if (!visited.has(g)) scalePanelUV(g);
        visited.add(g);
      }
      const key = [o.material.id, o.userData.elementId, +o.castShadow, +o.receiveShadow,
        o.renderOrder, !!g.index, Object.keys(g.attributes).sort().join(',')].join('/');
      const entries = buckets.get(key) ?? [];
      entries.push(o);
      buckets.set(key, entries);
    } else o.children.forEach(walk);
  };
  walk(group);
  const replace = (mesh: THREE.Mesh, originals: THREE.Mesh[]) => {
    const first = originals[0];
    mesh.userData.elementId = first.userData.elementId;
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    mesh.renderOrder = first.renderOrder;
    originals.forEach(o => o.removeFromParent());
    group.add(mesh);
  };
  const transform = (m: THREE.Mesh) => new THREE.Matrix4().multiplyMatrices(inverse, m.matrixWorld);
  for (const entries of buckets.values()) {
    if (entries.length < 2) continue;
    const copies = new Map<THREE.BufferGeometry, THREE.Mesh[]>();
    for (const mesh of entries) {
      const list = copies.get(mesh.geometry) ?? [];
      list.push(mesh);
      copies.set(mesh.geometry, list);
    }
    const unique: THREE.Mesh[] = [];
    for (const [geometry, meshes] of copies) {
      if (meshes.length < 4 || meshes.some(m => m.matrixWorld.determinant() < 0)) {
        unique.push(...meshes);
        continue;
      }
      const instances = new THREE.InstancedMesh(geometry, meshes[0].material, meshes.length);
      meshes.forEach((m, i) => instances.setMatrixAt(i, transform(m)));
      replace(instances, meshes);
    }
    // Keep temporary arrays bounded on large, highly ornamented surfaces.
    for (let i = 0; i < unique.length;) {
      const chunk = [];
      let count = 0;
      while (i < unique.length && count < 60000) {
        const mesh = unique[i++];
        count += mesh.geometry.attributes.position.count;
        chunk.push(mesh);
      }
      if (chunk.length < 2) continue;
      const merged = mergeGeometries(chunk.map(m => m.geometry.clone().applyMatrix4(transform(m))));
      if (merged) replace(new THREE.Mesh(merged, chunk[0].material), chunk);
    }
  }
  const prune = (o: THREE.Object3D) => {
    if (protectedGroups.has(o)) return;
    for (const child of [...o.children]) prune(child);
    if (o !== group && o instanceof THREE.Group && o.children.length === 0) o.removeFromParent();
  };
  prune(group);
}
