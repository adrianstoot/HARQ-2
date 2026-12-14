import * as THREE from 'three';
import type { SURVEY } from './pantheonGeometry';

type Survey = typeof SURVEY;
type Point = [number, number, number];
type Profile = [number, number][];
type Sample = (u: number, v: number) => Point;
type Vertex = [number, number, number, number, number, number];
const { sin, cos, PI, hypot, sqrt, atan2, acos, asin } = Math;
const tau = PI * 2;
const mix = THREE.MathUtils.lerp;
const bays = 28;
const period = tau / bays;
const terrace = 30.8;
const collar = 4.635;
const radial = (t: number, y: number, r: number): Point => [r * sin(t), y, r * cos(t)];

/** Indexed patches share normals inside each face, with deliberately separate vertices at hard arrises. */
class Surface {
  private xyz: number[] = [];
  private uv: number[] = [];
  private rgb: number[] = [];
  private index: number[] = [];

  patch(cols: number, rows: number, vertex: (u: number, v: number) => Vertex, reverse = false) {
    for (let j = 0; j <= rows; ++j) {
      for (let i = 0; i <= cols; ++i) {
        const [x, y, z, u, v, s] = vertex(i / cols, j / rows);
        const k = this.xyz.length / 3;
        this.xyz.push(x, y, z);
        this.uv.push(u, v);
        this.rgb.push(s, s, s);
        if (!i || !j) continue;
        const a = k - cols - 2;
        const b = reverse ? k - 1 : a + 1;
        const c = reverse ? a + 1 : k - 1;
        this.index.push(a, b, k, a, k, c);
      }
    }
  }

  geometry() {
    const geo = new THREE.BufferGeometry();
    geo.setIndex(this.index);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.xyz, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.rgb, 3));
    geo.computeVertexNormals();
    return geo;
  }
}

// Aliberti & Alonso-Rodríguez, Nexus Network Journal (2017), tables 2–3.
// https://doi.org/10.1007/s00004-017-0339-7
// NE quadrant mean widths/arc heights and successive depths of sector 2, metres.
// The four reveals of A–D reduce to three in E. Values are repeated around the
// ideal sphere, rather than claiming the individual anisotropies were scanned.
const rows = [
  { base: 3.88, top: 3.77, h: 4.08, depths: [0.23, 0.19, 0.13, 0.12] },
  { base: 3.74, top: 3.48, h: 3.79, depths: [0.22, 0.18, 0.13, 0.12] },
  { base: 3.39, top: 3.02, h: 3.52, depths: [0.21, 0.18, 0.12, 0.10] },
  { base: 2.92, top: 2.50, h: 3.05, depths: [0.20, 0.16, 0.11, 0.07] },
  { base: 2.38, top: 2.02, h: 2.39, depths: [0.19, 0.15, 0.14] },
];

export function cofferRows(s: Survey) {
  const R = s.rIn;
  // Average of the Bern project's N–S and E–W diameters for the smooth crown.
  const gap = 0.84 / R;
  let p = acos((23.78 + 24.17) / (4 * R)) - 4 * gap - rows.reduce((a, r) => a + r.h / R, 0);
  return rows.map(row => {
    const p0 = p;
    const p1 = p0 + row.h / R;
    p = p1 + gap;
    return {
      ...row, p0, p1,
      a0: row.base / (2 * R * cos(p0)),
      a1: row.top / (2 * R * cos(p1)),
    };
  });
}
type Row = ReturnType<typeof cofferRows>[number];

function intrados(s: Survey, t: number, p: number): Point {
  return radial(t, s.hSpringing + s.rIn * sin(p), s.rIn * cos(p));
}

/** The reveals terminate on flat shuttering boards, not a series of concentric spheres.
 *  The soffit of each opening projects radially, while its sill is raked for a viewer
 *  on the floor. The small chamfers capture grazing light at the plaster edges. */
function cassette(s: Survey, row: Row, theta: number) {
  const { p0, p1, a0, a1, h, base, top, depths } = row;
  const R = s.rIn;
  const phi = (p0 + p1) / 2;
  const cp = cos(phi), sp = sin(phi), ct = cos(theta), st = sin(theta);
  const midplane = R - (h * h + base * base) / (16 * R);
  const sillSlope = 1.08 * Math.tan((PI / 2 - p0) / 2);
  const headSlope = Math.tan(h / (2 * R));
  const frame = (depth: number, inset: number, bevel = 0): Sample => {
    const z = midplane + depth;
    const bottomY = -h * 0.5 + depth * sillSlope + h * inset * 0.19 + bevel;
    const topY = h * 0.5 + depth * headSlope - h * inset * 0.17 - bevel;
    return (u, v) => {
      const y = mix(bottomY, topY, v);
      const halfWidth = mix(base, top, y / h + 0.5) * (0.5 - 0.234 * inset) - bevel;
      const x = (2 * u - 1) * halfWidth;
      const radius = z * cp - y * sp;
      return [st * radius + ct * x, s.hSpringing + z * sp + y * cp, ct * radius - st * x];
    };
  };
  const lip: Sample = (u, v) => intrados(s, theta + (2 * u - 1) * mix(a0, a1, v), mix(p0, p1, v));
  const faces: { sample: Sample; ao: number; reveal: boolean }[] = [{ sample: lip, ao: 1, reveal: false }];
  let depth = 0;
  depths.forEach((rise, i) => {
    const inset = i / (depths.length - 1);
    const exposure = 1 - inset * 0.32;
    depth += rise;
    faces.push(
      { sample: frame(depth - 0.015, inset, 0.006), ao: exposure * 0.61, reveal: true },
      { sample: frame(depth, inset, 0.019), ao: exposure * 0.48, reveal: true },
    );
    if (i + 1 < depths.length) {
      const next = (i + 1) / (depths.length - 1);
      faces.push(
        { sample: frame(depth, next, -0.015), ao: 0.97 * exposure, reveal: false },
        { sample: frame(depth + 0.014, next), ao: 1.02 * exposure, reveal: false },
      );
    }
  });
  return faces;
}

export function buildIntrados(s: Survey) {
  const ribs = new Surface(), recess = new Surface();
  const rings = cofferRows(s);
  const n = 6;
  // Equidistant polar UVs avoid a pinched seam at the crown and align the
  // plaster across each rib, even where the joint runs through a coffer.
  function stucco(pt: Point, ao: number, offset = 0): Vertex {
    const [x, y, z] = pt;
    const r = hypot(x, z);
    const scale = s.rIn * atan2(r, y - s.hSpringing) / (r * 5.85);
    const variation = 1 + 0.052 * sin(x * 1.44 + z * 0.78) * sin(z * 1.27 - y * 0.58)
      + 0.038 * sin(x * 3.47 - y * 1.94 + z * 2.11) + 0.058 * sin(x * 0.42 + y * 0.53 - z * 0.34);
    return [x, y, z, x * scale + offset, z * scale + offset * 0.59, ao * variation];
  }

  for (let i = 0; i < bays; ++i) {
    const axis = period * i;
    const sector = (u: number, a: number, span: number) => {
      if (span === 0) return mix(-period / 2, -a, u);
      if (span === 1) return (2 * u - 1) * a;
      return mix(a, period / 2, u);
    };
    function band(p0: number, p1: number, a0: number, a1: number, vertical: number, meridian = false) {
      // Use exactly the same samples around openings as on the continuous bands.
      // This keeps the silhouette watertight even with the sunlight at a low angle.
      for (const span of meridian ? [0, 2] : [0, 1, 2]) {
        ribs.patch(span === 1 ? n : 1, vertical, (u, v) => {
          const t = axis + sector(u, mix(a0, a1, v), span);
          const p = mix(p0, p1, v);
          const baseShade = 1 - 0.4 * Math.exp(-p * s.rIn * 2);
          return stucco(intrados(s, t, p), baseShade);
        }, true);
      }
    }

    let p = 0, half = rings[0].a0;
    for (const row of rings) {
      band(p, row.p0, half, row.a0, 2);
      band(row.p0, row.p1, row.a0, row.a1, n, true);
      p = row.p1;
      half = row.a1;

      const faces = cassette(s, row, axis);
      for (let j = 1; j < faces.length; ++j) {
        const a = faces[j - 1], b = faces[j];
        for (let edge = 0; edge < 4; ++edge) {
          const sample = (f: Sample, u: number) => {
            if (edge === 0) return f(u, 0);
            if (edge === 1) return f(1, u);
            if (edge === 2) return f(1 - u, 1);
            return f(0, 1 - u);
          };
          const ambient = b.reveal ? [1.05, 0.66, 0.42, 0.66][edge] : 1;
          recess.patch(n, 1, (u, v) => {
            const f = v ? b : a;
            const corner = 0.76 + 0.24 * Math.min(1, u * 5, (1 - u) * 5);
            return stucco(sample(f.sample, u), f.ao * ambient * corner, b.reveal ? v * 0.026 : 0);
          }, true);
        }
      }
      const back = faces[faces.length - 1];
      recess.patch(n, n, (u, v) => {
        const edge = Math.min(u, 1 - u, v, 1 - v);
        return stucco(back.sample(u, v), back.ao + 0.31 * Math.min(1, edge * 5));
      }, true);
    }
    band(p, acos(collar / s.rIn), half, period * 0.375, 18);
  }
  const ribsAndCrownGeo = ribs.geometry();
  const { position, normal } = ribsAndCrownGeo.attributes;
  for (let i = 0; i < position.count; ++i) {
    normal.setXYZ(i, -position.getX(i) / s.rIn, (s.hSpringing - position.getY(i)) / s.rIn, -position.getZ(i) / s.rIn);
  }
  return { ribsAndCrownGeo, cofferStepsGeo: recess.geometry() };
}

// Working reconstruction of the visible terraces, tied to the same endpoints
// as the axial section. The first buttress is appreciably broader than the rest.
const steps: Profile = [
  [25.40, 32.48], [24.20, 33.14], [23.02, 33.80], [21.81, 34.46],
  [20.62, 35.10], [19.43, 35.75], [18.23, 36.40],
];
const roofStart = 17.66;
const roofHeight = 36.45;
const roofEnd = 4.93;

function extrados(s: Survey) {
  // Determine the circle from the last terrace and the collar. An independent
  // sphere radius at this junction used to leave the roof floating in mid-air.
  const y1 = s.hOculusTop - 0.18;
  const cy = (roofHeight + y1) / 2 + (roofEnd ** 2 - roofStart ** 2) / (2 * (y1 - roofHeight));
  const radius = hypot(roofStart, roofHeight - cy);
  const a = acos(roofStart / radius), b = acos(roofEnd / radius);
  return (v: number, raise = 0): [number, number] => {
    const p = mix(a, b, v);
    return [(radius + raise) * cos(p), cy + (radius + raise) * sin(p)];
  };
}

/** A turned moulding with sharp transitions, continuous u, and metre-scaled v. */
function turn(mesh: Surface, profile: Profile, repeats: number, pitch: number, shade = 1, divisions = 224, opening = 0) {
  let run = 0;
  for (let i = 1; i < profile.length; ++i) {
    const [r0, y0] = profile[i - 1], [r1, y1] = profile[i];
    const length = hypot(r1 - r0, y1 - y0);
    const undercut = r1 > r0 ? 1 - 0.48 * (r1 - r0) / length : 1;
    mesh.patch(divisions, 1, (u, v) => {
      const t = opening + u * (tau - 2 * opening);
      const tint = 1 + 0.073 * sin(19 * t + y0) * cos(t * 61) + 0.043 * sin(t * 87);
      return [...radial(t, mix(y0, y1, v), mix(r0, r1, v)), repeats * u, (run + v * length) / pitch, shade * undercut * tint];
    });
    run += length;
  }
}

function collarProfile(s: Survey) {
  const opening = s.rOculus;
  const top = s.hOculusTop;
  const bottom = s.hSpringing + sqrt(s.rIn ** 2 - collar ** 2);
  // Follow the visible surface from above inwards, then down around the rolled lip.
  const crown: Profile = [
    [roofEnd, top - 0.18], [4.89, top - 0.15], [4.89, top - 0.08],
    [4.84, top - 0.08], [4.82, top - 0.02], [4.79, top], [opening + 0.03, top],
    [opening, top - 0.03], [opening, top - 0.085], [opening + 0.036, top - 0.135],
    [opening + 0.036, top - 0.18], [opening + 0.073, top - 0.21], [opening + 0.073, top - 0.26],
  ];
  const rim: Profile = [
    [opening + 0.073, bottom + 0.28], [opening + 0.039, bottom + 0.26],
    [opening + 0.039, bottom + 0.22], [opening, bottom + 0.20], [opening, bottom + 0.13],
    [opening + 0.013, bottom + 0.075], [opening + 0.055, bottom + 0.021],
    [opening + 0.102, bottom], [opening + 0.102, bottom - 0.042],
    [opening + 0.152, bottom - 0.042], [collar, bottom],
  ];
  const masonry = [crown[crown.length - 1], rim[0]];
  return { crown, rim, masonry };
}

export function buildExtrados(s: Survey) {
  const masonry = new Surface(), stone = new Surface(), lead = new Surface();
  const bronze = new Surface(), reveal = new Surface();
  let r = s.rOut, y = terrace;
  for (const [nextR, nextY] of steps) {
    turn(stone, [[r, y], [nextR, y + 0.05]], 32, 4.3, 0.82);
    turn(masonry, [[nextR, y + 0.05], [nextR, nextY - 0.135]], 28, 5.5, 0.77);
    turn(stone, [
      [nextR, nextY - 0.135], [nextR + 0.047, nextY - 0.115],
      [nextR + 0.047, nextY - 0.022], [nextR, nextY],
    ], 32, 4.3);
    r = nextR;
    y = nextY;
  }
  turn(stone, [[r, y], [roofStart, roofHeight]], 24, 4.3);
  const arc = extrados(s);
  // Match the eight standing seams of the lead atlas with narrow folded joints.
  const seams = 112;
  lead.patch(seams * 2, 36, (u, v) => {
    const [radius, height] = arc(v);
    const wear = 0.87 + 0.1 * cos(tau * (u * 41 - v * 0.46)) * sin(tau * u * 7) + 0.06 * sin(tau * (u * 11 + v));
    return [...radial(u * tau, height, radius), u * seams / 8, v * 3, wear];
  });
  for (let i = 0; i < seams; ++i) {
    const theta = i * tau / seams;
    lead.patch(2, 36, (u, v) => {
      const [radius, height] = arc(v, u === 0.5 ? 0.032 : -0.003);
      const t = theta + (u - 0.5) * 0.066 / radius;
      return [...radial(t, height, radius), t / tau * seams / 8 + 0.005, v * 3, u === 0.5 ? 1.05 : 0.57];
    });
  }
  const { crown, rim, masonry: liner } = collarProfile(s);
  turn(bronze, crown, 9, 2.4);
  turn(bronze, rim, 9, 2.4);
  turn(reveal, liner, 5, 5.5);
  return {
    stepRingsGeo: stone.geometry(), risersGeo: masonry.geometry(), leadSaucerGeo: lead.geometry(),
    oculusMetalGeo: bronze.geometry(), oculusRevealGeo: reveal.geometry(),
  };
}

/** Section through a meridian cutting the middle of the coffers. The same
 *  functions generate all contours of the rendered solid and the section fill. */
export function getDomeSection(s: Survey, sign: 1 | -1): Profile {
  const path: Profile = [];
  let previous = 0;
  const spherical = (p: number) => {
    for (let j = 1; j <= 10; ++j) {
      const [, y, z] = intrados(s, 0, mix(previous, p, j / 10));
      path.push([z, y]);
    }
  };
  for (const row of cofferRows(s)) {
    spherical(row.p0);
    const faces = cassette(s, row, 0);
    for (const f of faces.slice(1)) {
      const [, y, z] = f.sample(0.5, 0);
      path.push([z, y]);
    }
    for (const f of faces.reverse()) {
      const [, y, z] = f.sample(0.5, 1);
      path.push([z, y]);
    }
    previous = row.p1;
  }
  spherical(acos(collar / s.rIn));
  const { crown, rim } = collarProfile(s);
  path.push(...rim.reverse().slice(1), ...crown.reverse());
  const arc = extrados(s);
  for (let j = 35; j >= 0; --j) path.push(arc(j / 36));
  for (let i = steps.length - 1; i >= 0; --i) {
    const [r, h] = steps[i];
    path.push([r, h], [r, (i ? steps[i - 1][1] : terrace) + 0.05]);
  }
  path.push([s.rOut, terrace]);
  return path.map(([z, y]) => [sign * z, y]);
}

function weathering(t: number, y: number) {
  // Coarse run-off and damp at the plinth continue across the repeated brick maps.
  const wash = 0.13 * sin(61 * t + sin(9 * t) + 0.18 * y) + 0.105 * cos(13 * t - y * 0.41)
    + 0.17 * cos(3 * t + 0.36 * y) * sin(7 * t - 0.27 * y) + 0.12 * sin(118 * t) * sin(29 * t);
  const lip = Math.min(Math.abs(y - 12.35), Math.abs(y - 21.45), Math.abs(y - 30.15));
  return (0.95 + wash) * (1 - 0.47 * Math.exp(-lip * 3.25)) * (1 - 0.56 * Math.exp(-y * 0.93));
}

/** Keep all caps, chambers, passages and linings of the extrusions. The outer
 *  skin is replaced by a single set of courses with real window reveals. */
function removeOuterSkin(g: THREE.BufferGeometry, r: number) {
  const { position: p, normal: n } = g.attributes;
  const outer = (i: number) => Math.abs(hypot(p.getX(i), p.getZ(i)) - r) < 0.0001;
  const keep: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    if (Math.abs(n.getY(i)) < 0.01 && outer(i) && outer(i + 1) && outer(i + 2)) continue;
    keep.push(i, i + 1, i + 2);
  }
  g.clearGroups();
  g.setIndex(keep);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
}

export function buildRotundaWall(s: Survey, lower: THREE.BufferGeometry, upper: THREE.BufferGeometry) {
  const R = s.rOut;
  removeOuterSkin(lower, R);
  removeOuterSkin(upper, R);
  const brick = new Surface(), stone = new Surface();
  const wall = (t0: number, t1: number, y0: number, y1: number) => {
    const n = Math.ceil((t1 - t0) * 512 / tau);
    if (n <= 0 || y1 <= y0) return;
    brick.patch(n, Math.ceil(y1 - y0), (u, v) => {
      const t = mix(t0, t1, u), y = mix(y0, y1, v);
      return [...radial(t, y, R), 32 * t / tau, y / 5.5, weathering(t, y)];
    });
  };
  const aperture = (t: number, base: number, top: number, width: number) => {
    const half = width / (2 * R);
    const depth = 1.15;
    for (const dir of [-1, 1]) {
      brick.patch(1, 1, (u, v) => {
        const y = mix(base, top, v);
        return [...radial(t + dir * half, y, R - depth * u), depth * u / 5.5, y / 5.5, mix(0.52, 0.05, u)];
      }, dir === 1);
      const y = dir === 1 ? top : base;
      brick.patch(3, 1, (u, v) => [
        ...radial(t + (2 * u - 1) * half, y, R - depth * v),
        width * u / 5.5, depth * v / 5.5, mix(dir === 1 ? 0.28 : 0.72, 0.04, v),
      ], dir === 1);
    }
    brick.patch(3, 1, (u, v) => [
      ...radial(t + (2 * u - 1) * half, mix(base, top, v), R - depth), u * 0.25, v * 0.5, 0.026,
    ]);
    // Pale stone sills and worn jambs set into the upper red brickwork.
    const edge = 0.083 / R;
    for (const side of [-1, 1]) {
      stone.patch(1, 1, (u, v) => [
        ...radial(t + side * half + (side < 0 ? u - 1 : u) * edge, mix(base, top, v), R + 0.019),
        u * 0.03, v * 0.79, 0.65,
      ]);
      const y = side < 0 ? base - 0.094 : top;
      stone.patch(4, 1, (u, v) => [
        ...radial(t + (2 * u - 1) * (half + edge), y + 0.094 * v, R + 0.028), u * 0.5, v * 0.04, 0.74,
      ]);
    }
  };
  const gate = asin(3.65 / R);
  let t = gate;
  // Access to the six exposed ground-level pier chambers. The other two abut the pronaos.
  for (let i = 1; i < 7; ++i) {
    const axis = (i + 0.5) * PI / 4;
    const half = 0.61 / R;
    wall(t, axis - half, 0, s.hOrder);
    aperture(axis, 0, 2.55, 1.22);
    wall(axis - half, axis + half, 2.55, s.hOrder);
    t = axis + half;
  }
  wall(t, tau - gate, 0, s.hOrder);
  for (let i = 0; i < 16; ++i) {
    const axis = i * PI / 8;
    const start = axis - PI / 16, end = axis + PI / 16;
    if (i === 0 || i === 1 || i === 15) {
      wall(start, end, s.hOrder, terrace);
      continue;
    }
    const half = 0.475 / R;
    wall(start, axis - half, s.hOrder, terrace);
    wall(axis - half, axis + half, s.hOrder, 22.27);
    aperture(axis, 22.27, 24.36, half * 2 * R);
    wall(axis - half, axis + half, 24.36, terrace);
    wall(axis + half, end, s.hOrder, terrace);
  }
  // An inner return closes the upper masonry even when the dome is lifted off.
  turn(brick, [[R, terrace], [s.rIn + 1.06, terrace], [s.rIn + 1.06, s.hSpringing]], 32, 5.5, 0.79);

  // The lower brick string course gives way to two stone fascias supported
  // on projecting modillions. Each projection has a dark soffit and drip.
  turn(brick, [
    [R - 0.016, 12.15], [R + 0.086, 12.24], [R + 0.086, 12.33],
    [R + 0.18, 12.33], [R + 0.18, 12.44], [R + 0.29, 12.47],
    [R + 0.29, 12.64], [R + 0.34, 12.65], [R + 0.34, 12.74], [R - 0.016, 12.81],
  ], 32, 5.5, 0.78, 224, gate);
  for (const [level, depth, count] of [[21.96, 0.52, 216], [terrace, 0.79, 184]]) {
    turn(stone, [
      [R - 0.014, level - 0.74], [R + 0.07, level - 0.69], [R + 0.07, level - 0.61],
      [R + 0.12, level - 0.58], [R + 0.12, level - 0.33],
      [R + depth - 0.09, level - 0.33], [R + depth - 0.09, level - 0.225],
      [R + depth, level - 0.18], [R + depth, level - 0.063], [R + depth - 0.025, level],
      [R - 0.012, level],
    ], 36, 4.1, 0.66);
    for (let i = 0; i < count; ++i) {
      const axis = tau * i / count;
      const half = 0.22 * tau / count;
      const d = depth * (0.83 + 0.041 * sin(i * 43.1));
      const block = (u: number, v: number, w: number): Point =>
        radial(axis + (2 * u - 1) * half, level - 0.615 + v * 0.294, R + mix(0.086, d - 0.08 * (1 - v), w));
      const shade = 0.6 + 0.16 * sin(35.23 * i);
      stone.patch(1, 1, (u, v) => [...block(u, v, 1), i * 0.16 + u * 0.15, v * 0.14, shade]);
      stone.patch(1, 1, (u, w) => [...block(u, 0, w), i * 0.16 + u * 0.15, w * 0.15, shade * 0.56]);
      for (const side of [0, 1]) {
        stone.patch(1, 1, (w, v) => [...block(side, v, w), w * 0.12, v * 0.125, shade * 0.71], !!side);
      }
    }
  }
  return { facade: brick.geometry(), cornices: stone.geometry() };
}

/** G. Martines, The Conception and Construction of Drum and Dome, figs. 4.3–4.6.
 * The faces sit on the cylinder, rather than flat arches poking through it.
 * The running bond follows each archivolt, with one, two or three tile rings. */
export function buildBrickArches(s: Survey) {
  const mesh = new Surface();
  const R = s.rOut;
  function arch(t: number, y: number, radius: number, courses: number[], depth: number) {
    let r = radius;
    const n = Math.ceil(PI * (radius + 0.3) / 0.2);
    const point = (u: number, rad: number, projection: number): Point =>
      radial(t + rad * cos(PI * u) / R, y + rad * sin(PI * u), R + projection);
    const face = (r0: number, r1: number, z0: number, z1: number, shade: number) => {
      mesh.patch(n, 1, (u, v) => {
        const rad = mix(r0, r1, v);
        const wear = 0.96 + 0.17 * cos(u * 59 + y) + 0.11 * sin(97 * u + t * 9 + r);
        return [...point(u, rad, mix(z0, z1, v)), rad / 6.1, u * PI * r / 5.5, shade * wear];
      }, true);
    };
    for (let j = 0; j < courses.length; ++j) {
      const finish = r + courses[j];
      face(r, r + 0.026, 0.011, 0.049, 0.66);
      face(r + 0.026, finish - 0.016, 0.049, 0.049, j % 2 ? 1.12 : 0.96);
      face(finish - 0.016, finish, 0.049, 0.011, 0.6);
      r = finish;
    }
    // Returns into the wall and a back face preserve the arch-only study.
    for (const rad of [radius, r]) {
      mesh.patch(n, 1, (u, v) => [
        ...point(u, rad, mix(-depth, 0.011, v)), v * depth / 5.5, u * PI * rad / 5.5, 0.61,
      ], rad === radius);
    }
    mesh.patch(n, 1, (u, v) => [
      ...point(u, mix(radius, r, v), -depth), v * (r - radius) / 5.5, u * PI * radius / 5.5, 0.84,
    ]);
    for (const end of [0, 1]) {
      mesh.patch(1, 1, (u, v) => [
        ...point(end, mix(radius, r, u), mix(-depth, 0.011, v)), u / 5, v * depth / 5.5, 0.57,
      ], !!end);
    }
  }

  for (let i = 0; i < 8; ++i) {
    const axis = i * PI / 4;
    const pier = axis + PI / 8;
    if (i !== 0 && i !== 7) arch(pier, 3.03, 2.26, [0.59], 1.25);
    arch(pier, 13.16, 2.21, [0.59, 0.59], 1.25);
    arch(axis, 13.16, 5.90, [0.59, 0.59, 0.445], 1.26);
    arch(pier, 24.79, 2.16, [0.59, 0.59], 4.16);
    arch(axis, 22.97, 5.90, [0.59, 0.59], 4.72);
    for (const offset of [-3.35, 0, 3.35]) {
      if (i !== 0) arch(axis + offset / R, 13.16, 1.28, [0.385], 1.23);
      arch(axis + offset / R, 24.67, 1.28, [0.385], 3.85);
    }
  }
  return mesh.geometry();
}

