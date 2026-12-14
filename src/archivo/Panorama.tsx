import {sitePhotos} from './sitePhotos';
import * as T from 'three';
import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, Minus, Plus} from 'lucide-react';

const nave=sitePhotos.ronchamp.find(p=>p[0]==='R8')!;
// The new panoramas cover a whole sphere. Keep the cylindrical Pantheon strip
// in CSS, also used as a fallback if a second GL context is unavailable.
function useSphere(src?:string){
  const host=useRef<HTMLDivElement>(null);
  const api=useRef<((dx:number,dy:number,dz:number)=>void)|null>(null);
  useEffect(()=>{
    const el=host.current;
    if(!src||!el)return;
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:false,antialias:false});
    if(!context)return;
    const renderer=new T.WebGLRenderer({canvas,context});
    const camera=new T.PerspectiveCamera(68,1,.1,10);
    const scene=new T.Scene();
    const geometry=new T.SphereGeometry(3,128,64).scale(-1,1,1);
    const material=new T.MeshBasicMaterial();
    scene.add(new T.Mesh(geometry,material));
    let yaw=src.includes('coliseo')?Math.PI/2:src.includes('partenon')?0:.44,pitch=.12,zoom=1,frame=0,closed=false;
    const schedule=()=>{
      if(frame||!material.map)return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        const w=el.clientWidth,h=el.clientHeight;
        if(!w||!h)return;
        const ratio=Math.min(devicePixelRatio,2,Math.sqrt(8294400/(w*h)));
        if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))
          renderer.setDrawingBufferSize(w,h,ratio);
        camera.aspect=w/h;
        camera.fov=Math.min(88,68/Math.sqrt(Math.min(1,camera.aspect)))/zoom;
        camera.updateProjectionMatrix();
        camera.lookAt(-Math.cos(pitch)*Math.cos(yaw),Math.sin(pitch),-Math.cos(pitch)*Math.sin(yaw));
        renderer.render(scene,camera);
      });
    };
    const observer=new ResizeObserver(schedule);
    const tex=new T.TextureLoader().load(src,texture=>{
      if(closed)return;
      texture.colorSpace=T.SRGBColorSpace;
      texture.wrapS=T.RepeatWrapping;
      material.map=texture;
      canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none';
      el.appendChild(canvas);
      observer.observe(el);
      api.current=(dx,dy,dz)=>{
        const k=2*Math.tan(camera.fov*Math.PI/360)/Math.max(1,el.clientHeight);
        yaw-=dx*k;
        pitch=T.MathUtils.clamp(pitch+dy*k,-1.568,1.568);
        zoom=T.MathUtils.clamp(zoom+dz,.8,2.5);
        schedule();
      };
      schedule();
    });
    return ()=>{
      closed=true;api.current=null;
      observer.disconnect();cancelAnimationFrame(frame);
      canvas.remove();tex.dispose();material.dispose();geometry.dispose();
      renderer.dispose();renderer.forceContextLoss();
    };
  },[src]);
  return {host,api};
}
export default function Panorama({close,site}:{close:()=>void,site?:string}){
  const [offset,setOffset]=useState(0),[zoom,change]=useState(1);
  const [y,pan]=useState(0);
  const src=site==='ronchamp'?'assets/ronchamp/archive/R8.jpg':site?'assets/'+site+'/pano.jpg':undefined;
  const {host,api}=useSphere(src);
  const last=useRef([0,0]);
  const move=(dx:number,dy=0)=>{
    if(api.current)return api.current(dx,dy,0);
    setOffset(x=>x+dx);
    const limit=window.innerHeight*(zoom-1)/2;
    pan(v=>Math.max(-limit,Math.min(limit,v+dy)));
  };
  function scale(delta:number){
    if(api.current)return api.current(0,0,delta);
    change(x=>Math.min(2.5,Math.max(1,x+delta)));
    pan(0);
  }
  return <div className="pano" role="dialog" aria-label="Panorámica de 360°">
    <div ref={host} className="panodrag" tabIndex={0} autoFocus style={{backgroundImage:src?'url('+src+')':undefined,backgroundPosition:`calc(50% + ${offset}px) calc(50% + ${y}px)`,backgroundSize:'auto '+zoom*100+'%'}}
      onPointerDown={e=>{last.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){
        move(e.clientX-last.current[0], e.clientY-last.current[1]);last.current=[e.clientX,e.clientY];
      }}}
      onWheel={e=>scale(-Math.sign(e.deltaY)*.125)}
      onKeyDown={e=>{if(e.key==='ArrowRight')move(-90);if(e.key==='ArrowLeft')move(90);if(e.key==='ArrowUp')move(0,70);if(e.key==='ArrowDown')move(0,-70)}}/>
    <header className="tools"><button onClick={close}><ArrowLeft/>Volver al modelo</button><b>{site&&site!=='ronchamp'?"Modelo 3D":"Fotografía"} · 360°</b>
      <button onClick={()=>scale(-.25)} aria-label="Alejar"><Minus/></button><button onClick={()=>scale(.25)} aria-label="Acercar"><Plus/></button></header>
    <div className="credit">Arrastra para girar · {site==='ronchamp'?<a href={nave[4]} target="_blank" rel="noreferrer">{nave[2]}</a>:site==='partenon'?'HARQ · Zeus · recreación artística':site?"HARQ · "+site:<><a target="_blank" rel="noreferrer" href="https://commons.wikimedia.org/wiki/File:Pantheon_Interior_360_Degree_Panorama.jpg">MarcusObal, 2008</a> · <a target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a></>}</div>
  </div>
}
