import * as THREE from 'three';
import type { Builder, Finish } from './builder';
import { createIonicTreasuryColumnGeo } from '../parthenonGeometry';
import { createScaenaColumnPair } from '../theatreGeometry';
import { carvedFigure, palmette } from '../classicalCarving';

const pi=Math.PI, turn=pi*2;
const sides=[-1,1];
const marble='marble', stone='limestone';

function ring(outer:number, inner:number, h:number, start=0, angle=turn, segments=80) {
  const sh=new THREE.Shape();
  sh.absarc(0,0,outer,start,start+angle,false);
  if(angle===turn){
    const hole=new THREE.Path();
    hole.absarc(0,0,inner,0,turn,true);
    sh.holes.push(hole);
  }else{
    sh.absarc(0,0,inner,start+angle,start,true);
    sh.closePath();
  }
  return new THREE.ExtrudeGeometry(sh,{depth:h,curveSegments:segments,bevelEnabled:false}).rotateX(-pi/2);
}

function radial(b:Builder,count:number,draw:(i:number)=>void, offset=0) {
  for(let i=0;i<count;i++) b.group(0,0,0,turn*i/count+offset,()=>draw(i));
}

// Local +Z is the front. Each fascia follows the sloping sima.
function pediment(b:Builder,w:number,height:number,depth:number,m:Finish=marble) {
  const shape=new THREE.Shape();
  shape.moveTo(-w/2,0);
  shape.lineTo(0,height);
  shape.lineTo(w/2,0);
  shape.closePath();
  b.mesh(m,new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),0,0,-depth);
  for (const [y,h,p] of [[.02,.08,.08],[.119,.095,.148],[.213,.066,.206]]) {
    for(const s of sides)b.beam(stone,[s*(w*.5+.14),y,0],[0,height+y+.034,0],h,p*2);
  }
  b.box(stone,0,.03,.048,w+.28,.166,.28);
  b.box(marble,0,-.099,.02,w+.1,.098,.21);
}

function doorway(b:Builder,w:number,h:number,m:Finish='oak') {
  b.box('dark',0,h/2,-.057,w,h,.102);
  for (const s of sides){
    b.box(m,s*w*.249,h/2,.006,w*.49,h-.053,.06);
    for(let i=0;i<4;i++){
      b.box('timber',s*w*.253,h*(i+.5)/4,.053,w*.392,h*.203,.047);
      b.box(m,s*w*.253,h*(i+.5)/4,.071,w*.32,h*.158,.051);
    }
    for(let j=0;j<2;j++) {
      b.box(marble,s*(w/2+.088+.189*j),h/2,.032,.17,h,.19+.071*j);
    }
    b.ball('bronze',s*.119,h*.447,.149,.061,.061,.064);
  }
  for(const [dy,l] of [[.08,.38],[.236,.464],[.368,.61]])b.box(marble,0,h+dy,.104,w+l*2,.157,l);
}

function pitched(b:Builder,width:number,run:number,rise:number,m:Finish) {
  const slope=Math.atan2(rise,width*.5),len=Math.hypot(width*.5,rise);
  for(const s of sides) {
    b.box(m,s*width/4,rise/2,0,len+.16,.174,run).rotation.z=-s*slope;
    const n=Math.ceil(run/.51);
    for(let i=0;i<n;i++){
      const z=run*((i+.5)/n-.5);
      b.rod(m,[0,rise+.103,z],[s*width/2,.103,z],.081,9);
    }
  }
  b.rod(m,[0,rise+.151,-run/2],[0,rise+.151,run/2],.155,12);
}

// West cell and north porch are on the lower terrace. The six korai
// stand on the south-west platform, with the two side returns at the rear.
function erechtheion(b:Builder) {
  b.view([-26,14.4,32],[-.5,4.52,0],35);
  b.detail([-13,6.12,16.9],[-8,4.75,8.15],39);
  b.plan(4.44);
  const east=createIonicTreasuryColumnGeo(6.31,.37);
  const north=createIonicTreasuryColumnGeo(7.59,.43);
  const caryatids=[carvedFigure(2.24,0),carvedFigure(2.24,3)];
  const motif=palmette(.621);
  b.layer('site',()=>{
    b.box('stone',0,-.24,0,26,.42,14);
    b.box('stone',-8.485,-.222,8.243,7.054,.441,4.087);
    b.box('stone',6.9,1.31,0,14.92,2.61,12.76);
    b.box('stone',-7.86,-.18,-9.41,13.07,.34,9.43);
    for(let i=0;i<12;i++){
      const h=2.62*(i+1)/12;
      b.box('stone',-4.92+i*.389,h/2,6.18,.389,h,1.12);
    }
  });
  for(let i=0;i<3;i++) {
    b.box(stone,0,.141+.283*i,0,24.03-i*.491,.283,12.74-i*.445);
    b.box(stone,-8.485,.122+.246*i,7.645,6.879-i*.29,.246,4.961-i*.13);
    b.box(stone,-7.91,.123+.246*i,-9.4,11.86-i*.417,.246,8.02-i*.405);
    b.box(stone,6.61,2.704+.19*i,0,11.31-i*.42,.19,12.58-i*.415);
  }
  const floor=3.179, west=.849;
  b.box('stone',4.18,1.992,0,8.35,2.312,10.76);
  // Three adjoining cult spaces, with internal openings into the west hall.
  b.box(stone,.09,6.09,0,.671,8.06,10.86);
  b.box(stone,-3.15,4.75,0,6.33,7.88,.49);
  for(const z of [-4.94,0,4.94]) b.box(stone,-6.11,4.75,z,.57,7.86,z?1.09:4.51);
  b.layer('envelope',()=>{
    for(const side of sides){
      const z=side*5.45;
      for(const [x,w] of [[2.93,11.57],[-5.125,4.54],[-10.5,1.82]]) {
        b.box(stone,x,5.144,z,w,8.59,.663);
        for(let i=0;i<13;i++)b.box(i%3===0?0xc1ac8d:0xc9b597,x,1.07+i*.639,z,w,.017,.683);
        for(const y of [1.13,3.124,3.36,9.36])b.box(marble,x,y,z,w,.165,.79);
      }
      if(side>0)b.box(stone,-8.495,7.287,z,2.243,4.319,.664);
      else b.box(stone,-8.495,8.391,z,2.24,2.1,.664);
      b.box(marble,-8.495,9.36,z,2.207,.165,.79);
    }
    for(const x of [-11.074,8.216]){
      const base=x<0?west:floor;
      for(const s of sides)b.box(stone,x,(base+9.454)/2,s*3.085,.683,9.454-base,4.147);
      b.box(marble,x,8.505,0,.68,1.897,2.084);
    }
    b.group(8.578,floor,0,pi/2,()=>doorway(b,2.03,4.39,'bronze'));
    b.group(-11.428,west,0,-pi/2,()=>doorway(b,2.021,3.151,'bronze'));
    b.box(stone,-11.074,5.851,0,.683,3.711,2.047);
    b.group(-8.495,west,-5.85,pi,()=>doorway(b,2.211,6.368,'bronze'));
    b.group(-8.495,floor,5.859,0,()=>doorway(b,1.53,1.996));
  });
  for(let i=0;i<6;i++) {
    b.mesh(marble,east,10.834,floor,(i-2.5)*2.085).rotation.y=pi/2;
    b.mesh(marble,east,-11.376,floor,(i-2.5)*2.075).rotation.y=-pi/2;
  }
  for(let i=0;i<4;i++) b.mesh(marble,north,-12.49+i*3.02,.738,-12.277);
  for (const x of [-12.49,-3.43])b.mesh(marble,north,x,.738,-9.043);
  b.box(stone,-8.485,1.88,7.543,5.926,2.07,4.209);
  for(const [y,w,d,h] of [[.856,6.281,4.78,.28],[1.098,6.07,4.54,.18],[2.872,6.08,4.55,.208],[3.082,6.24,4.696,.211]])
    b.box(marble,-8.485,y,7.543,w,h,d);
  b.layer('ornament',()=>{
    for(const [i,[x,z]] of [[-10.933,9.243],[-9.302,9.243],[-7.671,9.243],[-6.04,9.243],[-10.933,7.275],[-6.04,7.275]].entries()){
      b.box(marble,x,3.254,z,.822,.14,.822);
      b.mesh(marble,caryatids[i%2],x,3.32,z);
      b.cyl(stone,x,5.612,z,.214,.169,.341);
      b.torus(marble,x,5.704,z,.297,.061);
      b.box(marble,x,5.801,z,.748,.153,.748);
    }
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      const x=-10.85+.942*i,z=6.297+j*.917;
      b.box(0xb7a58b,x,5.867,z,.701,.065,.703);
      b.box(stone,x,5.835,z,.533,.044,.541);
      b.cyl(marble,x,5.811,z,.097,.046,.169,12);
    }
    for(const [x,z] of [[-8.482,9.852],[-11.594,7.618],[-5.354,7.618]]){
      b.group(x,6.039,z,z>9?0:x< -10?-pi/2:pi/2,()=>{
        const n=z>9?42:30;
        for(let i=0;i<n;i++)b.ball(marble,(i-(n-1)/2)*.146,0,.026,.057,.071,.04);
        for(const y of [-.079,.077])b.box(stone,0,y,.029,n*.146,.028,.083);
      });
    }
    for(let i=0;i<5;i++){
      const z=(i-2)*2.075;
      b.box('dark',-11.449,5.941,z,.041,2.983,1.09);
      for(const s of [-1,0,1])b.box('bronze',-11.476,5.941,z+s*.294,.051,2.967,.038);
      for(let j=0;j<5;j++)b.box('bronze',-11.479,4.951+j*.495,z,.05,.034,1.091);
      b.box(marble,-11.528,4.438,z,.194,.154,1.34);
      b.box(marble,-11.53,7.469,z,.23,.166,1.449);
    }
  });
  b.layer('roof',()=>{
    for(const [x,z,y,w,d] of [[0,0,9.462,23.81,11.78],[-7.92,-9.13,8.306,10.59,7.94],[-8.477,7.56,5.859,6.23,4.57]]) {
      const t=y<7?.571:1;
      b.box(marble,x,y+.188*t,z,w,.389*t,d);
      b.box('slate',x,y+.56*t,z,w+.096,.346*t,d+.101);
      b.box(marble,x,y+.829*t,z,w+.463,.194*t,d+.466);
      b.box(stone,x,y+.986*t,z,w+.655,.134*t,d+.651);
      for(const sign of sides)for(let i=0;i<Math.floor(w/.34);i++)
        b.box(marble,x-w/2+.21+i*.34,y+.724*t,z+sign*(d/2+.13),.139,.148*t,.197);
    }
    b.group(0,10.524,0,pi/2,()=>pitched(b,12.287,24.08,1.978,stone));
    for(const sign of sides)b.group(sign*12.01,10.501,0,sign*pi/2,()=>{
      pediment(b,12.287,1.978,.568);
      b.mesh(marble,motif,0,2.249,0);
    });
    b.group(-7.92,9.365,-9.133,0,()=>pitched(b,11.27,8.437,1.479,stone));
    b.group(-7.92,9.334,-13.364,pi,()=>pediment(b,11.217,1.481,.57));
  });
}

// Frommel, appendix I, pp. 159–160. The colonnade is 8.10 m across at the
// frieze, the cella 5.80 m across outside and 4.56 m on the inside.
function tempietto(b:Builder){
  b.view([11.56,6.47,20.584],[0,5.669,0],39);
  b.detail([5.18,3.051,8.739],[0,4.21,.43],49);
  b.plan(2.128);
  const bay=turn/16, floor=1.12, architrave=4.69;
  b.layer('site',()=>{
    for(let i=0;i<5;i++)b.cyl(stone,0,.112+i*.224,0,5.56-i*.315,.224,5.56-i*.315,160);
    for(const r of [1.01,1.103,1.171,1.936,2.01,3.786,4.18])b.torus('red',0,1.116,0,r,.028);
    radial(b,32,()=>b.box('red',0,1.122,1.55,.028,.007,.77));
    b.cyl('bronze',0,1.137,0,.339,.033);
  });
  const panels=ring(2.9,2.28,3.571,-pi/2+bay*.5,turn-bay,128);
  b.mesh(stone,panels,0,floor,0);
  b.mesh(stone,ring(2.9,2.28,.884,-pi/2-bay*.5,bay,12),0,3.808,0);
  b.mesh(marble,ring(2.94,2.28,.29,-pi/2+bay*.5,turn-bay),0,floor,0);
  const capital=new THREE.LatheGeometry([[.16,0],[.174,.012],[.173,.038],[.194,.056],[.211,.117],[.238,.131]]
    .map(([r,y])=>new THREE.Vector2(r,y)),40);
  radial(b,16,()=>{
    b.box(stone,0,1.163,3.86,.565,.086,.565);
    b.torus(marble,0,1.239,3.86,.226,.041);
    b.cyl(marble,0,1.287,3.86,.23,.144,.207);
    b.torus(marble,0,1.324,3.86,.212,.026);
    b.cyl(0x92887c,0,2.905,3.86,.209,3.091,.161,44);
    b.mesh(stone,capital,0,4.45,3.86);
    b.box(stone,0,4.635,3.86,.492,.11,.492);
    b.box(marble,0,2.905,2.902,.208,3.081,.149);
    for(const y of [1.278,4.565])b.box(marble,0,y,2.904,.302,.235,.213);
  },bay/2);
  b.layer('envelope',()=>{
    b.group(0,floor,2.84,0,()=>doorway(b,1.108,2.63,'bronze'));
    b.mesh(stone,ring(2.876,2.28,2.73),0,5.494,0);
    radial(b,16,i=>{
      if(i){
        const aperture=i%4===0;
        const w=aperture?.69:.594;
        b.box(aperture?'glass':0x997e66,0,2.916,2.9,w,1.611,.023);
        for(const s of sides)b.box(marble,s*(w/2+.033),2.916,2.917,.066,1.673,.094);
        b.box(marble,0,2.058,2.93,w+.2,.118,.147);
        if(!aperture) {
          b.dome(0x997e66,0,3.709,2.905,w/2,w/2,.017);
          b.arch(marble,0,3.71,2.92,w/2,.066,.094);
        } else {
          b.box(marble,0,3.805,2.931,w+.227,.162,.169);
          for (const x of [-.169,0,.169])b.box('bronze',x,2.91,2.93,.017,1.61,.024);
          for (const y of [2.41,2.72,3.03,3.34])b.box('bronze',0,y,2.93,.698,.016,.024);
        }
      }
      const inset:Finish=i%2?'glass':0x9b876e;
      b.box(inset,0,6.921,2.875,.54,1.264,.021);
      b.dome(inset,0,7.551,2.875,.27,.273,.015);
      b.arch(marble,0,7.551,2.883,.27,.048,.095);
      for(const s of sides)b.box(marble,s*.292,6.921,2.883,.047,1.266,.095);
      b.box(marble,0,6.237,2.888,.753,.127,.147);
    });
  });
  b.layer('ornament',()=>{
    for(const [dy,h,r] of [[0,.178,4.051],[.178,.062,4.096],[.24,.311,4.053],[.551,.046,4.138],[.597,.102,4.212],[.699,.096,4.276],[.795,.045,4.303]])
      b.mesh(stone,ring(r,2.276,h),0,architrave+dy,0);
    radial(b,48,i=>{
      for(const x of [-.081,0,.081])b.box(marble,x,5.084,4.064,.05,.308,.061);
      b.box(marble,0,5.257,4.069,.222,.044,.078);
      b.box(marble,0,4.923,4.079,.229,.043,.066);
      for(let j=0;j<6;j++)b.cyl(stone,(j-2.5)*.032,4.885,4.094,.012,.034,.008,6);
      if(i%3===0)b.box(marble,0,5.974,3.91,.236,.708,.239);
      for(const x of i%3===0?[]:[-.127,.127]) {
        b.cyl(stone,x,5.965,3.888,.078,.412,.037,14);
        b.ball(stone,x,5.892,3.888,.092,.128,.092);
        b.cyl(stone,x,6.192,3.888,.043,.078,.078,14);
        b.box(marble,x,6.259,3.888,.14,.074,.147);
        b.box(marble,x,5.732,3.888,.157,.086,.157);
      }
    },bay/2);
    for(const [r,h,y] of [[4.093,.16,5.531],[4.041,.068,5.691],[4.052,.119,6.275],[4.1,.051,6.395]])
      b.mesh(marble,ring(r,3.711,h),0,y,0);
    const guard=carvedFigure(1.256,2);
    b.mesh(marble,guard,0,2.237,-1.685);
    b.box('red',0,1.674,-1.581,1.668,1.116,.746);
    b.box(marble,0,2.225,-1.581,1.825,.135,.863);
  });
  b.layer('roof',()=>{
    for(const [y,h,r] of [[7.978,.094,2.973],[8.072,.097,3.073],[8.169,.145,3.151],[8.314,.06,3.034]])
      b.mesh(stone,ring(r,2.279,h),0,y,0);
    b.dome('lead',0,8.367,0,2.871,2.417);
    b.dome('plaster',0,8.254,0,2.277,2.387);
    const rib=new THREE.CatmullRomCurve3(Array.from({length:24},(_,i)=>{
      const a=i/23*1.471;
      return new THREE.Vector3(0,8.367+2.429*Math.sin(a),2.888*Math.cos(a));
    }));
    const rolled=new THREE.TubeGeometry(rib,24,.024,6);
    radial(b,32,()=>b.mesh('lead',rolled));
    for(const [y,r,h] of [[10.775,.431,.175],[10.939,.316,.171],[11.096,.195,.2]])b.cyl(stone,0,y,0,r,h);
    b.ball('gold',0,11.347,0,.223,.223,.223);
    b.cyl('bronze',0,11.985,0,.044,.981);
    b.box('bronze',0,12.124,0,.656,.077,.081);
  });
}

// The central hall and the four porches are connected by genuine door
// openings. The corner suites follow the plan in Palladio's four books.
function rotonda(b:Builder){
  b.view([38,19.5,50],[0,6.12,0],34);
  b.detail([6.7,6.24,29.3],[0,7.371,14],46);
  b.plan(4.627);
  const half=12.271, floor=3.526;
  const ionic=createIonicTreasuryColumnGeo(6.875,.423);
  const figures=[0,1,2].map(p=>carvedFigure(1.812,p));
  const tread=7.21/17;
  b.layer('site',()=>{
    b.box('grass',0,-.183,0,55,.348,55);
    b.box('paving',0,.025,0,27.7,.063,27.7);
    radial(b,4,()=>b.box('paving',0,.022,20.073,14.379,.095,14.878));
  });
  b.box(stone,0,1.767,0,24.558,3.535,24.558);
  b.box(marble,0,floor-.011,0,24.968,.139,24.968);
  b.cyl('red',0,floor+.068,0,5.226,.042,5.226,96);
  b.cyl(stone,0,floor+.097,0,4.939,.027,4.939,96);
  for (const r of [1.32,1.46,4.63])b.torus('red',0,floor+.117,0,r,.051);
  // Four disjoint wall quadrants leave the principal axes open to the hall.
  const quadrant=ring(5.88,5.318,8.48,.207,pi/2-.414,36);
  radial(b,4,i=>{
    b.mesh('plaster',quadrant,0,floor,0);
    b.mesh('plaster',ring(5.88,5.318,4.355,-.207,.414,12),0,floor+4.125,0);
    for(const s of sides) {
      // Corridor and adjoining room doorways.
      for(const [z,d] of [[6.309,1.596],[10.45,3.142]])
        b.box('plaster',s*1.225,7.634,z,.348,8.21,d);
      b.box('plaster',s*1.225,9.135,8.013,.35,5.183,1.79);
      if(i%2===0) {
        b.box('plaster',s*7.713,7.634,6.231,8.882,8.21,.343);
        b.box('plaster',s*6.324,7.634,3.825,.348,8.21,4.83);
      }
    }
    b.box(stone,0,1.775,14.574,12.455,3.552,4.788);
    b.box(marble,0,3.502,14.602,12.816,.191,5.006);
    for(let j=0;j<17;j++){
      const y=.088+(17-j)*(floor-.031)/17;
      b.box(stone,0,y/2,16.963+tread*(j+.5),11.369,y,tread+.009);
      b.box(marble,0,y,16.969+tread*(j+.5),11.387,.038,tread+.061);
    }
    for(const s of sides){
      const curb=new THREE.Shape();
      curb.moveTo(16.832,0);curb.lineTo(24.437,0);
      curb.lineTo(24.437,.942);curb.lineTo(16.832,4.478);
      curb.closePath();
      const curbGeo=new THREE.ExtrudeGeometry(curb,{depth:.582,bevelEnabled:false});
      curbGeo.rotateY(-pi/2).translate(.291,0,0);
      b.mesh(stone,curbGeo,s*5.96,0,0);
      b.beam(marble,[s*5.96,4.454,16.83],[s*5.96,.965,24.451],.15,.728);
      b.box(stone,s*5.961,.807,24.232,.936,1.61,.91);
      b.box(marble,s*5.961,1.656,24.232,1.065,.149,1.046);
    }
    for(let j=0;j<6;j++)b.mesh(marble,ionic,(j-2.5)*2.258,3.57,16.331);
    for(const s of sides){
      b.group(5.69*s,0,14.314,pi/2,()=>{
        b.arch('plaster',0,8.353,0,1.487,.375,.764,1.548);
        for(const z of [-1.679,1.679])b.box(stone,z,6.029,0,.389,4.916,.762);
        b.box('plaster',0,10.288,0,4.276,.496,.782);
      });
    }
  });
  b.layer('envelope',()=>{
    radial(b,4,i=>{
      for(const s of sides)b.box('plaster',s*6.612,7.925,12.061,11.38,8.741,.534);
      b.box('plaster',0,10.2,12.061,1.863,4.32,.55);
      b.group(0,floor,12.355,0,()=>doorway(b,1.884,4.546));
      for(const [y,h,off] of [[.361,.421,.247],[3.277,.241,.278],[3.621,.135,.297],
        [10.277,.137,.164],[10.505,.309,.252],[10.772,.209,.437],[12.245,.145,.358],[12.418,.215,.49]]){
        b.box(stone,0,y,half,2*half+off*2,h,off*2);
      }
      for(const s of sides)for(const x of (i%2===0?[3.48,7.21,10.5]:[3.56,8.815])){
        for(const [y,w,h] of [[1.82,.956,1.162],[6.879,1.421,3.314],[11.552,.861,1.048]]){
          b.box('dark',s*x,y,12.342,w,h,.067);
          b.box('glass',s*x,y,12.382,w*.91,h*.914,.032);
          b.box('timber',s*x,y,12.414,.066,h,.063);
          for(const j of sides)b.box(stone,s*x+j*(w+.136)/2,y,12.413,.134,h+.142,.239);
          for(const j of sides)b.box(stone,s*x,y+j*(h+.139)/2,12.43,w+.41,.14,.29);
          if(h>2){
            for(const yy of [-.913,0,.913])b.box('timber',s*x,y+yy,12.424,w,.062,.047);
            b.box(marble,s*x,y+h/2+.189,12.489,w+.56,.147,.372);
          }
        }
      }
      for(const [y,h,w,d] of [[10.543,.229,12.183,4.877],[10.795,.266,12.398,5.008],
        [10.998,.137,12.594,5.163],[11.129,.134,12.838,5.241]])b.box(marble,0,y,14.622,w,h,d);
    });
  });
  b.layer('ornament',()=>{
    radial(b,4,()=>{
      for(const s of sides)b.mesh(marble,figures[s+1],s*5.961,1.75,24.232);
      for(const x of [-6.134,0,6.134]) {
        const y= x===0?13.739:11.458;
        b.box(stone,x,y,16.572,.783,.561,.759);
        b.mesh(marble,figures[x===0?1:x>0?0:2],x,y+.264,16.572);
      }
      for(let j=-17;j<=17;j++)b.box(stone,j*.352,10.955,17.209,.156,.114,.135);
      b.box('plaster',0,10.736,17.152,8.029,.302,.058);
      b.box(stone,7.035,13.821,6.035,.609,2.192,.657);
      b.box(marble,7.035,14.91,6.035,.817,.151,.849);
      b.box(0x926857,7.035,15.024,6.035,.633,.096,.691);
    },0);
    radial(b,16,()=>{
      b.box(stone,0,8.661,5.227,.374,6.861,.21);
      b.box(marble,0,12.078,5.185,.514,.293,.311);
    },pi/16);
    for(const y of [8.44,8.66,11.941,12.24])b.mesh(marble,ring(5.653,5.074,.133),0,y,0);
  });
  b.layer('roof',()=>{
    radial(b,4,()=>{
      b.group(0,11.229,17.172,0,()=>pediment(b,12.648,2.232,.311,'plaster'));
      b.group(0,11.382,14.637,0,()=>pitched(b,12.72,4.803,2.231,'terracotta'));
      const roof=new THREE.BufferGeometry();
      roof.setAttribute('position',new THREE.Float32BufferAttribute([
        -12.906,12.495,12.906,12.906,12.495,12.906,3.94,14.786,3.94,-3.94,14.786,3.94],3));
      roof.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,5,0,3.5,2,1.5,2],2));
      roof.setIndex([0,1,2,0,2,3]);roof.computeVertexNormals();
      b.mesh('terracotta',roof);
      for(let j=-28;j<=28;j++){
        const x=j*.445,z=Math.max(3.94,Math.abs(x),Math.sqrt(Math.max(0,5.94**2-x*x)));
        b.rod(0xa6623f,[x,12.54,12.906],[x,12.54+(12.906-z)*.255,z],.042,7);
      }
      b.rod(stone,[12.906,12.574,12.906],[4.19,14.821,4.19],.102,10);
    });
    b.mesh('plaster',ring(5.942,5.235,2.71),0,11.984,0);
    b.mesh(marble,ring(6.056,5.217,.241),0,14.467,0);
    b.dome('lead',0,14.689,0,5.918,2.788);
    b.dome('plaster',0,14.535,0,5.233,2.695);
    b.cyl('lead',0,17.439,0,.906,.303,.725,48);
    b.cyl('glass',0,17.62,0,.622,.219,.622,48);
    b.dome('lead',0,17.711,0,.817,.266);
  });
}

// A groin vault is the envelope of two perpendicular half barrels. Each
// quadrant has separate vertices on the diagonal joint for the sharp arris.
function crossVault(half:number,rise:number){
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  const div=28;
  for(let f=0;f<4;f++){
    const angle=f*pi/2;
    for(let i=0;i<=div;i++){
      const a=i/div*pi/2, z=half*Math.sin(a);
      for(let j=0;j<=div;j++){
        const x=z*(2*j/div-1),k=pos.length/3;
        const y=rise*Math.sqrt(Math.max(0,1-(x/half)**2));
        pos.push(x*Math.cos(angle)+z*Math.sin(angle),y,z*Math.cos(angle)-x*Math.sin(angle));
        uv.push(x/4,z/4);
        if(i&&j)idx.push(k-div-2,k-1,k,k,k-div-1,k-div-2);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  return geo;
}

function bastionWindow(b:Builder,w:number,h:number,m:Finish='stone'){
  b.arch(m,0,h,0,w*.5,.255,.425);
  for(const s of sides)b.box(m,s*(w*.5+.116),h*.5,0,.225,h,.423);
  b.box(m,0,0,0,w+.951,.257,.563);
  for(const s of [-1,0,1]){
    const len=h+Math.sqrt(1-(s*.5)**2)*w*.5;
    b.box('bronze',s*w*.25,len*.5,.086,.061,len,.084);
  }
  for(let i=0;i<5;i++)b.box('bronze',0,(i+1)*h/5,.089,w,.069,.083);
}

function maxentius(b:Builder) {
  b.view([88,48,104],[1.45,14.682,0],39);
  b.detail([35.65,5,3.8],[-11,16.664,0],69);
  b.plan(4.135);
  const pierX=[-39,-13,13,39];
  const order=createScaenaColumnPair(18.731,1.005);
  const porchOrder=createScaenaColumnPair(14.215,.823);
  const aisle=11.412;
  const nave=crossVault(13,11.603);
  const roundel=ring(9.61,8.589,16.76,pi/2,pi);
  const emperor=carvedFigure(9.78,1);
  const archWall=new THREE.Shape();
  archWall.moveTo(-13,0);archWall.lineTo(13,0);archWall.lineTo(13,26.31);
  archWall.lineTo(-13,26.31);archWall.closePath();
  const aperture=new THREE.Shape();
  aperture.moveTo(-1.79,0);aperture.lineTo(-1.79,5.691);
  aperture.absarc(0,5.691,1.79,pi,0,true);
  aperture.lineTo(1.79,0);aperture.closePath();
  const windowPane=new THREE.ShapeGeometry(aperture,18);
  for(const j of [-1,0,1])for(const y of [2.192,12.985]){
    const hole=new THREE.Path(aperture.getPoints(20).map(p=>p.add(new THREE.Vector2(j*6.326,y))));
    archWall.holes.push(hole);
  }
  const wall=new THREE.ExtrudeGeometry(archWall,{depth:1.658,bevelEnabled:false}).translate(0,0,-.829);
  b.layer('site',()=>{
    b.box('stone',0,-.214,-.7,95,.396,66);
    b.box(stone,1,.092,0,84,.173,63.014);
    b.box(stone,0,.084,33.184,21.448,.314,3.609);
    for(let i=-6;i<=6;i++)for(let j=-4;j<=4;j++){
      const x=i*6,z=j*6;
      b.box((i+j)%2===0?'red':'green',x,.199,z,5.816,.031,5.816);
      b.box(stone,x,.229,z,5.337,.039,5.337);
      if((i+j)%2===0)b.cyl('red',x,.251,z,2.127,.025,2.127,56);
      else b.box('green',x,.255,z,3.191,.019,3.191,pi/4);
    }
    for(let i=0;i<7;i++)b.box(stone,0,.079-i*.16,34.93+i*.436,22.2+i*.19,.321,.448);
  });
  // Four great buttresses on either side, with passage arches between
  // adjacent transverse barrel-vaulted rooms.
  for(const x of pierX)for(const s of sides) {
    b.group(x,0,s*21.703,pi/2,()=>{
      for(const side of sides) {
        b.box('brick',side*6.294,6.1,0,5.42,12.2,3.229);
        for(const y of [.603,1.02,7.994,11.948,14.486])b.box(stone,side*6.294,y,0,5.53,.268,3.606);
        for(const edge of sides){
          const x=side*6.294,z=edge*1.632;
          b.box(marble,x,4.608,z,4.824,6.655,.113);
          b.box('red',x,4.608,z+edge*.062,4.195,6.128,.104);
          b.box(stone,x,4.608,z+edge*.132,3.902,5.815,.088);
          for(const j of sides)b.box(marble,x+j*2.502,4.631,z+edge*.137,.365,6.86,.307);
        }
      }
      b.arch('brick',0,8.042,0,3.58,1.173,3.246);
      b.arch(marble,0,8.042,0,3.53,.357,3.719);
      const haunch=new THREE.Shape();
      haunch.moveTo(-4.84,8.09);haunch.lineTo(-4.632,8.09);
      haunch.absarc(0,8.09,4.632,pi,0,true);
      haunch.lineTo(4.84,8.09);haunch.lineTo(4.84,12.904);
      haunch.lineTo(-4.84,12.904);haunch.closePath();
      b.mesh('brick',new THREE.ExtrudeGeometry(haunch,{depth:3.217,curveSegments:18,bevelEnabled:false}),0,0,-1.608);
      b.box('brick',0,13.16,0,17.984,2.963,3.229);
      b.box(stone,0,14.729,0,18.271,.642,3.787);
      b.box('brick',0,20.247,0,17.978,10.64,3.17);
    });
    const pos=s*11.54;
    for (const [y,w,h] of [[.432,3.983,.34],[1.713,3.298,.136],[2.102,3.83,.098]])
      b.box(stone,x,y,pos,w,h,w);
    b.box(stone,x,1.041,pos,3.211,1.592,3.17);
    b.box(marble,x,1.959,pos,3.62,.35,3.54);
    b.mesh('red',order.shaftGeo,x,2.127,pos);
    b.mesh(marble,order.whiteTrimGeo,x,2.127,pos);
    for(const [y,w,h] of [[21.16,3.851,.617],[21.743,4.282,.537],[22.273,4.968,.467],[22.842,5.24,.751]])
      b.box(marble,x,y,pos,w,h,w);
    b.box('brick',x,18.432,s*14.194,3.454,7.287,3.385);
  }
  for (const [x,z,rot] of [[-39.4,0,-pi/2],[0,-30.438,pi]]){
    b.group(x,0,z,rot,()=>{
      b.mesh('brick',roundel.clone().rotateY(pi/2),0,.117,0);
      b.cyl(stone,0,.134,0,9.37,.266,9.37,64);
      b.layer('roof',()=>{
        b.mesh('plaster',new THREE.SphereGeometry(8.69,52,22,0,pi,0,pi/2),0,16.817,0);
        b.mesh('lead',new THREE.SphereGeometry(9.59,52,22,0,pi,0,pi/2),0,16.919,0);
        b.arch(stone,0,16.861,0,8.54,.63,1.293);
      });
      b.layer('ornament',()=>{
        for(let i=-3;i<=3;i++)b.group(0,0,0,i*pi/8,()=>{
          b.box(marble,0,9.327,8.442,1.021,13.851,.388);
          b.box(stone,0,16.19,8.317,1.473,.786,.648);
        });
      });
    });
  }
  b.layer('ornament',()=>{
    b.box('red',-42.425,1.651,0,6.22,2.902,6.916);
    b.box(marble,-42.425,3.185,0,6.633,.391,7.442);
    b.mesh(marble,emperor,-42.425,3.38,0).rotation.y=pi/2;
  });
  b.layer('envelope',()=>{
    for(const x of [-26,0,26])for(const s of sides) {
      const wallZ=s*30.42;
      if(x!==0) {
        b.mesh('brick',wall,x,0,wallZ);
        b.group(x,0,wallZ,s<0?pi:0,()=>{
          for(const j of [-1,0,1])for(const y of [2.192,12.985]){
            b.mesh('glass',windowPane,j*6.326,y,0);
            b.group(j*6.326,y,.887,0,()=>bastionWindow(b,3.581,5.691));
            b.group(j*6.326,y,-.883,pi,()=>bastionWindow(b,3.581,5.691,marble));
          }
          for (const [y,h,p] of [[.593,.712,.461],[1.068,.235,.632],[11.051,.146,.436],[11.333,.376,.523],
            [11.649,.216,.665],[21.866,.271,.494],[25.934,.319,.537],[26.36,.611,.671],[26.801,.237,.99]]){
            b.box(stone,0,y,0,26.473,h,1.673+p);
          }
          for (const j of [-1,0,1])b.arch('brick',j*6.326,18.676,.8,2.079,.311,.394);
          for(const x of [-9.61,-3.162,3.162,9.61]) {
            b.box('brick',x,13.201,.878,.923,24.976,.529);
            for(const y of [1.32,11.37,21.88,25.79])b.box(stone,x,y,1.019,1.206,.472,.768);
          }
        });
      }else if(s<0){
        for(const t of sides)b.box('brick',t*10.907,13.124,wallZ,4.764,25.89,1.819);
      }else{
        for(const j of [-1,1]){
          b.box('brick',j*10.254,13.125,wallZ,5.66,25.89,1.819);
          b.box('brick',j*2.519,7.17,wallZ,1.637,14.244,1.819);
        }
        b.box('brick',0,19.771,wallZ,15.419,12.79,1.819);
        b.arch(stone,0,14.19,wallZ,7.93,.649,2.211);
        for(let j=0;j<4;j++) {
          const px=(j-1.5)*5.143;
          b.mesh('red',porchOrder.shaftGeo,px,.223,33.477);
          b.mesh(marble,porchOrder.whiteTrimGeo,px,.223,33.477);
          b.box(stone,px,14.471,33.477,2.46,.294,2.437);
        }
        b.box(stone,0,15.163,32.481,19.574,1.18,5.097);
        b.group(0,15.802,35.051,0,()=>pediment(b,20.07,3.791,4.104));
      }
      if(x===0){
        for(const [y,h,p] of [[25.934,.319,.537],[26.36,.611,.671],[26.801,.237,.99]]){
          b.box(stone,0,y,wallZ,26.215,h,1.673+p);
        }
      }
      for(const side of sides)b.box('brick',x+side*12.193,13.129,wallZ,2.427,26.112,2.633);
    }
    for(const end of sides)for(const side of sides)b.group(40.627*end,0,21.703*side,end*pi/2,()=>{
      for(const [y,h,w] of [[15.226,.236,.297],[24.969,.448,.46],[25.351,.301,.671],[25.648,.307,.898]])
        b.box(stone,0,y,0,18.742,h,w);
      for(const j of [-2,-1,0,1,2]){
        b.box('brick',4.298*j,20.145,.048,.604,9.094,.361);
        for(const y of [15.614,24.529])b.box(stone,4.298*j,y,.102,.909,.512,.441);
      }
    });
    // East vestibule. The west end opens into the Constantinian apse.
    for(const j of [-2,-1,0,1,2]) {
      const z=j*5.844;
      b.group(41.643,0,z,pi/2,()=>{
        b.arch('brick',0,9.478,0,2.079,.934,5.156);
        for(const s of sides)b.box('brick',s*2.51,4.743,0,.891,9.486,5.156);
      });
    }
    b.box('brick',41.52,17.732,0,5.134,12.104,27.133);
    for(const [y,h,w] of [[12.68,.385,.801],
      [18.239,.454,.769],[23.298,.713,.912]])b.box(stone,44.138,y,0,w,h,27.342);
    for(const z of [-14.61,-8.772,-2.924,2.924,8.772,14.61]) {
      b.box('brick',44.251,11.861,z,1.072,23.481,1.508);
      for(const y of [.63,1.02,9.459,12.751,22.966])b.box(stone,44.358,y,z,1.307,.406,1.781);
    }
    for(const j of [-2,-1,0,1,2]) {
      b.group(44.237,0,j*5.844,pi/2,()=>b.arch(stone,0,9.478,0,2.087,.359,.471));
    }
    for(const s of sides)b.box('brick',-39.806,11.514,s*11.27,2.015,22.562,5.471);
  });
  b.layer('roof',()=>{
    const octagon=ring(1.194,.879,.203,pi/8,turn,4);
    for(const x of [-26,0,26]) {
      b.mesh('plaster',nave,x,23.104,0);
      b.mesh('lead',nave,x,23.629,0);
      for(const s of sides) {
        const z=s*21.59;
        b.arch('brick',x,14.733,z,aisle,1.263,18.15);
        b.arch('plaster',x,14.733,z,aisle-.144,.158,18.074);
        b.arch(marble,x,14.734,s*12.584,aisle-.347,.691,.657);
        b.box('brick',x,24.644,s*13.421,26,2.668,.721);
        b.group(x,25.663,s*13.424,s>0?0:pi,()=>{
          b.arch('brick',0,0,0,10.891,2.133,1.476,8.358);
          b.arch(stone,0,0,0,10.679,.452,1.641,8.138);
          for(let j=-5;j<=5;j++) {
            const h=8.166*Math.sqrt(1-(j/5.595)**2);
            b.box('glass',j*1.918,h/2,0,1.875,h,.124);
            b.box('stone',j*1.918,h/2,.116,.148,h,.272);
          }
          b.box(stone,0,2.324,0,20.536,.186,.498);
          b.box(stone,0,5.428,0,15.936,.186,.498);
        });
        // Seven courses of octagonal coffers on each side barrel. Flat
        // setbacks in the intrados produce a second shadowed inner bead.
        for(let i=0;i<13;i++){
          const a=(i+.5)*pi/13;
          for(let j=-3;j<=3;j++){
            const dz=z+j*2.446;
            const tx=x+11.192*Math.cos(a), ty=14.733+11.192*Math.sin(a);
            const trim=b.mesh(stone,octagon,tx,ty,dz);
            trim.rotation.z=a+pi/2;
            const bed=b.cyl(0xb1946e,x+11.237*Math.cos(a),14.733+11.237*Math.sin(a),dz,.976,.104,.976,8);
            bed.rotation.z=a+pi/2;
          }
        }
      }
    }
    for(const x of pierX) {
      b.group(x,23.117,0,pi/2,()=>{
        b.arch(stone,0,0,0,12.338,.746,1.036,10.848);
        if(Math.abs(x)>35){
          b.arch('brick',0,0,0,11.7,1.572,1.54,10.312);
          for(let i=-6;i<=6;i++){
            const h=10.4*Math.sqrt(1-(i/6.589)**2);
            b.box('glass',1.792*i,h*.5,0,1.773,h,.141);
            b.box(stone,1.792*i,h*.5,.126,.172,h,.277);
          }
        }
      });
    }
  });
}

export const classical: Record<string,(b:Builder)=>void> = {erecteion:erechtheion,tempietto,'villa-rotonda':rotonda,majencio:maxentius};
