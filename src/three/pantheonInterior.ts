import { createSurvey } from './pantheonSurvey';
import { portraitSculpture } from './pantheonSculpture';
import * as THREE from 'three';
import { SURVEY, createAtticBaseGroup, createCorinthianCapitalGroup, createEntasisShaftGeometry } from './pantheonGeometry';
import type { PantheonMat, PantheonTag } from './pantheonDetails';
import type { PantheonTextureLibrary } from './pantheonTextures';

type Group = THREE.Group;
type Mat = THREE.MeshStandardMaterial;
type Point = [number, number, number];
const { sin, cos, PI, exp } = Math;
const rad = PI / 180;
const R = SURVEY.rIn;
const H = SURVEY.hOrder;
const pair = [-1, 1];

// Coordinates in each bay are in metres, with +z towards the centre of the rotunda.
function bay(degrees: number, radius: number) {
  const group = new THREE.Group();
  group.position.set(sin(degrees * rad) * radius, 0, cos(degrees * rad) * radius);
  group.rotation.y = degrees * rad + PI;
  return group;
}

function mesh(g: Group, geo: THREE.BufferGeometry, mat: Mat, x: number, y: number, z: number) {
  const obj = new THREE.Mesh(geo, mat);
  obj.position.set(x, y, z);
  g.add(obj);
  return obj;
}

// Shared primitives stay instancable even for individual dentils, beads and flutes.
const cube = new THREE.BoxGeometry();
const orb = new THREE.SphereGeometry(1, 12, 8);
const disk = new THREE.CylinderGeometry(1, 1, 1, 40).rotateX(PI / 2);
const tube = new THREE.CylinderGeometry(1, 1, 1, 12);
function box(g: Group, m: Mat, w: number, h: number, d: number, x: number, y: number, z: number) {
  const b = mesh(g, cube, m, x, y, z);
  b.scale.set(w, h, d);
  return b;
}
function oval(g: Group, m: Mat, x: number, y: number, z: number, w: number, h: number, d: number) {
  const s = mesh(g, orb, m, x, y, z);
  s.scale.set(w, h, d);
  return s;
}
function rod(g: Group, m: Mat, a: Point, b: Point, r: number) {
  const delta = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const o = mesh(g, tube, m, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
  o.scale.set(r, delta.length(), r);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  return o;
}
function frame(g: Group, m: Mat, x: number, y: number, z: number, w: number, h: number, t: number, d: number) {
  for (const side of pair) {
    box(g, m, w, t, d, x, y+side*(h-t)/2, z+d/2);
    box(g, m, t, h-2*t, d, x+side*(w-t)/2, y, z+d/2);
  }
}
function inset(g: Group, rim: Mat, centre: Mat, x: number, y: number, z: number, w: number, h: number, t = .068) {
  box(g, centre, w-.02, h-.02, .052, x, y, z);
  frame(g, rim, x, y, z, w, h, t, .04);
}
function band(g: Group, m: Mat, radius: number, y0: number, y1: number, a: number, b: number, z = 0) {
  const n = Math.max(6, Math.ceil((b-a)*radius/48));
  const geo = new THREE.CylinderGeometry(radius, radius, y1-y0, n, 1, true, a*rad, (b-a)*rad);
  return mesh(g, geo, m, 0, (y0+y1)/2, z);
}
function turn(g: Group, m: Mat, radius: number, a: number, b: number, section: [number, number][], z = 0) {
  const geo = new THREE.LatheGeometry(section.map(([x, y]) => new THREE.Vector2(radius-x, y)),
    Math.ceil((b-a)*radius/50), a*rad, (b-a)*rad);
  // Keep the density of veining independent of sweep angle.
  const uv = geo.attributes.uv;
  for (let i=0; i<uv.count; i++) uv.setX(i, uv.getX(i)*(b-a)*rad*radius/3.5);
  return mesh(g, geo, m, 0, 0, z);
}
function extrude(g: Group, m: Mat, outline: THREE.Shape, depth: number, x: number, y: number, z: number) {
  const geometry = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled:false, curveSegments:32 });
  return mesh(g, geometry, m, x, y, z);
}
function arch(g: Group, m: Mat, r: number, thickness: number, depth: number, y: number, z: number) {
  const sh = new THREE.Shape();
  sh.absarc(0,0,r+thickness,0,PI,false);
  sh.lineTo(-r,0);
  sh.absarc(0,0,r,PI,0,true);
  sh.closePath();
  return extrude(g,m,sh,depth,0,y,z);
}

// A staffage figure is built in the round, without billboards or camera-facing planes.
// The profiles and attributes distinguish the figures; these are interpretations of
// the originals, not casts or surveys. Units within this function are metres at 1:1.
function sculpture(stone: Mat, relief: Mat, gilt: Mat, pose: 'madonna'|'anne'|'agnes'|'rasio'|'anastasius'|'joseph') {
  const g = new THREE.Group();
  const mother = pose === 'madonna' || pose === 'anne';
  const child = mother || pose === 'joseph';
  const male = !mother && pose !== 'agnes';
  const sign = pose === 'anne' || pose === 'anastasius' ? -1 : 1;
  const bell = (v:number) => exp(-v*v);

  // Share vertices across a closed seam. Keep the two edges of the mantle independent.
  function skin(target: Group, rows: number, sides: number,
    point: (t: number, a: number) => [number, number, number, number], open=false) {
    const xyz:number[] = [], rgb:number[] = [], uv:number[] = [], idx:number[] = [];
    for (let j=0; j<=rows; j++) for (let k=0; k<sides; k++) {
      const t = j/rows, u = k/(open?sides-1:sides);
      const [x,y,z,shade] = point(t, u*2*PI);
      xyz.push(x,y,z);
      rgb.push(shade,shade,shade);
      uv.push(u,t);
      if (j === rows || (open && k===sides-1)) continue;
      const i = j*sides+k, next = j*sides+(k+1)%sides;
      idx.push(i,next,i+sides, next,next+sides,i+sides);
    }
    const geo = new THREE.BufferGeometry();
    geo.setIndex(idx);
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    mesh(target,geo,relief,0,0,0);
  }
  // Contrapposto: unsupported leg bends forward and draws the diagonal mantle across the hip.
  skin(g,72,84,(t,a)=>{
    const sx = sin(a), cz = cos(a), front = Math.max(0,cz);
    const hip = bell((t-.53)/.155), knee = bell((t-.30)/.17), chest = bell((t-.85)/.115);
    const waist = bell((t-.7)/.10), shoulder = bell((t-.936)/.055);
    const neck = Math.max(0,t-.94)/.06;
    const w = (.22+.103*(1-t)**3+.035*hip-.04*waist+.04*chest+.042*shoulder)*(1-.70*neck);
    const d = (.16+.087*(1-t)**3+.022*hip-.022*waist+.053*chest)*(1-.64*neck);
    const shift = .038*hip-.035*knee+.013*chest;
    const taper = 1-neck*.92;
    const phase = a+.17*sin(5*t+.9)+.28*t*t+.06*sin(3*a+9*t);
    const arc = 40*(t+.11*cz-.106*sx*sign)+1.2*sin(12*t-1.6*sx);
    const fall = sin(15*phase)+.45*sin(23*phase-.6)+.17*sin(37*phase);
    const drape = sin(arc)+.43*sin(2*arc-.9);
    const fold = taper*(.02*fall*(1-.65*hip)+.022*front*drape*(hip+.6*chest));
    const kneeRelief = knee*front*bell((sx*sign-.42)/.37);
    const x = (w+fold)*sx+shift*sign;
    const z = (d+fold)*cz+.115*kneeRelief;
    const y = t*1.52+(.013+.011*sin(7*a)+.148*kneeRelief)*((1-t)**3);
    return [x,y,z,Math.min(1,.83+fold*8-.21*bell(t/.04)-.26*neck-.22*hip)];
  });
  // A second textile hangs between the supporting arm and the opposite
  // shoulder. Gravity pulls its hem into a series of catenary folds.
  const sweep=pose==='rasio' ? .92 : mother ? 1 : .79;
  skin(g,48,53,(t,a)=>{
    const u=a/PI-1, theta=1.77*u, across=sin(theta)*sign;
    const low=.211+.374*across+.328*across**2;
    const high=1.074+.155*across+.101*across**2;
    const y=(1-t)*low+t*high;
    const fold=sin(31*t+1.18*across+.6*sin(8*t+3*across))+.44*sin(63*t-2*across-.64);
    const weight=.69+.31*bell((t-.53)/.27);
    const edge=bell((t-.03)/.035)+bell((t-.972)/.038);
    const pleat=(.024*fold*weight+.014*edge)*sweep;
    const w=.265+.053*(1-t)**2-.042*bell((y-1.11)/.231);
    const x=(w+pleat)*sin(theta)+sign*(.037*bell((y-.85)/.31)-.035*bell((y-.45)/.24));
    const z=(.251+.074*(1-t)**3+pleat)*cos(theta)+.076*bell((y-.466)/.171)*bell(across/.45);
    return [x,y,z,Math.min(1,.734+pleat*8+.151*edge)];
  },true);
  // The rolled end of the pallium runs from the shoulder to the waist.
  skin(g,26,34,(t,a)=>{
    const u=a/PI-1;
    const x=sign*(-.154+.287*t+.072*u);
    const y=.96+.369*t-.078*u;
    const fold=.021*sin(10*u+1.3*sin(6*t))+.006*sin(20*u);
    const z=(.266-.028*t+fold)*Math.sqrt(Math.max(.04,1-(x/.342)**2))
      -.114*(bell(t/.118)+bell((t-1)/.11));
    return [x,y,z,.77+8*fold];
  },true);
  for (const s of pair) {
    const foot = oval(g,stone,.115*s,.044,.145,.066,.044,.146);
    foot.rotation.y = s*.27;
    for(let i=0;i<5;i++) oval(g,stone,(.118+.02*i)*s,.029,.283-i*.006,.014-.001*i,.016,.027);
  }
  rod(g,stone,[0,1.43,0],[.01*sign,1.61,.045],.084);
  function head(x:number, y:number, z:number, scale:number, yaw:number, veiled:boolean) {
    const h = new THREE.Group();
    h.position.set(x,y,z);
    h.rotation.set(.16,yaw,sign*.08);
    h.scale.setScalar(scale);
    g.add(h);
    skin(h,48,64,(t,a)=>{
      const sx = sin(a), cz = cos(a), f = Math.max(0,cz);
      const width = Math.sqrt(t*(1-t))*2;
      const xx = sx*(.083+.02*t-.015*bell((t-.11)/.122))*width;
      const nose = bell(xx/.016)*bell((t-.375)/.136);
      const eyes = bell((Math.abs(xx)-.038)/.024)*bell((t-.475)/.057);
      const lid = bell((Math.abs(xx)-.038)/.018)*bell((t-.454-.18*Math.abs(xx))/.019);
      const mouth = bell(xx/.028)*bell((t-.223-.128*Math.abs(xx))/.018);
      const lip = bell(xx/.028)*bell((t-.22)/.043);
      const brow = bell((t-.539-.48*Math.abs(xx))/.044);
      const chin = bell((t-.104)/.059);
      const zz = .112*width*cz+f*(.013*brow-.011*eyes+.042*nose-.005*mouth+.009*lip+.036*(1-t)+.014*chin);
      return [xx,(t-.5)*.251,zz,1-f*(.22*eyes+.51*lid+.47*mouth)-.21*t];
    });
    for (const s of pair) {
      oval(h,stone,s*.089,-.014,-.006,.014,.028,.016);
      oval(h,stone,s*.011,-.038,.136,.009,.007,.01);
    }
    oval(h,stone,0,.047,-.034,.106,.102,.107);
    for(let i=0;i<13;i++) {
      const a = i*PI/6.5;
      const curl = oval(h,stone,.089*sin(a),.057+.026*cos(a),.094*cos(a)-.019,.032,.044,.03);
      curl.rotation.z = .66*sin(3*a+.18);
      if(!veiled) oval(h,stone,.077*sin(a+.19),.089+.009*cos(a),.082*cos(a+.19)-.02,.024,.029,.025);
    }
    if (veiled) {
      skin(h,29,53,(t,a)=>{
        const ang = PI+(a-PI)*(.654+.346*t**4);
        const fold=sin(10*a+.8*t)+.64*sin(19*a+.85*t);
        const r = (.205-.067*t+.01*fold)*(1-.98*t**9);
        return [r*sin(ang),-.39+.547*t,r*cos(ang)-.06*(1-t),.81+.12*fold];
      },true);
    } else if (male && scale > .8) {
      for (let i=-3;i<=3;i++) {
        oval(h,stone,i*.019,-.097+i*i*.004,.089-i*i*.0027,.019,.057+.01*sin(i*3),.023).rotation.z = i*.109;
      }
    }
  }
  head(.019*sign,1.633,.04,1,child ? sign*.56 : -.37*sign,mother);

  // Model sleeves and wrists on a bent armature. Folds follow the elbow.
  for (const s of pair) {
    const outer = s === sign;
    const shoulder: Point = [s*.192,1.357,-.031];
    const elbow: Point = [s*(child?.269:.314),outer?1.086:1.142,.135];
    const hand: Point = child ? (outer?[s*.205,1.228,.294]:[sign*.11,1.335,.319])
      : outer ? [s*.124,1.073,.251] : [s*.46,1.386,.261];
    const curve = new THREE.CatmullRomCurve3([shoulder,elbow,hand].map(p=>new THREE.Vector3(...p)));
    const base = curve.computeFrenetFrames(24,false);
    const path = curve.getPoints(24);
    skin(g,24,24,(t,a)=>{
      const i=Math.round(t*24);
      const fold = .009*sin(6*a+t*3)+.01*cos(29*t-2*a);
      const radius = t<.76 ? .11-.035*t+fold+.021*bell((t-.69)/.063) : .093-.058*t;
      const p=path[i].clone().addScaledVector(base.normals[i],radius*cos(a)).addScaledVector(base.binormals[i],radius*sin(a));
      return [p.x,p.y,p.z,.8+fold*8];
    });
    const palm=new THREE.Group();
    palm.position.set(...hand);
    palm.rotation.z=outer?s*1.318:(child?s*1.055:-s*1.573);
    g.add(palm);
    oval(palm,stone,0,0,0,.044,.053,.029);
    for(let i=0;i<4;i++) oval(palm,stone,(i-1.5)*.015,.057,.003,.009,.036-.002*i,.012).rotation.x=.424;
    oval(palm,stone,.039,.022,.021,.014,.034,.014).rotation.z=-.42;
  }
  if(child) {
    const xx=.21*sign;
    head(xx,1.495,.26,.68,-.65*sign,false);
    skin(g,22,32,(t,a)=>{
      const fold=.01*sin(8*a+3*t)+.005*sin(14*a);
      const r=.081+.034*(1-t)**3+fold-.048*t**6;
      return [xx+r*sin(a),1.189+.254*t,.244+r*cos(a),.82+fold*11];
    });
    for (const s of pair) {
      const knee:Point=[xx+s*.066,1.203+s*.019,.325];
      const ankle:Point=[knee[0]-.033*sign,1.09+s*.022,.297];
      const reaching=s!==sign;
      const elbow:Point=[xx+s*.112,1.36,.253];
      const hand:Point=reaching?[.083*sign,1.468,.173]:[xx+s*.089,1.311,.337];
      rod(g,stone,[xx+s*.054,1.394,.25],elbow,.029);
      rod(g,stone,elbow,hand,.024);
      oval(g,stone,...elbow,.029,.031,.029);
      oval(g,stone,...hand,.024,.03,.021);
      rod(g,stone,[xx+s*.04,1.278,.244],knee,.042);
      oval(g,stone,...knee,.043,.042,.042);
      rod(g,stone,knee,ankle,.033);
      oval(g,stone,ankle[0],ankle[1],.32,.031,.024,.048);
    }
  } else {
    const x=-sign*.466;
    rod(g,gilt,[x,1.015,.264],[x,1.716,.264],.011);
    for(let k=0;k<8;k++) {
      const s=k%2===0?1:-1;
      oval(g,gilt,x+s*.026,1.482+k*.032,.264,.012,.08,.008).rotation.z=-s*.48;
    }
    if (pose==='agnes') {
      oval(g,stone,.262,.166,.022,.118,.165,.178);
      oval(g,stone,.296,.294,.15,.077,.081,.099);
      for(const s of pair) oval(g,stone,.296+s*.073,.31,.152,.051,.02,.025);
    }
  }
  return g;
}

// Sources for the clockwise order and programme: Churches of Rome, Santa Maria
// ad Martyres (plan, nos. 4–18); Desgodetz, Les édifices antiques de Rome,
// ch. I, pls. XVIII–XX, for the attic profiles and aedicule composition.
export function buildPantheonInterior(
  L: Group, hadrianic: Group, baroque: Group, textures: PantheonTextureLibrary,
  pbrMat: PantheonMat, tag: PantheonTag,
) {
  function palette(id:string) {
    const stone=(t:typeof textures.marbleWhite, color=0xffffff, roughness=.47)=>
      pbrMat(id,t,{color,roughness,bumpScale:.0055});
    return {
      white: stone(textures.marbleWhite,0xfff5e9),
      cream: stone(textures.travertine,0xffecdf,.63),
      grey: stone(textures.pavonazzetto),
      gold: stone(textures.gialloAntico),
      pink: stone(textures.breccia),
      green: stone(textures.serpentino),
      red: stone(textures.porphyry,0xfbe0dd),
      black: stone(textures.neroAntico),
      dark: pbrMat(id,null,{color:0x1b1411,roughness:.96}),
      gilt: pbrMat(id,textures.marbleWhite,{color:0xffbe55,roughness:.37,metalness:.55,bumpScale:.008}),
    };
  }
  const main=palette('niches'), shrine=palette('aediculae'), attic=palette('attic');
  const marble=pbrMat('aediculae',textures.marbleWhite,{roughness:.58,bumpScale:.003});
  const carved=pbrMat('aediculae',textures.marbleWhite,{roughness:.58,bumpScale:.003});
  carved.vertexColors=true;
  const capStone=pbrMat('niches',textures.marbleWhite,{color:0xf4e7d2,roughness:.66,bumpScale:.016});
  const capShrine=pbrMat('aediculae',textures.marbleWhite,{color:0xf4e7d2,roughness:.66,bumpScale:.016});
  const walnut=pbrMat('niches',textures.timberCedar,{color:0x633626,roughness:.49,bumpScale:.018});
  const bronze=pbrMat('niches',textures.bronzeAged,{roughness:.62,metalness:.45,bumpScale:.021});
  const yellow=pbrMat('niches',textures.travertine,{color:0xd69539,roughness:.57,bumpScale:.009});
  const survey=createSurvey(textures,pbrMat);
  const bardiglio=pbrMat('niches',textures.pavonazzetto,{color:0x796d79,roughness:.43,bumpScale:.008});
  // The smooth slabs and the fluted monoliths have distinct roughness,
  // veining and occlusion. Preserve the arrises along each of the 24 flutes.
  const warmShaft=survey.stone('order',.39,0xffdbbd);
  const paleShaft=survey.stone('order',.405,0xeee9f5);
  const monolith=survey.stone('aedicule',.32,0xc58a7a,'aediculae');
  warmShaft.vertexColors=paleShaft.vertexColors=true;
  const redShaft=pbrMat('aediculae',textures.rossoAntico,{color:0x993c37,roughness:.33,bumpScale:.003});
  const plum=pbrMat('niches',textures.pavonazzetto,{color:0x623343,roughness:.3,bumpScale:.004});
  const onyx=pbrMat('niches',textures.neroAntico,{color:0xbca7b5,roughness:.33,bumpScale:.004});
  const ochre=pbrMat('niches',textures.travertine,{color:0xf5c490,roughness:.67,bumpScale:.008});
  const dado=pbrMat('aediculae',textures.polishedWhite,{color:0xfff9f4,roughness:.48,bumpScale:.003});
  const cipollino=pbrMat('niches',textures.pavonazzetto,{color:0xfde5d7,roughness:.53,bumpScale:.006});
  const reference=new Map<string,Mat>();
  function detailMaterial(name:string, light:number){
    const key=name+light;
    if(reference.has(key))return reference.get(key)!;
    const t=textures.artwork[name];
    const mat=pbrMat('niches',null,{map:t,side:THREE.FrontSide,roughness:.8});
    mat.emissiveMap=t;
    mat.emissive.setScalar(light);
    reference.set(key,mat);
    return mat;
  }
  // UVs refer to small surface details in the original plates. Every panel
  // has its own support, mouldings, orientation and occlusion.
  function field(g:Group, name:string,light:number,x:number,y:number,z:number,w:number,h:number,
    rect?:[number,number,number,number],round=false){
    const geo=round? new THREE.CircleGeometry(.5,48) : new THREE.PlaneGeometry(1,1);
    if(rect){
      const [u,v,du,dv]=rect;
      const [iw,ih]=[500,662];
      const uv=geo.attributes.uv;
      for(let k=0;k<uv.count;k++)uv.setXY(k,(u+du*uv.getX(k))/iw,1-(v+dv*(1-uv.getY(k)))/ih);
    }
    return mesh(g,geo,detailMaterial(name,light),x,y,z).scale.set(w,h,1);
  }
  const recess=pbrMat('attic',textures.travertine,{color:0x9ca3af,roughness:.85,bumpScale:.032});
  const shadow=pbrMat('aediculae',textures.breccia,{color:0x665d57,roughness:.85,bumpScale:.029});
  const sideShade=pbrMat('niches',textures.neroAntico,{color:0x847361,roughness:.88,bumpScale:.034});
  const alabaster=pbrMat('attic',textures.pavonazzetto,{color:0xc9c5bf,roughness:.66,bumpScale:.021});
  const fluted=createEntasisShaftGeometry(8.95,.562,.487,true);
  const fpos=fluted.attributes.position;
  const fluteTones:number[]=[];
  for(let i=0;i<fpos.count;i++){
    const angle=Math.atan2(fpos.getX(i),fpos.getZ(i));
    const y=fpos.getY(i);
    const t=Math.abs((fluted.attributes.uv.getX(i)*24)%1-.438);
    const cavity=1-.33*Math.sqrt(Math.max(0,1-(t/.436)**2));
    const wrap=.68+.31*Math.cos(angle+.48);
    const contact=1-.46*Math.exp((Math.abs(y)-4.48)*1.98);
    const tone=(.47+.53*cavity)*contact*(.42+.58*wrap);
    fluteTones.push(tone,tone,tone*1.02);
  }
  fluted.setAttribute('color',new THREE.Float32BufferAttribute(fluteTones,3));
  const smooth=createEntasisShaftGeometry(3.82,.271,.232,false);

  // The axis is shared by the abacus, shaft and plinth. Neither entablature
  // floats above its capitals, even when the layer is exploded.
  const bigBase=createAtticBaseGroup(.562,.54,main.white);
  const bigTop=createCorinthianCapitalGroup(.487,1.21,capStone);
  const smallBase=createAtticBaseGroup(.271,.268,shrine.white);
  const smallTop=createCorinthianCapitalGroup(.232,.592,capShrine);
  survey.capital(bigTop);
  const cuts=[survey.shaft(fluted,false),survey.shaft(fluted,true)];
  const smoothCuts=[survey.shaft(smooth,false,true),survey.shaft(smooth,true,true)];
  function column(g: Group, x: number, y: number, z: number, m: Mat, small=false) {
    const base=(small?smallBase:bigBase).clone();
    const top=(small?smallTop:bigTop).clone();
    base.position.set(x,y,z);
    top.position.set(x,y+(small?4.088:9.49),z);
    const shaft=small?(g.name==='agnes'?monolith:m):(m===main.gold||g.name==='apse')?warmShaft:paleShaft;
    const k=x>0?1:0;
    mesh(g,small?(shaft===monolith?smoothCuts[k]:smooth):cuts[k],shaft,x,y+(small?.268:5.015),z);
    g.add(base,top);
  }
  function pilaster(g: Group, x: number, z: number, m:Mat) {
    box(g,m,1.15,9.33,.4,x,4.99,z);
    survey.pilaster(g,x,z);
    for(const [w,h,y,d] of [[1.48,.21,.105,.63],[1.35,.14,.28,.59],[1.27,.14,.42,.53],[1.24,.14,9.446,.5],[1.58,.22,10.59,.66]]) {
      box(g,main.white,w,h,d,x,y,z);
    }
    const cap=bigTop.clone();
    cap.position.set(x,9.49,z+.015);
    cap.scale.z=.45;
    g.add(cap);
  }

  // The raking cornice is an arc of constant radius on curved pediments.
  // Three concentric returns create the projecting sima and recessed tympanum.
  function pediment(g: Group, m: typeof main, y: number, w: number, h: number, depth: number, round: boolean) {
    const r=(w*w/4+h*h)/(2*h), alpha=Math.asin(w/(2*r));
    const sh=new THREE.Shape();
    sh.moveTo(-w/2,0);
    sh.lineTo(w/2,0);
    if(round) sh.absarc(0,h-r,r,PI/2-alpha,PI/2+alpha,false);
    else sh.lineTo(0,h);
    sh.closePath();
    extrude(g,m.green,sh,depth,0,y,0);
    const slope=Math.atan2(h,w/2);
    const pieces:[number,number,number,Mat][]=[
      [0,.064,.03,m.black], [.065,.072,.062,m.cream], [.137,.039,.096,m.grey],
      [.176,.09,.135,m.white], [.266,.034,.146,m.cream],
    ];
    for(const [offset,t,front,mat] of pieces) {
      if(round) {
        const path=new THREE.Shape();
        path.absarc(0,0,r+offset+t,PI/2-alpha,PI/2+alpha,false);
        path.absarc(0,0,r+offset,PI/2+alpha,PI/2-alpha,true);
        path.closePath();
        extrude(g,mat,path,depth+front,0,y+h-r,0);
      } else {
        for(const s of pair) {
          const beam=box(g,mat,w/(2*cos(slope))+.075,t,depth+front,s*w/4,y+h/2+(offset+t/2)/cos(slope),(depth+front)/2);
          beam.rotation.z=-s*slope;
        }
      }
    }
    box(g,m.white,w+.34,.118,depth+.19,0,y+.024,(depth+.19)/2);
    box(g,m.cream,w+.21,.066,depth+.12,0,y-.067,(depth+.12)/2);
  }

  const panels=new Map<string,Mat>();
  const panelPlane=new THREE.PlaneGeometry(1,1);
  function painting(id:string, key:string, draw:()=>HTMLCanvasElement) {
    const name=id+key;
    const material=panels.get(name);
    if(material) return material;
    const map=new THREE.CanvasTexture(draw());
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=8;
    const paint=pbrMat(id,null,{map,roughness:.68,side:THREE.FrontSide});
    paint.addEventListener('dispose',()=>map.dispose());
    panels.set(name,paint);
    return paint;
  }
  function lettering(g:Group,id:string,lines:string[],color:string,background:string,
    y:number,z:number,w:number,h:number) {
    const paint=painting(id,lines.join('|'),()=>{
      const cv=document.createElement('canvas');
      cv.width=1024;
      cv.height=Math.max(64,Math.round(h/w*cv.width));
      const c=cv.getContext('2d')!;
      c.fillStyle=background;
      c.fillRect(0,0,cv.width,cv.height);
      c.textAlign='center';
      c.textBaseline='middle';
      c.fillStyle=color;
      const row=cv.height/lines.length;
      c.font='bold '+Math.floor(row*.61)+'px Georgia, serif';
      lines.forEach((s,i)=>c.fillText(s,cv.width/2,row*(i+.48),cv.width*.94));
      return cv;
    });
    mesh(g,panelPlane,paint,0,y,z).scale.set(w,h,1);
  }

  function icon(g:Group, m:typeof main, x:number, y:number, z:number, size:number, variant=0, artwork?:string) {
    const panel=new THREE.Group();
    g.add(panel);
    panel.position.set(x,y,z);
    panel.scale.setScalar(size);
    inset(panel,m.gilt,variant===0?yellow:m.dark,0,0,0,1.2,1.62,.08);
    frame(panel,m.black,0,0,.026,1.06,1.48,.024,.021);
    frame(panel,m.gilt,0,0,.027,.985,1.405,.018,.018);
    const image=detailMaterial(artwork??'altar',variant===0?.34:.27);
    mesh(panel,panelPlane,image,0,0,.033).scale.set(.956,1.375,1);
    for(let i=0;i<4;i++) {
      const s=i%2===0?1:-1;
      const t=i<2?1:-1;
      oval(panel,m.cream,s*.544,t*.749,.047,.03,.03,.015);
    }
  }

  // The exposed brick core lies behind sections of opus sectile. Align these
  // facing panels with the actual chord ends of each excavated bay.
  const halfOpen=[Math.asin(3.65/R)/rad,11.8,12.2,11.8,12.6,11.8,12.2,11.8];
  const pierDress=new THREE.Group();
  for(let i=0;i<8;i++) {
    const a=45*i+halfOpen[i]-.16, b=45*(i+1)-halfOpen[(i+1)%8]+.16;
    band(pierDress,main.pink,R-.083,0,10.76,a,b);
    band(pierDress,main.cream,R-.112,.05,1.65,a,b);
    band(pierDress,main.grey,R-.121,9.21,10.71,a,b);
    for(const y of [.23,1.67,6.76,9.17]) {
      band(pierDress,main.green,R-.168,y-.061,y+.061,a,b);
      band(pierDress,main.white,R-.15,y+.061,y+.123,a,b);
    }
    const panels=9, increment=(b-a)/panels;
    const span=2*Math.tan(increment*rad/2)*(R-.186);
    for(let j=0;j<panels;j++){
      const plaque=bay(a+increment*(j+.5),R-.186);
      survey.panel(plaque,'order',j%2?[61,28,119,38,116,94,58,87]:[136,47,181,52,179,116,127,106],
        0,9.96,.011,span+.007,1.339,j%2?.54:.49);
      pierDress.add(plaque);
    }
    if(i===5) {
      const side=bay(22.5+45*i+7.26,R-.32);
      {
        mesh(side,disk,main.white,0,4.548,.123).scale.set(.548,.67,.092);
        mesh(side,disk,main.cream,0,4.548,.167).scale.set(.457,.578,.095);
        mesh(side,disk,main.grey,0,4.548,.206).scale.set(.414,.534,.043);
        {
          // Bronze bust, projected from the public-domain image by A. Pingstone.
          // The oval field is recessed into the curved marble frame.
          const relief=new THREE.PlaneGeometry(1,1,86,108);
          const {position,uv}=relief.attributes;
          for(let n=0;n<position.count;n++){
            let x=position.getX(n)*2,y=position.getY(n)*2;
            const tx=x*Math.sqrt(1-y*y/2),ty=y*Math.sqrt(1-x*x/2);
            const mass=(x0:number,y0:number,w:number,h:number)=>Math.exp(-(((tx-x0)/w)**2+((ty-y0)/h)**2));
            const depth=.093*mass(.03,-.21,.69,.32)+.121*mass(.01,.38,.245,.31)+.032*mass(-.11,.407,.085,.065);
            position.setXYZ(n,.417*tx,.538*ty,depth);
            uv.setXY(n,(435+355*tx-39*ty)/832,1-(689-452*ty)/1409);
          }
          relief.computeVertexNormals();
          const portrait=pbrMat('niches',null,{map:textures.artwork.raphael,metalness:.24,roughness:.48});
          portrait.emissiveMap=textures.artwork.raphael;
          portrait.emissive.setScalar(.32);
          mesh(side,relief,portrait,0,4.548,.231);
          box(side,main.cream,.248,.041,.191,0,4.08,.27);
          box(side,main.white,.205,.048,.161,0,4.033,.26);
          for(const d of pair)oval(side,main.cream,d*.071,3.972,.281,.052,.095,.067);
        }
      }
      pierDress.add(side);
    }
  }
  L.add(tag(pierDress,'niches'));

  // The paired frontons beside the entrance and main apse are triangular.
  // In the coordinate system of the viewer, left on entering is -X.
  const figures = ['nicholas','coronation','anne','rasio','anastasius','madonna','agnes','assumption'] as const;
  figures.forEach((figure,i)=>{
    const g=bay(22.5+45*i,R-.191);
    const m=shrine;
    const round=[1,2,5,6].includes(i);
    const shaft=round?redShaft:m.gold;
    const raphael=figure==='madonna';
    g.name=figure;
    box(g,m.grey,4.31,.246,1.68,0,.123,.735);
    box(g,m.cream,4.13,.118,1.524,0,.305,.703);
    box(g,i===6?dado:m.white,4.013,1.746,1.288,0,1.219,.593);
    survey.aedicule(g,i);
    if(i===6){
      survey.panel(g,'pavonazzetto',[.07,.06,1.25,.567],0,1.22,1.242,4.011,1.743,.62,undefined,0xfffcf8,'aediculae');
    }
    if(i!==6){
      inset(g,m.green,m.pink,0,1.217,1.228,3.836,1.586,.066);
      for(const s of pair) inset(g,m.white,m.grey,s*1.413,1.212,1.268,.748,1.386,.079);
    }
    if(raphael) {
      box(g,m.dark,2.143,1.43,.05,0,1.23,1.296);
      box(g,m.white,1.994,.778,.751,0,.898,1.36);
      box(g,m.cream,2.09,.098,.8,0,1.305,1.36);
      box(g,m.white,2.052,.124,.753,0,.462,1.36);
      inset(g,m.cream,m.white,0,.898,1.724,1.819,.67,.046);
      lettering(g,'aediculae',['OSSA ET CINERES','RAPHAELIS SANCTII VRBINATIS',
        'ILLE HIC EST RAPHAEL TIMVIT QVO SOSPITE VINCI','RERVM MAGNA PARENS ET MORIENTE MORI'],
        '#58483a','#e4d7bd',.898,1.754,1.709,.56);
      for(let j=-11;j<=11;j++) rod(g,bronze,[j*.094,.386,1.855],[j*.094,1.87,1.855],.011);
      for(const y of [.443,1.613,1.812]) box(g,bronze,2.185,.046,.054,0,y,1.862);
    } else if(i!==6) {
      inset(g,m.white,m.red,0,1.215,1.271,1.92,1.342);
      inset(g,m.gold,m.grey,0,1.215,1.309,1.681,1.105,.048);
      mesh(g,disk,m.green,0,1.212,1.353).scale.set(.459,.459,.021);
      mesh(g,disk,m.pink,0,1.212,1.372).scale.set(.412,.412,.016);
    }
    for(const [w,h,y,d,mat] of [
      [4.091,.089,2.109,1.459,m.cream],[4.219,.118,2.207,1.62,m.white],
      [4.281,.073,2.301,1.712,m.green],[4.342,.133,2.402,1.74,m.white],
    ] as const) box(g,mat,w,h,d,0,y,d/2-.078);
    box(g,m.grey,3.832,4.71,.221,0,4.799,.07);
    inset(g,m.cream,shadow,0,4.744,.169,2.521,4.363,.1);
    frame(g,m.black,0,4.744,.193,2.272,4.111,.083,.086);
    frame(g,m.cream,0,4.744,.212,2.423,4.301,.201,.321);
    frame(g,m.gilt,0,4.744,.209,2.337,4.182,.041,.068);
    frame(g,m.cream,0,4.744,.218,2.264,4.108,.088,.164);
    frame(g,m.white,0,4.744,.286,2.389,4.259,.032,.126);
    frame(g,m.gold,0,4.744,.529,2.434,4.308,.061,.031);
    frame(g,m.grey,0,4.744,.529,2.279,4.169,.05,.024);
    // Paired torus and fillet running up each side of the recess.
    for (const s of pair) {
      rod(g,m.white,[s*1.059,2.71,.533],[s*1.059,6.773,.533],.027);
      rod(g,m.cream,[s*1.175,2.71,.541],[s*1.175,6.773,.541],.016);
    }
    for(const s of pair) {
      column(g,s*1.511,2.468,1.131,shaft,true);
      box(g,shaft,.412,4.541,.28,s*1.534,4.803,.282);
    }
    if(figure==='nicholas'||figure==='assumption'||figure==='coronation') {
      const painting=pbrMat('aediculae',null,{map:textures.artwork[figure],roughness:.83,side:THREE.FrontSide});
      painting.emissiveMap=textures.artwork[figure];
      painting.emissive.setScalar(figure==='coronation'?.46:.39);
      const h=figure==='coronation'?1.877:figure==='assumption'?3.59:3.937;
      const plate=new THREE.PlaneGeometry(2.087,h);
      if(figure==='nicholas'){
        const uv=plate.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setX(i,.135+uv.getX(i)*.721);
      }
      inset(g,m.gold,m.dark,0,4.744,.296,2.213,4.057,.042);
      frame(g,m.gilt,0,4.744,.359,2.134,h+.06,.032,.064);
      mesh(g,plate,painting,0,4.744,.39);
    } else {
      const statue=textures.portraits[figure] ? portraitSculpture(figure,textures.portraits[figure],pbrMat) : sculpture(marble,carved,m.gilt,figure);
      statue.position.set(0,2.802,.846);
      statue.scale.setScalar(raphael?1.852:1.831);
      statue.rotation.y=raphael?-.076:figure==='anne'?.135:0;
      g.add(statue);
      box(g,m.grey,1.595,.178,1.194,0,2.562,.815);
      box(g,m.white,1.472,.158,1.112,0,2.724,.815);
    }
    box(g,m.white,4.064,.213,1.622,0,7.245,.722);
    box(g,m.cream,4.208,.082,1.702,0,7.386,.761);
    box(g,m.green,4.006,.37,1.61,0,7.608,.711);
    box(g,m.white,4.242,.119,1.741,0,7.852,.761);
    for(let j=-10;j<=10;j++) box(g,m.cream,.131,.126,.159,j*.195,7.788,1.604);
    pediment(g,m,8.001,4.158,.818,1.635,round);
    L.add(tag(g,'aediculae'));
  });


  function candelabrum(g:Group, x:number, y:number, z:number, height:number, arms=false) {
    const cand=new THREE.Group();
    g.add(cand);
    cand.position.set(x,y,z);
    cand.scale.setScalar(height);
    const shape=[[.09,0],[.09,.025],[.071,.037],[.061,.081],[.032,.094],[.04,.12],
      [.03,.136],[.017,.245],[.045,.29],[.027,.34],[.017,.362],[.017,.5],[.036,.531],
      [.023,.566],[.056,.595],[.056,.614],[0,.614]];
    mesh(cand,new THREE.LatheGeometry(shape.map(([a,b])=>new THREE.Vector2(a,b)),16),main.gilt,0,0,0);
    rod(cand,main.white,[0,.615,0],[0,1,0],.019);
    if(arms) for(let j=0;j<6;j++) {
      const xx=.153*cos(j*PI/3), zz=.153*sin(j*PI/3);
      rod(cand,main.gilt,[0,.36,0],[xx,.451,zz],.009);
      rod(cand,main.gilt,[xx,.45,zz],[xx,.523,zz],.017);
      rod(cand,main.white,[xx,.52,zz],[xx,.708,zz],.012);
    }
  }

  // The six side chapels are set into the drum. The royal tombs occupy the
  // two curved bays. The four oblique chapels each have three recesses.
  for(const deg of [45,90,135,225,270,315]) {
    const g=bay(deg,21.14);
    const round=deg%90===0, m=main;
    for(const s of pair) {
      column(g,s*1.63,0,-.074,round||deg===315?m.grey:m.gold);
      pilaster(g,s*4.74,.092,cipollino);
    }
    box(g,m.cream,8.973,.246,4.76,0,10.82,-1.915);
    for(let i=-3;i<=3;i++) for(let j=0;j<3;j++) {
      box(g,m.gold,1.076,.103,1.062,i*1.213,10.674,-j*1.188-.555);
      box(g,m.cream,.94,.06,.923,i*1.213,10.601,-j*1.188-.555);
    }
    if(round) {
      const wall=band(g,ochre,4.262,.013,10.735,90,270,-.143);
      wall.scale.z=.86;
      band(g,m.grey,4.198,.016,1.661,90,270,-.143).scale.z=.86;
      band(g,m.cream,4.197,8.936,9.189,90,270,-.143).scale.z=.86;
      for(const y of [6.91,7.045,9.273,10.08])band(g,y<8?m.black:m.cream,4.16,y-.038,y+.038,90,270,-.143).scale.z=.86;
      survey.royalWall(g,deg);
      if(deg===270){
        survey.urn(g,plum,onyx);
        rod(g,bronze,[0,10.693,-.046],[0,6.085,-.046],.013);
        mesh(g,new THREE.TorusGeometry(.144,.022,6,24),bronze,0,7.21,-.046);
        for(let i=0;i<12;i++){
          const a=i*PI/6;
          oval(g,bronze,.183*cos(a),7.21+.183*sin(a),-.046,.029,.084,.027).rotation.z=a-PI/2;
        }
        for(const s of pair)rod(g,bronze,[0,6.781,-.046],[.299*s,5.497,-.046],.012);
        oval(g,bronze,0,5.43,-.046,.338,.145,.257);
        oval(g,plum,0,5.288,-.046,.14,.118,.127);
      }else{
        const royal=bronze;
        box(g,m.black,5.639,6.949,.69,0,3.713,-2.337);
        inset(g,bronze,royal,0,4.04,-1.991,5.471,5.484,.229);
        frame(g,m.gilt,0,4.04,-1.971,5.141,5.155,.054,.053);
        lettering(g,'niches',['VITTORIO EMANUELE II','PADRE DELLA PATRIA'],
          '#ccad77','#423124',4.125,-1.959,4.483,.94);
        box(g,bronze,5.707,.178,.92,0,6.991,-2.322);
        box(g,royal,5.553,.341,1.619,0,.187,-2.002);
        box(g,m.cream,4.586,1.033,1.487,0,.942,-1.91);
        box(g,bronze,4.821,.137,1.578,0,1.518,-1.91);
        mesh(g,disk,m.gilt,0,1.003,-1.145).scale.set(.394,.394,.071);
        for(const s of pair) {
          box(g,bronze,.354,5.91,.735,s*2.636,4.038,-2.012);
          box(g,m.gilt,.054,5.61,.043,s*2.575,4.078,-1.641);
          for(let i=0;i<8;i++) {
            const feather=oval(g,bronze,s*(.314+.13*i),7.315+.059*i,-2.128,.128,.294,.079);
            feather.rotation.z=-s*.939;
          }
        }
        mesh(g,disk,m.gilt,0,7.387,-2.074).scale.set(.306,.379,.073);
        box(g,m.red,.475,.561,.073,0,7.375,-2.014);
        box(g,m.white,.459,.093,.049,0,7.395,-1.956);
        box(g,m.white,.087,.552,.049,0,7.368,-1.956);
        // The lamp is suspended from the coffered soffit, clear of the inscription.
        rod(g,bronze,[0,10.667,-.06],[0,6.389,-.06],.018);
        oval(g,m.gilt,0,6.298,-.06,.231,.113,.231);
        oval(g,m.red,0,6.151,-.06,.093,.135,.093);
      }
    } else {
      const back=deg===225||deg===135 ? pbrMat('niches',textures.opusTestaceum,{color:0xbba68e,roughness:.89,bumpScale:.053}) : ochre;
      box(g,back,8.831,10.72,.085,0,5.362,-3.491);
      for(const s of pair) box(g,m.cream,.105,10.689,3.61,s*4.309,5.343,-1.782);
      for(const y of [7.266,7.384,9.166,9.237,10.411]){
        box(g,y===7.266?m.green:m.white,8.573,.085,.195,0,y,-3.374);
        for(const s of pair)box(g,m.white,.18,.085,3.41,s*4.189,y,-1.694);
      }
      for(let k=-6;k<=6;k++)
        box(g,k%2?m.cream:m.pink,.652,1.098,.124,k*.656,9.833,-3.378);
      for(let j=-1;j<=1;j++) {
        const x=j*2.793;
        {
          inset(g,m.cream,m.gold,x,8.225,-3.371,2.733,1.56,.092);
          inset(g,m.gilt,bardiglio,x,8.225,-3.334,2.492,1.329,.046);
          frame(g,m.gold,x,8.225,-3.302,2.301,1.176,.059,.063);
          if(deg===315){
            // Remaining upper paintings are seen through the intercolumniations
            // in the complete chapel plate. Do not duplicate one across the bay.
            const upper:[number,number,number,number][]=[[178,279,33,29],[241,264,31,29],[324,251,66,34]];
            field(g,'scripture',.39,x,8.225,-3.264,2.195,1.071,upper[j+1]);
          }
        }
        if(deg===135&&j!==0)continue;
        inset(g,m.cream,deg===315?m.green:sideShade,x,4.327,-3.442,2.42,5.533,.122);
        frame(g,m.black,x,4.327,-3.416,2.236,5.317,.123,.169);
        frame(g,m.gold,x,4.327,-3.411,2.495,5.618,.132,.21);
        if(j!==0) {
          if(deg===315||deg===45){
            const canvas=deg===315?(j<0?'shepherds':'magi'):(j<0?'lorenzo':'thomas');
            const h=canvas==='lorenzo'?4.21:canvas==='thomas'?3.38:canvas==='shepherds'?2.54:2.69;
            if(deg===315){
              // Recessed stone fields above and below the Cozza frescoes.
              for(const y of [2.335,6.395]){
                inset(g,m.cream,cipollino,x,y,-3.361,2.218,1.084,.078);
                frame(g,bronze,x,y,-3.304,2.148,1.018,.042,.065);
              }
            }
            const y=4.45;
            inset(g,m.cream,bardiglio,x,y,-3.365,2.32,h+.22,.077);
            frame(g,bronze,x,y,-3.321,2.21,h+.095,.055,.086);
            frame(g,m.gilt,x,y,-3.267,2.133,h+.041,.019,.018);
            field(g,canvas,deg===315?.42:.68,x,y,-3.285,2.13,h);
            box(g,m.cream,2.324,.102,.28,x,y-h/2-.157,-3.289);
          } else inset(g,m.gold,bardiglio,x,4.472,-3.321,1.801,3.86,.071);
        }
      }
      box(g,m.grey,8.499,1.549,.183,0,.782,-3.306);
      box(g,m.cream,3.5,1.498,1.146,0,.769,-2.194);
      inset(g,m.gold,m.pink,0,.757,-1.618,3.181,1.158);
      box(g,m.white,3.712,.145,1.315,0,1.589,-2.162);
      if(deg===225) {
        // Survey the features in the 960 × 1466 reference image in pixel
        // coordinates. The wood, body, tabernacle and brick frame have
        // independent offsets from the back wall.
        const panel=new THREE.PlaneGeometry(3.21,4.902,156,234);
        const {position,uv}=panel.attributes;
        for(let i=0;i<position.count;i++){
          const x=uv.getX(i)*960,y=(1-uv.getY(i))*1466;
          const soft=(n:number,w:number)=>1-THREE.MathUtils.smoothstep(Math.abs(n)-w,-7,7);
          const beam=soft(x-492,31)*soft(y-740,467);
          const arm=soft(y-492,32)*soft(x-491,316);
          const timber=.082*Math.max(arm,beam);
          const reveal=.119*Math.max(1-soft(x-486,340),1-THREE.MathUtils.smoothstep(152,165,y-((x-478)/76)**2));
          const armSpan=.075*soft(y-(522-.145*Math.abs(x-483)),15)*soft(x-490,289);
          const head=.17*soft(x-474,36)*soft(y-527,33);
          const tunic=.18*soft(x-488,51)*soft(y-684,158);
          const legs=.131*soft(x-489,33)*soft(y-922,126);
          const shrine=.281*soft(x-478,122)*soft(y-1361,134);
          const d=Math.max(timber,reveal,shrine,armSpan+timber,head+timber,tunic,legs);
          position.setZ(i,d);
        }
        panel.computeVertexNormals();
        const oak=pbrMat('niches',null,{map:textures.artwork.crucifix,roughness:.78});
        oak.emissiveMap=textures.artwork.crucifix;oak.emissive.setScalar(.32);
        mesh(g,panel,oak,0,4.114,-3.18);
        for(const s of pair) candelabrum(g,s*3.351,.014,-.919,3.685,true);
      } else if(deg===315) {
        survey.joseph(g);
        for(const s of pair){
          const wall=new THREE.Group();
          wall.position.set(s*4.244,0,-1.784);
          wall.rotation.y=-s*PI/2;
          g.add(wall);
          inset(wall,m.green,bardiglio,0,4.52,0,3.187,4.85,.057);
          frame(wall,m.gold,0,4.52,.021,3.043,4.647,.141,.136);
          frame(wall,m.gilt,0,4.52,.035,2.811,4.349,.092,.057);
          frame(wall,m.cream,0,4.52,.119,2.946,4.55,.041,.046);
          box(wall,m.green,3.316,.116,.224,0,2.009,.095);
          box(wall,m.gold,3.19,.079,.153,0,2.106,.054);
          inset(wall,m.grey,m.white,0,1.031,0,3.37,1.789,.087);
          inset(wall,m.green,bardiglio,0,8.225,.003,3.051,1.579,.102);
          frame(wall,m.gold,0,8.225,.021,2.809,1.348,.117,.133);
          frame(wall,m.gilt,0,8.225,.124,2.766,1.301,.043,.049);
          survey.relief(wall,s);
        }
        const lining=pbrMat('niches',textures.marbleWhite,{color:0x555054,roughness:.71});
        box(g,lining,2.52,4.57,.087,0,3.911,-3.248);
        frame(g,m.white,0,3.911,-3.202,2.567,4.73,.091,.59);
        frame(g,m.grey,0,3.911,-3.151,2.716,4.856,.08,.56);
        for(const side of pair)box(g,m.white,.13,4.71,.332,side*1.467,3.958,-2.628);
        // Marble crown and gilded sunburst, measured against the canopy.
        for(let j=0;j<4;j++)box(g,j%2?m.grey:m.white,2.89+.137*j,.108,.83+.069*j,0,6.36+.102*j,-2.9);
        for(let j=-14;j<=14;j++){
          const a=j*.086,r=.83+.265*Math.cos(6*a)+.11*Math.sin(17*a);
          rod(g,m.gilt,[0,6.84,-2.43],[r*Math.sin(a),6.84+r*Math.cos(a),-2.43],.031);
        }
        mesh(g,disk,bronze,0,6.9,-2.85).scale.set(.251,.245,.07);
        const joseph=portraitSculpture('joseph',textures.portraits.joseph,pbrMat);
        joseph.position.set(0,1.66,-2.5);
        joseph.scale.setScalar(1.883);
        g.add(joseph);
        // The narrow metal nimbus behind Joseph's head.
        mesh(g,new THREE.TorusGeometry(.253,.009,8,64),bronze,.127,4.31,-2.62);
      } else icon(g,m,0,4.4,-3.314,2.05,deg===45?1:2,deg===45?"annunciation":"clemenza");
      for(const s of pair) candelabrum(g,s*1.343,1.665,-2.03,1.119);
      if(deg===135) {
        for(let i=-11;i<=11;i++) rod(g,bronze,[i*.154,0,-.807],[i*.154,1.618,-.807],.018);
        for(const y of [.123,1.385,1.528]) box(g,bronze,3.528,.054,.067,0,y,-.807);
      }
    }
    L.add(tag(g,'niches'));
  }

  // From bottom up: fascias, astragal, porphyry frieze, ovolo, dentils,
  // modillions, corona and cymatium. The same order returns into the sanctuary.
  function entablature(g:Group,radius:number,a:number,b:number,z=0) {
    const m=main;
    const k=z===0?1:.475;
    const moulding=(path:[number,number][])=>turn(g,m.white,radius,a,b,path.map(([r,y])=>[r*k,y]),z);
    moulding([[.008,10.699],[.702,10.699],[.702,10.858],[.754,10.876],
      [.754,11.021],[.817,11.045],[.817,11.256],[.89,11.279],[.91,11.329],
      [.917,11.386],[.925,11.419],[.958,11.445],[.958,11.495],[.749,11.495]]);
    band(g,m.red,radius-.782*k,11.489,12.063,a,b,z);
    moulding([[.756,12.048],[.832,12.048],[.921,12.071],[.944,12.133],
      [.971,12.162],[.997,12.198],[1.022,12.218],[1.022,12.347],[1.14,12.347],
      [1.14,12.402],[1.094,12.424],[1.094,12.539],[1.459,12.539],[1.459,12.626],
      [1.491,12.65],[1.498,12.695],[1.547,12.742],[1.547,H],[0,H]]);
    const n=Math.round((b-a)*rad*(radius-1.11)/.429);
    for(let j=0;j<n;j++) {
      const angle=(a+(j+.5)*(b-a)/n)*rad;
      box(g,m.cream,.215,.157,.306*k,(radius-1.232*k)*sin(angle),12.463,(radius-1.232*k)*cos(angle)+z).rotation.y=angle;
      for(const side of pair) {
        const theta=angle+side*rad*(b-a)/n/4;
        box(g,m.white,.132,.126,.115*k,(radius-1.065*k)*sin(theta),12.287,(radius-1.065*k)*cos(theta)+z).rotation.y=theta;
      }
    }
  }
  const mainOrder=new THREE.Group();
  entablature(mainOrder,R,9.76,168.12);
  entablature(mainOrder,R,191.88,350.24);
  L.add(tag(mainOrder,'niches'));

  // The spandrels seal the rectangular recesses in the masonry of the attic.
  function axialArch(g:Group,r:number,distance:number) {
    const w=r+.948, top=20.697-H;
    const sh=new THREE.Shape();
    sh.moveTo(-w,0);
    sh.lineTo(-r,0);
    sh.absarc(0,0,r,PI,0,true);
    sh.lineTo(w,0);
    sh.lineTo(w,top);
    sh.lineTo(-w,top);
    sh.closePath();
    extrude(g,main.pink,sh,.873,0,H,-distance-.873);
    arch(g,main.cream,r,.684,.187,H,-distance-.123);
    for(const [offset,width,d,mat] of [
      [0,.119,.23,main.white],[.119,.094,.188,main.grey],[.213,.103,.155,main.white],
      [.316,.067,.185,main.cream],[.383,.09,.241,main.white],[.473,.138,.152,main.gold],
      [.611,.061,.16,main.green],[.672,.116,.113,main.cream],
    ] as const) arch(g,mat,r+offset,width,d,H,-distance-.019);
    for(const s of pair) {
      inset(g,main.green,main.grey,s*(r+.535),15.757,-distance+.003,.683,5.796,.067);
      inset(g,main.black,main.pink,s*(r+.547),19.449,-distance+.003,.724,.931,.065);
      inset(g,main.green,main.grey,s*(r/2+.116),19.449,-distance+.003,r-.197,.967,.085);
      box(g,main.white,1.577,.232,1.801,s*(r+.443),12.686,-distance+.04);
      box(g,main.red,1.244,.557,1.49,s*(r+.443),11.768,-distance-.016);
      box(g,main.white,1.49,.227,1.597,s*(r+.443),10.809,-distance+.038);
      box(g,main.cream,1.32,.481,1.459,s*(r+.443),11.156,-distance+.044);
      box(g,main.cream,1.498,.454,1.518,s*(r+.443),12.298,-distance+.041);
    }
  }
  const entrance=bay(0,0);
  axialArch(entrance,3.55,21.1);
  arch(entrance,main.cream,3.55,.148,6.75,H,-27.85);
  for(let i=0;i<5;i++) arch(entrance,main.grey,3.513,.037,.164,H,-27.641+i*1.552);
  const lunette=new THREE.Shape();
  lunette.absarc(0,0,3.561,0,PI,false);
  lunette.closePath();
  extrude(entrance,main.cream,lunette,.118,0,H,-27.749);
  for(const s of pair) {
    pilaster(entrance,s*4.028,-20.908,main.grey);
    box(entrance,main.pink,.118,12.783,6.472,s*3.583,6.391,-24.568);
    box(entrance,main.grey,.316,1.401,6.526,s*3.472,.704,-24.537);
    box(entrance,main.white,.272,.354,6.552,s*3.45,12.617,-24.55);
    box(entrance,main.red,.161,.557,6.456,s*3.477,11.773,-24.58);
    for(let k=0;k<3;k++) {
      const wall=new THREE.Group();
      wall.rotation.y=-s*PI/2;
      wall.position.set(3.518*s,0,-22.482-k*2.087);
      inset(wall,main.green,main.grey,0,6.037,0,1.876,8.849,.076);
      inset(wall,main.cream,main.pink,0,6.037,.038,1.682,8.661,.055);
      entrance.add(wall);
    }
  }
  L.add(tag(entrance,'niches'));


  const apse=bay(180,0);
  apse.name='apse';
  const conchZ=-21.64, conchR=4.25;
  axialArch(apse,conchR,20.9);
  // Marble spandrels over the archivolt. The inner edge follows the
  // springing circle, with a second fillet between the two stones.
  for(const s of pair){
    const fill=new THREE.Shape();
    fill.moveTo(.91*s,18.336);
    fill.lineTo(4.291*s,18.336);
    fill.lineTo(4.291*s,15.567);
    for(let i=0;i<=30;i++){
      const x=4.29-i*.113;
      fill.lineTo(s*x,H+Math.sqrt(5.15**2-x*x));
    }
    fill.closePath();
    extrude(apse,main.green,fill,.038,0,0,-20.879);
    frame(apse,main.cream,s*2.365,19.438,.016-20.9,4.118,.981,.062,.047);
    box(apse,main.cream,.537,.143,.26,s*4.226,12.875,-20.137);
    for(let i=-1;i<=1;i++){
      const x=s*4.226+i*.148;
      mesh(apse,tube,main.white,x,13.07,-20.137).scale.set(.085,.29,.085);
      oval(apse,main.cream,x,13.249,-20.137,.085,.089,.085);
    }
    rod(apse,bronze,[s*4.226,13.1,-20.137],[s*4.226,14.61,-20.137],.021);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      oval(apse,bronze,s*4.226+.142*sin(a),14.61+.142*cos(a),-20.137,.035,.159,.039).rotation.z=-a;
    }
  }
  for(let i=0;i<90;i++){
    const a=PI*(i+.5)/90;
    box(apse,main.gold, .086,.078,.152,4.366*sin(a-PI/2),H+4.366*sin(a),-20.732).rotation.z=a-PI/2;
  }
  box(apse,main.cream,.44,.974,.32,0,19.449,-20.791);
  for(let i=-1;i<=1;i++)oval(apse,main.white,i*.114,19.41,-20.584,.089,.329,.122).rotation.z=-i*.293;
  for(const s of pair) column(apse,s*4.682,0,-20.71,main.grey);
  band(apse,main.pink,4.418,0,10.785,90,270,conchZ);
  band(apse,main.cream,4.359,0,1.928,90,270,conchZ);
  for(const y of [2.043,9.331]) band(apse,main.green,4.345,y-.073,y+.073,90,270,conchZ);
  for(let i=-2;i<=2;i++) {
    const panel=bay(180+i*34,4.194);
    panel.position.z+=conchZ;
    inset(panel,main.green,main.cream,0,5.675,.019,2.411,7.144,.079);
    inset(panel,main.grey,main.pink,0,5.675,.061,2.184,6.892,.097);
    if(i===0) {
      inset(panel,main.black,main.gold,0,6.452,.109,1.669,2.128,.104);
      icon(panel,main,0,6.452,.172,1.162);
    }
    apse.add(panel);
  }
  entablature(apse,4.428,90,270,conchZ);
  // Survey the gold field on the concave spherical cap. The photo's two
  // elliptical rims are the spring line and the upper arc of the opening.
  const capGeo=new THREE.SphereGeometry(conchR,256,128,PI,PI,0,PI/2);
  const pos=capGeo.attributes.position,uv=capGeo.attributes.uv;
  for(let i=0;i<pos.count;i++){
    const dx=pos.getX(i)/conchR, dy=pos.getY(i)/conchR, dz=pos.getZ(i)/conchR;
    uv.setXY(i,.5+.497*dx,1-(334-209*dy-211*dz)/600);
  }
  const capMap=textures.artwork.mosaic;
  const mosaic=pbrMat('niches',null,{map:capMap,roughness:.48,metalness:.16,side:THREE.BackSide});
  mosaic.emissiveMap=capMap;
  mosaic.emissive.setScalar(.76);
  mosaic.bumpMap=capMap;mosaic.bumpScale=.015;
  mosaic.displacementMap=capMap;mosaic.displacementScale=-.038;
  mesh(apse,capGeo,mosaic,0,H,conchZ);
  arch(apse,main.cream,conchR,.158,.759,H,conchZ-.006);

  // Tiered walnut choir with individual recessed panels and carved finials.
  for(let i=-7;i<=7;i++) {
    const stall=bay(180+i*10.36,3.686);
    stall.position.z+=conchZ;
    box(stall,walnut,.707,3.394,.25,0,1.711,.012);
    inset(stall,bronze,walnut,0,2.254,.149,.554,1.739,.066);
    box(stall,walnut,.676,.113,.681,0,.813,.282);
    box(stall,walnut,.667,.816,.489,0,.41,.327);
    for(const s of pair) {
      box(stall,walnut,.063,3.319,.246,s*.305,1.765,.193);
      box(stall,walnut,.059,.513,.643,s*.293,1.051,.473);
      oval(stall,bronze,s*.301,3.46,.21,.062,.141,.064);
    }
    box(stall,walnut,.727,.11,.343,0,3.319,.081);
    oval(stall,walnut,0,3.402,.107,.223,.181,.094);
    oval(stall,main.gilt,0,3.522,.154,.034,.067,.042);
    apse.add(stall);
  }
  // Match the fall of the adjacent paving. The royal tomb has a clear
  // centreline between two stanchions so the wreath remains visible.
  const cord=pbrMat('niches',null,{color:0x241815,roughness:.92});
  const stanchion=new THREE.LatheGeometry([
    [0,0],[.195,0],[.195,.021],[.19,.032],[.141,.041],[.088,.044],
    [.07,.052],[.066,.068],[.053,.074],[.046,.102],[.038,.106],[.035,.13],
    [.026,.137],[.021,.76],[.032,.769],[.034,.787],[.025,.796],[.024,.884],
    [.037,.894],[.038,.913],[.018,.929],[0,.929]
  ].map(p=>new THREE.Vector2(...p)),32);
  for(const degrees of [45,90,135,225,270,315,292.5]){
    const central=degrees===292.5;
    const rail=bay(degrees,central?19.14:19.67);
    const xs=central?[-2.13,0,2.13]:degrees===270?[-4.15,-2.61,-1.092,1.092,2.61,4.15]:[-3.861,-1.926,0,1.926,3.861];
    const base=(x:number)=>.002+.087*Math.max(0,1-((central?19.14:19.67)**2+x*x)/415);
    xs.forEach((x,i)=>{
      const y=base(x);
      mesh(rail,stanchion,bronze,x,y,0);
      oval(rail,bronze,x,y+.93,0,.047,.046,.047);
      mesh(rail,tube,main.gilt,x,y+.079,0).scale.set(.057,.014,.057);
      if(!i)return;
      const left=xs[i-1];
      const at=(t:number):Point=>[left+(x-left)*t,.843+base(left)*(1-t)+y*t-1.42*t*(1-t),0];
      for(let j=0;j<16;j++)rod(rail,cord,at(j/16),at((j+1)/16),.014);
    });
    L.add(tag(rail,'niches'));
  }
  for (const side of pair) {
    for(let i=0;i<4;i++){
      const x=side*(.98+1.83*i), z=-17.12+.053*x*x;
      mesh(apse,tube,bronze,x,.055,z).scale.set(.167,.11,.167);
      mesh(apse,tube,main.gilt,x,.135,z).scale.set(.079,.08,.079);
      rod(apse,main.gilt,[x,.157,z],[x,.951,z],.032);
      oval(apse,main.gilt,x,.955,z,.067,.079,.067);
      if(!i)continue;
      const path=(t:number):[number,number,number]=>{
        const u=x-side*1.83;
        return [u+(x-u)*t,.914-.28*(Math.cosh(.98)-Math.cosh((t-.5)*1.96)),-17.12+.053*(x*x*t+u*u*(1-t))];
      };
      for(let j=0;j<14;j++)rod(apse,cord,path(j/14),path((j+1)/14),.022);
    }
  }
  box(apse,main.cream,8.339,.159,4.882,0,.079,-20.237);
  box(apse,main.white,8.047,.139,4.507,0,.224,-20.372);
  box(apse,main.grey,7.697,.147,4.109,0,.362,-20.475);
  box(apse,main.cream,4.119,1.289,1.247,0,1.082,-21.491);
  inset(apse,main.red,main.grey,0,1.095,-20.871,3.816,.939);
  box(apse,main.white,4.422,.144,1.413,0,1.767,-21.496);
  for(const s of pair) for(let j=0;j<3;j++) candelabrum(apse,s*(.725+j*.554),1.839,-21.44,2.374-j*.13);
  rod(apse,main.gilt,[0,1.839,-21.417],[0,4.647,-21.417],.047);
  rod(apse,main.gilt,[-.371,4.104,-21.417],[.371,4.104,-21.417],.047);
  box(apse,bronze,2.887,1.087,1.098,0,.975,-18.919);
  box(apse,main.gilt,3.143,.136,1.245,0,1.543,-18.919);
  frame(apse,main.gilt,0,.976,-18.368,2.799,.987,.043,.041);
  for(let j=-9;j<=9;j++) {
    const x=j*.138, y=.91+.047*sin(j*2.9);
    oval(apse,main.gilt,x,y,-18.353,.081,.278,.043).rotation.z=.23*cos(j*2.3);
    oval(apse,main.gilt,x,y+.297,-18.33,.047,.061,.041);
    for (const s of pair) {
      rod(apse,main.gilt,[x,y+.067,-18.318],[x+s*.094,y+.279,-18.304],.014);
      rod(apse,bronze,[x,y-.171,-18.315],[x+s*.043,y+.014,-18.308],.011);
    }
  }
  L.add(tag(apse,'niches'));

  // The six open attic recesses have actual reveals in the upper drum.
  // Eight blind bays above the piers maintain the original visual rhythm.
  const fascia=new THREE.Group();
  turn(fascia,attic.white,R,0,360,[[0,20.402],[.164,20.402],[.184,20.507],[.252,20.532],
    [.252,20.588],[.295,20.611],[.31,20.734],[.387,20.774],[.406,20.864],
    [.525,20.902],[.525,21.044],[.667,21.058],[.684,21.158],[.709,21.235],
    [.918,21.242],[.918,21.344],[.987,21.403],[.988,21.562],[1.046,21.65],[0,21.65]]);
  band(fascia,attic.green,R-.336,20.61,20.739,0,360);
  band(fascia,attic.cream,R-.526,20.922,21.026,0,360);
  for(let i=0;i<478;i++) {
    const a=2*PI*i/478;
    box(fascia,attic.cream,.143,.138,.166,(R-.772)*sin(a),21.179,(R-.772)*cos(a)).rotation.y=a;
  }
  const spans=[[11.18,166.21],[193.79,348.82]];
  for(const [a,b] of spans) {
    band(fascia,attic.pink,R-.079,H,13.576,a,b);
    band(fascia,attic.green,R-.128,13.336,13.496,a,b);
    band(fascia,attic.cream,R-.118,19.721,20.509,a,b);
    band(fascia,attic.green,R-.143,20.139,20.235,a,b);
    let cursor=a;
    for(let angle=Math.ceil(a/45)*45;angle<b;angle+=45) {
      band(fascia,attic.pink,R-.082,13.522,19.745,cursor,angle-3.03);
      cursor=angle+3.03;
    }
    band(fascia,attic.pink,R-.082,13.522,19.745,cursor,b);
  }
  L.add(tag(fascia,'attic'));
  L.add(hadrianic,baroque);
  for(let i=1;i<16;i++) {
    if(i===8) continue;
    const theta=i*22.5;
    const open=i%2===0;
    for(const ancient of [true,false]) {
      const g=bay(theta,R-.182);
      const m=attic;
      const y=ancient?16.782:16.521, h=ancient?3.783:4.202;
      const back=open?-1.309:-.039;
      const depth=-back+.278;
      frame(g,m.cream,0,y,back,2.567,h+.393,.217,depth);
      if(open) {
        box(g,m.dark,2.208,h+.046,.067,0,y,back+.013);
      } else {
        // Deeply shadowed upper return characteristic of the blind panel.
        box(g,recess,2.208,h+.046,.067,0,y,back+.013);
        box(g,alabaster,2.146,h*.704,.043,0,y-h*.148,back+.061);
        box(g,m.black,2.128,.162,.083,0,y+h*.454,back+.089);
        box(g,m.grey,2.128,.043,.081,0,y+h*.203,back+.079);
      }
      // The slab above and below each opening masks the full-height structural recess.
      if(open) {
        const bottom=y-h/2, top=y+h/2;
        box(g,m.pink,2.418,bottom-H,.491,0,(bottom+H)/2,-.235);
        box(g,m.pink,2.418,20.444-top,.491,0,(20.444+top)/2,-.235);
      }
      frame(g,m.white,0,y,.047,2.897,h+.771,.184,.302);
      frame(g,m.grey,0,y,.132,2.666,h+.549,.083,.249);
      frame(g,m.white,0,y,.105,2.457,h+.335,.074,.221);
      box(g,m.white,3.107,.12,.438,0,y-h/2-.397,.228);
      if(!ancient) {
        pediment(g,m,y+h/2+.496,3.184,.582,.362,false);
        inset(g,m.green,m.grey,0,19.846,.045,3.436,.473,.064);
      } else {
        box(g,m.cream,3.277,.174,.519,0,y+h/2+.434,.221);
        inset(g,m.red,m.grey,0,19.738,.034,3.298,.854,.083);
        inset(g,m.green,m.cream,0,13.653,.049,3.672,1.06,.049);
        for(const s of pair) {
          box(g,m.red,.341,5.212,.281,s*1.637,16.824,.14);
          box(g,m.white,.459,.171,.35,s*1.637,14.243,.146);
          box(g,m.cream,.494,.234,.389,s*1.637,19.318,.153);
          box(g,m.white,.566,.117,.415,s*1.637,19.489,.174);
        }
        for(let j=-3;j<=3;j++) box(g,m.gold,.039,h,.041,j*.272,y,.072);
        for(let j=-6;j<=6;j++) box(g,m.gold,2.115,.037,.041,0,y+j*.286,.075);
        for(let j=-2;j<=2;j++) {
          mesh(g,disk,m.red,j*.532,19.735,.081).scale.set(.209,.209,.017);
          mesh(g,disk,m.white,j*.532,19.735,.094).scale.set(.131,.131,.02);
        }
      }
      // Terenzio's partial restitution occupies the south-west stretch, to
      // the viewer's right of the high altar, including two latticed windows.
      const restored=i===5||i===6;
      if(ancient) hadrianic.add(g);
      if(ancient && restored) baroque.add(g.clone());
      else if(!ancient && !restored) baroque.add(g);
    }

    if(i===7 || i===15) continue;
    const mid=theta+11.25;
    const panel=bay(mid,R-.344);
    // Broad framed panels of the Posi attic, including the upper horizontal field.
    inset(panel,attic.green,attic.cream,0,16.846,0,4.714,5.425,.143);
    frame(panel,attic.white,0,16.846,.026,4.473,5.198,.138,.132);
    frame(panel,attic.black,0,16.846,.049,4.194,4.919,.118,.074);
    frame(panel,attic.cream,0,16.846,.082,3.984,4.716,.078,.099);
    inset(panel,attic.green,attic.pink,0,16.846,.084,3.847,4.577,.074);
    inset(panel,attic.green,attic.grey,0,19.863,.018,4.691,.461,.057);
    const original=bay(mid,R-.339);
    inset(original,attic.green,attic.grey,0,13.671,.003,4.841,1.051,.047);
    for(const side of pair) {
      box(original,attic.red,.37,4.896,.217,side*1.034,16.767,.117);
      box(original,attic.white,.516,.189,.33,side*1.034,14.326,.124);
      box(original,attic.cream,.511,.241,.296,side*1.034,19.299,.133);
      box(original,attic.white,.582,.137,.332,side*1.034,19.452,.158);
    }
    for(let k=-1;k<=1;k++) {
      const x=k*1.797;
      inset(original,attic.white,attic.green,x,16.819,.012,1.394,4.684,.066);
      inset(original,attic.gold,attic.pink,x,16.819,.051,1.184,4.489,.058);
      inset(original,attic.green,attic.grey,x,16.83,.091,.921,2.488,.069);
      for(const y of [15.091,18.555,19.856]) {
        mesh(original,disk,attic.red,x,y,.113).scale.set(.378,.378,.037);
        mesh(original,disk,attic.pink,x,y,.151).scale.set(.283,.283,.046);
      }
    }
    hadrianic.add(original);
    baroque.add(i===5?original.clone():panel);
  }
  tag(hadrianic,'attic');
  tag(baroque,'attic');
}
