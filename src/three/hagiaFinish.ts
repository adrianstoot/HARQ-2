import * as T from 'three';
import type { HagiaLayerKey } from '@/types/harq';
import { Masonry, PI, cos, sin, pair, wall, type Tag, type Finish } from './vaultDetails';
import type { HagiaTextureLibrary } from './hagiaTextures';
import { createByzantineColumnParts, HS_SURVEY as H } from './hagiaGeometry';

// A reconstruction of the arcade proportions in the longitudinal section.
// Lateral screens are independent of the four major piers and their arches.
export function hagiaFinish(l:Record<HagiaLayerKey,T.Group>,tex:HagiaTextureLibrary,mat:Finish,tag:Tag,
  mode:(o:T.Object3D,s:'hideInCutaway'|'istanbulOnly'|'byzantineOnly')=>void) {
  const b=new Masonry();
  const id='verdeAnticoColonnades', pier='mainLimestonePiers', dome='floatingRibbedDome', ist='ottomanMinaretsSinan';
  const marble=mat(id,tex.proconnesianMarble,{roughness:.46});
  const green=mat(id,tex.verdeAntico,{roughness:.41});
  const red=mat(pier,tex.redPorphyry);
  const gold=mat(dome,tex.goldMosaic,{roughness:.51,metalness:.14});
  const antique=mat(dome,null,{color:0x9b6224,roughness:.52,metalness:.42});
  const dark=mat(id,null,{color:0x32281f});
  const cream=mat(pier,tex.ashlarLimestone,{color:0xe9d2ac});
  const plaster=mat(pier,tex.byzantineExterior);
  const tile=mat(pier,tex.byzantineBrick);
  const lead=mat(pier,tex.leadSheathing,{roughness:.55,metalness:.21});
  const glass=mat(id,null,{color:0xb0bec4,emissive:0xffe6a2,emissiveIntensity:.31});
  const mount=(g:T.Group,k:HagiaLayerKey,element:string,cut=false)=>{
    tag(b.finish(g),element); if(cut)mode(g,'hideInCutaway'); l[k].add(g);
  };

  const panels=new T.Group();
  for(const sx of pair) for(const sz of pair){
    for(const dir of [0,1]){
      const screen=b.group(panels,sx*(dir?15.18:18.2),0,sz*(dir?18.2:15.08),dir?-sx*PI/2:sz<0?0:PI);
      for(const [a,height] of [[.5,2.4],[2.98,5.68],[8.74,2.6],[12.33,4.87],[17.31,4.98]]) {
        b.box(screen,marble,0,a+height/2,0,5.98,height,.12);
        for(let j=-1;j<2;j++) {
          b.box(screen,green,j*1.78,a+height/2,.085,1.67,height-.32,.087);
          b.box(screen,j===0?red:marble,j*1.78,a+height/2,.139,1.48,height-.5,.047);
        }
        b.box(screen,green,0,a,.12,6.12,.13,.22);
      }
      for(const h of [2.91,8.68,11.58,12.19,17.26,22.64]) {
        b.box(screen,marble,0,h,.134,6.14,.28,.42);
        b.box(screen,antique,0,h+.15,.215,6.16,.058,.31);
      }
    }
  }
  mount(panels,'mainPiersButtresses',pier);
  for(const s of pair){
    const screens=new T.Group(), exterior=new T.Group();
    const local=b.group(screens,0,0,s*H.halfSpan,s>0?PI:0);
    for(const [n,pitch,shaft,y,r,cap] of [[5,6.24,8.01,.45,.57,12.2],[7,31.2/7,7.06,12.2,.398,23]]){
      const col=createByzantineColumnParts(shaft,r);
      for(let j=1;j<n;j++){
        const x=pitch*(j-n/2);
        b.put(local,col.shaftGeo,green,x,y,0);
        b.put(local,col.capitalBaseGeo,marble,x,y,0);
        for(const h of [y+r*1.6,y+shaft-r*2.15]) b.rod(local,antique,x,h,0,r*(h<y+2?1.04:.943),.14);
      }
      const spring=y+shaft, rad=pitch/2-.23;
      const filling=b.cached('screen'+n,()=>wall(pitch,cap-spring+.12,1.09,[[0,.002,rad*2,rad+.002]]));
      for(let j=0;j<n;j++){
        const x=pitch*(j-(n-1)/2);
        b.put(local,filling,marble,x,spring,0);
        for(const [off,trim,m] of [[0,.124,green],[.144,.137,antique],[.294,.126,marble]] as const)
          b.arch(local,m,x,spring,.57,rad+off,trim,.159);
        for(const side of pair) {
          const cx=x+side*(rad-.16);
          b.rod(local,green,cx,spring+rad*.788,.68,.283,.102).rotation.x=PI/2;
          b.rod(local,antique,cx,spring+rad*.788,.742,.181,.074).rotation.x=PI/2;
        }
      }
      for(const [dh,thickness,d,m] of [[-.25,.23,1.6,green],[-.045,.21,1.96,marble],[.078,.075,2.13,antique]] as const)
        b.box(local,m,0,cap+dh,0,31.32,thickness,d);
    }
    for(let i=-12;i<=12;i++){
      const x=i*1.23;
      b.box(local,marble,x,12.82,.38,1.224,1.1,.26);
      b.box(local,green,x,12.82,.52,1.089,.91,.047);
      b.box(local,marble,x,12.82,.56,.63,.63,.07).rotation.z=PI/4;
    }
    b.box(local,marble,0,13.42,.39,31.1,.137,.41);
    // Intrados frames and glazing follow the existing pierced tympanum.
    for(const [n,pitch,y,w,h] of [[7,3.4,24.4,1.9,5.2],[5,3.6,31,1.85,4.6]])
      for(let j=0;j<n;j++) {
        const x=(j-(n-1)/2)*pitch;
        b.window(local,dark,glass,x,y,.22,w,h,1.15,4);
        b.arch(local,antique,x,y+h-w/2,.639,w/2+.116,.164,.13);
      }
    mount(screens,'colonnadesGalleries',id,s>0);
    const outer=b.group(exterior,-1.5,0,s*35,s>0?0:PI);
    const positions=[-32,-28.3,-24.6,-20.9,-12,-8,-4,0,4,8,12,20.9,24.6,28.3,32];
    const holes=positions.flatMap(x=>[2.12,13.1].map(y=>[x,y,1.94,5.81]));
    b.put(outer,wall(72,22.8,1.8,holes),plaster,0,0,0);
    for(const [x,y,w,h] of holes) {
      b.window(outer,cream,dark,x,y,.5,w,h,1.03,3);
      b.arch(outer,tile,x,y+h-w/2,.931,w/2+.141,.285,.23);
    }
    for(const y of [.4,1.11,9.12,11.83,12.24,20.4,21.94,22.47]) {
      b.box(outer,y===.4||y===11.83?cream:tile,0,y,.94,72.05,y===.4?.73:.265,.34);
    }
    for(const x of [-35.2,-26.44,-13.67,-6,6,13.67,26.44,35.2]){
      b.box(outer,plaster,x,9.96,1.63,1.37,19.92,1.89);
      b.box(outer,cream,x,19.98,1.61,1.48,.21,2.08);
      b.box(outer,lead,x,20.18,1.6,1.49,.18,2.19).rotation.x=.17;
    }
    for(const x of [-18.2,18.2]){
      const tower=b.group(exterior,x,0,s*33,s>0?0:PI);
      b.box(tower,plaster,0,12.52,3.92,5.03,25.04,2.13);
      for(const y of [2,12.5,22.85,25.04,32.61,37.68,38.52])
        b.box(tower,cream,0,y,y>25.1?-5.44:.96,6.52,.265,y>25.1?15.15:8.32);
      for(const dx of [-1.25,1.25])for(const y of [3.51,13.51,27.2,33.16]) {
        b.window(tower,tile,dark,dx,y,y>25?1.79:5,1.17,3.05,.26);
      }
      b.box(tower,lead,0,38.83,-5.43,6.47,.37,15.4);
      b.box(tower,lead,0,25.2,3.42,5.54,.34,3.4);
    }
    mount(exterior,'aislesNarthex','upperGalleriesTribuna',s>0);
  }

  const nar=new T.Group();
  const far=b.group(nar,-45.5,0,0,-PI/2);
  const positions=Array.from({length:9},(_,i)=>(i-4)*7.35);
  b.put(far,wall(70.5,21.5,1.8,positions.flatMap(x=>[[x,.42,4.45,7.48],[x,13.15,3.6,5.82]])),plaster,0,0,0);
  for(const x of positions) {
    b.window(far,cream,glass,x,13.15,.42,3.6,5.82,1.28,5);
    b.arch(far,tile,x,5.675,.92,2.23,.38,.42);
    for(const sign of pair) b.box(far,cream,x+sign*2.42,2.99,.936,.43,5.35,.48);
    b.box(far,dark,x,3.135,-.716,4.456,5.62,.21);
    b.box(far,cream,x+3.33,10.7,1.09,.73,21.4,.56);
  }
  for(const y of [1.32,8.82,11.6,12.21,20.43,21.48])b.box(far,cream,0,y,1,71,.28,.43);
  const gate=b.group(nar,-31.0,0,0,PI/2);
  for(let i=-4;i<=4;i++){
    const x=i*5.72,w=i?2.36:4.59,h=i?5.3:7.2;
    b.box(gate,dark,x,h/2+.45,0,w,h,.29);
    for(const sign of pair){
      b.box(gate,red,x+sign*w*.23,h/2+.45,.184,w*.434,h-.24,.103);
      b.box(gate,marble,x+sign*(w*.5+.17),h/2+.45,.15,.365,h,.53);
      for(const y of [.23,.52,.79]){
        b.box(gate,antique,x+sign*w*.23,h*y+.45,.24,w*.33,h*.216,.061);
        b.box(gate,dark,x+sign*w*.23,h*y+.45,.28,w*.272,h*.187,.028);
      }
    }
    b.box(gate,marble,x,h+.68,.09,w+.95,.43,.75);
    b.arch(gate,antique,x,h+.948,.067,w/2,.267,.53);
  }
  mount(nar,'aislesNarthex','doubleNarthexImperial');

  const canopy=new T.Group();
  for(const sx of pair){
    for(const sz of pair){
      const angle=Math.atan2(sx,sz);
      const g=b.group(canopy,sx*24.6,0,sz*12.6,angle);
      for(const [n,base,rise] of [[3,10.65,1.34],[5,19.4,2.55]]) {
        const step=n===3?.84:.432;
        for(let j=0;j<n;j++){
          const a=(j-(n-1)/2)*step;
          const part=b.group(g,4.9*sin(a),base,4.9*cos(a),a);
          const r=4.9*sin(step/2);
          b.arch(part,marble,0,0,0,r-.159,.258,1.023,rise);
          b.arch(part,green,0,0,-.52,r-.17,.083,.167,rise);
          b.box(part,marble,0,rise+.276,0,2*r+.147,.47,1.25);
        }
      }
    }
    for(let j=-2;j<=2;j++){
      const angle=sx*PI/2-sx*j*28*PI/180;
      const w=b.group(canopy,sx*H.halfSpan,0,0,angle);
      b.window(w,antique,glass,0,23.41,15.19,1.73,3.49,.58);
    }
    const half=b.group(canopy,sx*H.halfSpan,23,0,sx>0?0:PI);
    for(let i=1;i<12;i++){
      const a=i*PI/12;
      const pts=Array.from({length:23},(_,j)=>{
        const t=.31+j*.055;
        return new T.Vector3(15.52*sin(a)*cos(t),15.52*sin(t),15.52*cos(a)*cos(t));
      });
      b.put(half,new T.TubeGeometry(new T.CatmullRomCurve3(pts),23,.087,6,false),dark,0,0,0);
    }
  }
  mount(canopy,'halfDomesExedrae','fourExedraeConches');

  const centre=new T.Group();
  for(const [r,y,m] of [[3.48,55.07,antique],[3.14,55.12,dark],[2.86,55.144,gold],[2.22,55.155,antique]] as const){
    const geo=new T.TorusGeometry(r,.108,8,96).rotateX(PI/2); b.put(centre,geo,m,0,y,0);
  }
  for(let i=0;i<40;i++){
    const a=PI*i/20; b.ball(centre,antique,2.63*sin(a),55.19,2.63*cos(a),.161,.136,.268).rotation.y=a;
  }
  mount(centre,'mainDome40',dome);
  const byz=new T.Group(), ott=new T.Group();
  b.box(byz,antique,0,55.24,0,.37,.14,3.48);
  b.box(byz,antique,0,55.24,.39,2.75,.14,.37);
  mode(byz,'byzantineOnly'); mount(byz,'mainDome40',dome);
  const field=mat(ist,null,{color:0x172b23,roughness:.64});
  const gilt=mat(ist,null,{color:0xd9ae56,metalness:.31,roughness:.53});
  const words=['الله','محمد','أبو بكر','عمر','عثمان','علي','الحسن','الحسين'];
  const locations=[[27.6,8.16],[27.6,-8.16],[14.97,14.97],[14.97,-14.97],[-14.97,14.97],[-14.97,-14.97],[-27.6,8.16],[-27.6,-8.16]];
  locations.forEach(([x,z],i)=>{
    const g=b.group(ott,x,20.78,z,Math.atan2(-x,-z));
    const cv=document.createElement('canvas');cv.width=cv.height=768;
    const c=cv.getContext('2d')!;
    c.fillStyle='#19291f'; c.fillRect(0,0,768,768);
    c.textAlign='center'; c.textBaseline='middle'; c.direction='rtl';
    c.font='bold 262px "Traditional Arabic", "Times New Roman", serif';c.fillStyle='#ecc374';
    c.fillText(words[i],384,385,588);
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
    const text=mat(ist,{map,bumpMap:map},{roughness:.69,bumpScale:.0018});
    text.addEventListener('dispose',()=>map.dispose());
    b.put(g,new T.CylinderGeometry(3.73,3.73,.27,80),field,0,0,0).rotation.x=PI/2;
    b.put(g,new T.CircleGeometry(3.622,80),text,0,0,.162);
    for(const r of [3.38,3.61,3.72])b.put(g,new T.TorusGeometry(r,r>3.7?.086:.031,7,80),gilt,0,0,.163);
    for(let j=0;j<52;j++){
      const a=j*PI/26;
      b.ball(g,gilt,3.505*sin(a),3.505*cos(a),.175,.032,.093,.017).rotation.z=-a;
    }
  });
  mount(ott,'ottomanMinarets',ist);mode(ott,'istanbulOnly');
}

