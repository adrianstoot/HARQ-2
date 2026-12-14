import * as THREE from 'three';
import { mergeSafe } from './colosseumGeometry';

/**
 * High-precision 1:1 architectural geometry builders for the Roman Domus (Pompeian House).
 * 1 unit = 1 meter.
 * Grounded in Vitruvius (De Architectura Book VI, ch. 3-5), Jean-Pierre Adam (Roman Building),
 * Andrew Wallace-Hadrill (1994), and ETSA-UPV HARQ 1 (Arq. Clásica II, pp. 6-7 / Roth p. 242).
 */

export const DOM_SURVEY = {
  halfW: 7.2,         // Total width = 14.40 m (X: -7.2 -> +7.2)
  halfL: 16.0,        // Total length = 32.00 m (Z: +16.0 Street -> -16.0 Rear Wall)
  wallExt: 0.44,      // Perimeter wall thickness
  wallInt: 0.30,      // Partition wall thickness

  // Key Z planes (from Street +Z toward Rear -Z)
  zStreet: 16.0,      // Front street facade
  zAtriumN: 11.6,     // North end of Atrium (behind Tabernae & Fauces, depth 4.4 m)
  zAtriumS: 1.6,      // South end of Atrium (length 10.0 m; hall width 7.2 m -> Vitruvian ~3:2!)
  zTablinumS: -2.4,   // South end of Tablinum/Andron/Culina hinge (depth 4.0 m)
  zPeristyleS: -12.0, // South end of Peristylium courtyard (length 9.6 m)
  zRear: -16.0,       // Rear property boundary (Exedra/Triclinium depth 4.0 m)

  // Key X planes
  xFauces: 1.25,      // Fauces half-width = 1.25 m (2.50 m clear corridor)
  xAtrium: 3.6,       // Atrium hall half-width = 3.60 m (7.20 m clear; flanking cubicula 3.6 m each)
  xTablinum: 2.4,     // Tablinum half-width = 2.40 m (4.80 m = exact Vitruvian 2/3 of atrium!)
  xGarden: 3.8,       // Peristyle viridarium half-width = 3.80 m (7.60 m × 6.00 m garden)

  // Key Heights (matching ETSA section in Arq. Clásica II p. 6!)
  hSide: 4.05,        // Side cubicula, tabernae & peristyle portico wall height
  hAtriumWall: 5.45,  // Tall atrium interior wall up to trabes cross-beams
  hTablinum: 5.75,    // Elevated axial tablinum volume (focal hinge!)
  hPeristyleCol: 3.25,// Pompeian red/white stuccoed peristyle column height
  hRearWing: 4.55,    // Rear Exedra / Triclinium wing height
  hUpperFloor: 7.05,  // Cenacula upper-floor roof eaves
  cisternDepth: 3.2,  // Vaulted subterranean rainwater cistern below impluvium
};

export interface WallOpening {
  u0: number; // start distance from p0 (m)
  u1: number; // end distance from p0 (m)
  h0: number; // sill height (m)
  h1: number; // lintel height (m)
}

/**
 * Builds a clean pierced rectangular wall between (x0, z0) and (x1, z1) from y0 to y0 + height.
 * Zero overlapping boxes and exact real doorway/window openings!
 */
export function createPiercedWall(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y0: number,
  height: number,
  thickness: number,
  openings: WallOpening[] = [],
): THREE.BufferGeometry {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(len, 0);
  shape.lineTo(len, height);
  shape.lineTo(0, height);
  shape.closePath();

  openings.forEach((op) => {
    const a0 = Math.max(0.06, Math.min(len - 0.06, op.u0));
    const a1 = Math.max(a0 + 0.06, Math.min(len - 0.06, op.u1));
    const b0 = Math.max(0.01, op.h0);
    const b1 = Math.min(height - 0.08, op.h1);
    if (b1 <= b0) return;
    const hole = new THREE.Path();
    hole.moveTo(a0, b0);
    hole.lineTo(a1, b0);
    hole.lineTo(a1, b1);
    hole.lineTo(a0, b1);
    hole.closePath();
    shape.holes.push(hole);
  });

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geo.translate(0, 0, -thickness / 2);

  // Normalize UVs cleanly in meters (1 repeat ≈ 4 m width, full height = 1 repeat for fresco dado alignment!)
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / 4.2, pos.getY(i) / Math.max(height, 3.6));
  }

  const angle = Math.atan2(-dz, dx);
  geo.rotateY(angle);
  geo.translate(x0, y0, z0);
  return geo;
}

/**
 * Helper to push a solid slab quad (top, bottom & 4 bevelled edges) for crisp terracotta roof planes!
 */
function createSlopedQuadSlab(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  p3: THREE.Vector3,
  thick = 0.16,
  uvScaleU = 0.45,
  uvScaleV = 0.45,
): THREE.BufferGeometry {
  // Compute plane outward normal
  const e1 = new THREE.Vector3().subVectors(p1, p0);
  const e2 = new THREE.Vector3().subVectors(p3, p0);
  const n = new THREE.Vector3().crossVectors(e1, e2).normalize();
  if (n.y < 0) n.negate(); // always extrude thickness downward from top tile face!

  const off = n.clone().multiplyScalar(-thick);
  const b0 = p0.clone().add(off);
  const b1 = p1.clone().add(off);
  const b2 = p2.clone().add(off);
  const b3 = p3.clone().add(off);

  const pos: number[] = [];
  const uvs: number[] = [];
  const pushQ = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    const uLen = a.distanceTo(b) * uvScaleU;
    const vLen = a.distanceTo(d) * uvScaleV;
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uvs.push(0, 0, uLen, 0, uLen, vLen);
    pos.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
    uvs.push(0, 0, uLen, vLen, 0, vLen);
  };

  // Top & underside
  pushQ(p0, p1, p2, p3);
  pushQ(b3, b2, b1, b0);
  // 4 Perimeter fascia edges
  pushQ(p0, b0, b1, p1);
  pushQ(p1, b1, b2, p2);
  pushQ(p2, b2, b3, p3);
  pushQ(p3, b3, b0, p0);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  // Rounded imbrices overlap the raised flanges of the flat tegulae. Clip
  // each run to the hips, keeping it parallel to the slope on trapezoids.
  const tiles=[g];
  const direction=p1.clone().sub(p0).normalize();
  const width=p0.distanceTo(p1);
  const u3=p3.clone().sub(p0).dot(direction), u2=p2.clone().sub(p0).dot(direction);
  const run=p3.clone().sub(p0).addScaledVector(direction,-u3);
  const along=run.clone().normalize();
  for(let u=.092;u<width-.044;u+=.366) {
    const stop=Math.min(1,u3>.001?u/u3:1,width-u2>.001?(width-u)/(width-u2):1);
    const length=run.length()*stop;
    if(length<.112) continue;
    const origin=p0.clone().addScaledVector(direction,u).addScaledVector(n,.002);
    const matrix=new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(along,n),along,n);
    const cap=new THREE.CylinderGeometry(.062,.065,length,9,1,true,-Math.PI/2,Math.PI);
    cap.applyMatrix4(matrix.setPosition(origin.clone().addScaledVector(along,length/2)));
    tiles.push(cap);
    for(let d=.55;d<length-.022;d+=.55) {
      const lap=new THREE.CylinderGeometry(.07,.072,.036,7,1,true,-Math.PI/2,Math.PI);
      lap.applyMatrix4(matrix.setPosition(origin.clone().addScaledVector(along,d)));
      tiles.push(lap);
    }
  }
  return mergeSafe(tiles);
}

/**
 * Builds a 4-sided sloped courtyard roof (Compluvium, Displuvium, or Peristyle Portico!)
 * between outer rectangle [ox0..ox1, oz0..oz1] at yOut and inner rectangle [ix0..ix1, iz0..iz1] at yIn!
 * Returns BOTH terracotta tile shell AND authentic underlying cedar rafters + purlins!
 */
export function createCourtyardRoofPair(opts: {
  ox0: number;
  ox1: number;
  oz0: number;
  oz1: number;
  ix0: number;
  ix1: number;
  iz0: number;
  iz1: number;
  yOut: number;
  yIn: number;
  addCrossBeams?: boolean;
}): { tilesGeo: THREE.BufferGeometry; timberGeo: THREE.BufferGeometry } {
  const { ox0, ox1, oz0, oz1, ix0, ix1, iz0, iz1, yOut, yIn, addCrossBeams } = opts;

  const oNW = new THREE.Vector3(ox0, yOut, oz1);
  const oNE = new THREE.Vector3(ox1, yOut, oz1);
  const oSE = new THREE.Vector3(ox1, yOut, oz0);
  const oSW = new THREE.Vector3(ox0, yOut, oz0);

  const iNW = new THREE.Vector3(ix0, yIn, iz1);
  const iNE = new THREE.Vector3(ix1, yIn, iz1);
  const iSE = new THREE.Vector3(ix1, yIn, iz0);
  const iSW = new THREE.Vector3(ix0, yIn, iz0);

  // 1) Terracotta Tegulae/Imbrices 4 trapezoidal pitched slopes
  const tileParts = [
    createSlopedQuadSlab(oNW, oNE, iNE, iNW, 0.16), // North slope (+Z)
    createSlopedQuadSlab(oNE, oSE, iSE, iNE, 0.16), // East slope (+X)
    createSlopedQuadSlab(oSE, oSW, iSW, iSE, 0.16), // South slope (-Z)
    createSlopedQuadSlab(oSW, oNW, iNW, iSW, 0.16), // West slope (-X)
  ];

  // 2) Authentic Roman Timber Framing underneath: valley beams (colliquiae), rafters & main trabes!
  const timberParts: THREE.BufferGeometry[] = [];
  const addBeam = (a: THREE.Vector3, b: THREE.Vector3, w = 0.16, h = 0.2) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 0.05) return;
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const box = new THREE.BoxGeometry(w, h, len);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
    const mat4 = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
    box.applyMatrix4(mat4);
    timberParts.push(box);
  };

  const drop = new THREE.Vector3(0, -0.22, 0);
  // Inner compluvium collar frame (interpensiva)
  addBeam(iNW.clone().add(drop), iNE.clone().add(drop), 0.24, 0.28);
  addBeam(iNE.clone().add(drop), iSE.clone().add(drop), 0.24, 0.28);
  addBeam(iSE.clone().add(drop), iSW.clone().add(drop), 0.24, 0.28);
  addBeam(iSW.clone().add(drop), iNW.clone().add(drop), 0.24, 0.28);

  // 4 Diagonal corner valley/hip beams (colliquiae!)
  addBeam(oNW.clone().add(drop), iNW.clone().add(drop), 0.22, 0.26);
  addBeam(oNE.clone().add(drop), iNE.clone().add(drop), 0.22, 0.26);
  addBeam(oSE.clone().add(drop), iSE.clone().add(drop), 0.22, 0.26);
  addBeam(oSW.clone().add(drop), iSW.clone().add(drop), 0.22, 0.26);

  // Two monumental Vitruvian cross-beams (TRABES) spanning wall-to-wall across the Atrium!
  if (addCrossBeams) {
    const yTrabe = Math.min(yIn, yOut) - 0.34;
    addBeam(new THREE.Vector3(ox0, yTrabe, iz1), new THREE.Vector3(ox1, yTrabe, iz1), 0.36, 0.42);
    addBeam(new THREE.Vector3(ox0, yTrabe, iz0), new THREE.Vector3(ox1, yTrabe, iz0), 0.36, 0.42);
  }

  // Regular sloped rafters spaced cleanly along all 4 sides
  const addRaftersAlong = (a0: THREE.Vector3, a1: THREE.Vector3, b0: THREE.Vector3, b1: THREE.Vector3, count: number) => {
    for (let k = 1; k < count; k++) {
      const f = k / count;
      const pA = new THREE.Vector3().lerpVectors(a0, a1, f).add(drop);
      const pB = new THREE.Vector3().lerpVectors(b0, b1, f).add(drop);
      addBeam(pA, pB, 0.12, 0.16);
    }
  };
  addRaftersAlong(oNW, oNE, iNW, iNE, 6);
  addRaftersAlong(oSE, oSW, iSE, iSW, 6);
  addRaftersAlong(oNE, oSE, iNE, iSE, 7);
  addRaftersAlong(oSW, oNW, iSW, iNW, 7);

  return {
    tilesGeo: mergeSafe(tileParts),
    timberGeo: mergeSafe(timberParts),
  };
}

/**
 * Builds the 5th Vitruvian Atrium Roof: TESTUDINATUM (closed 4-slope hipped roof with NO compluvium + coffered ceiling!)
 */
export function createTestudinateRoofPair(
  ox0: number,
  ox1: number,
  oz0: number,
  oz1: number,
  yEave: number,
  yRidge: number,
): { tilesGeo: THREE.BufferGeometry; timberGeo: THREE.BufferGeometry } {
  const oNW = new THREE.Vector3(ox0, yEave, oz1);
  const oNE = new THREE.Vector3(ox1, yEave, oz1);
  const oSE = new THREE.Vector3(ox1, yEave, oz0);
  const oSW = new THREE.Vector3(ox0, yEave, oz0);
  const rN = new THREE.Vector3((ox0 + ox1) * 0.5, yRidge, oz1 - (ox1 - ox0) * 0.35);
  const rS = new THREE.Vector3((ox0 + ox1) * 0.5, yRidge, oz0 + (ox1 - ox0) * 0.35);

  const tilesParts = [
    createSlopedQuadSlab(oNE, oSE, rS, rN, 0.16),
    createSlopedQuadSlab(oSW, oNW, rN, rS, 0.16),
    createSlopedQuadSlab(oNW, oNE, rN, rN.clone().add(new THREE.Vector3(-0.02, 0, 0)), 0.16),
    createSlopedQuadSlab(oSE, oSW, rS, rS.clone().add(new THREE.Vector3(0.02, 0, 0)), 0.16),
  ];

  // Coffered timber ceiling beams underneath the closed testudinate atrium!
  const timberParts: THREE.BufferGeometry[] = [];
  for (let z = oz0 + 1.1; z < oz1 - 0.6; z += 1.45) {
    const b = new THREE.BoxGeometry(ox1 - ox0, 0.28, 0.24);
    b.translate((ox0 + ox1) * 0.5, yEave - 0.2, z);
    timberParts.push(b);
  }
  const ridge = new THREE.BoxGeometry(0.24, 0.32, rN.z - rS.z);
  ridge.translate((ox0 + ox1) * 0.5, yRidge - 0.24, (rN.z + rS.z) * 0.5);
  timberParts.push(ridge);

  return {
    tilesGeo: mergeSafe(tilesParts),
    timberGeo: mergeSafe(timberParts),
  };
}

/**
 * Builds a single shed (lean-to) roof plane + timber rafters (for street Tabernae, side Cubicula, Tablinum & Rear Wing).
 */
export function createShedRoofPair(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  p3: THREE.Vector3,
  rafterCount = 6,
): { tilesGeo: THREE.BufferGeometry; timberGeo: THREE.BufferGeometry } {
  const tilesGeo = createSlopedQuadSlab(p0, p1, p2, p3, 0.15);
  const timberParts: THREE.BufferGeometry[] = [];
  const drop = new THREE.Vector3(0, -0.2, 0);
  for (let k = 0; k <= rafterCount; k++) {
    const f = k / rafterCount;
    const a = new THREE.Vector3().lerpVectors(p0, p1, f).add(drop);
    const b = new THREE.Vector3().lerpVectors(p3, p2, f).add(drop);
    const dir = new THREE.Vector3().subVectors(b, a);
    const box = new THREE.BoxGeometry(0.13, 0.18, dir.length());
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
    box.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
    timberParts.push(box);
  }
  return { tilesGeo, timberGeo: mergeSafe(timberParts) };
}

/**
 * Builds a sculpted Pompeian Column (molded Attic/Tuscan base + tapered shaft + Tuscan or Corinthian capital).
 */
export function createPompeianColumnGeo(
  height: number,
  radius: number,
  style: 'tuscan' | 'corinthian',
): { shaftGeo: THREE.BufferGeometry; stoneTrimGeo: THREE.BufferGeometry } {
  const baseH = radius * 1.1;
  const capH = style === 'corinthian' ? radius * 2.1 : radius * 1.35;
  const shaftH = Math.max(1.2, height - baseH - capH);

  // Separate shaft so Pompeian red/white stucco UV maps cleanly from base to neck!
  const shaftGeo = new THREE.CylinderGeometry(radius * 0.88, radius, shaftH, 120, 14, false);
  const p=shaftGeo.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),t=p.getY(i)/shaftH+.5;
    const f=Math.max(0,Math.cos(Math.atan2(z,x)*20));
    const s=1+.016*Math.sin(t*Math.PI)-.051*f*THREE.MathUtils.smoothstep(t,.31,.36)*(1-THREE.MathUtils.smoothstep(t,.92,1));
    p.setXYZ(i,x*s,p.getY(i),z*s);
  }
  shaftGeo.computeVertexNormals();
  shaftGeo.translate(0, baseH + shaftH / 2, 0);

  // Stone base + molded capital trim
  const trimParts: THREE.BufferGeometry[] = [];
  const plinth = new THREE.BoxGeometry(radius * 2.7, baseH * 0.45, radius * 2.7);
  plinth.translate(0, baseH * 0.225, 0);
  const torus = new THREE.CylinderGeometry(radius * 1.15, radius * 1.32, baseH * 0.55, 20);
  torus.translate(0, baseH * 0.725, 0);
  trimParts.push(plinth, torus);

  const capY = baseH + shaftH;
  for(const [r,y] of [[1.31,baseH*.5],[1.17,baseH*.89],[.932,capY-.024],[1.12,capY+.072]]) {
    trimParts.push(new THREE.TorusGeometry(radius*r,radius*.082,7,28).rotateX(Math.PI/2).translate(0,y,0));
  }
  if (style === 'tuscan') {
    const ech = new THREE.CylinderGeometry(radius * 1.35, radius * 0.9, capH * 0.65, 20);
    ech.translate(0, capY + capH * 0.325, 0);
    const ab = new THREE.BoxGeometry(radius * 2.8, capH * 0.35, radius * 2.8);
    ab.translate(0, capY + capH * 0.825, 0);
    trimParts.push(ech, ab);
  } else {
    const bell = new THREE.CylinderGeometry(radius * 1.35, radius * 0.9, capH * 0.82, 18);
    bell.translate(0, capY + capH * 0.41, 0);
    trimParts.push(bell);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const leaf = new THREE.SphereGeometry(1,8,7).scale(radius*.31,capH*.29,radius*.154);
      leaf.rotateX(-0.24);
      leaf.rotateY(a);
      leaf.translate(Math.sin(a) * radius * 1.05, capY + capH * 0.35, Math.cos(a) * radius * 1.05);
      trimParts.push(leaf);
    }
    const ab = new THREE.BoxGeometry(radius * 3.0, capH * 0.2, radius * 3.0);
    ab.translate(0, capY + capH * 0.9, 0);
    trimParts.push(ab);
  }

  return { shaftGeo, stoneTrimGeo: mergeSafe(trimParts) };
}

export function pottery() {
  const profile=[[0,0],[.091,0],[.097,.047],[.078,.062],[.121,.158],[.196,.354],[.207,.463],
    [.189,.573],[.153,.609],[.076,.64],[.068,.784],[.097,.811],[.097,.84],[.057,.84],[.047,.791],[.053,.64],[0,.54]];
  const pot=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),32);
  const parts:THREE.BufferGeometry[]=[pot];
  for(const s of [-1,1]) {
    const handle=new THREE.CatmullRomCurve3([[.063,.764],[.163,.742],[.181,.689],[.162,.579]]
      .map(([r,y])=>new THREE.Vector3(s*r,y,0)));
    parts.push(new THREE.TubeGeometry(handle,16,.018,8));
  }
  return mergeSafe(parts);
}

export function cypressCrown() {
  const parts:THREE.BufferGeometry[]=[];
  for(let i=0;i<97;i++) {
    const f=i/96, a=i*2.39996;
    const r=(.18+.158*Math.sin(f*Math.PI))*(1-f**3);
    const branch=new THREE.IcosahedronGeometry(1,1);
    branch.scale(.146-.069*f,.297-.134*f,.167-.103*f);
    branch.rotateX(.4-.325*f).rotateY(a).translate(Math.sin(a)*r,-1.05+f*2.31,Math.cos(a)*r);
    parts.push(branch);
  }
  return mergeSafe(parts);
}

/**
 * Builds the Vaulted Subterranean Rainwater Cistern directly beneath the Atrium Impluvium
 * (barrel vault + waterproof basin + vertical well shaft rising to the marble Puteal!).
 */
export function createSubterraneanCisternGeo(cx: number, cz: number): {
  cisternShellGeo: THREE.BufferGeometry;
  cisternWaterGeo: THREE.BufferGeometry;
} {
  const w = 3.2;
  const l = 4.4;
  const hWall = 1.65;
  const rVault = w / 2; // 1.6 m; outer crown = yBot + 1.65 + 1.95 = yBot + 3.60 m -> at yBot=-3.90, crown = -0.30 m (cleanly below impluvium floor!)
  const yBot = -3.90;

  // Hollow cross-section extruded along Z so when sliced in Longitudinal Section (X=0) the interior vault is visible!
  const outer = new THREE.Shape();
  outer.moveTo(-w / 2 - 0.35, 0);
  outer.lineTo(w / 2 + 0.35, 0);
  outer.lineTo(w / 2 + 0.35, hWall);
  outer.absarc(0, hWall, rVault + 0.35, 0, Math.PI, false);
  outer.lineTo(-w / 2 - 0.35, 0);
  outer.closePath();

  const inner = new THREE.Path();
  inner.moveTo(-w / 2, 0.32);
  inner.lineTo(w / 2, 0.32);
  inner.lineTo(w / 2, hWall);
  inner.absarc(0, hWall, rVault, 0, Math.PI, false);
  inner.lineTo(-w / 2, 0.32);
  inner.closePath();
  outer.holes.push(inner);

  const vaultGeo = new THREE.ExtrudeGeometry(outer, { depth: l, bevelEnabled: false, curveSegments: 20 });
  vaultGeo.translate(cx, yBot, cz - l / 2);

  // Front & back end-cap walls closing the cistern ends
  const endParts: THREE.BufferGeometry[] = [vaultGeo];
  [-l / 2 - 0.16, l / 2 + 0.16].forEach((ez) => {
    const cap = new THREE.BoxGeometry(w + 0.7, hWall + rVault, 0.32);
    cap.translate(cx, yBot + (hWall + rVault) / 2, cz + ez);
    endParts.push(cap);
  });

  // Vertical stone well-shaft connecting cistern up to the marble Puteal at Z = +4.1 m!
  const shaft = new THREE.CylinderGeometry(0.42, 0.42, 2.8, 16, 1, true);
  shaft.translate(cx, -1.4, cz - 2.35);
  endParts.push(shaft);

  // Stored cool rainwater volume resting inside the lower cistern!
  const waterGeo = new THREE.BoxGeometry(w - 0.08, 1.35, l - 0.1);
  waterGeo.translate(cx, yBot + 0.32 + 0.675, cz);

  return {
    cisternShellGeo: mergeSafe(endParts),
    cisternWaterGeo: waterGeo,
  };
}
