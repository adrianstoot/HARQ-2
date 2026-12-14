import {useEffect,useRef} from 'react';

// Small isolated layer behind the exhibit. Draw only when the page is visible.
export function Dust(){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
   const c=ref.current!,ctx=c.getContext('2d');
   if(!ctx)return;
   const reduced=matchMedia('(prefers-reduced-motion: reduce)');
   let frame=0,last=0,w=0,h=0;
   let seed=671;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const particles=Array.from({length:2900},()=>({
     x:rand(),y:rand(),phase:rand()*6.28,speed:.003+rand()*.013,
     r:.29+rand()**3*.62,light:rand()
   }));
   function draw(now:number){
     if(!ctx)return;
     frame=0;
     if(!reduced.matches&&!document.hidden)frame=requestAnimationFrame(draw);
     if(last&&now-last<40)return;
     last=now;
     const t=now*.001;
     ctx.clearRect(0,0,w,h);
     ctx.fillStyle='#ffda91';
     for(const p of particles){
       const y=(p.y+t*p.speed)%1;
       const x=p.x+(p.x-.5)*y*.06+Math.sin(t*.38+p.phase)*.015;
       const a=Math.sin(y*Math.PI)**.65*(.66+.32*Math.sin(t*.86+p.phase))*(.42+p.light*.58);
       ctx.globalAlpha=a;
       ctx.beginPath();ctx.arc(w*x,h*(1-y),p.r*Math.min(1.66,Math.max(.78,w/1400+.25)),0,Math.PI*2);ctx.fill();
       if(p.r>.865){ctx.globalAlpha=a*.12;ctx.beginPath();ctx.arc(w*x,h*(1-y),p.r*3,0,Math.PI*2);ctx.fill()}
     }
   }
   function resize(){
     cancelAnimationFrame(frame);
     w=c.clientWidth;h=c.clientHeight;
     const d=Math.min(devicePixelRatio,2,3400/Math.max(1,w));
     c.width=w*d;c.height=h*d;ctx?.setTransform(d,0,0,d,0,0);
     last=0;draw(performance.now());
   }
   const observer=new ResizeObserver(resize);observer.observe(c);
   reduced.addEventListener('change',resize);document.addEventListener('visibilitychange',resize);
   return ()=>{observer.disconnect();cancelAnimationFrame(frame);reduced.removeEventListener('change',resize);document.removeEventListener('visibilitychange',resize)};
 },[]);
 return <canvas aria-hidden="true" className="goldDust" ref={ref}/>;
}
