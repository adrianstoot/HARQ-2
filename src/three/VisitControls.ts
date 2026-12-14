import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class VisitControls {
  constrain?:(p:THREE.Vector3,old:THREE.Vector3)=>void;
  private keys=new Set<string>();
  private walking=false;
  private pointer:number|null=null;
  private last=0;
  private phi=0;
  private theta=0;
  private limits:number[]=[];
  private code=new AbortController();
  private clip=new THREE.Plane(new THREE.Vector3(0,-1,0),0);
  constructor(private renderer:THREE.WebGLRenderer,private camera:THREE.PerspectiveCamera,
    private controls:OrbitControls, private level:number,private changed:()=>void, private rotunda=false){
    const options={signal:this.code.signal};
    const canvas=renderer.domElement;
    window.addEventListener('keydown',e=>{
      if(!this.walking||canvas.closest('[inert]')||e.ctrlKey||e.altKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement)?.tagName))return;
      if(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ShiftLeft','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code)){
        this.move(e.code,true);e.preventDefault();
      }
    },options);
    window.addEventListener('keyup',e=>this.keys.delete(e.code),options);
    window.addEventListener('blur',()=>this.keys.clear(),options);
    canvas.addEventListener('pointerdown',e=>{
      if(!this.walking)return;
      this.pointer=e.pointerId;canvas.setPointerCapture(e.pointerId);
    },options);
    canvas.addEventListener('pointermove',e=>{
      if(!this.walking||this.pointer!==e.pointerId)return;
      this.theta-=e.movementX*.003;
      this.phi=THREE.MathUtils.clamp(this.phi-e.movementY*.003,-1.47,1.47);
      this.orient();
    },options);
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>this.pointer=null,options);
  }
  setCut(amount:number|null) {
    this.clip.constant=(amount??1)*this.level;
    this.renderer.clippingPlanes=amount===null?[]:[this.clip];
    this.changed();
  }
  setWalking(value:boolean) {
    if(this.walking===value)return;
    const c=this.controls;
    this.walking=value;
    this.keys.clear();
    this.pointer=null;
    c.enabled=!value;
    if(value){
      this.limits=[c.minDistance,c.maxPolarAngle,this.camera.fov,this.camera.near];
      c.minDistance=.02;c.maxPolarAngle=Math.PI;
      this.camera.fov=Math.max(this.camera.fov,66);this.camera.near=.04;
      const dir=this.camera.getWorldDirection(new THREE.Vector3());
      this.phi=Math.asin(dir.y);this.theta=Math.atan2(-dir.x,-dir.z);this.last=performance.now();
      this.orient();
    }else{
      [c.minDistance,c.maxPolarAngle,this.camera.fov,this.camera.near]=this.limits;
      c.target.copy(this.camera.position).addScaledVector(this.camera.getWorldDirection(new THREE.Vector3()),Math.max(c.minDistance,4));
    }
    this.camera.updateProjectionMatrix();this.changed();
  }
  private orient(){
    const dx=Math.cos(this.phi);
    this.controls.target.set(-Math.sin(this.theta)*dx,Math.sin(this.phi),-Math.cos(this.theta)*dx).add(this.camera.position);
    this.camera.lookAt(this.controls.target);this.controls.update();
  }
  get moving(){return this.walking && this.keys.size>0}
  move(key:string, pressed:boolean) {
    if (pressed) {
      if(!this.keys.size)this.last=performance.now();
      this.keys.add(key);
      this.changed();
    }
    else this.keys.delete(key);
  }
  tick(){
    if(!this.walking)return;
    const now=performance.now();
    const d=Math.min(.06,(now-this.last)/1000)*(this.keys.has('ShiftLeft')?12:2.9);
    this.last=now;
    if(!this.keys.size)return;
    const down=(key:string,alt='')=>Number(this.keys.has(key)||this.keys.has(alt));
    const s=down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),r=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
    const x=Math.sin(this.theta),z=Math.cos(this.theta);
    const old=this.camera.position.clone();
    this.camera.position.addScaledVector(new THREE.Vector3(r*z-s*x,down('KeyE')-down('KeyQ'),-s*z-r*x).normalize(),d);
    const p=this.camera.position;
    if(this.constrain)this.constrain(p,old);
    else if(this.rotunda) {
      // Preserve eye height and keep the path clear of altars and shafts.
      p.y=1.68;
      const limit=Math.max(1,Math.hypot(p.x,p.z)/(p.z>0&&Math.abs(p.x)<2.8?19.35:17.7));
      p.x/=limit;p.z/=limit;
    } else p.y=Math.max(.35,p.y);
    this.orient();
  }
  dispose(){this.code.abort();}
}
