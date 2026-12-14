import {PanelImage} from './PanelImage';
import {useEffect,useRef,useState} from 'react';
import {ChevronLeft, ChevronRight, Play, Pause, Focus, RotateCcw} from 'lucide-react';
import type {PantheonScene} from '@/three/PantheonScene';
import {construction,starts,buildDuration,positionAt} from '@/three/solar';
import {num} from './catalogo';

const stamp=(s:number)=>Math.floor(s/60)+':'+num(Math.floor(s%60));
export default function Construction({scene,hidden}:{scene:PantheonScene|null;hidden:boolean}){
 const cursor=useRef(0);
 const [time,tick]=useState(0),[speed,rate]=useState(1);
 const [playing,play]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
 const {step}=positionAt(time),stage=construction[step];
 const [close,zoom]=useState(false);
 const moving=playing&&!hidden;
 function seek(value:number,run=false){
    const t=Math.max(0,Math.min(buildDuration,value));
    cursor.current=t;
    const pos=positionAt(t);
    scene?.setAssembly(pos.step,pos.fraction,run);
    if(step!==pos.step)zoom(false);
    tick(t);play(run);
 }
 function select(i:number){seek(starts[i]+construction[i].seconds*(i===8?.48:i===2?.39:.82))}
 useEffect(()=>{
   if(!scene)return;
   const pos=positionAt(cursor.current);
   scene.setAssembly(pos.step,pos.fraction,moving);
   if(!moving)return;
   let last=performance.now(),frame=0,lastPaint=0,prev=pos.step;
   const advance=(now:number)=>{
     const dt=Math.max(0,Math.min(.2,(now-last)/1000));
     last=now;
     if(!document.hidden){
       const t=cursor.current=Math.min(buildDuration,cursor.current+dt*speed);
       const {step,fraction}=positionAt(t);
       scene.setAssembly(step,fraction,t<buildDuration);
       if(step!==prev){zoom(false);prev=step;lastPaint=0}
       if(now-lastPaint>=90||t===buildDuration){tick(t);lastPaint=now}
       if(t>=buildDuration){play(false);return}
     }
     frame=requestAnimationFrame(advance)
   };
   frame=requestAnimationFrame(advance);
   return ()=>cancelAnimationFrame(frame);
 },[scene,moving,speed]);
 return <div className="assembly workshop">
   <div className="eyebrow">Reconstrucción hipotética · {num(step+1)} / {construction.length}</div>
   <PanelImage image={'build'+step} title={stage.title}/><p>{stage.detail}</p>
   <div className="workClock"><span>{stamp(time)} / {stamp(buildDuration)}</span>
   <button onClick={()=>{scene?.frameStage(!close);zoom(!close)}} aria-pressed={close}><Focus/>{close?'Vista general':'Ver de cerca'}</button>
   <select aria-label="Velocidad de la obra" value={speed} onChange={e=>rate(+e.target.value)}>{[.5,1,1.5,2,4].map(n=><option key={n} value={n}>{n}×</option>)}</select></div>
   <input type="range" min={0} max={buildDuration} step={.05} value={time} onChange={e=>seek(+e.target.value)} aria-label="Tiempo de construcción" aria-valuetext={stage.title+' '+stamp(time)}/>
   <div className="transport">
    <button aria-label="Paso anterior" disabled={!step} onClick={()=>select(step-1)}><ChevronLeft/></button>
    <button disabled={!scene} onClick={()=>seek(time===buildDuration?0:cursor.current,!playing)}>{playing?<Pause/>:<Play/>}{playing?'Pausar':time===buildDuration?'Repetir':time===0?'Simular obra':'Reanudar'}</button>
    <button aria-label="Paso siguiente" disabled={step===construction.length-1} onClick={()=>select(step+1)}><ChevronRight/></button>
    <button aria-label="Reiniciar obra" onClick={()=>seek(0)}><RotateCcw/></button>
   </div>
   <div className="chapters">{construction.map((s,i)=><button key={i} className="stage" aria-current={i===step} onClick={()=>select(i)}><span>{num(i+1)}</span>{s.title}<small>{stamp(starts[i])}</small></button>)}</div>
   <small>Tiempo comprimido. La cimbra, la posición de la grúa y el orden exacto del montaje son interpretaciones.</small>
 </div>
}
