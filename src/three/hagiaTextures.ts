import * as THREE from 'three';
import { PBRTextureSet } from './pantheonTextures';

/**
 * 100% Offline Procedural PBR Texture Library for Hagia Sophia (AD 532–537 / 562).
 * Radiant Byzantine gold-tesserae mosaics, pale ochre/terracotta plaster exterior,
 * flat Byzantine brickwork with thick pink mortar joints, Proconnesian white-veined marble,
 * Thessalian green verde antico, Egyptian red porphyry, lead dome sheathing, and Ottoman limestone.
 */

export interface HagiaTextureLibrary {
  goldMosaic: PBRTextureSet;
  goldDomeRibs: PBRTextureSet;
  byzantineExterior: PBRTextureSet;
  byzantineBrick: PBRTextureSet;
  ashlarLimestone: PBRTextureSet;
  proconnesianMarble: PBRTextureSet;
  verdeAntico: PBRTextureSet;
  redPorphyry: PBRTextureSet;
  leadSheathing: PBRTextureSet;
  minaretStone: PBRTextureSet;
  dispose: () => void;
}

function makeNoise(seed: number, grid = 12) {
  let s = seed >>> 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const vals = new Float32Array(grid * grid);
  for (let i = 0; i < vals.length; i++) vals[i] = rnd();
  const sample = (u: number, v: number) => {
    const x = (((u % 1) + 1) % 1) * grid;
    const y = (((v % 1) + 1) % 1) * grid;
    const x0 = Math.floor(x) % grid;
    const y0 = Math.floor(y) % grid;
    const x1 = (x0 + 1) % grid;
    const y1 = (y0 + 1) % grid;
    const tx = x - Math.floor(x);
    const ty = y - Math.floor(y);
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    return (vals[y0 * grid + x0] * (1 - sx) + vals[y0 * grid + x1] * sx) * (1 - sy)
      + (vals[y1 * grid + x0] * (1 - sx) + vals[y1 * grid + x1] * sx) * sy;
  };
  return (u: number, v: number, oct = 4) => {
    let acc = 0, amp = 0.5, freq = 1, norm = 0;
    for (let o = 0; o < oct; o++) {
      acc += sample(u * freq, v * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return acc / norm;
  };
}

function toTex(c: HTMLCanvasElement, rx = 1, ry = 1, isColor = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Radiant Byzantine Gold-Leaf Glass Tesserae Mosaic Texture (shimmering tilted micro-tiles!) */
function createGoldMosaic(seed: number, withRibStripes: boolean, rx = 4, ry = 4): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n = makeNoise(seed, 16);

  const tiles = 32;
  const st = size / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const m = n(c / tiles, r / tiles, 3);
      const R = Math.round(184 + m * 52);
      const G = Math.round(142 + m * 46);
      const B = Math.round(58 + m * 30);
      gC.fillStyle = `rgb(${R},${G},${B})`;
      gC.fillRect(c * st + 1, r * st + 1, st - 2, st - 2);
      const bv = Math.round(115 + m * 105);
      gB.fillStyle = `rgb(${bv},${bv},${bv})`;
      gB.fillRect(c * st + 1, r * st + 1, st - 2, st - 2);
    }
  }

  // Ornamental Byzantine border bands & crimson/teal geometric rosettes
  gC.strokeStyle = 'rgba(116, 48, 34, 0.42)';
  gC.lineWidth = 10;
  gC.strokeRect(18, 18, size - 36, size - 36);

  if (withRibStripes) {
    // 40 radial dome mosaic ribs visual rhythm
    const ribs = 10;
    const rw = size / ribs;
    for (let i = 0; i < ribs; i++) {
      gC.fillStyle = 'rgba(112, 78, 32, 0.34)';
      gC.fillRect(i * rw, 0, rw * 0.22, size);
      gB.fillStyle = '#f0f0f0';
      gB.fillRect(i * rw, 0, rw * 0.22, size);
    }
  }

  return { map: toTex(cCol, rx, ry, true), bumpMap: toTex(cBmp, rx, ry, false) };
}

/** Iconic Hagia Sophia Exterior Terracotta-Pink Plaster & Banded Byzantine Masonry */
function createByzantineExterior(seed: number, rx = 4, ry = 3): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n = makeNoise(seed, 12);
  const imgC = gC.createImageData(size, size);
  const imgB = gB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const m = n(u, v, 4);
      // Warm Constantinople salmon-ochre lime-brick plaster with subtle weathered horizontal masonry bands
      const band = Math.sin(v * Math.PI * 16) > 0.65 ? 0.92 : 1.0;
      const shade = (0.88 + m * 0.2) * band;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.min(255, Math.round(206 * shade));
      imgC.data[idx + 1] = Math.min(255, Math.round(158 * shade));
      imgC.data[idx + 2] = Math.min(255, Math.round(126 * shade));
      imgC.data[idx + 3] = 255;
      const bv = Math.round(124 + (m - 0.5) * 65);
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = Math.max(0, Math.min(255, bv));
      imgB.data[idx + 3] = 255;
    }
  }
  gC.putImageData(imgC, 0, 0);
  gB.putImageData(imgB, 0, 0);
  return { map: toTex(cCol, rx, ry, true), bumpMap: toTex(cBmp, rx, ry, false) };
}

/** Byzantine Brick with Thick Hydraulic Pink Mortar Courses (mortar as thick as the bricks!) */
function createByzantineBrick(seed: number, rx = 5, ry = 4): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n = makeNoise(seed, 14);

  // Thick pinkish crushed-brick mortar
  gC.fillStyle = '#c8a694';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#707070';
  gB.fillRect(0, 0, size, size);

  const rows = 20;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const yy = r * rh;
    const cols = 5;
    const cw = size / cols;
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const m = n((c + 2) / cols, r / rows, 3);
      gC.fillStyle = `rgb(${Math.round(156 + m * 30)},${Math.round(84 + m * 24)},${Math.round(64 + m * 18)})`;
      gC.fillRect(c * cw + off + 3, yy + rh * 0.22, cw - 6, rh * 0.54);
      gB.fillStyle = '#d4d4d4';
      gB.fillRect(c * cw + off + 3, yy + rh * 0.22, cw - 6, rh * 0.54);
    }
  }
  return { map: toTex(cCol, rx, ry, true), bumpMap: toTex(cBmp, rx, ry, false) };
}

/** Weathered Slate-Gray Lead Dome Roofing with Radial Standing Seams */
function createLeadSheathing(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n = makeNoise(911, 14);

  const imgC = gC.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const m = n(x / size, y / size, 4);
      const v = Math.round(108 + m * 36);
      const idx = (y * size + x) * 4;
      imgC.data[idx] = v;
      imgC.data[idx + 1] = v + 3;
      imgC.data[idx + 2] = v + 8;
      imgC.data[idx + 3] = 255;
    }
  }
  gC.putImageData(imgC, 0, 0);
  gB.fillStyle = '#808080';
  gB.fillRect(0, 0, size, size);

  const seams = 16;
  const sw = size / seams;
  for (let i = 0; i < seams; i++) {
    gC.fillStyle = 'rgba(42, 46, 52, 0.45)';
    gC.fillRect(i * sw, 0, 3, size);
    gB.fillStyle = '#eaeaea';
    gB.fillRect(i * sw, 0, 4, size);
  }
  return { map: toTex(cCol, 4, 2, true), bumpMap: toTex(cBmp, 4, 2, false) };
}

function createVeinedMarble(
  seed: number,
  base: [number, number, number],
  vein: [number, number, number],
  veinStrength: number,
  ashlar: boolean,
  rx = 2,
  ry = 2,
): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n = makeNoise(seed, 12);
  const imgC = gC.createImageData(size, size);
  const imgB = gB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const m = n(x / size, y / size, 4);
      const w = Math.sin((x / size * 2.5 + y / size * 3.8 + m * 3.0) * Math.PI * 2);
      const k = Math.pow(Math.max(0, 1 - Math.abs(w)), 3.6) * veinStrength;
      const shade = 0.88 + m * 0.2;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, base[0] * shade * (1 - k) + vein[0] * k));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, base[1] * shade * (1 - k) + vein[1] * k));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, base[2] * shade * (1 - k) + vein[2] * k));
      imgC.data[idx + 3] = 255;
      const bv = Math.round(132 + (m - 0.5) * 46 - k * 30);
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = Math.max(0, Math.min(255, bv));
      imgB.data[idx + 3] = 255;
    }
  }
  gC.putImageData(imgC, 0, 0);
  gB.putImageData(imgB, 0, 0);

  if (ashlar) {
    const rows = 6;
    const rh = size / rows;
    gC.strokeStyle = 'rgba(54, 48, 42, 0.28)';
    gC.lineWidth = 2;
    gB.strokeStyle = '#303030';
    gB.lineWidth = 2.6;
    for (let r = 0; r < rows; r++) {
      const yy = r * rh;
      const off = (r % 2) * (size / 4);
      gC.beginPath(); gC.moveTo(0, yy); gC.lineTo(size, yy); gC.stroke();
      gB.beginPath(); gB.moveTo(0, yy); gB.lineTo(size, yy); gB.stroke();
      for (let c = 0; c < 2; c++) {
        const xx = (c * (size / 2) + off) % size;
        gC.beginPath(); gC.moveTo(xx, yy); gC.lineTo(xx, yy + rh); gC.stroke();
        gB.beginPath(); gB.moveTo(xx, yy); gB.lineTo(xx, yy + rh); gB.stroke();
      }
    }
  }

  return { map: toTex(cCol, rx, ry, true), bumpMap: toTex(cBmp, rx, ry, false) };
}

export function createHagiaTextureLibrary(): HagiaTextureLibrary {
  const lib: Omit<HagiaTextureLibrary, 'dispose'> = {
    goldMosaic: createGoldMosaic(901, false, 4, 4),
    goldDomeRibs: createGoldMosaic(902, true, 4, 2),
    byzantineExterior: createByzantineExterior(903, 4, 3),
    byzantineBrick: createByzantineBrick(904, 5, 4),
    ashlarLimestone: createVeinedMarble(905, [212, 202, 184], [156, 146, 130], 0.34, true, 3, 4),
    proconnesianMarble: createVeinedMarble(906, [224, 222, 218], [136, 144, 154], 0.56, true, 6, 4),
    verdeAntico: createVeinedMarble(907, [58, 92, 72], [176, 192, 180], 0.62, false, 1, 2),
    redPorphyry: createVeinedMarble(908, [106, 44, 52], [164, 108, 114], 0.44, false, 1, 2),
    leadSheathing: createLeadSheathing(),
    minaretStone: createVeinedMarble(909, [224, 214, 198], [174, 164, 148], 0.3, true, 2, 6),
  };
  return {
    ...lib,
    dispose: () => {
      Object.values(lib).forEach((s) => {
        s.map.dispose();
        s.bumpMap.dispose();
        s.roughnessMap?.dispose();
      });
    },
  };
}
