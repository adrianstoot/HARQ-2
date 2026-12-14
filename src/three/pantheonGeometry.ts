import * as THREE from 'three';

/**
 * High-precision architectural geometry builders for the Roman Pantheon (1 unit = 1 meter).
 * Grounded in Kjeld de Fine Licht (1968), Mark Wilson Jones (2000/2015),
 * Lynne C. Lancaster (2005), and the Bern Digital Pantheon Project.
 */

export const SURVEY = {
  rIn: 21.65,         // Interior diameter = 43.30 m (≈ 147–150 Roman feet)
  wallThick: 6.2,     // Drum wall thickness ≈ 6.15–6.20 m
  rOut: 27.85,        // Exterior drum radius
  hOrder: 12.8,       // Height of interior lower Corinthian order + main entablature
  hSpringing: 21.65,  // Height of upper attic cornice = radius (inscribed sphere!)
  rOculus: 4.45,      // Oculus opening radius (Ø ≈ 8.90 m ≈ 30 Roman feet)
  hOculusTop: 44.35,  // Top of oculus compression ring
  foundationW: 7.3,   // Annular foundation width
  foundationD: 4.5,   // Annular foundation depth below y=0
  podiumH: 0,         // Modern entrance and floor use the same local datum
  colShaftH: 11.7,    // Nominal monolithic shaft, excluding base and capital
  colBaseH: 0.65,     // Attic base height
  colCapH: 1.85,      // Corinthian capital height
  entH: 2.95,         // Portico entablature height
  pitchDeg: 21.8,     // Authentic Pantheon pediment slope (~21.5°–22°)
};

import { buildIntrados, buildExtrados } from './pantheonDome';

export function createCarvedCofferedDomeGeometry() {
  return buildIntrados(SURVEY);
}

export function createExteriorDomeAndStepRings() {
  return buildExtrados(SURVEY);
}

/**
 * Helper to convert world (x, z) to 2D Shape (u, v) for rotation.x = -Math.PI/2 extrusion.
 * Under rotation.x = -PI/2: local (u, v, z_extrude) -> world (u, z_extrude, -v).
 */
function w2s(wx: number, wz: number): [number, number] {
  return [wx, -wz];
}

/**
 * Builds the TRUE CARVED LOWER ROTUNDA DRUM (y = 0 to y = 12.80 m):
 * - Real deep North entrance passageway
 * - Real deep South Main Semicircular Apse (4.45 m deep!)
 * - Real deep East & West Semicircular Exedrae (3.75 m deep!)
 * - Real deep 4 Diagonal Rectangular/Trapezoidal Exedrae (3.55 m deep!)
 * - 8 Real Hollow Internal Lightening Chambers punched inside the 8 structural piers!
 */
export function lowerDrumPlan() {
  const R_IN = SURVEY.rIn;
  const R_OUT = SURVEY.rOut;

  // Entrance half-angle at R_OUT and R_IN (3.65 m half-width -> 7.3 m wide passageway)
  const entHalfW = 3.65;
  const aOutStart = Math.asin(entHalfW / R_OUT);
  const aInStart = Math.asin(entHalfW / R_IN);

  const shape = new THREE.Shape();

  // 1) Trace OUTER circle clockwise from East side of North doorway (theta = aOutStart) to West side (2*PI - aOutStart)
  const outSteps = 512;
  for (let i = 0; i <= outSteps; i++) {
    const th = aOutStart + ((Math.PI * 2 - 2 * aOutStart) * i) / outSteps;
    const [u, v] = w2s(R_OUT * Math.sin(th), R_OUT * Math.cos(th));
    if (i === 0) shape.moveTo(u, v);
    else shape.lineTo(u, v);
  }

  // 2) Step INWARD along West jamb of North entrance to R_IN
  const [jwU, jwV] = w2s(R_IN * Math.sin(Math.PI * 2 - aInStart), R_IN * Math.cos(Math.PI * 2 - aInStart));
  shape.lineTo(jwU, jwV);

  // 3) Trace INNER rotunda perimeter backwards (from 2*PI - aInStart down to aInStart)
  // carving the 7 real deep exedrae directly into the wall!
  // Exedrae centers (going decreasing theta from 315° -> 45°):
  const exedrae: { deg: number; halfDeg: number; kind: 'semi' | 'rect' | 'apse'; depth: number }[] = [
    { deg: 315, halfDeg: 11.8, kind: 'rect', depth: 3.55 },
    { deg: 270, halfDeg: 12.2, kind: 'semi', depth: 3.85 },
    { deg: 225, halfDeg: 11.8, kind: 'rect', depth: 3.55 },
    { deg: 180, halfDeg: 12.6, kind: 'apse', depth: 4.55 },
    { deg: 135, halfDeg: 11.8, kind: 'rect', depth: 3.55 },
    { deg: 90, halfDeg: 12.2, kind: 'semi', depth: 3.85 },
    { deg: 45, halfDeg: 11.8, kind: 'rect', depth: 3.55 },
  ];

  let curDeg = 360 - THREE.MathUtils.radToDeg(aInStart);

  const pushArcDeg = (fromDeg: number, toDeg: number, segs = 10) => {
    for (let s = 1; s <= segs; s++) {
      const th = THREE.MathUtils.degToRad(fromDeg + ((toDeg - fromDeg) * s) / segs);
      const [u, v] = w2s(R_IN * Math.sin(th), R_IN * Math.cos(th));
      shape.lineTo(u, v);
    }
  };

  exedrae.forEach((ex) => {
    const startEdge = ex.deg + ex.halfDeg;
    const endEdge = ex.deg - ex.halfDeg;
    pushArcDeg(curDeg, startEdge, 32);

    const thCenter = THREE.MathUtils.degToRad(ex.deg);
    const thA = THREE.MathUtils.degToRad(startEdge);
    const thB = THREE.MathUtils.degToRad(endEdge);
    const dirX = Math.sin(thCenter);
    const dirZ = Math.cos(thCenter);
    const tanX = Math.cos(thCenter);
    const tanZ = -Math.sin(thCenter);

    if (ex.kind === 'rect') {
      // Deep rectangular exedra with crisp perpendicular reveals & back wall
      const pA = new THREE.Vector2(R_IN * Math.sin(thA), R_IN * Math.cos(thA));
      const pB = new THREE.Vector2(R_IN * Math.sin(thB), R_IN * Math.cos(thB));
      const dA = pA.clone().addScaledVector(new THREE.Vector2(dirX, dirZ), ex.depth);
      const dB = pB.clone().addScaledVector(new THREE.Vector2(dirX, dirZ), ex.depth);

      const [u1, v1] = w2s(dA.x, dA.y);
      const [u2, v2] = w2s(dB.x, dB.y);
      const [u3, v3] = w2s(pB.x, pB.y);
      shape.lineTo(u1, v1);
      shape.lineTo(u2, v2);
      shape.lineTo(u3, v3);
    } else {
      // Deep semicircular exedra / main apse (true semicircular back curve!)
      const chordHalf = R_IN * Math.sin(THREE.MathUtils.degToRad(ex.halfDeg));
      const baseDist = R_IN * Math.cos(THREE.MathUtils.degToRad(ex.halfDeg));
      const semiCenterX = dirX * (baseDist + (ex.kind === 'apse' ? 0.55 : 0.1));
      const semiCenterZ = dirZ * (baseDist + (ex.kind === 'apse' ? 0.55 : 0.1));
      const semiR = chordHalf * 0.96;

      const steps = 48;
      for (let k = 0; k <= steps; k++) {
        // Sweep from +tangent side around outward (+dir) to -tangent side
        const a = (k / steps) * Math.PI;
        const lx = Math.cos(a) * semiR;
        const ld = Math.sin(a) * ex.depth;
        const wx = semiCenterX + tanX * lx + dirX * ld;
        const wz = semiCenterZ + tanZ * lx + dirZ * ld;
        const [u, v] = w2s(wx, wz);
        shape.lineTo(u, v);
      }
      const [ub, vb] = w2s(R_IN * Math.sin(thB), R_IN * Math.cos(thB));
      shape.lineTo(ub, vb);
    }

    curDeg = endEdge;
  });

  // Finish final pier arc to East side of North doorway
  pushArcDeg(curDeg, THREE.MathUtils.radToDeg(aInStart), 32);
  shape.closePath();

  // 4) Punch the 8 REAL HIDDEN INTERNAL LIGHTENING CHAMBERS inside the 8 massive piers!
  const pierAnglesDeg = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];
  pierAnglesDeg.forEach((deg) => {
    const th = THREE.MathUtils.degToRad(deg);
    const dx = Math.sin(th);
    const dz = Math.cos(th);
    const tx = Math.cos(th);
    const tz = -Math.sin(th);
    const cx = dx * (R_IN + 3.25);
    const cz = dz * (R_IN + 3.25);

    // Authentic crescent-semicircular lightening chamber inside each pier
    const hole = new THREE.Path();
    const hw = 2.15;
    const hd = 1.45;
    const hSteps = 12;
    for (let k = 0; k <= hSteps; k++) {
      const a = (k / hSteps) * Math.PI;
      const wx = cx + tx * Math.cos(a) * hw + dx * Math.sin(a) * hd;
      const wz = cz + tz * Math.cos(a) * hw + dz * Math.sin(a) * hd;
      const [u, v] = w2s(wx, wz);
      if (k === 0) hole.moveTo(u, v);
      else hole.lineTo(u, v);
    }
    hole.closePath();
    shape.holes.push(hole);
  });

  return shape;
}

export function createCarvedLowerDrumGeometry(): THREE.BufferGeometry {
  const geo = new THREE.ExtrudeGeometry(lowerDrumPlan(), {
    depth: SURVEY.hOrder,
    bevelEnabled: false,
    curveSegments: 24,
  });
  // Rotate so extrusion depth runs along +Y (0 -> 12.80 m)
  geo.rotateX(-Math.PI / 2);
  return masonryUV(geo);
}

// Project brick courses in metres, not along the dominant axis of each
// triangle. Unwrap individual triangles crossing the atan2 seam at the apse.
function masonryUV(geo: THREE.ExtrudeGeometry) {
  const { position: p, normal: n, uv } = geo.attributes;
  const turn = Math.PI * 2;
  for (let i = 0; i < p.count; i += 3) {
    const ref = Math.atan2(p.getX(i), p.getZ(i));
    for (let j = i; j < i + 3; j++) {
      const x = p.getX(j), z = p.getZ(j);
      const raw = Math.atan2(x, z);
      const theta = raw + Math.round((ref - raw) / turn) * turn;
      if (Math.abs(n.getY(i)) > 0.9) uv.setXY(j, x / 5.5, z / 5.5);
      else if (Math.abs(n.getX(i) * x + n.getZ(i) * z) < 12)
        uv.setXY(j, Math.hypot(x, z) / 5.5, p.getY(j) / 5.5);
      else uv.setXY(j, theta * 32 / turn, p.getY(j) / 5.5);
    }
  }
  return geo;
}

/**
 * Builds the UPPER ATTIC DRUM (y = 12.80 m to y = 21.65 m):
 * Solid cylindrical concrete shell with the 8 upper-tier lightening chambers punched through.
 */
export function createAtticDrumGeometry(): THREE.BufferGeometry {
  const R_IN = SURVEY.rIn;
  const R_OUT = SURVEY.rOut;
  const h = SURVEY.hSpringing - SURVEY.hOrder; // 8.85 m

  const shape = new THREE.Shape();
  shape.absarc(0, 0, R_OUT, 0, Math.PI * 2, false);

  const innerHole = new THREE.Path();
  // Recesses for the axial vaults and the six open bays. The front
  // spandrels, reveals and window linings belong to the interior order.
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const half = i === 0 ? 3.75 : i === 4 ? 4.65 : 1.175;
    const depth = i === 0 ? 27.53 : i === 4 ? 26.3 : 22.85;
    const near = Math.sqrt(R_IN ** 2 - half ** 2);
    const pt = (u: number, v: number) => w2s(
      Math.cos(a) * u + Math.sin(a) * v, -Math.sin(a) * u + Math.cos(a) * v,
    );
    if (i === 0) innerHole.moveTo(...pt(-half, near));
    else innerHole.lineTo(...pt(-half, near));
    innerHole.lineTo(...pt(-half, depth));
    innerHole.lineTo(...pt(half, depth));
    innerHole.lineTo(...pt(half, near));
    const start = a + Math.asin(half / R_IN);
    const next = a + Math.PI / 4 - Math.asin((i === 3 ? 4.65 : i === 7 ? 3.75 : 1.175) / R_IN);
    for (let j = 1; j < 60; j++) {
      const b = start + (next - start) * j / 60;
      innerHole.lineTo(...w2s(Math.sin(b) * R_IN, Math.cos(b) * R_IN));
    }
  }
  innerHole.closePath();
  shape.holes.push(innerHole);

  // Upper tier internal lightening chambers inside the 8 piers
  const pierAnglesDeg = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];
  pierAnglesDeg.forEach((deg) => {
    const th = THREE.MathUtils.degToRad(deg);
    const dx = Math.sin(th);
    const dz = Math.cos(th);
    const tx = Math.cos(th);
    const tz = -Math.sin(th);
    const cx = dx * (R_IN + 3.25);
    const cz = dz * (R_IN + 3.25);

    const hole = new THREE.Path();
    const hw = 1.9;
    const hd = 1.3;
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * Math.PI;
      const wx = cx + tx * Math.cos(a) * hw + dx * Math.sin(a) * hd;
      const wz = cz + tz * Math.cos(a) * hw + dz * Math.sin(a) * hd;
      const [u, v] = w2s(wx, wz);
      if (k === 0) hole.moveTo(u, v);
      else hole.lineTo(u, v);
    }
    hole.closePath();
    shape.holes.push(hole);
  });

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: false,
    curveSegments: 256,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, SURVEY.hOrder, 0);
  return masonryUV(geo);
}

/**
 * True Vitruvian Entasis Column Shaft (subtle swelling at 1/3 height, tapering toward necking).
 */
export function createEntasisShaftGeometry(height: number, rBottom: number, rTop: number, fluted = false): THREE.BufferGeometry {
  // The unfluted monoliths start at the foot, the fluted shafts are centred.
  // Didyma construction: draw a circular arc at 1:16 height, then stretch
  // vertically. Graßhoff & Berndt, Decoding the Pantheon Columns, fig. 7.
  const h = height / 16;
  const delta = rBottom - rTop;
  const radius = (h * h + delta * delta) / (2 * Math.max(delta, 1e-6));
  const profile: THREE.Vector2[] = [];
  const ring = (r: number, y: number) => profile.push(new THREE.Vector2(r, y * height));
  ring(rBottom * 1.128, 0);
  ring(rBottom * 1.128, 0.006);
  ring(rBottom * 1.109, 0.008);
  ring(rBottom * 1.060, 0.009);
  ring(rBottom * 1.025, 0.012);
  ring(rBottom * 1.006, 0.016);
  for (let i = 0; i <= 16; i++) {
    const t = 0.022 + 0.955 * i / 16;
    ring(rBottom - (radius - Math.sqrt(radius * radius - t * t * h * h)), t);
  }
  ring(rTop * 1.010, 0.982);
  ring(rTop * 1.035, 0.985);
  ring(rTop * 1.090, 0.987);
  ring(rTop * 1.090, 0.989);
  ring(rTop * 1.062, 0.990);
  ring(rTop * 1.090, 0.991);
  ring(rTop * 1.108, 0.994);
  ring(rTop * 1.104, 0.997);
  ring(rTop * 1.076, 1);
  const slices = fluted ? 24 * 8 : 80;
  const geo = new THREE.LatheGeometry(profile, slices);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = Math.floor(i / profile.length);
    const t = position.getY(i) / height;
    uv.setY(i, fluted ? 1.65*t : t);
    if (!fluted) continue;
    // Seven chords trace each hollow, one flat strip separates the flutes.
    const a = (u % 8) / 7 * 2 - 1;
    const flute = Math.sqrt(Math.max(0, 1 - a * a));
    const mask = THREE.MathUtils.smoothstep(t, 0.016, 0.027)
      * (1 - THREE.MathUtils.smoothstep(t, 0.972, 0.982));
    const s = 1 - 0.067 * flute * mask;
    position.setXYZ(i, position.getX(i) * s, (t - 0.5) * height, position.getZ(i) * s);
  }
  if (fluted) {
    geo.computeVertexNormals();
    const normal = geo.attributes.normal;
    for (let j = 0; j < profile.length; j++) {
      const k = slices * profile.length + j;
      const seam = new THREE.Vector3().fromBufferAttribute(normal, j)
        .add(new THREE.Vector3().fromBufferAttribute(normal, k)).normalize();
      for (const i of [j, k]) normal.setXYZ(i, seam.x, seam.y, seam.z);
    }
  }
  return geo;
}

/** Square plinth, torus, paired scotiae with a double bead, upper torus and fillet. */
export function createAtticBaseGroup(rShaftBottom: number, totalH: number, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const plinthW = rShaftBottom * 2.78;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(plinthW, totalH * 0.30, plinthW), mat);
  plinth.position.y = totalH * 0.15;
  const profile = [
    [1.32, .30], [1.34, .31], [1.34, .35], [1.30, .35],
    [1.348, .367], [1.370, .401], [1.380, .44], [1.371, .48],
    [1.343, .514], [1.29, .536], [1.24, .541], [1.24, .565],
    [1.19, .575], [1.164, .604], [1.16, .64], [1.178, .663],
    [1.20, .671], [1.205, .69], [1.188, .705], [1.205, .72],
    [1.20, .737], [1.168, .745], [1.142, .766], [1.134, .793],
    [1.145, .82], [1.16, .83], [1.19, .833], [1.19, .85],
    [1.217, .861], [1.238, .892], [1.241, .92], [1.23, .95],
    [1.20, .972], [1.14, .98], [1.14, 1], [.97, 1],
  ].map(([r, y]) => new THREE.Vector2(r * rShaftBottom, y * totalH));
  const moldings = new THREE.Mesh(new THREE.LatheGeometry(profile, rShaftBottom > 0.4 ? 72 : 40), mat);
  g.add(plinth, moldings);
  return g;
}

/** Each order uses one shared, indexed carving. The neck radius and height
 *  are applied by the instance so the geometry also fits the smaller orders. */
const capitalCarvings = new WeakMap<THREE.Material, THREE.BufferGeometry>();

const foregroundCarvings = new WeakMap<THREE.Material, THREE.BufferGeometry>();

export function createCorinthianCapitalGroup(
  rNeck: number,
  capH: number,
  mat: THREE.Material,
  closeUp=false,
): THREE.Group {
  const group = new THREE.Group();
  const store=closeUp ? foregroundCarvings : capitalCarvings;
  let carving = store.get(mat);
  if (!carving) {
    const xyz: number[] = [], uv: number[] = [], rgb: number[] = [], index: number[] = [];
    type Sample = [x: number, y: number, z: number, ao: number];
    const tau = Math.PI * 2;
    const surface = (steps: number, rows: number, theta: number,
      at: (u: number, v: number) => Sample) => {
      const start = xyz.length / 3;
      const sn = Math.sin(theta), cs = Math.cos(theta);
      for (let j = 0; j <= rows; j++) {
        for (let i = 0; i <= steps; i++) {
          const [x, y, z, ao] = at(i / steps, j / rows);
          const wx = x * cs + z * sn, wz = z * cs - x * sn;
          xyz.push(wx, y, wz);
          uv.push(wx * .42 + wz * .23, y + wz * .16);
          const age= Math.sin(wx*8+wz*12+Math.sin(wx*34-y*43))*Math.cos(wz*13-y*26);
          const shade=Math.pow(ao,1.42)*(.91+.075*age+.07*Math.sin(wx*94+y*115+wz*132));
          rgb.push(shade,shade*.963,shade*.899);
          if (j === rows || i === steps) continue;
          const a = start + j * (steps + 1) + i, b = a + steps + 1;
          index.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    };
    const lathe = (points: number[][], sections: number) =>
      surface(sections, points.length - 1, 0, (u, v) => {
        const [r, y, shade] = points[Math.round(v * (points.length - 1))];
        return [r * Math.sin(u * tau), y, r * Math.cos(u * tau), shade];
      });
    lathe([[.95, 0, .60], [1.07, 0, .72], [1.08, .02, .87], [1.02, .035, .43],
      [1, .10, .45], [1.03, .4, .36], [1.10, .62, .41], [1.17, .74, .44],
      [1.27, .813, .52], [1.36, .827, .71], [1.36, .85, .58], [1.25, .859, .36]], 48);
    // Folded blades with serrated lobes, raised midribs and rolled tips.
    // The second row emerges from the spaces between the first eight leaves.
    const indent = [0, .03, .08, .14, .20, .26, .32, .38, .44, .50, .56, .63, .69, .75, .81, .87, .94, 1];
    const widths = [.64, .75, .79, .84, .98, .73, .94, 1, .69, .96, 1, .67, .91, .88, .61, .65, .49, .15];
    for (let j = 0; j < 16; j++) {
      const high = j % 2;
      const theta = j * tau / 16;
      // Carve the root into the bell rather than leaving a gap between blades.
      surface(6, 4, theta, (u, t) => {
        const s = 2 * u - 1;
        const rise = high ? .37 : .197;
        const groove = Math.cos(3 * Math.PI * s);
        return [s * (.15 + t * .055), .016 + t * rise,
          1.032 + .036 * t + .025 * groove - .071 * s ** 2, .47 + .151 * groove];
      });
      surface(closeUp?42:12, (indent.length - 1)*(closeUp?4:1), theta, (u, v) => {
        const p=v*(indent.length-1),k=Math.min(indent.length-2,Math.floor(p));
        const f=p-k;
        const t=THREE.MathUtils.lerp(indent[k],indent[k+1],f),s=2*u-1,a=Math.abs(s);
        const w=THREE.MathUtils.lerp(widths[k],widths[k+1],f*f*(3-2*f));
        const crease = Math.abs(Math.sin((3.72 * t + .016) * Math.PI));
        const fold = .5 + .5 * Math.cos(6 * Math.PI * a - 1.4 * a * crease);
        const curl = Math.max(0, (t - .74) / .26);
        const floret = Math.sin((t*28-a*5)*Math.PI + .35*Math.sin(j+v*5));
        const vein = .5+.5*Math.cos((a*6 - t*.91)*Math.PI);
        const groove = Math.exp(-Math.pow((a-.08)*37,2));
        const weather = closeUp ? .006*Math.cos(135*s+81*t)*Math.sin(59*t+j+36*s) : 0;
        const x = s*w*(.41+.055*high)*(1+floret*.07*a*a+.02*Math.cos(j+t*6));
        const y = .026 + high * .19 + (.404 + high * .045) *
          (t - .273 * curl ** 2 + .16 * a * (1 - curl) * (.54 + .46 * crease) - .026 * a * curl);
        const z = 1.012 + high * .051 + .137 * t + .337 * t ** 5 + .057 * Math.sin(curl * Math.PI)
          + .052 * fold + .046 * Math.exp(-a * 8) - .096 * a ** 2 + .064 * crease * a;
        const carved=closeUp?.015*floret*a+.038*vein-.018*groove+weather:0;
        const light=.21+.29*fold+.17*t+.105*crease+.129*vein-.17*groove+(a<.05?.105:0);
        return [x, y+weather*.39, z+carved, light];
      });
    }
    // A graduated spine carries each cauliculus up to two independent scrolls.
    // The tube's cross section is elliptical in the local xy plane.
    const tendril = (theta: number, steps: number,
      curve: (v: number) => [number, number, number, number]) => {
      surface(closeUp?14:7, steps*(closeUp?2:1), theta, (u, v) => {
        const [x, y, z, r] = curve(v);
        const [x0, y0] = curve(Math.max(0, v - .001));
        const [x1, y1] = curve(Math.min(1, v + .001));
        const alpha = Math.atan2((y1 - y0) * 2.72, x1 - x0);
        const projection = r * Math.cos(tau * u);
        return [x + projection * Math.sin(alpha), y - projection * Math.cos(alpha) / 2.72,
          z + r * Math.sin(tau * u), .69 + .18 * Math.sin(tau * u)];
      });
    };
    for (let face = 0; face < 4; face++) {
      const angle = face * Math.PI / 2;
      for (const sign of [-1, 1]) {
        tendril(angle, 6, v => [sign * (.4 + .25 * v), .37 + .26 * v,
          1.01 + .18 * v, .082 + .05 * v + .055 * Math.exp(-(((v - .83) * 12) ** 2))]);
        // Paired calyces support the two scrolls rising from each stalk.
        for (const branch of [-1, 1]) {
          surface(closeUp?24:6, closeUp?32:8, angle, (u, t) => {
            const s = 2 * u - 1;
            const curl = Math.sin(t * Math.PI);
            const vein = .5 + .5 * Math.cos(s * Math.PI * 3);
            const blade = s * (.062 + .117 * curl) * (.87 + .13 * Math.cos(t * Math.PI * 9));
            const x = sign * (.593 + branch * (.014 + (.54 + .084 * branch) * t ** 1.2 + blade));
            const y = .563 + .143 * t + .028 * curl - .034 * s * curl;
            const z = 1.235 + .183 * t + .033 * vein + .12 * t ** 7;
            return [x, y, z, .52 + .26 * vein + .12 * t];
          });
        }
        for (const outer of [true, false]) {
          const axis = outer ? 1.32 : .25, r = outer ? .236 : .148;
          const centre = outer ? .749 : .789, direction = outer ? 1 : -1;
          tendril(angle, 22, v => {
            const t = Math.max(0, (v - .3) / .7), lead = Math.min(1, v / .3);
            const arc = Math.PI * (1 - 2.63 * t);
            const dist = r * (1 - .9 * t);
            const x = .63 + (axis + direction * dist * Math.cos(arc) - .63) * lead;
            const y = .615 + (centre - .615) * lead ** 1.6 + dist * Math.sin(arc) / 2.72;
            return [sign * x, y, 1.174 + .122 * v + (outer ? .103 : -.012) * lead,
              (outer ? .087 : .069) * (1 - .55 * t)];
          });
        }
      }
      tendril(angle, 9, v => [.054 * Math.sin(tau * v), .571 + .335 * v, 1.174 + .16 * v, .047]);
      // Cavetto, band and crowning ogee follow the four concave abacus edges.
      const abacus = [
        [1.44, .845, .59], [1.53, .856, .85], [1.53, .874, .78],
        [1.48, .878, .56], [1.49, .903, .72], [1.53, .935, .82],
        [1.57, .944, .72], [1.57, .957, .85], [1.62, .967, .91],
        [1.64, .986, .90], [1.64, 1, .84],
      ];
      surface(14, abacus.length - 1, angle, (u, v) => {
        const [r, y, ao] = abacus[Math.round(v * (abacus.length - 1))];
        const s = u * 2 - 1;
        return [s * r, y, r - .304 * (1 - s * s), ao];
      });
      // Close the soffit of each projecting horn and the top of the abacus.
      for (const top of [false, true]) {
        const r = top ? 1.64 : 1.44;
        surface(14, 1, angle, (u, v) => {
          const s = 2 * u - 1, f = top ? 1 - v : v;
          return [s * r * f, top ? 1 : .845, (r - .304 * (1 - s * s)) * f, top ? .81 : .46];
        });
      }
      // Six-petalled fleuron on the face of each abacus.
      surface(closeUp?96:36, closeUp?17:5, angle, (u, v) => {
        const a = tau * u, petal = Math.cos(6 * a);
        const r = (.213 + .041 * petal) * v;
        return [r * Math.sin(a), .917 + r * Math.cos(a) / 2.72,
          1.438 + .04 * petal * v + .038 * Math.cos(tau * v) - .21 * v ** 7,
          .82 + .106 * petal - .21 * v ** 6];
      });
    }
    carving = new THREE.BufferGeometry();
    carving.setIndex(index);
    carving.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
    carving.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    carving.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
    carving.computeVertexNormals();
    store.set(mat, carving);
  }
  mat.vertexColors = true;
  const cap = new THREE.Mesh(carving, mat);
  cap.scale.set(rNeck, capH, rNeck);
  group.add(cap);
  return group;
}
