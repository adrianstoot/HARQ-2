import * as T from 'three';
import type { PBRTextureSet } from './pantheonTextures';

export type Mat = T.MeshStandardMaterial;
export type Finish = (id: string, tex: PBRTextureSet|null, p?: { color?: number; roughness?:number; metalness?: number; bumpScale?:number; emissive?:number; emissiveIntensity?:number }) => Mat;
export type Tag = (o:T.Group,id:string,cast?:boolean,receive?:boolean)=>T.Object3D;
export const pair = [-1,1];
export const { PI,cos,sin,sqrt } = Math;

export function archShape(x:number, y:number, w:number, h:number, rise=w/2) {
  const sh = new T.Shape();
  sh.moveTo(x-w/2,y);
  sh.lineTo(x-w/2,y+h-rise);
  sh.absellipse(x,y+h-rise,w/2,rise,PI,0,true,0);
  sh.lineTo(x+w/2,y);
  sh.closePath();
  return sh;
}
export function extrude(sh:T.Shape, depth:number) {
  const geo=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:18}).translate(0,0,-depth/2);
  const {uv}=geo.attributes;
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/6,uv.getY(i)/6);
  return geo;
}
export function wall(w:number,h:number,d:number,holes:number[][]) {
  const sh=new T.Shape();
  sh.moveTo(-w/2,0);
  sh.lineTo(w/2,0); sh.lineTo(w/2,h); sh.lineTo(-w/2,h); sh.closePath();
  holes.forEach(([x,y,a,b,r])=>sh.holes.push(archShape(x,y,a,b,r)));
  return extrude(sh,d);
}
export function archGeo(r:number, rise:number, trim:number, depth:number) {
  const sh=new T.Shape();
  sh.absellipse(0,0,r+trim,rise+trim,0,PI,false,0);
  sh.lineTo(-r,0);
  sh.absellipse(0,0,r,rise,PI,0,true,0);
  sh.closePath();
  return extrude(sh,depth);
}

// Collapse repeated components inside each selectable, mode-specific group.
// Group transforms are baked before the scene applies its cutaway or explosion.
export class Masonry {
  private geo = new Map<string,T.BufferGeometry>();
  private cube = new T.BoxGeometry();
  private post = new T.CylinderGeometry(1,1,1,10);
  private orb = new T.SphereGeometry(1,10,7);
  group(parent:T.Group,x:number,y:number,z:number,angle=0) {
    const g=new T.Group();
    g.position.set(x,y,z); g.rotation.y=angle;
    parent.add(g);
    return g;
  }
  cached(key:string, make:()=>T.BufferGeometry) {
    if(!this.geo.has(key)) this.geo.set(key,make());
    return this.geo.get(key)!;
  }
  put(g:T.Group, geo:T.BufferGeometry, mat:Mat, x:number,y:number,z:number, angle=0) {
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z); m.rotation.y=angle; g.add(m);
    return m;
  }
  box(g:T.Group,m:Mat,x:number,y:number,z:number,w:number,h:number,d:number,angle=0) {
    const mesh=this.put(g,this.cube,m,x,y,z,angle);
    mesh.scale.set(w,h,d);
    return mesh;
  }
  rod(g:T.Group,m:Mat,x:number,y:number,z:number,r:number,h:number) {
    const mesh=this.put(g,this.post,m,x,y,z);
    mesh.scale.set(r,h,r); return mesh;
  }
  ball(g:T.Group,m:Mat,x:number,y:number,z:number,r:number,h:number,d:number) {
    const mesh=this.put(g,this.orb,m,x,y,z);
    mesh.scale.set(r,h,d);
    return mesh;
  }
  arch(g:T.Group,m:Mat,x:number,y:number,z:number,r:number,trim:number,d:number,rise=r) {
    const geo=this.cached([r,rise,trim,d].join('/'),()=>archGeo(r,rise,trim,d));
    return this.put(g,geo,m,x,y,z);
  }
  window(g:T.Group, m:Mat, glass:Mat, x:number,y:number,z:number,w:number,h:number,depth:number, bars=3) {
    const r=w/2, base=h-r;
    const pane = this.cached('glass'+w+'/'+h,()=>new T.ShapeGeometry(archShape(0,0,w,h)));
    this.put(g,pane,glass,x,y,z);
    this.arch(g,m,x,y+base,z,r,.11,depth);
    for(const side of pair) this.box(g,m,x+side*(r+.054),y+base/2,z,.11,base,depth);
    this.box(g,m,x,y-.06,z,w+.34,.12,depth+.13);
    for(let i=1;i<bars;i++){
      const off=w*(i/bars-.5);
      const H=base+sqrt(r*r-off*off);
      this.box(g,m,x+off,y+H/2,z,.049,H,.13);
    }
    for(let i=1;i<=Math.floor(base/.65);i++) this.box(g,m,x,y+base*i/Math.floor(base/.65),z,w,.05,.14);
    for(let i=1;i<6;i++) {
      const t=PI*i/6;
      this.box(g,m,x+r*cos(t)/2,y+base+r*sin(t)/2,z,r,.038,.12).rotation.z=t;
    }
  }
  finish(g:T.Group) {
    g.updateMatrixWorld(true);
    const inverse=g.matrixWorld.clone().invert();
    const groups=new Map<string,T.Mesh[]>();
    g.traverse(o=>{
      if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||Array.isArray(o.material))return;
      const key=o.geometry.id+'/'+o.material.id;
      const list=groups.get(key)??[];
      list.push(o); groups.set(key,list);
    });
    for(const list of groups.values()) {
      if(list.length<2)continue;
      const batch=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
      list.forEach((m,i)=>{
        batch.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
        m.removeFromParent();
      });
      g.add(batch);
    }
    return g;
  }
}

