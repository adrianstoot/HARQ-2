import * as THREE from 'three';
import { PBRTextureSet } from './pantheonTextures';

export interface DomusTextureLibrary {
  pompeianRedFresco: PBRTextureSet;
  pompeianOchreFresco: PBRTextureSet;
  exteriorPlaster: PBRTextureSet;
  opusReticulatum: PBRTextureSet;
  opusCraticium: PBRTextureSet;
  opusTessellatum: PBRTextureSet;
  caveCanemMosaic: PBRTextureSet;
  opusSigninum: PBRTextureSet;
  terracottaTiles: PBRTextureSet;
  timberCedar: PBRTextureSet;
  marbleCarrara: PBRTextureSet;
  stuccoColumnRedWhite: PBRTextureSet;
  basaltRoad: PBRTextureSet;
  gardenSoil: PBRTextureSet;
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

function makeValueNoise(seed: number, grid = 24) {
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

  return (u: number, v: number, octaves = 3) => {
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
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Authentic Fourth-Style Pompeian Wall Fresco (Black dado, Cinnabar Red panels, slender white framing & upper cream frieze) */
function createPompeianFresco(mainColor: string, accentColor: string, seed: number): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n = makeValueNoise(seed, 24);

  // Upper frieze band (top 20% = warm alabaster cream stucco)
  gC.fillStyle = '#ddd4c4';
  gC.fillRect(0, 0, size, size * 0.22);

  // Main central zone (22% -> 76% = rich Pompeian Cinnabar Red or Warm Roman Ochre)
  gC.fillStyle = mainColor;
  gC.fillRect(0, size * 0.22, size, size * 0.54);

  // Lower black/charcoal dado socle (76% -> 100%)
  gC.fillStyle = '#252223';
  gC.fillRect(0, size * 0.76, size, size * 0.24);

  // Classical Pompeian molded horizontal string-courses
  gC.fillStyle = '#e4dccb';
  gC.fillRect(0, size * 0.215, size, 6);
  gC.fillRect(0, size * 0.755, size, 5);
  gC.fillStyle = accentColor;
  gC.fillRect(0, size * 0.23, size, 3);
  gC.fillRect(0, size * 0.745, size, 3);

  // Two Fourth-Style painted architectural panel bays with slender borders & central medallion frames
  const panels = [0.06, 0.54];
  panels.forEach((px) => {
    const x = px * size;
    const w = 0.4 * size;
    const y = 0.27 * size;
    const h = 0.44 * size;
    gC.strokeStyle = 'rgba(235, 224, 204, 0.72)';
    gC.lineWidth = 3;
    gC.strokeRect(x, y, w, h);
    gC.strokeStyle = 'rgba(24, 20, 18, 0.45)';
    gC.lineWidth = 2;
    gC.strokeRect(x + 8, y + 8, w - 16, h - 16);

    // Painted mythological panel centerpiece (pinax)
    const cx = x + w / 2;
    const cy = y + h / 2;
    gC.fillStyle = 'rgba(24, 20, 18, 0.24)';
    gC.fillRect(cx - 34, cy - 40, 68, 80);
    gC.strokeStyle = 'rgba(224, 212, 190, 0.65)';
    gC.lineWidth = 2;
    gC.strokeRect(cx - 34, cy - 40, 68, 80);

    // Subtle dado geometric lozenge
    gC.strokeStyle = 'rgba(175, 152, 128, 0.32)';
    gC.lineWidth = 2;
    gC.strokeRect(x + 12, size * 0.81, w - 24, size * 0.13);
  });

  // Fine plaster tectorium grain overlay + bump map
  const imgC = gC.getImageData(0, 0, size, size);
  const imgB = gB.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const m = n(x / size, y / size, 3);
      const delta = (m - 0.5) * 22;
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, imgC.data[idx] + delta));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, imgC.data[idx + 1] + delta));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, imgC.data[idx + 2] + delta));
      const bv = Math.round(128 + (m - 0.5) * 40);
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

/** Authentic Roman Opus Reticulatum (45-degree diamond tufa pyramid grid + brick leveling band) */
function createOpusReticulatum(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const rand = mulberry32(901);

  // Pale lime-pozzolana mortar bed
  gC.fillStyle = '#b9afa0';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#323232';
  gB.fillRect(0, 0, size, size);

  // 45° diagonal diamond tufa blocks (cubilia)
  const step = 32;
  const r = step * 0.44;
  for (let row = -2; row < size / (step / 2) + 2; row++) {
    for (let col = -2; col < size / step + 2; col++) {
      const cx = col * step + (row % 2 === 0 ? 0 : step / 2);
      const cy = row * (step / 2);
      const v = (rand() - 0.5) * 32;
      gC.fillStyle = `rgb(${Math.round(154 + v)},${Math.round(134 + v * 0.85)},${Math.round(112 + v * 0.7)})`;
      gC.beginPath();
      gC.moveTo(cx, cy - r);
      gC.lineTo(cx + r, cy);
      gC.lineTo(cx, cy + r);
      gC.lineTo(cx - r, cy);
      gC.closePath();
      gC.fill();

      const bv = Math.round(165 + (rand() - 0.5) * 45);
      gB.fillStyle = `rgb(${bv},${bv},${bv})`;
      gB.beginPath();
      gB.moveTo(cx, cy - r);
      gB.lineTo(cx + r, cy);
      gB.lineTo(cx, cy + r);
      gB.lineTo(cx - r, cy);
      gB.closePath();
      gB.fill();
    }
  }

  // Authentic horizontal opus testaceum brick leveling band (3 courses)
  const bandY = size * 0.44;
  gC.fillStyle = '#a29688';
  gC.fillRect(0, bandY, size, 42);
  for (let br = 0; br < 3; br++) {
    for (let bx = 0; bx < size; bx += 64) {
      const off = (br % 2) * 32;
      gC.fillStyle = '#9e5d49';
      gC.fillRect((bx + off) % size, bandY + br * 14 + 2, 60, 10);
      gB.fillStyle = '#c8c8c8';
      gB.fillRect((bx + off) % size, bandY + br * 14 + 2, 60, 10);
    }
  }

  return {
    map: finalizeTex(cCol, 3, 2, true),
    bumpMap: finalizeTex(cBmp, 3, 2, false),
  };
}

/** Authentic Herculaneum Opus Craticium (timber frame + diagonal braces + warm lime plaster infill) */
function createOpusCraticium(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;

  gC.fillStyle = '#d4cab9';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#909090';
  gB.fillRect(0, 0, size, size);

  const drawTimber = (x: number, y: number, w: number, h: number) => {
    gC.fillStyle = '#5a4331';
    gC.fillRect(x, y, w, h);
    gB.fillStyle = '#e5e5e5';
    gB.fillRect(x, y, w, h);
  };
  // Horizontal plates & vertical studs
  drawTimber(0, 0, size, 24);
  drawTimber(0, size * 0.5 - 10, size, 20);
  drawTimber(0, size - 24, size, 24);
  for (let x = 0; x < size; x += 128) {
    drawTimber(x, 0, 20, size);
  }
  // Diagonal timber braces
  gC.strokeStyle = '#5a4331';
  gC.lineWidth = 16;
  gB.strokeStyle = '#e5e5e5';
  gB.lineWidth = 16;
  [0, 256].forEach((x0) => {
    gC.beginPath(); gC.moveTo(x0 + 10, size - 12); gC.lineTo(x0 + 138, size * 0.5); gC.stroke();
    gB.beginPath(); gB.moveTo(x0 + 10, size - 12); gB.lineTo(x0 + 138, size * 0.5); gB.stroke();
  });

  return {
    map: finalizeTex(cCol, 2, 1, true),
    bumpMap: finalizeTex(cBmp, 2, 1, false),
  };
}

/** Black-and-White Roman Geometric Mosaic (Opus Tessellatum) */
function createOpusTessellatum(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const rand = mulberry32(911);

  gC.fillStyle = '#ded7c9';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#c8c8c8';
  gB.fillRect(0, 0, size, size);

  // Geometric black tesserae lattice & diamond stars
  const cell = 64;
  gC.strokeStyle = '#2b2928';
  gC.lineWidth = 5;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      gC.strokeRect(x + 4, y + 4, cell - 8, cell - 8);
      gC.fillStyle = '#2d2b2a';
      gC.beginPath();
      gC.moveTo(x + cell / 2, y + 14);
      gC.lineTo(x + cell - 14, y + cell / 2);
      gC.lineTo(x + cell / 2, y + cell - 14);
      gC.lineTo(x + 14, y + cell / 2);
      gC.closePath();
      gC.fill();
      gC.fillStyle = '#e0d9cb';
      gC.fillRect(x + cell / 2 - 5, y + cell / 2 - 5, 10, 10);
    }
  }

  // Fine tessera tile grid lines
  gC.strokeStyle = 'rgba(85, 78, 70, 0.16)';
  gC.lineWidth = 1;
  gB.strokeStyle = '#707070';
  gB.lineWidth = 1;
  for (let i = 0; i < size; i += 8) {
    gC.beginPath(); gC.moveTo(i, 0); gC.lineTo(i, size); gC.stroke();
    gC.beginPath(); gC.moveTo(0, i); gC.lineTo(size, i); gC.stroke();
    gB.beginPath(); gB.moveTo(i, 0); gB.lineTo(i, size); gB.stroke();
    gB.beginPath(); gB.moveTo(0, i); gB.lineTo(size, i); gB.stroke();
  }
  for (let k = 0; k < 280; k++) {
    const shade = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(20,18,16,0.08)';
    gC.fillStyle = shade;
    gC.fillRect(Math.floor(rand() * 64) * 8, Math.floor(rand() * 64) * 8, 8, 8);
  }

  return {
    map: finalizeTex(cCol, 4, 4, true),
    bumpMap: finalizeTex(cBmp, 4, 4, false),
  };
}

/** Iconic Fauces Threshold Mosaic ("CAVE CANEM" — House of the Tragic Poet, Pompeii) */
function createCaveCanemMosaic(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;

  gC.fillStyle = '#ddd6c7';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#c8c8c8';
  gB.fillRect(0, 0, size, size);

  // Double black mosaic border frame
  gC.strokeStyle = '#252322';
  gC.lineWidth = 16;
  gC.strokeRect(24, 24, size - 48, size - 48);
  gC.lineWidth = 6;
  gC.strokeRect(48, 48, size - 96, size - 96);

  // Stylized black-tessera Roman guard dog silhouette + red collar
  gC.fillStyle = '#252322';
  gC.beginPath();
  gC.ellipse(250, 255, 86, 44, -0.1, 0, Math.PI * 2); // body
  gC.fill();
  gC.beginPath();
  gC.arc(328, 212, 32, 0, Math.PI * 2); // head
  gC.fill();
  gC.fillRect(348, 206, 26, 18); // snout
  gC.fillRect(184, 278, 18, 66); // hind leg
  gC.fillRect(216, 282, 18, 62);
  gC.fillRect(292, 274, 18, 70); // front leg
  gC.fillRect(322, 270, 18, 72);
  gC.fillStyle = '#992d24'; // Pompeian red collar
  gC.fillRect(306, 224, 26, 10);

  // Authentic Latin mosaic epigraphy
  gC.fillStyle = '#22201f';
  gC.font = 'bold 54px "Times New Roman", Georgia, serif';
  gC.textAlign = 'center';
  gC.fillText('CAVE CANEM', size / 2, 424);

  // Tesserae micro-grid
  gC.strokeStyle = 'rgba(70,65,58,0.16)';
  gC.lineWidth = 1;
  gB.strokeStyle = '#787878';
  for (let i = 0; i < size; i += 8) {
    gC.beginPath(); gC.moveTo(i, 0); gC.lineTo(i, size); gC.stroke();
    gC.beginPath(); gC.moveTo(0, i); gC.lineTo(size, i); gC.stroke();
    gB.beginPath(); gB.moveTo(i, 0); gB.lineTo(i, size); gB.stroke();
    gB.beginPath(); gB.moveTo(0, i); gB.lineTo(size, i); gB.stroke();
  }

  return {
    map: finalizeTex(cCol, 1, 1, true),
    bumpMap: finalizeTex(cBmp, 1, 1, false),
  };
}

/** Waterproof Opus Signinum (Cocciopesto — pinkish-terracotta lime hydraulic mortar) */
function createOpusSigninum(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const rand = mulberry32(921);

  gC.fillStyle = '#b47a67';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#808080';
  gB.fillRect(0, 0, size, size);

  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 2 + rand() * 5;
    gC.fillStyle = rand() > 0.35 ? '#96523f' : '#d5b9aa';
    gC.fillRect(x, y, s, s);
    gB.fillStyle = rand() > 0.5 ? '#b4b4b4' : '#525252';
    gB.fillRect(x, y, s, s);
  }
  return {
    map: finalizeTex(cCol, 2, 2, true),
    bumpMap: finalizeTex(cBmp, 2, 2, false),
  };
}

/** Roman Fluted Terracotta Roof Tiles (Tegulae + Imbrices with crisp shadow ribs) */
function createTerracottaTiles(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const rand = mulberry32(931);

  gC.fillStyle = '#a8654a';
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
      const d = (rand() - 0.5) * 26;
      // Flat tegula pan
      gC.fillStyle = `rgb(${Math.round(166 + d)},${Math.round(100 + d * 0.7)},${Math.round(74 + d * 0.55)})`;
      gC.fillRect(x + 4, y + 2, cw - 8, rh - 4);
      // Horizontal step overlap shadow
      gC.fillStyle = 'rgba(38,22,15,0.45)';
      gC.fillRect(x, y, cw, 5);
      // Raised half-round imbrex ridge covering joint!
      const grad = gC.createLinearGradient(x - 6, 0, x + 7, 0);
      grad.addColorStop(0, '#6a3b2a');
      grad.addColorStop(0.5, '#c67d5e');
      grad.addColorStop(1, '#583022');
      gC.fillStyle = grad;
      gC.fillRect(x - 5, y, 11, rh);

      gB.fillStyle = '#555555';
      gB.fillRect(x, y, cw, 5);
      gB.fillStyle = '#f0f0f0';
      gB.fillRect(x - 5, y, 10, rh);
    }
  }

  return {
    map: finalizeTex(cCol, 4, 3, true),
    bumpMap: finalizeTex(cBmp, 4, 3, false),
  };
}

/** Authentic Pompeian Column Stucco: Smooth Pompeian Red lower 1/3 + White Fluted upper 2/3! */
function createStuccoColumnRedWhite(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;

  // Top 65%: fluted ivory white marble-dust stucco
  const splitY = Math.round(size * 0.65);
  const flutes = 16;
  const fw = size / flutes;
  for (let f = 0; f < flutes; f++) {
    const x = f * fw;
    const g = gC.createLinearGradient(x, 0, x + fw, 0);
    g.addColorStop(0, '#cfc8bc');
    g.addColorStop(0.35, '#ebe6dc');
    g.addColorStop(0.75, '#dad4c8');
    g.addColorStop(1, '#bfb8ac');
    gC.fillStyle = g;
    gC.fillRect(x, 0, fw, splitY);

    const gb = gB.createLinearGradient(x, 0, x + fw, 0);
    gb.addColorStop(0, '#ffffff');
    gb.addColorStop(0.5, '#444444');
    gb.addColorStop(1, '#ffffff');
    gB.fillStyle = gb;
    gB.fillRect(x, 0, fw, splitY);
  }

  // Bottom 35%: smooth vibrant Pompeian Red protective dado!
  gC.fillStyle = '#8b2e26';
  gC.fillRect(0, splitY, size, size - splitY);
  gC.fillStyle = '#e2dbd0';
  gC.fillRect(0, splitY - 3, size, 6);
  gB.fillStyle = '#b0b0b0';
  gB.fillRect(0, splitY, size, size - splitY);

  return {
    map: finalizeTex(cCol, 1, 1, true),
    bumpMap: finalizeTex(cBmp, 1, 1, false),
  };
}

/** Volcanic Basalt Polygonal Flagstones (Via Romana) */
function createBasaltRoad(): PBRTextureSet {
  const size = 512;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const rand = mulberry32(941);

  gC.fillStyle = '#363434';
  gC.fillRect(0, 0, size, size);
  gB.fillStyle = '#202020';
  gB.fillRect(0, 0, size, size);

  const pts: [number, number][] = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      pts.push([(c + 0.2 + rand() * 0.6) * (size / 6), (r + 0.2 + rand() * 0.6) * (size / 6)]);
    }
  }
  pts.forEach(([cx, cy]) => {
    const shade = 74 + Math.round((rand() - 0.5) * 28);
    gC.fillStyle = `rgb(${shade},${shade - 2},${shade + 2})`;
    gB.fillStyle = `rgb(${155 + Math.round((rand() - 0.5) * 40)},${155},${155})`;
    gC.beginPath();
    gB.beginPath();
    const sides = 6;
    const rad = 32 + rand() * 12;
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const rr = rad * (0.82 + rand() * 0.24);
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (s === 0) { gC.moveTo(px, py); gB.moveTo(px, py); }
      else { gC.lineTo(px, py); gB.lineTo(px, py); }
    }
    gC.closePath(); gC.fill();
    gB.closePath(); gB.fill();
  });

  return {
    map: finalizeTex(cCol, 3, 2, true),
    bumpMap: finalizeTex(cBmp, 3, 2, false),
  };
}

function createSolidNoiseTex(
  seed: number,
  rgb: [number, number, number],
  varAmt: number,
  repX = 2,
  repY = 2,
): PBRTextureSet {
  const size = 256;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = size;
  cCol.height = cBmp.height = size;
  const gC = cCol.getContext('2d')!;
  const gB = cBmp.getContext('2d')!;
  const n = makeValueNoise(seed, 18);
  const imgC = gC.createImageData(size, size);
  const imgB = gB.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = n(x / size, y / size, 4);
      const idx = (y * size + x) * 4;
      imgC.data[idx] = Math.max(0, Math.min(255, rgb[0] + (v - 0.5) * varAmt));
      imgC.data[idx + 1] = Math.max(0, Math.min(255, rgb[1] + (v - 0.5) * varAmt));
      imgC.data[idx + 2] = Math.max(0, Math.min(255, rgb[2] + (v - 0.5) * varAmt));
      imgC.data[idx + 3] = 255;
      const bv = Math.round(128 + (v - 0.5) * 65);
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = bv;
      imgB.data[idx + 3] = 255;
    }
  }
  gC.putImageData(imgC, 0, 0);
  gB.putImageData(imgB, 0, 0);
  return {
    map: finalizeTex(cCol, repX, repY, true),
    bumpMap: finalizeTex(cBmp, repX, repY, false),
  };
}

export function createDomusTextureLibrary(): DomusTextureLibrary {
  const lib: Omit<DomusTextureLibrary, 'dispose'> = {
    pompeianRedFresco: createPompeianFresco('#8a2c24', '#c59c62', 801),
    pompeianOchreFresco: createPompeianFresco('#a87948', '#7a2b22', 802),
    exteriorPlaster: createSolidNoiseTex(803, [212, 202, 186], 28, 3, 2),
    opusReticulatum: createOpusReticulatum(),
    opusCraticium: createOpusCraticium(),
    opusTessellatum: createOpusTessellatum(),
    caveCanemMosaic: createCaveCanemMosaic(),
    opusSigninum: createOpusSigninum(),
    terracottaTiles: createTerracottaTiles(),
    timberCedar: createSolidNoiseTex(804, [112, 80, 56], 34, 2, 2),
    marbleCarrara: createSolidNoiseTex(805, [235, 231, 224], 24, 2, 2),
    stuccoColumnRedWhite: createStuccoColumnRedWhite(),
    basaltRoad: createBasaltRoad(),
    gardenSoil: createSolidNoiseTex(806, [92, 108, 72], 32, 3, 3),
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
