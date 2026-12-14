import * as T from 'three';
import {SURVEY,lowerDrumPlan} from './pantheonGeometry';
import {cofferRows} from './pantheonDome';
import type {PantheonTextureLibrary} from './pantheonTextures';
const {sin,cos,PI,acos,sqrt}=Math;
const {rIn:R,hSpringing:H,rOculus:eye}=SURVEY;
const span=PI/14, endAngle=acos((eye+.13)/R);
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const radial=(a:number,r:number,y:number)=>v(r*sin(a),y,r*cos(a));
const curve=(a:number,b:number,r=R-.29)=>radial(a,r*cos(b),H+r*sin(b));
const up=v(0,1,0);
const clamp=(x:number)=>T.MathUtils.clamp(x,0,1);
type Piece=[T.Matrix4,T.Color];
function axis(p:T.Vector3,q:T.Vector3,w:number,d=w){
 const dir=q.clone().sub(p);
 return new T.Matrix4().compose(p.clone().lerp(q,.5),new T.Quaternion().setFromUnitVectors(up,dir.clone().normalize()),v(w,dir.length()+.018,d));
}
// Pieces are written once in erection order. Playback only changes the instance count.
class Timber {
 pieces:Piece[]=[];
 beam(p:T.Vector3,q:T.Vector3,w=.2,color=0xf5c797,d=w){
   this.pieces.push([axis(p,q,w,d),new T.Color(color).multiplyScalar(.83+.16*cos(this.pieces.length*77))]);
 }
 plank(a:number,b:number,r:number,width:number,thick:number,length:number,color:number){
   const q=new T.Quaternion().setFromEuler(new T.Euler(-b,a,0,'YXZ'));
   this.pieces.push([new T.Matrix4().compose(curve(a,b,r),q,v(width,length,thick)),new T.Color(color)]);
 }
 bake(parent:T.Group,mat:T.Material,name:string){
   const mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,this.pieces.length);
   this.pieces.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
   mesh.name=name;mesh.receiveShadow=mesh.castShadow=true;
   mesh.computeBoundingSphere();parent.add(mesh);
   const max=this.pieces.length;
   return (p:number)=>{mesh.count=Math.round(clamp(p)*max);mesh.visible=mesh.count>0}
 }
}
function falsework(group:T.Group,lib:PantheonTextureLibrary){
 const wood=new T.MeshStandardMaterial({map:lib.timberCedar.map,color:0xfff1de,roughness:.79});
 const shores=new Timber(), truss=new Timber(), panels=new Timber();
 const radii=[4.9,9.7,14.4,18,20.45];
 // A quadrant is removed throughout the study, including the temporary work.
 const theta=(i:number)=>PI/2+i*span;
 for(let j=0;j<5;j++){
   const y=H*j/5,h=H*(j+1)/5;
   for(let i=0;i<=21;i++){
     const a=theta(i),b=theta(i+1);
     radii.forEach((r,k)=>{
       const pt=(t:number,z:number)=>radial(t,r,z);
       if(!j)shores.beam(pt(a,.03),pt(a,.19),.67,0xb38a5e);
       shores.beam(pt(a,y+.08),pt(a,h),.31,0xffebb5);
       if(i<21){
         shores.beam(pt(a,h),pt(b,h),.22);
         if(k===4||k===1||k===2)shores.beam(pt(a,(i+j)%2?h:y),pt(b,(i+j)%2?y:h),.14,0xd39860)
       }
       if(k){
         const s=radii[k-1];
         shores.beam(pt(a,h),radial(a,s,h),.25);
         shores.beam(pt(a,(j+k)%2?y:h),radial(a,s,(j+k)%2?h:y),.17,0xe9a268);
       }
     })
   }
 }
 for(let i=0;i<=21;i++){
   const a=theta(i);
   const foot=(r:number)=>radial(a,r,H);
   truss.beam(foot(4.62),foot(R-.24),.32);
   let last=0;
   for(const r of [...radii].reverse()){
     const angle=acos(r/(R-.29));
     const p=curve(a,angle);
     truss.beam(foot(r),p,.32,0xffedc4);
     for(let j=0;j<3;j++){
       const t=last+(angle-last)*j/3,next=last+(angle-last)*(j+1)/3;
       truss.beam(curve(a,t),curve(a,next),.34,0xffdfa1);
       if(i>0)truss.beam(curve(a,t),curve(theta(i-1),t),.23,0xe4b982);
     }
     truss.beam(curve(a,last),foot(r),.22);
     const out=cos(last)*(R-.29);
     const height=sin(last)*(R-.29);
     for(let h=4;h<height;h+=4){
       truss.beam(radial(a,r,H+h),radial(a,out,H+h),.2);
       if(i>0)truss.beam(radial(a,r,H+h),radial(theta(i-1),r,H+h),.18)
     }
     last=angle;
   }
   truss.beam(curve(a,last),curve(a,endAngle),.34);
   if(i>0)truss.beam(curve(a,endAngle),curve(theta(i-1),endAngle),.29)
 }
 const rows=cofferRows(SURVEY);
 // 4 boards across each bay. The positive mould uses the same dimensions
 // as the corresponding negative recess in the finished intrados.
 for(let j=0;j<42;j++){
   const phi=(j+.5)*endAngle/42;
   for(let i=0;i<84;i++){
     const width=2*(R-.05)*cos(phi)*Math.tan(span/8);
     panels.plank(theta((i+.5)/4),phi,R-.068,width-.012,.135,R*endAngle/42-.014,
       [0xf8d9ad,0xe9bf91,0xf6c991,0xffe6be][(i+j*3)%4]);
   }
   for(const row of rows.filter(r=>Math.ceil(r.p1/endAngle*42)===j+1)){
     for(let i=1;i<=20;i++){
       let d=-.135;
       row.depths.forEach((rise,k)=>{
         const th=rise+(k===0?.135:0),scale=1-k*.13;
         panels.plank(theta(i),(row.p0+row.p1)/2,R+d+th/2,(row.base+row.top)*.5*scale,th,row.h*scale,k%2?0xd89d58:0xffefbf);
         d+=th;
       })
     }
   }
 }
 const posts=shores.bake(group,wood,'Apeos y cruces de arriostramiento');
 const ribs=truss.bake(group,wood,'Cerchas y costillas');
 const deck=panels.bake(group,wood,'Tablazón y moldes de los casetones');
 return (t:number)=>{posts(t);ribs(t-1);deck(t-2)};
}

// Each closed lift has its own horizontal working face and two radial ends.
// The reveal axis follows the section. The height never deforms a finished lift.
function masonry(parent:T.Group,lib:PantheonTextureLibrary,foundation=false){
 const positions:number[]=[],colors:number[]=[],uv:number[]=[],index:number[]=[];
 const heights:number[]=[];
 function face(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,tint:T.Color,light=1){
    const base=positions.length/3, w=a.distanceTo(b)/3, h=b.distanceTo(c)/3;
    for(const p of [a,b,c,d]){
      positions.push(p.x,p.y,p.z);colors.push(tint.r*light,tint.g*light,tint.b*light)
    }
    uv.push(0,0,w,0,w,h,0,h);index.push(base,base+1,base+2,base,base+2,base+3)
 }
 const inner=(y:number)=>Math.max(eye,sqrt(Math.max(0,R**2-(y-H)**2)));
 const outer=(y:number)=>{
    if(y<30.8)return 27.77;
    for(const [h,r] of [[32.48,25.4],[33.14,24.2],[33.8,23.02],[34.46,21.81],[35.1,20.62],[35.75,19.43],[36.45,18.23]])if(y<h)return r;
    const cy=(36.45+44.17)/2+(4.93**2-17.66**2)/(2*(44.17-36.45));
    return Math.max(4.93,sqrt(Math.max(0,17.66**2+(36.45-cy)**2-(y-cy)**2)));
 }
 const layers=foundation?5:42,segments=foundation?112:84;
 const level=(j:number)=>foundation?-4.5+4.5*j/layers:H+22.52*(1-(1-j/layers)**1.39);
 for(let j=0;j<layers;j++){
   const y=level(j),h=level(j+1),r=foundation?21.1:inner(y),s=foundation?r:inner(h);
   const out=foundation?28.4:outer(y+.001),top=foundation?out:(h<36.46?out:outer(h));
   for(let i=0;i<segments;i++){
     const a=(foundation?0:PI/2)+i*span/4,b=a+span/4;
     const pts=(angle:number)=>[radial(angle,r,y),radial(angle,out,y),radial(angle,top,h),radial(angle,s,h)];
     const [a0,a1,a2,a3]=pts(a),[b0,b1,b2,b3]=pts(b);
     const color=new T.Color(foundation?0xab9275:y<33.4?0xdc9569:y<36?0xedbd89:0xffe2b2)
       .multiplyScalar(.89+.1*sin(i*93+j*26));
     face(a0,b0,b3,a3,color,.77);face(b1,a1,a2,b2,color);
     face(a3,b3,b2,a2,color,1.14);face(a1,b1,b0,a0,color,.58);
     face(a0,a3,a2,a1,color,.89);face(b1,b2,b3,b0,color,.89);
     heights.push(T.MathUtils.lerp(y,h,(i+1)/segments))
   }
 }
 const g=new T.BufferGeometry();
 for(const [name,data,size] of [['position',positions,3],['color',colors,3],['uv',uv,2]] as const)g.setAttribute(name,new T.Float32BufferAttribute(data,size));
 g.setIndex(index);g.computeVertexNormals();
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map:lib.travertine.map,vertexColors:true,side:T.DoubleSide,roughness:.92}));
 mesh.castShadow=mesh.receiveShadow=true;mesh.name=foundation?'Cimiento de hormigón':'Tongadas del hormigón romano';parent.add(mesh);
 return (p:number)=>{
   const count=Math.floor(heights.length*clamp(p));
   mesh.visible=count>0;
   g.setDrawRange(0,count*36);
   return heights[count-1]??level(0)
 }
}
// Hypothetical reconstruction of a Roman lifting rig. The wheel, drum,
// head sheaves, sling and suspended load share a single hoist coordinate.
function hoist(parent:T.Group,lib:PantheonTextureLibrary){
 const site=new T.Group();site.position.set(34,0,0);site.name='Grúa de rueda · hipótesis';parent.add(site);
 const wood=new T.MeshStandardMaterial({map:lib.timberCedar.map,color:0xffe6bc,roughness:.8});
 const iron=new T.MeshStandardMaterial({color:0x493326,roughness:.63,metalness:.45});
 const rope=new T.MeshStandardMaterial({color:0xb39465,roughness:.96});
 const stone=new T.MeshStandardMaterial({map:lib.travertine.map,color:0xc2a182});
 function add<TG extends T.BufferGeometry>(group:T.Group,geo:TG,m:T.Material,x=0,y=0,z=0){
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;group.add(o);return o;
 }
 const mast=new T.Group(),wheel=new T.Group(),basket=new T.Group();site.add(mast,wheel,basket);
 const ground=new Timber(),poles=new Timber(),spokes=new Timber(),load=new Timber();
 add(site,new T.BoxGeometry(15,1,11),stone,1.9,-.5);
 for(const side of [-1,1]){
   const z=side*1.6;
   ground.beam(v(-2,.17,z),v(8,.17,z),.36);
   ground.beam(v(0,.29,z),v(0,3.8,z),.49);
   ground.beam(v(3.2,.3,z),v(0,3.6,z),.32);
   ground.beam(v(7.7,.3,side*4),v(7.7,1.3,side*4),.48);
 }
 ground.beam(v(0,.28,-2),v(0,.28,2),.4);
 ground.beam(v(7.7,.25,-4),v(7.7,.25,4),.4);
 const L=37;
 for(const side of [-1,1])poles.beam(v(0,0,side*1.37),v(0,L,side*.33),.47);
 for(let i=1;i<=16;i++){
   const h=i*2.15,w=1.37-h/L*1.04;
   poles.beam(v(0,h,-w),v(0,h,w),.17);
   if(i<16)poles.beam(v(0,h,i%2?w:-w),v(0,h+2.15,i%2?-.93*w:.93*w),.125);
 }
 const axle=(group:T.Group,x:number,y:number,z:number,r:number,d:number,mat:T.Material)=>{
   const m=add(group,new T.CylinderGeometry(r,r,d,24),mat,x,y,z);m.rotation.x=PI/2;return m;
 }
 axle(mast,0,L,0,.49,1.5,iron);
 wheel.position.set(0,3.56,2.7);
 axle(wheel,0,0,-2.62,.35,6.45,iron);
 for(const side of [-1,1]){
   const z=side*.6;
   for(let j=0;j<20;j++){
     const a=j*PI/10,b=(j+1)*PI/10;
     spokes.beam(v(3*cos(a),3*sin(a),z),v(3*cos(b),3*sin(b),z),.26);
     if(j%2===0)spokes.beam(v(0,0,z),v(3*cos(a),3*sin(a),z),.18,0xedc897);
     if(side===1)spokes.beam(v(2.94*cos(a),2.94*sin(a),-.63),v(2.94*cos(a),2.94*sin(a),.63),.18)
   }
 }
 for(const z of [-.7,.7]){
   axle(wheel,0,0,z,.57,.13,iron);
   add(wheel,new T.TorusGeometry(3,.065,6,56),iron,0,0,z)
 }
 for(let i=-5;i<=5;i++)axle(site,0,3.56,i*.09,.44,.078,rope);
 ground.bake(site,wood,'Bancada');poles.bake(mast,wood,'Pluma');spokes.bake(wheel,wood,'Rueda de pisar');
 add(basket,new T.BoxGeometry(1.76,.94,1.46),stone,0,.73);
 for(const y of [.12,.42,.71]){
   for(const z of [-.8,.8])load.beam(v(-1,y,z),v(1,y,z),.21);
   for(const x of [-.96,.96])load.beam(v(x,y,-.8),v(x,y,.8),.21)
 }
 for(const x of [-.72,.72]){
   load.beam(v(x,.11,-.86),v(x,.11,.86),.22);
   for(const z of [-.8,.8])load.beam(v(x,.11,z),v(0,2.1,0),.066)
 }
 load.bake(basket,wood,'Batea y eslingas');axle(basket,0,2.2,0,.32,.6,iron);
 const cables=Array.from({length:6},()=>add(site,new T.CylinderGeometry(.055,.055,1,7),rope));
 const cable=(i:number,a:T.Vector3,b:T.Vector3)=>{
   const mesh=cables[i],d=b.clone().sub(a);
   mesh.position.lerpVectors(a,b,.5);mesh.scale.y=d.length();mesh.quaternion.setFromUnitVectors(up,d.normalize());
 }
 return (active:boolean,phase:number,height:number)=>{
   site.visible=active;
   if(!active)return;
   const ease=(a:number,b:number)=>T.MathUtils.smoothstep(phase,a,b);
   const swing=ease(.42,.64)-ease(.77,.97);
   const reach=4.5+4.4*swing;
   mast.rotation.z=Math.asin(reach/L);
   const head=sqrt(L*L-reach*reach);
   const y=.04+(height+1.65)*(ease(.02,.42)-ease(.91,1)) -1.62*(ease(.64,.74)-ease(.74,.82));
   wheel.rotation.z=-2*y/.44;
   basket.position.set(-reach,y,0);
   basket.children[0].visible=phase<.74||phase>.992;
   for(let i=0;i<2;i++){
     const side=i?1:-1;
     cable(i,v(-reach,head,.51*side),v(7.7,1.2,4*side));
     cable(i+2,v(-reach+.26*side,head,.03),v(-reach+.26*side,y+2.2,0));
   }
   cable(4,v(-reach,head,.2),v(.27,3.56,.16));
   cable(5,v(-reach,head,-.2),v(.27,3.56,-.16));
 };
}

export function buildYard(lib:PantheonTextureLibrary){
 const group=new T.Group();group.name='Obra · medios auxiliares';
 const posts=falsework(group,lib),lift=hoist(group,lib),base=masonry(group,lib,true),pour=masonry(group,lib);
 const top=new T.Mesh(new T.RingGeometry(21.67,27.75,168),new T.MeshStandardMaterial({map:lib.travertine.map,color:0xb17a52,side:T.DoubleSide}));
 top.rotation.x=-PI/2;top.receiveShadow=true;group.add(top);
 const cap=new T.Mesh(new T.ShapeGeometry(lowerDrumPlan()),top.material);
 cap.rotation.x=-PI/2;cap.receiveShadow=true;group.add(cap);
 const wings=[-1,1].map(side=>{
   const geo=new T.Shape();
   geo.moveTo(3.75*side,-31.49);geo.lineTo(17.06*side,-31.49);
   for(let i=0;i<=24;i++){
     const x=17.06-(17.06-3.75)*i/24;
     geo.lineTo(side*x,-sqrt(27.84**2-x*x));
   }
   geo.closePath();
   const wing=new T.Mesh(new T.ShapeGeometry(geo),top.material);
   wing.rotation.x=-PI/2;wing.receiveShadow=true;group.add(wing);
   return wing;
 });
 for(const obj of [top,cap,...wings]){
   const g=obj.geometry,attr=g.attributes.position,uv=g.attributes.uv;
   for(let j=0;j<attr.count;j++)uv.setXY(j,attr.getX(j)/4,attr.getY(j)/4)
 }
 return {group,update(step:number,p:number){
    base(step===0&&p<.695? .1+.9*clamp(p*1.45):0);
    const y=step===1?12.8*p:step===2?12.8+(30.84-12.8)*p:H;
    top.position.y=cap.position.y=y+.002;
    top.visible=step===2;
    cap.visible=step===1;
    for(const wing of wings){wing.position.y=y+.002;wing.visible=(step===1||step===2)&&y<21.8}
    lift(step===1||step===2,p,y);
    posts(step<3||step>8?0:step===8?3*(1-p):step-3+p);
    const level=pour(step===6?.45*p:step===7?.45+.55*p:0);
    return step<3?y:step>=8?45:level;
 }}
}
