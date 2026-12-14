import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * High-precision 1:1 architectural geometry builders for the Colosseum / Flavian Amphitheatre
 * (1 unit = 1 meter).
 * Grounded in Mark Wilson Jones (1993, 2000), Lynne C. Lancaster (2005),
 * Heinz-Jürgen Beste (DAI Rome), and ETSA-UPV HARQ 1 Plate N1 #3.
 */

export const COL_SURVEY = {
  // Elliptical semi-axes (constant Δ(a-b) = 16.0 m -> uniform 51.5 m radial cavea depth!)
  aOut: 94.0,       // Outer major semi-axis (total 188.0 m along X: East–West)
  bOut: 78.0,       // Outer minor semi-axis (total 156.0 m along Z: North–South)
  aRing2: 86.2,     // 2nd travertine ambulatory pier ring
  bRing2: 70.2,
  aRing3: 78.6,     // 3rd travertine/tufa ring
  bRing3: 62.6,
  aRing4: 67.5,     // 4th inner radial tufa/brick ring
  bRing4: 51.5,
  aRing5: 55.5,     // 5th inner service/vomitoria ring
  bRing5: 39.5,
  aArena: 42.5,     // Arena podium wall (total 85.0 × 53.0 m)
  bArena: 26.5,
  aHyp: 39.6,       // Subterranean hypogeum basin (total 79.2 × 47.2 m)
  bHyp: 23.6,

  bays: 80,         // 80 radial bays (76 numbered I-LXXVI + 4 axial entrances)
  // Exact 4-tier exterior elevations (m above travertine plaza y = 0)
  stylobateH: 0.9,
  t1Y0: 0.9,
  t1Y1: 11.4,       // Tier 1 (Tuscan): 10.50 m
  t2Y0: 11.4,
  t2Y1: 23.25,      // Tier 2 (Ionic): 11.85 m
  t3Y0: 23.25,
  t3Y1: 34.85,      // Tier 3 (Corinthian): 11.60 m
  t4Y0: 34.85,
  t4Y1: 48.5,       // Tier 4 (Attic + 240 corbels): 13.65 m -> total 48.50 m!

  podiumH: 4.1,     // Marble podium above arena
  hypDepth: 6.0,    // Subterranean hypogeum depth below arena y=0
  foundDepth: 12.0, // Deep annular concrete foundation raft
  mastTopY: 54.4,   // Velarium mast tip height
};

export interface EllipticalFrame {
  index: number;
  x: number;
  z: number;
  outX: number;     // Unit outward normal
  outZ: number;
  tanX: number;     // Unit CCW tangent
  tanZ: number;
  rotY: number;     // Rotation around Y so local +Z points strictly outward & +X along tangent
  width: number;    // Arc span of this bay at outer ring
  paramT: number;   // Ellipse angle parameter
}

/**
 * Safely normalizes & merges an array of BufferGeometries into a single clean non-indexed geometry
 * with guaranteed position, normal, and uv attributes (prevents mergeGeometries mismatch errors).
 */
export function mergeSafe(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const cleaned = parts.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!g.getAttribute('uv')) {
      const count = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    // Strip any extra attributes (e.g., color) if not uniform across all parts
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') {
        g.deleteAttribute(key);
      }
    }
    raw.dispose();
    return g;
  });
  const merged = mergeGeometries(cleaned, false);
  cleaned.forEach((g) => g.dispose());
  if (!merged) {
    throw new Error('Failed to merge Colosseum sub-geometries');
  }
  return merged;
}

/**
 * Computes 80 EQUAL-ARC-LENGTH elliptical frames around (a, b) with exact 4-way symmetry:
 * - Bay 0 centered strictly on +X (East, Porta Triumphalis)
 * - Bay 20 centered strictly on +Z (North, Imperial Pulvinar)
 * - Bay 40 centered strictly on -X (West, Porta Libitinensis)
 * - Bay 60 centered strictly on -Z (South, Magistrate Box)
 * And returns both the 80 BAY centers (arches) and 80 PIER centers (engaged columns & radial walls).
 */
export function computeEllipticalFrames(
  a = COL_SURVEY.aOut,
  b = COL_SURVEY.bOut,
): { bays: EllipticalFrame[]; piers: EllipticalFrame[] } {
  // High-resolution arc-length table for Quadrant 1 (t in [0, PI/2])
  const steps = 2000;
  const ts = new Float64Array(steps + 1);
  const cum = new Float64Array(steps + 1);
  let px = a;
  let pz = 0;
  for (let s = 1; s <= steps; s++) {
    const t = (s / steps) * (Math.PI / 2);
    const x = a * Math.cos(t);
    const z = b * Math.sin(t);
    cum[s] = cum[s - 1] + Math.hypot(x - px, z - pz);
    ts[s] = t;
    px = x;
    pz = z;
  }
  const qLen = cum[steps];
  const bayArc = qLen / 20; // exact uniform arc length per bay (~6.77 m at outer facade)

  const paramAtArc = (targetArc: number): number => {
    // Wrap into [0, 4*qLen)
    const total = qLen * 4;
    const s = ((targetArc % total) + total) % total;
    const quad = Math.floor(s / qLen);
    const rem = s - quad * qLen;

    const lookupQ1 = (arc: number): number => {
      let lo = 0;
      let hi = steps;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] < arc) lo = mid + 1;
        else hi = mid;
      }
      if (lo === 0) return 0;
      const d = cum[lo] - cum[lo - 1] || 1;
      const f = (arc - cum[lo - 1]) / d;
      return ts[lo - 1] + (ts[lo] - ts[lo - 1]) * f;
    };

    if (quad === 0) return lookupQ1(rem);
    if (quad === 1) return Math.PI - lookupQ1(qLen - rem);
    if (quad === 2) return Math.PI + lookupQ1(rem);
    return Math.PI * 2 - lookupQ1(qLen - rem);
  };

  const makeFrame = (index: number, t: number): EllipticalFrame => {
    const x = a * Math.cos(t);
    const z = b * Math.sin(t);
    // Outward normal of ellipse (x/a)^2 + (z/b)^2 = 1 is proportional to (cos(t)/a, sin(t)/b)
    const nxRaw = Math.cos(t) / a;
    const nzRaw = Math.sin(t) / b;
    const nLen = Math.hypot(nxRaw, nzRaw) || 1;
    const outX = nxRaw / nLen;
    const outZ = nzRaw / nLen;
    // Right-handed tangent so (tan × +Y) = out => tan = (-outZ, outX)? Wait:
    // Let's check Three.js rotationY(rotY):
    // Local +Z = (sin(rotY), 0, cos(rotY)) -> set rotY = atan2(outX, outZ) => local +Z = (outX, 0, outZ)!
    // Local +X = (cos(rotY), 0, -sin(rotY)) = (outZ, 0, -outX)!
    const rotY = Math.atan2(outX, outZ);
    const tanX = outZ;
    const tanZ = -outX;
    return { index, x, z, outX, outZ, tanX, tanZ, rotY, width: bayArc, paramT: t };
  };

  const bays: EllipticalFrame[] = [];
  const piers: EllipticalFrame[] = [];
  for (let i = 0; i < COL_SURVEY.bays; i++) {
    bays.push(makeFrame(i, paramAtArc(i * bayArc)));
    piers.push(makeFrame(i, paramAtArc((i + 0.5) * bayArc)));
  }

  return { bays, piers };
}

/**
 * Classifies each of the 80 bays/piers into the 3 authentic architectural visibility zones:
 * - 'north': 31 surviving bays of the outer 4-story travertine facade (indices 5..35 around +Z North!)
 * - 'westSouth': 27 bays (indices 36..62 around -X West & South-West)
 * - 'cutawaySE': 22 bays (indices 63..79 and 0..4 facing South-East default 3/4 camera!)
 */
export type BaySector = 'north' | 'westSouth' | 'cutawaySE';

export function getBaySector(index: number): BaySector {
  const i = ((index % 80) + 80) % 80;
  if (i >= 5 && i <= 35) return 'north';
  if (i >= 36 && i <= 62) return 'westSouth';
  return 'cutawaySE';
}

/** Helper: offset a point inward along the exact ellipse outward normal */
export function offsetInward(f: EllipticalFrame, dist: number): [number, number] {
  return [f.x - f.outX * dist, f.z - f.outZ * dist];
}

// Lettering is independent of the masonry textures, including in section
// and model mode. The axial gates were reserved, with no public number.
export function gateNumbers(frames:EllipticalFrame[]) {
  const strokes:Record<string,number[][]>={
    I:[[0,0,0,1],[-.2,0,.2,0],[-.2,1,.2,1]],
    V:[[-.33,1,0,0],[0,0,.33,1]], X:[[-.33,1,.33,0],[.33,1,-.33,0]],
    L:[[-.27,1,-.27,0],[-.27,0,.3,0]],
  };
  const parts:THREE.BufferGeometry[]=[];
  frames.forEach(f=>{
    if(f.index%20===0)return;
    let number=f.index-Math.floor(f.index/20), inscription='';
    for (const [value,glyph] of [[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']] as const)
      while(number>=value) {number-=value; inscription+=glyph;}
    const [x,z]=offsetInward(f,-.293);
    [...inscription].forEach((letter,j)=>{
      for (const [x0,y0,x1,y1] of strokes[letter]) {
        const w=Math.min(.325,1.98/inscription.length);
        const dx=(x1-x0)*w,dy=(y1-y0)*.357;
        const stroke=new THREE.BoxGeometry(Math.hypot(dx,dy)+.019,.044,.023);
        stroke.rotateZ(Math.atan2(dy,dx)).translate((j-(inscription.length-1)/2+(x0+x1)/2)*w,10.177+.1785*(y0+y1),0);
        parts.push(stroke.rotateY(f.rotY).translate(x,0,z));
      }
    });
  });
  return mergeSafe(parts);
}

/**
 * Builds a TRUE 3D SCULPTED ARCHED BAY (pier + semicircular arch + imposts + archivolt + keystone + optional parapet)
 * centered at X=0, bottom at Y=0, with outer face at Z = +depth/2 and inner face at Z = -depth/2.
 */
export function createArchedBayGeometry(opts: {
  bayW: number;
  tierH: number;
  depth: number;
  archW: number;
  springY: number;
  parapetH: number;
  entablatureH: number;
}): THREE.BufferGeometry {
  const { bayW, tierH, depth, archW, springY, parapetH, entablatureH } = opts;
  const parts: THREE.BufferGeometry[] = [];
  const wallTop = tierH - entablatureH;
  const halfW = bayW * 0.505; // tiny 0.5% overlap eliminates hairline cracks along curved ellipse
  const rArch = archW * 0.5;

  // 1) Main pierced travertine wall block (from parapetH up to wallTop) with real semicircular arch cutout!
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(-rArch, 0);
  shape.lineTo(-rArch, springY);
  shape.absarc(0, springY, rArch, Math.PI, 0, true);
  shape.lineTo(rArch, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, wallTop);
  shape.lineTo(-halfW, wallTop);
  shape.closePath();

  const wallGeo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 20,
  });
  wallGeo.translate(0, 0, -depth / 2);
  parts.push(wallGeo);

  // 2) Molded Parapet Sill & Recessed Balustrade inside the arch (Tiers 2 & 3!)
  if (parapetH > 0.1) {
    const sill = new THREE.BoxGeometry(archW + 0.18, parapetH, depth * 0.52);
    sill.translate(0, parapetH / 2, depth * 0.12);
    parts.push(sill);

    const coping = new THREE.BoxGeometry(archW + 0.25, 0.24, depth * 0.64);
    coping.translate(0, parapetH + 0.1, depth * 0.14);
    parts.push(coping);

    // Classic statue pedestal centered inside Tiers 2 & 3 arches (authentic Flavian iconography!)
    const statPed = new THREE.BoxGeometry(1.18, 1.05, 1.05);
    statPed.translate(0, parapetH + 0.62, 0.0);
    parts.push(statPed);
  }

  // 3) Projecting Impost Moldings on both pier faces at arch springing
  const pierHalfW = halfW - rArch;
  [-1, 1].forEach((side) => {
    const imp = new THREE.BoxGeometry(pierHalfW + 0.28, 0.42, depth + 0.26);
    imp.translate(side * (rArch + pierHalfW * 0.5 - 0.08), springY - 0.08, 0);
    parts.push(imp);
  });

  // 4) Projecting Sculpted Archivolt Molding Ring framing the outer & inner faces of the arch
  const avShape = new THREE.Shape();
  avShape.absarc(0, springY, rArch + 0.46, 0, Math.PI, false);
  avShape.absarc(0, springY, rArch - 0.02, Math.PI, 0, true);
  avShape.closePath();
  const avGeo = new THREE.ExtrudeGeometry(avShape, {
    depth: depth + 0.24,
    bevelEnabled: false,
    curveSegments: 20,
  });
  avGeo.translate(0, 0, -(depth + 0.24) / 2);
  parts.push(avGeo);

  // Radial voussoirs. The tapered stone faces are distinct from the bed of
  // the archivolt, so their joints remain legible under raking sunlight.
  for(let i=0;i<17;i++) {
    const lo=i*Math.PI/17+.004, hi=(i+1)*Math.PI/17-.004;
    const ri=rArch+.012, ro=rArch+(i===8?.534:.444);
    const joint=new THREE.Shape();
    joint.moveTo(ri*Math.cos(lo),ri*Math.sin(lo));
    joint.lineTo(ro*Math.cos(lo),ro*Math.sin(lo));
    joint.absarc(0,0,ro,lo,hi,false);
    joint.lineTo(ri*Math.cos(hi),ri*Math.sin(hi));
    joint.absarc(0,0,ri,hi,lo,true);
    joint.closePath();
    const wedge=new THREE.ExtrudeGeometry(joint,{depth:i===8?.112:.042,bevelEnabled:false,curveSegments:2});
    parts.push(wedge.translate(0,springY,depth/2+.116));
  }
  for (const [radius,thick] of [[rArch+.456,.042],[rArch+.012,.023]]) {
    parts.push(new THREE.TorusGeometry(radius,thick,5,36,Math.PI).translate(0,springY,depth/2+.159));
  }

  // 6) Continuous Stepped Entablature (3-fascia architrave + frieze + dentil bed + projecting cornice!)
  const entW = bayW * 1.035;
  const architrave = new THREE.BoxGeometry(entW, entablatureH * 0.34, depth + 0.46);
  architrave.translate(0, wallTop + entablatureH * 0.17, 0.12);
  parts.push(architrave);

  const frieze = new THREE.BoxGeometry(entW, entablatureH * 0.30, depth + 0.34);
  frieze.translate(0, wallTop + entablatureH * 0.49, 0.08);
  parts.push(frieze);

  for(const [low,high,projection] of [[.132,.172,.41],[.272,.311,.442],[.321,.35,.486],
    [.62,.661,.458],[.661,.743,.503],[.743,.786,.667],[.786,.842,.689],[.842,.907,.943],
    [.907,.939,.888],[.939,.967,.952],[.967,1,1.015]]) {
    parts.push(new THREE.BoxGeometry(entW,(high-low)*entablatureH,depth+projection+.094)
      .translate(0,wallTop+(low+high)*entablatureH/2,(projection-.094)/2));
  }
  for(let i=0;i<19;i++) parts.push(new THREE.BoxGeometry(.196,.149,.206)
    .translate((i-9)*bayW/19,wallTop+.7*entablatureH,depth/2+.567));
  for(let i=0;i<10;i++) parts.push(new THREE.BoxGeometry(.303,.121,.262)
    .translate((i-4.5)*bayW/10,wallTop+.816*entablatureH,depth/2+.755));

  return mergeSafe(parts);
}

/**
 * Builds the TRUE SCULPTED ENGAGED HALF-COLUMNS for the 3 Canonical Exterior Orders:
 * - 'tuscan': Low plinth + torus base + entasis unfluted shaft + Tuscan echinus/abacus capital
 * - 'ionic': Tall molded pedestal + Attic base + entasis shaft + TWIN VOLUTE IONIC CAPITAL!
 * - 'corinthian': Tall molded pedestal + Attic base + entasis shaft + ACANTHUS CORINTHIAN CAPITAL!
 * Origin is at (0, 0, 0) = pier outer face at bottom of tier; column protrudes along +Z.
 */
export function createOrderColumnGeometry(
  order: 'tuscan' | 'ionic' | 'corinthian',
  tierH: number,
  entablatureH: number,
  parapetH: number,
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const colTop = tierH - entablatureH;
  const rBot = order === 'tuscan' ? 0.56 : order === 'ionic' ? 0.52 : 0.49;
  const rTop = rBot * 0.86;
  const zOut = 0.28; // Half-column projects boldly proud of the travertine pier!

  let curY = 0;

  // 1) Plinth / Molded Pedestal
  if (order === 'tuscan') {
    const plinthH = 0.52;
    const p = new THREE.BoxGeometry(rBot * 2.8, plinthH, rBot * 2.4);
    p.translate(0, plinthH / 2, zOut * 0.65);
    parts.push(p);
    curY = plinthH;
  } else {
    // Tall projecting pedestal integrated with Tier 2 & 3 parapet
    const pedBase = new THREE.BoxGeometry(rBot * 3.1, 0.34, rBot * 2.6);
    pedBase.translate(0, 0.17, zOut * 0.72);
    const pedDado = new THREE.BoxGeometry(rBot * 2.65, Math.max(0.4, parapetH - 0.66), rBot * 2.25);
    pedDado.translate(0, 0.34 + Math.max(0.4, parapetH - 0.66) / 2, zOut * 0.68);
    const pedCap = new THREE.BoxGeometry(rBot * 3.15, 0.32, rBot * 2.65);
    pedCap.translate(0, parapetH - 0.16, zOut * 0.74);
    parts.push(pedBase, pedDado, pedCap);
    curY = parapetH;
  }

  // 2) Molded Classical Base (Tuscan torus or Attic base)
  const baseH = order === 'tuscan' ? 0.42 : 0.46;
  const basePts =
    order === 'tuscan'
      ? [
          new THREE.Vector2(rBot * 1.34, 0),
          new THREE.Vector2(rBot * 1.38, baseH * 0.36),
          new THREE.Vector2(rBot * 1.24, baseH * 0.72),
          new THREE.Vector2(rBot * 1.04, baseH),
        ]
      : [
          new THREE.Vector2(rBot * 1.34, 0),
          new THREE.Vector2(rBot * 1.38, baseH * 0.22),
          new THREE.Vector2(rBot * 1.14, baseH * 0.52),
          new THREE.Vector2(rBot * 1.26, baseH * 0.8),
          new THREE.Vector2(rBot * 1.04, baseH),
        ];
  const baseGeo = new THREE.LatheGeometry(basePts, 18);
  baseGeo.translate(0, curY, zOut);
  parts.push(baseGeo);
  curY += baseH;

  // 3) Entasis Tapered Shaft
  const capH = order === 'tuscan' ? 0.68 : order === 'ionic' ? 0.72 : 0.94;
  const shaftH = Math.max(2.0, colTop - curY - capH);
  const shaftPts: THREE.Vector2[] = [];
  for (let s = 0; s <= 10; s++) {
    const f = s / 10;
    const ent = f < 0.33 ? 0 : Math.sin(((f - 0.33) / 0.67) * (Math.PI / 2));
    const r = rBot - (rBot - rTop) * Math.pow(Math.max(0, ent), 1.3);
    shaftPts.push(new THREE.Vector2(r, f * shaftH));
  }
  const shaftGeo = new THREE.LatheGeometry(shaftPts, 20);
  shaftGeo.translate(0, curY, zOut);
  parts.push(shaftGeo);
  curY += shaftH;

  // 4) DISTINCT SCULPTED CLASSICAL CAPITALS (Tuscan vs. Ionic Volutes vs. Corinthian Acanthus!)
  if (order === 'tuscan') {
    // Astragal necking + sweeping Tuscan echinus + bold square abacus
    const capPts = [
      new THREE.Vector2(rTop * 1.0, 0),
      new THREE.Vector2(rTop * 1.14, capH * 0.14),
      new THREE.Vector2(rTop * 1.06, capH * 0.24),
      new THREE.Vector2(rTop * 1.32, capH * 0.56),
      new THREE.Vector2(rTop * 1.48, capH * 0.74),
      new THREE.Vector2(rTop * 1.48, capH * 0.78),
    ];
    const echinus = new THREE.LatheGeometry(capPts, 20);
    echinus.translate(0, curY, zOut);
    const abacus = new THREE.BoxGeometry(rTop * 3.05, capH * 0.26, rTop * 2.95);
    abacus.translate(0, curY + capH * 0.87, zOut);
    parts.push(echinus, abacus);
  } else if (order === 'ionic') {
    // Ionic echinus cushion + TWIN SCULPTED LATERAL VOLUTE SCROLLS + thin molded abacus!
    const ech = new THREE.CylinderGeometry(rTop * 1.28, rTop * 1.02, capH * 0.58, 18);
    ech.translate(0, curY + capH * 0.29, zOut);
    parts.push(ech);

    // Central bolster channel bridging the twin scrolls
    const cushion = new THREE.BoxGeometry(rTop * 2.55, capH * 0.42, rTop * 1.55);
    cushion.translate(0, curY + capH * 0.62, zOut);
    parts.push(cushion);

    // Twin protruding lateral spiral volutes (rotated along Z so their spiral eyes face outward +Z!)
    [-1, 1].forEach((side) => {
      const vol = new THREE.CylinderGeometry(rTop * 0.52, rTop * 0.52, rTop * 1.85, 16);
      vol.rotateX(Math.PI / 2);
      vol.translate(side * rTop * 1.36, curY + capH * 0.54, zOut + 0.04);
      parts.push(vol);

      // Raised spiral eye rim on outer face
      const spiral=Array.from({length:42},(_,i)=>{
        const a=i/41*3.65*Math.PI,r=rTop*(.466-i*.01);
        return new THREE.Vector3(side*(rTop*1.36+r*Math.sin(a)),curY+capH*.54+r*Math.cos(a),zOut+rTop+.026);
      });
      parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral),42,.024,5));
    });

    const abacus = new THREE.BoxGeometry(rTop * 3.15, capH * 0.22, rTop * 2.65);
    abacus.translate(0, curY + capH * 0.9, zOut);
    parts.push(abacus);
  } else {
    // Corinthian: flaring kalathos bell + 2 crowns of angled acanthus leaves + corner volutes + concave abacus!
    const bellPts = [
      new THREE.Vector2(rTop * 1.0, 0),
      new THREE.Vector2(rTop * 1.12, capH * 0.32),
      new THREE.Vector2(rTop * 1.36, capH * 0.78),
      new THREE.Vector2(rTop * 1.46, capH * 0.85),
    ];
    const bell = new THREE.LatheGeometry(bellPts, 18);
    bell.translate(0, curY, zOut);
    parts.push(bell);

    // Sculpted acanthus foliage lobes around the front 180°+ arc
    for (let k = 0; k < 6; k++) {
      const ang = -Math.PI * 0.72 + (k / 5) * Math.PI * 1.44;
      const leaf1 = new THREE.SphereGeometry(1,8,7).scale(rTop*.248,capH*.239,rTop*.152);
      leaf1.rotateX(-0.22);
      leaf1.rotateY(ang);
      leaf1.translate(Math.sin(ang) * rTop * 1.08, curY + capH * 0.26, zOut + Math.cos(ang) * rTop * 1.08);
      parts.push(leaf1);

      const leaf2 = new THREE.SphereGeometry(1,8,7).scale(rTop*.268,capH*.301,rTop*.166);
      leaf2.rotateX(-0.26);
      leaf2.rotateY(ang + 0.22);
      leaf2.translate(Math.sin(ang + 0.22) * rTop * 1.24, curY + capH * 0.52, zOut + Math.cos(ang + 0.22) * rTop * 1.24);
      parts.push(leaf2);
    }

    // Corner volutes supporting abacus diagonals
    [-1, 1].forEach((sx) => {
      const vol = new THREE.SphereGeometry(rTop * 0.28, 8, 8);
      vol.translate(sx * rTop * 1.38, curY + capH * 0.78, zOut + rTop * 1.12);
      parts.push(vol);
    });

    // Flared molded Corinthian abacus
    const abacus = new THREE.BoxGeometry(rTop * 3.35, capH * 0.2, rTop * 2.95);
    abacus.translate(0, curY + capH * 0.9, zOut + 0.08);
    parts.push(abacus);
  }

  // Engaged pier vertical backing strip tying column cleanly into entablature projection
  const res = new THREE.BoxGeometry(rBot * 2.7, entablatureH * 0.96, 0.65);
  res.translate(0, colTop + entablatureH * 0.48, zOut * 0.9);
  parts.push(res);

  return mergeSafe(parts);
}

/**
 * Builds the 4th-Tier Attic Wall Bay (y = 34.85 -> 48.50 m, H = 13.65 m):
 * - 'window' (even bays): Solid ashlar wall pierced by a REAL rectangular window + surround!
 * - 'shield' (odd bays): Solid ashlar wall + recessed lower square aperture (bronze clipeus instanced separately with bronze PBR!)
 * Includes: continuous base dado, Corinthian pilaster at left edge, 3 projecting travertine corbels (240 total!),
 * and heavy projecting crowning cornice with mast socket channels!
 */
export function createAtticBayGeometry(
  variant: 'window' | 'shield',
  bayW: number,
  atticH: number,
  depth: number,
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const halfW = bayW * 0.506;
  const dadoH = 2.05;
  const corniceH = 1.65;
  const wallTop = atticH - corniceH;

  // 1) Attic Wall Panel (with genuine rectangular window cutout on 'window' bays!)
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-halfW, 0);
  wallShape.lineTo(halfW, 0);
  wallShape.lineTo(halfW, wallTop);
  wallShape.lineTo(-halfW, wallTop);
  wallShape.closePath();

  if (variant === 'window') {
    const ww = 1.85;
    const wh = 2.45;
    const wy0 = 5.15;
    const hole = new THREE.Path();
    hole.moveTo(-ww / 2, wy0);
    hole.lineTo(ww / 2, wy0);
    hole.lineTo(ww / 2, wy0 + wh);
    hole.lineTo(-ww / 2, wy0 + wh);
    hole.closePath();
    wallShape.holes.push(hole);
  } else {
    // Authentic small square lower ventilation window beneath the bronze shield (visible in ETSA elevation p10_img2!)
    const sw = 1.1;
    const sh = 1.15;
    const sy0 = 2.65;
    const hole = new THREE.Path();
    hole.moveTo(-sw / 2, sy0);
    hole.lineTo(sw / 2, sy0);
    hole.lineTo(sw / 2, sy0 + sh);
    hole.lineTo(-sw / 2, sy0 + sh);
    hole.closePath();
    wallShape.holes.push(hole);
  }

  const wallGeo = new THREE.ExtrudeGeometry(wallShape, { depth, bevelEnabled: false });
  wallGeo.translate(0, 0, -depth / 2);
  parts.push(wallGeo);

  // 2) Continuous Attic Base Dado / Pedestal String-Course
  const dado = new THREE.BoxGeometry(bayW * 1.03, dadoH, depth + 0.42);
  dado.translate(0, dadoH / 2, 0.14);
  parts.push(dado);

  const dadoCap = new THREE.BoxGeometry(bayW * 1.04, 0.34, depth + 0.62);
  dadoCap.translate(0, dadoH + 0.15, 0.22);
  parts.push(dadoCap);

  // Window molded surround on 'window' bays
  if (variant === 'window') {
    const sill = new THREE.BoxGeometry(2.35, 0.28, depth + 0.44);
    sill.translate(0, 5.04, 0.16);
    const lintel = new THREE.BoxGeometry(2.45, 0.34, depth + 0.48);
    lintel.translate(0, 7.76, 0.18);
    parts.push(sill, lintel);
  }

  // 3) Flat Corinthian Pilaster centered on pier boundary (-halfW) — 1 per bay = 80 pilasters total!
  const pilW = 0.96;
  const pilH = wallTop - dadoH - 0.3;
  const pilShaft = new THREE.BoxGeometry(pilW, pilH, 0.36);
  pilShaft.translate(-halfW, dadoH + 0.3 + pilH / 2, depth / 2 + 0.16);
  const pilCap = new THREE.BoxGeometry(pilW * 1.38, 0.88, 0.52);
  pilCap.translate(-halfW, wallTop - 0.44, depth / 2 + 0.22);
  const pilBase = new THREE.BoxGeometry(pilW * 1.32, 0.44, 0.48);
  pilBase.translate(-halfW, dadoH + 0.48, depth / 2 + 0.2);
  parts.push(pilShaft, pilCap, pilBase);

  // 4) Authentic 3 Projecting Travertine Corbels (Ménsulas) per bay -> 3 × 80 = 240 CORBELS!
  const corbelOffsets = [-bayW * 0.29, 0, bayW * 0.29];
  corbelOffsets.forEach((cx) => {
    const corb = new THREE.BoxGeometry(0.46, 0.92, 0.72);
    corb.translate(cx, wallTop - 1.55, depth / 2 + 0.34);
    const corbTip = new THREE.BoxGeometry(0.54, 0.34, 0.88);
    corbTip.translate(cx, wallTop - 1.18, depth / 2 + 0.42);
    parts.push(corb, corbTip);
  });

  // 5) Bold Projecting Crowning Attic Cornice (y = wallTop -> atticH)
  const cornSub = new THREE.BoxGeometry(bayW * 1.03, corniceH * 0.42, depth + 0.72);
  cornSub.translate(0, wallTop + corniceH * 0.21, 0.28);
  const cornMain = new THREE.BoxGeometry(bayW * 1.05, corniceH * 0.58, depth + 1.55);
  cornMain.translate(0, wallTop + corniceH * 0.71, 0.62);
  parts.push(cornSub, cornMain);
  for(let j=0;j<21;j++) {
    parts.push(new THREE.BoxGeometry(.182,.24,.509)
      .translate((j-10)*bayW/21,wallTop+.58,depth/2+.853));
  }
  for(const y of [2.41,wallTop+.075,atticH-.125]) {
    const proj=y>atticH-.2?1.54:.75;
    parts.push(new THREE.BoxGeometry(bayW*1.052,.137,proj+.115)
      .translate(0,y,depth*.5+proj*.5-.062));
  }

  return mergeSafe(parts);
}

/**
 * Builds a smooth extruded elliptical arc ring (e.g. Foundation Ring, Ambulatory Floors, Vault Shells, Cavea)
 * spanning from bay index startIdx to endIdx (inclusive, wrap-safe!), with exact parallel-offset inner/outer walls!
 */
export function createEllipticalProfileSweep(
  frames: EllipticalFrame[],
  startIdx: number,
  endIdx: number,
  closedFullRing: boolean,
  profile: { offset: number; y: number }[], // cross-section points in (inwardOffsetFromOuter, worldY)
  uvUScale = 0.08,
  uvVScale = 0.14,
): THREE.BufferGeometry {
  const N = frames.length;
  const ringIndices: number[] = [];
  if (closedFullRing) {
    for (let i = 0; i <= N; i++) ringIndices.push(i % N);
  } else {
    let cur = ((startIdx % N) + N) % N;
    const stop = ((endIdx % N) + N) % N;
    ringIndices.push(cur);
    let guard = 0;
    while (cur !== stop && guard < N + 2) {
      cur = (cur + 1) % N;
      ringIndices.push(cur);
      guard++;
    }
  }

  const pos: number[] = [];
  const uvs: number[] = [];
  const P = profile.length;

  const pushTri = (
    a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3,
    ua: number, va: number, ub: number, vb: number, uc: number, vc: number,
  ) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uvs.push(ua, va, ub, vb, uc, vc);
  };

  let accArc = 0;
  for (let s = 0; s < ringIndices.length - 1; s++) {
    const f0 = frames[ringIndices[s]];
    const f1 = frames[ringIndices[s + 1]];
    const segArc = Math.hypot(f1.x - f0.x, f1.z - f0.z);
    const u0 = accArc * uvUScale;
    const u1 = (accArc + segArc) * uvUScale;
    accArc += segArc;

    let accV = 0;
    for (let p = 0; p < P - 1; p++) {
      const pr0 = profile[p];
      const pr1 = profile[p + 1];
      const vLen = Math.hypot(pr1.offset - pr0.offset, pr1.y - pr0.y);
      const v0 = accV * uvVScale;
      const v1 = (accV + vLen) * uvVScale;
      accV += vLen;

      const [x00, z00] = offsetInward(f0, pr0.offset);
      const [x01, z01] = offsetInward(f0, pr1.offset);
      const [x10, z10] = offsetInward(f1, pr0.offset);
      const [x11, z11] = offsetInward(f1, pr1.offset);

      const vA = new THREE.Vector3(x00, pr0.y, z00);
      const vB = new THREE.Vector3(x10, pr0.y, z10);
      const vC = new THREE.Vector3(x11, pr1.y, z11);
      const vD = new THREE.Vector3(x01, pr1.y, z01);

      pushTri(vA, vB, vC, u0, v0, u1, v0, u1, v1);
      pushTri(vA, vC, vD, u0, v0, u1, v1, u0, v1);
    }
  }

  // Cap both ends cleanly if it's an open cutaway sector (so the section cut looks solid and tectonic!)
  if (!closedFullRing && P >= 3) {
    const capEnd = (f: EllipticalFrame, flip: boolean) => {
      const pts2d: THREE.Vector2[] = profile.map((pr) => new THREE.Vector2(pr.offset, pr.y));
      // Use THREE.ShapeUtils.triangulateShape for arbitrary non-convex architectural cross-sections (stepped cavea!)
      const tris = THREE.ShapeUtils.triangulateShape(pts2d, []);
      tris.forEach(([i0, i1, i2]) => {
        const idx = flip ? [i0, i2, i1] : [i0, i1, i2];
        idx.forEach((k) => {
          const [wx, wz] = offsetInward(f, profile[k].offset);
          pos.push(wx, profile[k].y, wz);
          uvs.push(profile[k].offset * 0.1, profile[k].y * 0.1);
        });
      });
    };
    capEnd(frames[ringIndices[0]], true);
    capEnd(frames[ringIndices[ringIndices.length - 1]], false);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds ONE authentic stepped Radial Load-Bearing Wall (from Ring 2 inward to Arena Podium)
 * with arched radial circulation portals pierced through it!
 * Origin is at outer Ring 1 edge (offset = 0); wall runs INWARD along -Z from offset=7.8 to offset=51.5 m!
 * Split into lower Roman Tufa core and upper Brick/Concrete sloped vaults for authentic materiality!
 */
// Inner edge of the double ambulatory, keyed to the same normals as the
// radial walls. The two floors have separate spring lines and impost blocks.
export function ambulatoryBay(){
  const parts:THREE.BufferGeometry[]=[];
  for(const [floor,top,r,spring] of [[.9,11.45,1.68,6.32],[11.45,23.25,1.59,17.92]]){
    const wall=new THREE.Shape();
    wall.moveTo(-2.77,floor);wall.lineTo(-2.77,top);wall.lineTo(2.77,top);
    wall.lineTo(2.77,floor);wall.lineTo(r,floor);wall.lineTo(r,spring);
    wall.absarc(0,spring,r,0,Math.PI,false);
    wall.lineTo(-r,floor);wall.closePath();
    parts.push(new THREE.ExtrudeGeometry(wall,{depth:1.75,bevelEnabled:false,curveSegments:12}).translate(0,0,-.875));
    for(const side of [-1,1]){
      const x=side*(r+2.77)/2;
      for(const [y,h,lip] of [[floor+.16,.32,.115],[spring-.24,.2,.08],[spring-.064,.13,.14]]){
        parts.push(new THREE.BoxGeometry(2.77-r+lip,h,1.75+2*lip).translate(x-side*lip/2,y,0));
      }
    }
    const arch=new THREE.Shape();
    arch.absarc(0,spring,r+.36,0,Math.PI,false);
    arch.absarc(0,spring,r,Math.PI,0,true);
    arch.closePath();
    parts.push(new THREE.ExtrudeGeometry(arch,{depth:.085,bevelEnabled:false,curveSegments:12}).translate(0,0,.865));
  }
  return mergeSafe(parts);
}

// Treads and soffit are faces of a single solid. Its upper landing touches
// the ambulatory at 11.45 m. The lower flight starts on the stylobate.
export function radialFlight(){
  const flight=new THREE.Shape(),steps=52,depth=15.12,rise=10.55/steps;
  flight.moveTo(-31,.9);
  for(let i=0;i<steps;i++){
    const h=.9+(i+1)*rise;
    flight.lineTo(-31+depth*i/steps,h);
    flight.lineTo(-31+depth*(i+1)/steps,h);
  }
  flight.lineTo(-15.53,11.45);flight.lineTo(-15.53,10.96);
  flight.lineTo(-15.88,10.96);flight.lineTo(-30.26,.9);flight.closePath();
  return new THREE.ExtrudeGeometry(flight,{depth:2.08,bevelEnabled:false}).translate(0,0,-1.04).rotateY(-Math.PI/2);
}

export function createRadialWallGeometries(): {
  tufaWallGeo: THREE.BufferGeometry;
  brickUpperGeo: THREE.BufferGeometry;
} {
  // Lower Tufa Radial Wall (strictly tucked cleanly BELOW the white marble cavea underside so zero poking through!)
  const wallThick = 1.24;

  const tufaShape = new THREE.Shape();
  tufaShape.moveTo(15.4, 0);
  tufaShape.lineTo(50.2, 0);
  tufaShape.lineTo(50.2, 2.7);
  tufaShape.lineTo(39.0, 8.9);
  tufaShape.lineTo(27.0, 16.5);
  tufaShape.lineTo(15.4, 16.5);
  tufaShape.closePath();

  // Punch 3 authentic arched annular passageways through every radial wall!
  const arches = [
    { cx: 21.2, w: 3.8, h: 6.2 },
    { cx: 33.0, w: 3.4, h: 5.5 },
    { cx: 44.5, w: 2.8, h: 4.1 },
  ];
  arches.forEach(({ cx, w, h }) => {
    const r = w / 2;
    const sp = h - r;
    const hole = new THREE.Path();
    hole.moveTo(cx - r, 0.05);
    hole.lineTo(cx - r, sp);
    hole.absarc(cx, sp, r, Math.PI, 0, true);
    hole.lineTo(cx + r, 0.05);
    hole.closePath();
    tufaShape.holes.push(hole);
  });

  const tufaWallGeo = new THREE.ExtrudeGeometry(tufaShape, {
    depth: wallThick,
    bevelEnabled: false,
    curveSegments: 12,
  });
  tufaWallGeo.translate(0, 0, -wallThick / 2);
  tufaWallGeo.rotateY(Math.PI / 2);

  // Upper Opus Testaceum Brick Radial Wall & Vault Haunches (stays cleanly underneath Media & Summa Cavea!)
  const brickShape = new THREE.Shape();
  brickShape.moveTo(8.2, 10.55);
  brickShape.lineTo(15.4, 10.55);
  brickShape.lineTo(15.4, 16.5);
  brickShape.lineTo(27.0, 16.5);
  brickShape.lineTo(19.6, 22.8);
  brickShape.lineTo(12.2, 28.8);
  brickShape.lineTo(8.2, 31.8);
  brickShape.closePath();

  // Upper ambulatory arched doorway through radial brick wall
  const uhole = new THREE.Path();
  uhole.moveTo(10.4, 10.6);
  uhole.lineTo(10.4, 16.4);
  uhole.absarc(12.0, 16.4, 1.6, Math.PI, 0, true);
  uhole.lineTo(13.6, 10.6);
  uhole.closePath();
  brickShape.holes.push(uhole);

  const brickUpperGeo = new THREE.ExtrudeGeometry(brickShape, {
    depth: wallThick * 0.92,
    bevelEnabled: false,
    curveSegments: 10,
  });
  brickUpperGeo.translate(0, 0, -(wallThick * 0.92) / 2);
  brickUpperGeo.rotateY(Math.PI / 2);

  return { tufaWallGeo, brickUpperGeo };
}


/**
 * Builds the Authentic Subterranean Hypogeum Masonry Labyrinth (Heinz-Jürgen Beste DAI survey):
 * - Elliptical outer perimeter corridor wall (with arched alcoves)
 * - Central wide longitudinal corridor along X axis
 * - 3 symmetrical nested pairs of curved-to-parallel masonry walls (15 corridors total!)
 * - Axial East & West underground tunnels (Ludus Magnus & Porta Libitinensis)
 */
export function createHypogeumGeometry(): {
  masonryGeo: THREE.BufferGeometry;
  floorGeo: THREE.BufferGeometry;
  timberLiftsGeo: THREE.BufferGeometry;
} {
  const yBot = -COL_SURVEY.hypDepth; // -6.0 m
  const wallH = COL_SURVEY.hypDepth - 0.42; // 5.58 m (stops right beneath timber arena deck!)
  const aH = COL_SURVEY.aHyp; // 39.6 m
  const bH = COL_SURVEY.bHyp; // 23.6 m

  const masonryParts: THREE.BufferGeometry[] = [];
  const liftParts: THREE.BufferGeometry[] = [];

  // 1) Sunken Hypogeum Paved Floor (elliptical basin at y = -6.0 m)
  const floorShape = new THREE.Shape();
  floorShape.absellipse(0, 0, COL_SURVEY.aArena + 0.6, COL_SURVEY.bArena + 0.6, 0, Math.PI * 2, false, 0);
  const floorGeo = new THREE.ExtrudeGeometry(floorShape, { depth: 0.55, bevelEnabled: false, curveSegments: 64 });
  floorGeo.rotateX(-Math.PI / 2);
  floorGeo.translate(0, yBot - 0.55, 0);

  // 2) Outer Elliptical Hypogeum Retaining Wall (lining the arena basin from -6.0 to 0.0 m)
  const retainShape = new THREE.Shape();
  retainShape.absellipse(0, 0, COL_SURVEY.aArena + 0.4, COL_SURVEY.bArena + 0.4, 0, Math.PI * 2, false, 0);
  const retainHole = new THREE.Path();
  retainHole.absellipse(0, 0, aH, bH, 0, Math.PI * 2, true, 0);
  retainShape.holes.push(retainHole);
  const retainGeo = new THREE.ExtrudeGeometry(retainShape, { depth: COL_SURVEY.hypDepth, bevelEnabled: false, curveSegments: 64 });
  retainGeo.rotateX(-Math.PI / 2);
  retainGeo.translate(0, yBot-.026, 0);
  masonryParts.push(retainGeo);

  // 3) 2 Concentric Elliptical Perimeter Service Ring Walls inside the basin (curved rings pierced by doorways!)
  const ringRadii = [
    { ra: aH - 3.6, rb: bH - 3.6, thick: 0.95, segs: 28 },
    { ra: aH - 7.4, rb: bH - 7.4, thick: 0.9, segs: 22 },
  ];
  ringRadii.forEach(({ ra, rb, thick, segs }) => {
    for (let k = 0; k < segs; k++) {
      const a0 = (k / segs) * Math.PI * 2 + 0.035;
      const a1 = ((k + 1) / segs) * Math.PI * 2 - 0.035;
      const am = (a0 + a1) * 0.5;
      const x0 = ra * Math.cos(a0);
      const z0 = rb * Math.sin(a0);
      const x1 = ra * Math.cos(a1);
      const z1 = rb * Math.sin(a1);
      const len = Math.hypot(x1 - x0, z1 - z0);
      // Leave wide gap at East/West central corridor (|z| < 2.8)
      if (Math.abs(rb * Math.sin(am)) < 2.8) continue;

      const wall = new THREE.BoxGeometry(len, wallH, thick);
      wall.rotateY(-Math.atan2(z1 - z0, x1 - x0));
      wall.translate((x0 + x1) / 2, yBot + wallH / 2, (z0 + z1) / 2);
      masonryParts.push(wall);
    }
  });

  // 4) Iconic Parallel Longitudinal Masonry Corridors (3 pairs of walls flanking the wide central axis!)
  // Matching Beste's archaeological survey & ETSA aerial photo (colosseum-hypogeum-etsa.jpg)
  const zOffsets = [2.9, 6.3, 9.7, 13.0];
  zOffsets.forEach((zOff, idx) => {
    [-1, 1].forEach((side) => {
      const z = side * zOff;
      // Compute maximum half-length fitting cleanly inside the inner elliptical corridor
      const normZ = z / (bH - 7.6);
      if (Math.abs(normZ) >= 0.94) return;
      const maxHalfX = (aH - 8.2) * Math.sqrt(Math.max(0.05, 1 - normZ * normZ));
      const segments = idx === 0 ? 7 : 5;
      const segStep = (maxHalfX * 2) / segments;

      for (let s = 0; s < segments; s++) {
        const sx0 = -maxHalfX + s * segStep + 0.55;
        const sx1 = -maxHalfX + (s + 1) * segStep - 0.55;
        const sw = sx1 - sx0;
        if (sw < 1.2) continue;

        const wBox = new THREE.BoxGeometry(sw, wallH, 0.88);
        wBox.translate((sx0 + sx1) / 2, yBot + wallH / 2, z);
        masonryParts.push(wBox);

        // Upper lintel bridge tying corridor piers across the narrow cross-passages
        if (s < segments - 1) {
          const lintel = new THREE.BoxGeometry(1.3, 1.15, 0.86);
          lintel.translate(sx1 + 0.55, yBot + wallH - 0.58, z);
          masonryParts.push(lintel);
        }
      }
    });
  });

  // 5) 28 Timber Capstan-Operated Vertical Lift Shafts & Hinged Scenery Ramps (H.-J. Beste!)
  // Placed cleanly along the perimeter service corridor and central longitudinal aisle!
  const liftCount = 28;
  for (let k = 0; k < liftCount; k++) {
    const a = (k / liftCount) * Math.PI * 2 + 0.13;
    const lx = (aH - 1.85) * Math.cos(a);
    const lz = (bH - 1.85) * Math.sin(a);
    const rot = -Math.atan2(bH * Math.cos(a), -aH * Math.sin(a));

    // 4 vertical oak guide posts + raised wooden cage platform + diagonal capstan brace
    const cageH = 1.65;
    const liftY = yBot + (k % 3 === 0 ? 3.2 : k % 3 === 1 ? 1.8 : 0.4); // staggered mid-lift heights for dynamic realism!
    const plat = new THREE.BoxGeometry(1.75, 0.22, 1.45);
    plat.rotateY(rot);
    plat.translate(lx, liftY, lz);
    liftParts.push(plat);

    const topFrame = new THREE.BoxGeometry(1.85, 0.18, 1.55);
    topFrame.rotateY(rot);
    topFrame.translate(lx, liftY + cageH, lz);
    liftParts.push(topFrame);

    [[-0.78, -0.62], [0.78, -0.62], [-0.78, 0.62], [0.78, 0.62]].forEach(([px, pz]) => {
      const post = new THREE.BoxGeometry(0.16, wallH + 0.1, 0.16);
      const rx = px * Math.cos(rot) + pz * Math.sin(rot);
      const rz = -px * Math.sin(rot) + pz * Math.cos(rot);
      post.translate(lx + rx, yBot + wallH / 2, lz + rz);
      liftParts.push(post);
    });
  }

  // 4 Large Hinged Timber Scenery Ramps in the central longitudinal corridor
  [-18, -6, 6, 18].forEach((rx) => {
    const ramp = new THREE.BoxGeometry(4.8, 0.24, 3.6);
    ramp.rotateZ(0.32);
    ramp.translate(rx, yBot + 2.8, 0);
    liftParts.push(ramp);
  });

  return {
    masonryGeo: mergeSafe(masonryParts),
    floorGeo,
    timberLiftsGeo: mergeSafe(liftParts),
  };
}

/**
 * Builds the Iconic Neoclassical Conservation Brick Buttresses at BOTH ends of the surviving 31-bay North Outer Ring:
 * 1) Raffaele Stern (1806, East end at pier index 4.5): Solid triangular diagonal brick wedge arresting falling arches!
 * 2) Giuseppe Valadier (1826, West end at pier index 35.5): Stepped 3-tier brick arched spur mirroring the Roman orders!
 */
export function createConservationButtresses(frames: EllipticalFrame[]): {
  sternGeo: THREE.BufferGeometry;
  valadierGeo: THREE.BufferGeometry;
} {
  // 1) Stern Buttress (1806) — positioned immediately East of surviving Bay 5 (spanning bays 3..4)
  const sternParts: THREE.BufferGeometry[] = [];
  const fStern = frames[4]; // Bay 4 sits right outside the East end of Sector A (5..35)
  const sShape = new THREE.Shape();
  // Wedge rising from ground (x = +12 m tangentially outside) up to full 48 m height against bay 5!
  sShape.moveTo(-4.0, 0);
  sShape.lineTo(13.5, 0);
  sShape.lineTo(2.0, 46.8);
  sShape.lineTo(-4.0, 46.8);
  sShape.closePath();
  const sGeo = new THREE.ExtrudeGeometry(sShape, { depth: 3.1, bevelEnabled: false });
  sGeo.translate(0, 0, -1.55);
  // Orient along tangent of Bay 4 facing outward (+Z)
  sGeo.rotateY(fStern.rotY);
  sGeo.translate(fStern.x, 0, fStern.z);
  sternParts.push(sGeo);

  // 2) Valadier Buttress (1826) — positioned immediately West of surviving Bay 35 (spanning bays 36..38)
  // Authentic stepped 3-tier brick ARCADE buttress with real pierced Roman arches mimicking the 3 orders!
  const valParts: THREE.BufferGeometry[] = [];
  const tierDefs = [
    { y0: 0.9, h: 10.5, springY: 5.3, archW: 4.0 },
    { y0: 11.4, h: 11.85, springY: 6.5, archW: 3.9 },
    { y0: 23.25, h: 11.6, springY: 6.3, archW: 3.8 },
  ];
  const valSteps = [
    { bayIdx: 36, tiers: 3 },
    { bayIdx: 37, tiers: 2 },
    { bayIdx: 38, tiers: 1 },
  ];
  valSteps.forEach(({ bayIdx, tiers }) => {
    const f = frames[bayIdx];
    const hw = f.width * 0.52;
    for (let t = 0; t < tiers; t++) {
      const td = tierDefs[t];
      const sh = new THREE.Shape();
      const rA = td.archW * 0.5;
      sh.moveTo(-hw, 0);
      sh.lineTo(-rA, 0);
      sh.lineTo(-rA, td.springY);
      sh.absarc(0, td.springY, rA, Math.PI, 0, true);
      sh.lineTo(rA, 0);
      sh.lineTo(hw, 0);
      sh.lineTo(hw, td.h);
      sh.lineTo(-hw, td.h);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 2.85, bevelEnabled: false, curveSegments: 14 });
      g.translate(0, td.y0, -1.425);
      g.rotateY(f.rotY);
      g.translate(f.x, 0, f.z);
      valParts.push(g);
    }

    // Diagonal triangular brick buttress cap crowning each stepped Valadier bay (tall side against Bay 35 = +X!)
    const topY = tierDefs[tiers - 1].y0 + tierDefs[tiers - 1].h;
    const capS = new THREE.Shape();
    capS.moveTo(-hw, 0);
    capS.lineTo(hw, 0);
    capS.lineTo(hw, 11.2);
    capS.closePath();
    const capGeo = new THREE.ExtrudeGeometry(capS, { depth: 2.75, bevelEnabled: false });
    capGeo.translate(0, topY, -1.375);
    capGeo.rotateY(f.rotY);
    capGeo.translate(f.x, 0, f.z);
    valParts.push(capGeo);
  });

  return {
    sternGeo: mergeSafe(sternParts),
    valadierGeo: mergeSafe(valParts),
  };
}
