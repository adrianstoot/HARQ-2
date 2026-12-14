import * as THREE from 'three';
import type { Builder, Finish, Point } from './builder';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const {PI,sin,cos} = Math;
const sides=[-1,1];
const tau=2*PI;
type Model = (b: Builder)=>void;
export const courts:Record<string,Model>={
  'mezquita-cordoba': cordoba,
  alhambra: nasridPalaces,
  capitolio: campidoglio,
  'crystal-palace': paxton,
};

function extrude(shape:THREE.Shape,depth:number,n=12){
  return new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:n}).translate(0,0,-depth/2);
}
function tent(b:Builder,x:number,y:number,z:number,w:number,d:number,h:number,finish:Finish='terracotta'){
  const geo=new THREE.CylinderGeometry(.026,1,h,4,1,false,Math.PI/4);
  geo.scale(w/Math.SQRT2,1,d/Math.SQRT2);
  b.mesh(finish,geo,x,y+h/2,z);
  for(const s of sides)for(const t of sides)b.rod('ochre',[x+s*w/2,y,z+t*d/2],[x,y+h,z],.086,8);
}
function gable(b:Builder,x:number,y:number,z:number,w:number,d:number,h:number,m:Finish='terracotta'){
  const angle=Math.atan2(h,w/2);
  for(const s of sides) b.box(m,x+s*w/4,y+h/2,z,Math.hypot(w/2,h),.149,d).rotation.z=-s*angle;
  b.rod('ochre',[x,y+h,z-d/2],[x,y+h,z+d/2],.109,10);
}

// Each arch is made once in two interlocking meshes, then instanced at
// corridor intersections. The lower tier extends below its spring line.
function voussoirs(radius:number,band:number,depth:number,count:number,extension:number) {
  const tones:THREE.BufferGeometry[][]=[[],[]];
  const angle=(PI+extension*2)/count;
  for(let i=0;i<count;i++){
    const a=angle*i-extension, end=a+angle;
    const profile=new THREE.Shape();
    profile.absarc(0,0,radius+band,a,end,false);
    profile.absarc(0,0,radius,end,a,true);
    profile.closePath();
    tones[i%2].push(extrude(profile,depth+(i%2)*.009,2));
  }
  return tones.map(g=>mergeGeometries(g));
}

// Aljama after the eastern addition of Almanzor (before the cathedral).
// Eleven western aisles centred on the maqsura and eight added on the east.
function cordoba(b:Builder) {
  const start=-61.4, width=122.8/19;
  const axis=start+5.5*width, qibla=-84, hall=29, count=35, span=(hall-qibla)/count;
  const lower=voussoirs(span*.408,.309,.574,19,.387);
  const upper=voussoirs(span*.411,.379,.613,19,0);
  const window=voussoirs(1.31,.375,.667,21,.41);
  const stock:Finish[]=['marble',0xa27869,0x899190,0xa88e72,'limestone',0x776b64];
  b.view([134,116,181],[-6,-15,9],39);
  b.detail([axis+.35,1.66,-46.8],[axis-5.01,3.98,-72.6],68);
  b.plan(2.06);
  b.layer('site',()=>{
    b.box('stone',0,-.416,0,126.3,.81,179.1);
    b.box('limestone',0,-.031,-29.4,123,.061,116.75);
    b.box('paving',0,-.029,58.4,122.9,.064,58.7);
    for(let i=0;i<19;i++) {
      const x=start+(i+.5)*width;
      b.box('red',x,.006,-28.3,.104,.016,111.28);
      for(const s of sides)b.box('stone',x+s*(width/2-.229),.01,-28.113,.186,.018,112.06);
    }
    for(let j=0;j<=count;j++)b.box('stone',0,.008,qibla+j*span,122.8,.013,.067);
    for(let j=0;j<5;j++)b.box('marble',0,.019,38.468+j*9.382,111,.031,.48);
    for(let i=0;i<13;i++){
      const x=8.302*(i-6);
      b.box('stone',x,.025,57.22,.398,.041,44.78);
      for(let j=0;j<5;j++){
        const z=38.468+j*9.382;
        if(Math.hypot(x-axis,z-57.23)<9.4)continue;
        b.box('grass',x,.048,z,3.025,.087,3.025);
        b.cyl('timber',x,1.113,z,.181,2.185,.105,9);
        for(let k=0;k<4;k++){
          const a=k*1.615+i;
          const leaf=new THREE.IcosahedronGeometry(1,1);
          b.mesh(k%2?0x4c6938:0x68823e,leaf,x+.679*sin(a),2.827+.46*sin(j-k),z+.632*cos(a)).scale.set(1.515,1.489,1.603);
        }
      }
    }
    b.cyl('limestone',axis,.204,57.23,4.92,.427,4.92,12);
    b.cyl('water',axis,.419,57.23,4.527,.043,4.527,12);
    b.cyl('marble',axis,.834,57.23,.444,1.413,.242);
    b.cyl('marble',axis,1.57,57.23,.4,.32,1.418);
  });
  const shaftCap=new THREE.LatheGeometry(
    [[.211,0],[.252,.055],[.241,.097],[.263,.326],[.341,.407],[.32,.499],[.343,.537]]
      .map(([r,y])=>new THREE.Vector2(r,y)),16);
  for(let i=1;i<19;i++) {
    const x=start+i*width;
    b.group(x,0,qibla,-PI/2,()=>{
      for(let j=0;j<=count;j++) {
        const u=j*span;
        b.cyl(stock[(17*i+j*7+Math.floor(j/4))%stock.length],u,1.416,0,.235,2.82,.21,18);
        b.mesh('limestone',shaftCap,u,2.795,0);
        b.box('marble',u,3.376,0,.766,.116,.692);
        b.box('limestone',u,3.505,0,.842,.151,.763);
        b.box('plaster',u,5.246,0,.579,3.387,.62);
        b.box('stone',u,6.43,0,.712,.118,.709);
        b.box('limestone',u,6.524,0,.824,.103,.771);
        for(let k=0;k<3;k++) {
          const roll=b.cyl('limestone',u,3.61+k*.109,0,.084,.813+.123*k,.084,8);
          roll.rotation.z=PI/2;
        }
        if(j===count)continue;
        for(let k=0;k<2;k++){
          b.mesh(k?'limestone':0x993927,lower[k],u+span/2,4.211,0);
          b.mesh(k?'limestone':0xa4422e,upper[k],u+span/2,6.557,0);
        }
      }
      b.box('limestone',56.5,8.483,0,113.12,.628,.759);
      b.box('timber',56.5,8.916,0,113.12,.282,.794);
    });
  }
  b.layer('roof',()=>{
    for(let i=0;i<19;i++) {
      const x=start+(i+.5)*width;
      b.box('timber',x,9.135,-29.146,width,.178,117.611);
      for(let j=0;j<108;j++)b.box(j%3?'oak':'timber',x,8.897,qibla-3.615+j*1.088,width,.285,.188);
      gable(b,x,9.243,-29.111,width+.029,117.91,1.913);
      for(const s of sides) {
        b.box('stone',x+s*width/2,9.201,-29.151,.231,.284,117.98);
        b.box('plaster',x+s*width*.244,9.917,29.627,width*.497,.968,.269);
      }
    }
    for(const s of sides) gable(b,s*58.691,6.58,55.879,6.127,53.647,1.49);
    b.group(0,6.586,85.312,PI/2,()=>gable(b,0,0,0,6.309,124.4,1.495));
  });
  b.layer('envelope',()=>{
    b.box('stone',0,4.669,-88,124.9,9.349,1.74);
    b.box('limestone',0,4.682,qibla-.45,122.8,9.36,.886);
    for(const s of sides){
      b.box('stone',s*61.885,4.855,-29.6,1.107,9.716,117.6);
      b.box('stone',s*61.885,3.508,58.193,1.11,7.011,59.42);
      for(let j=0;j<28;j++) {
        const z=-87.45+j*6.456, h=z<29?10.13:7.482;
        b.box('limestone',s*62.483,h/2,z,1.722,h,1.339);
        b.box('stone',s*62.483,h-.316,z,1.88,.338,1.593);
      }
      for(let j=0;j<10;j++) {
        const z=-81.201+j*12.911;
        b.group(s*62.458,0,z,s*PI/2,()=>{
          b.box('dark',0,2.21,0,2.751,4.42,.09);
          b.box('oak',0,2.128,.065,2.577,4.214,.091);
          for(let k=0;k<2;k++)b.mesh(k?'limestone':'red',window[k],0,4.614,0);
          b.box('limestone',0,6.573,.189,4.572,.53,.591);
          for(let i=-3;i<=3;i++)b.box('red',i*.526,6.574,.496,.276,.381,.035);
        });
      }
      for(let j=0;j<=12;j++){
        b.cyl('marble',s*55.398,1.884,hall+j*4.38,.248,3.768,.229,16);
        if(j<12)b.group(s*55.398,3.747,hall+(j+.5)*4.38,PI/2,()=>b.arch('limestone',0,0,0,1.976,.436,.647));
      }
      b.box('stone',s*55.398,6.276,55.195,.745,.579,52.7);
    }
    for(let i=0;i<=19;i++){
      const x=start+i*width;
      b.box('limestone',x,3.249,hall,1.073,6.529,1.845);
      b.box('limestone',x,2.012,82.04,.763,4.022,.884);
      if(i!==19) {
        b.arch('stone',x+width/2,6.463,hall,2.712,.495,1.834,1.91);
        b.arch('limestone',x+width/2,4.021,82.04,2.888,.381,.827,1.97);
      }
    }
    b.box('limestone',0,8.817,hall,123.8,.921,1.891);
    b.box('stone',0,6.438,82.04,123.6,.491,.933);
    b.box('stone',0,3.519,88.121,124.7,7.042,1.511);
    for(let j=-38;j<=38;j++)b.box('limestone',j*1.604,7.394,88.121,.819,.826,1.069);
    b.group(axis,0,83.31,0,()=>{
      b.box('limestone',0,14.334,0,8.739,28.687,8.739);
      b.box('stone',0,28.796,0,9.421,.613,9.421);
      b.box('stone',0,32.594,0,5.197,7.264,5.197);
      for(let i=0;i<4;i++) b.group(0,0,0,PI/2*i,()=>{
        for(const y of [8.244,15.819,23.173])for(let j=-1;j<=1;j++){
          b.box('dark',j*1.955,y,4.388,.88,2.5,.084);
          b.arch('ochre',j*1.955,y+1.231,4.461,.446,.223,.126);
        }
        b.box('dark',0,32.724,2.606,1.373,2.674,.071);
        b.arch('marble',0,34.02,2.682,.696,.317,.144);
        for(let j=-3;j<=3;j++)b.box('limestone',j*1.352,29.645,4.217,.62,1.152,.753);
      });
      b.dome('copper',0,36.233,0,2.496,2.129);
      b.cyl('gold',0,39.386,0,.063,3.184,.062,9);
      for(let j=0;j<3;j++)b.ball('gold',0,38.814+j*.717,0,.42-.08*j,.418-.075*j,.42-.08*j);
    });
  });
  b.layer('ornament',()=>{
    b.group(axis,0,qibla+.044,0,()=>{
      b.box('green',0,4.137,0,6.172,8.277,.102);
      b.box('dark',0,2.067,.096,2.54,4.15,.128);
      b.arch('dark',0,3.472,.173,.006,1.38,.08);
      for(let k=0;k<2;k++)b.mesh(k?'gold':'marble',window[k],0,3.484,.181);
      for(const s of sides) {
        for(let j=0;j<2;j++) {
          b.cyl(j?'red':'marble',s*(1.281+j*.31),1.425,.402,.132,2.821);
          b.box('gold',s*(1.281+j*.31),2.869,.402,.322,.117,.343);
        }
        b.box('gold',s*2.166,2.835,.278,.209,5.419,.121);
      }
      b.box('gold',0,5.496,.286,4.527,.188,.176);
      for(let i=-3;i<=3;i++) {
        b.box('dark',i*.673,6.458,.148,.427,.987,.147);
        b.arch('gold',i*.673,6.911,.277,.236,.098,.21);
      }
      for(let j=0;j<8;j++){
        const a=j*PI/4;
        b.group(1.186*sin(a),6.704,3.461+1.186*cos(a),a,()=>{
          b.arch('gold',0,0,0,2.044,.117,.177,1.674);
        });
      }
    });
  });
}


// Plan of the Nasrid palaces, +z south. Pool of the Arrayanes left,
// cruciform channels of the Lions to the east, Dos Hermanas to their north.
function nasridPalaces(b:Builder) {
  const marble='marble', plaster='plaster', wall=0xc39c73;
  b.view([52,88,83],[-3,-2,4],45);
  b.detail([25,1.66,13.83],[15,2.1,11],60);
  b.plan(1.48);
  const lx=15,lz=11,mx=-18,tower=-31.745;
  b.layer('site',()=>{
    b.box('stone',-1,-.669,-4,76,1.196,71);
    b.box('marble',lx,-.066,lz,34,.142,20);
    b.box('marble',mx,-.067,-4,21,.14,39);
    b.box('limestone',-31,-.058,-4,4.994,.121,39);
    b.box('water',mx,.028,-3.96,7.045,.061,34.323);
    for(const s of sides) {
      b.box('grass',mx+5.734*s,.182,-3.96,2.251,.373,34.44);
      b.box('limestone',mx+3.701*s,.079,-3.96,.325,.167,34.79);
      for(let j=0;j<39;j++) b.box(0x405e32,mx+5.734*s,.415,-20.71+j*.883,2.228,.12+.079*cos(j*2.7),.889);
      b.cyl('marble',mx,.126,-3.96+17.667*s,.973,.239,.973);
      b.cyl('water',mx,.248,-3.96+17.667*s,.834,.053,.834);
    }
    for(let i=0;i<2;i++) b.group(lx,0,lz,i*PI/2,()=>{
      const len=i?24:29;
      b.box('water',0,.024,0,len,.026,.29);
      for(const s of sides) b.box('limestone',0,.043,s*.188,len,.052,.082);
      for(const s of sides) {
        b.cyl('limestone',s*(len/2-.186),.062,0,.587,.093);
        b.cyl('water',s*(len/2-.186),.11,0,.422,.011);
      }
    });
  });
  const col=new THREE.LatheGeometry(
    [[.197,0],[.202,.061],[.172,.108],[.142,.125],[.14,.176],[.127,.223],[.113,2.282],
     [.14,2.301],[.14,2.342],[.117,2.355],[.138,2.371],[.138,2.402],[.118,2.415],[.167,2.452],
     [.172,2.539],[.204,2.591],[.211,2.661]].map(([r,y])=>new THREE.Vector2(r,y)),24);
  const scallop=new THREE.Shape();
  scallop.moveTo(-1,0);
  scallop.bezierCurveTo(-1,.789,-.429,1.253,0,1.462);
  scallop.bezierCurveTo(.429,1.253,1,.789,1,0);
  scallop.lineTo(1,1.694);scallop.lineTo(-1,1.694);scallop.closePath();
  const panel=extrude(scallop,.409);
  function arcade(length:number,n:number,paired:boolean,h=1) {
    const span=length/n;
    for(let i=0;i<=n;i++) {
      const x=-length/2+i*span;
      const bundle=paired && (i%2===0||i===n);
      for(const dx of (bundle?[-.147,.147]:[0])) {
        b.mesh(marble,col,x+dx,0,0).scale.y=h;
        b.box(marble,x+dx,2.759*h,0,.401,.221*h,.414);
      }
      b.box(plaster,x,3.012*h,0,bundle?.628:.397,.339*h,.473);
      b.box('limestone',x,3.21*h,0,bundle?.718:.487,.081*h,.577);
      if(i===n)continue;
      const cx=x+.5*span;
      b.mesh(plaster,panel,cx,3.224*h,0).scale.set(span*.5,h,1);
      for(const side of sides) {
        b.box('limestone',cx,4.922*h,side*.223,span,.177,.104);
        const point=(k:number):Point=>[cx+span*.49*cos(k*PI/18),
          (3.231+1.23*sin(k*PI/18)+.236*(1-Math.abs(cos(k*PI/18)))**4)*h,side*.197];
        for(let j=0;j<18;j++) {
          b.beam('limestone',point(j),point(j+1),.093,.115);
          const p=point(j+.5);
          b.cyl(plaster,p[0],p[1]-.073,p[2],.013,.219,.079,5);
        }
        for(const s of sides)for(let k=0;k<3;k++){
          b.box(k===1?'gold':'limestone',cx+s*(span*.417-k*.109),4.523*h,side*.219,.117,.117,.041).rotation.z=PI/4;
        }
      }
    }
    b.box('timber',0,5.067*h,0,length+.472,.253*h,.592);
    b.box('oak',0,5.237*h,0,length+.583,.103*h,.751);
    for(let i=0;i<length/.33;i++)b.box('timber',i*.33-length/2,5.211*h,0,.097,.128,.932);
  }
  function block(x:number,z:number,w:number,d:number,height:number,hip=false) {
    b.layer('envelope',()=>{
      for(const s of sides) {
        b.box(wall,x+s*(w/2-.214),height/2,z,.421,height,d);
        b.box(wall,x,height/2,z+s*(d/2-.214),w,height,.421);
      }
    });
    b.layer('roof',()=>{
      if(hip) tent(b,x,height,z,w+.68,d+.68,Math.min(w,d)*.224);
      else {
        b.box('limestone',x,height-.023,z,w+.334,.304,d+.325);
        b.box('terracotta',x,height+.198,z,w+.207,.176,d+.209);
      }
    });
  }
  for(const s of sides){
    b.group(lx,0,lz+s*7.674,0,()=>arcade(27,13,true));
    b.group(lx+s*13.527,0,lz,PI/2,()=>arcade(15.381,7,true));
    b.layer('roof',()=>{
      b.group(lx,5.242,lz+s*8.784,PI/2,()=>gable(b,0,0,0,3.348,30.366,.888));
      gable(b,lx+s*14.632,5.242,lz,3.379,16.372,.891);
    });
    b.group(lx+11.709*s,0,lz,0,()=>{
      for(const t of sides)b.group(0,0,t*1.729,0,()=>arcade(3.438,2,true));
      b.group(-1.719*s,0,0,PI/2,()=>arcade(3.45,2,true));
      b.layer('roof',()=>tent(b,0,5.315,0,4.491,4.507,1.518));
    });
    b.group(mx,0,-4+s*17.081,0,()=>arcade(20.036,7,false,1.187));
    b.layer('roof',()=>b.group(mx,6.261,-4+s*18.49,PI/2,()=>gable(b,0,0,0,4.053,21.041,1.151)));
    for(let j=0;j<2;j++) {
      block(lx+(j?1:-1)*10.89,lz+s*11.25,10.031,4.313,6.997);
      block(mx+s*11.956,-4+(j?1:-1)*8.71,3.839,17.432,7.411);
    }
    block(lx,lz+s*12.764,10.817,8.118,10.08,true);
    block(lx+s*17.997,lz,4.255,20.23,7.715,true);
    for(let j=0;j<7;j++){
      const z=lz+(j-3)*2.679;
      b.group(lx+s*15.862,0,z,-s*PI/2,()=>{
        b.box('dark',0,1.54,.031,1.477,3.083,.112);
        b.arch('plaster',0,3.11,.132,.789,.186,.388,1.213);
        b.box('green',1.064,.647,.044,.512,1.289,.143);
      });
    }
  }
  // Torre de Comares and the adjoining halls.
  block(mx,tower,16.368,13.114,21.663);
  block(mx,18.424,21.432,6.142,10.325,true);
  block(-33,-17,8.141,13.55,7.867,true);
  block(-33,-2.678,8.173,14.996,5.781);
  block(1.641,-13.847,9.534,15.758,7.714,true);
  // The seven-bay porticoes remain clear of the rooms behind them.
  // Double windows and the dark tiled dado follow the court walls.
  function door(x:number,z:number,y:number,d:number,h:number){
    b.box('dark',x,y+h/2,z,d,h,.089);
    b.arch('dark',x,y+h,z,.012,d/2,.081,d*.212);
    b.arch(plaster,x,y+h,z+.067,d/2,.157,.246,d*.68);
    for (const s of sides)b.box(plaster,x+s*(d/2+.088),y+h/2,z+.071,.164,h,.227);
    b.box('limestone',x,y+h+.702*d+.123,z+.083,d+.567,.214,.284);
  }
  function dado(w:number){
    b.box('green',0,.579,.028,w,1.154,.095);
    b.box(marble,0,1.181,.097,w,.125,.095);
    b.box('green',0,1.29,.109,w,.107,.116);
    for(let i=0;i<Math.floor(w/.33);i++){
      const x=-w/2+.161+i*.33;
      b.box(i%2?0x5d8497:'ochre',x,.856,.097,.219,.219,.064).rotation.z=PI/4;
      b.box(marble,x,.513,.097,.221,.221,.066).rotation.z=PI/4;
    }
  }
  b.layer('envelope',()=>{
    for(const s of sides){
      b.group(mx,0,tower+6.559*s,s===1?0:PI,()=>{
        for(const x of [-4.474,0,4.474])door(x,0,0,1.759,3.911);
        b.box('limestone',0,9.618,.068,16.385,.293,.276);
      });
      b.group(mx+10.036*s,0,-4,-s*PI/2,()=>{
        for(let i=-2;i<=2;i++){
          const x=i*6.452;
          door(x,.082,0,1.112,2.273);
          for(const d of sides)door(x+d*.537,.086,4.633,.648,1.139);
        }
        b.box('stone',0,.305,.066,34.872,.611,.161);
        b.box('limestone',0,4.296,.035,34.872,.203,.269);
      });
      b.group(lx,0,lz+s*8.704,s===1?PI:0,()=>{
        dado(10.714);
        door(0,.177,0,2.618,3.386);
        for(const sign of sides){
          door(sign*3.646,.184,0,1.071,2.329);
          for(const k of sides)door(3.49*sign+k*.574,.126,6.897,.694,1.413);
        }
        for(let i=-2;i<=2;i++)door(.978*i,.108,6.897,.536,1.413);
        b.box(plaster,0,6.441,.104,10.631,.208,.253);
      });
      b.group(lx,0,lz+s*16.827,s===1?0:PI,()=>{
        for(const x of [-3.745,0,3.745]){
          door(x,.023,1.312,1.075,2.039);
          for(const k of sides)door(x+k*.589,.024,6.773,.72,1.448);
        }
        b.box('stone',0,5.219,.113,10.916,.191,.249);
      });
      for(const sign of sides)b.group(lx+sign*10.89,0,lz+s*9.092,s===1?PI:0,()=>{
        dado(9.956);
        for(const k of [-1,0,1])door(2.934*k,.173,0,1.342,2.459);
      });
      b.group(lx+20.128*s,0,lz,s*PI/2,()=>{
        for(let j=-3;j<=3;j++)door(j*2.661,.013,2.313,1.081,2.225);
        b.box('stone',0,1.164,.045,20.229,.177,.167);
      });
    }
    b.group(mx,0,21.499,0,()=>{
      for(let j=-3;j<=3;j++){
        door(j*2.936,.011,5.824,1.158,1.916);
        if(j%2===0)door(j*2.936,.011,0,1.576,3.213);
      }
      b.box(plaster,0,5.012,.133,21.443,.193,.361);
    });
  });
  b.layer('ornament',()=>{
    for(const side of sides){
      for(let j=0;j<11;j++) {
        b.box(wall,mx+(j-5)*1.501,22.404,tower+side*6.266,.881,1.36,.584);
        if(j<9)b.box(wall,mx+side*7.994,22.404,tower+(j-4)*1.447,.568,1.36,.834);
      }
      for(let i=-1;i<=1;i++)for(let j of [-.547,.547]) {
        b.box('dark',mx+i*4.183+j,15.921,tower+side*6.566,.8,2.171,.051);
        b.arch('limestone',mx+i*4.183+j,17.011,tower+side*6.594,.427,.128,.148);
        b.group(mx+side*8.19,0,tower+i*3.969+j,side*PI/2,()=>door(0,.007,14.894,.796,2.059));
      }
    }
    // Dodecagonal marble fountain, twelve lions face out along the radii.
    b.group(lx,0,lz,0,()=>{
      b.cyl('limestone',0,.095,0,1.967,.17,1.967,12);
      b.cyl(marble,0,.594,0,.36,1.067,.436);
      b.cyl(marble,0,1.037,0,.633,.331,1.347,12);
      b.cyl(marble,0,1.236,0,1.351,.121,1.357,12);
      b.cyl('water',0,1.303,0,1.278,.031,1.278,12);
      b.cyl(marble,0,1.431,0,.219,.362,.151);
      for(let i=0;i<12;i++)b.group(0,0,0,i*PI/6,()=>{
        b.ball(marble,0,.69,1.16,.239,.246,.557);
        b.ball('limestone',0,.766,1.522,.228,.273,.223);
        b.ball(marble,0,.714,1.719,.137,.101,.136);
        for(const s of sides){
          b.ball('dark',s*.088,.82,1.721,.018,.021,.023);
          b.ball(marble,s*.157,.966,1.551,.063,.078,.059);
          for(const d of [.858,1.485])b.cyl(marble,s*.111,.403,d,.067,.448,.081,10);
        }
        b.rod('water',[0,.682,1.844],[0,.143,2.01],.017,8);
      });
    });
  });
}


// The two facing palaces open out towards the Palazzo Senatorio.
// The oval is discretised as a ruled pavement, not a projected decal.
function campidoglio(b:Builder) {
  b.view([41,98,133],[-2,3,6],44);
  b.detail([-6.6,2.4,29.3],[0,10.42,-27.1],55);
  b.plan(2.42);
  const front=36.5, back=-37.5;
  const wall=0xc29169;
  function barrier(w:number,top:number,z:number){
    const n=Math.ceil(w/.473);
    b.box('limestone',0,top-.12,z,w,.229,.597);
    b.box('marble',0,top+1.018,z,w+.134,.144,.498);
    for(let i=0;i<n;i++) {
      const x=-w/2+w*(i+.5)/n;
      b.cyl('limestone',x,top+.474,z,.084,.945,.107,9);
      b.cyl('limestone',x,top+.263,z,.16,.339,.099,9);
    }
  }
  function window(x:number,y:number,z:number,round:boolean,major=false) {
    b.group(x,y,z,0,()=>{
      b.box('dark',0,0,.029,1.98,3.98,.123);
      for(const s of sides) {
        b.box('limestone',s*1.117,0,.122,.256,4.311,.331);
        b.box('marble',s*1.263,0,.073,.053,4.31,.153);
        b.box('limestone',0,s*2.091,.167,2.846,.208,.467);
      }
      b.box('limestone',0,2.363,.171,3.073,.207,.623);
      b.box('iron',0,0,.121,.072,3.98,.067);
      for(let j=-3;j<=3;j++)b.box('iron',0,j*.461,.127,1.963,.051,.041);
      if(round)b.arch('limestone',0,2.471,.183,1.469,.211,.68,.641);
      else for(const s of sides)b.beam('limestone',[0,3.219,.186],[s*1.616,2.455,.186],.233,.646);
      if(major)barrier(3.664,-2.116,.69);
    });
  }
  function giant(x:number,height:number,foot:number,depth:number) {
    b.box('plaster',x,foot+height/2,depth,1.438,height,.491);
    for(const [w,h,y,d] of [[1.89,.479,.239,.889],[1.764,.198,.589,.723],[1.642,.161,.766,.656],
      [1.444,.354,height-1.026,.665],[1.909,.218,height-.297,.876],[2.124,.172,height-.091,1.12]]) {
      b.box('limestone',x,foot+y,depth,w,h,d);
    }
    for(let k=-2;k<=2;k++)
      b.ball('limestone',x+.27*k,foot+height-.765,depth+.343,.151,.401,.21).rotation.z=k*.146;
  }
  function cornice(width:number,y:number,z:number){
    for(const [d,h,dy] of [[.435,.243,0],[.57,.447,.331],[.872,.214,.62],[1.211,.339,.909]]) {
      b.box('limestone',0,y+dy,z+d*.341,width+d,h,d);
    }
    for(let j=0;j<width/.431;j++)b.box('limestone',-width/2+j*.431,y+.666,z+.643,.181,.227,.332);
    barrier(width,y+1.299,z+.263);
  }
  function figure(x:number,y:number,z:number,h:number,m:Finish='marble'){
    b.cyl(m,x,y+.307*h,z,.16*h,.611*h,.119*h,9);
    b.ball(m,x,y+.624*h,z,.139*h,.229*h,.109*h);
    b.ball(m,x,y+.905*h,z+.024*h,.087*h,.109*h,.092*h);
    for (const s of sides) {
      b.rod(m,[x+s*.083*h,y+.745*h,z],[x+s*.167*h,y+.547*h,z+.049*h],.048*h,8);
      b.rod(m,[x+s*.167*h,y+.547*h,z+.049*h],[x+s*.074*h,y+(.562+s*.064)*h,z+.146*h],.037*h,8);
    }
  }
  const floorOutline=new THREE.Shape();
  floorOutline.moveTo(-20,-front); floorOutline.lineTo(20,-front);
  floorOutline.lineTo(27.5,-back); floorOutline.lineTo(-27.5,-back);floorOutline.closePath();
  b.layer('site',()=>{
    b.box('stone',0,-2.445,-10.182,95.01,4.118,93.364);
    b.box('paving',0,-.224,-10.182,95.16,.415,93.364);
    b.mesh('paving',new THREE.ExtrudeGeometry(floorOutline,{depth:.412,bevelEnabled:false}).rotateX(-PI/2),0,-.415,0);
    // Inclined cordonata with the transverse stone strips set into the ramp.
    b.box('stone',0,-2.585,50.225,10.34,.719,28.161).rotation.x=.153;
    for(let j=0;j<30;j++)b.box('limestone',0,-.039-.143*j,front+.951*j,10.725,.132,.231);
    for(const side of sides) {
      b.beam('limestone',[5.273*side,.201,front],[5.273*side,-4.18,64.713],.492,.566);
      b.group(12.843*side,0,front-.32,0,()=>barrier(14.634,.198,0));
    }
    for(let i=0;i<3;i++) {
      const w=17.528-i*.293,d=24.375-i*.437;
      b.cyl(i===2?'slate':'limestone',0,.049+i*.131,-.33,1,.135,1,128).scale.set(w,.135,d);
    }
    const ribbons:THREE.BufferGeometry[]=[];
    const curve=(fn:(t:number)=>[number,number],thickness:number,n=49)=>{
      const points:Array<THREE.Vector2>=[];
      for(let i=0;i<=n;i++)points.push(new THREE.Vector2(...fn(i/n)));
      const xyz:number[]=[],idx:number[]=[];
      for(let i=0;i<=n;i++){
        const d=points[Math.min(n,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize();
        for(const s of sides)xyz.push(points[i].x-s*d.y*thickness,.397,points[i].y+s*d.x*thickness-.33);
        const j=2*i;
        if(i<n)idx.push(j,j+1,j+2,j+1,j+3,j+2);
      }
      const geo=new THREE.BufferGeometry().setIndex(idx);
      geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(xyz.flatMap((v,i)=>i%3===1?[]:[v/2]),2));
      geo.computeVertexNormals();ribbons.push(geo);
    };
    for(let j=0;j<12;j++) for(const s of sides)curve(t=>{
      const a=j*PI/6+s*(1-t)*1.557;
      const r=.139+.845*t;
      return [16.54*r*cos(a),23.047*r*sin(a)];
    },.141);
    for (const r of [.119,.159,.94,.982])curve(t=>[16.738*r*cos(tau*t),23.19*r*sin(tau*t)],.133,166);
    const inlay=b.mesh(0xf9eedb,mergeGeometries(ribbons));
    // Keep fine paving lines readable in the distant aerial view.
    Object.assign(inlay.material,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-6});
  });
  // Seven bays on each return. The loggias have free columns between
  // giant pilasters and a second enclosure several metres behind them.
  for(const s of sides)b.group(s*23.755,0,-1,-s*(PI/2+.102),()=>{
    const w=59.297,span=w/7;
    b.layer('envelope',()=>{
      b.box(wall,0,8.35,-11.694,w,16.7,16.588);
      b.box(wall,0,11.538,-1.818,w,10.341,3.78);
      for(const t of sides)b.box('limestone',t*(w/2-.159),3.16,-1.696,.393,6.324,3.852);
    });
    for(let j=0;j<8;j++){
      const x=(j-3.5)*span;
      giant(x,16.761,0,.266);
      if(j===7)continue;
      for(const t of sides){
        const cx=x+span/2+2.044*t;
        b.cyl('limestone',cx,3.194,.164,.327,5.97,.279);
        b.cyl('marble',cx,.245,.164,.465,.49);
        b.cyl('marble',cx,5.957,.164,.351,.403,.498);
        b.box('limestone',cx,6.247,.164,1.109,.256,1.078);
      }
      b.box('dark',x+span/2,2.576,-3.375,2.986,5.134,.197);
      window(x+span/2,9.246,.063,j%2===0,true);
      b.box('dark',x+span/2,14.462,.061,1.881,1.511,.117);
    }
    b.box('limestone',0,6.529,.161,w,.382,.794);
    b.group(s*w/2,0,-9.957,s*PI/2,()=>{
      for(let j=-1;j<=1;j++){
        const x=6.446*j;
        window(x,9.246,0,j===0);
        b.box('dark',x,14.513,.071,1.843,1.511,.154);
        b.box('limestone',x,13.691,.179,2.218,.198,.421);
        b.box('dark',x,2.819,.068,2.712,3.718,.196);
        b.arch('limestone',x,4.681,.133,1.376,.224,.343,1.067);
        for(const t of sides)b.box('limestone',x+1.481*t,2.78,.139,.223,3.818,.345);
        b.box('limestone',x,.861,.171,3.321,.192,.474);
      }
      for(let j=-1.5;j<=1.5;j++)giant(j*6.446,16.761,0,.224);
      b.box('limestone',0,6.529,.16,20.428,.381,.795);
      b.layer('roof',()=>cornice(20.335,16.84,.086));
    });
    b.layer('roof',()=>{
      b.box('terracotta',0,16.944,-9.32,w+.76,.632,20.391);
      cornice(w,16.84,.086);
    });
    b.layer('ornament',()=>{
      for(let j=-3.5;j<=3.5;j++) {
        b.box('marble',j*span,18.677,.387,1.134,1.337,.958);
        figure(j*span,19.351,.387,1.936);
      }
    });
  });
  b.group(0,0,back,0,()=>{
    b.layer('envelope',()=>{
      b.box('limestone',0,3.431,-9.423,58.303,6.865,19.18);
      b.box(wall,0,13.516,-9.538,57.984,13.452,19.083);
      for(let i=0;i<10;i++)b.box('stone',0,i*.662+.359,.208,58.417,.058,.182);
    });
    for(let i=-4;i<=4;i++) {
      const x=i*6.344;
      window(x,9.02,.022,i%2===0,i===0);
      b.box('dark',x,18.336,.086,1.891,1.431,.236);
      b.box('limestone',x,17.549,.204,2.372,.175,.332);
      if(i!==0)b.box('dark',x,3.392,.285,.881,1.367,.152);
    }
    for(let j=-4.5;j<=4.5;j++)giant(j*6.344,13.492,6.777,.089);
    b.layer('roof',()=>{
      cornice(58.227,20.314,.1);
      b.box('terracotta',0,20.63,-9.087,58.94,.704,19.671);
      b.box(wall,0,29.522,-6.216,6.867,17.941,6.782);
      for(const y of [26.616,32.429,38.316]) b.box('limestone',0,y,-6.215,7.526,.602,7.549);
      for(let i=0;i<4;i++) b.group(0,0,-6.216,i*PI/2,()=>{
        for(const y of [23.664,35.213]) {
          b.box('dark',0,y,3.421,2.057,3.329,.131);
          b.arch('limestone',0,y+1.612,3.522,1.023,.314,.423);
        }
        for(const s of sides)b.box('limestone',2.926*s,29.424,3.455,.422,17.518,.309);
        b.cyl('limestone',0,29.589,3.711,2.083,.511,2.083,48).rotation.x=PI/2;
        for(let k=0;k<12;k++)b.box('iron',1.72*cos(k*PI/6),29.589+1.72*sin(k*PI/6),3.995,.091,.268,.062).rotation.z=k*PI/6-PI/2;
        b.beam('iron',[0,29.589,4.02],[.719,30.553,4.02],.111);
        b.beam('iron',[0,29.589,4.02],[-1.398,29.281,4.02],.086);
      });
      tent(b,0,38.719,-6.216,6.97,6.97,2.147,'lead');
    });
    b.box('limestone',0,3.42,3.308,7.244,6.84,6.285);
    b.group(0,0,6.405,0,()=>barrier(7.245,6.923,0));
    b.layer('ornament',()=>{
      // Fontana della Dea Roma below the meeting of the two stair flights.
      b.box('red',0,2.723,6.484,2.236,4.031,.235);
      b.arch('limestone',0,4.644,6.672,1.206,.249,.431,1.009);
      b.box('limestone',0,1.68,6.863,2.559,1.824,.914);
      figure(0,2.575,6.957,2.145,'red');
      for(const s of sides){
        b.box('limestone',s*1.319,3.384,6.693,.233,2.532,.393);
        b.box('limestone',s*4.116,1.233,6.754,4.752,1.068,1.742);
        b.ball('marble',s*4.178,2.244,6.919,1.482,.582,.557).rotation.z=-s*.293;
        b.ball('marble',s*3.085,2.947,7.035,.311,.374,.337);
        b.rod('marble',[s*3.061,2.716,6.951],[s*2.569,1.981,7.341],.196);
        b.rod('marble',[s*4.684,2.024,7.135],[s*6.242,1.972,7.017],.237);
        b.rod('water',[s*.728,1.519,7.317],[s*.728,.597,8.059],.056);
      }
      b.cyl('limestone',0,.257,8.108,1,.517,1,32).scale.set(4.278,.517,1.32);
      b.cyl('water',0,.531,8.108,1,.049,1,32).scale.set(4.016,.049,1.147);
    });
    for(const s of sides){
      for(let j=0;j<42;j++){
        const h=(j+1)*6.846/42;
        b.box('marble',s*(22.242-j*.45),h/2,3.417,.476,h,5.454);
        b.cyl('limestone',s*(22.242-j*.45),h+.512,6.087,.124,1.073,.11,10);
      }
      b.beam('limestone',[22.324*s,1.161,6.106],[3.32*s,7.951,6.106],.231,.427);
    }
  });
  b.layer('ornament',()=>{
    // Central pedestal and the bronze equestrian group.
    for(const [y,h,w,d] of [[.568,.362,3.642,5.076],[.896,.297,3.062,4.674],[2.071,2.103,2.457,4.078],[3.259,.272,3.032,4.586]]) {
      b.box('limestone',0,y,-.33,w,h,d);
    }
    function horse(m:Finish){
      b.ball(m,0,1.448,0,.514,.603,1.203);
      b.ball(m,0,1.981,.991,.367,.85,.428).rotation.x=.445;
      b.ball(m,0,2.336,1.431,.255,.327,.527).rotation.x=.416;
      for(const s of sides){
        b.cyl(m,.184*s,2.713,1.316,.064,.216,.013,8);
        for(const t of sides){
          const raised=t===1&&s===1;
          const knee:Point=[s*.294,raised?.842:.65,t*(raised?1.365:.74)];
          const hoof:Point=[s*.326,raised?.498:.061,t*(raised?1.507:.897)];
          b.rod(m,[s*.302,1.371,t*.769],knee,.128);
          b.rod(m,knee,hoof,.092);
          b.ball(m,...hoof,.112,.09,.157);
        }
      }
      b.rod(m,[0,1.702,-.89],[.172,.427,-1.497],.13);
    }
    b.group(0,3.395,-.33,-.286,()=>{
      horse('bronze');
      b.ball('bronze',0,2.367,-.119,.431,.67,.316);
      b.ball('bronze',0,3.117,-.061,.194,.241,.205);
      for(const s of sides){
        b.rod('bronze',[.153*s,2.029,.017],[.568*s,1.884,.49],.142);
        b.rod('bronze',[.568*s,1.884,.49],[.566*s,1.34,.092],.122);
        b.rod('bronze',[s*.264,2.643,-.092],[s*.552,2.64+s*.189,.569],.086);
      }
      b.rod('bronze',[.552,2.829,.569],[.656,2.959,1.039],.064);
    });
    for(const s of sides){
      b.box('limestone',s*6.786,.811,35.636,2.461,1.612,4.438);
      b.group(6.786*s,1.62,35.636,.187*s,()=>horse('marble'));
    }
  });
}


// Hyde Park, 1851. Paxton, Fox and Henderson's original 24-foot grid.
// Heights include the three-foot iron girders above the 22' and 20' shafts.
function paxton(b:Builder) {
  const ft=.3048, u=24*ft, rx=38.5*u, rz=8.5*u, radius=1.5*u;
  const levels=[0,25*ft,48*ft,71*ft], spring=levels[3];
  const blue=0x315879, red=0x963b2e, cream=0xe1decb, pale=0xacc5c8;
  b.view([327,234,485],[30,-28,0],39);
  b.detail([1.41,2.29,18.3],[0,9.81,0],68);
  b.plan(2.4);
  b.layer('site',()=>{
    b.box('grass',0,-.685,0,2*rx+44,.635,2*rz+56);
    b.box('paving',0,-.34,0,2*rx+10,.24,2*rz+11);
    b.box('stone',0,-.213,0,2*rx+.427,.296,2*rz+.424);
    b.box('oak',0,-.073,0,2*rx,.141,2*rz);
    for(let i=0;i<17;i++)b.box('timber',0,.001,(i-8)*u,2*rx,.013,.046);
    for(const s of sides) {
      b.box('red',0,.005,s*8.482,2*rx,.022,.159);
      b.box('red',s*8.482,.005,0,.159,.022,2*rz);
      b.box('paving',0,-.254,s*(rz+14.495),42,.18,27.084);
    }
  });
  // Assemble the repeating cast-iron lattice once for each clear span.
  function girder(n:number) {
    const w=n*u, d=3*ft-.089, m=8*n, dx=w/m;
    const parts:THREE.BufferGeometry[]=[];
    for(const s of sides)parts.push(new THREE.BoxGeometry(w,.089,.224).translate(0,s*d/2,0));
    for(let i=0;i<m;i++) {
      const x=(i+.5)*dx-w/2;
      parts.push(new THREE.BoxGeometry(Math.hypot(dx,d),.053,.109).rotateZ(Math.atan(d/dx)*(i%2?-1:1)).translate(x,0,0));
      if(i%2)parts.push(new THREE.BoxGeometry(.046,d,.123).translate(x+dx/2,0,0));
    }
    return mergeGeometries(parts);
  }
  const short=girder(1), long=girder(3);
  const girderY=(level:number)=>levels[level]-1.5*ft;
  for(const s of sides)for(const t of sides){
    // One quadrant of the iron frame. The crossing and both main aisles
    // are left open. The first-floor galleries follow the nave and transept.
    for(let i=0;i<=37;i++){
      const x=s*(i+1.5)*u;
      for(let j=0;j<=7;j++){
        const z=t*(j+1.5)*u;
        const top=Math.max(i<=1?3:i<=4?2:1, j<=1?3:j<=4?2:1);
        b.cyl(blue,x,levels[top]/2,z,.131,levels[top],.121,12);
        b.cyl(red,x,.328,z,.243,.645,.215,10);
        if(!i||!j)b.cyl('gold',x,.736,z,.171,.178,.166,10);
        for(let l=1;l<=top;l++){
          const y=girderY(l);
          if(i<37 && (!j||j===1||j===4||j===7||l===top) && (l===1||l===2&&(j<=4||i<4)||l===3&&(j<=1||!i))){
            b.mesh(l===1?red:blue,short,x+s*u/2,y,z);
          }
          if(j<7&&(l===1||l===2&&(i<=4||j<4)||l===3&&(i<=1||j===0))){
            b.mesh(blue,short,x,y,z+t*u/2).rotation.y=PI/2;
          }
        }
        if(!j||!i) {
          for(let l=1;l<=top;l++)b.box('gold',x,levels[l]-.941,z,.417,.135,.417);
        }
      }
    }
    const half=18.5*u;
    const cx=s*(radius+half);
    b.box('oak',cx,levels[1]+.118,t*2*u,2*half,.231,u);
    b.box('oak',cx,levels[1]+.118,t*5*u,2*half,.231,u);
    b.box('oak',s*2*u,levels[1]+.118,t*3.5*u,u,.231,2*u);
    b.box('oak',s*2*u,levels[1]+.118,t*7*u,u,.231,3*u);
    for(const y of [levels[1]+.417,levels[1]+1.284]) {
      b.box(blue,cx,y,t*radius,2*half,.133,.097);
      b.box(blue,s*radius,y,t*5*u,.097,.133,7*u);
    }
    for(let j=0;j<37;j++){
      const x=s*(j+2)*u;
      const y=levels[1]+.829;
      for(let h=-2;h<=2;h++) b.box('bronze',x+u*h/5,y,t*radius,.049,1.043,.051);
      if(j%4===0) {
        b.beam('steel',[x-u/2,.83,t*5.5*u],[x+u/2,levels[1]-.908,t*5.5*u],.078);
        b.beam('steel',[x+u/2,.83,t*5.5*u],[x-u/2,levels[1]-.908,t*5.5*u],.078);
      }
    }
    for(let j=0;j<7;j++){
      b.mesh(red,short,s*radius,levels[1]+.829,(j+2)*t*u).rotation.y=PI/2;
    }
  }
  for(const s of sides){
    for(let i=0;i<=37;i++)b.mesh(blue,long,s*(i+1.5)*u,girderY(3),0).rotation.y=PI/2;
    for(const x of [-.5*u,.5*u]) b.cyl(blue,x,spring/2,s*rz,.154,spring);
    for(let l=1;l<4;l++) b.mesh(blue,long,0,girderY(l),s*rz);
    for(let j=0;j<=7;j++){
      const z=s*(1.5+j)*u;
      b.arch(cream,0,spring,z,radius-.341,.338,.206);
      b.arch(red,0,spring,z,radius-.403,.077,.156);
      b.rod(blue,[-radius,spring,z],[radius,spring,z],.05);
    }
  }
  b.layer('roof',()=>{
    const barrel=new THREE.CylinderGeometry(radius,radius,2*rz,84,1,true,-PI/2,PI).rotateX(-PI/2);
    b.mesh('glass',barrel,0,spring,0);
    for(let i=0;i<=42;i++) {
      const a=i*PI/42;
      b.box(i%3?pale:cream,radius*cos(a),spring+radius*sin(a),0,.072,.077,2*rz).rotation.z=a;
    }
    for(let i=0;i<51;i++)if(i%3!==0)b.arch(pale,0,spring,-rz+i*u/3,radius-.067,.088,.061);
    // Each bay is covered by three strips of folded ridge-and-furrow glass.
    const folded=new Map<number,THREE.BufferGeometry>();
    function sheet(x:number,z:number,n:number,m:number,l:number){
      const y=levels[l], width=n*u, depth=m*u;
      const key=n*100+m;
      if(!folded.has(key)){
        const xyz:number[]=[],uv:number[]=[],ix:number[]=[];
        for(let i=0;i<=m*6;i++) {
          const dz=-depth/2+u*i/6;
          for(const s of sides){xyz.push(width/2*s,i%2?.512:0,dz);uv.push(s*n/2,i/6);}
          const j=i*2;
          if(i<m*6)ix.push(j,j+2,j+1,j+1,j+2,j+3);
        }
        const g=new THREE.BufferGeometry().setIndex(ix);
        g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
        g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
        g.computeVertexNormals();
        const facets=g.toNonIndexed();facets.computeVertexNormals();folded.set(key,facets);
      }
      b.mesh('glass',folded.get(key)!,x,y,z);
      for(let j=0;j<=m*3;j++) b.box('steel',x,y,z-depth/2+j*u/3,width,.121,.113);
      for(let j=0;j<=n;j++)b.box(cream,x-width/2+j*u,y+.019,z,.118,.128,depth);
    }
    for(const s of sides) {
      sheet(s*20.5*u,0,36,5,3);
      sheet(s*2*u,0,1,17,3);
      for(const t of sides){
        sheet(s*4*u,t*5.5*u,3,6,2);
        sheet(s*22*u,t*4*u,33,3,2);
        sheet(s*22*u,t*7*u,33,3,1);
      }
    }
  });
  b.layer('envelope',()=>{
    const glass=new THREE.PlaneGeometry(1,1);
    // Three glazed sashes per 24-foot opening. The upper ventilators
    // are modelled separately from the glazing and the vertical bars.
    const windows=new Map<number,THREE.BufferGeometry>();
    function wall(x:number,z:number,n:number,l:number,angle=0) {
      const w=u*n, low=levels[l-1], h=levels[l]-low;
      const panel=u/3;
      if(!windows.has(l)) {
        const parts:THREE.BufferGeometry[]=[];
        for(let i=-1;i<=1;i++) {
          const cx=i*panel;
          parts.push(new THREE.BoxGeometry(.091,h,.124).translate(cx-panel/2,h/2,0));
          parts.push(new THREE.BoxGeometry(.048,h-.994,.088).translate(cx,(h-.994)/2,0));
          const arch=new THREE.TorusGeometry(panel/2-.052,.061,6,16,PI);
          parts.push(arch.translate(cx,h-2.117,0));
        }
        for(const y of [.137,1.321,h-2.117,h-.839,h-.539,h-.239])
          parts.push(new THREE.BoxGeometry(u,.1,.132).translate(0,y,0));
        windows.set(l,mergeGeometries(parts));
      }
      b.group(x,low,z,angle,()=>{
        b.mesh('glass',glass,0,h/2,0).scale.set(w,h,1);
        for(let j=0;j<n;j++) b.mesh(cream,windows.get(l)!,u*(j+.5-n/2),0,0);
        b.box(blue,0,h-.096,0,w,.192,.226);
        if(l===1)b.box(blue,0,.51,0,w,1.017,.09);
      });
    }
    for(const s of sides) {
      for(const t of sides) {
        wall(s*22*u,t*rz,33,1);
        wall(s*22*u,t*5.5*u,33,2);
        wall(s*20.5*u,t*2.5*u,36,3);
        wall(s*5.5*u,t*7*u,3,2,PI/2);
        wall(s*2.5*u,t*5.5*u,6,3,PI/2);
        for(let l=1;l<4;l++)wall(s*(l===3?2:3.5)*u,t*rz,l===3?1:4,l);
      }
      for(let l=1;l<4;l++) {
        wall(s*rx,0,l===1?17:l===2?11:5,l,PI/2);
        wall(0,s*rz,3,l);
      }
      b.mesh('glass',new THREE.CircleGeometry(radius,64,0,PI),0,spring,s*rz);
      for(let i=-8;i<=8;i++) {
        const x=i*u/6,h=Math.sqrt(radius*radius-x*x);
        b.box(cream,x,spring+h/2,s*rz,.099,h,.113);
      }
      for(let i=1;i<=8;i++){
        const dy=u*i/6;
        b.box(cream,0,spring+dy,s*rz,2*Math.sqrt(radius*radius-dy*dy),.094,.109);
      }
      for(let i=-1;i<=1;i++){
        const x=i*u;
        b.box('dark',x,2.411,s*(rz+.132),5.388,4.822,.15);
        for(const t of sides)b.box(cream,x+t*2.842,2.564,s*(rz+.253),.269,5.133,.479);
        b.box(cream,x,5.056,s*(rz+.253),6.056,.244,.559);
      }
    }
  });
  b.layer('ornament',()=>{
    // The fountain in the central square and the mature Hyde Park elms
    // are represented after contemporary views of the exhibition.
    b.cyl('marble',0,.211,0,4.301,.411,4.222,64);
    b.cyl('water',0,.431,0,3.994,.067,3.994,64);
    b.torus('limestone',0,.448,0,4.09,.131);
    b.cyl('steel',0,3.78,0,.553,6.792,.074,24);
    for(const [y,r] of [[1.87,2.143],[3.869,1.535],[5.331,.938],[6.255,.519]]) {
      b.cyl('steel',0,y,0,.276,.609,r,48);
      b.cyl('water',0,y+.326,0,r,.059,r,48);
      b.torus('glass',0,y+.332,0,r,.101);
      for(let i=0;i<24;i++){
        const a=i*tau/24;
        b.ball('glass',r*sin(a),y+.216,r*cos(a),.084,.229,.084);
        if(i%2===0)b.rod(pale,[r*sin(a),y+.257,r*cos(a)],[(r+.273)*sin(a),y-1.339,(r+.273)*cos(a)],.015,6);
      }
    }
    b.ball('glass',0,7.045,0,.268,.458,.268);
    const leaf=new THREE.IcosahedronGeometry(1,1);
    for(const [x,z] of [[-5.025,-32.49],[3.815,-46.998],[4.406,41.632]]){
      b.cyl('timber',x,4.464,z,.597,8.936,.361,12);
      for(let j=0;j<19;j++){
        const a=j*2.398+z, reach=3.506+.682*sin(a*3.148);
        const point:Point=[x+reach*sin(a),11.67+j*.537,z+reach*cos(a)];
        b.rod('timber',[x,5.49+j*.168,z],point,.19-j*.004,8);
        b.mesh(j%2?0x526d39:0x758848,leaf,...point).scale.set(2.94,3.734,3.177);
      }
    }
    for(const s of sides)for(const t of sides){
      for(let i=0;i<18;i++) {
        const x=s*(2.5+i*2)*u;
        b.rod('gold',[x,spring-.541,t*2.5*u],[x,spring+4.419,t*2.5*u],.04,8);
        b.box(i%2?blue:red,x+1.341,spring+3.388,t*2.5*u,2.676,1.666,.039);
        b.box(cream,x+1.341,spring+3.388,t*2.5*u,2.677,.213,.057);
      }
      for(let i=0;i<7;i++){
        const z=t*(i+2)*u;
        const x=s*(radius+.128);
        b.box(i%2?red:blue,x,5.66,z,.055,2.449,1.769);
        b.box('gold',x,4.527,z,.081,.159,1.826);
        b.box('gold',x,6.893,z,.111,.169,2.016);
        b.ball(cream,x,5.861,z,.093,.533,.392);
        b.box('marble',s*8.796,.376,z,1.827,.757,1.762);
        b.cyl('red',s*8.796,1.408,z,.475,1.391,.538,16);
        b.cyl('limestone',s*8.796,2.129,z,.762,.179,.749,16);
        if(i%2) {
          b.cyl('bronze',s*8.796,2.891,z,.517,1.431,.281);
          b.cyl('gold',s*8.796,3.689,z,.329,.218,.526);
        } else {
          b.cyl('oak',s*8.796,2.607,z,.366,.819,.537,12);
          b.mesh(0x507140,leaf,s*8.796,3.421,z).scale.set(.841,1.132,.838);
        }
      }
    }
  });
}
