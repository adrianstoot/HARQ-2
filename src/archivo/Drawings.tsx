import {lowerDrumPlan,SURVEY} from '@/three/pantheonGeometry';
import {getDomeSection} from '@/three/pantheonDome';
import {COL_X,ROW_Z} from '@/three/pantheonPortico';
import {useId} from 'react';

const plan=lowerDrumPlan().extractPoints(32);
const outline=[plan.shape,...plan.holes].map(points=>'M'+points.map(pt=>pt.y.toFixed(3)+','+pt.x.toFixed(3)).join('L')+'Z').join(' ');
const range=(n:number)=>Array.from({length:n},(_,i)=>i);
const curve=getDomeSection(SURVEY,1).map(([z,y])=>[-z,-y].join(',')).join(' ');
function Dim({x,y,width,label}:{x:number,y:number,width:number,label:string}){
  return <g transform={`translate(${x} ${y})`} stroke="#cbb28a" strokeWidth=".14">
    <path d={`M0 0H${width}M0 -1V1M${width} -1V1`}/>
    <text stroke="none" fill="#e2c697" x={width/2} y="-1.1" fontSize="2.55" textAnchor="middle">{label}</text>
  </g>
}
export function Drawing({section=false}:{section?:boolean}){
  return <svg className="drawing" viewBox={section?'-54 -51 94 58':'-54 -34 94 70'} fill="none" stroke="currentColor" strokeWidth=".21" strokeLinejoin="round" role="img" aria-label={section?'Sección por el óculo y el pronaos':'Planta de la rotonda y del pronaos'}>
    {section?<><Section/><Dim x={-4.45} y={-46} width={8.9} label="8,90 m"/><Dim x={-21.65} y={5.5} width={43.3} label="43,30 m"/>
      <g transform="translate(33 0) rotate(-90)"><Dim x={0} y={0} width={43.3} label="43,30 m"/></g>
      <path d="M0 -44V2M-31 -21.65H32" strokeDasharray="1 .8" opacity=".6"/></>:
    <>
      <path fillRule="evenodd" d={outline} fill="currentColor" fillOpacity=".25"/>
      <path d="M-21 -17H-48.16V17H-21M-25 -17H-31.5V-3.65H-27.6M-25 17H-31.5V3.65H-27.6M-47 -16H-32V16H-47Z"/>
      {ROW_Z.map((z,j)=>(j?[0,2,5,7]:range(8)).map(i=><g key={z+'-'+i} transform={`translate(${-z} ${COL_X[i]})`}>
        <rect x="-1" y="-1" width="2" height="2"/><circle r=".74" fill="currentColor" fillOpacity=".6"/>
      </g>))}
      {range(8).map(i=><g key={i} transform={'rotate('+i*45+')'}>
        {i!==0&&i!==4&&<><circle cx="21.14" cy="-1.63" r=".59"/><circle cx="21.14" cy="1.63" r=".59"/></>}
        <path d="M19.2 6.1L17.6 9.95L19.2 10.6L20.8 6.8Z"/>
        <path d="M-21 0H21" strokeDasharray="1 .8" opacity=".24"/>
      </g>)}
      <circle r="21.65" strokeDasharray=".6 .6"/><circle r="4.45" strokeDasharray=".6 .6"/>
      <path d="M-51 0H34M0 -30V31" strokeDasharray="1.7 .6 .2 .6"/>
      <Dim x={-21.65} y={33} width={43.3} label="Ø 43,30 m"/>
      <g transform="translate(-51 17) rotate(-90)"><Dim x={0} y={0} width={34} label="34,20 m"/></g>
      <g transform="translate(33 -23)"><path d="M-3 0H3M-1 -1L-3 0L-1 1"/><text x="-1.1" y="-2.1" fontSize="2.7" fill="currentColor" stroke="none">N</text></g>
    </>}
  </svg>
}

export function Section(){
  const id=useId().replace(/:/g,'');
  return <g>
    <defs><clipPath id={id}><path d="M-21.65 -21.65A21.65 21.65 0 0 1 21.65 -21.65Z"/></clipPath></defs>
    {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'}>
      <polygon fill="currentColor" fillOpacity=".3" points={'-21.65,-21.65 '+curve+' -27.85,0 -25.9,0 -25.9,-12.8 -21.65,-17.05'}/>
      <path d="M-28 0V-30H-27M-28 -21.65H-22M-28 -12.8H-26M-28 0H-20" />
    </g>)}
    <g clipPath={'url(#'+id+')'}>{range(5).map(j=>range(14).map(i=>{
      const x=(a:number,b:number)=>21.65*Math.cos(a*.191)*Math.cos(b*Math.PI/14);
      const y=(a:number)=>-21.65*(1+Math.sin(a*.191));
      const box=(d:number)=>[[j+d,i+d],[j+d,i+1-d],[j+1-d,i+1-d],[j+1-d,i+d]].map(([a,b])=>x(a,b)+','+y(a)).join(' ');
      return <g key={j*14+i} strokeWidth=".12"><polygon points={box(.055)}/><polygon points={box(.14)}/><polygon fill="currentColor" fillOpacity=".1" points={box(.21)}/></g>
    }))}</g>
    <path d="M-48.15 0H28M-48.15 -14.2H-31.5V-28.6H-27.8M-48 -15H-31M-48 -17H-31M-48 -23.9H-31M-48 -23H-31M-48 -17V-24M-31 0V-12.5H-25M-22 -21.65H22M-22 -21H22M-22 -13.1H22M-22 -12.4H22M-22 -11.9H22"/>
    {ROW_Z.map(z=><g key={z}><path d={`M${-z-.8} 0v-1h.14v-11.3l-.27-1.6h1.86l-.27 1.6V-1h.14V0Z`}/></g>)}
    {range(13).map(i=><g key={i} transform={'translate('+((i-6)*3.29)+' -17.1)'}><rect x="-1.48" y="-3.4" width="2.96" height="6.8"/><rect x="-1.14" y="-3" width="2.28" height="6"/></g>)}
    {range(7).map(i=><g key={i} transform={'translate('+((i-3)*6.12)+' 0)'}><path d="M-2.6 0V-10.6L-2.9 -11.9H-1.5L-1.8 -10.6V0M2.6 0V-10.6L2.9 -11.9H1.5L1.8 -10.6V0M-1.5 0V-8H1.5V0M-1.7 -8L0 -9L1.7 -8ZM-1.5 -2H1.5" /></g>)}
  </g>
}
