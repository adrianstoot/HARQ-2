import * as THREE from 'three';
import { mergeSafe } from './colosseumGeometry';
import { carvedFigure } from './classicalCarving';
import { createCorinthianCapitalGroup, createAtticBaseGroup, createEntasisShaftGeometry } from './pantheonGeometry';

/**
 * High-precision 1:1 architectural geometry builders for the Roman Theatre (Mérida / Marcellus)
 * and live Greek Theatre comparison (Epidaurus / Priene).
 * 1 unit = 1 meter. Origin (0,0,0) = exact center of Orchestra.
 * Cavea sweeps around -Z (theta = 0 at +X East -> PI/2 at -Z South -> PI at -X West).
 * Stage house / Scaenae Frons faces -Z from +Z.
 */

export const TH_SURVEY = {
  rOrchRoman: 15.0,    // Semicircular Roman orchestra radius (Ø = 30.0 m)
  rOutRoman: 48.0,     // Semicircular outer travertine facade radius (Ø = 96.0 m, Mérida scale!)
  baysRoman: 36,       // 36 curved bays across 180° (bay arc ≈ 4.19 m -> refined Marcellus arcade rhythm)
  t1H: 8.8,            // Ground Tuscan-Doric outer tier
  t2H: 9.2,            // Second Ionic outer tier
  t3H: 8.8,            // Third Attic pilastered tier -> total H = 26.8 m!
  pulpitumH: 1.5,      // Vitruvius Book V.6: ≤ 5 Roman feet!
  pulpitumW: 60.0,
  pulpitumD: 8.0,      // Z = 0.0 -> +8.0 m
  scaenaZ: 8.0,        // Front plane of Scaenae Frons
  scaenaTopY: 25.0,
  rOrchGreek: 13.0,    // Full 360° circular Greek orchestra (Ø = 26.0 m)
  rOutGreek: 49.0,     // 210° Greek koilon outer radius
};

/**
 * Sweeps an arbitrary 2D radial-vertical profile { r, y } smoothly across [degStart, degEnd]
 * around the Orchestra center (0, 0, 0), with solid triangulated end-caps on open cuts!
 */
export function createCircularProfileSweep(
  degStart: number,
  degEnd: number,
  arcSegs: number,
  profile: { r: number; y: number }[],
  uvUScale = 0.08,
  uvVScale = 0.16,
  capEnds = true,
): THREE.BufferGeometry {
  const a0 = THREE.MathUtils.degToRad(degStart);
  const a1 = THREE.MathUtils.degToRad(degEnd);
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

  for (let s = 0; s < arcSegs; s++) {
    const t0 = a0 + ((a1 - a0) * s) / arcSegs;
    const t1 = a0 + ((a1 - a0) * (s + 1)) / arcSegs;
    const c0 = Math.cos(t0), s0 = Math.sin(t0);
    const c1 = Math.cos(t1), s1 = Math.sin(t1);
    const u0 = t0 * 30 * uvUScale;
    const u1 = t1 * 30 * uvUScale;

    let accV = 0;
    for (let p = 0; p < P - 1; p++) {
      const pr0 = profile[p];
      const pr1 = profile[p + 1];
      const vLen = Math.hypot(pr1.r - pr0.r, pr1.y - pr0.y);
      const v0 = accV * uvVScale;
      const v1 = (accV + vLen) * uvVScale;
      accV += vLen;

      const vA = new THREE.Vector3(pr0.r * c0, pr0.y, -pr0.r * s0);
      const vB = new THREE.Vector3(pr0.r * c1, pr0.y, -pr0.r * s1);
      const vC = new THREE.Vector3(pr1.r * c1, pr1.y, -pr1.r * s1);
      const vD = new THREE.Vector3(pr1.r * c0, pr1.y, -pr1.r * s0);

      pushTri(vA, vB, vC, u0, v0, u1, v0, u1, v1);
      pushTri(vA, vC, vD, u0, v0, u1, v1, u0, v1);
    }
  }

  if (capEnds && P >= 3) {
    const pts2d = profile.map((pr) => new THREE.Vector2(pr.r, pr.y));
    const tris = THREE.ShapeUtils.triangulateShape(pts2d, []);
    const cap = (ang: number, flip: boolean) => {
      const ca = Math.cos(ang), sa = Math.sin(ang);
      tris.forEach(([i0, i1, i2]) => {
        const order = flip ? [i0, i2, i1] : [i0, i1, i2];
        order.forEach((k) => {
          const pr = profile[k];
          pos.push(pr.r * ca, pr.y, -pr.r * sa);
          uvs.push(pr.r * 0.12, pr.y * 0.12);
        });
      });
    };
    cap(a0, false);
    cap(a1, true);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Exact stratified Roman Cavea cross-section profile (Proedria + Balteus + Ima + Media + Summa Cavea)
 */
export function buildRomanCaveaProfile(): { r: number; y: number }[] {
  const pts: { r: number; y: number }[] = [];
  // 3 Low broad Senatorial Proedria steps inside orchestra edge (r = 12.6 -> 15.0 m)
  pts.push({ r: 12.6, y: 0.0 });
  for (let s = 0; s < 3; s++) {
    const r0 = 12.6 + s * 0.8;
    const y0 = s * 0.28;
    pts.push({ r: r0, y: y0 + 0.28 });
    pts.push({ r: r0 + 0.8, y: y0 + 0.28 });
  }
  // Balteus marble podium barrier wall separating Orchestra from Ima Cavea
  pts.push({ r: 15.0, y: 1.85 });
  pts.push({ r: 15.8, y: 1.85 });

  // Ima Cavea (12 marble steps, slope ~31°)
  for (let s = 0; s < 12; s++) {
    const r0 = 15.8 + s * 0.78;
    const y0 = 1.85 + s * 0.48;
    pts.push({ r: r0, y: y0 + 0.48 });
    pts.push({ r: r0 + 0.78, y: y0 + 0.48 });
  }
  // Lower Praecinctio aisle + balteus wall (y = 7.61 -> 9.05 m)
  pts.push({ r: 25.16, y: 9.05 });
  pts.push({ r: 26.35, y: 9.05 });

  // Media Cavea (12 steps, slope ~34°)
  for (let s = 0; s < 12; s++) {
    const r0 = 26.35 + s * 0.78;
    const y0 = 9.05 + s * 0.54;
    pts.push({ r: r0, y: y0 + 0.54 });
    pts.push({ r: r0 + 0.78, y: y0 + 0.54 });
  }
  // Upper Praecinctio aisle + balteus wall (y = 15.53 -> 17.25 m)
  pts.push({ r: 35.71, y: 17.25 });
  pts.push({ r: 36.9, y: 17.25 });

  // Summa Cavea (8 steep steps, slope ~36°)
  for (let s = 0; s < 8; s++) {
    const r0 = 36.9 + s * 0.74;
    const y0 = 17.25 + s * 0.56;
    pts.push({ r: r0, y: y0 + 0.56 });
    pts.push({ r: r0 + 0.74, y: y0 + 0.56 });
  }
  // Upper Porticus Terrace Floor (r = 42.82 -> 47.4 m, y = 21.73 -> 22.1 m)
  pts.push({ r: 47.2, y: 21.75 });
  // Close underside cleanly above radial vault line
  pts.push({ r: 47.2, y: 20.1 });
  pts.push({ r: 35.8, y: 14.1 });
  pts.push({ r: 25.0, y: 6.4 });
  pts.push({ r: 15.0, y: 0.9 });
  pts.push({ r: 15.0, y: 0.0 });
  pts.push({ r: 12.6, y: 0.0 });
  return pts;
}

/**
 * Exact Greek Epidaurus Koilon profile (lower 18 tiers + wide Diazoma walkway + upper 16 steeper tiers!)
 */
export function buildGreekKoilonProfile(): { r: number; y: number }[] {
  const pts: { r: number; y: number }[] = [];
  pts.push({ r: 13.8, y: 0.0 });
  pts.push({ r: 13.8, y: 0.65 });
  pts.push({ r: 14.5, y: 0.65 });

  // Lower Koilon (18 limestone tiers, slope ~26.5° — authentic Epidaurus gentle lower bowl!)
  for (let s = 0; s < 18; s++) {
    const r0 = 14.5 + s * 0.88;
    const y0 = 0.65 + s * 0.44;
    pts.push({ r: r0, y: y0 + 0.44 });
    pts.push({ r: r0 + 0.88, y: y0 + 0.44 });
  }
  // Wide Diazoma horizontal walkway + retaining wall (r = 30.34 -> 32.6 m)
  pts.push({ r: 30.34, y: 9.8 });
  pts.push({ r: 32.5, y: 9.8 });

  // Upper Koilon (18 steeper limestone tiers, slope ~29.5° — Epidaurus acoustic golden-ratio split!)
  for (let s = 0; s < 18; s++) {
    const r0 = 32.5 + s * 0.86;
    const y0 = 9.8 + s * 0.5;
    pts.push({ r: r0, y: y0 + 0.5 });
    pts.push({ r: r0 + 0.86, y: y0 + 0.5 });
  }
  // Outer retaining analemma rim wall & close cleanly down into hillside slope
  pts.push({ r: 48.8, y: 18.8 });
  pts.push({ r: 48.8, y: 15.5 });
  pts.push({ r: 31.0, y: 6.5 });
  pts.push({ r: 13.8, y: -0.5 });
  pts.push({ r: 13.8, y: 0.0 });
  return pts;
}

/**
 * Builds ONE Roman Radial Vaulted Substructure Wall (tucked cleanly BELOW buildRomanCaveaProfile!)
 * pierced by 3 concentric annular vaulted corridor arches!
 */
export function createTheatreRadialWallGeo(): THREE.BufferGeometry {
  const sh = new THREE.Shape();
  // Local shape X = radius r (m), shape Y = world Y (m)
  sh.moveTo(15.6, 0);
  sh.lineTo(46.2, 0);
  sh.lineTo(46.2, 19.6);
  sh.lineTo(35.8, 13.6);
  sh.lineTo(25.0, 5.9);
  sh.lineTo(15.6, 0.8);
  sh.closePath();

  // Punch 3 ground-level + 2 second-tier vaulted annular circulation passages through each radial wall!
  [
    { cx: 29.5, y0: 0.05, w: 3.4, h: 5.2 },
    { cx: 36.8, y0: 0.05, w: 3.8, h: 6.4 },
    { cx: 43.0, y0: 0.05, w: 3.6, h: 6.8 },
    // Upper vaulted annular gallery arches (y = 8.6 m -> 14.2 m)
    { cx: 38.2, y0: 8.65, w: 3.0, h: 4.5 },
    { cx: 43.2, y0: 8.65, w: 3.4, h: 5.8 },
  ].forEach(({ cx, y0, w, h }) => {
    const r = w / 2;
    const sp = y0 + h - r;
    const hole = new THREE.Path();
    hole.moveTo(cx - r, y0);
    hole.lineTo(cx - r, sp);
    hole.absarc(cx, sp, r, Math.PI, 0, true);
    hole.lineTo(cx + r, y0);
    hole.closePath();
    sh.holes.push(hole);
  });

  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.92, bevelEnabled: false, curveSegments: 12 });
  geo.translate(0, 0, -0.46);
  return geo;
}

/**
 * Builds a single radial stairway flight (Roman Scalaria / Greek Klimakes) stepping cleanly
 * along the seating slope from (r0, y0) to (r1, y1) in local +X (radial) / +Y space!
 */
export function createRadialStairFlightGeo(
  r0: number,
  y0: number,
  r1: number,
  y1: number,
  width: number,
  steps: number,
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const dr = (r1 - r0) / steps;
  const dy = (y1 - y0) / steps;
  for (let s = 0; s < steps; s++) {
    const b = new THREE.BoxGeometry(dr, .55, width);
    b.translate(r0 + (s + 0.5) * dr, y0 + (s + 1) * dy + .295 - .275, 0);
    parts.push(b);
  }
  return mergeSafe(parts);
}

/**
 * Builds an authentic Roman Arched Vomitorium Portal (side marble parapet cheek walls +
 * molded stone voussoir hood framing the recessed dark doorway!)
 */
export function createRomanVomitoriumParts(): {
  stoneGeo: THREE.BufferGeometry;
  voidGeo: THREE.BufferGeometry;
} {
  const stoneParts: THREE.BufferGeometry[] = [];
  // Flanking stone cheek walls / parapets
  [-1.22, 1.22].forEach((sx) => {
    const cheek = new THREE.BoxGeometry(0.36, 2.55, 1.65);
    cheek.translate(sx, 1.28, 0.15);
    stoneParts.push(cheek);
  });
  for(let i=0;i<13;i++){
    const a=i*Math.PI/13+.004,b=(i+1)*Math.PI/13-.004;
    const arch=new THREE.Shape();
    arch.absarc(0,1.55,1.02,a,b,false);
    arch.absarc(0,1.55,i===6?1.438:1.36,b,a,true);
    arch.closePath();
    const wedge = new THREE.ExtrudeGeometry(arch,{depth:1.91,bevelEnabled:false,curveSegments:2});
    stoneParts.push(wedge.translate(0,0,i===6?-.89:-.813));
  }
  // Threshold step
  const sill = new THREE.BoxGeometry(2.8, 0.24, 1.7);
  sill.translate(0, 0.12, 0.15);
  stoneParts.push(sill);

  // Recessed dark interior vaulted passage opening
  const archShape = new THREE.Shape();
  archShape.moveTo(-1.02, 0.2);
  archShape.lineTo(-1.02, 1.55);
  archShape.absarc(0, 1.55, 1.02, Math.PI, 0, true);
  archShape.lineTo(1.02, 0.2);
  archShape.closePath();
  const voidGeo = new THREE.ExtrudeGeometry(archShape, { depth: .18, bevelEnabled: false, curveSegments: 12 });
  voidGeo.translate(0, 0, .426);

  return { stoneGeo: mergeSafe(stoneParts), voidGeo };
}

/**
 * Builds the Sculpted Peloponnesian Hillside Terrain cradling the 210° Greek Theatre (Epidaurus)!
 * Gently slopes down to flat ground y=0 in front (+Z) while rising smoothly behind the 210° auditorium!
 */
export function createGreekHillsideTerrainGeo(): THREE.BufferGeometry {
  const segR = 28;
  const segA = 64;
  const rInner = 47.2;
  const rOuter = 108.0;
  const aStart = THREE.MathUtils.degToRad(-28);
  const aEnd = THREE.MathUtils.degToRad(208);

  const pos: number[] = [];
  const uvs: number[] = [];

  const evalHill = (r: number, ang: number): THREE.Vector3 => {
    const fR = Math.max(0, Math.min(1, (r - rInner) / (rOuter - rInner)));
    // Taper smoothly down to y=0 near the open parodoi wings (-28° and +208°)
    const deg = THREE.MathUtils.radToDeg(ang);
    const edgeFade = Math.min(
      1,
      Math.max(0, (deg - -28) / 26),
      Math.max(0, (208 - deg) / 26),
    );
    const crestY = 18.8 + Math.sin(fR * Math.PI * 0.72) * 14.5 * (1 - fR * 0.45);
    const undulation = Math.sin(ang * 5.0) * 1.4 + Math.cos(r * 0.09) * 1.1;
    // Drop outer skirt gracefully down to ground y = -0.2
    const outerDrop = fR > 0.55 ? 1 - Math.pow((fR - 0.55) / 0.45, 1.5) : 1;
    const y = Math.max(-0.15, (crestY + undulation) * edgeFade * outerDrop);
    return new THREE.Vector3(r * Math.cos(ang), y, -r * Math.sin(ang));
  };

  for (let i = 0; i < segA; i++) {
    const t0 = aStart + ((aEnd - aStart) * i) / segA;
    const t1 = aStart + ((aEnd - aStart) * (i + 1)) / segA;
    for (let j = 0; j < segR; j++) {
      const r0 = rInner + ((rOuter - rInner) * j) / segR;
      const r1 = rInner + ((rOuter - rInner) * (j + 1)) / segR;
      const p00 = evalHill(r0, t0);
      const p10 = evalHill(r1, t0);
      const p11 = evalHill(r1, t1);
      const p01 = evalHill(r0, t1);

      pos.push(p00.x, p00.y, p00.z, p10.x, p10.y, p10.z, p11.x, p11.y, p11.z);
      uvs.push(i / segA, j / segR, i / segA, (j + 1) / segR, (i + 1) / segA, (j + 1) / segR);
      pos.push(p00.x, p00.y, p00.z, p11.x, p11.y, p11.z, p01.x, p01.y, p01.z);
      uvs.push(i / segA, j / segR, (i + 1) / segA, (j + 1) / segR, (i + 1) / segA, j / segR);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a refined classical Roman Statue Silhouette (togatus Emperor / Ceres) for the Scaenae Frons intercolumniations!
 */
export function createClassicalStatueGeo(height = 2.6, pose=0): THREE.BufferGeometry {
  return carvedFigure(height,pose).rotateY(Math.PI);
}

/**
 * Builds the 2-Tier Sculpted Corinthian Column for the Mérida Scaenae Frons
 * (separate blue-veined Estremoz marble shaft & white Carrara base/Corinthian capital!).
 */
export function createScaenaColumnPair(height: number, radius: number): {
  shaftGeo: THREE.BufferGeometry;
  whiteTrimGeo: THREE.BufferGeometry;
} {
  const baseH = radius * 1.15;
  const capH = radius * 2.35;
  const shaftH = Math.max(2.0, height - baseH - capH);
  if(radius<.3) {
    const shaftGeo=new THREE.CylinderGeometry(radius*.86,radius,shaftH,28,2).translate(0,baseH+shaftH*.5,0);
    const base=new THREE.LatheGeometry([[1.32,0],[1.33,.23],[1.4,.32],[1.23,.46],[1.07,.6],[1.23,.74],[1.18,.87],[1,1]]
      .map(([r,y])=>new THREE.Vector2(r*radius,y*baseH)),24);
    const cap=new THREE.LatheGeometry([[.86,0],[1,.09],[.9,.15],[1.06,.53],[1.32,.76],[1.33,.87]]
      .map(([r,y])=>new THREE.Vector2(r*radius,height-capH+y*capH)),24);
    const abacus=new THREE.BoxGeometry(2.75*radius,.14*capH,2.75*radius).translate(0,height-.07*capH,0);
    return {shaftGeo,whiteTrimGeo:mergeSafe([base,cap,abacus])};
  }

  const shaftGeo=createEntasisShaftGeometry(shaftH,radius,radius*.86).translate(0,baseH,0);
  const localMaterial=new THREE.MeshBasicMaterial();
  const base=createAtticBaseGroup(radius,baseH,localMaterial);
  const cap=createCorinthianCapitalGroup(.86*radius,capH,localMaterial);
  cap.position.y=height-capH;
  const trim: THREE.BufferGeometry[]=[];
  for(const node of [base,cap]){
    node.updateMatrixWorld(true);
    node.traverse(obj=>{
      if(obj instanceof THREE.Mesh)trim.push(obj.geometry.clone().applyMatrix4(obj.matrixWorld));
    });
  }
  localMaterial.dispose();
  return {shaftGeo,whiteTrimGeo:mergeSafe(trim)};
}
