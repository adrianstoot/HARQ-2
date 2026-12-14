import {AmphitheatreSection} from './SiteDrawing';
import {ChapelSection} from './SiteDrawing';
import {useState} from 'react';
import {ArrowLeft, ArrowUpRight, Eye, EyeOff, Moon, Sun} from 'lucide-react';
import {Section} from './Drawings';
import './study.css';

const buildings=[
  ['Partenón','Atenas · 447 a. C.','13,4 m','Sala de la cella'],
  ['Panteón','Roma · s. II','43,3 m','Rotonda'],
  ['Santa Sofía','Estambul · 562','55,6 m','Cúpula reconstruida'],
  ['Coliseo','Roma · s. I','48,5 m','Fachada'],
  ['Ronchamp','Francia · 1955','≈ 20 m','Torre de luz']
];
const row=(n:number)=>Array.from({length:n},(_,i)=>i);
function Temple(){
  return <g>
    <path d="M-34.75 0H34.75V-1H-34.75ZM-34.75 -10.43H34.75V-13.72H-34.75ZM-35 -13.72H35V-14.2H-35Z" fill="currentColor" fillOpacity=".35"/>
    {row(17).map(i=><path key={i} transform={'translate('+((i-8)*4.2)+' 0)'} d="M-1 0L-.7 -9.5L-1.2 -10V-10.42H1.2V-10L.7 -9.5L1 0Z" fill="currentColor" fillOpacity=".5"/>)}
    {row(33).map(i=><rect key={i} x={i*2.1-34} y="-13.2" width=".8" height="1.45"/>)}
    <path d="M-25 0V-13.4H25V0M-35 -12H35M-20 0V-9H17V0M-13 0V-9M-2 0V-9M10 0V-9"/>
  </g>
}
function Basilica(){
  return <g>
    <path d="M-38 0V-21H-32V-28Q-30 -36 -18 -37V-41A18 16 0 0 1 18 -41V-37Q30 -36 32 -28V-21H38V0Z" fill="currentColor" fillOpacity=".14"/>
    <path d="M-15.6 0V-40A15.6 15.6 0 0 1 15.6 -40V0M-16 -23A16 16 0 0 1 16 -23M-18 -40H18M-18 -43H18M-16 -21H16M-16 -11H16M-38 0H38"/>
    {row(19).map(i=><path key={i} d={`M${(i-9)*1.6} -40v-2q.6 -1.5 1.2 0v2M${(i-9)*1.6} -43Q${i-9} -54 0 -55.6`}/>)}
    {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'}><path d="M16 0H20V-18L22 -26H19V-37H16Z" fill="currentColor" fillOpacity=".42"/><path d="M19 -34Q32 -31 32 -21V0M20 -17A8 7 0 0 1 36 -17V0M22 -11H38M25 -18V0M31 -18V0M36 -18V0"/></g>)}
    {[0,11,21,26].map((y,j)=>row(j===0?5:7).map(i=>{
      const w=j===0?6:4, x=(i-(j===0?2:3))*w;
      return <path key={y+'-'+i} transform={`translate(${x} -${y})`} d={j>=2?'M-1 0V-2.8a1 1 0 1 1 2 0V0Z':`M${-w*.41} 0v-7a${w*.41} 2.4 0 0 1 ${w*.82} 0v7`} />
    }))}
  </g>
}
export default function Compare({open,from}:{from?:string;open:(p:string)=>void}){
  const [visible,set]=useState([!from||from==='partenon',true,!from,from==='coliseo',from==='ronchamp']), [light,toggle]=useState(false);
  const count=visible.filter(Boolean).length;
  const width=(i:number)=>i===3?202:85;
  const start=(i:number)=>visible.slice(0,i).reduce((x,v,j)=>v?x+width(j):x,4);
  const total=start(visible.length)+4;
  return <div className={'room compare '+(light?'bright':'')}>
    <header className="tools"><button onClick={()=>open('')}><ArrowLeft/>Archivo</button><b>HARQ · Comparador</b>
      <button onClick={()=>toggle(!light)} aria-label="Cambiar fondo">{light?<Moon/>:<Sun/>}</button></header>
    <div className="compareBody">
      <h2>Secciones comparadas</h2><p>Secciones esquemáticas a la misma escala · Metros</p>
      <div className="sheet"><svg className="drawing" viewBox={`0 0 ${total} 103`} stroke="currentColor" strokeWidth=".2" fill="none">
        {[13.4,43.3,55.6,48.5,20].map((h,i)=>visible[i]&&<g key={i} transform={'translate(0 '+(65-h)+')'} stroke="#be995d"><path d={'M0 0H'+(total)} opacity=".6"/><text fill="#be995d" stroke="none" fontSize="2.6" y="-1.25">{buildings[i][2]}</text></g>)}
        <path d={'M0 65H'+(total)} stroke="#dbb477"/>
        {buildings.map(([label,where,h,what],i)=>visible[i]&&<g key={label} transform={`translate(${start(i)+width(i)/2} 65)`}>
          {i===0?<Temple/>:i===1?<g transform="translate(10 0)"><Section/></g>:i===2?<Basilica/>:i===3?<AmphitheatreSection/>:<g transform="translate(-5 0)"><ChapelSection/></g>}
          <g fill="currentColor" stroke="none" textAnchor="middle" transform="translate(0 11)"><text y="7" fontSize="3.15" fontWeight="600">{label.toUpperCase()}</text>
          <text y="11.6" fontSize="2.45">{where}</text><text y="16" opacity=".77" fontSize="2.35">{what} · {h}</text></g>
        </g>)}
      </svg></div>
      <div className="compareButtons">{buildings.map(([name],i)=><button key={i} aria-pressed={visible[i]} disabled={count===1&&visible[i]} onClick={()=>set(visible.map((v,k)=>k===i?!v:v))}>{visible[i]?<Eye/>:<EyeOff/>}{name}</button>)}
      <button onClick={()=>open(from==='ronchamp'||from==='coliseo'||from==='partenon'?from:'panteon')}>{from==='coliseo'?'Coliseo':from==='ronchamp'?'Ronchamp':from==='partenon'?'Partenón':'Panteón'} 3D<ArrowUpRight/></button></div>
    </div>
  </div>
}
