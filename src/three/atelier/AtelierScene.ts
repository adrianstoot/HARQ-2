import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { VisitControls } from '../VisitControls';
import { StudioRender } from '../StudioRender';
import { fabricate, type Pose } from './fabric';
import type { Builder, Layer } from './builder';
import { modern } from './modern';
import { classical } from './classical';
import { courts } from './courts';
import { europe } from './europe';

export const models:Record<string,(b:Builder)=>void>={...modern,...classical,...courts,...europe};
export type View='orbit'|'detail'|'section'|'plan2d'|'elevation';
export class AtelierScene {
  private scene=new THREE.Scene();
  private camera=new THREE.PerspectiveCamera(42,1,.04,3000);
  private renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  private optics:StudioRender;
  private controls:OrbitControls;
  private resizeObs:ResizeObserver;
  private model:ReturnType<typeof fabricate>;
  private ground:THREE.Mesh;
  private sun=new THREE.DirectionalLight(0xffefd7,3.8);
  private plane=new THREE.Plane();
  private preset:View='orbit';
  private clay=new THREE.MeshStandardMaterial({color:0xe9e5db,roughness:.8,side:THREE.DoubleSide});
  private theme:string;
  private base=40;
  private extent:number;
  private tween?:{pos:THREE.Vector3;target:THREE.Vector3;from:THREE.Vector3;start:THREE.Vector3;t:number};
  private disposed=false;
  readonly visit:VisitControls;
  constructor(private container:HTMLElement, id:string, options:{quality:string,theme:string}){
    const {renderer,camera,scene,sun}=this;
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled=true;
    container.appendChild(renderer.domElement);
    const ultra=options.quality==='ultra';
    this.theme=options.theme;
    this.controls=new OrbitControls(camera,renderer.domElement);
    this.controls.minDistance=.11;
    this.controls.enableDamping=true;
    this.controls.dampingFactor=.11;
    this.controls.maxPolarAngle=Math.PI*.999;
    this.controls.addEventListener('start',()=>this.tween=undefined);
    this.ground=new THREE.Mesh(new THREE.CircleGeometry(1,128).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial());
    this.ground.receiveShadow=true;this.ground.position.y=id==='capitolio'?-4.54:id==='crystal-palace'?-.69:-.09;
    scene.add(this.ground,sun,sun.target,new THREE.HemisphereLight(0xfffaff,0x948572,.69));
    this.optics=new StudioRender(renderer,scene,camera,sun,this.ground,ultra,'atelier');
    this.model=fabricate(models[id],this.optics);
    if(id==='crystal-palace') {
      const glass=this.model.materials.get('glass');
      if(glass)glass.opacity=.39;
    }
    const {size,center,root,bounds}=this.model;
    scene.add(root);
    const a=this.extent=Math.max(size.x,size.y,size.z);
    this.optics.setExtent(a);
    this.ground.scale.setScalar(7*a);
    this.controls.maxDistance=a*4.8;
    this.camera.far=a*11;
    this.camera.near=Math.max(.035,a/1800);
    sun.target.position.copy(center);sun.castShadow=true;
    const sc=sun.shadow.camera,rad=a*.8;
    Object.assign(sc,{left:-rad,right:rad,top:rad,bottom:-rad,near:.01,far:4*a});
    sc.updateProjectionMatrix();sun.shadow.mapSize.setScalar(ultra?4096:2048);
    sun.shadow.bias=-.00015;sun.shadow.normalBias=a*.00035;
    this.visit=new VisitControls(renderer,camera,this.controls,bounds.max.y*1.04,this.optics.invalidate);
    this.controls.addEventListener('change',this.optics.motion);
    this.setSunHour(10.3);
    this.setCameraPreset('orbit',false);
    this.resizeObs=new ResizeObserver(this.resize);this.resizeObs.observe(container);
    this.resize();
    renderer.setAnimationLoop(this.frame);
  }
  setTheme(t:string){this.theme=t;this.optics.invalidate();}
  setLayerVisible(k:Layer,value:boolean){this.model.layers[k].visible=value;this.optics.invalidate();}
  setSunHour(hour:number){
    const angle=(hour-7)*Math.PI/12;
    this.sun.position.set(Math.cos(angle),.22+.83*Math.sin(angle),.67).normalize().multiplyScalar(this.extent*1.86).add(this.model.center);
    this.sun.color.set(0xffc486).lerp(new THREE.Color(0xfff4e3),Math.sin(angle));
    this.sun.intensity=2.16+1.84*Math.sin(angle);
    this.optics.invalidate();
  }
  setRenderMode(mode:'material'|'maqueta'){
    this.scene.overrideMaterial=mode==='maqueta'?this.clay:null;
    this.optics.invalidate();
  }
  setCameraPreset(key:View,animate=true){
    this.preset=key;
    const {center:c,size:s,views,materials,cut}=this.model;
    const D=this.extent;
    const poses:Record<View,Pose>={
      orbit:views.orbit??[[D*.74,D*.8,D*1.2],c.toArray(),43],
      detail:views.detail??[[0,c.y,D*.83],c.toArray(),45],
      plan2d:[[c.x,Math.max(s.z*1.65,s.x*1.06)+s.y,c.z+.0001],c.toArray(),39],
      section:[[c.x,c.y,c.z+Math.max(s.y*1.93,s.x*1.09)],c.toArray(),39],
      elevation:[[c.x,c.y,c.z+Math.max(s.y*2.35,s.x*1.47)+s.z/2],c.toArray(),31],
    };
    const [eye,target,fov]=poses[key];
    this.base=fov;
    const cutting=key==='plan2d'||key==='section';
    if(key==='section')this.plane.set(new THREE.Vector3(0,0,-1),c.z);
    else this.plane.set(new THREE.Vector3(0,-1,0),cut);
    for(const m of [...materials.values(),this.clay]){
      m.clippingPlanes=cutting?[this.plane]:[]; m.clipShadows=cutting;m.needsUpdate=true;
    }
    this.ground.visible=!cutting;
    if(animate)this.tween={pos:new THREE.Vector3(...eye),target:new THREE.Vector3(...target),
      from:this.camera.position.clone(),start:this.controls.target.clone(),t:performance.now()};
    else {
      this.camera.position.set(...eye);this.controls.target.set(...target);this.controls.update();
    }
    this.fit();this.optics.invalidate();
  }
  private fit(){
    const a=this.camera.aspect, width=this.preset==='detail'?1.1:1.55;
    this.camera.fov=360/Math.PI*Math.atan(Math.tan(this.base*Math.PI/360)*Math.max(1,width/a));
    this.camera.updateProjectionMatrix();
  }
  private resize=()=>{
    if(this.disposed)return;
    const {clientWidth:w,clientHeight:h}=this.container;
    if(!w||!h)return;
    this.camera.aspect=w/h;this.fit();
    this.renderer.setSize(w,h);
    this.optics.invalidate();
  };
  private frame=()=>{
    if(this.disposed)return;
    if(this.tween){
      const {pos,target,from,start,t}=this.tween;
      const s=THREE.MathUtils.smoothstep(performance.now()-t,0,660);
      this.camera.position.lerpVectors(from,pos,s);
      this.controls.target.lerpVectors(start,target,s);
      if(s===1)this.tween=undefined;
    }
    this.visit.tick();this.controls.update();
    this.optics.style(this.theme,!!this.scene.overrideMaterial,this.ground.visible);
    this.optics.render();
  };
  capture4K(){
    if(this.tween){this.setCameraPreset(this.preset,false);this.tween=undefined;}
    return this.optics.capture();
  }
  dispose(){
    this.disposed=true;this.renderer.setAnimationLoop(null);
    this.resizeObs.disconnect();this.controls.dispose();this.optics.dispose();this.visit.dispose();
    this.scene.traverse(o=>{
      if(o instanceof THREE.InstancedMesh)o.dispose();
      if(o instanceof THREE.Mesh)o.geometry.dispose();
    });
    this.model.materials.forEach(m=>m.dispose());this.clay.dispose();
    (this.ground.material as THREE.Material).dispose();
    this.renderer.dispose();this.renderer.domElement.remove();
  }
}
