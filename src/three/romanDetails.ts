import * as THREE from 'three';
import { mergeSafe } from './colosseumGeometry';

type Pt=[number,number,number];
type Mat=THREE.Material;
type Geo=THREE.BufferGeometry;
const {sin,cos,PI}=Math;
const sides=[-1,1];
const up=new THREE.Vector3(0,1,0);

// Each finish is submitted in a single draw call per element or sector.
// The same local frame serves the free-standing furnishings and the reliefs.
class Parts {
  sets=new Map<Mat,Geo[]>();
  add(m:Mat,g:Geo,x=0,y=0,z=0){
    if(!this.sets.has(m))this.sets.set(m,[]);
    this.sets.get(m)!.push(g.translate(x,y,z));
    return g;
  }
  block(m:Mat,x:number,y:number,z:number,w:number,h:number,d:number,a=0){
    this.add(m,new THREE.BoxGeometry(w,h,d).rotateZ(a),x,y,z);
  }
  oval(m:Mat,x:number,y:number,z:number,w:number,h:number,d:number,angle=0,n=9){
    this.add(m,new THREE.SphereGeometry(1,n,Math.ceil(n*.7)).scale(w,h,d).rotateZ(angle),x,y,z);
  }
  lathe(m:Mat,x:number,y:number,z:number,profile:number[][],n=24){
    this.add(m,new THREE.LatheGeometry(profile.map(([r,v])=>new THREE.Vector2(r,v)),n),x,y,z);
  }
  link(m:Mat,a:Pt,b:Pt,r:number,r2=r,n=8){
    const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const c=new THREE.Vector3(...a).addScaledVector(v,.5);
    this.add(m,new THREE.CylinderGeometry(r2,r,v.length(),n,1,true)
      .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,v.normalize())),c.x,c.y,c.z);
  }
  curve(m:Mat,path:Pt[],r:number,n=12){
    this.add(m,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map(q=>new THREE.Vector3(...q))),n,r,5));
  }
  ring(m:Mat,x:number,y:number,z:number,r:number,t:number,flat=false){
    this.add(m,new THREE.TorusGeometry(r,t,6,24).rotateX(flat?PI/2:0),x,y,z);
  }
  finish(){
    const group=new THREE.Group();
    for(const [m,parts] of this.sets)group.add(new THREE.Mesh(mergeSafe(parts),m));
    return group;
  }
}

// Conjectural draped marble figures above the projecting pedestals of
// the upper arcades. Vary posture without baking 160 distinct geometries.
export function drapedFigure(pose:number){
  const p=new Parts();
  const m=new THREE.MeshBasicMaterial();
  const q=pose===0?1:-1;
  p.block(m,0,.053,0,1.234,.107,1.111);
  p.block(m,0,.166,0,1.088,.131,.968);
  for(const s of sides){
    const x=s*.252,z=q*s>0?.145:-.151;
    p.oval(m,x,.292,z+.117,.135,.091,.269,0,7);
    p.link(m,[x,.293,z],[s*.159,.989,z*.56],.089,.134,8);
  }
  const rings=[
    [.513,.491,.306], [.658,.531,.343], [.926,.471,.325], [1.32,.447,.331],
    [1.728,.439,.321],[1.972,.383,.281],[2.202,.383,.282],[2.444,.478,.316],
    [2.614,.486,.317],[2.732,.381,.258],[2.795,.131,.141],
  ];
  const xyz:number[]=[],idx:number[]=[];
  const n=36;
  for(let j=0;j<rings.length;j++){
    const [y,rx,rz]=rings[j];
    for(let i=0;i<n;i++){
      const a=i*PI*2/n;
      const fluting=(.041+.015*cos(y))*sin(11*a+y*.541+q*(y>1.3?y*.72:0));
      xyz.push(q*(.069*sin(y*2.013)+(rx+fluting)*sin(a)),y+(j===0?.077*sin(a+1.452):0),
        (rz+fluting)*cos(a)+.045*sin(y));
      const k=j*n+i,t=j*n+(i+1)%n;
      if(j>0)idx.push(k-n,t-n,k,t-n,t,k);
    }
  }
  if(q<0)idx.reverse();
  const robe=new THREE.BufferGeometry().setIndex(idx);
  robe.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  robe.computeVertexNormals();p.add(m,robe);
  for(let i=0;i<5;i++){
    const y=2.59-i*.133;
    p.curve(m,[[-q*.397,y-.181,.061],[-q*.262,y-.338,.251],[q*.13,y-.226,.348],
      [q*.411,2.706-i*.061,.144]],.044+i*.003,9);
  }
  p.link(m,[0,2.716,0],[.041*q,2.984,.011],.147,.111);
  p.oval(m,.048*q,3.051,.045,.174,.241,.205,-.114*q,11);
  p.oval(m,.06*q,3.157,.006,.201,.172,.208,0,9);
  p.oval(m,.027*q,3.015,.247,.037,.079,.049,-.129*q,7);
  for(const s of sides){
    const arm:Pt=[.538*s,2.507,.035];
    const elbow:Pt=[.646*s,1.993,.151];
    const wrist:Pt=q===s?[s*.779,2.342,.53]:[s*.216,2.183,.393];
    p.link(m,[.318*s,2.547,.02],arm,.186,.157);
    p.link(m,arm,elbow,.156,.118);
    p.oval(m,...elbow,.119,.118,.123,0,7);
    p.link(m,elbow,wrist,.114,.071);
    p.oval(m,...wrist,.081,.132,.089,s*.201,7);
    p.oval(m,.044*q+s*.081,3.079,.21,.066,.018,.019,-.167*s,6);
  }
  m.dispose();return mergeSafe(p.sets.get(m)!);
}

export function ashlarCourses(width:number,depth:number,top:number,r:number,spring:number,parapet:number){
  const parts:Geo[]=[];
  const front=depth/2;
  const half=width*.496;
  const h=spring/7;
  for(let i=1;i<=7;i++){
    for(const s of sides) {
      parts.push(new THREE.BoxGeometry(half-r,.024,.023).translate(s*(half+r)/2,i*h,front+.004));
      parts.push(new THREE.BoxGeometry(.022,.024,depth).translate(s*(r-.004),i*h,0));
      if(i%2!==0)parts.push(new THREE.BoxGeometry(.019,h,.022).translate(s*(r+.535),h*(i-.5),front+.003));
    }
  }
  for(let i=1;i<17;i++){
    const a=PI*i/17;
    parts.push(new THREE.BoxGeometry(.419,.027,.049).rotateZ(a)
      .translate((r+.224)*cos(a),spring+(r+.224)*sin(a),front+.137));
    parts.push(new THREE.BoxGeometry(.034,.031,depth+.233).rotateZ(a)
      .translate((r-.024)*cos(a),spring+(r-.024)*sin(a),0));
  }
  for(let y=spring+h;y<top;y+=h){
    const inner=Math.sqrt(Math.max(0,(r+.482)**2-(y-spring)**2));
    for(const s of sides) parts.push(new THREE.BoxGeometry(half-inner,.023,.023).translate(s*(half+inner)*.5,y,front+.003));
  }
  if(parapet>0){
    for(let j=1;j<=2;j++)parts.push(new THREE.BoxGeometry(2*r,.021,.022).translate(0,j*parapet/3,depth*.38+.003));
    for(let j=-1;j<=1;j++)parts.push(new THREE.BoxGeometry(.023,parapet,.022).translate(j*1.467,parapet/2,depth*.38+.006));
  }
  return mergeSafe(parts);
}

// Marble guard over the crown of the passage. The repeating leaves and
// roundels are an interpretation of the surviving carved parapets.
export function marbleBarrier(){
  const p=new Parts(),m=new THREE.MeshBasicMaterial();
  p.block(m,0,.427,.02,3.04,.85,.23);
  p.block(m,0,.844,.017,3.24,.127,.369);
  p.block(m,0,.092,.017,3.18,.184,.324);
  for(const s of sides){
    p.block(m,s*1.474,.455,.02,.162,.91,.334);
    p.oval(m,s*1.474,.964,.02,.101,.122,.101,0,8);
    p.block(m,s*1.025,.467,-.115,.045,.58,.049);
    for(let j=0;j<6;j++){
      const x=(j+.5)*.164*s;
      p.oval(m,x,.58,-.113,.073,.165,.053,-.72*s,7);
      p.oval(m,x,.341,-.113,.073,.141,.053,.72*s,7);
    }
    p.oval(m,1.257*s,.454,-.126,.149,.149,.063,0,9);
  }
  m.dispose();return mergeSafe(p.sets.get(m)!);
}

export function porticoFrame(){
  const parts:Geo[]=[];
  for(const x of [-2.7,-1.35,0,1.35,2.7]){
    parts.push(new THREE.BoxGeometry(.185,.31,8.54).rotateX(-.249).translate(x,8.998,4.49));
    parts.push(new THREE.BoxGeometry(.244,.167,.83).translate(x,7.751,-.64));
  }
  return mergeSafe(parts);
}

export function tribuneDecor(marble:Mat,metal:Mat,velvet:Mat,stone:Mat){
  const p=new Parts();
  for(const s of sides) {
    for(let i=0;i<3;i++){
      const x=s*(2.069+1.489*i);
      p.block(marble,x,6.609,2.857,.194,.902,.223);
      p.oval(metal,x,7.144,2.855,.086,.117,.086);
      p.block(marble,x,6.32,2.85,.277,.146,.299);
      p.block(marble,x,6.964,2.85,.294,.168,.298);
    }
    p.block(marble,s*3.794,7.087,2.854,3.717,.127,.319);
    for(let j=0;j<2;j++) {
      const x=s*(2.897+1.497*j);
      for(const t of sides)p.block(marble,x,6.62,2.869,1.56,.078,.073,.433*t);
    }
    for(let i=0;i<3;i++){
      const x=s*(1.9+i*1.72);
      p.block(stone,x,3.043,3.209,1.519,4.911,.089);
      p.block(marble,x,3.043,3.265,1.256,4.589,.08);
    }
    // Rear row and fascia of the columned canopy.
    for(const x of [1.9,5.6]){
      p.lathe(marble,x*s,6.186,-1.978,[[.542,0],[.542,.192],[.399,.336],[.329,4.234],
        [.418,4.411],[.528,4.693],[.527,4.771]]);
      for(let k=0;k<8;k++){
        const a=k*PI/4;
        p.oval(marble,x*s+.378*cos(a),10.57,2.497+.378*sin(a),.101,.216,.102);
      }
    }
    p.block(velvet,s*5.236,8.739,-2.116,1.061,4.382,.098);
    for(let i=0;i<8;i++)p.oval(velvet,s*5.236+.126*(i-3.5),8.803,-1.984,.081,2.193,.134);
    // Raised seats on a stepped dais.
    for(let j=0;j<3;j++){
      const x=s*(.863+1.332*j);
      p.block(velvet,x,7.124,-.804,.961,.173,.788);
      p.block(metal,x,7.547,-1.154,1.043,.911,.115);
      p.block(velvet,x,7.536,-1.086,.81,.736,.126);
      for(const t of sides){
        p.block(metal,x+.435*t,6.998,-.701,.073,1.092,.075);
        p.block(metal,x+.435*t,7.508,-.789,.087,.085,.944);
        p.oval(metal,x+.435*t,7.56,-.331,.063,.071,.061);
      }
    }
  }
  p.block(marble,0,6.327,-.916,9.483,.236,2.688);
  p.block(marble,0,6.508,-1.021,9.125,.166,2.097);
  p.block(stone,0,11.377,3.421,14.234,.387,.089);
  for(let i=-16;i<=16;i++) {
    p.block(marble,i*.425,11.668,3.514,.221,.142,.296);
    p.oval(metal,i*.423,11.387,3.494,.084,.093,.037);
  }
  for(const [w,h,y,d] of [[13.834,.231,.177,6.732],[13.783,.131,.478,6.736],
    [13.822,.122,5.598,6.637],[13.683,.133,6.155,6.722]])p.block(marble,0,y,0,w,h,d);
  // Carved roundels, side rails and the coffers under the projecting roof.
  for(const s of sides){
    for(let i=0;i<3;i++){
      const x=s*(1.9+i*1.72);
      p.ring(marble,x,3.048,3.33,.463,.037);
      p.ring(stone,x,3.048,3.33,.355,.018);
      for(let j=0;j<8;j++){
        const a=j*PI/4;
        p.oval(marble,x+.19*cos(a),3.048+.19*sin(a),3.35,.16,.069,.056,a);
      }
      p.oval(marble,x,3.048,3.36,.097,.097,.083);
      p.block(marble,x,1.694,3.321,.512,.512,.052,PI/4);
      p.block(marble,x,4.402,3.321,.512,.512,.052,PI/4);
    }
    for(let j=0;j<=4;j++)p.block(marble,6.227*s,6.634,2.66-1.28*j,.158,.892,.158);
    p.block(marble,6.227*s,7.078,.1,.237,.148,5.438);
    p.block(marble,6.227*s,6.309,.1,.245,.21,5.416);
  }
  for(let i=-6;i<=6;i++)p.block(marble,i*1.093,10.887,0,.113,.124,6.43);
  for(let i=-3;i<=3;i++)p.block(marble,0,10.887,i*1.04,13.141,.124,.113);
  // The fabric rolls over a bar in front of the projecting cornices.
  const cloth=new THREE.PlaneGeometry(2.36,2.52,64,16);
  const pos=cloth.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),v=pos.getY(i)/2.52+.5;
    pos.setXYZ(i,x,4.35+v*2.52-.084*(1-v)*cos(x*2.64),
      3.534+.038*sin(18.64*x+.6*v)+.019*sin(39*x-.5*v));
  }
  cloth.computeVertexNormals();p.add(velvet,cloth);
  p.link(metal,[-1.36,6.87,3.535],[1.36,6.87,3.535],.054,.054,12);
  for(const s of sides){
    p.link(metal,[1.26*s,6.87,3.535],[1.26*s,6.2,3.08],.044);
    p.oval(metal,1.36*s,6.87,3.535,.092,.092,.092);
    p.block(metal,1.071*s,5.645,3.601,.032,2.43,.018);
  }
  p.ring(metal,0,5.612,3.608,.504,.023);
  for(let i=0;i<28;i++){
    const a=PI*2*i/28;
    p.oval(metal,.507*cos(a),5.612+.507*sin(a),3.626,.05,.106,.019,a+.58,7);
    p.block(metal,.084*(i-13.5),4.27-.084*cos(.084*(i-13.5)*2.64),3.537,.036,.176,.078);
  }
  return p.finish();
}

// The parallel service corridors are separated by masonry piers. Timber
// heads and sheaves articulate the lifting frames at the perimeter.
export function hypogeumFittings(wood:Mat,rope:Mat,stone:Mat,iron:Mat){
  const p=new Parts();
  for(let k=0;k<28;k++){
    const a=k*PI*2/28+.13;
    const c=cos(a),s=sin(a),rx=37.75*c,rz=21.75*s;
    const angle=-Math.atan2(23.6*c,-39.6*s);
    const pt=(x:number,y:number,z:number):Pt=>[rx+x*cos(angle)+z*sin(angle),y,rz-x*sin(angle)+z*cos(angle)];
    const y=-6+[3.2,1.8,.4][k%3];
    for(const t of sides) {
      p.add(wood,new THREE.BoxGeometry(1.946,.22,.21).rotateY(angle),...pt(0,-.644,t*.627));
      p.add(wood,new THREE.BoxGeometry(.196,.213,1.97).rotateY(angle),...pt(.782*t,-.826,0));
      for(let i=-3;i<=3;i++)
        p.link(wood,pt(i*.19,y+.105,t*.586),pt(i*.19,y+1.59,t*.586),.037,.037,5);
      p.link(wood,pt(-.775*t,-5.911,.6),pt(.775*t,-4.249,.6),.061);
      p.link(rope,pt(.588*t,y+1.694,0),pt(.588*t,-.853,0),.026);
      p.link(iron,pt(.589*t,-.844,-.059),pt(.589*t,-.844,.058),.11,.11,10);
      p.link(rope,pt(.697*t,-.826,0),pt(.698*t,-4.836,-.891),.025);
    }
    p.link(wood,pt(-.774,-4.862,-.888),pt(.775,-4.862,-.888),.119,.119,10);
    for(let j=-2;j<=2;j++)p.link(rope,pt(j*.1,-4.863,-.887),pt(j*.1+.065,-4.863,-.887),.139,.139,10);
  }
  for(const s of sides){
    for(const [i,z] of [2.9,6.3,9.7,13].entries()){
      const extent=31.4*Math.sqrt(1-(z/16)**2);
      const n=i===0?7:5,span=2*extent/n;
      for(let j=0;j<n;j++){
        const x=-extent+(j+.5)*span;
        for(const t of sides){
          p.block(stone,x+t*(span*.5-.76),-3.228,s*z,.424,5.512,1.023);
          p.block(stone,x+t*(span*.5-.76),-2.278,s*z,.578,.267,1.245);
          p.block(stone,x+t*(span*.5-.76),-.756,s*z,.568,.183,1.213);
        }
        if(j!==n-1){
          const opening=x+span/2;
          p.block(stone,opening,-2.035,s*z,1.184,.251,.997);
          for(let k=0;k<9;k++){
            const a=(k+.5)*PI/9;
            p.block(stone,opening+.714*cos(a),-2.232+.714*sin(a),s*z,.259,.348,1.037,a-PI/2);
          }
        }
        p.block(wood,x,-.353,s*z,span-.088,.173,.391);
        for(let l=0;l<=3;l++){
          const px=x+(l-1.5)*(span-.939)/4;
          p.block(iron,px,-.273,s*z,.082,.049,.456);
        }
      }
    }
    for(const x of [6,18]){
      for(let j=-7;j<=7;j++){
        const px=j*.304;
        p.block(wood,x*s+px*cos(.32),-3.2+px*sin(.32)+.153,0,.068,.084,3.542,.32);
      }
      for(const q of sides){
        p.block(wood,x*s,-4.998,q*1.731,.212,2.013,.219);
        p.block(wood,x*s,-3.346,q*1.733,4.922,.265,.182,.32);
        p.link(wood,[x*s,-5.894,q*1.722],[x*s+2.059,-2.768,q*1.722],.092);
      }
    }
  }
  return p.finish();
}
