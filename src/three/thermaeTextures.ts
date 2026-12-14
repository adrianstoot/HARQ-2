import * as THREE from 'three';
import { PBRTextureSet } from './pantheonTextures';

/**
 * 100% Offline Procedural PBR Texture Library for the Imperial Baths of Caracalla (AD 212–216).
 * Opus testaceum Roman brick, coffered Roman concrete vaults, Egyptian red/gray granite shafts,
 * Carrara marble, Severan polychrome opus sectile, athlete courtyard mosaics, turquoise bath water,
 * refractory hypocaust terracotta pilae, and glowing charcoal-ember praefurnia ovens!
 */

export interface ThermaeTextureLibrary {
  romanBrick: PBRTextureSet;
  cofferedVault: PBRTextureSet;
  egyptianGranite: PBRTextureSet;
  carraraMarble: PBRTextureSet;
  opusSectile: PBRTextureSet;
  palaestraMosaic: PBRTextureSet;
  stuccoExterior: PBRTextureSet;
  terracottaPilae: PBRTextureSet;
  roofTiles: PBRTextureSet;
  emberFurnace: PBRTextureSet;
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

/** Authentic Severan Opus Testaceum Thin Roman Brickwork with horizontal bipedales bonding courses */
function createRomanOpusTestaceum(seed: number, rx = 6, ry = 4): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n = makeNoise(seed, 16);

  // Pozzolana mortar bed
  gC.fillStyle = '#9c8b78';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#484848';
  gB.fillRect(0, 0, size, size);

  const rows = 24;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const yy = r * rh;
    const isBonding = r % 8 === 0;
    const cols = isBonding ? 4 : 7;
    const cw = size / cols;
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const m = n((c + 2) / cols, r / rows, 3);
      const R = Math.round(isBonding ? 156 + m * 24 : 138 + m * 36);
      const G = Math.round(isBonding ? 104 + m * 20 : 82 + m * 24);
      const B = Math.round(isBonding ? 74 + m * 16 : 60 + m * 18);
      gC.fillStyle = `rgb(${R},${G},${B})`;
      gC.fillRect(c * cw + off + 2, yy + 2, cw - 4, rh - 4);
      const bv = Math.round(165 + m * 55);
      gB.fillStyle = `rgb(${bv},${bv},${bv})`;
      gB.fillRect(c * cw + off + 2, yy + 2, cw - 4, rh - 4);
    }
  }
  return { map: toTex(cCol, rx, ry, true), bumpMap: toTex(cBmp, rx, ry, false) };
}

/** Octagonal & Square Stucco Coffered Vault Ceiling Pattern (matching ETSA Frigidarium engraving!) */
function createCofferedVault(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;

  gC.fillStyle = '#d6cbb8';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#d8d8d8';
  gB.fillRect(0, 0, size, size);

  const cells = 4;
  const st = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const x = c * st;
      const y = r * st;
      // Stepped coffer shadow frame
      gC.fillStyle = '#b4a58f';
      gC.fillRect(x + 12, y + 12, st - 24, st - 24);
      gC.fillStyle = '#92836f';
      gC.fillRect(x + 24, y + 24, st - 48, st - 48);
      // Central rosette relief
      gC.fillStyle = '#dfd4c0';
      gC.beginPath();
      gC.arc(x + st / 2, y + st / 2, st * 0.14, 0, Math.PI * 2);
      gC.fill();

      gB.fillStyle = '#888888';
      gB.fillRect(x + 12, y + 12, st - 24, st - 24);
      gB.fillStyle = '#383838';
      gB.fillRect(x + 24, y + 24, st - 48, st - 48);
      gB.fillStyle = '#dcdcdc';
      gB.beginPath();
      gB.arc(x + st / 2, y + st / 2, st * 0.14, 0, Math.PI * 2);
      gB.fill();
    }
  }
  return { map: toTex(cCol, 5, 5, true), bumpMap: toTex(cBmp, 5, 5, false) };
}

/** Imperial Polychrome Opus Sectile Marble Floor (Red Porphyry Discs, Green Serpentine & Giallo Antico!) */
function createOpusSectile(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;

  gC.fillStyle = '#dfd7c8';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#cccccc';
  gB.fillRect(0, 0, size, size);

  const cells = 4;
  const st = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const x = c * st;
      const y = r * st;
      const alt = (r + c) % 2 === 0;
      gC.strokeStyle = '#6f3234'; // Porphyry border
      gC.lineWidth = 7;
      gC.strokeRect(x + 6, y + 6, st - 12, st - 12);

      gC.fillStyle = alt ? '#ccb07d' : '#dcd4c5'; // Giallo antico / Carrara
      gC.fillRect(x + 12, y + 12, st - 24, st - 24);

      if (alt) {
        gC.fillStyle = '#6e2e32'; // Imperial red porphyry disc
        gC.beginPath();
        gC.arc(x + st / 2, y + st / 2, st * 0.24, 0, Math.PI * 2);
        gC.fill();
      } else {
        gC.fillStyle = '#3f5a46'; // Green serpentine diamond
        gC.beginPath();
        gC.moveTo(x + st / 2, y + 18);
        gC.lineTo(x + st - 18, y + st / 2);
        gC.lineTo(x + st / 2, y + st - 18);
        gC.lineTo(x + 18, y + st / 2);
        gC.closePath();
        gC.fill();
      }
      gB.strokeStyle = '#555555';
      gB.lineWidth = 3;
      gB.strokeRect(x + 2, y + 2, st - 4, st - 4);
    }
  }
  return { map: toTex(cCol, 7, 4, true), bumpMap: toTex(cBmp, 7, 4, false) };
}

/** Geometric Black-and-White & Polychrome Palaestra Mosaic Floor */
function createPalaestraMosaic(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;

  gC.fillStyle = '#ddd6c7';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#bebebe';
  gB.fillRect(0, 0, size, size);

  const cells = 8;
  const st = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const x = c * st;
      const y = r * st;
      gC.strokeStyle = '#32302d';
      gC.lineWidth = 3;
      gC.strokeRect(x + 4, y + 4, st - 8, st - 8);
      if ((r + c) % 2 === 0) {
        gC.fillStyle = '#383633';
        gC.beginPath();
        gC.arc(x + st / 2, y + st / 2, st * 0.22, 0, Math.PI * 2);
        gC.fill();
      } else {
        gC.fillStyle = '#9c6848';
        gC.fillRect(x + st * 0.28, y + st * 0.28, st * 0.44, st * 0.44);
      }
    }
  }
  return { map: toTex(cCol, 6, 4, true), bumpMap: toTex(cBmp, 6, 4, false) };
}

function createVeinedStone(
  seed: number,
  base: [number, number, number],
  vein: [number, number, number],
  veinStrength: number,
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
  const n = makeNoise(seed, 14);
  const imgC = gC.createImageData(size, size);
  const imgB = gB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const m = n(x / size, y / size, 4);
      const w = Math.sin((x / size * 3 + y / size * 2.5 + m * 3.0) * Math.PI * 2);
      const k = Math.pow(Math.max(0, 1 - Math.abs(w)), 3.5) * veinStrength;
      const shade = 0.88 + m * 0.22;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, base[0] * shade * (1 - k) + vein[0] * k));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, base[1] * shade * (1 - k) + vein[1] * k));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, base[2] * shade * (1 - k) + vein[2] * k));
      imgC.data[idx + 3] = 255;
      const bv = Math.round(128 + (m - 0.5) * 55 - k * 30);
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = Math.max(0, Math.min(255, bv));
      imgB.data[idx + 3] = 255;
    }
  }
  gC.putImageData(imgC, 0, 0);
  gB.putImageData(imgB, 0, 0);
  return { map: toTex(cCol, rx, ry, true), bumpMap: toTex(cBmp, rx, ry, false) };
}

function createRoofTiles(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  gC.fillStyle = '#b46546';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#888888';
  gB.fillRect(0, 0, size, size);
  const cols = 12;
  const cw = size / cols;
  for (let c = 0; c < cols; c++) {
    gC.fillStyle = '#994e34';
    gC.fillRect(c * cw, 0, cw * 0.34, size);
    gB.fillStyle = '#dadada';
    gB.fillRect(c * cw, 0, cw * 0.34, size);
  }
  for (let r = 0; r < 8; r++) {
    gC.fillStyle = 'rgba(40,22,14,0.22)';
    gC.fillRect(0, r * (size / 8), size, 4);
  }
  return { map: toTex(cCol, 8, 4, true), bumpMap: toTex(cBmp, 8, 4, false) };
}

export function createThermaeTextureLibrary(): ThermaeTextureLibrary {
  const lib: Omit<ThermaeTextureLibrary, 'dispose'> = {
    romanBrick: createRomanOpusTestaceum(801, 6, 4),
    cofferedVault: createCofferedVault(),
    egyptianGranite: createVeinedStone(802, [126, 98, 92], [74, 52, 48], 0.56, 1, 2),
    carraraMarble: createVeinedStone(803, [236, 232, 224], [182, 178, 170], 0.28, 2, 2),
    opusSectile: createOpusSectile(),
    palaestraMosaic: createPalaestraMosaic(),
    stuccoExterior: createVeinedStone(804, [212, 196, 174], [166, 148, 126], 0.36, 4, 3),
    terracottaPilae: createRomanOpusTestaceum(805, 1, 3),
    roofTiles: createRoofTiles(),
    emberFurnace: createVeinedStone(806, [232, 78, 28], [255, 196, 72], 0.72, 1, 1),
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
