import {ParthenonScene} from './ParthenonScene';
import type {ParthenonLayerKey} from '@/types/harq';
import {getPeristyleGridAxes} from './parthenonGeometry';
import * as T from 'three';
import {RonchampScene} from './RonchampScene';
import {ColosseumScene} from './ColosseumScene';
import {SectionCaps} from './sectionCaps';
import {caveaWalk} from './flavianCavea';
import type {ColosseumLayerKey} from '@/types/harq';
import type {Site,Pose} from '@/archivo/sites';

export class Tour {
  readonly model:RonchampScene|ColosseumScene|ParthenonScene;
  readonly rig;
  readonly visit;
  private caps:SectionCaps;
  private markers:HTMLElement|null=null;
  private active='orbit';
  private walk=false;
  private section=false;
  private plan=1;
  private saved?:Pose;
  private tween?:()=>void;
  private stopped=false;
  private lastProjection=new T.Matrix4();
  private viewportWidth=0;
  private viewportHeight=0;
  private projection=new T.Matrix4();
  private viewSize=0;
  private lens=36;
  constructor(host:HTMLElement,readonly site:Site,pick:(id:string|null)=>void){
    this.model=site.id==='ronchamp'?new RonchampScene(host,pick):new (site.id==='partenon'?ParthenonScene:ColosseumScene)(host,{
      theme:'dark',quality:innerWidth>900?'ultra':'balanced',onSelect:pick,onHover:()=>{}
    });
    this.rig=this.model instanceof RonchampScene?this.model:this.model.rig;
    this.visit=this.model.visit;
    this.caps=new SectionCaps(site.id,this.rig.scene,this.model.invalidate);
    if(this.model instanceof ColosseumScene){
      const perimeter=this.model.boundary;
      this.model.setDimensionsVisible(false);this.model.setGridVisible(false);
      this.visit.constrain=(p,old)=>{
        const r=Math.hypot(p.x/42.5,p.z/26.5);
        if(this.active==='interior'){
          if(r>.94)p.copy(old);
          p.y=1.68;
        }else if(this.active==='underground'){
          p.x=T.MathUtils.clamp(p.x,-29,29);p.z=T.MathUtils.clamp(p.z,-1.7,1.7);p.y=-4.3;
        }else if(this.active==='stands'){
          caveaWalk(p);
        }else if(this.active==='gallery'){
          const radius=Math.hypot(p.x/90,p.z/74);
          const k=T.MathUtils.clamp(radius,.981,1.019)/radius;
          p.set(p.x*k,2.55,p.z*k);
        }else{
          const d=Math.hypot(p.x/96,p.z/80);
          if(d<1||d>1.82||perimeter.some(q=>(q.x-p.x)**2+(q.y-p.z)**2<.41))p.copy(old);
          p.y=1.68;
        }
      };
    }
    if(this.model instanceof ParthenonScene){
      this.model.setDimensionsVisible(false);this.model.setGridVisible(false);
      const {xs,zs}=getPeristyleGridAxes();
      const pillars:[number,number,number][]=[];
      for(const sign of [-1,1]){
        for(const z of [-9.6,-5.76,-1.92,1.92,5.76,9.6])pillars.push([27.1*sign,z,1.1]);
        for(let i=0;i<10;i++)pillars.push([-4.2+i*2.5,5.65*sign,.88]);
        for(const x of [-17.4,-12.2])pillars.push([x,3.7*sign,.88]);
      }
      for(const z of [-2.82,0,2.82])pillars.push([-4.2,z,.88]);
      this.visit.constrain=(p,old)=>{
        const x=Math.abs(p.x),z=Math.abs(p.z);
        const outer=xs.some(a=>zs.some(b=>(Math.abs(a)>33||Math.abs(b)>14)&&Math.hypot(p.x-a,p.z-b)<1.17));
        if(outer||pillars.some(([a,b,r])=>Math.hypot(p.x-a,p.z-b)<r)||x>46||z>32||(x<24.7&&z>9.45&&z<11.15)||
          (Math.abs(p.x+8.2)<.88&&z<11)||(x>19.2&&x<22.5&&z>1.8&&z<11)||
          (Math.abs(p.x-2.2)<3&&z<4)||(Math.abs(p.x-11.2)<4.65&&z<3.65))p.copy(old);
        const d=Math.max(Math.abs(p.x)-34.75,Math.abs(p.z)-15.44);
        p.y=1.66+(Math.abs(p.x)<28.6&&Math.abs(p.z)<10.85?2.28:d<=0?1.64:d<.72?1.04:d<1.44?.52:0);
      };
    }
    this.rig.controls.addEventListener('start',()=>this.tween=undefined);
    this.model.onFrame=()=>{
      const c=this.rig.camera;
      if(this.viewSize!==c.aspect){
        this.viewSize=c.aspect;
        this.setLens(this.lens);
      }
      this.tween?.();
      if(this.markers){c.updateMatrixWorld();this.project()}
    };
  }
  async load(progress:(percent:number)=>void){
    if(this.model instanceof RonchampScene)await this.model.load(progress);
    if(this.model instanceof ParthenonScene)await this.model.ready();
    if(this.stopped)return;
    this.present('orbit');
    progress(100);
  }
  private setLens(fov:number){
    this.lens=fov;
    const c=this.rig.camera;
    if(!(this.model instanceof RonchampScene))this.model.setLens(fov);
    else{
      const k=fov>50?1:1.55;
      c.fov=360/Math.PI*Math.atan(Math.tan(Math.PI*fov/360)*Math.max(1,k/c.aspect));
      c.updateProjectionMatrix();
    }
  }
  private move([from,to,fov]:Pose,animate=false){
    const {camera,controls}=this.rig;
    this.tween=undefined;
    this.visit.setWalking(false);
    this.setLens(fov);
    const start=camera.position.clone(),target=controls.target.clone(),end=new T.Vector3(...from),aim=new T.Vector3(...to);
    const now=performance.now();
    const update=(k:number)=>{
      camera.position.lerpVectors(start,end,k);controls.target.lerpVectors(target,aim,k);
      controls.update();
    };
    if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      this.tween=()=>{
        const t=Math.min(1,(performance.now()-now)/730);
        update(t*t*(3-2*t));if(t===1)this.tween=undefined;
      };
    }else update(1);
    this.model.invalidate();
  }
  private configure(key:string,outdoor:boolean){
    const m=this.model;
    if(m instanceof ParthenonScene){
      m.setZeus(key==='zeus');
      m.setMode(key==='ruin'?'ruin':key==='classical'?'classical':'polychrome');
      return;
    }
    m.setOutdoor(outdoor);
    if(m instanceof ColosseumScene){
      m.setStateMode(key==='ruin'||key==='valadierButtress'?'ruin':key==='cutaway'?'cutaway':'reconstructed');
      m.setLayerVisible('arenaFloor',!key.startsWith('hypogeum')&&key!=='underground');
      m.setLayerVisible('velarium',key==='velarium');
    }
  }
  present(key:string,walk=false){
    const pose=this.site.poses[key]??this.site.poses.orbit;
    const inside=key in this.site.inside;
    this.active=key;this.walk=walk;this.saved=undefined;
    this.configure(key,inside);
    if(inside&&this.model instanceof RonchampScene){
      const [x,,z]=pose[0];
      this.move([[x,this.model.height(x,z),z],pose[1],pose[2]]);
    }else this.move(pose);
    this.visit.setWalking(walk);
    if(walk&&this.model instanceof ColosseumScene){
      this.rig.camera.near=.145;this.rig.camera.updateProjectionMatrix();
    }
    this.viewportWidth=0;
  }
  presentHistory(){this.present(this.site.id!=='ronchamp'?'ruin':'orbit')}
  presentLayers(){this.present('layers')}
  inspect(i:number){
    const {camera,controls}=this.rig;
    if(!this.saved)this.saved=[camera.position.toArray(),controls.target.toArray(),this.lens];
    const stop=this.site.stops[i];
    this.caps.display(false,false);
    this.model.setSection(false);this.extrude(1);
    this.configure(stop.id,stop.inside);
    this.move(stop.pose,!stop.inside&&!(this.active in this.site.inside));
  }
  leaveInspection(){
    if(!this.saved)return;
    this.model.setSection(this.section);this.extrude(this.plan);
    this.caps.display(this.section,this.plan<1);
    this.configure(this.active,this.active in this.site.inside);
    this.move(this.saved);this.saved=undefined;this.visit.setWalking(this.walk);
  }
  zoom(n:number){
    const {camera,controls}=this.rig;this.tween=undefined;
    camera.position.sub(controls.target).multiplyScalar(n).add(controls.target);controls.update();
  }
  connectMarkers(host:HTMLElement|null){this.markers=host;this.viewportWidth=0;if(host)this.model.invalidate()}
  // A marker belongs to a visible room or face. Keep the full list available
  // in the index without projecting the reverse facade onto the near wall.
  private inSight(id:string,interior:boolean,v:T.Vector3,p:T.Vector3){
    const walk=this.active in this.site.inside;
    if(this.model instanceof ParthenonScene){
      if(id==='zeus'){v.y=4.2;return this.active==='zeus';}
      if(this.active==='zeus')return id==='cellaNaosUColonnade'||id==='timberRoofTruss';
      if(this.section)return interior||id==='marbleRoofTiles';
      if(walk&&this.active==='treasury')return id==='westTreasuryIonic';
      if(walk&&this.active==='interior')return interior&&id!=='westTreasuryIonic';
      if(interior)return false;
      if(id==='marbleRoofTiles')return p.y>18&&this.active!=='ruin';
      if(id==='pronaosOpisthodomos'&&p.x<0)return false;
      if(id==='pedimentsSculpture')v.z=5.8;
      if(v.x>30&&p.x<0)v.x*=-1;
      if(v.z>12&&p.z<0)v.z*=-1;
      return Math.abs(v.x)>30?Math.abs(p.x)>30:Math.abs(p.z)>11;
    }
    if(this.model instanceof RonchampScene){
      if(this.section)return ['furniture','floor','redChapel','sideAltar'].includes(id);
      if(walk&&this.model.insideNave(p)){
        if(p.z< -11.12&&p.x>2&&p.x<7.5)return id==='redChapel';
        if(p.z< -10.14&&p.x>-5.15&&p.x<.35)return id==='sideAltar';
        return ['glass','floor','furniture','innerDoor','lightSlot'].includes(id);
      }
      if(interior)return false;
      const aerial=p.y>22;
      switch(id){
        case 'louvers':case 'north':return p.z< -15.8||aerial;
        case 'drain':case 'cistern':return p.x< -11||aerial;
        case 'prow':return p.z>3||p.x>17;
        case 'soffit':case 'eastAltar':return p.x>16.6||aerial;
        case 'walls':case 'door':return p.z>2.3||aerial;
        case 'towers':
          if(p.z< -10)v.set(-2,8,-14);
          else v.set(-7.9,10,5.9);
          return !walk||p.z< -10||p.z>8||p.x< -11;
        case 'shell':
          if(p.x< -10)v.set(-9.45,6.32,-5.7);
          else if(p.z< -14)v.set(17,10,-15.9);
          return true;
      }
    }
    const cellar=id.startsWith('hypogeum');
    const gallery=id==='annularVaults'||id==='galleryPass';
    if(this.section)return interior&&!gallery&&(!cellar||id==='hypogeum');
    if(walk){
      if(this.active==='gallery')return gallery;
      if(this.active==='entrance')return !interior&&id!=='valadierButtress'&&p.x*v.x+p.z*v.z>4600;
      if(this.active==='underground')return cellar;
      return interior&&!cellar&&!gallery;
    }
    if(id==='valadierButtress')return this.active==='ruin';
    if(this.active==='ruin')return cellar||(!interior&&id!=='velarium'&&p.z>0);
    if(this.active==='cutaway'&&cellar)return true;
    if(interior)return false;
    return id==='velarium'||p.x*v.x+p.z*v.z>4600;
  }
  private project(){
    if(!this.markers)return;
    const {camera,renderer}=this.rig,canvas=renderer.domElement;
    this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(this.viewportWidth===canvas.width&&this.viewportHeight===canvas.height&&this.projection.equals(this.lastProjection))return;
    this.lastProjection.copy(this.projection);
    this.viewportWidth=canvas.width;this.viewportHeight=canvas.height;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const taken:T.Vector2[]=[];
    const position=camera.position;
    this.site.stops.forEach((s,i)=>{
      const el=this.markers?.children[i] as HTMLElement;
      if(!el)return;
      const v=new T.Vector3(...s.pose[1]);
      if(!this.inSight(s.id,s.inside,v,position)){el.hidden=true;return}
      v.applyMatrix4(this.projection);
      const screen=new T.Vector2((v.x+1)*w/2,(1-v.y)*h/2);
      el.hidden=Math.abs(v.x)>.95||Math.abs(v.y)>.9||Math.abs(v.z)>1||taken.some(q=>q.distanceTo(screen)<40);
      if(!el.hidden){el.classList.toggle('flip',screen.x>w*.67);taken.push(screen);el.style.left=screen.x+'px';el.style.top=screen.y+'px'}
    });
  }
  setSection(v:boolean){this.section=v;this.model.setSection(v)}
  private extrude(v:number){
    if(this.model instanceof ColosseumScene)this.model.setPlanCut(v<1);
    else this.model.setExtrusion(v);
    this.caps.display(this.section&&!this.saved,this.plan<1&&!this.saved);
  }
  setExtrusion(v:number){this.plan=v;this.extrude(v)}
  setRenderMode(m:'maqueta'|'material'){this.model.setRenderMode(m)}
  setSunHour(n:number){this.model.setSunHour(n)}
  setLayerVisible(k:string,v:boolean){if(this.model instanceof ParthenonScene)this.model.setLayerVisible(k as ParthenonLayerKey,v);else this.model.setLayerVisible(k as ColosseumLayerKey,v)}
  setExploded(t:number){this.model.setExploded(t)}
  select(id:string|null){this.model.select(id)}
  capture4K(){return this.model.capture4K()}
  dispose(){this.stopped=true;this.caps.dispose();this.model.dispose()}
}
