import * as T from 'three';
import { COL_SURVEY as survey, getBaySector, mergeSafe, type BaySector, type EllipticalFrame } from './colosseumGeometry';

const {sin,cos,PI}=Math;
type Section=[number,number][];
const tau=2*PI;
const courses=[
  {start:50.6,level:4.15,rows:5,run:1.15,rise:.55},
  {start:43.9,level:7.95,rows:10,run:.92,rise:.56},
  {start:30,level:16.95,rows:12,run:.85,rise:.60},
  {start:18.4,level:28.35,rows:9,run:.78,rise:.62}
];

// The walk and the masonry use the same concentric ellipses and riser heights.
export function caveaWalk(p:T.Vector3){
  let a=20.72,b=29.74;
  for(let i=0;i<11;i++){
    const d=(a+b)*.5;
    if(Math.hypot(p.x/(survey.aOut-d),p.z/(survey.bOut-d))>1)b=d;
    else a=d;
  }
  const d=(a+b)*.5,t=Math.atan2(p.z/(survey.bOut-d),p.x/(survey.aOut-d));
  const {start,level,rise,run}=courses[2];
  return p.set((survey.aOut-d)*cos(t),level+rise*((start-d)/run+.5)+1.68,(survey.bOut-d)*sin(t));
}

// Each stone is bounded by an angular interval. Duplicate normals along the
// mouldings, share the end points of adjacent wedges, and tint whole blocks.
class Sweep {
  positions:number[]=[];
  colours:number[]=[];
  indices:number[]=[];
  add(start:number,end:number,path:Section,shade=1,cap=false){
    const base=this.positions.length/3;
    for(const angle of [start,end]){
      for(const [d,y] of path){
        this.positions.push((survey.aOut-d)*cos(angle),y,(survey.bOut-d)*sin(angle));
        this.colours.push(shade,shade,shade);
      }
    }
    const n=path.length;
    for(let i=base;i<base+n-1;i++)this.indices.push(i,i+1,i+n,i+n,i+1,i+n+1);
    if(cap)for(let k=1;k<n-1;k++){
      this.indices.push(base,base+k,base+k+1,base+n,base+n+k+1,base+n+k);
    }
  }
  finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colours,3));
    g.setIndex(this.indices);
    const out=g.toNonIndexed();out.computeVertexNormals();g.dispose();return out;
  }
}

export function buildSeating(frames:EllipticalFrame[],sector:BaySector){
  const blocks=new Sweep(),trim=new Sweep(),inlay=new Sweep(),stairs=new Sweep();
  const rails:{t:number,d:number,y:number}[]=[];
  const apertures:{t:number,d:number,y:number,gate:boolean}[]=[];
  for(const frame of frames){
    const i=frame.index;
    if(getBaySector(i)!==sector)continue;
    const t=frame.paramT;
    const lo=(t+frames[(i+79)%80].paramT-(i===0?tau:0))*.5;
    const hi=(t+frames[(i+1)%80].paramT+(i===79?tau:0))*.5;
    const metric=(d:number)=>Math.hypot((94-d)*sin(t),(78-d)*cos(t));
    const across=(dest:Sweep,path:Section,shade=1,l=lo,r=hi)=>{
      const n=Math.max(1,Math.ceil((r-l)*metric(path[0][0])/1.85));
      for(let j=0;j<n;j++){
        const a=l+(r-l)*j/n,b=l+(r-l)*(j+1)/n;
        dest.add(a,b,path,shade*(.965+.035*sin(73*i+125*j+path[0][1]*9)));
      }
    };
    for(const [band,c] of courses.entries()){
      const {start,level,rows,run,rise}=c;
      const aisle=i%(band<2?4:2)===0;
      const half=aisle?.66/metric(start-rows*run*.5):0;
      for(let row=0;row<rows;row++){
        const d=start-run*row, y=level+rise*row;
        const segment=(a:number,b:number,steps:number)=>{
          for(let sub=0;sub<steps;sub++){
            const D=d-sub*run/steps,Y=y+(sub+1)*rise/steps;
            const count=steps>1?1:Math.max(1,Math.round((b-a)*metric(d)/1.56));
            const width=(b-a)/count;
            const dest=steps>1?stairs:blocks;
            for(let j=0;j<count;j++){
              const l=a+j*width,r=l+width;
              const tint=(steps>1?.76:.91)+.085*sin(i*12.69+row*23.4+j*4.68);
              const lip=steps===1?.049:.016, gap=.005/metric(d);
              const slab:Section=[[D,Y-rise/steps],[D,Y-.084],[D+lip,Y-.064],[D+lip,Y-.022],[D+lip-.025,Y],[D-run/steps,Y]];
              dest.add(l+gap,r-gap,slab,tint,aisle);
              dest.add(l-gap,l+gap,slab,tint*.47);
              if(j===count-1)dest.add(r-gap,r+gap,slab,tint*.47);
            }
          }
        };
        if(aisle){
          segment(lo,t-half,1);segment(t-half,t+half,3);segment(t+half,hi,1);
        }else segment(lo,hi,1);
      }
    }
    // Underside of the seating, separated from the walking surfaces.
    across(blocks,[[10.7,33.5],[16.65,24.05],[19.85,23.87],[31.78,13.43],[34.81,13.28],[49.5,3],[49.5,.75]],.63);
    // The passages have a recessed vault and a real gap in the revetment.
    for(const [d,base,top,next] of [[51.5,0,4.15,50.6],[34.7,13.55,16.95,30],[19.8,24.15,28.35,18.4]]){
      const gate=base===0;
      const open=gate?i%5===0&&i!==20&&i!==60:i%(d===34.7?4:2)===0;
      const width=(gate?1.12:1.05)/metric(d);
      const wall=(a:number,b:number)=>{
        across(blocks,[[d,base],[d,top-.24]],.86,a,b);
        across(trim,[[d,base],[d+.095,base],[d+.095,base+.20],[d+.06,base+.25],[d,base+.27]],.92,a,b);
        across(inlay,[[d+.012,base+.28],[d+.012,base+.36]],.84,a,b);
        if(gate){
          const n=Math.ceil((b-a)*metric(d)/1.6);
          for(let j=0;j<n;j++){
            const l=a+(b-a)*j/n,r=a+(b-a)*(j+1)/n;
            across(trim,[[d+.014,.42],[d+.031,.47],[d+.031,3.54],[d+.014,3.59]],.94,l+.0004,r-.0004);
          }
        }
      };
      if(open){
        wall(lo,t-width);wall(t+width,hi);
        apertures.push({t,d,y:base,gate});
        if(!gate)rails.push({t,d,y:top});
      }else wall(lo,hi);
      across(trim,[[d,top-.27],[d+.18,top-.19],[d+.18,top-.05],[d+.12,top],[next,top]]);
      across(inlay,[[d+.11,top-.45],[d+.11,top-.31]],.93);
    }
    const curb=(l:number,r:number)=>{
      across(trim,[[44.85,6.9],[44.85,7.77],[45,7.82],[45,7.95],[43.9,7.95]],1,l,r);
      across(inlay,[[44.866,7.36],[44.866,7.57]],1,l,r);
    };
    if(i%4===0){
      const cut=.68/metric(44.85);
      curb(lo,t-cut);curb(t+cut,hi);
      for(let j=0;j<5;j++){
        const d=44.85-j*.19,y=6.9+j*.21;
        stairs.add(t-cut,t+cut,[[d,y],[d,y+.21],[d-.19,y+.21]],.88,true);
      }
    }else curb(lo,hi);
    across(trim,[[11.38,33.93],[11.38,34.65],[11.49,34.72],[11.49,34.85],[10.78,34.85]]);
  }
  return {seats:blocks.finish(),steps:stairs.finish(),coping:trim.finish(),bands:inlay.finish(),apertures,rails};
}

export function vaultedMouth(gate:boolean,upper=false){
  const r=gate?1.12:1.05, spring=gate?1.98:1.65;
  const h=gate?3.92:upper?3.96:3.16,depth=gate?1.63:2.52;
  const surround:T.BufferGeometry[]=[],rim:T.BufferGeometry[]=[],dark:T.BufferGeometry[]=[],wood:T.BufferGeometry[]=[];
  // Local -Z faces the arena. Solid spandrel behind the jointed archivolt.
  const sp=new T.Shape();
  sp.moveTo(-r-.11,0);sp.lineTo(-r-.11,h);sp.lineTo(r+.11,h);sp.lineTo(r+.11,0);
  sp.lineTo(r,0);sp.absarc(0,spring,r,0,PI,false);sp.closePath();
  surround.push(new T.ExtrudeGeometry(sp,{depth,bevelEnabled:false,curveSegments:18}).translate(0,0,-.021));
  for(let k=0;k<15;k++){
    const c=new T.Shape(),a=k*PI/15+.003,b=(k+1)*PI/15-.003;
    const R=r+(k===7?.43:.31);
    c.absarc(0,spring,R,a,b,false);c.absarc(0,spring,r-.018,b,a,true);c.closePath();
    rim.push(new T.ExtrudeGeometry(c,{depth:.38,bevelEnabled:false,curveSegments:4}).translate(0,0,k===7?-.37:-.28));
  }
  for(const side of [-1,1]){
    for(let k=0;k<4;k++)rim.push(new T.BoxGeometry(.331,spring/4-.008,.42).translate(side*(r+.138),spring*(k+.5)/4,-.085));
    rim.push(new T.BoxGeometry(.54,.156,.54).translate(side*(r+.14),spring-.045,-.146));
    dark.push(new T.BoxGeometry(.12,spring,depth).translate(side*(r+.052),spring/2,depth*.5));
  }
  dark.push(new T.BoxGeometry(2*r+.1,spring+r,.1).translate(0,(spring+r)*.5,depth));
  if(gate){
    for(let i=0;i<18;i++){
      const x=(i-8.5)*r/9;
      const H=spring+Math.sqrt(r*r-x*x);
      wood.push(new T.BoxGeometry(r/9-.012,H,.124).translate(x,H/2,.32));
    }
    for(const y of [.27,1.56,2.1])dark.push(new T.BoxGeometry(r*2,.115,.084).translate(0,y,.228));
    for(const x of [-1.03,-.12,.12,1.03])dark.push(new T.BoxGeometry(.088,2.28,.071).translate(x,1.14,.203));
    for(const x of [-1.03,-.74,-.45,-.12,.12,.45,.74,1.03])for(const y of [.27,1.56,2.1])
      rim.push(new T.SphereGeometry(.041,8,5).translate(x,y,.157));
    for(const x of [-.24,.24])dark.push(new T.TorusGeometry(.098,.021,7,24).translate(x,1.46,.125));
  }else{
    for(let j=0;j<6;j++)surround.push(new T.BoxGeometry(2*r,.15,.34).translate(0,-.058+j*.15,.15+j*.34));
  }
  return {surround:mergeSafe(surround),rim:mergeSafe(rim),dark:mergeSafe(dark),wood:gate?mergeSafe(wood):null};
}
