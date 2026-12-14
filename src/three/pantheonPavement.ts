import * as THREE from 'three';
import type { PantheonMat, PantheonTag } from './pantheonDetails';
import type { PantheonTextureLibrary } from './pantheonTextures';

// Eleven large panels across the rotunda. The centres of the panels and
// their intervening strips are separate dimensions. In particular the
// ~3 m coloured square does not represent the pitch of the grid.
const pitch = 3.94, panel = 1.50, inner = 1.10, joint = .003;
const v = (x: number, z: number) => new THREE.Vector2(x, z);
const square = (x: number, z: number, w: number, h = w) =>
  [v(x - w, z - h), v(x + w, z - h), v(x + w, z + h), v(x - w, z + h)];
const circle = (x: number, z: number, r: number, n: number) =>
  Array.from({ length: n }, (_, i) => v(x + r * Math.cos(i * Math.PI * 2 / n), z + r * Math.sin(i * Math.PI * 2 / n)));

// A gentle crown with a shallow central fall. Heights and paired outlets
// are interpretive, without the individual spot levels of a stone survey.
function level(x: number, z: number) {
  const r = Math.hypot(x, z);
  return .003 + Math.max(0, 1 - r * r / 415) * .087 - .026 * Math.max(0, 1 - r / 4.5);
}

export function buildPantheonPavement(layer: THREE.Group, tex: PantheonTextureLibrary, mat: PantheonMat, tag: PantheonTag) {
  const stone = [tex.polishedWhite, tex.porphyry, tex.gialloAntico, tex.graniteGrey];
  const parts = stone.map(() => ({ pos: [] as number[], col: [] as number[], uv: [] as number[], idx: [] as number[] }));
  const drains: THREE.Vector2[] = [];
  let seed = 8;
  const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const slab = (type: number, contour: THREE.Vector2[], holes: THREE.Vector2[][] = []) => {
    const { pos, col, uv, idx } = parts[type];
    const start = pos.length / 3;
    const faces = THREE.ShapeUtils.triangulateShape(contour, holes);
    const scale = (.225 + rand() * .075) * (type === 3 ? .6 : 1);
    const a = rand() * Math.PI * 2, u = rand(), w = rand();
    const c = Math.cos(a) * scale, s = Math.sin(a) * scale, tone = .86 + .20 * rand();
    for (const { x, y: z } of contour.concat(...holes)) {
      pos.push(x, level(x, z), z);
      uv.push(x * c - z * s + u, x * s + z * c + w);
      const shade = tone * (1 - .52 * THREE.MathUtils.smoothstep(Math.hypot(x, z), 17, 22));
      col.push(shade, shade, shade);
    }
    for (const [a, b, c] of faces) idx.push(start + a, start + c, start + b);
  };

  const span = pitch / 2;
  for (let ix = -6; ix <= 6; ix++) for (let iz = -6; iz <= 6; iz++) {
    const x = ix * pitch, z = iz * pitch;
    if (Math.hypot(x, z) > 25) continue;
    // Slabs at the edge end inside the wall. No coloured tiles protrude
    // through the circular footprint on the exterior.
    if (Math.hypot(Math.abs(x) + span, Math.abs(z) + span) > 26.65) continue;
    const h = (span - panel) / 2;
    for (const sign of [-1, 1]) {
      slab(0, square(x, z + sign * (panel + h), span - joint, h - joint));
      slab(0, square(x + sign * (panel + h), z, h - joint, panel - joint));
    }
    if ((ix + iz) % 2 !== 0) {
      slab(1, square(x, z, panel - joint), [square(x, z, inner + joint)]);
      slab(0, square(x, z, inner - joint));
    } else {
      // Grey granite and red porphyry alternate in both directions along
      // the diagonal chains. The disc beneath the oculus is porphyry.
      const grey = Math.abs(ix + iz) % 4 === 2;
      slab(2, square(x, z, panel - joint), [circle(x, z, inner + joint, 128)]);
      const holes: THREE.Vector2[][] = [];
      const pairs = ix === 0 && iz === 0 ? 3 : Math.abs(ix) === 1 && Math.abs(iz) === 1 ? 2 : 0;
      for (let j = 0; j < pairs; j++) {
        const a = j * Math.PI * 2 / pairs + Math.PI * .25;
        for (const d of [-.055, .055]) {
          const p = v(x + .74 * Math.cos(a) - d * Math.sin(a), z + .74 * Math.sin(a) + d * Math.cos(a));
          holes.push(circle(p.x, p.y, .025, 16));
          drains.push(p);
        }
      }
      slab(grey ? 3 : 1, circle(x, z, inner - joint, 128), holes);
    }
  }

  parts.forEach(({ pos, col, uv, idx }, i) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geometry.setIndex(idx);
    geometry.computeVertexNormals();
    const m = mat('floor', stone[i], { roughness: [.27, .33, .29, .38][i], bumpScale: .0038, side: THREE.FrontSide });
    m.vertexColors = true;
    layer.add(tag(new THREE.Mesh(geometry, m), 'floor', false));
  });
  const bed = new THREE.CircleGeometry(26.8, 256).rotateX(-Math.PI / 2);
  const grout = mat('floor', null, { color: 0x514539, roughness: .88 });
  layer.add(tag(new THREE.Mesh(bed, grout), 'floor', false));
  const bore = new THREE.CylinderGeometry(.026, .024, .085, 16);
  const dark = mat('floor', null, { color: 0x110e0c });
  for (const d of drains) {
    const m = new THREE.Mesh(bore, dark);
    m.position.set(d.x, level(d.x, d.y) - .047, d.y);
    layer.add(tag(m, 'floor', false));
  }
}
