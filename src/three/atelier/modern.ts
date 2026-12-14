import * as THREE from 'three';
import type { Builder, Finish } from './builder';
const { PI,cos,sin }=Math;
const both=[-1,1];
const white:Finish=0xf8f5e9, sand:Finish=0xe9c999;
function curve(b:Builder,m:Finish,x:number,y:number,z:number,r:number,start:number,len:number,h:number,t=.17){
  const n=Math.max(10,Math.ceil(Math.abs(len)*r*3));
  for(let i=0;i<n;++i){
    const a=start+len*(i+.5)/n;
    b.box(m,x+r*sin(a),y,z+r*cos(a),Math.abs(len)*r/n+.005,h,t,a);
  }
}
function windows(b:Builder,x:number,y:number,z:number,w:number,h:number,n:number,ry=0,m:Finish='iron',cross=true) {
  b.group(x,y,z,ry,()=>{
    b.box('glass',0,0,0,w,h,.025);
    for(let i=0;i<=n;i++)b.box(m,(i/n-.5)*w,0,0,.053,h+.04,.091);
    for(const s of both)b.box(m,0,s*h/2,0,w,.056,.091);
    if(cross)b.box(m,0,h*.224,0,w,.039,.08);
  });
}
function stairs(b:Builder,x:number,y:number,z:number,count:number,w:number,d:number,h:number,m:Finish){
  for(let i=0;i<count;i++) b.box(m,x,y+(i+1)*h/2,z-i*d,w,(i+1)*h,d+.005);
}
function panel(b:Builder,m:Finish,x:number,z:number,w:number,d:number,lo:number,hi:number) {
  b.box(m,x,(hi+lo)/2,z,w,hi-lo,d);
}
function grass(b:Builder,w:number,d:number) { b.layer('site',()=>b.box('grass',0,-.17,0,w,.33,d)); }
function chair(b:Builder,x:number,y:number,z:number){
  b.group(x,y,z,-.11,()=>{
    for (const s of both) {
      b.rod('steel',[s*.34,0,.36],[s*.34,.41,-.36],.021);
      b.rod('steel',[s*.34,0,-.41],[s*.34,.4,.32],.022);
      b.rod('steel',[s*.34,.33,-.28],[s*.34,.78,-.46],.021);
    }
    for(let i=-2;i<=2;++i)for(let j=0;j<4;j++) {
      b.box('marble',i*.151,.414-.012*j,.254-.149*j,.149,.111,.147);
      b.box('marble',i*.151,.405+j*.111,-.254-j*.046,.149,.112,.104).rotation.x=-.38;
    }
  });
}

function barcelona(b:Builder) {
  b.plan(2.42);b.view([29,12,39],[0,1.63,0],41);b.detail([1.62,2.96,6.52],[10,2.87,-1],70);
  const u=1.09;
  const pool=(i:number,j:number)=>i<20&&i>0&&j>=5&&j<14 || i>=46&&i<51&&j>0&&j<8;
  b.layer('site',()=>{
    b.box('limestone',0,.53,0,52*u,1.06,15*u);
    for(let i=0;i<52;i++)for(let j=0;j<15;j++){
      const x=(i-25.5)*u,z=(j-7)*u;
      b.box(pool(i,j)?'green':'limestone',x,pool(i,j)?1.061:1.18,z,u-.008,pool(i,j)?.013:.24,u-.008);
    }
    b.box('water',-16*u,1.214,2*u,u*19,.014,9*u);
    b.box('water',22.5*u,1.234,-3*u,u*5,.014,7*u);
    stairs(b,-3,0,11.02,8,7.11,.381,1.30/8,'limestone');
  });
  const panels=(m:Finish,x:number,z:number,w:number,n:number,ay=0)=>{
    b.group(x,1.3,z,ay,()=>{
      for(let j=0;j<2;j++)for(let i=0;i<n;i++) b.box(m,(i+.5-n/2)*w/n,.759+1.515*j,0,w/n-.007,1.51,.192);
    });
  };
  b.layer('envelope',()=>{
    panels('limestone',-17,-3.3,21.13,18);panels('limestone',-27.7,1.82,10.36,9,PI/2);
    panels('limestone',-25,7,5.56,5);panels('limestone',-22,-7.16,11,10);
    panels('green',23.55,-7.13,8.48,7);panels('green',27.66,-3.29,7.67,7,PI/2);
    panels('green',19,.58,17.4,16);
    panels(0xba7b34,10.2,-1.96,5.78,4);panels('green',1.2,3.54,8.9,8);
    windows(b,15.2,2.815,-6.14,12.81,3.03,7,0,'steel',false);
    windows(b,19.1,2.815,-3.62,5.22,3.03,5,PI/2,'steel',false);
    windows(b,15.12,2.815,3.76,9.33,3.03,5,0,'steel',false);
    for(const s of both) windows(b,5.43+s*.46,2.815,-2.36,6.97,3.03,6,PI/2,'steel',false);
    windows(b,-19.45,2.815,-3.82,7,3.03,5);
  });
  for (const z of [-4.62,2.44])for (const x of [2.4,8.36,14.32,20.28]){
    for (const a of [0,PI/2]) b.group(x,1.3,z,a,()=>{
      b.box('steel',0,1.52,0,.205,3.04,.031);
      for(const s of both)b.box('steel',s*.095,1.52,0,.024,3.04,.064);
    });
  }
  b.layer('roof',()=>{
    b.box(white,11.34,4.455,-1.09,24.34,.25,11.44);
    b.box(white,-21.81,4.455,-4.71,12.45,.25,5.71);
    for(let i=0;i<4;i++)b.box('glass',5.5,4.592,-4+i*1.35,1.2,.032,1.32);
  });
  b.layer('ornament',()=>{
    b.box('limestone',-14.75,1.73,-2.25,15.84,.12,.65);
    for(let i=0;i<9;i++)b.box('limestone',-22.27+i*1.88,1.48,-2.25,.182,.36,.53);
    chair(b,9.6,1.31,-.76);chair(b,10.63,1.31,-.76);
    b.box('dark',10.2,1.312,.3,5.5,.015,2.73);
    panel(b,'stone',23.7,-4.3,.99,.9,1,1.68);
    b.ball('bronze',23.7,2.85,-4.3,.214,.422,.163);
    b.ball('bronze',23.68,3.35,-4.26,.129,.15,.123);
    for(const s of both) {
      b.rod('bronze',[23.7+s*.12,3.1,-4.28],[23.69+s*.39,3.35,-4.14],.053);
      b.rod('bronze',[23.69+s*.39,3.35,-4.14],[23.67+s*.12,3.6,-4.05],.041);
      b.rod('bronze',[23.7+s*.106,2.65,-4.3],[23.71+s*.13,1.68,-4.34+s*.16],.079);
    }
  });
}

function savoye(b:Builder) {
  b.plan(4.5);b.view([23,9.8,31],[0,4.13,0],38);b.detail([7.38,4.76,5.29],[-1.8,5.37,-2.1],68);
  grass(b,39,39);
  b.layer('site',()=>{
    b.box('concrete',0,0,-1.1,20,.054,16);
    curve(b,'concrete',0,.032,2,7.2,-PI/2,PI,.038,3.63);
  });
  const pitch=4.75;
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    if(i===0&&Math.abs(j)<2)continue;
    b.cyl(white,i*pitch,1.49,j*4.29,.155,2.98);
    if(i<0||j<0)b.cyl(white,i*pitch,4.7,j*4.29,.147,3.15);
  }
  b.box(white,0,2.99,0,21.5,.32,19.5);
  b.layer('envelope',()=>{
    const wood=0x284737;
    panel(b,wood,0,-6.19,15.1,.19,0,2.92);
    for(const s of both)panel(b,wood,7.49*s,-2.55,.18,7.36,0,2.9);
    for(let i=0;i<27;i++) {
      const t=PI*((i+.5)/27-.5);
      windows(b,7.49*sin(t),1.46,1.11+5.73*cos(t),.882,2.78,1,Math.atan2(5.73*sin(t),7.49*cos(t)),wood,false);
    }
    for(let k=0;k<4;k++){
      const w=k%2?19.5:21.5;
      b.group(0,0,0,k*PI/2,()=>{
        const z=k%2?10.64:9.64;
        panel(b,white,0,z,w,.229,3,4.14);
        panel(b,white,0,z,w,.229,5.49,6.64);
        for(const s of both) panel(b,white,s*(w/2-.705),z,1.41,.229,4.14,5.49);
        if(k===0) {
          windows(b,-4.71,4.81,z-.074,9.16,1.34,7,0,0x354539,false);
          for(let j=1;j<=6;j++)b.box('iron',j*1.3,4.816,z,.054,1.34,.055);
        } else windows(b,0,4.81,z-.074,w-2.82,1.34,13,0,0x354539,false);
      });
    }
    windows(b,5.1,4.56,-.56,10.45,2.82,7,0,'steel',false);
    windows(b,-1.72,4.56,4.91,8.93,2.82,6,PI/2,'steel',false);
    for(const x of [-6.6,-2.11,2.48,6.69])panel(b,white,x,-5.43,.15,8.45,3.15,6.16);
  });
  b.layer('roof',()=>{
    b.box(white,0,6.247,-5.16,21.44,.27,9.13);
    b.box(white,-6.23,6.247,4.52,8.95,.27,10.36);
    curve(b,white,-3.94,7.68,-2.97,2.81,.06,4.95,2.62);
    panel(b,white,.82,-.157,9.51,.19,6.376,8.97);
    curve(b,white,5.46,7.67,-2.57,2.41,0,2.48,2.61);
    panel(b,white,-3.5,-7.23,9.56,.19,6.37,8.59);
    b.cyl('iron',-8,7.035,-4.8,.14,1.35);
  });
  b.layer('ornament',()=>{
    for(let i=0;i<4;i++) {
      const s=i%2===0?1:-1,x=-.35+.66*s,y=.066+i*1.585;
      b.beam(white,[x,y,6*s],[x,y+1.585,-6*s],1.28,.144);
      b.rod('iron',[x+.61,y+.86,6*s],[x+.61,y+2.445,-6*s],.033);
      for(let j=0;j<7;j++)b.cyl('iron',x+.61,y+.43+1.585*j/6,s*(6-j*2),.016,.86);
    }
    b.cyl(white,-3.54,3.1,-1.1,.12,6.2);
    for(let j=0;j<38;j++)b.box(white,-3.54+.62*sin(j*.32),.14+j*.16,-1.1+.62*cos(j*.32),.39,.115,1.07,j*.32);
    for(let j=0;j<4;j++)b.box('grass',6+j,3.53,7.62,.98,.79,.69);
  });
}

function narkomfin(b:Builder){
  b.view([46,24,66],[0,9,3],42);b.detail([-24,2.1,14],[-11,5.1,1],61);b.plan(5);
  grass(b,111,57);
  const w=80.5, d=10.4;
  for(let i=0;i<22;i++)for(const s of both) b.cyl('plaster',(i-10.5)*3.76,1.56,3.8*s,.22,3.12);
  for(const s of both) {
    panel(b,'plaster',s*40,0,.4,d,3.1,18.86);
    panel(b,white,36.73*s,0,3.66,9.87,.02,3.1);
    stairs(b,s*36.7,0,6.42,5,3.6,.33,.13,'stone');
  }
  for(const y of [3.1,8.66,13.55,18.29])b.box('concrete',0,y,0,w,.194,d);
  for(let i=-9;i<=9;i++){
    const x=i*3.76;
    for(const y of [3.22,8.78,13.68]){
      panel(b,'plaster',x,1.02,.15,8.02,y,y+4.66);
      b.box('concrete',x+1.86,y+2.35,-2.14,3.73,.19,5.63);
      stairs(b,x+.6,y,3.59,14,.86,.216,.164,'oak');
    }
  }
  b.layer('envelope',()=>{
    for(const s of both) {
      const strip=s===1?[[4.67,1.51],[7.38,.99],[10.9,1.62],[15.86,1.61]]:
        [[4.83,1.61],[7.64,.77],[10.9,1.53],[13.62,.75],[16.51,1.56]];
      let floor=3;
      for(const [y,h] of strip) {
        panel(b,white,0,5.15*s,w,.23,floor,y-h/2);
        for(let i=0;i<21;i++)windows(b,(i-10)*3.76,y,5.14*s,3.754,h,3,0,'timber',false);
        b.box('concrete',0,y-h/2,s*5.22,w,.073,.27);
        floor=y+h/2;
      }
      panel(b,white,0,s*5.15,w,.23,floor,18.85);
      for(const k of both)panel(b,white,k*39.84,s*5.15,.85,.25,3,18.4);
    }
    b.group(25,0,17,PI/2,()=>{
      for(let i=-2;i<=2;i++) for(const s of both)b.cyl(white,i*4.76,1.55,5.23*s,.225,3.1);
      for(const y of [3.1,6.33,9.56,12.79])b.box(white,0,y,0,22,.39,12);
      for(const s of both){
        panel(b,white,s*10.86,0,.27,12,3,13.25);
        windows(b,0,7.99,s*5.87,21.6,9.48,16,0,'iron',false);
        for(let j=0;j<9;++j)b.box('iron',0,3.36+j,5.95,21.57,.055,.07);
      }
    });
  });
  b.layer('roof',()=>{
    for(const x of [-35,35])panel(b,white,x,0,5,8,18.37,21.49);
    for(const x of [-31,-18,-9,3,14,26])b.cyl('concrete',x,18.99,-1,.49,1.33);
    for(const s of both){
      b.rod('iron',[-40,19.42,5*s],[40,19.42,5*s],.037);
      for(let i=-39;i<=39;i++)b.cyl('iron',i,19,5*s,.017,1);
    }
    panel(b,white,19,-1,12,6,18.37,21.26);
    windows(b,19,20.11,2.038,10.98,1.92,10);
    b.box('concrete',19,21.27,0,13,.2,9);
  });
}

function cascade(b:Builder) {
  b.view([-24,11,33],[0,7.8,0],41);b.detail([-12.9,6.77,14.4],[2.65,7,0],59);b.plan(6.19);
  let seed=285;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  b.layer('site',()=>{
    b.box('water',0,.08,4,30,.12,29);
    for(const s of both)for(let i=0;i<59;i++){
      const x=s*(4.6+rand()*12),z=rand()*27-11,h=.75+rand()*3.4-(z>7?1.26:0);
      b.box(i%2?'stone':'slate',x,h*.5,z,1.2+rand()*4,h,rand()*3+1,rand()*.16);
    }
    for(let i=0;i<95;i++){
      const z=4.27+rand()*.28, x=-4+i*.089;
      b.box(i%4===0?'water':0xd4e7e2,x,1.68,z,.092+rand()*.07,3.19+rand()*.1,.081);
      b.ball(0xdce9e8,x,.212,z+.31,.11,.08,.42+rand()*.42);
    }
    b.box('water',.2,3.3,-1.7,8.62,.069,12);
    b.box('slate',.2,1.62,-1.7,8.62,3.23,11.8);
  });
  const stack=(x:number,z:number,w:number,d:number,h:number)=>{
    for(let i=0;i<h/.182;i++){
      const t=rand()*.149;
      b.box([0x89715a,0x927c65,0x786955,0xab9678][i%4],x,.091+i*.182,z,w+t,.175,d+t);
    }
  };
  stack(1,-2.52,3.08,2.42,15.46);stack(-5.4,-3.1,2.08,5.36,11.63);
  stack(8,-4.62,2.07,5,9.74);stack(-3.76,.11,.82,4.2,5.02);stack(3.21,-.57,.88,4.5,5.02);
  const terrace=(x:number,z:number,y:number,w:number,d:number)=>{
    b.box(sand,x,y,z,w,.36,d);
    for(const s of both){
      b.box(sand,x+s*(w/2-.121),y+.38,z,.244,.96,d);
      b.cyl(sand,x+s*(w/2-.121),y+.38,z+d/2,.122,.96);
    }
    b.box(sand,x,y+.38,z+d/2,w-.244,.96,.243);
  };
  terrace(.2,2,5.02,19,8.1);terrace(-6.19,-1.11,5.02,11.7,8.46);
  terrace(2.75,1.6,8.18,13.34,8.61);terrace(-4.81,-2.56,8.18,9,5.47);
  terrace(1.7,-2.4,11.21,9.71,7.48);
  b.layer('envelope',()=>{
    for(const [x,z,y,w,d] of [[.25,2.08,6.58,14,8],[-1.88,.36,9.7,11,6],[1.76,-1.45,12.68,6.74,4]]){
      const red=0x6e2615;
      for(const s of both){
        windows(b,x,y,z-d/2+s*d/2,w,2.81,Math.ceil(w/.943),0,red);
        windows(b,x+s*w/2,y,z-d/2,d,2.81,Math.ceil(d/1.02),PI/2,red);
      }
      b.box('timber',x,y+1.37,z-d/2,w+.74,.093,d+.93);
    }
  });
  b.layer('roof',()=>{
    b.box(sand,1.5,14.2,-3.3,9.3,.41,6.22);
    b.box(sand,-6.84,11.22,-2.13,5.79,.325,7.35);
    b.box(sand,9.7,8.18,-.49,4.55,.29,5.12);
    b.box('concrete',1,15.62,-2.52,3.33,.18,2.67);
  });
  b.layer('ornament',()=>{
    stairs(b,5.35,3.31,4.19,11,1.05,.244,.154,'timber');
    for(let j=0;j<3;j++)b.rod('red',[-6.3,6.05+j*.136,3.08],[-2.8,6.05+j*.136,3.08],.027);
  });
}

function mairea(b:Builder){
  b.view([-25,17.4,36],[0,3.27,-1.31],42);b.detail([-7.8,2.1,5.6],[5,2.9,-4.15],64);b.plan(1.87);grass(b,47,45);
  b.layer('site',()=>{
    const shape=new THREE.Shape();
    shape.moveTo(-2,4);shape.bezierCurveTo(-3,-1,-10,1,-11,5);
    shape.bezierCurveTo(-12,10,-6,9,-3,11);shape.bezierCurveTo(3,14,5,8,1,7);shape.quadraticCurveTo(-2,6,-2,4);
    for(const [m,y,s] of [['stone',.026,1.073],['water',.052,1]] as const) {
      const o=b.mesh(m,new THREE.ShapeGeometry(shape,48).rotateX(PI/2),0,y,0);o.scale.setScalar(s);
    }
    for(let i=0;i<19;++i)b.box('oak',i*.24-14,.13,2.4,.225,.141,5.7);
  });
  for (const [x,z,w,d,h] of [[-1,-8.7,26,8.3,7.1],[8.8,1.43,7.54,16.3,6.92],[-12.6,.45,5.07,6.45,3.68]]){
    const cabin=h<5;
    b.box('stone',x,.154,z,w,.32,d);
    for (const s of both)panel(b,cabin?'timber':white,x+s*(w/2-.13),z,.25,d,.32,h);
    for (let i=0;i<Math.floor(w/2);++i) {
      for(const s of both)b.cyl('timber',x-w/2+.24+2*i,1.77,z+s*(d/2-.33),.096,3.18);
    }
    b.layer('envelope',()=>{
      for(const s of both){
        const f=z+s*d/2;
        windows(b,x,1.85,f,w,2.93,Math.floor(w/1.33),0,'timber',false);
        if(cabin)continue;
        panel(b,white,x,f,w,.22,3.25,4.1);
        panel(b,white,x,f,w,.22,5.98,h);
        for(let i=0;i<w/3-1;++i){
          const cx=x-w/2+1.69+i*3;
          b.box(white,cx-.98,5.03,f,.93,1.87,.22);
          windows(b,cx+.49,5.03,f,2.07,1.87,3,0,'oak',false);
        }
      }
    });
    b.layer('roof',()=>{
      b.box('timber',x,h-.09,z,w+.92,.22,d+1.06);
      b.box(cabin?'grass':'lead',x,h+.08,z,w+1,.134,d+1.13);
      if(!cabin)b.box('plaster',x-1.11,h+.56,z,1.33,1.07,1.19);
    });
  }
  curve(b,'timber',3.3,5.28,-4.81,2.91,-1.64,2.71,3.35);
  b.cyl('lead',3.3,7,-4.81,2.99,.18,2.99,60);
  b.layer('ornament',()=>{
    for(let j=0;j<49;j++){
      const a=-1.64+j*.055;
      b.cyl('oak',3.3+3.03*sin(a),5.24,-4.81+3.03*cos(a),.046,3.26);
    }
    for(let i=0;i<10;i++)for(let j=0;j<3;j++)b.cyl('oak',-8+i*.944+j*.134,1.91,-3.24,.037+j*.009,3.32);
    for(let i=0;i<24;i++)b.box('timber',-9+i*.388,3.58,-3.92,.133,.163,2.84);
    b.box('oak',-4.39,3.42,-3.16,9.4,.188,.19);
    chair(b,4,.34,1.34);chair(b,3,.34,1.34);
  });
}

// Bilbao. Continuous double-curved cladding, swept between offset elliptical
// sections. A second mesh traces the joints in the titanium cladding.
function bilbao(b:Builder){
  b.view([103,62,171],[4,16,1],39);b.detail([-24,4.8,55],[3,20,3],62);b.plan(5);
  b.layer('site',()=>{
    b.box('paving',0,.32,0,231,.61,109);
    b.box('water',0,.071,68,263,.138,35);
    b.box('stone',0,.433,51.2,241,.737,.81);
    b.box('water',-9,.689,36,117,.067,21);
    stairs(b,-20,.64,-43,18,36,.57,.224,'limestone');
  });
  const titanium=0xbcbfc4;
  function wing(x:number,z:number,rx:number,rz:number,h:number,twist:number,lean:number,base:number,angle:number){
    const panels=Math.ceil(Math.PI*(rx+rz)/1.69),rows=Math.ceil(h/.934);
    const vertex=(u:number,v:number,pad=0):[number,number,number]=>{
      const a=u*2*PI, r=1+sin(v*PI)*.157-v*.085+pad;
      const roofline=.82+.156*cos(a+.5)+.085*sin(2*a);
      const ox=r*rx*cos(a),oz=r*rz*sin(a);
      const th=angle+v*twist;
      return [x+v*lean+ox*cos(th)+oz*sin(th),base+v*h*roofline,z+oz*cos(th)-ox*sin(th)];
    };
    const position:number[]=[],idx:number[]=[],colors:number[]=[],uv:number[]=[];
    for(let i=0;i<panels;i++)for(let j=0;j<rows;j++){
      const n=position.length/3,shade=.82+.18*Math.pow(sin(53*i+j*139.256),2);
      for(const [a,d] of [[0,0],[1,0],[0,1],[1,1]]){
        const u=(i+a)/panels,v=(j+d)/rows;
        position.push(...vertex(u,v));uv.push(u,v);colors.push(shade,shade,shade);
      }
      idx.push(n,n+2,n+1,n+1,n+2,n+3);
    }
    const geo=new THREE.BufferGeometry();
    geo.setIndex(idx);geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    b.layer('envelope',()=>{
      const wall=b.mesh(titanium,geo);
      const m=wall.material as THREE.MeshStandardMaterial;
      m.vertexColors=true;m.metalness=.72;m.roughness=.38;m.envMapIntensity=1.84;
    });
    b.layer('roof',()=>{
      const v:number[]=[];
      for(let j=0;j<panels;j++){
        v.push(x+lean,base+h*.84,z,...vertex((j+1)/panels,1),...vertex(j/panels,1));
      }
      const top=new THREE.BufferGeometry();
      top.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
      top.computeVertexNormals();b.mesh('lead',top);
    });
  }
  for(const [x,z,w,d,h] of [[-54,-6,32,55,18],[-31,-21,18,34,26],[28,-11,28,45,19],[68,-5,60,24,16]]){
    for(let i=0;i<3;i++)b.box('limestone',x,h*(i+.5)/3,z,w,h/3-.13,d);
    for(const s of both)windows(b,x,.68+h*.54,z+s*(d/2+.065),w*.82,3,14,0,'steel');
    b.layer('roof',()=>b.box('lead',x,h,z,w+.34,.23,d+.36));
  }
  for(let i=0;i<4;i++)b.box('concrete',0,1+i*8,0,79,.73,32);
  for(const [x,z,w,h,a] of [[-34,18,21,32,-.21],[9,17,34,39,.33],[32,19,21,27,.02],[4,-23,41,38,-.16]]) {
    b.layer('envelope',()=>windows(b,x,h/2,z,w,h,Math.ceil(w/2),a,'steel',false));
    b.layer('ornament',()=>b.group(x,0,z,a,()=>{
      for(let i=0;i<h;i+=2.08)b.box('steel',0,i,.21,w,.088,.28);
      for(const s of both)b.rod('limestone',[s*w/2,0,0],[s*w/2,h,0],.67);
    }));
  }
  wing(-9,-7,16,12,39,-.77,9,13,.4);
  wing(10,-6,14,19,33,.88,-6,18,-.34);
  wing(-17,9,18,11,29,-.48,5,11,.83);
  wing(-40,16,15,12,22,.58,-7,4,.72);
  wing(-11,24,17,8,26,-.37,-6,1,-.44);
  wing(16,25,17,9,21,.63,-8,2,.19);
  wing(25,6,12,13,31,-.34,6,1,.24);
  wing(60,12,46,12,19,-.24,2,1,-.14);
  wing(-52,-16,11,19,21,.42,4,8,-.34);
}
export const modern:Record<string,(b:Builder)=>void>={
  'pabellon-barcelona':barcelona, 'villa-savoye':savoye, 'narkomfin':narkomfin,
  'casa-cascada':cascade, 'villa-mairea':mairea,'guggenheim-bilbao':bilbao
};
