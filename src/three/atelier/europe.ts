import * as T from 'three';
import type { Builder, Finish, Point } from './builder';

const { PI, sin, cos, sqrt, abs } = Math;
const sides = [-1,1];
const limestone:Finish='limestone', white:Finish='marble', green:Finish='green', red:Finish='red';
const pane=0x30414a;
type Pair=[number,number];
const cache=new WeakMap<Builder,Map<string,T.BufferGeometry>>();
function reuse(b:Builder, id:string, build:()=>T.BufferGeometry) {
  let m=cache.get(b);
  if(!m) cache.set(b,m=new Map());
  if(!m.has(id))m.set(id,build());
  return m.get(id)!;
}
function polygon(b:Builder,m:Finish,p:Pair[],d:number,x=0,y=0,z=0) {
  return b.mesh(m,reuse(b,'profile/'+d+'/'+p.join('/'),()=>{
    const shape=new T.Shape(p.map(([a,c])=>new T.Vector2(a,c)));
    shape.closePath();
    return new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}).translate(0,0,-d/2);
  }),x,y,z);
}
function disk(b:Builder,m:Finish,x:number,y:number,z:number,r:number,h=r,d=.12,n=40) {
  const mesh=b.cyl(m,x,y,z,r,d,r,n);
  mesh.scale.z=h; mesh.rotation.x=PI/2;
}
function ring(b:Builder,m:Finish,x:number,y:number,z:number,r:number,t:number,ry=r) {
  const mesh=b.torus(m,x,y,z,r,t);
  mesh.rotation.x=PI/2; mesh.scale.z=ry/r;
}
function gem(b:Builder,m:Finish,x:number,y:number,z:number,w:number,h=w,d=w){
  const o=b.mesh(m,reuse(b,'gem',()=>new T.IcosahedronGeometry(1,0)),x,y,z);
  o.scale.set(w,h,d);return o;
}
function radial(b:Builder,angle:number,r:number,draw:()=>void,z=0,x=0) {
  b.group(x+r*sin(angle),0,z+r*cos(angle),angle,draw);
}
function panel(b:Builder,m:Finish,x:number,y:number,z:number,w:number,h:number,t:number,depth=t){
  for(const s of sides) {
    b.box(m,x+s*(w-t)/2,y,z,t,h,depth);
    b.box(m,x,y+s*(h-t)/2,z,w-2*t,t,depth);
  }
}
// Independent paired arcs for extrados and intrados. Tangents are vertical at both jambs.
function arc(r:number,h:number):Pair[] {
  const p:Pair[]=[];
  const c=(h*h-r*r)/(2*r), a=Math.acos(c/(r+c));
  for(let i=0;i<25;i++){
    const t=a*(1-abs(i-12)/12);
    p.push([Math.sign(i-12)*((r+c)*cos(t)-c),(r+c)*sin(t)]);
  }
  return p;
}
function ogive(b:Builder,m:Finish,x:number,y:number,z:number,r:number,h:number,t:number,d:number){
  polygon(b,m,[...arc(r,h),...arc(r+t,h+t).reverse()],d,x,y,z);
}
function lancet(b:Builder,x:number,y:number,z:number,w:number,h:number,m:Finish=limestone,window:Finish=pane,lights=2){
  const r=w/2,peak=r*1.41,shaft=h-peak,t=r*.113;
  b.box(window,x,y+shaft/2,z,w,shaft,.11);
  polygon(b,window,arc(r,peak),.11,x,y+shaft,z);
  ogive(b,m,x,y+shaft,z+.092,r,peak,t,.28);
  for(const s of sides)b.box(m,x+s*(r+t/2),y+shaft/2,z+.092,t,shaft,.28);
  b.box(m,x,y-.06,z+.1,w+3*t,.19,.41);
  if(lights<2)return;
  for(let i=1;i<lights;i++)b.box(m,x-r+w*i/lights,y+shaft/2,z+.103,t*.66,shaft,.146);
  for(let j=0;j<lights;j++)
    ogive(b,m,x-r+w*(j+.5)/lights,y+shaft,z+.093,r/lights-t*.36,r*1.23/lights,t*.65,.19);
  for(let j=1;j<4;j++)b.box('iron',x,y+shaft*j/4,z+.069,w,.051,.041);
  ring(b,m,x,y+shaft+r*.743,z+.145,r*.296,t*.33);
}
function rose(b:Builder,x:number,y:number,z:number,r:number,m:Finish,edge:Finish,n=16) {
  disk(b,0x263344,x,y,z,r*1.036,r*1.036,.19,80);
  for(const [a,t] of [[.16,.031],[.44,.023],[.79,.019],[1,.062],[1.108,.039]])ring(b,a>1?edge:m,x,y,z+.124,r*a,r*t);
  for(let i=0;i<n;i++){
    const a=2*PI*i/n,dt=PI/n;
    const pos=(u:number,v:number,d:number):Point=>[x+sin(v)*r*u,y+cos(v)*r*u,z+d];
    b.rod(m,pos(.167,a,.143),pos(.993,a,.143),r*.013,7);
    b.rod(edge,pos(.45,a,.14),pos(.87,a-dt,.14),r*.008,6);
    b.rod(edge,pos(.45,a,.14),pos(.87,a+dt,.14),r*.008,6);
    const [u,v]=pos(.852,a+dt,.127);
    ring(b,m,u,v,z+.127,r*.104,r*.014);
    gem(b,i%2?0x653937:0x345278,...pos(.299,a+dt,.121),r*.047,r*.047,r*.018);
    gem(b,m,...pos(1.115,a,.177),r*.045,r*.056,r*.067);
  }
  disk(b,0x8e5846,x,y,z+.113,r*.104);
}
// A cast silhouette in the round for small-scale sculpture. Drapery, mantle, head and hands
// project from the niche to keep the figures legible in both elevation and the oblique view.
function figure(b:Builder,x:number,y:number,z:number,h:number,m:Finish,style=0) {
  const body=reuse(b,'mantle'+style%3,()=>{
    const pts=[[.16,0],[.151,.06],[.093,.48],[.117,.704],[.141,.767],[.053,.821],[.027,.864]]
      .map(([r,v])=>new T.Vector2(r,v));
    const g=new T.LatheGeometry(pts,18),pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){
      const a=i/pts.length|0, u=pos.getY(i);
      pos.setX(i,pos.getX(i)*(a%2?.77:1)+sin(u*3)*.025);
      pos.setZ(i,pos.getZ(i)*(a%2?.69:.84));
    }
    g.computeVertexNormals();return g;
  });
  b.mesh(m,body,x,y,z).scale.setScalar(h);
  gem(b,m,x+.015*h,y+h*.905,z+.02*h,.081*h,.107*h,.089*h);
  for(const s of sides){
    const y2=(s*(style%2?1:-1)>0?.64:.52);
    b.rod(m,[x+s*h*.119,y+h*.75,z],[x+s*h*.147,y+h*.555,z+h*.082],.047*h,7);
    b.rod(m,[x+s*h*.147,y+h*.555,z+h*.082],[x+s*h*.037,y+h*y2,z+h*.157],.038*h,7);
  }
}
function order(b:Builder,x:number,y:number,z:number,r:number,h:number,m:Finish,cap:Finish=m,rich=false){
  b.box(cap,x,y+r*.315,z,r*2.99,r*.63,r*2.99);
  b.cyl(cap,x,y+r*.81,z,r*1.414,r*.42,r*1.28,20);
  b.cyl(m,x,y+h*.5-r*.254,z,r,h-2.37*r,r*.88,20);
  b.cyl(cap,x,y+h-r*1.08,z,r*.927,r*1.354,r*1.405,16);
  b.box(cap,x,y+h-r*.196,z,3.013*r,r*.392,3.013*r);
  if(rich){
    for(let i=0;i<9;i++){
      const a=i*PI*2/9;
      gem(b,cap,x+r*1.079*sin(a),y+h-r*1.063,z+r*1.079*cos(a),r*.392,r*.649,r*.392);
    }
    for(const dy of [1.32,h/r-1.94])b.cyl(cap,x,y+dy*r,z,1.14*r,.184*r,1.14*r,24);
  }
}
function pitched(b:Builder,m:Finish,w:number,d:number,y:number,h:number,zc:number,trim:Finish){
  for(const s of sides) {
    const mesh=b.box(m,s*w/4,y+h/2,zc,Math.hypot(w/2,h),.37,d);
    mesh.rotation.z=-s*Math.atan2(h,w/2);
    b.box(trim,s*w/2,y-.12,zc,.43,.48,d+.15);
  }
  b.box(trim,0,y+h,zc,.34,.33,d+.155);
}
function pinnacle(b:Builder,x:number,y:number,z:number,r:number,h:number,m:Finish){
  b.box(m,x,y+h*.163,z,1.47*r,h*.326,1.47*r);
  b.box(m,x,y+h*.329,z,1.85*r,.31*r,1.85*r);
  b.cyl(m,x,y+h*.642,z,1.21*r,.62*h,.061*r,4).rotation.y=PI/4;
  gem(b,m,x,y+h*.967,z,.262*r,.091*h,.262*r);
}
function gothicGate(b:Builder,x:number,z:number,r:number,h:number,m:Finish,edge:Finish,florence=false){
  const base=h*.439, peak=h-base;
  b.group(x,0,z,0,()=>{
    b.box('timber',0,base/2,.037,r*1.98,base,.188);
    for(const s of sides){
      for(let j=0;j<4;j++)panel(b,'bronze',s*.51*r,base*(j+.5)/4,.162,r*.79,base*.195,.08,.063);
    }
    polygon(b,florence?0xa78a63:0x998267,arc(r,peak),.251,0,base,.011);
    for(let j=0;j<5;j++){
      const rr=r*(1+j*.192),mould=j%2?edge:m,depth=.224+j*.232;
      ogive(b,mould,0,base,depth,rr,peak+j*.12*r,r*.182,.386);
      for(const s of sides){
        const x=s*(rr+.078*r);
        b.cyl(mould,x,base/2,depth,r*.114,base,r*.114,10);
        b.box(m,x,.57,depth,r*.21,1.14,r*.331);
        b.box(m,x,base-.17,depth,r*.226,.34,r*.32);
        if(!florence)figure(b,x,1.26,depth+.135,base*.524,m,j);
      }
    }
    for(let j=0;j<3;j++){
      const n=[9,7,3][j];
      const y=base+peak*.219*j;
      b.box(m,0,y,.181,r*2*(1-j*.081),.191,.446);
      for(let i=0;i<n;i++)figure(b,(i-(n-1)/2)*r*.193,y+.105,.19,peak*.192,m,i);
    }
    if(!florence) {
      b.box(m,0,base*.5,.34,.48,base,.43);
      figure(b,0,1.13,.636,base*.646,m);
    }
  });
}

// Notre-Dame, western front at +Z. Half-bays of the sexpartite nave continue
// as four choir bays and two concentric ambulatories around the sanctuary.
function paris(b:Builder) {
  const ash=limestone, trim:Finish=0xe7d9bb, roof:Finish='lead';
  b.view([131,82,144],[-5,34,10],39);
  b.detail([16,35,142],[0,34,61],51);
  b.plan(3.21);
  const crossing=-5, end=-39;
  b.layer('site',()=>{
    b.box('paving',0,-.45,4,91,.83,159);
    b.box(ash,0,-.083,4,55,.162,120);
    for(let i=0;i<3;i++)b.box(trim,0,.033*i,65.3-.62*i,46-i,.16,.68);
  });
  const pier=(x:number,z:number,r=.74)=>{
    order(b,x,0,z,r,9,ash,trim);
    for(const s of sides)b.cyl(trim,x+s*r*.82,4.59,z,.19,8.48,.18,12);
  };
  function longBay(w:number) {
    for(const side of sides){
      for(const r of [6.56,12.41]){
        radial(b,side*PI/2,r,()=>{
          ogive(b,ash,0,9,0,w/2-.22,w*.555,.49,1.016);
          b.box(ash,0,13.07,0,w,1.66,1.05);
          if(r>10)return;
          for(let j=-1;j<2;j++) {
            const x=j*w/3;
            ogive(b,trim,x,16.43,0,w/6-.11,1.26,.24,.63);
            b.cyl(ash,x-w/6,15.09,0,.158,2.77,.158,12);
          }
          b.box(ash,0,21.36,0,w,7.99,1.07);
          b.box(ash,0,29,0,w,9.78,.978);
          b.box(trim,0,33.68,0,w+.011,.82,1.629);
          b.layer('envelope',()=>{
            for(const z of [.519,-.519])b.group(0,0,z,z>0?0:PI,()=>lancet(b,0,23.27,0,w*.662,8.99,trim));
          });
        });
      }
      radial(b,side*PI/2,21.6,()=>{
        b.layer('envelope',()=>{
          b.box(ash,0,6.51,0,w,13.02,.92);
          lancet(b,0,2.48,.485,w*.696,9.54,ash,pane,3);
          b.box(trim,0,12.96,0,w,.46,1.314);
        });
      });
      b.layer('roof',()=>{
        b.box(roof,side*17,13.79,0,9.38,.29,w).rotation.z=-side*.146;
        b.box(ash,side*12.23,16.96,0,1.01,6.55,w);
        b.box(roof,side*9.39,21.44,0,6.97,.45,w).rotation.z=-side*.41;
      });
    }
  }
  // The flying arch runs continuously from the outer pier to the high vault.
  function flyer(scale=1) {
    const reach=16.48*scale;
    const profile:Pair[]=[[0,27.7],[reach,18.64],[reach,12.64]];
    for(let i=1;i<=26;i++) {
      const t=PI*.5*i/26;
      profile.push([reach*cos(t),12.64+13.81*sin(t)]);
    }
    polygon(b,ash,profile,1.123);
    b.beam(trim,[0,27.82,0],[reach,18.78,0],.315,1.36);
    b.box(ash,reach-.474,9.54,0,2.762,19.08,1.63);
    b.box(ash,reach-.309,4.09,0,3.54,8.18,1.923);
    b.box(trim,reach-.413,8.24,0,3.743,.43,2.101);
    b.box(trim,reach-.35,18.98,0,3.128,.48,1.961);
    b.box(trim,reach+1.15,17.41,0,2.82,.4,.47).rotation.z=-.143;
    pinnacle(b,reach-.534,19.16,0,1.18,6.126,ash);
    b.box(ash,0,25.41,0,1.38,15.937,1.26);
    pinnacle(b,.188,33.27,0,.681,3.39,trim);
  }
  for(const [z0,z1,count] of [[1.8,51,8],[-39,-11.8,4]]){
    const w=(z1-z0)/count;
    for(let i=0;i<=count;i++) {
      const z=z0+i*w;
      for(const s of sides){
        pier(6.56*s,z);pier(12.41*s,z,.574);
        if(z<51)b.group(s*6.79,0,z,s<0?PI:0,()=>flyer());
      }
      if(i<count)b.group(0,0,z+w/2,0,()=>longBay(w));
      if(i%2===0&&i<count){
        // Each two-bay cell has two diagonal ribs and a supplementary transverse rib.
        const rib=(dx:number,dz:number)=>{
          const p=Math.hypot(dx,dz);
          b.group(0,0,z+w,-Math.atan2(dz,dx),()=>ogive(b,trim,0,22.07,0,p,10.81,.39,.49));
        };
        rib(6.49,w);rib(6.49,-w);rib(6.49,0);
        b.box(ash,0,33.28,z+w,12.6,.45,w*2);
      }
    }
  }
  b.layer('roof',()=>{
    pitched(b,roof,14.18,91.85,34.03,10.73,6.8,'slate');
    for(let z=-38;z<52;z+=2.01)for(const s of sides)b.beam('slate',[0,44.86,z],[s*7.11,34.08,z],.085,.1);
    for(let z=-35;z<48;z+=5)for(const s of sides)b.group(s*5.61,0,z,s*PI/2,()=>{
      b.box('slate',0,36.4,.458,1.577,1.57,1.057);
      polygon(b,roof,[[-.99,0],[.99,0],[0,1.49]],1.729,0,37.079,.176);
      b.box('dark',0,36.47,1.009,.832,1.27,.079);
    });
  });
  // Concentric, polygonally divided rings. Keep the centre of the choir open in plan.
  const n=7, delta=PI/n;
  for(let i=0;i<n;i++){
    const a=PI*.5+delta*(i+.5);
    for(const [r,h] of [[6.56,34],[12.41,20],[21.6,13]]){
      const w=2*r*sin(delta/2);
      radial(b,a,r*cos(delta/2),()=>{
        if(r<17) {
          ogive(b,ash,0,9,0,w/2-.097,w*.57,.36,.95);
          b.box(ash,0,(9+w*.501+h)/2,0,w+.207,h-9-w*.501,1.16);
          if(r<8)lancet(b,0,23.42,.619,w*.693,8.479,trim,pane,1);
        } else {
          b.box(ash,0,h/2,0,w+.169,h,.91);
          for(const s of sides)lancet(b,s*w*.25,2.138,.48,w*.35,9.54,trim);
        }
        b.box(trim,0,h-.245,0,w+.386,.489,1.537);
      },end);
    }
    b.layer('roof',()=>{
      for(const [r1,h1,r2,h2] of [[.001,44.75,7.21,34.01],[6.58,23.1,13.06,20.05],[12.4,15.12,22.11,13.07]]) {
        const c=cos(delta/2),t=sin(delta/2);
        radial(b,a,0,()=>{
          const d=Math.hypot((r2-r1)*c,h2-h1);
          polygon(b,roof,[[-r1*t,0],[r1*t,0],[r2*t,d],[-r2*t,d]],.35,0,h1,c*r1).rotation.x=Math.atan2(c*(r2-r1),h2-h1);
          b.beam('slate',[r1*t,h1,c*r1],[r2*t,h2,c*r2],.173,.151);
        },end);
      }
    });
    if(i>0)radial(b,a-delta/2,0,()=>{
      pier(0,6.56);pier(0,12.41,.63);
      b.group(0,0,6.79,-PI/2,()=>flyer());
    },end);
  }
  // Roses at the ends of the transept.
  for(const s of sides)b.group(s*21.84,0,crossing,s*PI/2,()=>{
    b.box(ash,0,17,0,14.79,34,1.62);
    b.layer('envelope',()=>{
      polygon(b,ash,[[-7.39,0],[7.39,0],[0,11.73]],1.53,0,33.964,0);
      rose(b,0,24.24,.879,6.226,trim,ash,24);
      gothicGate(b,0,.847,2.58,10.36,ash,trim);
      for(let j=-4;j<=4;j++)lancet(b,j*1.436,11.61,.894,1.094,4.677,trim,pane,1);
      for(const side of sides){
        b.box(ash,side*7.14,17.01,.692,1.5,34.02,2.03);
        pinnacle(b,side*7.14,34.02,.65,1.36,9.44,trim);
        b.beam(trim,[0,45.69,.881],[side*7.37,34.08,.881],.49,.44);
      }
      lancet(b,0,34.55,.869,4.65,7.33,trim);
    });
    for(const sign of sides)b.box(ash,sign*6.94,24.1,-7.55,1.127,19.82,15.21);
    b.layer('roof',()=>pitched(b,roof,14.1,21.86,34.08,10.786,-10.93,'slate'));
  });
  // West portals, Kings' Gallery, rose and openwork Grande Galerie.
  const west=62.36;
  b.box(ash,0,21.47,west-1.42,42.96,42.94,2.84);
  b.layer('envelope',()=>{
    for(const i of [-1,0,1])gothicGate(b,i*13.94,west, i?2.695:3.14,i?11.2:12.48,ash,trim);
    for(const x of [-20.72,-7.33,7.33,20.72]){
      for(const [a,h,d] of [[0,12.6,3.89],[12.6,9.2,3.01],[21.8,12.23,2.54],[34.03,9.1,1.85]]){
        b.box(ash,x,a+h/2,west+.24,2.409,h,d);
        b.box(trim,x,a+h,west+.275,2.62,.296,d+.294);
      }
      for(const y of [2.4,23.4])figure(b,x,y,west+(y>10?1.54:2.127),2.749,trim);
      pinnacle(b,x,43.21,west,1.07,4.24,trim);
    }
    for(const [y,h,d] of [[.48,.48,.41],[13.46,.57,1.57],[18.17,.54,1.62],[18.72,.252,2.12],[33.41,.65,2.21],[34.32,.236,2.53],[42.28,.68,2.06],[43.09,.24,2.54]]) {
      if(y>.5)b.box(trim,0,y,west+.45,43.23,h,d);
    }
    rose(b,0,26.327,west+.139,4.83,trim,ash,16);
    for(const s of sides)b.group(s*13.992,0,west+.102,0,()=>{
      for(const sign of sides)lancet(b,sign*2.206,20.016,0,3.92,9.161,trim,pane,1);
      ogive(b,trim,0,26.286,.159,4.53,5.96,.28,.59);
      rose(b,0,29.03,.22,1.21,trim,ash,8);
    });
    const kings=[[-14,6],[0,8],[14,6]];
    // Twenty reliefs in the spans and eight across the projecting piers.
    for(const [x,count] of [...kings,...[-20.72,-7.33,7.33,20.72].map(x=>[x,2])]){
      const offset=count===2?1.85:.47;
      for(let i=0;i<count;i++){
        const w=count===2?1.09:10.677/count,u=x+w*(i-(count-1)/2);
        const z=west+offset;
        b.box(0x73614e,u,15.761,z,w-.122,3.976,.187);
        b.arch(ash,u,17.172,z+.238,w*.462,.14,.618);
        b.cyl(trim,u-w/2,15.486,z+.351,.109,3.412,.109,8);
        figure(b,u,13.91,z+.434,2.883,trim,i);
        b.cyl('stone',u,16.808,z+.472,.231,.211,.299,8);
      }
    }
    for(let i=-9;i<=9;i++) {
      const x=i*2.183;
      b.box(0x55493c,x,38.359,west+.102,2.147,7.576,.126);
      ogive(b,trim,x,40.293,west+.67,.918,1.51,.211,.882);
      b.cyl(trim,x-1.092,37.4,west+.678,.178,5.82,.178,12);
      for(const d of sides)ogive(b,trim,x+d*.483,39.288,west+.628,.406,.816,.098,.475);
      b.cyl(ash,x,36.827,west+.675,.107,4.95,.107,10);
      ring(b,ash,x,40.503,west+1.037,.366,.12);
    }
    for(let i=-28;i<=28;i++)b.box(ash,i*.749,19.257,west+1,.237,1.072,.413);
    b.box(trim,0,19.826,west+1,42.44,.196,.53);
  });
  for(const s of sides){
    const x=s*14.177,z=55.47;
    b.box(ash,x,25.88,z,14.119,35.42,13.921);
    b.box(ash,x+s*6.442,4.379,z,1.296,8.758,13.944);
    b.group(x+s*7.079,0,z,s*PI/2,()=>{
      for(const [y,h] of [[6.113,.42],[13.46,.57],[18.17,.54],[18.72,.252],[33.41,.65],[34.32,.236],[42.28,.68]])
        b.box(trim,0,y,.102,14.345,h,1.26);
      for(const d of sides) {
        b.box(ash,d*5.808,21.792,.456,1.855,43.584,1.321);
        for(const y of [2.4,23.4])figure(b,d*5.808,y,1.138,2.749,trim);
        lancet(b,d*2.39,20.44,.079,4.099,10.624,trim);
        lancet(b,d*2.281,3.456,.079,3.49,8.149,trim);
      }
      for(let j=-2;j<=2;j++)lancet(b,j*1.889,35.227,.079,1.538,6.374,trim,pane,1);
      for(let j=-3;j<=3;j++) {
        b.box(0x73614e,j*1.361,15.693,.165,1.192,3.977,.202);
        figure(b,j*1.361,13.951,.484,2.857,trim,j);
      }
    });
    b.group(x,0,z,0,()=>{
      for(let i=0;i<4;i++)radial(b,i*PI/2,6.164,()=>{
        b.box(ash,0,55.788,0,13.716,24.409,1.664);
        for(const y of [43.83,45.05,64.727,66.367,67.011])b.box(trim,0,y,.291,14.402,.587,2.589);
        for(const s of sides) {
          lancet(b,s*2.47,45.5,.882,4.16,17.748,trim,'dark',1);
          ogive(b,ash,s*2.47,60.315,1.171,2.282,2.978,.257,.47);
          for(let j=0;j<20;j++)b.box('slate',s*2.47,46.22+j*.683,1.039,3.347,.281,.18).rotation.x=.387;
          b.box(ash,s*5.869,55.639,.472,1.787,22.144,2.179);
          for(const dx of [-.57,.57])b.cyl(trim,s*5.869+dx,55.261,1.607,.186,19.98,.17,12);
        }
        b.cyl(ash,0,55.02,1.063,.412,19.543,.393,12);
        for(let j=-8;j<=8;j++)b.box(ash,j*.792,67.919,.773,.308,1.567,.56);
        b.box(trim,0,68.812,.789,14.02,.376,.946);
      });
      b.layer('roof',()=>b.box('slate',0,66.723,0,12.517,.45,12.517));
    });
  }
  b.layer('roof',()=>b.group(0,0,crossing,0,()=>{
    for(const [y,h,r,t] of [[42,6,6.3,4.64],[48,7.61,4.14,3.64],[55.61,5.11,3.59,3.18],[60.72,31.61,3.37,.11]])
      b.cyl(y>47&&y<60?'slate':roof,0,y+h/2,0,r,h,t,8);
    for(const y of [48.02,55.61,60.74])b.cyl('slate',0,y,0,4.91-(y-48)*.074,.44,4.91-(y-48)*.074,8);
    for(let i=0;i<8;i++)radial(b,i*PI/4,0,()=>{
      for(const y of [48,55.71]){
        const r=y===48?4.13:3.659;
        b.cyl(roof,0,y+3.46,r,.254,6.92,.201,10);
        pinnacle(b,0,y+6.78,r,.446,4.517,roof);
      }
      b.rod('slate',[0,60.72,3.408],[0,92.24,.13],.112);
      for(let j=0;j<19;j++)gem(b,'slate',0,62.12+j*1.496,3.304-j*.153,.267,.468,.386);
      if(i%2)for(let j=0;j<4;j++){
        const z=10.839-j*1.461,y=42.31+j*.966,base=44.477-z*1.073;
        b.box(roof,0,(y+base)/2,z,.748,y-base,1.065);
        b.box('slate',0,y-.029,z,.917,.177,1.263);
        figure(b,0,y,z,2.368,'copper',j);
      }
    });
    b.cyl('bronze',0,93.65,0,.114,4.53,.1,12);
    b.box('bronze',0,94.227,0,2.17,.186,.149);
    gem(b,'gold',0,95.813,0,.327,.278,.141);
  }));
}

// Santa Maria del Fiore. Eight meridional brick sails between marble arrises.
// The 55 m and 45.5 m dimensions are taken across the vertices. The angular
// pitch, rather than a sphere of revolution, controls both shells of the vault.
function florence(b:Builder){
  const zc=-31.5, side=PI/4, v=side/2, R=27.5;
  const roseStone:Finish=0xbd8b7b;
  b.plan(3.2);
  b.view([145,106,171],[-4,39,7],42);
  b.detail([83,106,-104],[0,71,zc],49);
  b.layer('site',()=>{
    b.box('paving',0,-.419,0,124,.74,189);
    for(let i=0;i<3;i++)b.box(white,0,-.23+.085*i,47.51,44.1-i*.66,.167,63.4-i*.693);
    b.box(white,0,-.26,zc,45,.4,43);
  });
  const base=(y:number,r:number,h:number,m:Finish=white)=>b.cyl(m,0,y,0,r,h,r,8).rotation.y=v;
  const cornice=(w:number,y:number,z:number)=>{
    for(const [dy,h,d,m] of [[-.644,.361,.29,green],[-.244,.413,.48,white],[.047,.17,.62,green],[.323,.34,.81,white]] as const)
      b.box(m,0,y+dy,z+d/2,w+d*.326,h,d);
  };
  const polychrome=(x:number,y:number,z:number,w:number,h:number)=>{
    b.box(green,x,y,z,w,h,.195);
    b.box(white,x,y,z+.124,w-.44,h-.44,.134);
    b.box(roseStone,x,y,z+.21,w-.869,h-.938,.109);
    b.box(white,x,y,z+.289,w-1.144,h-1.244,.1);
  };
  const oculus=(x:number,y:number,z:number,r:number)=>{
    disk(b,pane,x,y,z,r);
    for(const [s,t,m] of [[.893,.075,white],[1,.084,green],[1.16,.093,white],[1.27,.048,green]] as const)
      ring(b,m,x,y,z+.195,s*r,t*r);
    for(const s of [-1,0,1]) {
      const t=r*.32*s;
      b.box('iron',x+t,y,z+.145,.077,1.694*r,.097);
      b.box('iron',x,y+t,z+.143,1.694*r,.077,.097);
    }
  };
  b.group(0,0,zc,0,()=>{
    for(let i=0;i<8;i++){
      const a=i*side;
      radial(b,a,24.01,()=>{
        if(i%2) {
          b.box(white,0,20.54,0,19.92,41.08,5.15);
          for(const d of sides)b.box(white,d*8.14,18.16,-3.18,4,36.32,3.83);
          b.layer('envelope',()=>{
            for(const x of [-6.38,0,6.38])polychrome(x,29.03,2.677,5.97,16.28);
            for(const x of sides)b.box(green,x*9,26.764,2.76,.42,26.378,.41);
            b.dome('terracotta',0,22.94,2.83,6.584,4.87);
            b.cyl(white,0,11.47,2.83,6.585,22.94,6.585,32);
            for(let k=-2;k<=2;k++)radial(b,k*.522,6.456,()=>{
              order(b,1.58,0,.196,.413,19.416,white);
              lancet(b,0,3.065,.223,1.648,13.218,green,pane,1);
            },2.83);
          });
        } else {
          ogive(b,white,0,21.138,0,9.34,13.91,2.77,4.961);
          b.box(white,0,37.253,0,20.54,7.515,5.123);
        }
        // Perforated drum with a real, curved opening, through the thickness of the wall.
        const wall=reuse(b,'drum',()=>{
          const s=new T.Shape([[-10.15,0],[10.15,0],[10.15,13.54],[-10.15,13.54]].map(p=>new T.Vector2(...p)));
          const hole=new T.Path();hole.absarc(0,6.73,3.21,0,2*PI,true);s.holes.push(hole);
          return new T.ExtrudeGeometry(s,{depth:4.39,bevelEnabled:false,curveSegments:36}).translate(0,0,-2.195);
        });
        b.mesh(white,wall,0,40.716,-.805);
        b.layer('envelope',()=>{
          const z=1.478;
          panel(b,green,0,47.19,z,20.149,12.76,.416,.28);
          for(const x of sides)polychrome(x*7.493,47.38,z+.084,4.195,11.714);
          oculus(0,47.446,z,3.136);
          cornice(20.529,40.892,1.52);
          cornice(20.98,53.42,1.53);
          b.box('stone',0,54.267,1.372,21.01,1.19,.396);
          for(let j=-9;j<=9;j++)b.box('stone',j*1.08,53.11,1.979,.313,.672,.671);
        });
      });
    }
    b.layer('roof',()=>{
      // Radial profile of the pointed arch calculated from the two springing
      // points and the lantern opening. Both surfaces remain open at the crown.
      const radius=(t:number,inner=false):Pair=>{
        const start=inner?22.75:R, tip=inner?4.13:5.03, rise=inner?33.878:35.284;
        const c=(rise*rise+tip*tip-start*start)/(2*(start-tip));
        const angle=Math.asin(rise/(start+c))*t;
        return [(start+c)*cos(angle)-c,54.83+(start+c)*sin(angle)];
      };
      const sail=(inner:boolean,thick:number)=>{
        const positions:number[]=[], indices:number[]=[], uv:number[]=[];
        for(let i=0;i<=64;i++){
          const [r,y]=radius(i/64,inner);
          for(const s of sides){
            positions.push(s*(r+thick)*sin(v),y,(r+thick)*cos(v));
            uv.push(.5+s*r/14,i/8);
          }
          if(i) {const k=i*2;indices.push(k-2,k-1,k,k,k-1,k+1);}
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        g.setIndex(indices);g.computeVertexNormals();return g;
      };
      const outside=sail(false,0),sub=sail(false,-.54),inside=sail(true,0),cap=sail(true,1.285);
      const rib=(inner:boolean,frac:number,offset:number)=>{
        const p=Array.from({length:39},(_,i)=>{
          const [r,y]=radius(i/38,inner);
          return new T.Vector3((r+offset)*sin(v)*frac,y,(r+offset)*cos(v));
        });
        return new T.TubeGeometry(new T.CatmullRomCurve3(p),48,inner?.237:frac===1?.637:.104,inner?6:10,false);
      };
      const marbleRib=rib(false,1,.021), tileLip=rib(false,.49,.038), tileOther=rib(false,-.49,.038), support=[-2/3,0,2/3].map(d=>rib(true,d,1.31));
      for(let i=0;i<8;i++)radial(b,i*side,0,()=>{
        b.mesh('terracotta',outside);b.mesh('brick',sub);b.mesh(white,inside);b.mesh('brick',cap);
        b.mesh(white,marbleRib);
        b.mesh(0x9f4b2f,tileLip);
        b.mesh(0x9f4b2f,tileOther);
        for(const g of support)b.mesh('stone',g);
        for(let j=1;j<=10;j++){
          const [r,y]=radius(j/10,true);
          b.box('stone',0,y,(r+1.546)*cos(v),(r+1.607)*2*sin(v),.383,.385);
        }
        // Terracotta tile courses follow each planar face as it rises.
        for(let j=0;j<93;j++){
          const [r,y]=radius(j/93);
          b.box(j%5===0?0x9c492c:0xb45634,0,y,r*cos(v)+.012,2*r*sin(v)-.57,.051,.07);
        }
        for(const t of [.165,.49,.786]) {
          const [r,y]=radius(t);
          for(let j=-1;j<2;j++) {
            const x=j*r*sin(v)*.52;
            disk(b,'dark',x,y,r*cos(v)+.109,.267,.319,.313,12);
            ring(b,'bronze',x,y,r*cos(v)+.28,.306,.054);
          }
        }
      });
      // Lantern with eight pierced faces, voluted buttresses, cupola and gilded ball.
      for(const [y,r,h] of [[89.77,5.51,1.031],[90.494,5.864,.424],[91.02,5.26,.651],[102.53,4.935,.733],[103.19,5.292,.661]])base(y,r,h);
      for(let i=0;i<8;i++)radial(b,i*side,3.514,()=>{
        b.box(white,0,96.579,0,3.141,11.268,1.22);
        lancet(b,0,92,.647,1.593,8.758,white,'dark',1);
        order(b,1.458,91.74,.719,.354,10.43,white);
        b.box(white,1.458,94.251,1.666,.839,5.46,2.029);
        b.beam(white,[1.458,97.058,2.347],[1.458,100.63,.66],.816,.766);
        ring(b,'stone',1.458,96.377,2.705,.376,.087);
        pinnacle(b,1.441,103.323,.465,.38,1.81,white);
      });
      b.cyl(white,0,107.065,0,4.61,7.35,.544,8).rotation.y=v;
      for(let i=0;i<8;i++)radial(b,i*side+v,0,()=>b.rod('lead',[0,103.48,4.65],[0,110.711,.54],.111));
      b.cyl('bronze',0,110.731,0,.619,.56,.643,24);
      b.ball('gold',0,111.963,0,1.167,1.167,1.167);
      b.cyl('gold',0,113.56,0,.076,1.877,.076,10);
      b.box('gold',0,113.987,0,1.166,.149,.124);
    });
  });
  // Three equal radial tribunes, each enclosed by five projecting chapels.
  for(const a of [PI/2,-PI/2,PI])radial(b,a,25.89,()=>{
    const r=12.65;
    for(let j=-2;j<=2;j++)radial(b,j*side,r*cos(v),()=>{
      b.box(white,0,15.432,0,9.938,30.864,1.469);
      b.box(white,0,9.2,5.794,9.81,18.4,1.185);
      for(const s of sides)b.box(white,s*4.783,9.199,2.978,.894,18.397,6.056);
      b.layer('envelope',()=>{
        for(const s of sides)polychrome(s*3.67,9.728,6.414,2.057,15.236);
        lancet(b,0,3.007,6.453,3.921,12.919,green);
        cornice(10.285,18.243,6.407);
        oculus(0,24.95,.783,2.529);
        cornice(10.2,30.73,.735);
      });
      b.layer('roof',()=>b.box('terracotta',0,19.863,3.476,10.45,.421,7.509).rotation.x=.317);
    });
    b.layer('roof',()=>{
      b.cyl('terracotta',0,35.643,0,13.779,8.872,2.146,8).rotation.y=v;
      for(let j=-3;j<3;j++)radial(b,(j+.5)*side,0,()=>b.rod(white,[0,31.032,13.908],[0,40.05,2.18],.294));
    });
  },zc);
  for(const s of sides){
    for(let i=0;i<=4;i++) {
      const z=-6.107+i*20.42;
      const x=s*9.739;
      b.box(white,x,10.53,z,2.598,21.06,2.613);
      for(let j=0;j<4;j++)radial(b,j*PI/2,1.315,()=>b.cyl(white,0,10.42,0,.696,20.84,.696,16),z,x);
      if(i===4)continue;
      b.group(x,0,z+10.21,s*PI/2,()=>{
        ogive(b,white,0,20.653,0,9.437,13.36,1.016,2.192);
        b.box(white,0,34.091,0,20.42,9.533,1.734);
        b.box(white,0,13.74,10.37,20.42,27.48,1.545);
        b.layer('envelope',()=>{
          for(const d of sides){
            polychrome(d*5.113,12.916,11.194,9.834,22.934);
            oculus(d*5.054,34.426,.911,2.407);
          }
          b.box(white,0,13.114,11.312,6.081,21.76,.312);
          lancet(b,0,4.537,11.562,4.411,17.274,green,pane,3);
          cornice(20.42,26.56,11.22);cornice(20.42,38.394,.934);
          b.box(white,10.028,13.846,11.13,1.65,27.692,2.874);
          for(let j=0;j<7;j++)b.box(green,10.028,2.078+3.551*j,12.63,1.703,.258,.172);
        });
        b.layer('roof',()=>b.box('terracotta',0,28.614,5.961,20.42,.388,12.511).rotation.x=.293);
      });
    }
  }
  b.layer('roof',()=>pitched(b,'terracotta',21.898,81.97,38.805,4.827,34.871,green));
  b.layer('envelope',()=>b.group(0,0,75.541,0,()=>{
    b.box(white,0,19.159,0,20.575,38.318,1.768);
    for(const j of [-1,0,1]){
      const x=j*15.05,w=j?11.557:20.784,h=j?27.17:38.319;
      if(j)b.box(white,x,h/2,0,w,h,1.768);
      polygon(b,white,[[-w/2,0],[w/2,0],[0,w*.42]],1.77,x,h,0);
      panel(b,green,x,h/2,.987,w-.245,h,.385,.287);
      cornice(w,h,1.012);
      for(const s of sides){
        b.beam(green,[x,h+w*.424,1.102],[x+s*w/2,h,1.102],.537,.462);
        b.beam(roseStone,[x,h+w*.424-.729,1.093],[x+s*(w/2-.918),h,1.093],.282,.358);
      }
      rose(b,x,j?20.783:28.46,1.173,j?2.667:5.41,white,green,j?12:24);
      gothicGate(b,x,1.06,j?1.873:2.732,j?10.44:13.643,white,green,true);
      for(const s of sides) {
        const peak=j?16.013:21.138;
        const p:Point=[x+s*(j?4.53:6.62),j?8.703:11.91,2.27];
        b.beam(green,p,[x,peak,2.27],.521,.446);
        b.beam(white,[p[0],p[1]+.697,2.25],[x,peak+.697,2.25],.257,.47);
        pinnacle(b,p[0],p[1],2.332,.68,j?5.33:8.06,white);
      }
      for(let k=-4;k<=4;k++){
        lancet(b,x+k*w*.103,h-4.053,1.071,w*.077,2.768,green,'stone',1);
        figure(b,x+k*w*.103,h-3.976,1.373,1.842,white,k);
      }
    }
    for(const x of [-20.67,-9.769,9.769,20.67]){
      const h=abs(x)>15?27.893:39.63;
      b.box(white,x,h/2,1.44,2.037,h,1.501);
      for(let i=0;i<Math.floor(h/5);i++)polychrome(x,2.542+i*5,2.227,1.919,4.88);
      pinnacle(b,x,h,1.749,1.094,5.758,white);
    }
  }));
  // Giotto's square campanile. Progressively taller two- and three-light openings.
  b.group(31.29,0,66.992,0,()=>{
    for(let i=0;i<4;i++)radial(b,i*PI/2,6.14,()=>{
      b.box(white,0,40.705,0,14.068,81.41,1.541);
      b.layer('envelope',()=>{
        for(const x of [-6.389,6.389]){
          b.box(white,x,41.068,1.013,1.652,82.136,1.214);
          for(let j=0;j<16;j++)polychrome(x,2.61+j*5.011,1.706,1.59,4.956);
        }
        for(const y of [.937,8.592,16.237,31.982,46.116,60.379,79.494,81.36,84.176])cornice(y>80?16.28:14.545,y,1.263);
        for(let j=-3;j<=3;j++)for(const y of [4.464,12.48]){
          polychrome(j*1.511,y,1.015,1.47,6.418);
          disk(b,green,j*1.511,y,1.388,.501,.537,.15,6);
        }
        for(const x of [-3.881,-1.288,1.288,3.881]){
          polychrome(x,24.025,.913,2.534,13.071);
          lancet(b,x,20.61,1.34,1.873,7.415,green,'stone',1);
          figure(b,x,20.923,1.679,4.906,white);
        }
        for(const y of [33.476,47.621])for(const x of [-2.496,2.496]){
          polychrome(x,y+5.681,1,4.909,11.8);
          lancet(b,x,y+.31,1.392,3.782,10.963,green,'dark');
        }
        polychrome(0,69.677,1.021,10.366,17.11);
        lancet(b,0,61.858,1.437,7.928,15.608,green,'dark',3);
        for(let j=-7;j<=7;j++){
          b.box(white,j,80.421,1.426,.459,1.875,1.362);
          b.box(white,j,82.772,1.209,.361,2.587,.551);
        }
      });
    });
    b.layer('roof',()=>b.box('lead',0,81.499,0,14.104,.482,14.104));
  });
}


// San Carlo. The lower cornice follows the three bays continuously, while the
// central bay of the upper storey recedes behind an elliptical aedicule.
function sanCarlo(b:Builder){
  const stucco:Finish='plaster', stone:Finish=0xd4bea0, travertine:Finish=0xefe2cb;
  const front=9.41, eave=12.74;
  b.view([-20.4,15.4,44.4],[2.5,9.7,1.56],39);
  b.detail([.01,2.1,2.49],[0,17.4,-1.47],69);
  b.plan(1.59);
  b.layer('site',()=>{
    b.box('paving',5,-.294,0,42,.49,34);
    b.box(white,5,-.05,-.12,28,.191,19.24);
    for(let i=0;i<4;i++)b.box(travertine,0,.071*i,10.125-.26*i,13.114-.38*i,.142,1.65);
    for(let i=-5;i<=5;i++)for(let j=-7;j<=7;j++){
      if((i/5.5)**2+(j/8)**2>.91)continue;
      b.box((i+j)%2?white:0xb0a391,i,.067,j,.987,.042,.987);
      b.box('stone',i,.098,j,.294,.038,.294,PI/4);
    }
  });
  const ellipse=(rx:number,rz:number,y:number,d:number,m:Finish=stucco)=>{
    const g=reuse(b,'ellipse/'+[rx,rz,y,d],()=>{
      const pts=Array.from({length:88},(_,i)=>new T.Vector3(rx*sin(i*PI/44),y,rz*cos(i*PI/44)));
      return new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),112,d,7,true);
    });
    b.mesh(m,g);
  };
  function span(p:Pair,q:Pair,y:number,h:number,t:number,m:Finish,extra=.025){
    return b.box(m,(p[0]+q[0])/2,y,(p[1]+q[1])/2,Math.hypot(p[0]-q[0],p[1]-q[1])+extra,h,t,Math.atan2(p[1]-q[1],q[0]-p[0]));
  }
  // Alternate four recessed axes with gently convex corner walls. A continuous
  // entablature unites the sixteen freestanding columns at the springing.
  function plan(a:number):Pair{
    const d=1+.088*cos(4*a)+.027*cos(8*a);
    return [5.176*d*sin(a),7.397*d*cos(a)];
  }
  for(let i=0;i<128;i++){
    const p=plan(i*PI/64), q=plan((i+1)*PI/64);
    if(i>4&&i<123)span(p,q,4.323,8.486,.655,stucco);
    for(const [y,h,d] of [[7.136,.16,1.227],[7.473,.507,.98],[7.77,.141,1.285],[7.937,.154,1.511]])
      span(p,q,y,h,d,white,.056);
  }
  for(let j=0;j<4;j++)for(const d of [.342,.563,1.008,1.229]){
    const a=PI*j/2+d,[x,z]=plan(a);
    order(b,x-.571*sin(a),.111,z-.571*cos(a),.321,6.886,stucco,white,true);
  }
  for(let j=0;j<4;j++)radial(b,j*PI/2,0,()=>{
    const r=j%2?4.757:6.882, w=j%2?2.387:2.147;
    b.arch(white,0,8.067,r,w,.36,2.357,3.073);
    b.arch(white,0,8.067,r-1.159,w+.11,.132,.197,3.181);
    if(j){
      panel(b,white,0,3.376,r+.286,2.557,4.317,.27,.249);
      b.box('timber',0,3.332,r+.347,2.297,4.019,.096);
      figure(b,0,1.529,r+.021,3.081,travertine);
      for(const s of sides)order(b,s*1.411,.22,r+.147,.156,5.697,white);
      b.box(white,0,1.012,r-.202,2.91,.261,1.53);
      b.box(stone,0,.529,r-.112,2.493,.856,1.026);
    }
  });
  const profile=(a:number,t:number,d:number):Point=>[(5.037-d)*cos(t)*sin(a),eave+(5.213-d)*sin(t),(7.248-d)*cos(t)*cos(a)];
  // Ruled pendentives between the four arches and the oval cornice.
  function skin(points:Point[],indices:number[],uv:number[],m:Finish) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();b.mesh(m,g);
  }
  const pts:Point[]=[],ij:number[]=[],uv:number[]=[];
  for(let i=0;i<=144;i++){
    const a=i*PI/72,[x,z]=plan(a),dy=8.059+3.073*Math.pow(abs(cos(2*a)),3);
    const n=pts.length;
    pts.push([x,dy,z],profile(a,0,-.116));
    uv.push(i/24,0,i/24,1);
    if(i)ij.push(n-2,n-1,n,n-1,n,n+1);
  }
  skin(pts,ij,uv,stucco);
  for(const [y,d] of [[11.812,.152],[12.047,.195],[12.42,.25],[12.673,.168]])
    ellipse(4.962,7.138,y,d,white);
  for(let i=0;i<8;i++)radial(b,(i+.5)*PI/4,0,()=>{
    const r=i===0||i===3||i===4||i===7?6.48:4.71;
    ring(b,white,0,10.428,r,.608,.13,.887);
    disk(b,stone,0,10.428,r+.083,.613,.866);
    gem(b,white,0,10.427,r-.04,.416,.617,.13);
  });
  b.layer('roof',()=>{
    // Open elliptical vault, lantern and stepped back outer roof.
    for(const [s,t0,t1,m] of [[0,0,1.253,stucco],[-.512,0,1.269,'lead']] as const){
      const pts:Point[]=[],inds:number[]=[],uv:number[]=[];
      for(let j=0;j<=32;j++)for(let i=0;i<=120;i++){
        const n=pts.length;
        pts.push(profile(i*PI/60,t0+(t1-t0)*j/32,s));
        uv.push(i/15,j/8);
        if(i&&j)inds.push(n-122,n-121,n,n-122,n,n-1);
      }
      skin(pts,inds,uv,m);
    }
    for(const [y,d] of [[17.59,.099],[17.681,.17],[17.887,.112],[18.276,.24],[18.541,.149],[20.82,.183]])
      ellipse(1.514,2.182,y,d,white);
    for(let j=0;j<8;j++){
      const a=PI*(j+.5)/4;
      order(b,1.521*sin(a),18.368,2.148*cos(a),.138,2.427,stucco);
      const [x,z]=[1.52*sin(a),2.153*cos(a)];
      b.box(white,x,19.153,z,.42,1.61,.456,a);
    }
    b.dome('lead',0,20.813,0,1.895,1.603,2.487);
    b.dome(0xf6e8bc,0,20.813,0,1.713,1.339,2.26);
    b.cyl('bronze',0,22.932,0,.069,1.557,.076);
    b.box('bronze',0,23.228,0,.789,.146,.1);
    gem(b,'gold',0,22.403,0,.214,.259,.214);
    const hoop=b.cyl('gold',0,21.476,0,.885,.134,.891,48);hoop.scale.z=1.186;
    b.ball(white,0,21.323,0,.264,.141,.472);
    for(const s of sides)b.ball(white,s*.347,21.356,0,.425,.087,.247).rotation.y=s*.382;
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      b.group(5.329*sin(a),0,7.685*cos(a),Math.atan2(7.685*sin(a),5.329*cos(a)),()=>{
        b.box('stone',0,13.489,0,1.947,2.516,.366);
        b.arch(white,0,14.767,.025,.941,.226,.721,.624);
        b.box(0xc3b89e,0,13.46,.212,1.269,1.943,.097);
        for(const s of sides)b.box(white,s*.867,13.527,.226,.249,2.462,.513);
      });
    }
  });
  b.layer('ornament',()=>{
    // Recesses with two reveals. Every vertex is evaluated on the oval
    // intrados, including the returns and notches of the crosses.
    const shapes:Pair[][]=[8,6].map(n=>Array.from({length:n},(_,i)=>{
      const a=PI*(i+.5)*2/n;return [sin(a),cos(a)];
    }));
    shapes.push([[-.323,-1],[.323,-1],[.323,-.323],[1,-.323],[1,.323],[.323,.323],[.323,1],[-.323,1],[-.323,.323],[-1,.323],[-1,-.323],[-.323,-.323]]);
    const points:Point[]=[],faces:number[]=[],uv:number[]=[];
    const cells=[.104,.313,.511,.697,.858,.998,1.116,1.205];
    cells.forEach((lat,j)=>{
      const n=24;
      for(let i=0;i<n;i++){
        const p=shapes[(i+j)%2?2:(j%2?1:0)];
        const a=i*2*PI/n,dt=PI/n;
        const h=(j<cells.length-1?cells[j+1]-lat:.077)*.521;
        for(const [s,d] of [[1,.012],[.975,.167],[.868,.167],[.793,.073],[.768,.105],[.681,.105],[.632,.009]]){
          const start=points.length;
          for(const [u,v] of p){
            points.push(profile(a+u*s*dt,lat+v*s*h,d));uv.push(u,v);
          }
          if(s<1)for(let k=0;k<p.length;k++){
            const l=start+k,r=start+(k+1)%p.length;
            faces.push(l,r,l-p.length,r,r-p.length,l-p.length);
          }
        }
      }
    });
    skin(points,faces,uv,white);
    for(let i=0;i<104;i++) {
      const a=i*PI/52;
      gem(b,white,4.774*sin(a),12.268,6.963*cos(a),.084,.097,.083);
    }
  });
  // Street elevation. Two scales of order support the interrupted pediments.
  const wave=(x:number,upper=false)=>{
    const t=abs(x);
    return front+(t<2.368?(upper?-.539:.604)*(1-(t/2.368)**2):-.579*(1-((t-4.418)/2.05)**2));
  };
  b.layer('envelope',()=>{
    for(const j of [0,1]){
      const y=j?9.548:.257, high=j?8.807:9.291;
      for(let i=0;i<80;i++){
        const x=(i-40)*.1617,x2=x+.1617;
        const p:Pair=[x,wave(x,!!j)],q:Pair=[x2,wave(x2,!!j)];
        if(!j&&abs(x)<1.17)span(p,q,7.118,4.847,.495,travertine);
        else span(p,q,y+high/2,high,.515,travertine);
        for(const [dy,h,d,m] of [[.473,.337,.86,stone],[.784,.141,1.12,white],[4.867,.252,.88,stone],[5.125,.129,1.207,travertine],[7.926,.216,1.373,white],[8.431,.714,1.331,stone],[8.836,.159,1.697,travertine],[9.062,.236,1.969,white]] as const) {
          if((!j&&abs(x)<1.17&&dy<1)||(j&&abs(x)<2.315&&dy>6.9))continue;
          span(p,q,y+dy,h,d,m,.038);
        }
      }
      for(const x of [-6.468,-2.368,2.368,6.468])order(b,x,y,front+.556,.382,7.86,travertine,white,true);
      for(const s of sides)b.group(s*4.436,y,front-.233,0,()=>{
        for(const x of sides)order(b,x*1.161,.823,.37,.171,3.916,travertine,white,true);
        panel(b,stone,0,2.756,.014,1.641,3.034,.137,.438);
        if(!j) {
          b.box(0x756049,0,2.797,.039,1.194,2.612,.103);
          b.arch(white,0,3.956,.281,.653,.174,.37,.544);
          for(let k=0;k<5;k++)b.box('iron',0,1.864+k*.414,.124,1.18,.068,.084);
        } else {
          b.box(0x9a876e,0,2.531,.093,1.73,2.84,.151);
          figure(b,0,.959,.376,2.813,white);
          b.arch(white,0,3.872,.313,.811,.196,.413);
        }
        disk(b,j?stone:0x93806a,0,6.266,.131,.752,1.067);
        ring(b,white,0,6.266,.206,.808,.127,1.077);
        if(!j)figure(b,0,5.092,.339,2.469,white);
        else gem(b,white,0,6.284,.284,.41,.724,.218);
        b.arch(white,0,7.313,.323,.796,.14,.574,.233);
        for(const s of sides)gem(b,white,s*.914,5.33,.247,.257,.398,.287);
      });
    }
    b.box('timber',0,2.546,front+.33,2.37,4.611,.316);
    for(const s of sides) {
      order(b,s*1.524,.3,front+1.009,.193,4.781,travertine,white,true);
      for(let j=0;j<3;j++)panel(b,'oak',s*.571,1.194+1.351*j,front+.518,.976,1.098,.097,.13);
      b.beam(white,[0,5.985,front+1.034],[s*1.876,5.291,front+1.034],.184,.523);
      gem(b,white,s*.673,7.658,front+.98,.354,.686,.269).rotation.z=s*.62;
    }
    b.box(white,0,5.123,front+1.049,3.762,.257,.636);
    disk(b,0x89765e,0,7.021,front+.817,.86,1.206);
    ring(b,white,0,7.054,front+.917,.861,.179,1.204);
    figure(b,0,5.907,front+1.135,2.321,white);
    // Upper projecting aedicule with the framing columns and oval cartouche.
    b.box(pane,0,12.313,front+.224,2.212,3.914,.208);
    for(let i=-3;i<=3;i++)b.box('bronze',i*.299,12.317,front+.37,.053,3.817,.069);
    for(let i=0;i<13;i++)b.box('bronze',0,10.598+i*.293,front+.376,2.211,.045,.089);
    for(const s of sides)for(const d of [1.207,1.677])order(b,s*d,10.197,front+.56,.173,4.143,white,white,true);
    for(let j=-9;j<=9;j++){
      const x=j*.215,z=front+1.454-.246*x*x;
      b.cyl(white,x,10.796,z,.066,.829,.053,9);
      for(const y of [10.318,11.235,14.287,14.576])b.box(white,x,y,z,.287,.185,.577);
    }
    disk(b,0x806b55,0,17.247,front+.395,1.323,1.957,.47);
    for(const [r,t,z] of [[1.347,.153,.612],[1.572,.083,.614],[1.64,.119,.544]])ring(b,white,0,17.247,front+z,r,t,r*1.385);
    for(const s of sides){
      figure(b,s*1.861,14.716,front+.735,2.659,white);
      gem(b,white,s*2.176,16.897,front+.644,.356,.996,.162).rotation.z=-s*.395;
      b.rod(white,[s*1.696,16.205,front+.812],[s*1.32,16.532,front+.755],.121);
      b.rod(white,[s*2.31,18.652,front+.221],[s*.373,19.553,front+.376],.186);
    }
    b.cyl('iron',0,20.042,front+.54,.062,1.321,.062,9);
    b.box('iron',0,20.264,front+.54,.771,.121,.092);
  });
  // Clipped corner with the fountain of the reclining river god and belfry above.
  b.group(-7.835,0,8.036,-PI/4,()=>{
    b.box(stone,0,7.523,0,4.083,15.046,.672);
    b.arch(white,0,2.211,.345,1.729,.227,.585,2.439);
    disk(b,0x9c917c,0,2.262,.341,1.687,2.203);
    b.ball(travertine,-.349,.811,.683,1.272,.367,.389);
    b.ball(travertine,.641,1.121,.662,.793,.352,.326).rotation.z=.511;
    b.ball(travertine,1.138,1.586,.694,.22,.262,.245);
    b.ball(stone,0,.296,.716,1.752,.315,.836);
    b.ball('water',0,.447,.753,1.529,.176,.708);
    for(let i=0;i<4;i++)radial(b,i*PI/2,1.064,()=>{
      order(b,-1.06,15.04,0,.143,3.477,travertine);
      b.arch(white,0,17.381,0,.888,.173,.463);
      b.box(white,0,18.666,0,2.795,.455,.539);
    },-1.137);
    b.cyl('bronze',0,16.469,-1.137,.537,.846,.239);
    b.dome('lead',0,18.883,-1.137,1.576,1.362);
    b.cyl('iron',0,20.758,-1.137,.056,1.467,.061);
    b.box('iron',0,21.003,-1.137,.674,.103,.119);
  });
  // Convent and two-storey cloister with bevelled corners.
  b.layer('envelope',()=>{
    b.box(stone,-9.327,7.596,-1.28,.66,15.192,15.95);
    b.group(-9.678,0,-1.294,-PI/2,()=>{
      for(const y of [.551,5.612,10.569,14.739,15.142])b.box(travertine,0,y,0,16.201,.246,.477);
      for(const y of [2.665,8.126,12.631])for(let i=-2;i<=2;i++){
        b.box(pane,i*2.874,y,.079,1.418,1.957,.164);
        panel(b,travertine,i*2.874,y,.142,1.789,2.289,.179,.256);
        b.box(white,i*2.874,y+1.238,.177,1.973,.168,.485);
        b.box(stone,i*2.874,y,.179,.08,1.956,.079);
      }
    });
    b.box(stone,4.619,6.154,-9.208,28.526,12.308,.819);
    b.box(stone,18.735,5.612,-.021,.516,11.224,18.379);
    b.box(stone,12.601,5.72,8.825,12.31,11.44,.749);
    b.box(stone,6.965,5.596,-.094,.659,11.192,18.488);
    for(let i=0;i<6;i++)for(const y of [2.774,7.739]){
      const x=7.993+i*1.9;
      b.box(pane,x,y,9.223,1.056,2.065,.102);
      panel(b,travertine,x,y,9.294,1.282,2.252,.127);
      b.box(white,x,y+1.229,9.317,1.456,.168,.283);
    }
    for(const y of [5.661,10.754,11.51])b.box(travertine,12.588,y,9.211,12.478,.253,.541);
    for(let i=0;i<8;i++)radial(b,i*PI/4,0,()=>{
      const r=i%2?4.528:i%4?3.556:4.875,w=i%2?2.47:i%4?6.17:4.151;
      const n=i%2?1:i%4?3:2;
      for(const y of [0,4.578]){
        b.box(white,0,y+4.41,r,w+.23,.341,.756);
        for(let j=0;j<n;j++){
          const x=(j/n-.5)*w;
          order(b,x,y+.094,r,.131,3.56,white);
          b.arch(white,x+w/n/2,y+3.656,r,w/n/2-.117,.175,.397,.634);
        }
      }
      b.box(white,0,5.134,r,w,1.053,.23);
    },-.296,12.712);
  });
  b.layer('roof',()=>{
    for(const x of [7.985,17.431])b.box('terracotta',x,10.862,0,3.331,.404,17.976).rotation.z=x<10?-.24:.24;
    for(const s of sides)b.box('terracotta',12.718,10.901,s*7.048,7.41,.324,4.524).rotation.x=-s*.233;
    for(const x of [-7.047,5.64])b.box('terracotta',x,x<0?15.369:12.474,-1.31,4.409,.34,15.969).rotation.z=x<0?.12:-.169;
    b.box('terracotta',-.143,12.36,-8.352,12.149,.344,2.485).rotation.x=-.121;
  });
}


// Versailles, garden elevation facing +Z. The grid of the central corps de
// logis is set by the seventeen bays of the 73-metre Galerie des Glaces.
function versailles(b:Builder){
  const pitch=73/17,half=pitch*12.5,wing=(201-half)/35;
  const ash:Finish=0xd9bf94, pietra:Finish=0xf0d7aa, glazing:Finish=0x46525a,slate:Finish=0x404854;
  b.view([195,185,302],[24,4,-21],42);
  b.detail([37,10,109],[0,11,15],26);
  b.plan(2.42);
  const window=(w:number,y:number,h:number,z:number,arch:boolean,detail:boolean,frame:Finish=pietra)=>{
    const shaft=h-(arch?w/2:0),r=w/2;
    b.box(glazing,0,y+shaft/2,z,w,shaft,.211);
    if(arch){
      disk(b,glazing,0,y+shaft,z,r,r,.204,24);
      b.arch(frame,0,y+shaft,z+.213,r,.213,.339);
      if(detail)for(const d of sides)b.beam(frame,[0,y+shaft,z+.151],[d*r*.707,y+shaft+r*.707,z+.151],.057,.05);
    }
    for(const d of sides)b.box(frame,d*(r+.099),y+shaft/2,z+.21,.202,shaft,.336);
    b.box(frame,0,y-.089,z+.19,w+.627,.186,.434);
    b.box(frame,0,y+h+.157,z+.193,arch?.43:w+.593,.277,.521);
    b.box(frame,0,y+h/2,z+.138,.081,h,.084);
    const n=detail?Math.round(shaft/.64):3;
    for(let i=1;i<=n;i++)b.box(frame,0,y+shaft*i/n,z+.137,w,.069,.073);
    if(detail)for(const d of sides)b.box(frame,d*w*.25,y+shaft/2,z+.138,.043,shaft,.071);
  };
  function course(x:number,z:number,w:number,d:number,attic=true) {
    for(const [y,h,r] of [[.28,.56,.47],[5.574,.36,.33],[6.033,.55,.644],[6.452,.271,.813],[14.357,.33,.557],[14.976,.921,.486],[15.572,.272,.861],[15.882,.287,1.034],[19.688,.328,.553],[20.061,.397,.794],[21.281,.227,.612]]){
      if(y>16&&!attic)continue;
      b.box(y===14.976?ash:pietra,x,y,z,w+r*2,h,d+r*2);
    }
  }
  function block(x:number,z:number,w:number,d:number){
    b.box(ash,x,10,z,w,20,d);
    course(x,z,w,d);
    b.layer('roof',()=>{
      b.box('lead',x,20.428,z,w-.47,.777,d-.47);
      if(w>12&&d>11)b.box(slate,x,20.998,z,w-9,.612,d-7.843);
    });
  }
  function bay(w:number,projecting=false,central=false){
    window(1.997,.441,4.658,.036,true,central);
    window(2.278,6.897,6.444,.043,true,central);
    window(1.937,16.486,2.669,.051,false,central);
    const x=-w/2;
    b.box(pietra,x,10.578,.143,.653,7.157,.454);
    b.box(pietra,x,6.864,.231,.99,.557,.714);
    b.box(pietra,x,14.01,.227,1.151,.434,.721);
    b.box(pietra,x,17.857,.093,.533,3.682,.413);
    b.box(pietra,x,20.706,.253,.689,.919,.621);
    for(let i=0;i<7;i++)b.cyl(pietra,x+i*w/7,20.716,.25,.115,1.039,.094,6);
    if(central){
      for(let j=0;j<10;j++)b.box(0xc9ae87,x,.752+j*.475,.112,w-2.536,.392,.236);
      b.box('stone',0,7.114,.554,w-.639,.768,.224);
      for(let j=-5;j<=5;j++)b.cyl(pietra,j*.293,7.139,.739,.073,.852,.063,7);
      b.box(pietra,0,7.687,.737,w-.972,.134,.321);
      for(let j=-3;j<=3;j++)b.box(pietra,j*.545,15.419,.612,.244,.314,.589);
      if(projecting){
        b.box(ash,x,3.013,.346,1.573,6.026,.941);
        order(b,x,6.528,.993,.387,7.792,pietra,pietra,true);
        b.box(pietra,x,6.253,.898,1.334,.52,1.761);
        b.box(pietra,x,14.613,.892,1.376,.626,1.617);
      }
    }
  }
  function statue(x:number,z:number,j:number){
    b.box(pietra,x,21.385,z,1.116,.748,1.061);
    if(j%3===0) {
      b.cyl(pietra,x,22.052,z,.35,.612,.458,12);
      b.cyl(pietra,x,22.78,z,.651,.873,.378,12);
      gem(b,pietra,x,23.41,z,.249,.452,.249);
    } else figure(b,x,21.747,z,2.894,pietra,j);
  }
  block(0,5,half*2,20);
  for(const s of sides){
    block(s*(half-9.252),-27.416,18.504,46.113);
    b.group(s*half,0,-18.119,s*PI/2,()=>{
      for(let i=-7;i<=7;i++)b.group(i*4.297,0,0,0,()=>bay(4.297));
    });
  }
  for(const center of [-8,0,8]){
    const x=center*pitch;
    b.box(ash,x,10,15.794,pitch*3+.68,20,1.742);
    course(x,15.73,pitch*3+.68,1.941);
    order(b,x+1.5*pitch,6.528,17.658,.387,7.792,pietra,pietra,true);
  }
  b.layer('envelope',()=>{
    for(let i=-12;i<=12;i++){
      const projecting=abs(i)<2||abs(abs(i)-8)<2;
      const z=projecting?16.675:15;
      b.group(pitch*i,0,z,0,()=>bay(pitch,projecting,true));
      if(abs(i)<9) {
        b.box(0x87704c,i*pitch,10.433,-5.069,2.21,6.151,.248);
        panel(b,'gold',i*pitch,10.492,-5.219,2.68,6.71,.149,.124);
      }
    }
  });
  b.layer('ornament',()=>{
    for(let i=-12;i<=13;i++)statue((i-.5)*pitch,abs(i-.5)<=1.5||abs(abs(i-.5)-8)<=1.5?16.89:15.237,i);
    for(const i of [-8,0,8]) {
      const x=i*pitch;
      disk(b,'gold',x,21.817,17.764,.798,.913);
      ring(b,pietra,x,21.817,17.846,.829,.127,.919);
      for(const s of sides) {
        gem(b,pietra,x+s*1.155,21.968,17.531,.786,.423,.433).rotation.z=s*.421;
        gem(b,pietra,x+s*.887,22.64,17.54,.916,.253,.261).rotation.z=s*.471;
      }
    }
  });
  // Long lateral wings are set back from the central terrace. Repeated
  // pavilions frame narrow internal courts on the town side.
  for(const s of sides) {
    block(s*(half+201)/2,-16.787,201-half,20.621);
    block(s*137,-47.352,126.26,12.418);
    for(const x of [81.28,119.27,158.32,193.408])block(s*x,-34.457,15.154,15.811);
    for(const j of [3,17,31]){
      const x=s*(half+(j+.5)*wing);
      block(x,-5.686,wing*5,3.013);
    }
    b.layer('envelope',()=>{
      for(let j=0;j<35;j++){
        const x=s*(half+(j+.5)*wing),pr=[3,17,31].some(c=>abs(c-j)<3),z=pr?-4.176:-6.466;
        b.group(x,0,z,0,()=>bay(wing));
        if(pr)order(b,x-wing/2,6.632,z+.696,.361,7.669,pietra);
        if(j%2===0)statue(x-wing/2,z+.158,j);
      }
      for(let i=-5;i<=5;i++)b.group(s*201,0,-29.605+i*4.115,s*PI/2,()=>bay(4.115));
    });
  }
  // Slate mansards and brick-and-stone pavilions on the approach side.
  function mansard(x:number,z:number,w:number,d:number,h:number,bays:number,orient:number){
    b.group(x,0,z,orient,()=>{
      b.box(0xac644b,0,h/2,0,w,h,d);
      b.layer('roof',()=>{
        b.box(slate,0,h+1.917,0,w-2.51,3.916,d-2.189);
        for(const s of sides) {
          b.box(slate,0,h+1.925,s*(d/2-.611),w,4.259,.251).rotation.x=-s*.351;
          b.box(slate,s*(w/2-.649),h+1.926,0,4.216,.267,d).rotation.z=-s*1.239;
          b.box('gold',0,h+3.99,s*(d/2-1.304),w-2.164,.194,.164);
          for(let i=1;i<bays;i+=3){
            const x=(i-bays/2)*w/bays;
            b.box(0x9d6450,x,h+3.79,s*d*.211,1.202,4.013,1.46);
            b.box(ash,x,h+5.733,s*d*.211,1.562,.427,1.744);
          }
        }
        b.box('lead',0,h+4.032,0,w-2.46,.341,d-2.471);
      });
      b.layer('envelope',()=>{
        for(const y of [.473,5.64,11.538,h-.132])b.box(pietra,0,y,0,w+.627,.413,d+.71);
        for(const s of sides)radial(b,s===1?0:PI,d/2,()=>{
          for(let i=0;i<bays;i++)b.group((i-(bays-1)/2)*w/bays,0,0,0,()=>{
            for(const y of [.603,6.103,12.046])window(1.892,y,y<11?4.439:h-y-.769,.036,y<2,false);
            b.box(pietra,-w/bays/2,h/2,.095,.559,h,.478);
            b.box(slate,0,h+1.327,-.399,1.928,2.651,1.481);
            window(1.154,h+.22,2.103,.331,true,false,'gold');
          });
        });
      });
    });
  }
  mansard(0,-11.746,67.22,13.858,17.816,17,PI);
  for(const s of sides){
    mansard(s*26.745,-32.521,29.383,13.466,17.598,7,PI/2);
    mansard(s*47.921,-62.412,28.733,17.384,18.285,7,PI/2);
    mansard(s*52.974,-81.591,16.057,25.162,18.841,4,0);
    mansard(s*116.639,-60.421,81.791,13.824,16.621,20,PI);
    mansard(s*181.215,-60.408,37.712,13.834,16.712,9,PI);
  }
  b.layer('ornament',()=>{
    b.group(0,0,-19.188,PI,()=>{
      polygon(b,pietra,[[-9.82,0],[9.82,0],[0,4.531]],1.37,0,17.604,0);
      for(const s of sides)b.beam('gold',[0,22.452,.813],[s*10.08,17.673,.813],.309,.387);
      disk(b,white,0,19.351,.809,1.233);
      ring(b,'gold',0,19.376,.891,1.317,.173);
      b.rod('iron',[0,19.37,1],[.564,19.797,1],.047);
      b.rod('iron',[0,19.37,1],[-.673,20.022,1],.047);
      for(const s of sides)for(let j=0;j<3;j++)figure(b,s*(2.63+j*1.426),17.751,.712,2.333-j*.516,white,j);
    });
  });
  // The royal chapel breaks the long horizontal silhouette on the north.
  b.group(-73.121,0,-57.64,0,()=>{
    b.box(ash,13,11.07,0,2.124,22.14,36.98);
    b.box(ash,0,13.917,0,24.327,27.834,37.911);
    b.cyl(ash,0,13.89,-18.93,12.173,27.78,12.173,24);
    for(const s of sides)for(let i=-3;i<=3;i++)b.group(s*12.236,0,i*5.012,s*PI/2,()=>{
      window(2.556,17.793,8.483,0,true,true);
      order(b,-2.496,16.849,.481,.382,10.777,pietra);
    });
    b.layer('roof',()=>{
      pitched(b,slate,24.773,38.792,27.943,9.276,0,'gold');
      b.cyl(slate,0,32.539,-18.889,12.392,9.359,.177,32);
      for(let i=0;i<14;i++)radial(b,PI/2+i*PI/13,0,()=>b.rod('gold',[0,28.024,12.387],[0,37.347,.112],.09),-18.889);
      b.cyl('gold',0,38.178,-17.796,.118,4.799,.118);
      b.box('gold',0,39.438,-17.796,2.124,.195,.134);
    });
  });
  b.layer('site',()=>{
    b.box('paving',0,-.339,18,437,.582,268);
    b.box(0xceba97,0,-.083,63.312,399,.146,102.433);
    b.box(0xb39479,0,.048,-64.771,78.333,.112,51.439);
    // Cour de Marbre paving, front grille and gilded railings.
    for(let j=-5;j<=5;j++)for(let i=0;i<8;i++){
      b.box(white,j*3.431,.093,-20.56-i*3.431,3.331,.117,3.331);
      b.box('slate',j*3.431,.173,-20.56-i*3.431,2.302,.069,2.302,PI/4);
    }
    for(let i=-16;i<=16;i++)b.box(pietra,0,.046+i*.012,-47.674+i*.098,40.31,.102,.124);
    for(const x of [-39.61,-22,-5.383,5.383,22,39.61]){
      b.box(ash,x,3.34,-90.46,2.266,6.68,2.427);
      b.box(pietra,x,6.614,-90.46,2.826,.638,2.943);
      gem(b,'gold',x,7.526,-90.46,.783,1.12,.789);
    }
    for(let j=-77;j<=77;j++){
      const h=4.644+Math.max(0,1.05-abs(j)/17);
      b.cyl('iron',j*.514,h/2,-90.487,.051,h,.051,6);
      gem(b,'gold',j*.514,h,-90.487,.124,.284,.121);
    }
    for(const y of [.701,3.88,4.318])b.box('gold',0,y,-90.491,79,.114,.151);
    for(let i=0;i<5;i++)b.box(pietra,0,.532-i*.109,18.134+i*.847,110+i*1.557,.277,.981);
    // Parterre d'Eau. Two reflected polygons leave the centre axis unobstructed.
    for(const s of sides)b.group(s*37.526,0,64.781,s<0?PI:0,()=>{
      const border:Pair[]=[[-22,-29],[-14,-29],[-11,-32],[11,-32],[14,-29],[22,-29],[22,-17],[25,-13],[25,13],[22,17],[22,29],[14,29],[11,32],[-11,32],[-14,29],[-22,29],[-22,17],[-25,13],[-25,-13],[-22,-17]];
      polygon(b,'water',border,.197,0,.153,0).rotation.x=PI/2;
      border.forEach(([x,z],i)=>{
        const [u,v]=border[(i+1)%border.length];
        b.beam(pietra,[x,.294,z],[u,.294,v],.751,.576);
      });
      for(const x of [-18,18])for(const z of [-29.227,29.227]){
        b.box(ash,x,.672,z,5.116,.814,2.193);
        b.ball('bronze',x-.61,1.469,z,1.64,.552,.736);
        b.ball('bronze',x+.697,1.896,z,1.297,.652,.716).rotation.z=.511;
        b.ball('bronze',x+1.619,2.654,z,.342,.431,.384);
        b.rod('bronze',[x+.683,2.24,z],[x-.664,2.33,z+.334],.154);
      }
      b.cyl('bronze',0,.867,0,1.11,1.446,.44,16);
      b.cyl('water',0,2.633,0,.076,2.461,.148,12);
    });
    for(const s of sides) {
      for(let i=0;i<3;i++) {
        const x=s*(94.639+40.364*i);
        b.box('grass',x,.138,59.991,35.422,.354,81.227);
        for(const d of sides) {
          b.box(0x37502c,x+d*16.36,.639,59.994,1.321,.698,78.522);
          b.box(0x37502c,x,.643,59.994+d*38.659,33.638,.699,1.267);
          for(let j=0;j<8;j++){
            const t=25.476+9.827*j;
            b.cyl('timber',x+d*15.685,1.092,t,.162,2.184,.126,8);
            b.cyl(0x3e562d,x+d*15.685,2.832,t,1.483,3.901,.208,10);
          }
        }
        for(const z of [40.991,78.991]) {
          b.torus(0x3e552b,x,.492,z,10.655,.736);
          b.torus(0x495e36,x,.556,z,7.511,.533);
          b.cyl(ash,x,.348,z,4.861,.729,4.854,40);
          b.cyl('water',x,.694,z,4.521,.129,4.52,40);
        }
      }
      b.box('grass',s*111.814,.077,131.387,176.232,.196,31.514);
      for(let i=0;i<9;i++)b.box(pietra,0,-.116+i*.061,118.391-i*.668,133.695,.178,.699);
    }
  });
}

export const europe:Record<string,(b:Builder)=>void>={
  'notre-dame': paris,
  'santa-maria-fiore': florence,
  'san-carlo': sanCarlo,
  'versalles': versailles,
};

