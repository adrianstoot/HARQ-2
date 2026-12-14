import {useEffect, useId, useRef} from 'react';
import type {CSSProperties, ReactNode} from 'react';
import {cards, colors} from './vault';


// Each window uses the coordinates of the artwork in the supplied sheets.
// The catalogue, frames, filters, controls and status labels are live HTML.
export function Plate({
  source,
  x,
  y,
  w,
  h,
  base = 1340,
  ratio = 16 / 9,
  className = '',
  children,
}: {
  source: string;
  x: number;
  y: number;
  w: number;
  h: number;
  base?: number;
  ratio?: number;
  className?: string;
  children?: ReactNode;
}) {
  const style: CSSProperties = {
    aspectRatio: w + '/' + h,
    backgroundImage: 'url("assets/ediciones/' + source + '")',
    backgroundSize: (100 * base) / w + '% ' + (100 * base) / (ratio * h) + '%',
    backgroundPosition: (100 * x) / (base - w) + '% ' + (100 * y) / (base / ratio - h) + '%',
  };
  return (
    <i className={'crop ' + className} style={style} aria-hidden="true">
      {children}
    </i>
  );
}

// Downsample the large print sheets once for the small album sleeves.
function Sleeve({file,rect}:{file:string;rect:number[]}) {
 const ref=useRef<HTMLCanvasElement>(null);
 const [x,y,w,h]=rect;
 useEffect(()=>{
   const img=new Image();
   img.onload=()=>{
     const ctx=ref.current?.getContext('2d');
     if(!ctx)return;
     ctx.imageSmoothingQuality='high';
     const {width,height}=ctx.canvas;
     const scale=Math.min(width/w,height/h);
     ctx.fillStyle='#211f1e';
     ctx.fillRect(0,0,width,height);
     ctx.drawImage(img,x,y,w,h,(width-w*scale)/2,(height-h*scale)/2,w*scale,h*scale);
   };
   img.src='assets/ediciones/'+file;
   return ()=>{img.onload=null};
 },[file,x,y,w,h]);
 return <i className="crop cardArt portrait"><canvas width="650" height="1000" ref={ref}/></i>
}
export function CardArt({id, reverse = false,sleeve=false}: {id: number; reverse?: boolean;sleeve?:boolean}) {
  const card = cards[id];
  if(reverse && id===1) return <Plate source="farnsworth.png" base={2480} ratio={2480/3508} x={233} y={246} w={1998} h={2976} className="cardArt portrait" />;
  const [base,height,x,y,w,h]=[
    [1664,2496,162,179,1330,2114],
    [2480,3508,226,254,2026,3009],
    [2480,3508,221,238,2022,2998],
    [1664,2496,151,180,1360,2147],
  ][id];
  if(sleeve)return <Sleeve file={card.file} rect={[x,y,w,h]}/>;
  return <Plate source={card.file} base={base} ratio={base/height} x={x} y={y} w={w} h={h} className="cardArt portrait" />;
}

export function Film({id}: {id: number}) {
  return (
    <span className={'film pack' + id}>
      <Plate source="escaparate.jpeg" base={3104} ratio={3104/1336}
        x={[794,1400,2007][id]} y={468} w={304} h={421} />
      <b>HARQ · 1 NFT</b>
    </span>
  );
}
export function Glint({id}: {id: number}) {
  return (
    <div
      className="foilCard"
      style={{'--foil': colors[cards[id].rarity]} as CSSProperties}
      onPointerMove={(e) => {
        const el = e.currentTarget,
          r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width,
          y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--tiltX', (0.5 - y) * 19 + 'deg');
        el.style.setProperty('--tiltY', (x - 0.5) * 24 + 'deg');
        el.style.setProperty('--glint', x * 115 + '%');
      }}
      onPointerLeave={(e) => {
        for (const key of ['--tiltX', '--tiltY', '--glint']) e.currentTarget.style.removeProperty(key);
      }}
    >
      <CardArt id={id} />
    </div>
  );
}
export function Pin({index}: {index: number}) {
  return (
    <Plate
      source="autores.jpeg"
      className="portraitPin"
      x={[198.2, 386.8, 575.7, 764.3, 952.9, 1141.9][index % 6] - 41.6}
      y={[290.7, 449, 607][Math.floor(index / 6)] - 41.6}
      w={83.2}
      h={83.2}
    />
  );
}
export function Ornament() {
  return (
    <svg
      className="crest"
      viewBox="0 0 240 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      aria-hidden="true"
    >
      {[1, -1].map((s) => (
        <g key={s} transform={'translate(120 23) scale(' + s + ' 1)'}>
          <path d="M0 -21A21 21 0 0 1 0 21M2 -17Q22 -10 15 7M22 18H69M20 14H113q6 0 3-3M20 14q24 -1 16-11q-5-5-7 0t5 2M42 14q12-8 17-3t5-3M21 5q9-9 5-11t-3 3" />
          <path d="M0 -14L9 12M-8 -1Q0 6 8 -1" />
        </g>
      ))}
      <circle cx="120" cy="12" r="2" fill="currentColor" />
    </svg>
  );
}

export function Signature() {
  const id = useId();
  return <svg className="houseMark" viewBox="0 0 154 62" aria-hidden="true">
    <mask id={id} style={{maskType:'luminance'}}>
      <image width="154" height="62" href="/assets/ediciones/firma.jpg" style={{filter:'contrast(1.48) brightness(1.25)'}}/>
    </mask>
    <rect width="154" height="62" fill="currentColor" mask={'url(#'+id+')'}/>
  </svg>
}
