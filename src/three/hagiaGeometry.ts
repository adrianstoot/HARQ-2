import * as THREE from 'three';
import { mergeSafe } from './colosseumGeometry';
import { archGeo, archShape, wall } from './vaultDetails';

/**
 * 1:1 Archaeological Geometry Builders for Hagia Sophia of Constantinople (AD 532–537 / 562).
 * Grounded in Rowland Mainstone (1988) & Robert Van Nice architectural surveys + ETSA HARQ 1 plates.
 *
 * Coordinate Convention (1 unit = 1 meter):
 *  - Origin (0,0,0) = exact center of the 31.2 × 31.2 m central crossing at marble floor datum.
 *  - Long Liturgical Axis = X: West Narthex (-46 m) -> Central Square (-15.6..+15.6 m) -> East Apse (+39 m).
 *  - Transverse Axis = Z: North Buttresses (-35.5 m) -> Central Square (-15.6..+15.6 m) -> South Buttresses (+35.5 m).
 */

export const HS_SURVEY = {
  halfSpan: 15.6,         // Central crossing square 31.2 × 31.2 m (Ø dome = 31.2 m!)
  galleryY: 12.2,         // Upper gallery / matroneum floor height
  archSpringY: 23.0,      // Springing of the 4 Great Arches & 4 Spherical Pendentives
  corniceY: 38.6,         // Circular dome cornice ring (23.0 + 15.6 m!)
  windowTopY: 44.0,       // Top of the 40 basal dome windows
  domeApexY: 55.6,        // Crown of the rebuilt 562 AD steeper ribbed dome!
  bodyHalfX: 38.5,        // Main sanctuary body 77 m long
  bodyHalfZ: 35.5,        // Main sanctuary body 71 m wide
};

/**
 * Builds ONE MATHEMATICALLY EXACT 3D SPHERICAL PENDENTIVE (PECHINA ESFÉRICA)!
 * Surface lies on the generating sphere of radius R_sph = halfSpan * sqrt(2) centered at (0, ySpring, 0),
 * bounded by the two perpendicular Great Arches (|x| = halfSpan, |z| = halfSpan) and the circular
 * dome cornice ring (r = halfSpan at y = ySpring + halfSpan)!
 */
export function createSinglePendentiveGeo(
  halfSpan: number,
  ySpring: number,
  thickness = 1.25,
  sx: 1 | -1,
  sz: 1 | -1,
  segAng = 22,
  segRad = 14,
): THREE.BufferGeometry {
  const rSph = halfSpan * Math.SQRT2;
  const pos: number[] = [];
  const uvs: number[] = [];

  const evalPt = (ang: number, f: number, extraR: number) => {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const rMax = halfSpan / Math.max(ca, sa);
    const r = halfSpan + f * (rMax - halfSpan);
    const yLocal = Math.sqrt(Math.max(0.0001, rSph * rSph - r * r));
    const x = sx * r * ca;
    const z = sz * r * sa;
    // Outward normal on sphere centered at (0, ySpring, 0)
    const len = Math.hypot(x, yLocal, z) || 1;
    return new THREE.Vector3(
      x + (x / len) * extraR,
      ySpring + yLocal + (yLocal / len) * extraR,
      z + (z / len) * extraR,
    );
  };

  const pushQuad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u0: number, v0: number, u1: number, v1: number, flip: boolean) => {
    if (!flip) {
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      uvs.push(u0, v0, u1, v0, u1, v1);
      pos.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
      uvs.push(u0, v0, u1, v1, u0, v1);
    } else {
      pos.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z);
      uvs.push(u0, v0, u1, v1, u1, v0);
      pos.push(a.x, a.y, a.z, d.x, d.y, d.z, c.x, c.y, c.z);
      uvs.push(u0, v0, u0, v1, u1, v1);
    }
  };

  const flipBase = sx * sz < 0;

  for (let i = 0; i < segAng; i++) {
    const a0 = (i / segAng) * (Math.PI / 2);
    const a1 = ((i + 1) / segAng) * (Math.PI / 2);
    for (let j = 0; j < segRad; j++) {
      const f0 = j / segRad;
      const f1 = (j + 1) / segRad;
      const u0 = i / segAng, u1 = (i + 1) / segAng;

      // Inner Golden Mosaic Intrados
      const i00 = evalPt(a0, f0, 0);
      const i10 = evalPt(a1, f0, 0);
      const i11 = evalPt(a1, f1, 0);
      const i01 = evalPt(a0, f1, 0);
      pushQuad(i00, i10, i11, i01, u0, f0, u1, f1, !flipBase);

      // Outer Structural Brick Extrados
      const o00 = evalPt(a0, f0, thickness);
      const o10 = evalPt(a1, f0, thickness);
      const o11 = evalPt(a1, f1, thickness);
      const o01 = evalPt(a0, f1, thickness);
      pushQuad(o00, o10, o11, o01, u0, f0, u1, f1, flipBase);
    }
  }

  // Close top circular rim (f = 0) & outer arch boundary rim (f = 1)
  for (let i = 0; i < segAng; i++) {
    const a0 = (i / segAng) * (Math.PI / 2);
    const a1 = ((i + 1) / segAng) * (Math.PI / 2);
    const u0 = i / segAng, u1 = (i + 1) / segAng;
    pushQuad(evalPt(a0, 0, 0), evalPt(a1, 0, 0), evalPt(a1, 0, thickness), evalPt(a0, 0, thickness), u0, 0, u1, 1, flipBase);
    pushQuad(evalPt(a0, 1, 0), evalPt(a1, 1, 0), evalPt(a1, 1, thickness), evalPt(a0, 1, thickness), u0, 0, u1, 1, !flipBase);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds one Semicircular Great Arch (Arco Toral) spanning the 31.2 m central crossing!
 */
export function createGreatArchGeo(span: number, thicknessRad = 2.1, depth = 3.2): THREE.BufferGeometry {
  const rIn = span / 2;
  const rOut = rIn + thicknessRad;
  const sh = new THREE.Shape();
  sh.absarc(0, 0, rOut, 0, Math.PI, false);
  sh.lineTo(-rIn, 0);
  sh.absarc(0, 0, rIn, Math.PI, 0, true);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 32 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * Builds ONE Sector of Hagia Sophia's 40-Ribbed "Floating" Dome (y = 38.6 -> 55.6 m)
 * including: circular cornice ring, 40 exterior buttressed window piers, 40 glowing arched windows,
 * 40 interior radial ribs, golden mosaic inner shell, and weathered lead outer shell!
 */
export function createFloatingDomeSectorParts(
  rIn: number,
  yBase: number,
  yApex: number,
  bayStart: number,
  bayEnd: number,
  totalBays = 40,
): {
  innerMosaicGeo: THREE.BufferGeometry;
  outerLeadGeo: THREE.BufferGeometry;
  brickPiersGeo: THREE.BufferGeometry;
  windowGlassGeo: THREE.BufferGeometry;
  interiorRibsGeo: THREE.BufferGeometry;
} {
  const h=5.1, pitch=2*Math.PI/totalBays;
  const count=bayEnd-bayStart;
  const lining:THREE.Vector2[]=[], roofing:THREE.Vector2[]=[];
  const innerRadius = rIn - .1;
  for(let i=0;i<=40;i++) {
    const t=i*Math.PI/80;
    const r=innerRadius*Math.cos(t);
    const y=yBase+h+(yApex-yBase-h)*Math.sin(t);
    lining.push(new THREE.Vector2(r,y));
    roofing.push(new THREE.Vector2((innerRadius+1.12)*Math.cos(t),y+.96*Math.sin(t)));
  }
  const lathe=(profile:THREE.Vector2[])=>new THREE.LatheGeometry(profile,count*5,bayStart*pitch,count*pitch);
  const pierParts:THREE.BufferGeometry[]=[];
  const glass:THREE.BufferGeometry[]=[];
  const ribs:THREE.BufferGeometry[]=[];
  const bronze:THREE.BufferGeometry[]=[];
  const collar=[[rIn-.72,-.44],[rIn+2.35,-.44],[rIn+2.35,.17],[rIn+1.47,.36],[rIn-.57,.36],[rIn-.72,.27],[rIn-.72,-.44]];
  pierParts.push(lathe(collar.map(([r,y])=>new THREE.Vector2(r,yBase+y))));
  for(const [dy,r] of [[-.48,.08],[-.29,.17],[.01,.115],[.285,.085]]) {
    const points=Array.from({length:11},(_,i)=>new THREE.Vector2(rIn-.695+Math.cos(i*Math.PI/5)*r,yBase+dy+Math.sin(i*Math.PI/5)*r));
    ribs.push(lathe(points));
  }
  const width=2*Math.tan(pitch/2)*(rIn+1.03);
  const pane=new THREE.ShapeGeometry(archShape(0,0,1.43,4.0));
  const frame=wall(width,h,1.19,[[0,.61,1.43,4.0]]);
  const mould=archGeo(.715,.715,.16,1.54);
  for(let b=bayStart;b<bayEnd;b++){
    const a=b*pitch, w=a+pitch/2;
    const place=(geo:THREE.BufferGeometry,angle:number,x:number,y:number,z:number)=>geo.translate(x,y,z).rotateY(angle);
    const offset=rIn+.43;
    pierParts.push(place(frame.clone(),w,0,yBase,offset));
    glass.push(place(pane.clone(),w,0,yBase+.61,offset));
    ribs.push(place(mould.clone(),w,0,yBase+3.895,offset));
    for(const dir of [-1,1]) {
      ribs.push(place(new THREE.BoxGeometry(.145,3.3,1.53),w,dir*.787,yBase+2.25,offset));
      bronze.push(place(new THREE.BoxGeometry(.049,3.91,.132),w,dir*.241,yBase+2.565,offset));
    }
    for(let i=1;i<=6;i++) bronze.push(place(new THREE.BoxGeometry(1.43,.045,.128),w,0,yBase+.61+i*.54,offset));
    pierParts.push(place(new THREE.BoxGeometry(.87,4.96,2.4),a,0,yBase+2.67,rIn+1.05));
    const cap=new THREE.BoxGeometry(1.05,.34,2.6);
    cap.rotateX(.21);
    bronze.push(place(cap,a,0,yBase+5.01,rIn+1.05));
    ribs.push(place(new THREE.BoxGeometry(.43,4.84,.5),a,0,yBase+2.73,rIn-.33));
    const curve=lining.slice(0,35).map(p=>new THREE.Vector3(0,p.y-.184,p.x-.205));
    const rib=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve),32,.216,8,false);
    ribs.push(rib.rotateY(a));
    const seam=roofing.slice(0,40).map(p=>new THREE.Vector3(0,p.y+.024,p.x+.03));
    bronze.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seam),32,.061,6,false).rotateY(a));
  }
  return {
    innerMosaicGeo:lathe(lining),
    outerLeadGeo:mergeSafe([lathe(roofing),...bronze]),
    brickPiersGeo:mergeSafe(pierParts),
    windowGlassGeo:mergeSafe(glass),
    interiorRibsGeo:mergeSafe(ribs),
  };
}

/**
 * Builds a Great Half-Dome (Semicúpula, Ø 31.2 m) or Diagonal Exedra Conch (Bóveda de Horno)
 * with BOTH golden mosaic interior shell AND smooth lead-sheathed exterior shell!
 */
export function createHalfDomeParts(
  radius: number,
  ySpring: number,
  thickness = 1.15,
): { innerGeo: THREE.BufferGeometry; outerGeo: THREE.BufferGeometry } {
  // LatheGeometry phi in [0, PI] covers x >= 0 (+X hemisphere)!
  const steps = 32;
  const inProf: THREE.Vector2[] = [];
  const outProf: THREE.Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * (Math.PI / 2);
    inProf.push(new THREE.Vector2(Math.max(0.05, radius * Math.cos(th)), ySpring + radius * Math.sin(th)));
    outProf.push(new THREE.Vector2(Math.max(0.05, (radius + thickness) * Math.cos(th)), ySpring + (radius + thickness) * Math.sin(th)));
  }
  return {
    innerGeo: new THREE.LatheGeometry(inProf, 64, 0, Math.PI),
    outerGeo: new THREE.LatheGeometry(outProf, 64, 0, Math.PI),
  };
}

/**
 * Builds a Byzantine Column with Monolithic Verde Antico / Porphyry Shaft, Bronze Collar Rings,
 * Molded Base & Signature Inverted-Pyramid Basket/Impost Capital (Capitel Cimacio)!
 */
export function createByzantineColumnParts(height: number, radius: number): {
  shaftGeo: THREE.BufferGeometry;
  capitalBaseGeo: THREE.BufferGeometry;
} {
  const baseH = radius * 1.45;
  const capH = radius * 1.95;
  const shaftH = height - baseH - capH;

  const shaftGeo = new THREE.CylinderGeometry(radius*.9,radius,shaftH,48);
  shaftGeo.translate(0,baseH+shaftH/2,0);
  const trimParts: THREE.BufferGeometry[] = [];
  const yCap=baseH+shaftH;
  const profile=(pts:number[][],base:number)=>new THREE.LatheGeometry(pts.map(([r,y])=>
    new THREE.Vector2(r*radius,base+y*radius)),36);
  trimParts.push(
    new THREE.BoxGeometry(radius*2.83,baseH*.42,radius*2.83).translate(0,baseH*.21,0),
    profile([[1.33,.58],[1.33,.77],[1.14,.86],[1.24,.99],[1.22,1.08],[1,1.16],[1.09,1.24],[1.11,1.45],[1,1.49]],0),
    profile([[.89,-.06],[1,-.06],[1.02,.08],[.91,.14],[.99,.53],[1.13,.91],[1.3,1.33]],yCap),
    new THREE.CylinderGeometry(radius*1.94,radius*1.19,capH*.55,4).rotateY(Math.PI/4).translate(0,yCap+capH*.423,0),
    new THREE.BoxGeometry(radius*2.85,capH*.174,radius*2.85).translate(0,yCap+capH*.78,0),
    new THREE.BoxGeometry(radius*3.13,capH*.135,radius*3.13).translate(0,yCap+capH*.932,0)
  );
  for(let j=0;j<4;j++) {
    const a=j*Math.PI/2;
    for(let i=-3;i<=3;i++) {
      const relief=new THREE.TorusGeometry(radius*.19,radius*.048,5,12);
      relief.scale(.76,1.63,1).rotateX(.4).translate(i*.319*radius,yCap+radius*.93,radius*1.12).rotateY(a);
      trimParts.push(relief);
    }
    for(const sign of [-1,1]){
      const curl=new THREE.TorusGeometry(radius*.215,radius*.083,7,18);
      trimParts.push(curl.translate(sign*1.232*radius,yCap+radius*1.345,radius*1.295).rotateY(a));
    }
  }

  return { shaftGeo, capitalBaseGeo: mergeSafe(trimParts) };
}

/** A single şerefe with corbel courses, pierced parapet and a lead spire. */
export function createOttomanMinaretParts(totalH=61.5) {
  const scale=totalH/61.5;
  const shaft=[[3.06,0],[3.06,.5],[2.67,.66],[2.67,11.36],[2.86,11.5],[2.86,11.82],[2.56,12],[1.87,15.2],
    [1.84,15.35],[1.93,15.49],[1.93,15.75],[1.79,15.8],[1.49,40],[1.56,40.31],[1.65,40.7],[1.79,40.87],
    [1.79,41.02],[2.02,41.28],[2.02,41.47],[2.33,41.75],[2.33,41.99],[2.58,42.23],[2.58,42.59],
    [1.25,42.59],[1.21,49.8],[1.32,49.97],[1.32,50.2]];
  const revolve=(points:number[][],n:number)=>new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y*scale)),n);
  const parts:THREE.BufferGeometry[]=[revolve(shaft,20),revolve([[2.33,43.7],[2.55,43.7],[2.55,43.87],[2.33,43.87]],40)];
  for(let i=0;i<40;i++){
    const a=2*Math.PI*i/40;
    parts.push(new THREE.BoxGeometry(.13,1.14*scale,.18).translate(0,43.15*scale,2.44).rotateY(a));
    parts.push(new THREE.CylinderGeometry(.209,.047,.75*scale,5).translate(0,41.97*scale,2.31).rotateY(a));
  }
  const spire=revolve([[0,50.04],[1.52,50.04],[1.52,50.27],[.136,60.09],[.136,60.3],[.23,60.44],[.12,60.61],[0,61.5]],40);
  return {stoneGeo:mergeSafe(parts),leadSpireGeo:spire};
}
