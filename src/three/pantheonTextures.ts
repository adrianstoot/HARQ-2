import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
  roughnessMap?: THREE.Texture;
  normalMap?: THREE.Texture;
  // Optional two-tone mineral palette, expressed in linear light.
  palette?: [THREE.Color, THREE.Color, number];
}

export interface PantheonTextureLibrary {
  opusTestaceum: PBRTextureSet;
  travertine: PBRTextureSet;
  graniteGrey: PBRTextureSet;
  granitePink: PBRTextureSet;
  marbleWhite: PBRTextureSet;
  polishedWhite: PBRTextureSet;
  gialloAntico: PBRTextureSet;
  pavonazzetto: PBRTextureSet;
  porphyry: PBRTextureSet;
  serpentino: PBRTextureSet;
  concreteStucco: PBRTextureSet;
  leadRoof: PBRTextureSet;
  bronzeAged: PBRTextureSet;
  terracottaTile: PBRTextureSet;
  timberCedar: PBRTextureSet;
  rossoAntico: PBRTextureSet;
  breccia: PBRTextureSet;
  neroAntico: PBRTextureSet;
  sanpietrini: PBRTextureSet;
  erodedBrick: PBRTextureSet;
  artwork: Record<string, THREE.Texture>;
  portraits: Record<string, THREE.Texture>;
  patina: THREE.Texture;
  weather: THREE.Texture;
  ready: Promise<void>;
  refine: (interior: boolean) => Promise<void>;
  friezeInscription: THREE.CanvasTexture;
  concreteStratigraphy: THREE.CanvasTexture;
  dispose: () => void;
}

/** Deterministic fast PRNG for repeatable, authentic mineral textures */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tileable 2D value noise */
function makeValueNoise(seed: number, grid = 32) {
  const rand = mulberry32(seed);
  const tbl = new Float32Array(grid * grid);
  for (let i = 0; i < tbl.length; i++) tbl[i] = rand();

  const sample = (x: number, y: number) => {
    const gx = ((x % grid) + grid) % grid;
    const gy = ((y % grid) + grid) % grid;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const x1 = (x0 + 1) % grid;
    const y1 = (y0 + 1) % grid;
    const fx = gx - x0;
    const fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const v00 = tbl[y0 * grid + x0];
    const v10 = tbl[y0 * grid + x1];
    const v01 = tbl[y1 * grid + x0];
    const v11 = tbl[y1 * grid + x1];
    const ix0 = v00 + (v10 - v00) * sx;
    const ix1 = v01 + (v11 - v01) * sx;
    return ix0 + (ix1 - ix0) * sy;
  };

  return (u: number, v: number, octaves = 4) => {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      val += sample(u * grid * freq, v * grid * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return val / norm;
  };
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/** Crystalline Speckled Granite / Imperial Porphyry */
function createCrystallineStone(
  seed: number,
  baseRGB: [number, number, number],
  speckLight: [number, number, number],
  speckDark: [number, number, number],
  roughness: number,
  repeatX = 2,
  repeatY = 3,
): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  const cRgh = document.createElement('canvas');
  cCol.width = cBmp.width = cRgh.width = size;
  cCol.height = cBmp.height = cRgh.height = size;

  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const gR = cRgh.getContext('2d')!;
  const imgC = gC.createImageData(size, size);
  const imgB = gB.createImageData(size, size);
  const imgR = gR.createImageData(size, size);

  const rand = mulberry32(seed);
  const macro = makeValueNoise(seed + 33, 12);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const m = macro(x / size, y / size, 3);
      const grain = rand();
      let r = baseRGB[0] * (0.88 + m * 0.24);
      let g = baseRGB[1] * (0.88 + m * 0.24);
      let b = baseRGB[2] * (0.88 + m * 0.24);

      if (grain > 0.78) {
        const k = (grain - 0.78) / 0.22;
        r = r * (1 - k * 0.65) + speckLight[0] * k * 0.65;
        g = g * (1 - k * 0.65) + speckLight[1] * k * 0.65;
        b = b * (1 - k * 0.65) + speckLight[2] * k * 0.65;
      } else if (grain < 0.24) {
        const k = (0.24 - grain) / 0.24;
        r = r * (1 - k * 0.62) + speckDark[0] * k * 0.62;
        g = g * (1 - k * 0.62) + speckDark[1] * k * 0.62;
        b = b * (1 - k * 0.62) + speckDark[2] * k * 0.62;
      }

      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, r));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, g));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, b));
      imgC.data[idx + 3] = 255;

      const bv = Math.round(115 + grain * 45 + (m - 0.5) * 35);
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = bv;
      imgB.data[idx + 3] = 255;

      const rv = Math.max(20, Math.min(245, 215 + roughness * 36 + (grain - 0.5) * 45));
      imgR.data[idx] = imgR.data[idx + 1] = imgR.data[idx + 2] = rv;
      imgR.data[idx + 3] = 255;
    }
  }

  gC.putImageData(imgC, 0, 0);
  gB.putImageData(imgB, 0, 0);
  gR.putImageData(imgR, 0, 0);

  return {
    map: finalizeTex(cCol, repeatX, repeatY, true),
    bumpMap: finalizeTex(cBmp, repeatX, repeatY, false),
    roughnessMap: finalizeTex(cRgh, repeatX, repeatY, false),
  };
}

/** Weathered Roman Lead Roof Plates with standing seams (planchas de plomo engatilladas) */
function createLeadRoof(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  const cRgh = document.createElement('canvas');
  cCol.width = cBmp.width = cRgh.width = size;
  cCol.height = cBmp.height = cRgh.height = size;

  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const gR = cRgh.getContext('2d')!;
  const noise = makeValueNoise(303, 18);

  const imgC = gC.createImageData(size, size);
  const imgB = gB.createImageData(size, size);
  const imgR = gR.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = noise(x / size, y / size, 4);
      const v = 115 + (n - 0.5) * 52 + 6*Math.sin(13*Math.floor(x/64)+3*Math.floor(y/128));
      const idx = (y * size + x) * 4;
      imgC.data[idx] = v * 1.07;
      imgC.data[idx + 1] = v;
      imgC.data[idx + 2] = v * .94;
      imgC.data[idx + 3] = 255;
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = 125 + (n - 0.5) * 30;
      imgB.data[idx + 3] = 255;
      imgR.data[idx] = imgR.data[idx + 1] = imgR.data[idx + 2] = 148 + (n - 0.5) * 55;
      imgR.data[idx + 3] = 255;
    }
  }
  gC.putImageData(imgC, 0, 0);
  gB.putImageData(imgB, 0, 0);
  gR.putImageData(imgR, 0, 0);

  // Standing seams (vertical ribs) and horizontal overlaps
  const cols = 8;
  for (let c = 0; c < cols; c++) {
    const xx = (c * size) / cols;
    gC.fillStyle = 'rgba(40,44,50,0.42)';
    gC.fillRect(xx, 0, 4, size);
    gC.fillStyle = 'rgba(215,220,228,0.32)';
    gC.fillRect(xx + 4, 0, 2, size);
    gB.fillStyle = '#ffffff';
    gB.fillRect(xx, 0, 5, size);
  }
  for (let r = 0; r < 4; r++) {
    const yy = (r * size) / 4;
    gC.fillStyle = 'rgba(35,38,44,0.28)';
    gC.fillRect(0, yy, size, 3);
    gB.fillStyle = '#505050';
    gB.fillRect(0, yy, size, 3);
  }

  return {
    map: finalizeTex(cCol, 1, 1, true),
    bumpMap: finalizeTex(cBmp, 1, 1, false),
    roughnessMap: finalizeTex(cRgh, 1, 1, false),
  };
}

/** Structural Aged Timber / Cedar Grain */
function createTimberCedar(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const noise = makeValueNoise(404, 16);
  const imgC = gC.createImageData(size, size);
  const imgB = gB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const streak = noise((x / size) * 0.25, (y / size) * 3.5, 4);
      const ring = Math.sin((y / size) * 28 + streak * 6) * 0.5 + 0.5;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = 118 + ring * 28 + (streak - 0.5) * 24;
      imgC.data[idx + 1] = 88 + ring * 22 + (streak - 0.5) * 18;
      imgC.data[idx + 2] = 62 + ring * 14 + (streak - 0.5) * 14;
      imgC.data[idx + 3] = 255;
      const bv = Math.round(110 + ring * 55);
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = bv;
      imgB.data[idx + 3] = 255;
    }
  }
  gC.putImageData(imgC, 0, 0);
  gB.putImageData(imgB, 0, 0);
  return {
    map: finalizeTex(cCol, 2, 1, true),
    bumpMap: finalizeTex(cBmp, 2, 1, false),
  };
}

// A transparent decal allows masonry joints and patina to remain visible.
function createFriezeInscription() {
  const cv = document.createElement('canvas');
  cv.width = 4096;
  cv.height = 208;
  const g = cv.getContext('2d')!;
  g.textAlign = 'center';
  const line = (s: string, size: number, width: number, baseline: number, color: string) => {
    g.font = `400 ${size}px "Times New Roman", Georgia, serif`;
    g.save();
    g.translate(cv.width / 2, baseline);
    g.scale(width / g.measureText(s).width, 1);
    g.fillStyle = '#d9c6a9';
    g.fillText(s, 1, 2);
    g.fillStyle = '#211c13';
    g.fillText(s, -1.5, -1);
    g.fillStyle = color;
    g.fillText(s, 0, 0);
    g.restore();
  };
  line('M·AGRIPPA·L·F·COS·TERTIVM·FECIT', 155, 2960, 114, '#283731');
  line('IMP·CAES·L·SEPTIMIVS·SEVERVS·PIVS·PERTINAX·ARABICVS·ADIABENICVS·PARTHICVS·MAXIMVS·PONTIF·MAX·TRIB·POTEST·X·IMP·XI·COS·III·P·P·PROCOS·ET', 27, 2910, 169, '#77634f');
  line('IMP·CAES·M·AVRELIVS·ANTONINVS·PIVS·FELIX·AVG·TRIB·POTEST·V·COS·PROCOS·PANTHEVM·VETVSTATE·CORRVPTVM·CVM·OMNI·CVLTV·RESTITVERVNT', 27, 2910, 199, '#77634f');
  return finalizeTex(cv);
}

/**
 * Lynne Lancaster (2005) 6-Band Concrete Aggregate Stratigraphy for Axial Section Cut Poché
 * Y-axis maps linearly from foundation (-4.5 m) to oculus top (44.5 m) = 49 m total height.
 */
function createConcreteStratigraphyTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 2048;
  cv.height = 2048;
  const g = cv.getContext('2d')!;
  const rand = mulberry32(808);

  // Bands from bottom (y_world = -4.5) to top (y_world = 44.5)
  const yToPx = (yWorld: number) => Math.round(((44.5 - yWorld) / 49.0) * cv.height);

  const strata: { y0: number; y1: number; fill: string; speck: string; density: number }[] = [
    { y0: -4.5, y1: 0.0, fill: '#4e4841', speck: '#8d8578', density: 1.0 },   // I. Foundation: heavy travertine
    { y0: 0.0, y1: 12.8, fill: '#5f554c', speck: '#9d8c7b', density: 0.9 },   // II. Lower drum: travertine + tuff
    { y0: 12.8, y1: 21.65, fill: '#6c5a4f', speck: '#b48772', density: 0.8 }, // III. Attic drum: tuff + brick
    { y0: 21.65, y1: 30.8, fill: '#7c5c4e', speck: '#c98e74', density: 0.7 }, // IV. Dome haunch / step-rings: brick
    { y0: 30.8, y1: 38.2, fill: '#86786b', speck: '#bfb1a2', density: 0.55 }, // V. Mid dome: alternating brick + tuff
    { y0: 38.2, y1: 44.5, fill: '#a49b90', speck: '#d7d1c7', density: 0.4 },  // VI. Crown: volcanic tuff + pumice
  ];

  strata.forEach((s) => {
    const top = yToPx(s.y1);
    const bot = yToPx(s.y0);
    g.fillStyle = s.fill;
    g.fillRect(0, top, cv.width, bot - top + 1);

    // Procedural aggregate rubble stones (caementa)
    const count = Math.round((bot - top) * 49 * s.density);
    g.fillStyle = s.speck;
    for (let i = 0; i < count; i++) {
      const rx = rand() * cv.width;
      const ry = top + rand() * (bot - top);
      const rw = 1.2 + rand() * 4 * s.density;
      const rh = 1 + rand() * 2.8;
      const offset = rand() * 2;
      g.beginPath();
      for (let j = 0; j < 6; j++) {
        const a = offset + j * Math.PI / 3;
        g.lineTo(rx + rw * Math.cos(a) * (.65 + rand() * .45), ry + rh * Math.sin(a));
      }
      g.closePath();
      g.globalAlpha = .52 + rand() * .46;
      g.fillStyle = rand() < .28 ? '#211e19' : s.speck;
      g.fill();
    }
    g.globalAlpha = 1;

    // Crisp horizontal stratum boundary line
    g.strokeStyle = 'rgba(255,255,255,0.28)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, top);
    g.lineTo(cv.width, top);
    g.stroke();
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}


// Cache deterministic source canvases across visits. Each renderer still owns
// its texture handles, so destroying one studio cannot dispose another's maps.
const sources=new Map<string,PBRTextureSet>();
function cached(key:string,make:()=>PBRTextureSet):PBRTextureSet{
  let source=sources.get(key);
  if(!source){source=make();sources.set(key,source)}
  return {map:source.map.clone(),bumpMap:source.bumpMap.clone(),roughnessMap:source.roughnessMap?.clone()}
}

export function createPantheonTextureLibrary(progress?:(done:number,total:number)=>void): PantheonTextureLibrary {
  const manager = new THREE.LoadingManager();
  manager.onProgress=(_,done,count)=>progress?.(done,count);
  const ready = new Promise<void>(resolve => { manager.onLoad = resolve; });
  const loader = new THREE.TextureLoader(manager);
  const loaded = new Map<string, THREE.Texture>();
  const outside = new Set(['red_brick_plaster_patch_02','church_bricks_03','marble_cliff_05',
    'marble_rock_02','grey_plaster_02','old_sandstone_02','plaster_grey_04','rough_plaster_03']);
  const active = new Set<HTMLImageElement>();
  let disposed = false;
  // Keep the same texture sources for materials cloned during model assembly.
  async function upgrade(interior: boolean) {
    await ready;
    const queue = [...loaded.values()].filter(t=>t.name!=='hodegetria' && outside.has(t.name)!==interior);
    async function worker() {
      while (!disposed && queue.length) {
        const t = queue.shift()!;
        const image = new Image();
        active.add(image);
        try {
          image.src = 'assets/pantheon/'+t.name+'.jpg';
          await image.decode();
          if (disposed) return;
          // WebGL allocates immutable storage at the preview dimensions.
          t.dispose();
          t.image = image;
          fit(t, t.name);
          t.needsUpdate = true;
        } catch (error) {
          if(!disposed) console.warn('Pantheon texture',t.name,error);
        } finally { active.delete(image); }
      }
    }
    await Promise.all([worker(),worker()]);
  }
  let exteriorTask: Promise<void> | undefined, interiorTask: Promise<void> | undefined;
  async function refine(interior:boolean) {
    const exterior = exteriorTask ??= upgrade(false);
    if(interior) await (interiorTask ??= upgrade(true));
    await exterior;
  }
  function photo(name: string, x = 1, y = 1) {
    const key = name + '/' + x + '/' + y;
    const existing = loaded.get(key);
    if (existing) return existing;
    const url='assets/pantheon/' + (name==='hodegetria'?'hodegetria.png':'preview/'+name+'.jpg');
    const map=loader.load(url,t=>fit(t,name));
    map.name = name;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(x, y);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = name.startsWith('Marble') ? 16 : 8;
    loaded.set(key, map);
    return map;
  }
  function fit(t: THREE.Texture, name: string) {
      // Avoid oversized GPU allocations from full-resolution archival plates.
      // Keep the gallery sources untouched and limit only the GPU mip chain.
      const source=t.image as HTMLImageElement;
      const limit=name==='sarcophagus'||name==='josephAltar'||name==='madonna'?3072:4096;
      const ratio=limit/Math.max(source.width,source.height);
      if(ratio>=1)return;
      const surface=document.createElement('canvas');
      surface.width=Math.round(source.width*ratio);
      surface.height=Math.round(source.height*ratio);
      const ctx=surface.getContext('2d')!;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(source,0,0,surface.width,surface.height);
      t.image=surface;
  }
  function stone(map: THREE.Texture, dark?: number, light?: number, power = 1): PBRTextureSet {
    const set: PBRTextureSet = { map, bumpMap: map };
    if (dark !== undefined && light !== undefined)
      set.palette = [new THREE.Color(dark), new THREE.Color(light), power];
    return set;
  }
  const polishedNormal=photo('Marble012_NormalGL');
  const polishedRough=photo('Marble012_Roughness');
  polishedNormal.colorSpace=polishedRough.colorSpace=THREE.NoColorSpace;
  const sets = {
    opusTestaceum: stone(photo('red_brick_plaster_patch_02', 1, 4)),
    erodedBrick: stone(photo('church_bricks_03', 1, 2)),
    travertine: stone(photo('marble_cliff_05'), 0x645443, 0xfff4df, 0.54),
    graniteGrey: cached('graniteGrey',()=>createCrystallineStone(202, [147, 147, 136], [223, 219, 205], [28, 27, 26], 0.42, 2, 4)),
    granitePink: cached('granitePink',()=>createCrystallineStone(203, [162, 131, 118], [217, 180, 161], [52, 48, 47], 0.45, 2, 4)),
    marbleWhite: stone(photo('marble_rock_02'), 0x9a8b7b, 0xfff9ea, 0.68),
    polishedWhite: {...stone(photo('Marble012_Color')), normalMap:polishedNormal, roughnessMap:polishedRough},
    gialloAntico: stone(photo('Marble008_Color')),
    pavonazzetto: stone(photo('marble_rock_01'), 0x19162d, 0xfff6f1, 0.57),
    porphyry: cached('porphyry',()=>createCrystallineStone(207, [105, 46, 56], [203, 141, 128], [41, 12, 19], 0.32, 2, 2)),
    serpentino: stone(photo('marble_rock_03'), 0x091b1a, 0x8eafa1, 0.7),
    rossoAntico: stone(photo('marble_cliff_01'), 0x3e130b, 0xba593b, 0.88),
    breccia: stone(photo('Marble007_Color')),
    neroAntico: stone(photo('marble_rock_03'), 0x0d0d10, 0x83837a, 1.2),
    concreteStucco: stone(photo('grey_plaster_02'), 0x453b33, 0xd7c9b2, 0.67),
    leadRoof: cached('leadRoof',()=>createLeadRoof()),
    bronzeAged: cached('bronzeAged',()=>createCrystallineStone(211, [98, 79, 51], [162, 119, 77], [28, 34, 24], 0.35, 2, 2)),
    terracottaTile: stone(photo('old_sandstone_02'), 0x382219, 0xd39771, 0.62),
    timberCedar: cached('timberCedar',()=>createTimberCedar()),
    sanpietrini: stone(photo('old_sandstone_02')),
  };
  const friezeInscription = createFriezeInscription();
  const concreteStratigraphy = createConcreteStratigraphyTexture();
  const portraits: Record<string, THREE.Texture> = { joseph:photo('joseph'), madonna:photo('madonna'), anne:photo('anne'), agnes:photo('agnes') };
  // Independent plates keep the original detail at the inspection cameras.
  // Reserve the very large cylindrical panorama for the 360° viewer.
  const artwork: Record<string, THREE.Texture>={altar:photo('hodegetria'),Marble010_Color:photo('Marble010_Color')};
  for(const name of ['monaldi','benaglia','tomb','crucifix','raphael','annunciation','clemenza','shepherds','magi','lorenzo',
    'thomas','assumption','nicholas','coronation','mosaic','scripture','order','aedicule','chapelRoyal','sarcophagus','josephAltar']){
    artwork[name]=photo(name);
    artwork[name].wrapS=artwork[name].wrapT=THREE.ClampToEdgeWrapping;
  }
  portraits.anastasius=photo('anastasius');
  portraits.rasio=photo('rasio');
  const patina = photo('plaster_grey_04');
  const weather = photo('rough_plaster_03');
  return {
    ...sets, artwork, portraits, patina, weather, ready, refine, friezeInscription, concreteStratigraphy,
    dispose: () => {
      disposed = true;
      active.forEach(image=>image.removeAttribute('src'));
      const maps = new Set([friezeInscription, concreteStratigraphy, ...loaded.values()]);
      for (const set of Object.values(sets)) {
        maps.add(set.map);
        maps.add(set.bumpMap);
        if (set.roughnessMap) maps.add(set.roughnessMap);
      }
      maps.forEach(t => t.dispose());
    },
  };
}


// Common stone shader. A second, much larger weathering field breaks up
// repetition across adjacent ashlar blocks and continuous brick courses.
export function finishSurface(m: THREE.MeshStandardMaterial, set: PBRTextureSet, lib: PantheonTextureLibrary,
    mirror?: THREE.IUniform<THREE.Texture | null>, strength?: THREE.IUniform<number>) {
  const brick = set === lib.opusTestaceum || set === lib.erodedBrick;
  const ground = set === lib.sanpietrini;
  const granite=set===lib.graniteGrey||set===lib.granitePink;
  const metal=set===lib.leadRoof;
  const limestone=set===lib.travertine||set===lib.marbleWhite;
  const bond=set===lib.opusTestaceum;
  const veneer=set===lib.pavonazzetto||set===lib.serpentino;
  const breccia=set===lib.breccia, yellow=set===lib.gialloAntico;
  const bianco=set===lib.polishedWhite, rosso=!!mirror&&set===lib.porphyry;
  const variation = brick ? .41 : set === lib.concreteStucco ? 1.15 :
    set === lib.travertine || set === lib.graniteGrey || set === lib.granitePink ? .86 : .37;
  const [low, high, gamma] = set.palette ?? [new THREE.Color(), new THREE.Color(), 0];
  const vault = set === lib.concreteStucco;
  m.customProgramCacheKey = () => 'pantheon-stone-' + [brick, !!mirror, ground, vault,granite,metal,limestone,bond,veneer,breccia,yellow,bianco,rosso].map(Number).join('');
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      mineralLow: { value: low }, mineralHigh: { value: high }, stoneGamma: { value: gamma },
      patinaMap: { value: lib.patina }, stainStrength: { value: variation },
      mortarMap: { value: lib.weather },
      floorImage: mirror, floorIntensity: strength,
    });
    shader.vertexShader = 'varying vec3 stonePoint; varying vec4 projected;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', `
        #include <project_vertex>
        projected = gl_Position;
        vec4 pt = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          pt = instanceMatrix * pt;
        #endif
        stonePoint = (modelMatrix * pt).xyz;
      `);
    shader.fragmentShader = `
      varying vec3 stonePoint;
      varying vec4 projected;
      uniform vec3 mineralLow, mineralHigh;
      uniform float stoneGamma, stainStrength;
      uniform sampler2D patinaMap, mortarMap, floorImage;
      uniform float floorIntensity;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec4 sampleRock = texture2D(map, vMapUv);
        vec3 p = stonePoint;
        float density = dot(sampleRock.rgb, vec3(.32,.54,.14));
        ${veneer && !mirror ? `
          // Sample each slab in its own azimuth. Preserve the hewn veins at
          // real-world scale across box faces, round shafts and curved walls.
          float aStone=atan(p.x,p.z);
          float sector=floor(aStone*5.092958+.5);
          float theta=sector*.19634954;
          vec2 uvRock=vec2(dot(p.xz,vec2(cos(theta),-sin(theta))),p.y)*vec2(.52,.39)
                       +vec2(1.34,.77)*sector;
          uvRock.x+=.37*p.y;
          uvRock+=.073*texture2D(patinaMap,uvRock*.51).rg;
          float fissure=texture2D(map,uvRock).g;
          float flakes=texture2D(mortarMap,uvRock*1.94).g;
          float mineral=texture2D(map,uvRock.yx*2.15+.76).g;
          float iron=1.-smoothstep(.046,.195,.61*fissure+.39*mineral+.23*(flakes-.33));
          density=mix(density, fissure,.36);
          density=max(.023,density*(1.-.54*iron)*(.78+.46*flakes)+.105*(mineral-.38));
        ` : ''}
        ${breccia||yellow||bianco ? `
          // A second cut across the stone breaks up repeating figure. Use
          // metres for the large veins and the slab UV for polished grain.
          vec2 cut = ${mirror ? 'p.xz' : 'vec2(.71*p.x+.65*p.z-.31*p.y,p.y+.41*p.x-.36*p.z)'};
          vec3 grain = texture2D(map,cut*.253+vec2(.41,.19)).rgb;
          float vein = texture2D(mortarMap,cut*.34).g;
          ${breccia?`
            vec3 block = mix(sampleRock.rgb,grain,.39);
            float dark = 1.-smoothstep(.068,.231,block.g+.054*(vein-.34));
            sampleRock.rgb = mix(block*vec3(1.69,1.35,1.42),vec3(.034,.026,.043),dark*.88);
          `:yellow?`
            sampleRock.rgb = mix(sampleRock.rgb,grain,.21)*${mirror?'vec3(4.01,3.77,1.91)+vec3(.155,.056,.013)':'vec3(2.06,2.38,2.02)'};
          `:`
            float pale = smoothstep(.21,.59,sampleRock.g);
            sampleRock.rgb *= vec3(1.54,1.49,1.31) * mix(.74,1.23,pale);
          `}
        `:''}
        if (stoneGamma > .0) {
          float f = clamp(pow(max(.00001, density) * 1.38, stoneGamma), 0., 1.);
          sampleRock.rgb = mix(mineralLow, mineralHigh, f);
        }
        vec2 st = ${brick ? 'vec2(atan(p.x, p.z) * 26.526, p.y)' :
          ground || mirror || vault ? 'p.xz' : 'vec2(p.x + p.z * .49, p.y - p.z * .83 + p.x * .21)'};
        float age = texture2D(patinaMap, st * .084).g;
        float wash = texture2D(patinaMap, st * .37 + .31).r;
        float stain = clamp((age - .295) * 1.5 + (wash - .31) * .68, -.45, .32);
        ${brick ? `
          vec3 worn = texture2D(mortarMap, st * vec2(.091,.08)).rgb;
          // Distinct brick courses and surviving mineral render. Evaluate the
          // wear field in metres so it continues between adjacent meshes.
          float jointY=${bond?'p.y':'vMapUv.y*2.75'};
          vec2 courses=vec2(${bond?'st.x':'vMapUv.x*6.1'}/.39,jointY/.084);
          courses.y+=.035*sin(.49*courses.x)+.32*(wash-.43);
          courses.x+=.45*mod(floor(courses.y),2.);
          float patchValue = texture2D(mortarMap,st*vec2(.031,.024)+.034*vec2(age,wash)).g;
          float arris=fract(sin(dot(mod(floor(courses),vec2(23.,17.)),vec2(13.45,29.24)))*934.57);
          vec2 edge=abs(fract(courses)-.5);
          float distinguish=1.-smoothstep(.38,1.3,fwidth(courses.y));
          float mortar=max(smoothstep(.35,.47,edge.y),.56*smoothstep(.43,.5,edge.x));
          vec3 tile=mix(vec3(.218,.11,.061),vec3(.363,.201,.117),mix(.47,arris,distinguish));
          tile=mix(tile,vec3(.415,.279,.164),mortar*.63*distinguish);
          float remnant=smoothstep(.055,.108,patchValue+.16*age+.077*wash-.371);
          vec3 lime=vec3(.421,.326,.237)*(.54+.83*worn.r);
          vec3 surface=mix(tile,lime,.85*remnant);
          sampleRock.rgb=surface*(.59+.41*min(1.15,density*2.47)+.20*worn.r);
        ` : ''}
        ${ground ? `
          sampleRock.a *= 1. - smoothstep(150.,400.,length(p.xz));
          sampleRock.rgb *= vec3(.37,.43,.52) * (.66 + .85*wash);
        ` : ''}
        // Joint shadows below cornices and irregular moisture tracks on exposed brick.
        ${brick ? `
          float runoff=texture2D(patinaMap,vec2(st.x*.28,st.y*.038)).r;
          float under=min(abs(p.y-12.12),min(abs(p.y-21.14),abs(p.y-29.93)));
          float foot=1.-smoothstep(.0,3.8+wash*2.,p.y);
          sampleRock.rgb*=vec3(1.,.962,.937)*(.77+.21*smoothstep(3.,27.,p.y))*(1.-.47*foot-.46*exp(-under*1.58));
          float scar=texture2D(mortarMap,st*vec2(.043,.061)+vec2(.062*wash,.034*age)).r;
          float spall=smoothstep(.245,.39,scar+.26*wash+.41*(runoff-.43)+.19*(age-.39));
          float crust=texture2D(mortarMap,st*vec2(.43,.58)+.7*vec2(0.,age)).g;
          float limewash=clamp(spall*.94-.31+.3*(crust-.31),0.,1.)*(1.-.71*smoothstep(23.,26.,p.y));
          vec3 intonaco=mix(vec3(.32,.199,.116),vec3(.73,.58,.41),smoothstep(.06,.61,crust));
          sampleRock.rgb=mix(sampleRock.rgb*vec3(1.,.945,.84),intonaco*(.59+.94*wash),.59*limewash);
          sampleRock.rgb*=max(.25,.97+.86*(runoff-.37)+.47*(wash-.3)+.43*(crust-.32));
          sampleRock.rgb*=1.-.44*(1.-smoothstep(.022,.11,crust));
          // Square putlog scars in the upper masonry.
          vec2 holes=vec2(st.x/1.82,(st.y-22.1)/1.44);
          vec2 q=abs(fract(holes)-.5);
          float seed=fract(sin(dot(floor(holes),vec2(17.16,41.57)))*43.7);
          float trace=(1.-smoothstep(.024,.051,max(q.x,q.y)))*step(.57,seed);
          sampleRock.rgb*=1.-.85*trace*smoothstep(21.3,25.,p.y)*(1.-smoothstep(29.3,31.,p.y));
        ` : `
          float pits=texture2D(mortarMap, st*.69).g;
          sampleRock.rgb *= .91 + .21 * pits + .08*wash;
        `}
        ${granite?`
          float streak=texture2D(mortarMap,st*vec2(.36,.073)+vec2(.031*wash,.12)).r;
          float amber=smoothstep(.46,.59,streak+.17*age+.023*wash);
          sampleRock.rgb=mix(sampleRock.rgb,vec3(.38,.25,.16),.32*amber);
          sampleRock.rgb*=vec3(1.05,1.,.99)*(.78+.46*streak);
          float quartz=texture2D(patinaMap,vec2(p.x*.62+p.z*.51,p.y*.31+p.x*.15)).r;
          sampleRock.rgb=mix(sampleRock.rgb,vec3(.78,.68,.53),.36*smoothstep(.57,.74,quartz+.13*wash));
          sampleRock.rgb*=1.-.32*exp(-abs(p.y-12.31)*1.6)-.2*exp(-abs(p.y-.7)*2.);
        `:''}
        ${limestone?`
          // Microcavities in the cornice and leaching at the foot of the portico.
          float pore=texture2D(mortarMap, st*2.36).r;
          float damp=texture2D(patinaMap,st*vec2(.97,.075)).g;
          float underside=exp(-abs(p.y-16.545)*2.)+.82*exp(-abs(p.y-14.34)*2.);
          float deposits=smoothstep(.27,.53,damp+.1*wash)*min(1.,underside+.47);
          sampleRock.rgb*=vec3(1.,.97,.94)*(.92+.19*pore-.30*deposits);
          sampleRock.rgb*=1.-.29*(1.-smoothstep(.062,.127,pore+.036*age));
        `:''}
        ${metal?`
          float rain=texture2D(mortarMap,p.xz*.06).r;
          float oxide=smoothstep(.32,.54,age+.28*rain+.26*wash);
          sampleRock.rgb*=mix(vec3(.73,.82,.95),vec3(1.28,1.05,.82),oxide);
        `:''}
        sampleRock.rgb *= 1. + stainStrength * stain;
        ${rosso?'sampleRock.rgb = sampleRock.rgb*.86 + vec3(.051,.031,.028);':''}
        diffuseColor *= sampleRock;
      #endif
    `).replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      ${bianco?'roughnessFactor = clamp(.275 + roughnessFactor * 1.65, .275, .59);':''}
    `).replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      #ifdef USE_MAP
        float rWall = length(stonePoint.xz);
        float inRoom = (1. - smoothstep(25.55,27.2,rWall)) * (1.-smoothstep(20.8,23.,stonePoint.y));
        float contacts = .58 + .42 * smoothstep(.0,.48,abs(stonePoint.y));
        float occlusion = mix(1.,.23 + .20 * (1.-smoothstep(19.2,23.8,rWall)),inRoom);
        float portico = (1.-smoothstep(14.8,17.4,abs(stonePoint.x))) * smoothstep(25.5,28.,stonePoint.z)
          * (1.-smoothstep(40.,48.,stonePoint.z)) * (1.-smoothstep(16.,21.,stonePoint.y));
        float recess = inRoom * smoothstep(19.,24.75,rWall);
        occlusion *= 1. - .62*portico;
        reflectedLight.directDiffuse *= (1.-.67*portico)*(1.-.42*recess);
        reflectedLight.directSpecular *= 1.-.7*portico;
        ${mirror ? `
          // Occlusion at the foot of the columns and the stepped plinths.
          float bayAngle=floor(atan(p.x,p.z)*1.273239545+.5)*.7853981634;
          vec2 principal=vec2(sin(bayAngle),cos(bayAngle));
          vec2 bayXZ=vec2(abs(dot(p.xz,vec2(principal.y,-principal.x))),dot(p.xz,principal));
          float dShaft=length(max(abs(bayXZ-vec2(1.63,21.21))-.69,vec2(.0)));
          float dPier=length(max(abs(bayXZ-vec2(4.74,21.05))-vec2(.73,.32),vec2(.0)));
          float dBase=length(max(abs(bayXZ-vec2(7.81,19.12))-vec2(1.76,.39),vec2(.0)));
          float dFloor=min(min(dShaft,dPier),dBase);
          float groundAO=1.-smoothstep(.0,.49,dFloor);
          groundAO*=1.-smoothstep(.78,.97,cos(bayAngle));
          reflectedLight.directDiffuse*=1.-.77*groundAO;
          contacts = .61-.51*groundAO;
          reflectedLight.directDiffuse *= .68;
          reflectedLight.directDiffuse *= .91+.16*age;
          if (floorIntensity > .0) {
            vec2 suv = projected.xy / projected.w * vec2(-.5,.5) + .5;
            float grazing = 1. - max(.0, dot(normal,normalize(vViewPosition)));
            vec3 reflected = textureLod(floorImage, suv, 1.1 + 1.7 * roughnessFactor + abs(stain)).rgb;
            reflectedLight.directSpecular += reflected * floorIntensity * (.025 + .129 * pow(grazing,3.3));
            reflectedLight.indirectSpecular *= .2;
          }
        ` : ''}
        reflectedLight.indirectDiffuse *= occlusion * contacts;
        reflectedLight.indirectSpecular *= occlusion;
        // Warm spill from the chapel luminaires. Project the lobes along
        // the eight exedra axes, shortening their range over the pavement.
        ${!ground&&!vault&&!mirror&&!metal ? `
          // Radial lighting rig for the six side chapels, apse and shrines.
          // Accumulate local wall bounce analytically instead of running
          // a full set of point lights on every pixel of the dome and floor.
          float angle=atan(p.x,p.z);
          float nearBay=floor(angle*1.273239545+.5)*.7853981634;
          vec2 axis=vec2(sin(nearBay),cos(nearBay));
          vec3 nw=inverseTransformDirection(normal,viewMatrix);
          float height=p.y;
          float offAxis=dot(p.xz,vec2(axis.y,-axis.x));
          float side=1.-smoothstep(.75,.99,abs(axis.y));
          float apse=1.-smoothstep(-.999,-.81,axis.y);
          vec3 lightPos=vec3(axis.x*22.85,8.94,axis.y*22.85);
          vec3 toLamp=lightPos-p;
          float hit=max(dot(nw,normalize(toLamp)),0.);
          float lamp=(.37+hit*1.3)/(1.+.18*dot(toLamp,toLamp));
          float wall= inRoom * smoothstep(15.,20.5,rWall);
          float front=1.-smoothstep(3.64,5.9,abs(offAxis));
          float well=smoothstep(20.3,23.65,rWall);
          float lantern=exp(-.115*pow(abs(height-9.17),2.));
          float altarPool=exp(-.18*pow(abs(height-14.5),2.));
          float shrine=exp(-.43*pow(abs(abs(offAxis)-8.),2.)-.14*pow(abs(height-6.1),2.));
          float indirect=clamp(dot(nw,normalize(vec3(-5.,26.,7.)-p)),0.,1.);
          float eave=1.-.43*exp(-abs(height-10.62)*3.)-.38*exp(-abs(height-20.46)*4.);
          vec3 sky=vec3(.108,.151,.30)*(.09+1.12*indirect);
          vec3 spill=side*front*vec3(1.,.476,.151)*(lamp*1.17+well*(.108+2.01*lantern));
          spill+=apse*front*vec3(1.,.655,.307)*(.25*lamp + altarPool*(.36+.77*well));
          spill+=vec3(1.02,.573,.158)*shrine;
          float warm= .06+.05*sin(17.*angle)+.046*cos(9.*angle+.55);
          reflectedLight.indirectDiffuse += diffuseColor.rgb * wall * contacts * eave *
            (sky + spill + vec3(1.,.714,.395)*warm) * (.82+.58*wash);
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.084,.058,.039)*portico;
          reflectedLight.indirectSpecular+=spill*.011*wall*pow(max(dot(nw,normalize(toLamp)),0.),6.);
          float cornice=(.31*exp(-abs(height-10.63)*2.1)+.4*exp(-abs(height-20.43)*2.2)+.18*exp(-abs(height-7.04)*2.3));
          reflectedLight.indirectDiffuse*=1.-wall*cornice;
        ` : ''}
        ${vault ? `
          // Warm light reflected from the marble floor and cool skylight
          // grazingly illuminating the opposing shoulders of the recesses.
          vec3 nWall = inverseTransformDirection(normal,viewMatrix);
          vec3 zenith = normalize(vec3(0.,44.,0.)-p);
          vec3 bounce = normalize(vec3(-14.,3.,5.)-p);
          float cool = smoothstep(-11.,21.,p.x + .26*p.z);
          float grazingSky = max(.0,dot(nWall,zenith));
          float grazingFloor = max(.0,dot(nWall,bounce));
          vec3 washLight = mix(vec3(.94,.8,.67),vec3(.59,.68,.86),cool);
          reflectedLight.indirectDiffuse *= .24;
          reflectedLight.directDiffuse *= washLight * .7;
          reflectedLight.indirectDiffuse += diffuseColor.rgb * (washLight *
            (.024 + .63 * grazingSky*grazingSky) + vec3(.19,.132,.093)*grazingFloor);
        ` : ''}
        ${brick ? `
          float facingWall = smoothstep(26.,27.4,rWall);
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.076,.063,.044) *
            facingWall * (.3+.7*smoothstep(.0,24.,p.y));
        ` : ''}
      #endif
    `);
  };
}
