import {finishChapels,terrain,cistern,northStair,fitNorthOpening,stairLevel} from './chapelGround';
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import * as gl from './chapelShaders';
import {VisitControls} from './VisitControls';
import {solarPosition} from './solar';

const path='assets/ronchamp/';
const layers=['shell','towers','walls','glass','door','furniture','floor'];
const level=[12,8,4,6,2,1,0];
const layer=(id:number)=>id===12||id===3?0:id===1||id===2?1:id===0?2:id>=30&&id<=49?3:id===5||id===11?6:5;
type BufferType=Float32ArrayConstructor|Uint32ArrayConstructor|Uint8ArrayConstructor|Int16ArrayConstructor;

async function binary(file:string,types:BufferType[],signal:AbortSignal){
  const res=await fetch(path+file+'.bin',{signal});
  if(!res.ok||!res.body)throw Error(file);
  const buffer=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const data=new DataView(buffer);
  let p=0;
  return types.map(Type=>{
    const size=data.getUint32(p,true);p+=4;
    const values=new Type(buffer,p,size/Type.BYTES_PER_ELEMENT);p+=size;
    return values;
  });
}

// Keep the original survey coordinates (east, north, elevation) in the light atlas.
// Three.js cameras, movement and the study tools use Y up.
export class RonchampScene {
  scene=new T.Scene();
  renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  camera=new T.PerspectiveCamera(36,1,.04,320);
  controls=new OrbitControls(this.camera,this.renderer.domElement);
  visit=new VisitControls(this.renderer,this.camera,this.controls,22,()=>this.invalidate());
  private outside=new T.Group();
  private base=new T.Group();
  private groups=layers.map(()=>new T.Group());
  private hinge=new T.Group();
  private textures:T.Texture[]=[];
  private code=new AbortController();
  private observer=new ResizeObserver(()=>this.resize());
  private dirty=true;
  private u:Record<string,T.IUniform>={
    cut:{value:-100},plan:{value:100},clay:{value:0},hingeAngle:{value:0},eye:{value:0},time:{value:0},ev:{value:1},
    warmth:{value:new T.Vector3(1,1,1)},sun:{value:new T.Vector3()},localEye:{value:new T.Vector3()}
  };
  private exposure=1;
  private last=0;
  private floor!:Int16Array;
  private clearance!:Uint8Array;
  private trees:number[][]=[];
  private hour=12;
  private indoor=false;
  private timer=0;
  private fullResolution=Promise.resolve();
  private settleAt=0;
  private stillRatio=1;
  onFrame=()=>{};
  constructor(private host:HTMLElement,private pick:(id:string|null)=>void){
    this.scene.background=new T.Color(0x171716);
    this.scene.add(this.outside,this.base,...this.groups);
    this.base.rotation.x=-Math.PI/2;
    this.outside.visible=false;
    this.outside.rotation.x=-Math.PI/2;
    const {domElement:canvas}=this.renderer;
    host.appendChild(canvas);
    this.camera.position.set(44,23,61);
    this.controls.target.set(4,8,-3);
    this.controls.enableDamping=true;
    this.controls.maxDistance=166;
    this.controls.minDistance=.2;
    this.controls.maxPolarAngle=Math.PI*.94;
    this.controls.addEventListener('change',this.invalidate);
    this.controls.update();
    this.observer.observe(host);this.resize();
    let x=0,y=0;
    canvas.onpointerdown=e=>{x=e.clientX;y=e.clientY};
    canvas.onpointerup=e=>{
      if(this.outside.visible||Math.hypot(e.clientX-x,e.clientY-y)>5)return;
      const ray=new T.Raycaster(),rect=canvas.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2((x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height),this.camera);
      const hit=ray.intersectObjects(this.groups.filter(g=>g.visible)).find(h=>-h.point.z>=this.u.cut.value&&h.point.y<=this.u.plan.value);
      pick(hit?.object.userData.part||null);
    };
  }
  async load(progress:(n:number)=>void){
    const signal=this.code.signal;
    let done=0;
    const step=()=>progress(Math.min(99,++done*5));
    const images=['light','roof','stone','wall','wood','lime','detail','inside','sky','shade','gravel','grass','turf','border','forest'];
    const geometry=Promise.all([
      binary('chapel',[Float32Array,Uint32Array],signal),binary('door',[Float32Array,Uint32Array],signal),
      binary('field',[Float32Array,Uint8Array,Uint8Array],signal),binary('crown',[Float32Array,Uint32Array],signal)
    ]);
    const progressive=['light','detail','stone','shade','gravel','grass','turf'];
    const bitmap=async(file:string)=>{
      const res=await fetch(path+file,{signal});
      if(!res.ok)throw Error(file+' '+res.status);
      return createImageBitmap(await res.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
    };
    const [[main,door,field,crown]]=await Promise.all([geometry,
      ...images.map(async name=>{
        const file=name+(name==='border'?'.png':name==='forest'?'.webp':'.jpg');
        const bmp=await bitmap((progressive.includes(name)?'preview/':'')+file);
        if(signal.aborted){bmp.close();return}
        const t=new T.Texture(bmp);
        t.flipY=false;t.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());
        if(!['light','shade','forest','border'].includes(name))t.wrapS=T.RepeatWrapping;
        if(!['light','shade','forest','border','sky','inside'].includes(name))t.wrapT=T.RepeatWrapping;
        t.needsUpdate=true;this.textures.push(t);this.u[name]={value:t};step();
      }),
      fetch(path+'agx.rgb',{signal}).then(r=>r.arrayBuffer()).then(buf=>{
        const lut=new T.Data3DTexture(new Uint8Array(buf),48,48,48);
        lut.format=T.RGBAFormat;lut.minFilter=lut.magFilter=T.LinearFilter;lut.needsUpdate=true;
        this.textures.push(lut);this.u.agx={value:lut};step();
      }),
      binary('walk',[Int16Array,Uint8Array],signal).then(([a,b])=>{this.floor=a as Int16Array;this.clearance=b as Uint8Array}),
      fetch(path+'trees.json',{signal}).then(r=>r.json()).then(data=>this.trees=data)
    ]);
    signal.throwIfAborted();
    fitNorthOpening(main[0] as Float32Array);
    const tank=cistern(),stair=northStair(this.floor,this.clearance);
    for(const [vertices,indices] of [main,door,crown,finishChapels(this.floor),tank,stair]){
      const packed=new T.InterleavedBuffer(vertices,15);
      const sets=layers.map(()=>[] as number[]);
      for(let j=0;j<indices.length;j+=3){
        const id=vertices[indices[j]*15+8];
        const x=vertices[indices[j]*15],y=vertices[indices[j]*15+1],z=vertices[indices[j]*15+2];
        // The original basin inserts were flat placeholder wedges.
        if(vertices===main[0]&&id===3&&(x< -12&&z<2.1||
          z>5.6&&z<6.85&&Math.min(x,vertices[indices[j+1]*15],vertices[indices[j+2]*15])< -12.59))continue;
        if(vertices===main[0]&&x>=7.98&&x<13&&y>15.45&&((id===3&&z<3.1)||(id===6&&z<4.2)||(id===10&&z<5)))continue;
        const basin=x< -11.2&&z<2.3;
        const group=vertices===door[0]?4:basin?6:vertices===stair[0]?2:layer(id);
        sets[group].push(indices[j],indices[j+1],indices[j+2]);
      }
      sets.forEach((triangles,i)=>{
        if(!triangles.length)return;
        const geo=new T.BufferGeometry();
        const attr=(name:string,n:number,p:number)=>geo.setAttribute(name,new T.InterleavedBufferAttribute(packed,n,p));
        attr('position',3,0);attr('normal',3,3);attr('atlas',2,6);attr('surface',1,8);attr('base',3,9);attr('indirect',3,12);
        geo.setIndex(triangles);
        const mesh=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:gl.vertex,fragmentShader:gl.surface,side:T.DoubleSide,
          uniforms:{...this.u,lift:{value:0},selected:{value:0}}}));
        mesh.userData.part=layers[i];
        mesh.rotation.x=-Math.PI/2;
        if(i===4){
          this.hinge.position.set(-2.766,.412,1.965);
          mesh.position.copy(this.hinge.position).negate();
          this.hinge.add(mesh);this.groups[i].add(this.hinge);
        }else this.groups[i].add(mesh);
      });step();
    }
    const environment=(g:T.BufferGeometry,v:string,f:string)=>{
      const mesh=new T.Mesh(g,new T.ShaderMaterial({vertexShader:v,fragmentShader:f,side:T.DoubleSide,uniforms:this.u}));
      mesh.frustumCulled=false;this.outside.add(mesh);return mesh;
    };
    const sky=environment(new T.BoxGeometry(2,2,2),gl.skyVertex,gl.sky);
    sky.material.depthWrite=false;sky.renderOrder=5;
    const track=new T.DataTexture(field[1] as Uint8Array,945,945,T.RedFormat);
    track.minFilter=track.magFilter=T.LinearFilter;track.needsUpdate=true;
    this.textures.push(track);this.u.trackMap={value:track};
    const ground=environment(terrain(false,this.floor),gl.field,gl.grass);
    ground.material.uniforms={...this.u,studio:{value:0}};
    const table=new T.Mesh(terrain(true,this.floor),new T.ShaderMaterial({
      vertexShader:gl.field,fragmentShader:gl.grass,uniforms:{...this.u,studio:{value:1}}
    }));
    const plinth=new T.Mesh(new T.BoxGeometry(47,33,2.172),new T.MeshBasicMaterial({color:0x393631}));
    plinth.position.set(5,3,-.681);
    // Keep the plinth hollow above the deep floor of the choir.
    plinth.geometry.setIndex([...plinth.geometry.index!.array].filter((_,i)=>i<24||i>=30));
    this.base.add(table,plinth);
    const forest=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry();
    forest.setIndex(quad.index);forest.setAttribute('position',quad.attributes.position);forest.setAttribute('uv',quad.attributes.uv);
    forest.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(this.trees.flatMap(([k,x,y,h])=>[x,y,h,k])),4));
    forest.setAttribute('sizeAngle',new T.InstancedBufferAttribute(new Float32Array(this.trees.flatMap(row=>[row[4],row[6],row[7]])),3));
    forest.instanceCount=this.trees.length;
    environment(forest,gl.trees,gl.leaves);
    this.visit.constrain=(pos,old)=>{
      const x=pos.x,y=-pos.z,dx=x+2.766,dy=y+1.965;
      const a=this.u.hingeAngle.value;
      if(Math.hypot(x+13.35,y-5.71)<2.73||Math.hypot(x-5,y)>41||Math.abs(y)>37||this.trees.some(([,tx,ty,,s])=>Math.hypot(x-tx,y-ty)<.29+.36*s)
         ||this.clearance[this.index(x,y)]<22||
         (x>7.72&&x<15.68&&y>15.6&&y<17.5&&Math.abs(this.height(x,-y)-this.height(old.x,old.z))>.32)||
         (Math.abs(Math.cos(a)*dx+Math.sin(a)*dy)<1.86&&Math.abs(Math.cos(a)*dy-Math.sin(a)*dx)<.355))pos.copy(old);
      pos.y=this.height(pos.x,pos.z);
    };
    this.hinge.rotation.y=-1.55;
    this.setSunHour(12);this.renderer.setAnimationLoop(this.frame);step();
    const upgrade=async()=>{
      while(progressive.length&&!signal.aborted){
        const name=progressive.shift()!;
        try {
          const bmp=await bitmap(name+'.jpg');
          if(signal.aborted){bmp.close();return}
          const t=this.u[name].value as T.Texture;
          t.dispose();
          (t.image as ImageBitmap).close();
          t.image=bmp;t.needsUpdate=true;
          this.invalidate();
        } catch(error){if(!signal.aborted)console.warn(name,error)}
      }
    };
    this.fullResolution=Promise.all([upgrade(),upgrade()]).then(()=>{});
  }
  private index(x:number,y:number){return x< -20||x>30||Math.abs(y)>25?-1:Math.round((x+20)*25)+1251*Math.round((y+25)*25)}
  height(x:number,z:number){return (stairLevel(x,-z)??(this.floor[this.index(x,-z)]??410)*.001)+1.68}
  private resize(){
    const w=this.host.clientWidth||1,h=this.host.clientHeight||1;
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
    this.stillRatio=Math.min(window.devicePixelRatio*1.35,2,Math.sqrt(4e6/(w*h)));
    this.renderer.setPixelRatio(this.stillRatio);
    this.renderer.setSize(w,h);this.invalidate();
  }
  invalidate=()=>{this.dirty=true};
  insideNave(p:T.Vector3){
    return p.y<8&&((p.x>-10.9&&p.x<16.55&&p.z>=-13&&p.z<.12+.107*p.x)||
      (p.x< -4.9&&p.x>-10.8&&p.z>=0&&p.z<7.7)||
      (p.x> -5.1&&p.x<7.4&&p.z< -11.2&&p.z> -15));
  }
  private frame=(now:number)=>{
    const dt=Math.min(.08,(now-this.last)/1000);this.last=now;
    if(document.hidden||this.host.closest('[inert]'))return;
    this.visit.tick();this.onFrame();if(this.controls.enabled)this.controls.update();
    const p=this.camera.position;
    const close=this.outside.visible&&Math.hypot(p.x+2.766,p.z-1.965)<5.15;
    const next=close?0:-1.55;
    const inside=this.outside.visible&&this.insideNave(p);
    const eye=inside?1:0;
    if(Math.abs(this.hinge.rotation.y-next)>.001||Math.abs(this.u.eye.value-eye)>.002){
      this.hinge.rotation.y=T.MathUtils.damp(this.hinge.rotation.y,next,5,dt);
      this.u.eye.value=T.MathUtils.damp(this.u.eye.value,eye,4,dt);
      this.dirty=true;
    }
    if(this.dirty)this.settleAt=now+160;
    if(this.settleAt&&now>=this.settleAt){this.settleAt=0;this.dirty=true}
    if(!this.dirty&&(!this.outside.visible||now-this.timer<(inside?200:83)))return;
    const w=this.host.clientWidth,h=this.host.clientHeight;
    if(!w||!h)return;
    const ratio=this.settleAt?Math.min(this.stillRatio,Math.sqrt(1400000/(w*h))):this.stillRatio;
    if(Math.abs(this.renderer.getPixelRatio()-ratio)>.01)this.renderer.setDrawingBufferSize(w,h,ratio);
    this.timer=now;this.dirty=false;
    this.u.localEye.value.set(p.x,-p.z,p.y);
    this.u.time.value=now/1000;this.u.ev.value=this.exposure*2**(1.48*this.u.eye.value);
    this.u.hingeAngle.value=1.55+this.hinge.rotation.y;
    this.renderer.render(this.scene,this.camera);
  };
  setSunHour(h:number){
    this.hour=h;
    const d=solarPosition(h,47.7).dir;
    this.u.sun.value.set(-d.x,d.z,d.y);
    this.exposure=.56+.34*d.y;this.u.warmth.value.set(1.07,1.01-.14*(1-d.y),.98-.34*(1-d.y));this.invalidate();
  }
  setOutdoor(on:boolean){this.outside.visible=on;this.updateBase();this.invalidate()}
  private updateBase(){
    this.base.visible=!this.outside.visible&&this.u.cut.value< -50&&this.u.plan.value>50&&this.groups[6].visible&&this.groups[0].position.y===0;
  }
  setSection(cut:boolean){this.u.cut.value=cut?4.65:-100;this.updateBase();this.invalidate()}
  setExtrusion(n:number){this.u.plan.value=n<1?1.52:100;this.updateBase();this.invalidate()}
  setRenderMode(m:string){this.u.clay.value=Number(m==='maqueta');this.invalidate()}
  setLayerVisible(id:string,v:boolean){this.groups[layers.indexOf(id)].visible=v;this.updateBase();this.invalidate()}
  setExploded(t:number){
    this.groups.forEach((g,i)=>{g.position.y=level[i]*t;g.traverse(m=>{if(m instanceof T.Mesh)m.material.uniforms.lift.value=g.position.y})});
    this.updateBase();this.invalidate();
  }
  select(id:string|null){
    this.groups.forEach(g=>g.traverse(m=>{if(m instanceof T.Mesh)m.material.uniforms.selected.value=Number(m.userData.part===id)}));this.invalidate();
  }
  async capture4K(){
    await this.fullResolution;
    this.code.signal.throwIfAborted();
    const r=this.renderer,c=this.camera,size=r.getSize(new T.Vector2()),ratio=r.getPixelRatio(),aspect=c.aspect;
    try{
      r.setDrawingBufferSize(3840,2160,1);c.aspect=16/9;c.updateProjectionMatrix();r.render(this.scene,c);
      return await new Promise<Blob>((ok,no)=>r.domElement.toBlob(b=>b?ok(b):no(Error('PNG'))));
    }finally{r.setDrawingBufferSize(size.x,size.y,ratio);c.aspect=aspect;c.updateProjectionMatrix();this.invalidate()}
  }
  dispose(){
    this.code.abort();this.observer.disconnect();this.renderer.setAnimationLoop(null);
    this.visit.dispose();this.controls.dispose();
    this.scene.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.dispose()}});
    this.textures.forEach(t=>{if(t.image instanceof ImageBitmap)t.image.close();t.dispose()});
    this.renderer.dispose();this.renderer.domElement.remove();
  }
}
