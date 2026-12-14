import * as THREE from 'three';
import { mergeSafe } from './colosseumGeometry';

/**
 * 1:1 Archaeological Geometry Builders for the Imperial Baths of Caracalla (AD 212–216).
 * Matches the official ETSA plan (`caracalla-plan-etsa.jpg`) & Frigidarium plate (`caracalla-frigidarium-etsa.jpg`).
 *
 * Coordinate Convention (1 unit = 1 meter):
 *  - Origin (0,0,0) = center of central bathing block at main bathing floor level.
 *  - X Axis (East-West): -107 m (West Palaestra) -> +107 m (East Palaestra), total 214 m.
 *  - Z Axis (North-South): -54 m (North Natatio) -> +64 m (South projecting Caldarium Rotunda).
 *  - Subterranean Hypocaust & Service Tunnels: y = -5.2 m -> 0.0 m.
 */

export const CAR_SURVEY = {
  blockW: 214.0,
  blockD: 110.0,
  // Central N–S Thermal Axis
  natatioZ: -40.0,
  natatioW: 50.0,
  natatioD: 20.0,
  frigZ: -10.0,
  frigBayW: 19.2,      // 3 bays × 19.2 m = 57.6 m!
  frigBayD: 24.0,
  frigSpringY: 22.0,
  frigRiseY: 14.5,     // Vault crown at y = 36.5 m (outer roof ≈ 38.5 m!)
  tepidZ: 15.0,
  tepidW: 22.0,
  tepidD: 18.0,
  caldZ: 44.5,
  caldRIn: 17.5,       // Ø 35.0 m!
  caldROut: 21.0,
  caldSpringY: 22.0,
  caldApexY: 38.5,
  // Subterranean Hypocaust Level
  hypoFloorY: -2.4,
  serviceFloorY: -5.2,
  // Symmetrical Palaestrae Wings
  palaestraX: 76.0,
  palaestraW: 34.0,
  palaestraD: 54.0,
};

/**
 * Builds a TRUE mathematically intersecting 3D Roman Groin Vault (Bóveda de Arista)!
 * Surface equation: h(u, v) = crownRise * sqrt(1 - min(|u|, |v|)^2) over (u, v) in [-1, 1]^2.
 * Produces crisp diagonal X-arrises meeting cleanly on the 4 corner piers with semicircular open arches on all 4 sides!
 */
export function createGroinVaultBayGeo(
  wX: number,
  dZ: number,
  crownRise: number,
  thickness = 1.15,
  segs = 20,
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uvs: number[] = [];

  const evalH = (u: number, v: number) => {
    const m = Math.min(Math.abs(u), Math.abs(v));
    return crownRise * Math.sqrt(Math.max(0, 1 - m * m));
  };

  const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ua: number, va: number, ub: number, vb: number, uc: number, vc: number) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uvs.push(ua, va, ub, vb, uc, vc);
  };

  const hw = wX / 2;
  const hd = dZ / 2;

  for (let i = 0; i < segs; i++) {
    const u0 = -1 + (2 * i) / segs;
    const u1 = -1 + (2 * (i + 1)) / segs;
    for (let j = 0; j < segs; j++) {
      const v0 = -1 + (2 * j) / segs;
      const v1 = -1 + (2 * (j + 1)) / segs;

      const x0 = u0 * hw, x1 = u1 * hw;
      const z0 = v0 * hd, z1 = v1 * hd;

      const h00 = evalH(u0, v0);
      const h10 = evalH(u1, v0);
      const h11 = evalH(u1, v1);
      const h01 = evalH(u0, v1);

      const tu0 = (u0 + 1) * 0.5, tu1 = (u1 + 1) * 0.5;
      const tv0 = (v0 + 1) * 0.5, tv1 = (v1 + 1) * 0.5;

      // Inner Intrados (facing down into the Frigidarium hall!)
      const i00 = new THREE.Vector3(x0, h00, z0);
      const i10 = new THREE.Vector3(x1, h10, z0);
      const i11 = new THREE.Vector3(x1, h11, z1);
      const i01 = new THREE.Vector3(x0, h01, z1);
      pushTri(i00, i10, i11, tu0, tv0, tu1, tv0, tu1, tv1);
      pushTri(i00, i11, i01, tu0, tv0, tu1, tv1, tu0, tv1);

      // Outer Extrados (slightly thicker concrete shell rising over the vault!)
      const o00 = new THREE.Vector3(x0, h00 + thickness, z0);
      const o10 = new THREE.Vector3(x1, h10 + thickness, z0);
      const o11 = new THREE.Vector3(x1, h11 + thickness, z1);
      const o01 = new THREE.Vector3(x0, h01 + thickness, z1);
      pushTri(o00, o11, o10, tu0, tv0, tu1, tv1, tu1, tv0);
      pushTri(o00, o01, o11, tu0, tv0, tu0, tv1, tu1, tv1);
    }
  }

  // Close the 4 semicircular perimeter arch rims cleanly
  for (let k = 0; k < segs; k++) {
    const t0 = -1 + (2 * k) / segs;
    const t1 = -1 + (2 * (k + 1)) / segs;
    // South (+hd) & North (-hd) arch rims
    [-1, 1].forEach((sz) => {
      const z = sz * hd;
      const a0 = new THREE.Vector3(t0 * hw, evalH(t0, sz), z);
      const a1 = new THREE.Vector3(t1 * hw, evalH(t1, sz), z);
      const b0 = new THREE.Vector3(t0 * hw, evalH(t0, sz) + thickness, z);
      const b1 = new THREE.Vector3(t1 * hw, evalH(t1, sz) + thickness, z);
      if (sz > 0) {
        pushTri(a0, a1, b1, 0, 0, 1, 0, 1, 1);
        pushTri(a0, b1, b0, 0, 0, 1, 1, 0, 1);
      } else {
        pushTri(a0, b1, a1, 0, 0, 1, 1, 1, 0);
        pushTri(a0, b0, b1, 0, 0, 0, 1, 1, 1);
      }
    });
    // East (+hw) & West (-hw) arch rims
    [-1, 1].forEach((sx) => {
      const x = sx * hw;
      const a0 = new THREE.Vector3(x, evalH(sx, t0), t0 * hd);
      const a1 = new THREE.Vector3(x, evalH(sx, t1), t1 * hd);
      const b0 = new THREE.Vector3(x, evalH(sx, t0) + thickness, t0 * hd);
      const b1 = new THREE.Vector3(x, evalH(sx, t1) + thickness, t1 * hd);
      if (sx > 0) {
        pushTri(a0, b1, a1, 0, 0, 1, 1, 1, 0);
        pushTri(a0, b0, b1, 0, 0, 0, 1, 1, 1);
      } else {
        pushTri(a0, a1, b1, 0, 0, 1, 0, 1, 1);
        pushTri(a0, b1, b0, 0, 0, 1, 1, 0, 1);
      }
    });
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an Authentic Hemispherical Caldarium Concrete Dome Sector (with stepped Pantheon-like outer rings & central oculus!)
 * Supports splitting cleanly into West Half vs. East Cutaway Half for `thermalCutaway`!
 */
export function createCaldariumDomeSectorGeo(
  rIn: number,
  rOut: number,
  ySpring: number,
  phiStart: number,
  phiLen: number,
  segsPhi = 28,
): THREE.BufferGeometry {
  const oculusR = 3.2;
  const maxTheta = Math.acos(oculusR / rIn); // stops cleanly at oculus rim
  const segsTheta = 16;

  // Build 2D cross-section profile of dome shell (inner sphere -> oculus rim -> stepped Roman exterior!)
  const prof: THREE.Vector2[] = [];
  // Inner semicircular intrados from springing (theta = 0) up to oculus (theta = maxTheta)
  for (let i = 0; i <= segsTheta; i++) {
    const th = (i / segsTheta) * maxTheta;
    prof.push(new THREE.Vector2(rIn * Math.cos(th), ySpring + rIn * Math.sin(th)));
  }
  // Oculus collar thickness
  const topY = ySpring + rIn * Math.sin(maxTheta);
  prof.push(new THREE.Vector2(oculusR + 0.9, topY + 0.95));
  // Smooth outer extrados down to stepped Roman compression rings
  for (let i = segsTheta - 1; i >= 5; i--) {
    const th = (i / segsTheta) * maxTheta;
    const thick = 1.25 + (1 - i / segsTheta) * 1.4;
    prof.push(new THREE.Vector2((rIn + thick) * Math.cos(th), ySpring + (rIn + thick) * Math.sin(th)));
  }
  // 3 Roman stepped buttress compression rings (like the Pantheon!)
  prof.push(new THREE.Vector2(rOut - 1.2, ySpring + 8.6));
  prof.push(new THREE.Vector2(rOut - 0.8, ySpring + 6.4));
  prof.push(new THREE.Vector2(rOut - 0.4, ySpring + 4.0));
  prof.push(new THREE.Vector2(rOut, ySpring + 2.2));
  prof.push(new THREE.Vector2(rOut, ySpring));
  prof.push(new THREE.Vector2(rIn, ySpring));

  const lathe = new THREE.LatheGeometry(prof, segsPhi, phiStart, phiLen);
  return lathe;
}

/**
 * Builds an Iconic Roman Thermal / Diocletian Semicircular Clerestory Window
 * (triple-mullioned arched stone surround + translucent glazed pane!)
 */
export function createThermalWindowParts(span: number, height: number, depth = 1.0): {
  frameGeo: THREE.BufferGeometry;
  glassGeo: THREE.BufferGeometry;
} {
  const r = span / 2;
  const fParts: THREE.BufferGeometry[] = [];
  // Sill bar
  const sill = new THREE.BoxGeometry(span + 0.6, 0.55, depth + 0.25);
  sill.translate(0, 0.275, 0);
  fParts.push(sill);
  // Twin iconic vertical Diocletian mullions dividing the lunette into 3 lights!
  [-span * 0.19, span * 0.19].forEach((mx) => {
    const hAtM = Math.sqrt(Math.max(0.5, r * r - mx * mx)) * (height / r);
    const mul = new THREE.BoxGeometry(0.52, hAtM, depth * 0.72);
    mul.translate(mx, hAtM / 2 + 0.2, 0);
    fParts.push(mul);
  });
  // Horizontal transom bar
  const trans = new THREE.BoxGeometry(span * 0.92, 0.32, depth * 0.55);
  trans.translate(0, height * 0.48, 0);
  fParts.push(trans);

  // Semicircular glass lunette
  const sh = new THREE.Shape();
  sh.moveTo(-r, 0.3);
  sh.absarc(0, 0.3, r, Math.PI, 0, true);
  sh.closePath();
  const glassGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: false, curveSegments: 22 });
  glassGeo.scale(1, height / r, 1);
  glassGeo.translate(0, 0, -0.09);

  return { frameGeo: mergeSafe(fParts), glassGeo };
}

/**
 * Builds one of the 8 Colossal Egyptian Granite Corinthian Columns of the Frigidarium (H = 14.5 m!)
 * with molded marble plinth/base, monolithic granite shaft, carved Corinthian capital & BOLD ressauted marble entablature!
 */
export function createFrigidariumColumnParts(shaftH = 11.4, radius = 0.84): {
  shaftGeo: THREE.BufferGeometry;
  marbleTrimGeo: THREE.BufferGeometry;
} {
  const baseH = 2.0; // High pedestal + Attic base
  const capH = 1.65;
  const entH = 2.15;

  const shaftGeo = new THREE.CylinderGeometry(radius * 0.88, radius, shaftH, 20);
  shaftGeo.translate(0, baseH + shaftH / 2, 0);

  const trimParts: THREE.BufferGeometry[] = [];
  // High molded marble pedestal + Attic torus base
  const ped = new THREE.BoxGeometry(radius * 3.0, 1.35, radius * 3.0);
  ped.translate(0, 0.675, 0);
  const bPlinth = new THREE.BoxGeometry(radius * 2.65, 0.3, radius * 2.65);
  bPlinth.translate(0, 1.5, 0);
  const torus = new THREE.CylinderGeometry(radius * 1.15, radius * 1.24, 0.38, 20);
  torus.translate(0, 1.84, 0);
  trimParts.push(ped, bPlinth, torus);

  // Sculpted Corinthian acanthus bell capital
  const yCap = baseH + shaftH;
  const bell = new THREE.CylinderGeometry(radius * 1.36, radius * 0.9, capH * 0.82, 16);
  bell.translate(0, yCap + capH * 0.41, 0);
  const ab = new THREE.BoxGeometry(radius * 2.7, capH * 0.24, radius * 2.7);
  ab.translate(0, yCap + capH * 0.9, 0);
  trimParts.push(bell, ab);

  // Iconic Projecting Ressauted Imperial Entablature Block (matching caracalla-frigidarium-etsa.jpg!)
  const yEnt = yCap + capH;
  const architrave = new THREE.BoxGeometry(radius * 2.85, entH * 0.38, radius * 3.5);
  architrave.translate(0, yEnt + entH * 0.19, 0);
  const frieze = new THREE.BoxGeometry(radius * 2.75, entH * 0.32, radius * 3.4);
  frieze.translate(0, yEnt + entH * 0.54, 0);
  const cornice = new THREE.BoxGeometry(radius * 3.45, entH * 0.32, radius * 4.1);
  cornice.translate(0, yEnt + entH * 0.85, 0);
  trimParts.push(architrave, frieze, cornice);

  return { shaftGeo, marbleTrimGeo: mergeSafe(trimParts) };
}
