import * as THREE from 'three';
import { mergeSafe } from './colosseumGeometry';
import { carvedFigure, palmette } from './classicalCarving';

/**
 * 1:1 Archaeological Geometry Builders for the Parthenon of Athens (447–432 BC).
 * Grounded in F.C. Penrose (1851/1888) & Manolis Korres / YSMA Acropolis surveys.
 *
 * Coordinate Convention (1 unit = 1 meter):
 *  - Origin (0,0,0) = geometric center of the Parthenon at Euthynteria datum (y = 0).
 *  - Long Axis = X: West (-34.75 m, Opisthodomos/Treasury) -> East (+34.75 m, Pronaos/Naos).
 *  - Short Axis = Z: North (-15.44 m) -> South (+15.44 m).
 *  - Stylobate: 69.50 × 30.88 m (exact canonical 9 : 4 ratio!).
 */

export const PAR_SURVEY = {
  styloL: 69.50,
  styloW: 30.88,
  halfL: 34.75,
  halfW: 15.44,
  stepH: 0.52,
  stepTread: 0.72,
  krepisH: 1.56,         // 3 marble steps -> top of stylobate at y = 1.56 m
  colH: 10.43,           // Outer Doric column height -> top at y = 11.99 m
  colRBot: 0.952,        // Ø 1.905 m standard
  colRCorner: 0.974,     // Ø 1.948 m thickened corner shafts (+4.3 cm)
  colRTop: 0.74,
  stdBay: 4.296,         // Canonical standard axial intercolumniation
  cornerBay: 3.68,       // Contracted corner bay (-61 cm triglyph conflict resolution!)
  archH: 1.35,           // Architrave height (y = 11.99 -> 13.34 m)
  friezeH: 1.34,         // Doric frieze height (y = 13.34 -> 14.68 m)
  corniceH: 0.60,        // Geison cornice height (y = 14.68 -> 15.28 m)
  entabBaseY: 11.99,
  entabTopY: 15.28,
  pedApexH: 3.92,        // Gable rise to apex -> ridge at y = 19.20 m (pitch ~13.3°)
  cellaFloorY: 2.28,     // Raised 2 marble steps above stylobate
  cellaHalfL: 28.6,
  cellaHalfW: 10.85,
  // Real Penrose optical refinements (at scale = 1.0)
  camberX: 0.11,         // +11.0 cm along 69.50 m flanks
  camberZ: 0.06,         // +6.0 cm along 30.88 m fronts
  inwardTilt: 0.065,     // 6.5 cm inward shift over 10.43 m column height
  entasisAmp: 0.0175,    // +1.75 cm convex swelling at ~38% height
};

/** Computes the exact 17 X-axis and 8 Z-axis column centerlines with canonical corner contraction! */
export function getPeristyleGridAxes(): { xs: number[]; zs: number[] } {
  const { stdBay, cornerBay } = PAR_SURVEY;
  // 17 columns along X: cornerBay + 14*stdBay + cornerBay = 67.504 m -> half = 33.752 m
  const xs: number[] = [];
  const totalX = 2 * cornerBay + 14 * stdBay;
  let cur = -totalX / 2;
  xs.push(cur);
  cur += cornerBay;
  xs.push(cur);
  for (let i = 0; i < 14; i++) {
    cur += stdBay;
    xs.push(cur);
  }
  cur += cornerBay;
  xs.push(cur);

  // 8 columns along Z: cornerBay + 5*stdBay + cornerBay = 28.840 m -> half = 14.420 m
  const zs: number[] = [];
  const totalZ = 2 * cornerBay + 5 * stdBay;
  cur = -totalZ / 2;
  zs.push(cur);
  cur += cornerBay;
  zs.push(cur);
  for (let i = 0; i < 5; i++) {
    cur += stdBay;
    zs.push(cur);
  }
  cur += cornerBay;
  zs.push(cur);

  return { xs, zs };
}

/** Exact Penrose Parabolic Optical Curvature lift dy(x, z) scaled by `opticalScale` (0..10)! */
export function evalOpticalLift(x: number, z: number, opticalScale: number): number {
  const nx = Math.min(1.08, Math.abs(x) / PAR_SURVEY.halfL);
  const nz = Math.min(1.08, Math.abs(z) / PAR_SURVEY.halfW);
  const rx = Math.max(0, 1 - nx * nx);
  const rz = Math.max(0, 1 - nz * nz);
  return opticalScale * (PAR_SURVEY.camberX * rx + PAR_SURVEY.camberZ * rz);
}

/**
 * Warps a geometry's Y vertices in-place from its cached `basePos` array using Penrose optical curvature!
 * Allows live 60fps morphing of the Krepis, Stylobate, Entablature, Pediments, and Roof!
 */
export function deformGeoOptical(
  geo: THREE.BufferGeometry,
  basePos: Float32Array,
  opticalScale: number,
  worldOffset = { x: 0, z: 0 },
) {
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const arr = posAttr.array as Float32Array;
  for (let i = 0; i < arr.length; i += 3) {
    const bx = basePos[i];
    const by = basePos[i + 1];
    const bz = basePos[i + 2];
    arr[i] = bx;
    arr[i + 1] = by + evalOpticalLift(bx + worldOffset.x, bz + worldOffset.z, opticalScale);
    arr[i + 2] = bz;
  }
  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
}

/**
 * Builds an authentic Greek Doric Column with 20 sharp-arrised concave flutes,
 * subtle convex Entasis, necking rings (hypotrachelion), taut classical Echinus, and square Abacus!
 */
export function createDoricColumnGeo(
  height: number,
  rBot: number,
  rTop: number,
  flutes = 20,
  entasisExtra = 0.0175,
): THREE.BufferGeometry {
  const capH = rBot * 0.92;
  const abacusH = capH * 0.44;
  const echinusH = capH * 0.56;
  const shaftH = height - capH;

  // 1) Fluted Doric Shaft with 20 concave sharp-arrised channels & live convex entasis!
  const segV = 22;
  const ptsPerFlute = 7;
  const segR = flutes * ptsPerFlute;
  const fluteDepth = rBot * 0.044;

  const pos: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const t = iv / segV;
    const y = t * shaftH;
    // Classical taper + parabolic convex entasis peaking around t = 0.38
    const entasis = Math.sin(Math.pow(t, 0.85) * Math.PI) * entasisExtra;
    const rMean = rBot + (rTop - rBot) * t + entasis;

    for (let ir = 0; ir <= segR; ir++) {
      const ang = (ir / segR) * Math.PI * 2;
      const flutePhase = (ir % ptsPerFlute) / ptsPerFlute; // 0 = sharp arris, 0.5 = deep concave channel
      const groove = Math.sqrt(Math.max(0, 1 - (2 * flutePhase - 1) ** 2)) * fluteDepth * (1 - 0.15 * t);
      const r = rMean - groove;
      pos.push(Math.cos(ang) * r, y, Math.sin(ang) * r);
      uvs.push((ir / segR) * 3, t);
    }
  }

  const stride = segR + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let ir = 0; ir < segR; ir++) {
      const a = iv * stride + ir;
      const b = a + 1;
      const c = (iv + 1) * stride + ir;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const shaftGeo = new THREE.BufferGeometry();
  shaftGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  shaftGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  shaftGeo.setIndex(indices);
  shaftGeo.computeVertexNormals();

  // 2) Taut Classical Doric Echinus (hyperbolic flare + 3 annulets necking rings!)
  const echPts = [
    [.938,-.042],[1.01,-.039],[1.01,.003],[1.045,.019],[1.045,.056],[1.021,.067],
    [1.065,.082],[1.065,.115],[1.044,.125],[1.091,.143],[1.091,.178],[1.062,.193],
    [1.113,.211],[1.113,.246],[1.092,.261],[1.197,.456],[1.289,.626],[1.35,.76],
    [1.383,.867],[1.39,.936],[1.385,.974],[1.36,1],[.001,1],
  ].map(([x,y])=>new THREE.Vector2(rTop*x,echinusH*y));
  const echinusGeo = new THREE.LatheGeometry(echPts, 64);
  echinusGeo.translate(0, shaftH, 0);

  // 3) Square Doric Abacus Slab
  const abW = rBot * 2.14;
  const abacusGeo = new THREE.BoxGeometry(abW, abacusH, abW);
  abacusGeo.translate(0, shaftH + echinusH + abacusH / 2, 0);

  return mergeSafe([shaftGeo, echinusGeo, abacusGeo]);
}

/**
 * Builds a slender Classical Ionic Column for the West Treasury Chamber ("The Parthenon" proper!)
 * featuring a molded Attic base (torus-scotia-torus), 24-flute shaft, and twin carved spiral volutes!
 */
export function createIonicTreasuryColumnGeo(height: number, rBot: number): THREE.BufferGeometry {
  const baseH = rBot * 0.92;
  const capH = rBot * 1.05;
  const rTop = rBot * 0.84;
  const shaftH = height - baseH - capH;
  const parts: THREE.BufferGeometry[] = [];

  // Molded Attic Ionic Base (plinth + lower torus + scotia + upper torus)
  const plinth = new THREE.BoxGeometry(rBot * 2.75, baseH * 0.32, rBot * 2.75);
  plinth.translate(0, baseH * 0.16, 0);
  parts.push(plinth);

  const basePts = [
    new THREE.Vector2(rBot * 1.34, baseH * 0.32),
    new THREE.Vector2(rBot * 1.38, baseH * 0.46),
    new THREE.Vector2(rBot * 1.12, baseH * 0.64),
    new THREE.Vector2(rBot * 1.24, baseH * 0.82),
    new THREE.Vector2(rBot * 1.02, baseH),
  ];
  parts.push(new THREE.LatheGeometry(basePts, 24));

  // Slender 24-flute shaft
  const shaft = new THREE.CylinderGeometry(rTop, rBot, shaftH, 24*7, 5);
  const p = shaft.attributes.position;
  for(let i=0;i<p.count;i++) {
    const a = Math.atan2(p.getX(i),p.getZ(i));
    const r = 1-.053*Math.sqrt(Math.max(0,Math.cos(24*a)*.57+.43));
    p.setXYZ(i,p.getX(i)*r,p.getY(i),p.getZ(i)*r);
  }
  shaft.computeVertexNormals();
  shaft.translate(0, baseH + shaftH / 2, 0);
  parts.push(shaft);

  // Echinus cushion + Twin Sculpted Ionic Spiral Volutes (bolsters oriented along Z & X)
  const ech = new THREE.CylinderGeometry(rTop * 1.24, rTop * 1.02, capH * 0.48, 20);
  ech.translate(0, baseH + shaftH + capH * 0.24, 0);
  parts.push(ech);

  const volR = rTop * 0.52;
  [-1, 1].forEach((side) => {
    const vol = new THREE.CylinderGeometry(volR, volR, rTop * 2.05, 18);
    vol.rotateX(Math.PI / 2);
    vol.translate(side * rTop * 1.18, baseH + shaftH + capH * 0.42, 0);
    parts.push(vol);
    for (const face of [-1,1]) {
      const pts = Array.from({length:45},(_,i)=>{
        const t=i/44, a=t*Math.PI*4.5;
        return new THREE.Vector3(side * (rTop*1.18 + Math.sin(a)*volR*(1-t)),
          baseH+shaftH+capH*.42+Math.cos(a)*volR*(1-t),face*rTop*1.047);
      });
      parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),44,rTop*.05,6));
    }
  });

  const cushion = new THREE.BoxGeometry(rTop * 2.55, capH * 0.34, rTop * 2.05);
  cushion.translate(0, baseH + shaftH + capH * 0.56, 0);
  parts.push(cushion);

  const ab = new THREE.BoxGeometry(rTop * 2.3, capH * 0.24, rTop * 2.3);
  ab.translate(0, baseH + shaftH + capH * 0.88, 0);
  parts.push(ab);

  return mergeSafe(parts);
}

/**
 * Builds a single crisp Doric Triglyph block (3 vertical flat fillets + 2 V-grooved glyphs + upper cap band)!
 */
export function createTriglyphGeo(width: number, height: number, depth: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Backing plate
  const back = new THREE.BoxGeometry(width, height, depth * 0.45);
  parts.push(back);
  // 3 protruding vertical glyph bars (femora)
  const barW = width * 0.22;
  [-width * 0.36, 0, width * 0.36].forEach((bx) => {
    const bar = new THREE.BoxGeometry(barW, height * 0.88, depth * 0.65);
    bar.translate(bx, -height * 0.04, depth * 0.35);
    parts.push(bar);
  });
  // Horizontal crowning fascia cap
  const cap = new THREE.BoxGeometry(width * 1.02, height * 0.14, depth * 0.72);
  cap.translate(0, height * 0.43, depth * 0.34);
  parts.push(cap);
  return mergeSafe(parts);
}

/**
 * Builds a subdivided rectangular horizontal ring beam (for curved stylobate steps, architrave, frieze backing, cornice)
 * so every meter deforms smoothly under live Penrose optical curvature!
 */
export function createSubdividedSlab(
  widthX: number,
  heightY: number,
  depthZ: number,
  segsX = 36,
  segsZ = 18,
): THREE.BufferGeometry {
  return new THREE.BoxGeometry(widthX, heightY, depthZ, segsX, 1, segsZ);
}

/**
 * Builds a subdivided triangular Greek Pediment Tympanum + Raking Cornice Geison facing ±X!
 */
export function createPedimentGableParts(
  spanZ: number,
  apexH: number,
  thicknessX: number,
): {
  tympanumGeo: THREE.BufferGeometry;
  rakingCorniceGeo: THREE.BufferGeometry;
  acroteriaGeo: THREE.BufferGeometry;
} {
  const halfZ = spanZ / 2;
  // Subdivided tympanum triangle (16 horizontal slices so base curves smoothly with optical camber!)
  const slices = 16;
  const pos: number[] = [];
  const uvs: number[] = [];
  const xF = thicknessX / 2;
  const xB = -thicknessX / 2;

  const pushQuad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u0: number, u1: number) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uvs.push(u0, 0, u1, 0, u1, 1);
    pos.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
    uvs.push(u0, 0, u1, 1, u0, 1);
  };

  for (let i = 0; i < slices; i++) {
    const z0 = -halfZ + (spanZ * i) / slices;
    const z1 = -halfZ + (spanZ * (i + 1)) / slices;
    const h0 = apexH * (1 - Math.abs(z0) / halfZ);
    const h1 = apexH * (1 - Math.abs(z1) / halfZ);
    const u0 = i / slices;
    const u1 = (i + 1) / slices;
    // Front (+X) face
    pushQuad(
      new THREE.Vector3(xF, 0, z0),
      new THREE.Vector3(xF, 0, z1),
      new THREE.Vector3(xF, h1, z1),
      new THREE.Vector3(xF, h0, z0),
      u0, u1,
    );
    // Back (-X) face
    pushQuad(
      new THREE.Vector3(xB, 0, z1),
      new THREE.Vector3(xB, 0, z0),
      new THREE.Vector3(xB, h0, z0),
      new THREE.Vector3(xB, h1, z1),
      u1, u0,
    );
  }
  const tympanumGeo = new THREE.BufferGeometry();
  tympanumGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  tympanumGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  tympanumGeo.computeVertexNormals();

  // Raking Cornice (Geison + Sima) sloping cleanly along both sides of the gable
  const slopeLen = Math.hypot(halfZ + 0.55, apexH + 0.14);
  const slopeAng = Math.atan2(apexH, halfZ);
  const rakeParts: THREE.BufferGeometry[] = [];
  [-1, 1].forEach((side) => {
    for (const [w,h,y] of [[.81,.083,.01],[.99,.11,.099],[.95,.067,.185],[1.12,.232,.331],[1.24,.104,.493],[1.33,.089,.58]]) {
      const beam = new THREE.BoxGeometry(thicknessX+w,h,slopeLen,2,1,16);
      beam.rotateX(side * slopeAng);
      beam.translate(0, apexH * .5 + y, side * (halfZ * .5 + .15));
      rakeParts.push(beam);
    }
  });
  const rakingCorniceGeo = mergeSafe(rakeParts);

  // Floral Apex & Corner Acroteria ornaments
  const acrParts: THREE.BufferGeometry[] = [];
  const apexPlinth = new THREE.BoxGeometry(0.9, 0.55, 1.3);
  apexPlinth.translate(0, apexH + 0.82, 0);
  const apexPalmette = palmette(1.76).rotateY(Math.PI/2);
  apexPalmette.translate(0, apexH + 1.055, 0);
  acrParts.push(apexPlinth, apexPalmette);
  [-1, 1].forEach((s) => {
    const cAcr = carvedFigure(1.48,1).rotateY(s>0?.2:Math.PI-.2);
    cAcr.translate(0, .56, s * (halfZ + 0.285));
    for(const dir of [-1,1]){
      const wing=new THREE.SphereGeometry(1,8,7).scale(.095,.417,.093);
      wing.rotateZ(.542*dir).translate(dir*.216,1.846,s*(halfZ+.13));
      acrParts.push(wing);
    }
    acrParts.push(cAcr);
  });
  const acroteriaGeo = mergeSafe(acrParts);

  return { tympanumGeo, rakingCorniceGeo, acroteriaGeo };
}

/**
 * Builds Phidias's Colossal Chryselephantine Statue of ATHENA PARTHENOS (H ≈ 11.5 m total with pedestal!)
 * — Gold peplos drapery, ivory head/arms, triple-crested helmet, extended winged Nike supported by a small column,
 * golden round shield & coiled sacred serpent Erichthonios!
 */
export function createAthenaParthenosParts(): {
  goldGeo: THREE.BufferGeometry;
  ivoryGeo: THREE.BufferGeometry;
  pedestalGeo: THREE.BufferGeometry;
} {
  // Stepped marble cult pedestal (4.1 × 1.45 × 7.8 m)
  const pedParts: THREE.BufferGeometry[] = [];
  const p1 = new THREE.BoxGeometry(4.2, 0.38, 7.8);
  p1.translate(0, 0.19, 0);
  const p2 = new THREE.BoxGeometry(3.6, 1.08, 6.8);
  p2.translate(0, 0.92, 0);
  const pCap = new THREE.BoxGeometry(3.9, 0.22, 7.2);
  pCap.translate(0, 1.54, 0);
  pedParts.push(p1, p2, pCap);
  const pedestalGeo = mergeSafe(pedParts);

  const yBase = 1.65;
  const goldParts: THREE.BufferGeometry[] = [];
  const ivoryParts: THREE.BufferGeometry[] = [];

  // Towering fluted gold peplos drapery body (Lathe silhouette, H = 7.2 m)
  const bodyPts = [
    new THREE.Vector2(1.42, 0),
    new THREE.Vector2(1.25, 1.4),
    new THREE.Vector2(1.12, 3.4),
    new THREE.Vector2(0.95, 4.9), // belted waist
    new THREE.Vector2(1.22, 6.0), // golden aegis chest
    new THREE.Vector2(1.36, 6.9), // shoulders
    new THREE.Vector2(0.55, 7.2), // collar
  ];
  const body = new THREE.LatheGeometry(bodyPts, 112);
  const p=body.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getX(i),p.getZ(i)), t=p.getY(i)/7.2;
    const r=1-.049*Math.cos(23*a+2.2*t)-.018*Math.cos(41*a-1.6*t);
    p.setXYZ(i,p.getX(i)*r,p.getY(i)+.079*Math.sin(3*a)*Math.sin(Math.PI*t),p.getZ(i)*r);
  }
  body.computeVertexNormals();
  body.scale(0.82, 1, 1.05);
  body.translate(0, yBase, 0);
  goldParts.push(body);

  // Triple-crested sculpted golden Attic helmet crowning head snugly (y = 9.7 -> 11.15 m!)
  const helmBowl = new THREE.SphereGeometry(0.64, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
  helmBowl.translate(0, yBase + 8.15, 0);
  const crestC = new THREE.CylinderGeometry(0.55, 0.42, 0.22, 14, 1, false, 0, Math.PI);
  crestC.rotateX(Math.PI / 2);
  crestC.translate(-0.08, yBase + 8.75, 0);
  const crestL = new THREE.CylinderGeometry(0.42, 0.34, 0.16, 12, 1, false, 0, Math.PI);
  crestL.rotateX(Math.PI / 2);
  crestL.translate(-0.08, yBase + 8.65, -0.38);
  const crestR = new THREE.CylinderGeometry(0.42, 0.34, 0.16, 12, 1, false, 0, Math.PI);
  crestR.rotateX(Math.PI / 2);
  crestR.translate(-0.08, yBase + 8.65, 0.38);
  goldParts.push(helmBowl, crestC, crestL, crestR);

  // Iconic Round Golden Shield resting on left side (-Z? Wait: facing +X East -> left hand is -Z, right hand is +Z!)
  const shield = new THREE.CylinderGeometry(2.15, 2.15, 0.28, 28);
  shield.rotateX(Math.PI / 2);
  shield.translate(0.15, yBase + 2.2, -1.85);
  goldParts.push(shield);

  // Spear leaning along Athena's left shoulder (-Z)
  const spear = new THREE.CylinderGeometry(0.06, 0.07, 10.6, 10);
  spear.rotateZ(0.08);
  spear.translate(0.2, yBase + 5.3, -1.45);
  goldParts.push(spear);

  // Extended right hand (+Z, +X) holding Golden Winged NIKE supported by a slender column!
  const nikeCol = new THREE.CylinderGeometry(0.19, 0.23, 4.45, 14);
  nikeCol.translate(1.25, yBase + 2.22, 1.55);
  const nikeBody = carvedFigure(1.66,1).rotateY(Math.PI/2);
  nikeBody.translate(1.25, yBase + 4.65, 1.55);
  const wing1 = new THREE.SphereGeometry(1,10,9).scale(.117,.692,.31);
  wing1.rotateY(0.45);
  wing1.translate(0.95, yBase + 5.85, 1.25);
  const wing2 = new THREE.SphereGeometry(1,10,9).scale(.117,.692,.31);
  wing2.rotateY(-0.45);
  wing2.translate(0.95, yBase + 5.85, 1.85);
  goldParts.push(nikeCol, nikeBody, wing1, wing2);

  // Carved Ivory Face, Neck & Arms!
  const neck = new THREE.CylinderGeometry(0.32, 0.38, 0.55, 14);
  neck.translate(0, yBase + 7.38, 0);
  const head = new THREE.SphereGeometry(0.56, 16, 14);
  head.scale(0.92, 1.15, 0.9);
  head.translate(0.06, yBase + 7.98, 0);
  // Right forearm extending toward Nike
  const rArm = new THREE.CylinderGeometry(0.22, 0.26, 2.3, 12);
  rArm.rotateZ(-1.05);
  rArm.translate(0.65, yBase + 5.4, 1.32);
  // Left arm resting toward shield
  const lArm = new THREE.CylinderGeometry(0.22, 0.26, 2.5, 12);
  lArm.rotateZ(0.22);
  lArm.translate(0.05, yBase + 5.1, -1.45);
  ivoryParts.push(neck, head, rArm, lArm);
  for (const side of [-1,1]) {
    ivoryParts.push(new THREE.SphereGeometry(1,10,8).scale(.056,.067,.145).translate(.527,yBase+8.05,side*.207));
    goldParts.push(new THREE.SphereGeometry(1,10,8).scale(.075,.043,.177).translate(.526,yBase+8.113,side*.213));
    goldParts.push(new THREE.TorusGeometry(1.03,.099,8,48).rotateX(Math.PI/2).scale(.83,1,1).translate(0,yBase+4.87+side*.079,0));
    for(let i=0;i<6;i++)goldParts.push(new THREE.SphereGeometry(1,10,9).scale(.13,.493,.148)
      .translate(.29-.162*i,yBase+7.748,side*(.462-.069*Math.abs(2-i))));
  }
  ivoryParts.push(new THREE.SphereGeometry(1,12,8).scale(.117,.158,.092).translate(.557,yBase+7.93,0));
  ivoryParts.push(new THREE.SphereGeometry(1,12,8).scale(.055,.041,.14).translate(.531,yBase+7.746,0));

  return {
    goldGeo: mergeSafe(goldParts),
    ivoryGeo: mergeSafe(ivoryParts),
    pedestalGeo,
  };
}
