import * as THREE from 'three';
import { PBRTextureSet } from './pantheonTextures';

export interface TheatreTextureLibrary {
  travertineAshlar: PBRTextureSet;
  blueEstremozMarble: PBRTextureSet;
  carraraMarble: PBRTextureSet;
  orchestraMarble: PBRTextureSet;
  caveaSteps: PBRTextureSet;
  romanBrick: PBRTextureSet;
  romanTufa: PBRTextureSet;
  stageTimber: PBRTextureSet;
  terracottaTiles: PBRTextureSet;
  greekLimestone: PBRTextureSet;
  hillsideGrassRock: PBRTextureSet;
  dispose: () => void;
}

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

function makeValueNoise(seed: number, grid = 20) {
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
    return (
      (tbl[y0 * grid + x0] * (1 - sx) + tbl[y0 * grid + x1] * sx) * (1 - sy) +
      (tbl[y1 * grid + x0] * (1 - sx) + tbl[y1 * grid + x1] * sx) * sy
    );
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

function finalizeTex(canvas: HTMLCanvasElement, rx = 1, ry = 1, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 8;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Veined Marble / Ashlar Stone Generator (Estremoz Blue-Veined Marble of Mérida, Carrara, Travertine) */
function createVeinedStone(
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
  const n = makeValueNoise(seed, 12);
  const imgC = gC.createImageData(size, size);
  const imgB = gB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const m = n(u, v, 4);
      const w = Math.sin((u * 2.5 + v * 3.5 + m * 2.8) * Math.PI * 2);
      const k = Math.pow(Math.max(0, 1 - Math.abs(w)), 4.2) * veinStrength;
      const shade = 0.9 + m * 0.18;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, base[0] * shade * (1 - k) + vein[0] * k));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, base[1] * shade * (1 - k) + vein[1] * k));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, base[2] * shade * (1 - k) + vein[2] * k));
      imgC.data[idx + 3] = 255;

      const bv = Math.max(0, Math.min(255, 140 + (m - 0.5) * 45 - k * 45));
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = bv;
      imgB.data[idx + 3] = 255;
    }
  }
  gC.putImageData(imgC, 0, 0);
  gB.putImageData(imgB, 0, 0);

  if (ashlar) {
    const rows = 6;
    const rh = size / rows;
    gC.strokeStyle = 'rgba(42, 38, 34, 0.34)';
    gC.lineWidth = 2;
    gB.strokeStyle = '#181818';
    gB.lineWidth = 3;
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

  return {
    map: finalizeTex(cCol, rx, ry, true),
    bumpMap: finalizeTex(cBmp, rx, ry, false),
  };
}

/** Mérida Orchestra Marble Paving (alternating Carrara white & blue-veined Estremoz marble slabs!) */
function createOrchestraMarble(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n = makeValueNoise(621, 14);

  const cells = 6;
  const step = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const blue = (r + c) % 2 === 0;
      gC.fillStyle = blue ? '#b6bec8' : '#e0dbd2';
      gC.fillRect(c * step, r * step, step, step);
      gC.strokeStyle = 'rgba(45,42,40,0.3)';
      gC.lineWidth = 2;
      gC.strokeRect(c * step, r * step, step, step);
      gB.fillStyle = '#c8c8c8';
      gB.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
    }
  }
  const imgC = gC.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const m = n(x / size, y / size, 3);
      const d = (m - 0.5) * 20;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, imgC.data[idx] + d));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, imgC.data[idx + 1] + d));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, imgC.data[idx + 2] + d));
    }
  }
  gC.putImageData(imgC, 0, 0);
  return {
    map: finalizeTex(cCol, 4, 4, true),
    bumpMap: finalizeTex(cBmp, 4, 4, false),
  };
}

/** Timber Planks for Pulpitum Acting Stage */
function createStageTimber(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n = makeValueNoise(631, 18);
  const imgC = gC.createImageData(size, size);
  const imgB = gB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const g = n((x / size) * 0.4, (y / size) * 4.0, 4);
      const plank = ((y / size) * 12) % 1 < 0.05 ? -36 : 0;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, 132 + (g - 0.5) * 34 + plank));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, 98 + (g - 0.5) * 26 + plank));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, 68 + (g - 0.5) * 20 + plank));
      imgC.data[idx + 3] = 255;
      const bv = Math.max(0, Math.min(255, 130 + (g - 0.5) * 45 + plank * 2));
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = bv;
      imgB.data[idx + 3] = 255;
    }
  }
  gC.putImageData(imgC, 0, 0);
  gB.putImageData(imgB, 0, 0);
  return {
    map: finalizeTex(cCol, 6, 2, true),
    bumpMap: finalizeTex(cBmp, 6, 2, false),
  };
}

/** Fluted Roman Terracotta Roof Tiles (Stage Tornavoz & Porticus Roof) */
function createTheatreTiles(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const rand = mulberry32(641);
  gC.fillStyle = '#a4644b';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#707070';
  gB.fillRect(0, 0, size, size);
  const cols = 12;
  const rows = 8;
  const cw = size / cols;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * rh;
      const d = (rand() - 0.5) * 24;
      gC.fillStyle = `rgb(${Math.round(162 + d)},${Math.round(98 + d * 0.7)},${Math.round(74 + d * 0.55)})`;
      gC.fillRect(x + 4, y + 2, cw - 8, rh - 4);
      gC.fillStyle = 'rgba(38,22,15,0.42)';
      gC.fillRect(x, y, cw, 5);
      gC.fillStyle = '#be795c';
      gC.fillRect(x - 4, y, 9, rh);
      gB.fillStyle = '#ededed';
      gB.fillRect(x - 4, y, 9, rh);
    }
  }
  return {
    map: finalizeTex(cCol, 6, 2, true),
    bumpMap: finalizeTex(cBmp, 6, 2, false),
  };
}

/** Mediterranean Olive/Limestone Hillside Terrain for Greek Theatre (Epidaurus) */
function createHillsideTerrain(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n1 = makeValueNoise(651, 16);
  const n2 = makeValueNoise(652, 36);
  const imgC = gC.createImageData(size, size);
  const imgB = gB.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const m = n1(x / size, y / size, 4);
      const d = n2(x / size, y / size, 3);
      // Natural Peloponnesian olive-sage hillside blended with limestone outcrop tones
      const rock = m > 0.62 ? (m - 0.62) * 2.5 : 0;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, (92 + d * 28) * (1 - rock) + 168 * rock));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, (104 + d * 26) * (1 - rock) + 162 * rock));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, (72 + d * 20) * (1 - rock) + 148 * rock));
      imgC.data[idx + 3] = 255;
      const bv = Math.round(120 + (m - 0.5) * 65 + (d - 0.5) * 45);
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = Math.max(0, Math.min(255, bv));
      imgB.data[idx + 3] = 255;
    }
  }
  gC.putImageData(imgC, 0, 0);
  gB.putImageData(imgB, 0, 0);
  return {
    map: finalizeTex(cCol, 5, 5, true),
    bumpMap: finalizeTex(cBmp, 5, 5, false),
  };
}

export function createTheatreTextureLibrary(): TheatreTextureLibrary {
  const lib: Omit<TheatreTextureLibrary, 'dispose'> = {
    travertineAshlar: createVeinedStone(601, [212, 204, 190], [156, 146, 132], 0.36, true, 2, 2),
    blueEstremozMarble: createVeinedStone(602, [126, 144, 164], [58, 74, 94], 0.72, false, 1, 2),
    carraraMarble: createVeinedStone(603, [238, 234, 228], [180, 176, 172], 0.28, false, 2, 2),
    orchestraMarble: createOrchestraMarble(),
    caveaSteps: createVeinedStone(604, [218, 212, 202], [166, 160, 152], 0.3, true, 12, 4),
    romanBrick: createVeinedStone(605, [146, 90, 66], [96, 56, 40], 0.46, true, 4, 3),
    romanTufa: createVeinedStone(606, [134, 112, 90], [88, 70, 54], 0.52, true, 3, 2),
    stageTimber: createStageTimber(),
    terracottaTiles: createTheatreTiles(),
    greekLimestone: createVeinedStone(607, [202, 196, 184], [148, 142, 130], 0.38, true, 10, 4),
    hillsideGrassRock: createHillsideTerrain(),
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
