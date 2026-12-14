import * as THREE from 'three';
import { batchPantheon } from '../pantheonDetails';
import { finishStone, StudioRender } from '../StudioRender';
import type { Builder, Layer, Finish, Point } from './builder';

const palette:Record<Exclude<Finish,number>,[number,number,number,string?,number?]>={
  stone:[0xb09576,.83,0,'marble_cliff_05',.9],limestone:[0xd9c6a9,.76,0,'marble_cliff_05',.7],
  marble:[0xf6ebd9,.32,0,'marble_rock_01',.48],plaster:[0xeee7d7,.85,0],ochre:[0xcc904c,.72,0],
  brick:[0x9d5037,.83,0,'church_bricks_03',.97],red:[0x833e34,.51,0,'marble_cliff_01',.77],
  terracotta:[0xb85832,.8,0,'old_sandstone_02',.71],slate:[0x475159,.6,.18],lead:[0x707473,.61,.44],
  copper:[0x557868,.64,.34],bronze:[0x836137,.41,.69],gold:[0xffbd56,.31,.74],iron:[0x36393b,.58,.61],
  steel:[0xd2d8d9,.28,.84],dark:[0x1e1a18,.79,0],timber:[0x603825,.61,0],oak:[0xac7449,.6,0],
  glass:[0x526d73,.12,.43],water:[0x4a726d,.14,.53],grass:[0x6a7645,.95,0,'rough_plaster_03',.82],
  paving:[0xb8aa98,.83,0,'cobblestone_square',.8],concrete:[0xb6b1a6,.91,0,'grey_plaster_02',.61],
  green:[0x29544b,.36,0,'marble_rock_03',1.12]
};
export const layerKeys = ['site','structure','envelope','roof','ornament'] as const;
export type Pose = [Point,Point,number];

export function fabricate(draw:(b:Builder)=>void,studio:StudioRender) {
  const root = new THREE.Group();
  const layers={} as Record<Layer,THREE.Group>;
  for(const id of layerKeys){
    const g=layers[id]=new THREE.Group();
    g.name=id;
    root.add(g);
  }
  let layer:Layer='structure', stack=layers.structure;
  const transform=new THREE.Matrix4();
  const shapes=new Map<string,THREE.BufferGeometry>();
  const materials=new Map<Finish,THREE.MeshStandardMaterial>();
  function material(m:Finish){
    if(!materials.has(m)){
      const [color,roughness,metalness,map='plaster_grey_04',power=.22] = typeof m==='number' ?
        [m,.75,0] as const : palette[m];
      const surface=new THREE.MeshStandardMaterial({color,roughness,metalness,side:THREE.DoubleSide});
      if(m==='glass'){ surface.transparent=true; surface.opacity=.75;surface.depthWrite=false;surface.envMapIntensity=1.38; }
      else if(m==='water'){surface.envMapIntensity=1.37;}
      else if(metalness<.4)finishStone(surface,studio.texture(map),studio.texture('rough_plaster_03'),
        m==='paving'?.53:m==='brick'?.34:.32,power);
      materials.set(m,surface);
    }
    return materials.get(m)!;
  }
  function cached(id:string,fn:()=>THREE.BufferGeometry){
    if(!shapes.has(id))shapes.set(id,fn());
    return shapes.get(id)!;
  }
  function mesh(m:Finish,geometry:THREE.BufferGeometry,x=0,y=0,z=0){
    const o=new THREE.Mesh(geometry,material(m));
    o.position.set(x,y,z);
    o.castShadow=m!=='glass'&&m!=='water';
    o.receiveShadow=true;
    o.userData.elementId=layer;
    stack.add(o);
    return o;
  }
  function box(m:Finish,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
    const o=mesh(m,cached('box',()=>new THREE.BoxGeometry()),x,y,z);
    o.scale.set(w,h,d);
    o.rotation.y=angle;
    return o;
  }
  function cyl(m:Finish,x:number,y:number,z:number,r:number,h:number,rt=r,n=32) {
    const bottom=Math.max(.00001,r);
    const o=mesh(m,cached('cyl'+[rt/bottom,n],()=>new THREE.CylinderGeometry(rt/bottom,1,1,n)),x,y,z);
    o.scale.set(bottom,h,bottom);return o;
  }
  function connector(m:Finish,a:Point,b:Point,w:number,d:number,rod=false,n=12){
    const dir=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const center = new THREE.Vector3(...b).lerp(new THREE.Vector3(...a),.5);
    const o=rod?cyl(m,center.x,center.y,center.z,w,dir.length(),w,n):
      box(m,center.x,center.y,center.z,w,dir.length(),d);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return o;
  }
  const views:Partial<Record<'orbit'|'detail',Pose>>={};
  let cut=1.5;
  const builder:Builder={
    mesh,box,cyl,
    ball(m,x,y,z,rx,ry,rz) {
      const o=mesh(m,cached('ball',()=>new THREE.SphereGeometry(1,20,14)),x,y,z);
      o.scale.set(rx,ry,rz);return o;
    },
    torus(m,x,y,z,r,t){
      return mesh(m,cached('ring'+[r,t],()=>new THREE.TorusGeometry(r,t,10,64).rotateX(-Math.PI/2)),x,y,z);
    },
    arch(m,x,y,z,r,t,d,h=r){
      return mesh(m,cached('arch'+[r,t,d,h],()=>{
        const sh=new THREE.Shape();
        sh.absellipse(0,0,r+t,h+t,0,Math.PI,false,0);
        sh.lineTo(-r,0);
        sh.absellipse(0,0,r,h,Math.PI,0,true,0);
        sh.closePath();
        return new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:18}).translate(0,0,-d/2);
      }),x,y,z);
    },
    dome(m,x,y,z,rx,h,rz=rx){
      const o=mesh(m,cached('dome',()=>new THREE.SphereGeometry(1,64,28,0,2*Math.PI,0,Math.PI/2)),x,y,z);
      o.scale.set(rx,h,rz);return o;
    },
    beam:(m,a,b,w,d=w)=>connector(m,a,b,w,d),
    rod:(m,a,b,w,n)=>connector(m,a,b,w,w,true,n),
    group(x,y,z,ry,fn){
      const prev=stack,local=transform.clone();
      transform.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x,y,z));
      stack=new THREE.Group();
      stack.applyMatrix4(transform);
      layers[layer].add(stack);
      fn(); stack=prev; transform.copy(local);
    },
    layer(id,fn){const prev=layer;layer=id;builder.group(0,0,0,0,fn);layer=prev;},
    view:(p,t,f=40)=>{views.orbit=[p,t,f];},
    detail:(p,t,f=48)=>{views.detail=[p,t,f];},
    plan:y=>{cut=y;},
  };
  draw(builder);
  for(const g of Object.values(layers)) batchPantheon(g,new Set());
  const bounds = new THREE.Box3();
  for(const id of layerKeys)if(id!=='site')bounds.expandByObject(layers[id]);
  const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  return {root,layers,materials,views,cut,size,center,bounds};
}
