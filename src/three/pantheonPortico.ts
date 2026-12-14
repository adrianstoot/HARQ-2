import * as THREE from 'three';
import type { PantheonLayerKey } from '@/types/harq';
import type { PantheonMat, PantheonTag } from './pantheonDetails';
import type { PantheonTextureLibrary } from './pantheonTextures';
import { createAtticBaseGroup, createCorinthianCapitalGroup, createEntasisShaftGeometry, SURVEY } from './pantheonGeometry';

// Interaxial intervals of the laser scan, Aung & Bork, fig. 18
// (https://doi.org/10.1007/s00004-025-00843-x). A1 is to the viewer's left.
export const COL_X = [-16.01, -11.47, -6.85, -2.39, 2.50, 6.99, 11.42, 16.01];
export const ROW_Z = [47.1, 41.9, 36.7];
const H = SURVEY.podiumH + SURVEY.colBaseH + SURVEY.colShaftH + SURVEY.colCapH;
const TOP = H + SURVEY.entH;
const EAVE = 17.65;
const PITCH = THREE.MathUtils.degToRad(SURVEY.pitchDeg);
const slopeY = (x: number) => TOP + (EAVE - Math.abs(x)) * Math.tan(PITCH);
const BACK = 31.50;
const FRONT = ROW_Z[0] + .73;
const SIDE_AXES = [0, 2, 5, 7];

// Actual shaft radii in metres from Graßhoff & Berndt (2014), table 1.
// The three replacements are excluded from that survey. Use the mean there.
const SHAFTS = [
  [[.733, .642], [.738, .648], [.730, .632], [.733, .640], [.741, .655], [.741, .654], [.735, .643], [.760, .672]],
  [[.733, .642], [.753, .663], [.725, .642], [.736, .637]],
  [[.733, .642], [.729, .637], [.718, .627], [.739, .649]],
];

type Layers = Record<PantheonLayerKey, THREE.Group>;
type Mat = THREE.MeshStandardMaterial;

// One unit cube for repeated ornaments, metre-based UVs on larger blocks.
// Cache by size per model so stone detail retains a constant scale on long courses.
function masonry() {
  const shapes = new Map<string, THREE.BoxGeometry>();
  return (g: THREE.Group, mat: Mat, w: number, h: number, d: number,
    x: number, y: number, z: number, roll = 0) => {
    const small = Math.max(w, h, d) < 1;
    const key = small ? 'unit' : [w, h, d].join(',');
    let geo = shapes.get(key);
    if (!geo) {
      geo = small ? new THREE.BoxGeometry() : new THREE.BoxGeometry(w, h, d);
      const { uv } = geo.attributes;
      for (let i = 0; i < uv.count; i++) {
        const sx = small ? .18 : (i < 8 ? d : w) / 4;
        const sy = small ? .18 : (i >= 8 && i < 16 ? d : h) / 4;
        uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
      }
      shapes.set(key, geo);
    }
    const mesh = new THREE.Mesh(geo, mat);
    if (small) mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.rotation.z = roll;
    g.add(mesh);
    return mesh;
  };
}
type Block = ReturnType<typeof masonry>;

// Curved modillion with a rolled nose. It is reused on the horizontal and
// raking cornices, with a deeper projection under the sloping corona.
function makeModillion() {
  const cheek = new THREE.Shape();
  cheek.moveTo(0, .11);
  cheek.lineTo(.425, .11);
  cheek.bezierCurveTo(.47, .11, .466, -.018, .411, -.019);
  cheek.bezierCurveTo(.367, -.02, .389, .027, .342, .031);
  cheek.bezierCurveTo(.25, .051, .214, -.134, .111, -.13);
  cheek.lineTo(0, -.13);
  cheek.closePath();
  const geo = new THREE.ExtrudeGeometry(cheek, { depth: .292, bevelEnabled: false, curveSegments: 5 });
  geo.rotateY(-Math.PI / 2);
  geo.translate(.146, 0, 0);
  return geo;
}

function eggAndDart() {
  const egg = new THREE.SphereGeometry(1, 10, 7);
  const p = egg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const taper = .89 + p.getY(i) * .218;
    p.setXYZ(i, p.getX(i) * .084 * taper, p.getY(i) * .091, p.getZ(i) * .061 * taper);
  }
  egg.computeVertexNormals();
  const rim = new THREE.TorusGeometry(.098, .014, 4, 12, Math.PI);
  rim.rotateZ(Math.PI);
  return { egg, rim };
}

function stoneShape(group: THREE.Group, profile: THREE.Shape, mat: Mat, z: number, depth: number) {
  const geo = new THREE.ExtrudeGeometry(profile, { depth, bevelEnabled: false, curveSegments: 30 });
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .23, uv.getY(i) * .23);
  const piece = new THREE.Mesh(geo, mat);
  piece.position.z = z - depth;
  group.add(piece);
  return piece;
}

// Light mineral seams in the grey granite and narrow patches on the first
// three monoliths. The paths are estimated from the oblique façade photo.
// Each strip follows the entasis and is only a few millimetres off the stone.
function graniteInclusions(g: THREE.Group, mat: Mat, axis: number, low: number, high: number) {
  const paths: [number, number, number][][] = [
    [[-1.6, .277, .011], [-.85, .281, .012], [-.43, .287, .007], [.3, .285, .012], [.95, .29, .003]],
    [[-1.95, .713, .005], [-1.22, .659, .019], [-.84, .608, .020], [-.37, .592, .017], [.28, .619, .017], [.38, .694, .007], [.23, .772, .001]],
    [[-1.6, .728, .006], [-1.1, .735, .014], [-.68, .726, .009], [-.41, .732, .011], [.56, .737, .002]],
    [[-1.15, .235, .006], [-.4, .216, .014], [.25, .207, .008], [.84, .211, .001]],
  ];
  if (!paths[axis]) return;
  const profile = new THREE.CatmullRomCurve3(paths[axis].map(([a, t, w]) =>
    new THREE.Vector3(a * low, t * SURVEY.colShaftH, w)));
  const h = SURVEY.colShaftH / 16;
  const arc = (h * h + (low - high) ** 2) / (2 * (low - high));
  const geo = new THREE.PlaneGeometry(1, 1, 1, 96);
  const { position, uv } = geo.attributes;
  for (let i = 0; i <= 96; i++) {
    const u = i / 96, point = profile.getPoint(u), dir = profile.getTangent(u);
    const grain = .007 * Math.sin(i * 8.29) + .005 * Math.cos(i * 17.28);
    for (let j = 0; j < 2; j++) {
      const offset = (j * 2 - 1) * point.z + grain;
      const a = (point.x + dir.y * offset) / low;
      const y = point.y - dir.x * offset;
      const r = low + .003 - (arc - Math.sqrt(arc * arc - (y / 16) ** 2));
      position.setXYZ(i * 2 + j, Math.sin(a) * r, y, Math.cos(a) * r);
      uv.setXY(i * 2 + j, .3 + .011 * j, u);
    }
  }
  geo.computeVertexNormals();
  const seam = new THREE.Mesh(geo, mat);
  seam.position.set(COL_X[axis], SURVEY.podiumH + SURVEY.colBaseH, ROW_Z[0]);
  g.add(seam);
}

export function buildPantheonPortico(layers: Layers, textures: PantheonTextureLibrary, mat: PantheonMat, tag: PantheonTag) {
  const block = masonry();
  const base = mat('capitals', textures.travertine, { color: 0xe7dcca, roughness: .74, bumpScale: .024 });
  const marble = mat('capitals', textures.marbleWhite, { color: 0xcbbcac, roughness: .77, bumpScale: .018 });
  const grey = mat('columns', textures.graniteGrey, { color: 0xe3e3dc, roughness: .49, bumpScale: .021 });
  const pink = mat('columns', textures.granitePink, { color: 0xe2d6cf, roughness: .55, bumpScale: .02 });
  const quartz = mat('columns', textures.marbleWhite, { color: 0xcbbfac, roughness: .65, bumpScale: .012 });
  grey.vertexColors = pink.vertexColors = true;

  const paving = new THREE.Group();
  const joint = mat('columns', textures.travertine, { color: 0x645648, roughness: .81 });
  const slab = [0xd9cbb8, 0xd4c4ae, 0xe5d9c9, 0xc3b9ab].map(color =>
    mat('columns', textures.travertine, { color, roughness: .67, bumpScale: .02 }));
  // The present square has covered the ancient stair. Continue the threshold
  // into the rotunda without a step or a floating floor under the jambs.
  block(paving, joint, 34.2, .15, 21.7, 0, -.105, 37.3);
  // A low travertine edge finishes the stone platform on the three
  // exposed sides. The base is continuous under the entry colonnade.
  for(const [w,h,front,level] of [[34.22,.094,48.20,-.111],[34.42,.12,48.3,-.218],[34.6,.12,48.39,-.338]]){
    block(paving,slab[0],w,h,.34,0,level,front-.17);
    for(const sign of [-1,1])block(paving,slab[2],.24,h,front-26.79,sign*(w/2-.12),level,(front+26.11)/2);
  }
  block(paving,joint,34.24,.23,21.64,0,-.285,37.31);
  const dx = 34.2 / 21, dz = 21.7 / 15;
  for (let i = -10; i <= 10; i++) {
    for (let j = 0; j < 15; j++) {
      const t = (i * i * 41 + j * 7 + Math.abs(i * j * 19)) % 13;
      const b = block(paving, slab[t % 4], dx - .009, .036, dz - .009, i * dx, -.018, 26.45 + dz * (j + .5));
      if (t % 2) b.rotation.y = Math.PI;
    }
  }
  layers.porticoOrder.add(tag(paving, 'columns'));

  const shafts = new THREE.Group(), capitals = new THREE.Group();
  ROW_Z.forEach((z, row) => {
    SHAFTS[row].forEach(([low, high], i) => {
      const axis = row === 0 ? i : SIDE_AXES[i], x = COL_X[axis];
      const plinth = createAtticBaseGroup(.734, SURVEY.colBaseH, base);
      plinth.position.set(x, SURVEY.podiumH, z);
      const cap = createCorinthianCapitalGroup(high, SURVEY.colCapH, marble, row===0&&axis===3);
      cap.position.set(x, H - SURVEY.colCapH, z);
      capitals.add(plinth, cap);
      const geo = createEntasisShaftGeometry(SURVEY.colShaftH, low, high);
      const { position, uv } = geo.attributes;
      const rgb = [];
      for (let j = 0; j < position.count; j++) {
        const f = position.getY(j) / SURVEY.colShaftH;
        const weather = .97 - .32 * Math.exp(-f * 29) - .39 * Math.exp((f - 1) * 13)
          - .022 * ((row * 2 + i * 3) % 4);
        rgb.push(weather, weather, weather);
        uv.setX(j, uv.getX(j) + i * .291 + row * .197);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
      // The seventeenth-century replacement at the east corner reverses
      // the original colour arrangement of the three rows.
      const rose = row === 0 ? axis === 0 : axis !== 0;
      const shaft = new THREE.Mesh(geo, rose ? pink : grey);
      shaft.position.set(x, SURVEY.podiumH + SURVEY.colBaseH, z);
      shafts.add(shaft);
      if (row === 0) graniteInclusions(shafts, quartz, axis, low, high);
    });
  });
  layers.porticoOrder.add(tag(shafts, 'columns'), tag(capitals, 'capitals'));

  const order = new THREE.Group();
  const cornice = mat('entablature', textures.marbleWhite, { color: 0xd6c9b4, roughness: .63, bumpScale: .024 });
  const stone = mat('entablature', textures.travertine, { color: 0xded1b9, roughness: .68, bumpScale: .028 });
  const shade = mat('entablature', textures.travertine, { color: 0xa1917d, roughness: .85, bumpScale: .04 });
  const dark = mat('entablature', textures.travertine, { color: 0x675743, roughness: .94 });
  const { egg, rim } = eggAndDart();
  const modillion = makeModillion();
  // Three fascias, inscribed frieze, bead-and-reel, ovolo and projecting corona.
  const fascia: [number, number, Mat][] = [
    [.21, -.108, cornice], [.242, -.082, shade], [.29, -.048, stone],
    [.512, -.042, cornice], [.545, -.019, shade], [.599, .021, cornice],
    [1.01, .024, stone], [1.059, .059, shade], [1.105, .078, cornice],
    [1.146, .045, dark], [1.187, .094, stone], [2.242, .028, stone],
    [2.276, .055, dark], [2.311, .089, cornice], [2.449, .077, shade],
    [2.48, .151, cornice], [2.515, .194, stone], [2.688, .129, dark],
    [2.725, .577, shade], [2.812, .609, cornice], [2.845, .598, dark],
    [2.894, .667, stone], [SURVEY.entH, .7, cornice],
  ];
  function beam(length: number, x: number, z: number, angle: number, end: boolean) {
    const g = new THREE.Group();
    g.position.set(x, H, z);
    g.rotation.y = angle;
    let last = 0;
    for (const [y, proj, m] of fascia) {
      const depth = 1.458 + proj;
      // Stop each return against the front lintel instead of stacking two
      // cornices in the same piece of stone at the projecting corner.
      const len = end ? length + 2 * proj : length - 1.458;
      const offset = end ? 0 : Math.sign(angle) * .729;
      block(g, m, len, y - last, depth, offset, (last + y) / 2, proj - depth / 2);
      last = y;
    }
    const count = Math.round(length / .78);
    for (let i = 0; i < count; i++) {
      const u = length * ((i + .5) / count - .5);
      const bracket = new THREE.Mesh(modillion, stone);
      bracket.position.set(u, 2.568, .123);
      g.add(bracket);
      block(g, cornice, .386, .05, .473, u, 2.666, .354);
      block(g, shade, .27, .046, .205, u, 2.484, .248);
      block(g, cornice, .183, .041, .254, u, 2.536, .289, 0).rotation.x = -.35;
      for (let j = -1; j <= 1; j++) {
        const x = u + j * length / (3 * count);
        const bead = new THREE.Mesh(egg, cornice);
        bead.position.set(x, 2.389, .094);
        const border = new THREE.Mesh(rim, stone);
        border.scale.y = .79;
        border.position.set(x, 2.409, .124);
        g.add(bead, border);
        block(g, cornice, .031, .092, .051, x + .122, 2.405, .119);
      }
    }
    const divisions = Math.round(length / 2.92);
    for (let j = 1; j < divisions; j++) {
      block(g, shade, .014, 1.047, .015, length * (j / divisions - .5), 1.715, .029);
    }
    order.add(g);
  }
  const span = FRONT - BACK;
  beam(33.48, 0, FRONT, 0, true);
  for (const side of [-1, 1]) {
    beam(span, side * 16.74, (FRONT + BACK) / 2, side * Math.PI / 2, false);
  }

  // Narrow shadow joints at each bearing and framed soffits between them.
  function soffit(x: number, z: number, length: number, angle: number) {
    const g = new THREE.Group();
    g.position.set(x, H, z);
    g.rotation.y = angle;
    block(g, shade, length, .02, .763, 0, -.009, 0);
    block(g, stone, length - .16, .035, .575, 0, -.016, 0);
    for (const s of [-1, 1]) {
      block(g, cornice, length + .095, .061, .085, 0, -.029, s * .423);
      block(g, cornice, .085, .06, .838, s * (length / 2), -.029, 0);
      block(g, stone, length + .212, .032, .044, 0, -.015, s * .49);
    }
    order.add(g);
  }
  COL_X.forEach((x, i) => {
    const rows = SIDE_AXES.includes(i) ? ROW_Z : ROW_Z.slice(0, 1);
    rows.forEach((z, j) => {
      block(order, shade, 1.51, .044, 1.48, x, H - .009, z);
      block(order, stone, 1.56, .036, 1.526, x, H - .038, z);
      if (j === 0 && i > 0) soffit((x + COL_X[i - 1]) / 2, z, x - COL_X[i - 1] - 2.06, 0);
      if (rows.length === 3) soffit(x, z - 2.6, 3.13, Math.PI / 2);
    });
  });
  // Inscription is a cutout over the stone, so the marble courses remain visible.
  const letters = mat('entablature', null, { map: textures.friezeInscription, roughness: .67, side: THREE.FrontSide });
  letters.alphaTest = .28;
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(33, 1.62), letters);
  plaque.position.set(0, H + 1.46, FRONT + .048);
  plaque.name = 'Agrippa • Septimius Severus';
  order.add(plaque);

  // The inner architraves have masonry arcades above them. The real timber
  // roof is visible from below through three separate naves.
  for (const i of [2, 5]) {
    const x = COL_X[i], z = (ROW_Z[0] + BACK) / 2;
    block(order, stone, 1.32, .91, 15.6, x, H + .455, z);
    block(order, cornice, 1.55, .13, 15.6, x, H + .96, z);
    block(order, shade, 1.48, .096, 15.6, x, H + 1.06, z);
    block(order, stone, 1.68, .18, 15.6, x, H + 1.18, z);
    for (let j = 0; j < 3; j++) {
      const aisle = new THREE.Shape();
      aisle.moveTo(-2.6, 0);
      aisle.lineTo(-1.88, 0);
      aisle.lineTo(-1.88, 1.61);
      aisle.absarc(0, 1.61, 1.88, Math.PI, 0, true);
      aisle.lineTo(1.88, 0);
      aisle.lineTo(2.6, 0);
      aisle.lineTo(2.6, 4.93);
      aisle.lineTo(-2.6, 4.93);
      aisle.closePath();
      const arcade = stoneShape(order, aisle, shade, 1.22, 1.22);
      arcade.rotation.y = Math.PI / 2;
      arcade.position.set(x - .61, H + 1.27, BACK + 2.6 + j * 5.2);
    }
  }
  layers.porticoOrder.add(tag(order, 'entablature'));
  buildTympanum(layers.porticoOrder, block, textures, mat, tag);
  buildIntermediateBlock(layers.drumWalls, block, textures, mat, tag);
}

function buildTympanum(layer: THREE.Group, block: Block, textures: PantheonTextureLibrary, mat: PantheonMat, tag: PantheonTag) {
  const g = new THREE.Group();
  g.position.set(0, TOP, FRONT);
  const facings = [0xe8d8ba, 0xe2d3b8, 0xd7c9b0, 0xe7d9c2, 0xdcc9ad].map(color =>
    mat('pediment', textures.travertine, { color, roughness: .8, bumpScale: .024 }));
  const corona = mat('pediment', textures.marbleWhite, { color: 0xcac0b2, roughness: .75, bumpScale: .025 });
  const seam = mat('pediment', textures.travertine, { color: 0x847563, roughness: .85 });
  const recess = mat('pediment', textures.travertine, { color: 0x564738, roughness: .91 });
  const run = 17.12, rise = run * Math.tan(PITCH);
  const core = new THREE.Shape();
  core.moveTo(-run, 0);
  core.lineTo(0, rise);
  core.lineTo(run, 0);
  core.closePath();
  stoneShape(g, core, seam, -.141, 1.18);

  // The missing bronze relief left the ashlar bed joints and fixing scars exposed.
  // Pits are distributed deterministically, without claiming their surveyed locations.
  let seed = 126;
  function sample() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let j = 0; j < 8; j++) {
    const bottom = rise * j / 8 + .008, top = rise * (j + 1) / 8 - .008;
    const r0 = run - bottom / Math.tan(PITCH), r1 = run - top / Math.tan(PITCH);
    const n = Math.max(1, Math.round(2 * r1 / 3.66));
    for (let i = 0; i < n; i++) {
      const left = i === 0 ? -r0 : (i / n * 2 - 1) * r1 + .007;
      const right = i === n - 1 ? r0 : ((i + 1) / n * 2 - 1) * r1 - .007;
      const ashlar = new THREE.Shape();
      ashlar.moveTo(left, bottom);
      ashlar.lineTo(Math.max(-r1, left), top);
      ashlar.lineTo(Math.min(r1, right), top);
      ashlar.lineTo(right, bottom);
      ashlar.closePath();
      stoneShape(g, ashlar, facings[Math.floor(sample() * 5)], -.064 + .009 * sample(), .10);
    }
  }
  const pitGeo = new THREE.CircleGeometry(1, 7);
  const pits = new THREE.InstancedMesh(pitGeo, recess, 428);
  const temp = new THREE.Object3D();
  for (let i = 0; i < pits.count; i++) {
    const y = .23 + (rise - .64) * (1 - Math.sqrt(sample()));
    const x = (sample() * 2 - 1) * (run - y / Math.tan(PITCH) - .55);
    const size = .011 + .034 * sample() ** 3;
    temp.position.set(x, y, -.044);
    temp.scale.set(size, size * (.64 + sample()), 1);
    temp.rotation.z = Math.PI * sample();
    temp.updateMatrix();
    pits.setMatrixAt(i, temp.matrix);
  }
  g.add(pits);
  for (const [x, y] of [[-8.28, 1.77], [-4.33, 2.91], [-3.8, 1.41], [-.3, 5.13], [1.73, 3.15], [6.97, 1.72], [9.56, 1.24]]) {
    block(g, recess, .19, .145, .044, x, y, -.056);
    block(g, seam, .213, .042, .058, x, y - .073, -.043);
  }

  block(g, corona, 33.65, .098, .29, 0, .051, .009);
  block(g, seam, 33.48, .043, .199, 0, .12, -.006);
  const rakeLength = EAVE / Math.cos(PITCH);
  const modillion = makeModillion();
  for (const s of [-1, 1]) {
    const rake = new THREE.Group();
    rake.position.set(s * EAVE / 2, EAVE * Math.tan(PITCH) / 2, 0);
    rake.rotation.z = -s * PITCH;
    const bands: [number, number, number, Mat][] = [
      [-.68, .069, .18, corona], [-.61, .088, .24, facings[0]],
      [-.54, .046, .31, seam], [-.483, .092, .36, corona],
      [-.41, .048, .43, facings[3]], [-.324, .126, .34, seam],
      [-.24, .061, .5, corona], [-.188, .047, .55, facings[2]],
      [.005, .35, .39, recess], [.204, .061, 1.07, seam],
      [.32, .19, 1.11, corona], [.432, .05, 1.06, recess],
      [.495, .093, 1.145, facings[2]], [.565, .058, 1.24, corona],
      [.633, .1, 1.275, corona],
    ];
    // Miter the two rakes on the centreline. The lower courses must end at
    // the horizontal corona rather than cutting through its return below.
    for (const [y, height, d, m] of bands) {
      const slope = Math.tan(PITCH);
      const a = y - height / 2, b = y + height / 2;
      const elevation = (x: number, offset: number) => (EAVE - x) * slope + offset / Math.cos(PITCH);
      const extent = (offset: number) => EAVE + Math.min(offset * Math.sin(PITCH), offset / Math.sin(PITCH));
      const trim = new THREE.Shape();
      trim.moveTo(0, elevation(0, a));
      trim.lineTo(s * extent(a), elevation(extent(a), a));
      trim.lineTo(s * extent(b), elevation(extent(b), b));
      trim.lineTo(0, elevation(0, b));
      trim.closePath();
      stoneShape(g, trim, m, d - .31, d);
    }
    const count = 24;
    for (let j = 0; j < count; j++) {
      const x = rakeLength * ((j + .5) / count - .5);
      const bracket = new THREE.Mesh(modillion, corona);
      bracket.position.set(x, -.011, .062);
      bracket.scale.set(1, 1.28, 1.41);
      rake.add(bracket);
      block(rake, facings[1], .362, .061, .683, x, .149, .383);
      if (rakeLength / 2 - s * x > .54) block(rake, seam, .241, .088, .312, x, -.123, .234);
      if (rakeLength / 2 - s * x > 1.08) block(rake, facings[0], .165, .114, .141, x, -.32, .102);
      if (rakeLength / 2 - s * (x + .367) > 1.08) block(rake, facings[3], .165, .114, .141, x + .367, -.32, .102);
    }
    g.add(rake);
    // Return the raking sima around the eave and seal the roof edge.
    const mid = (BACK - FRONT) / 2;
    block(g, seam, .32, .295, FRONT - BACK + .51, s * 17.455, .135, mid + .255);
    block(g, corona, .349, .184, FRONT - BACK + .56, s * 17.544, .339, mid + .28);
    block(g, facings[2], .33, .079, FRONT - BACK + .61, s * 17.606, .466, mid + .305);
    block(g, corona, .316, .063, FRONT - BACK + .65, s * 17.64, .524, mid + .325);
    block(g, seam, .541, .146, .663, s * 17.297, -.056, .317);
  }
  // Palmette ridge termination.
  const metal = mat('pediment', textures.bronzeAged, { roughness: .61, metalness: .44 });
  const crest = EAVE * Math.tan(PITCH) + .71;
  for (let i = -3; i <= 3; i++) {
    block(g, metal, .049, .36 - Math.abs(i) * .036, .107, i * .067, crest + .111, .602, -.255 * i);
  }
  layer.add(tag(g, 'pediment'));
}

function buildIntermediateBlock(layer: THREE.Group, block: Block, textures: PantheonTextureLibrary, mat: PantheonMat, tag: PantheonTag) {
  const g = new THREE.Group();
  const brick = mat('block', textures.opusTestaceum, { roughness: .93, bumpScale: .049 });
  const panels = mat('block', textures.travertine, { color: 0xcbb89d, roughness: .75, bumpScale: .031 });
  const marble = mat('block', textures.marbleWhite, { color: 0xdcd3c0, roughness: .61, bumpScale: .027 });
  const capital = mat('block', textures.marbleWhite, { color: 0xbeb39f, roughness: .71, bumpScale: .024 });
  const shadow = mat('block', textures.travertine, { color: 0x91806b, roughness: .89, bumpScale: .034 });

  // One pierced wall. The two niches have a circular plan and a hemispherical
  // conch. The unbroken central passage meets the entrance in the drum.
  const exedraR = 2.82, exedraX = 11.46, spring = 8.18;
  const wall = new THREE.Shape();
  wall.moveTo(-17.10, 0);
  wall.lineTo(-exedraX - exedraR, 0);
  wall.lineTo(-exedraX - exedraR, spring);
  wall.absarc(-exedraX, spring, exedraR, Math.PI, 0, true);
  wall.lineTo(-exedraX + exedraR, 0);
  wall.lineTo(-3.75, 0);
  wall.lineTo(-3.75, 12.70);
  wall.lineTo(3.75, 12.70);
  wall.lineTo(3.75, 0);
  wall.lineTo(exedraX - exedraR, 0);
  wall.lineTo(exedraX - exedraR, spring);
  wall.absarc(exedraX, spring, exedraR, Math.PI, 0, true);
  wall.lineTo(exedraX + exedraR, 0);
  wall.lineTo(17.1, 0);
  wall.lineTo(17.1, H);
  wall.lineTo(-17.1, H);
  wall.closePath();
  stoneShape(g, wall, panels, BACK, BACK - 27.6);

  for (const sign of [-1, 1]) {
    const x = sign * exedraX;
    const cyma = new THREE.Mesh(new THREE.CylinderGeometry(exedraR, exedraR, spring, 64, 1, true,
      Math.PI / 2, Math.PI), brick);
    cyma.position.set(x, spring / 2, BACK);
    const conch = new THREE.Mesh(new THREE.SphereGeometry(exedraR, 40, 20, Math.PI, Math.PI, 0, Math.PI / 2), shadow);
    conch.position.set(x, spring, BACK);
    g.add(cyma, conch);
    for (const [height, depth, width] of [[.28, .56, .082], [1.32, .19, .092], [spring - .08, .16, .089]]) {
      const strip = new THREE.Mesh(new THREE.CylinderGeometry(exedraR - width, exedraR - width,
        depth, 48, 1, true, Math.PI / 2, Math.PI), marble);
      strip.position.set(x, height, BACK);
      g.add(strip);
    }
    for (const [r, w, d] of [[2.824, .052, .10], [2.91, .095, .08], [3.04, .066, .13]]) {
      const archive = new THREE.Shape();
      archive.moveTo(-r, 0);
      archive.absarc(0, 0, r, Math.PI, 0, true);
      archive.lineTo(r + w, 0);
      archive.absarc(0, 0, r + w, 0, Math.PI, false);
      archive.closePath();
      const arc = stoneShape(g, archive, marble, BACK + d, d + .039);
      arc.position.x = x;
      arc.position.y = spring;
      for (const edge of [-1, 1]) block(g, marble, w, spring, d, x + edge * (r + w / 2), spring / 2, BACK + d / 2);
    }
    const p = new THREE.Mesh(new THREE.CylinderGeometry(2.78, 2.80, 1.02, 48, 1, false, Math.PI / 2, Math.PI), panels);
    p.position.set(x, .51, BACK);
    g.add(p);
    block(g, shadow, 5.57, 1.01, .068, x, .505, BACK);
    block(g, marble, 5.72, .11, .38, x, 1.047, BACK + .045);
    // Wedge-shaped return, kept entirely outside the rotunda opening.
    const wedge = new THREE.Shape();
    const tangent = Math.asin(17.1 / SURVEY.rOut);
    wedge.moveTo(sign * 3.75, -27.60);
    for (let i = 0; i <= 18; i++) {
      const a = .135 + (tangent - .135) * i / 18;
      wedge.lineTo(sign * SURVEY.rOut * Math.sin(a), -SURVEY.rOut * Math.cos(a) + .09);
    }
    wedge.lineTo(sign * 17.1, -27.60);
    wedge.closePath();
    const returnWall = stoneShape(g, wedge, brick, 21.80, 21.80);
    returnWall.rotation.x = -Math.PI / 2;
  }
  block(g, brick, 34.2, 21.80 - H, BACK - 27.60, 0, (21.80 + H) / 2, (BACK + 27.60) / 2);
  // Fluted engaged pilasters at the ends of the aisles and around each corner.
  const pilaster = new THREE.Group();
  block(pilaster, panels, 1.39, H, .28, 0, H / 2, .068);
  const groove = new THREE.PlaneGeometry(1.33, SURVEY.colShaftH, 9 * 8, 1);
  const pos = groove.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = ((i % 73) % 8) / 7 * 2 - 1;
    pos.setZ(i, .286 - .066 * Math.sqrt(1 - t * t));
  }
  groove.computeVertexNormals();
  const fluting = new THREE.Mesh(groove, marble);
  fluting.position.y = SURVEY.colBaseH + SURVEY.colShaftH / 2;
  pilaster.add(fluting);
  const cap = createCorinthianCapitalGroup(.62, SURVEY.colCapH, capital);
  cap.scale.z = .466;
  cap.position.y = H - SURVEY.colCapH;
  pilaster.add(cap);
  for (const [w, y, h, d] of [[1.82, .122, .244, .53], [1.76, .305, .127, .495], [1.59, .421, .112, .41],
    [1.66, .53, .112, .49], [1.51, .626, .091, .42]]) block(pilaster, marble, w, h, d, 0, y, d / 2 - .027);
  for (const i of SIDE_AXES) {
    const pil = pilaster.clone();
    pil.position.set(COL_X[i], 0, BACK);
    g.add(pil);
  }
  for (const s of [-1, 1]) {
    for (const z of [23.68, 27.11, 30.54]) {
      const pil = pilaster.clone();
      pil.rotation.y = Math.PI / 2 * s;
      pil.position.set(s * 17.10, 0, z);
      g.add(pil);
    }
    for (const [y, h, d] of [[.21, .42, .32], [H + .18, .356, .36], [H + .49, .113, .45],
      [H + 1.66, .245, .45], [H + 1.81, .091, .51], [21.72, .27, .59]]) {
      block(g, panels, d, h, 9.71, 17.09 * s, y, 26.755);
    }
  }
  // The 'ghost' pediment is integrated into the masonry behind the tile roof.
  const outline = new THREE.Shape();
  outline.moveTo(-17.10, 21.8);
  outline.lineTo(0, 28.64);
  outline.lineTo(17.10, 21.8);
  outline.closePath();
  stoneShape(g, outline, brick, BACK, 4.87);
  for (const sign of [-1, 1]) {
    const rake = new THREE.Group();
    rake.rotation.z = -sign * PITCH;
    rake.position.set(sign * 8.55, 25.22, BACK);
    for (const [h, d, y] of [[.151, .35, -.39], [.083, .54, -.275], [.22, .71, .06], [.103, .85, .222]]) {
      block(rake, shadow, 18.83, h, d, 0, y, d * .45);
    }
    for (let i = 0; i < 23; i++) block(rake, panels, .282, .248, .398, (i - 11) * .79, -.143, .187);
    block(rake, brick, 18.73, .22, 5.1, 0, .079, -2.52);
    g.add(rake);
  }

  buildEntrance(g, block, textures, mat, marble, shadow, panels);
  layer.add(tag(g, 'block'));
}

function buildEntrance(g: THREE.Group, block: Block, textures: PantheonTextureLibrary, mat: PantheonMat,
  marble: Mat, shadow: Mat, panels: Mat) {
  const bronze = mat('block', textures.bronzeAged, { roughness: .49, metalness: .64, bumpScale: .017 });
  const patina = mat('block', textures.bronzeAged, { color: 0x8e9c90, roughness: .58, metalness: .54, bumpScale: .025 });
  const hinge = mat('block', null, { color: 0x8e784f, roughness: .48, metalness: .72 });
  const z = 30.90, w = 4.45, h = 7.53;
  const bossGeo = new THREE.SphereGeometry(.055, 9, 6);
  for (const sign of [-1, 1]) {
    block(g, panels, 1.39, 11.51, 1.11, 3.125 * sign, 5.755, z);
    block(g, bronze, .211, 10.826, .72, 2.33 * sign, 5.413, z);
    for (const [x, width, d] of [[2.55, .108, .148], [2.694, .132, .209], [3.282, .122, .223],
      [3.412, .083, .294], [3.563, .216, .34], [3.743, .109, .39]]) {
      block(g, marble, width, 11.06, d, x * sign, 5.53, 31.433 + d / 2);
    }
    // Leaves are rotated inward on their vertical pivots. The bronze panels
    // and studs are modelled on both faces for the view from the rotunda.
    const leaf = new THREE.Group();
    const wing = w / 2;
    const cx = -sign * wing / 2;
    block(leaf, patina, wing, h, .184, cx, h / 2, 0);
    for (const face of [-1, 1]) {
      for (const x of [-.981, .981]) {
        block(leaf, bronze, .242, h, .084, cx + x, h / 2, .12 * face);
        for (let i = 0; i < 16; i++) {
          const stud = new THREE.Mesh(bossGeo, hinge);
          stud.position.set(cx + x, .204 + i * .475, .16 * face);
          leaf.add(stud);
        }
      }
      for (const y of [.146, h / 2, h - .146]) block(leaf, bronze, wing, .287, .118, cx, y, .122 * face);
      for (const cy of [h / 4, h * 3 / 4]) {
        for (const edge of [-1, 1]) {
          block(leaf, bronze, .078, 3.185, .052, cx + edge * .765, cy, .111 * face);
          block(leaf, bronze, 1.576, .075, .052, cx, cy + edge * 1.572, .111 * face);
        }
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.164, .027, 7, 24), hinge);
      ring.position.set(cx - sign * .51, 2.56, .187 * face);
      leaf.add(ring);
    }
    leaf.position.set(sign * wing, SURVEY.podiumH, z);
    leaf.rotation.y = -sign * 1.34;
    g.add(leaf);
  }
  // Six openwork bronze transom panels.
  block(g, bronze, 4.88, .295, .538, 0, h + .148, z);
  block(g, patina, 4.89, .216, .567, 0, 10.685, z);
  const cellW = w / 6, cellH = .68;
  for (let j = 0; j <= 6; j++) block(g, bronze, .081, 2.76, .22, -w / 2 + j * cellW, 9.206, z);
  for (let i = 0; i < 6; i++) {
    const x = -w / 2 + (i + .5) * cellW;
    for (let j = 0; j < 4; j++) {
      const y = h + .295 + (j + .5) * cellH;
      block(g, bronze, cellW, .042, .146, x, y - cellH / 2, z);
      for (const side of [-1, 1]) block(g, bronze, .912, .043, .115, x, y, z, side * .747);
      const boss = new THREE.Mesh(bossGeo, hinge);
      boss.position.set(x, y, z + .055);
      g.add(boss);
    }
  }
  block(g, panels, 7.51, 1.954, 1.13, 0, 11.764, z);
  for (const [w, y, h, d] of [[6.92, 10.93, .242, 1.638], [7.62, 11.105, .094, 1.73],
    [7.83, 11.313, .31, 1.826], [8.14, 11.556, .168, 1.942],
    [8.3, 11.698, .117, 2.24], [8.53, 11.863, .211, 2.44], [8.75, 12.036, .124, 2.576]]) {
    block(g, y === 11.698 ? shadow : marble, w, h, d, 0, y, z);
  }
  for (let i = -10; i <= 10; i++) block(g, marble, .208, .26, .491, i * .38, 11.63, z + .95);
}

// Three timber truss units following Heinzelmann & Heinzelmann (2016),
// figs. 5–8. Tie beams bear on the inner masonry piers, not a solid ceiling.
export function buildPantheonRoof(layers: Layers, textures: PantheonTextureLibrary, mat: PantheonMat, tag: PantheonTag) {
  const block = masonry();
  const timber = mat('trusses', textures.timberCedar, { color: 0xad907c, roughness: .86, bumpScale: .039 });
  const iron = mat('trusses', textures.bronzeAged, { color: 0x746d67, roughness: .67, metalness: .56, bumpScale: .015 });
  const wood = mat('battens', textures.timberCedar, { color: 0xb39c88, roughness: .82, bumpScale: .037 });
  const clay = mat('tiles', textures.terracottaTile, { color: 0xcdc0ae, roughness: .83, bumpScale: .023 });
  const trusses = new THREE.Group(), battens = new THREE.Group(), tiles = new THREE.Group();
  const z0 = BACK - .03, z1 = FRONT - .17, depth = z1 - z0, zMid = (z0 + z1) / 2;
  for (const z of [BACK + .22, ROW_Z[2], ROW_Z[1], ROW_Z[0] - .75]) {
    const beam = (x1: number, y1: number, x2: number, y2: number, size: number) => {
      block(trusses, timber, Math.hypot(x2 - x1, y2 - y1), size, .38, (x1 + x2) / 2,
        (y1 + y2) / 2, z, Math.atan2(y2 - y1, x2 - x1));
    };
    const tieY = H + 6.37;
    beam(-7.12, tieY, 7.12, tieY, .38);
    beam(0, tieY, 0, slopeY(0) - .17, .278);
    for (const side of [-1, 1]) {
      const innerX = side * 6.93, outerX = side * 16.03;
      beam(innerX, TOP - .13, outerX, TOP - .13, .32);
      beam(innerX, TOP + .04, side * 11.46, slopeY(11.46) - .35, .29);
      beam(innerX, slopeY(innerX) - .16, side * 17.45, slopeY(17.45) - .16, .40);
      beam(0, slopeY(0) - .16, innerX, slopeY(innerX) - .16, .40);
      beam(side * 3.04, tieY, side * 3.04, slopeY(3.04) - .29, .263);
      beam(side * .32, tieY + .15, side * 3.04, slopeY(3.04) - .29, .222);
      block(trusses, iron, .364, .59, .436, side * 3.04, tieY, z);
      block(trusses, iron, .287, .48, .43, side * 15.58, TOP - .127, z);
    }
    block(trusses, iron, .42, .61, .437, 0, tieY, z);
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * 3.35;
    block(trusses, timber, .333, .28, depth, x, slopeY(x) + .189, zMid, -Math.sign(x) * PITCH);
  }
  // Closing fascia at the eaves and counterbattens.
  const length = EAVE / Math.cos(PITCH);
  const rows = 32, columns = 30;
  const tileLength = length / rows, tileWidth = depth / columns;
  for (const s of [-1, 1]) {
    block(trusses, timber, .441, .48, depth, s * (EAVE - .39), TOP + .206, zMid);
    block(battens, wood, .304, .266, depth, s * (EAVE - .23), TOP + .467, zMid);
    for (let j = 0; j < 23; j++) {
      block(battens, wood, length, .143, .128, s * EAVE / 2, slopeY(EAVE / 2) + .411,
        z0 + (j + .5) * depth / 23, -s * PITCH);
    }
    for (let j = 0; j < rows; j++) {
      const x = (j + .5) * EAVE / rows;
      block(battens, wood, .111, .071, depth, s * x, slopeY(x) + .523, zMid, -s * PITCH);
    }
  }

  // Lap each pan and cover the longitudinal joints with tapered semicircular
  // caps. Their crowns point up the roof normal on both slopes.
  const pan = new THREE.InstancedMesh(new THREE.BoxGeometry(tileLength + .045, .059, tileWidth), clay, 2 * rows * columns);
  const capGeo = new THREE.CylinderGeometry(.102, .129, tileLength + .068, 10, 1, false, -Math.PI / 2, Math.PI);
  capGeo.rotateX(-Math.PI / 2).rotateY(-Math.PI / 2);
  const caps = new THREE.InstancedMesh(capGeo, clay, 2 * rows * (columns + 1));
  const transform = new THREE.Object3D();
  const hue = new THREE.Color();
  let n = 0, k = 0;
  for (const s of [-1, 1]) {
    for (let i = 0; i < rows; i++) {
      const x = (i + .5) * EAVE / rows;
      for (let j = 0; j <= columns; j++) {
        const z = z0 + j * tileWidth;
        const tint = .91 + .081 * Math.sin(i * 42.39 + j * 13.29 + s * 3.64);
        hue.setRGB(tint, tint * .983, tint * .94);
        if (j < columns) {
          transform.position.set(s * x, slopeY(x) + .601, z + tileWidth / 2);
          transform.rotation.set(0, 0, -s * (PITCH - .033));
          transform.updateMatrix();
          pan.setColorAt(n, hue);
          pan.setMatrixAt(n++, transform.matrix);
        }
        transform.position.set(s * x, slopeY(x) + .618, z);
        transform.rotation.set(0, 0, -s * PITCH);
        if (s < 0) transform.rotateY(Math.PI);
        transform.updateMatrix();
        caps.setColorAt(k, hue);
        caps.setMatrixAt(k++, transform.matrix);
      }
    }
  }
  tiles.add(pan, caps);
  const ridgeGeo = new THREE.CylinderGeometry(.218, .248, tileWidth + .05, 14, 1, false, -Math.PI / 2, Math.PI);
  ridgeGeo.rotateX(-Math.PI / 2);
  for (let j = 0; j < columns; j++) {
    const ridge = new THREE.Mesh(ridgeGeo, clay);
    ridge.position.set(0, slopeY(0) + .617, z0 + (j + .5) * tileWidth);
    tiles.add(ridge);
  }
  layers.roofTrusses.add(tag(trusses, 'trusses'));
  layers.roofBattens.add(tag(battens, 'battens'));
  layers.roofTiles.add(tag(tiles, 'tiles'));
}
