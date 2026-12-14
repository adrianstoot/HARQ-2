import * as THREE from 'three';
import { PBRTextureSet } from './pantheonTextures';

/**
 * 100% Offline Procedural PBR Texture Library for the Parthenon of Athens (447–432 BC).
 * Authentic Pentelic honey-white marble, Egyptian-blue & cinnabar classical polychromy,
 * Panathenaic frieze & metope sculptural relief maps, Pentelic marble roof tiles,
 * Levantine cedar timber roof framing, Poros limestone foundation, and gold-ivory Athena.
 */

export interface ParthenonTextureLibrary {
  pentelicWall: PBRTextureSet;
  pentelicColumn: PBRTextureSet;
  pentelicFloor: PBRTextureSet;
  pentelicBlue: PBRTextureSet;
  pentelicRed: PBRTextureSet;
  metopeRelief: PBRTextureSet;
  panathenaicFrieze: PBRTextureSet;
  marbleRoofTiles: PBRTextureSet;
  cedarTimber: PBRTextureSet;
  porosLimestone: PBRTextureSet;
  acropolisRock: PBRTextureSet;
  goldDrapery: PBRTextureSet;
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
    const x = ((u % 1) + 1) % 1 * grid;
    const y = ((v % 1) + 1) % 1 * grid;
    const x0 = Math.floor(x) % grid;
    const y0 = Math.floor(y) % grid;
    const x1 = (x0 + 1) % grid;
    const y1 = (y0 + 1) % grid;
    const tx = x - Math.floor(x);
    const ty = y - Math.floor(y);
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const a = vals[y0 * grid + x0] * (1 - sx) + vals[y0 * grid + x1] * sx;
    const b = vals[y1 * grid + x0] * (1 - sx) + vals[y1 * grid + x1] * sx;
    return a * (1 - sy) + b * sy;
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

function createMarbleAshlar(
  seed: number,
  base: [number, number, number],
  vein: [number, number, number],
  veinStrength: number,
  joints: 'ashlar' | 'drums' | 'paving' | 'none',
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
  const strata=makeNoise(seed+79,4);
  const imgC = gC.createImageData(size, size);
  const imgB = gB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const m = n(u, v, 4);
      const fold=strata(u,v,3)-.5;
      const seam=Math.abs(Math.sin(Math.PI*(2*u+3*v+fold*1.6+m*.74)));
      const k=(.68*Math.exp(-seam*28)+.32*Math.exp(-seam*5))*veinStrength;
      const grit=((Math.imul(x+seed,73856093)^Math.imul(y,19349663))&255)/255-.5;
      const block=joints==='drums'?Math.sin(Math.floor(v*11)*46)*.018:0;
      const shade=.99+fold*.105+(m-.5)*.11+grit*.034+block;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, base[0] * shade * (1 - k) + vein[0] * k));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, base[1] * shade * (1 - k) + vein[1] * k));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, base[2] * shade * (1 - k) + vein[2] * k));
      imgC.data[idx + 3] = 255;

      const bv = Math.max(0, Math.min(255, 138 + (m - 0.5) * 25 + grit*12 - k * 24));
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = bv;
      imgB.data[idx + 3] = 255;
    }
  }
  gC.putImageData(imgC, 0, 0);
  gB.putImageData(imgB, 0, 0);

  if (joints === 'ashlar') {
    const rows = 8;
    const rh = size / rows;
    gC.strokeStyle = 'rgba(65, 56, 46, 0.28)';
    gC.lineWidth = 1.8;
    gB.strokeStyle = '#262626';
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
  } else if (joints === 'drums') {
    // 11 horizontal Pentelic marble column drum joints
    const drums = 11;
    gC.strokeStyle = 'rgba(72, 62, 50, 0.24)';
    gC.lineWidth = 1.6;
    gB.strokeStyle = '#303030';
    gB.lineWidth = 2.2;
    for (let d = 1; d < drums; d++) {
      const yy = (d / drums) * size;
      gC.beginPath(); gC.moveTo(0, yy); gC.lineTo(size, yy); gC.stroke();
      gB.beginPath(); gB.moveTo(0, yy); gB.lineTo(size, yy); gB.stroke();
    }
  } else if (joints === 'paving') {
    const grid = 6;
    const st = size / grid;
    gC.strokeStyle = 'rgba(60, 52, 42, 0.25)';
    gC.lineWidth = 2;
    gB.strokeStyle = '#2e2e2e';
    gB.lineWidth = 2.5;
    for (let i = 0; i < grid; i++) {
      gC.beginPath(); gC.moveTo(0, i * st); gC.lineTo(size, i * st); gC.stroke();
      gC.beginPath(); gC.moveTo(i * st, 0); gC.lineTo(i * st, size); gC.stroke();
      gB.beginPath(); gB.moveTo(0, i * st); gB.lineTo(size, i * st); gB.stroke();
      gB.beginPath(); gB.moveTo(i * st, 0); gB.lineTo(i * st, size); gB.stroke();
    }
  }

  return { map: toTex(cCol, rx, ry, true), bumpMap: toTex(cBmp, rx, ry, false) };
}

/** Sculptural Bas-Relief Band Generator (Metopes & 160 m Panathenaic Procession Frieze!) */
function createSculptedRelief(seed: number, figures: number, rx = 1, ry = 1): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n = makeNoise(seed, 10);

  // Subtle marble background
  gC.fillStyle = '#ddd5c6';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#626262';
  gB.fillRect(0, 0, size, size);

  // Top & bottom molded border ledges
  gC.fillStyle = '#ebe4d6';
  gC.fillRect(0, 0, size, 28);
  gC.fillRect(0, size - 28, size, 28);
  gB.fillStyle = '#d4d4d4';
  gB.fillRect(0, 0, size, 28);
  gB.fillRect(0, size - 28, size, 28);

  // Sculpted classical figure silhouettes (horsemen / lapiths / maidens in rhythmic relief!)
  const step = size / figures;
  for (let i = 0; i < figures; i++) {
    const cx = (i + 0.5) * step;
    const tilt = (n(i / figures, 0.3, 2) - 0.5) * 26;
    // Soft contact shadow behind sculpted figure
    gC.fillStyle = 'rgba(72, 62, 48, 0.24)';
    gC.beginPath();
    gC.ellipse(cx + 8, size * 0.54, step * 0.34, size * 0.34, 0.12, 0, Math.PI * 2);
    gC.fill();

    // Raised bright Pentelic marble relief figure
    gC.fillStyle = '#ece6da';
    gB.fillStyle = '#e8e8e8';
    [gC, gB].forEach((ctx) => {
      ctx.beginPath();
      // Torso & draped chiton
      ctx.moveTo(cx - step * 0.22, size * 0.88);
      ctx.quadraticCurveTo(cx - step * 0.28, size * 0.52, cx + tilt * 0.4, size * 0.26);
      ctx.quadraticCurveTo(cx + step * 0.28, size * 0.48, cx + step * 0.22, size * 0.88);
      ctx.closePath();
      ctx.fill();
      // Classical head & raised arm/shield
      ctx.beginPath();
      ctx.arc(cx + tilt * 0.45, size * 0.2, step * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + step * 0.24, size * 0.42, step * 0.17, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  return { map: toTex(cCol, rx, ry, true), bumpMap: toTex(cBmp, rx, ry, false) };
}

/** Translucent Corinthian-Type Pentelic Marble Roof Tiles (Stroteres + Kalypteres) */
function createMarbleRoofTiles(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const cols = 12;
  const rows = 8;
  const cw = size / cols;
  const rh = size / rows;

  gC.fillStyle = '#e6dfd1';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#8a8a8a';
  gB.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const yy = r * rh;
    gC.fillStyle = 'rgba(78, 68, 56, 0.22)';
    gC.fillRect(0, yy, size, 4);
    gB.fillStyle = '#383838';
    gB.fillRect(0, yy, size, 5);
  }
  for (let c = 0; c < cols; c++) {
    const xx = c * cw;
    // Peaked marble kalypter ridge tile running down slope
    const gradC = gC.createLinearGradient(xx, 0, xx + cw * 0.36, 0);
    gradC.addColorStop(0, '#cfc6b5');
    gradC.addColorStop(0.5, '#f2ede3');
    gradC.addColorStop(1, '#c9bfae');
    gC.fillStyle = gradC;
    gC.fillRect(xx, 0, cw * 0.34, size);

    const gradB = gB.createLinearGradient(xx, 0, xx + cw * 0.36, 0);
    gradB.addColorStop(0, '#787878');
    gradB.addColorStop(0.5, '#f0f0f0');
    gradB.addColorStop(1, '#6c6c6c');
    gB.fillStyle = gradB;
    gB.fillRect(xx, 0, cw * 0.34, size);
  }

  return { map: toTex(cCol, 14, 4, true), bumpMap: toTex(cBmp, 14, 4, false) };
}

/** Levantine Cedar Structural Timber Grain */
function createCedarTimber(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n = makeNoise(719, 14);
  const imgC = gC.createImageData(size, size);
  const imgB = gB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const m = n(x / size, (y / size) * 4, 4);
      const grain = Math.sin((y / size) * 65 + m * 6) * 0.5 + 0.5;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.round(106 + grain * 32 + m * 16);
      imgC.data[idx + 1] = Math.round(68 + grain * 22 + m * 12);
      imgC.data[idx + 2] = Math.round(44 + grain * 14 + m * 8);
      imgC.data[idx + 3] = 255;
      const b = Math.round(100 + grain * 80);
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = b;
      imgB.data[idx + 3] = 255;
    }
  }
  gC.putImageData(imgC, 0, 0);
  gB.putImageData(imgB, 0, 0);
  return { map: toTex(cCol, 3, 1, true), bumpMap: toTex(cBmp, 3, 1, false) };
}

export function createParthenonTextureLibrary(): ParthenonTextureLibrary {
  const lib: Omit<ParthenonTextureLibrary, 'dispose'> = {
    pentelicWall: createMarbleAshlar(701, [235, 226, 210], [186, 172, 148], 0.34, 'ashlar', 3, 2),
    pentelicColumn: createMarbleAshlar(702, [238, 230, 214], [190, 176, 152], 0.3, 'drums', 1, 1),
    pentelicFloor: createMarbleAshlar(703, [232, 224, 208], [180, 168, 146], 0.32, 'paving', 8, 4),
    pentelicBlue: createMarbleAshlar(704, [38, 72, 118], [22, 46, 82], 0.42, 'none', 1, 1),
    pentelicRed: createMarbleAshlar(705, [148, 46, 38], [104, 28, 22], 0.42, 'none', 1, 1),
    metopeRelief: createSculptedRelief(706, 2, 1, 1),
    panathenaicFrieze: createSculptedRelief(707, 10, 8, 1),
    marbleRoofTiles: createMarbleRoofTiles(),
    cedarTimber: createCedarTimber(),
    porosLimestone: createMarbleAshlar(708, [176, 164, 142], [128, 116, 98], 0.54, 'ashlar', 5, 2),
    acropolisRock: createMarbleAshlar(709, [166, 158, 144], [118, 110, 98], 0.62, 'none', 7, 7),
    goldDrapery: createMarbleAshlar(710, [216, 176, 82], [164, 124, 42], 0.48, 'none', 2, 3),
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
