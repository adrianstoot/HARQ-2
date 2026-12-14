import type {SiteId} from './sites';
import {floorPath,floorFill,floorDetail,fittings,canopy,sectionPath,sectionFill,sectionDetail,elevation,shellInside} from './ronchampPaths';

const gold='#d2af79';
const row=(n:number)=>Array.from({length:n},(_,i)=>i);
function Dim({x,y,length,s=1,vertical=false,label}:{x:number;y:number;length:number;s?:number;vertical?:boolean;label?:string}){
  const w=length/s;
  return <g transform={`translate(${x} ${y}) rotate(${vertical?-90:0}) scale(${s})`} stroke={gold} strokeWidth=".064">
    <path d={`M-.24 0H${w+.24}M0 -.42V.42M${w} -.42V.42`}/>
    <path d={`M-.18 .18L.18 -.18M${w-.18} .18l.36 -.36`} strokeWidth=".117"/>
    <text stroke="none" fill="#e2c697" x={length===53?w*.74:w*.5} y="-.45" fontSize="1.02" textAnchor="middle">{label??length.toFixed(2).replace('.',',')+' m'}</text>
  </g>
}
function Scale({x,y,s=1,l=5}:{x:number;y:number;s?:number;l?:number}){
  return <g transform={`translate(${x} ${y}) scale(${s})`} stroke={gold} strokeWidth=".05">
    {row(5).map(i=><rect key={i} x={i} y="-.19" width="1" height=".19" fill={i%2?gold:'none'}/>)}
    <text fill={gold} stroke="none" fontSize=".7" x="5.46" y=".12">{l} m</text>
  </g>
}
function North({x,y,s=1}:{x:number;y:number;s?:number}){
  return <g transform={`translate(${x} ${y}) scale(${s})`} stroke={gold} strokeWidth=".055">
    <circle r=".88"/><path d="M0 -1.32L-.44 .64 0 .28 .44 .64Z"/><path d="M0 -1.32L-.44 .64 0 .28Z" fill={gold}/>
    <text y="-1.7" fill={gold} stroke="none" fontSize=".74" textAnchor="middle">N</text>
  </g>
}
export function AmphitheatreSection(){
  return <>
    <g strokeWidth=".165" opacity=".58">
      <path d="M-83 -34.85H83M-83 -36H83M-83 -44H83M-83 -44.8H83M-83 -46H83M-83 -48.5H83"/>
      {row(39).map(i=>{
        const x=82*Math.sin((i-19)*Math.PI/40),w=Math.cos((i-19)*Math.PI/40);
        return <path key={i} transform={`translate(${x} -36) scale(${w} 1)`} d="M-.62 0v-.4h.26v-6.88h-.32v-.72H.68v.72H.36V-.4h.26V0ZM-1 -7.3h2M-1 -7.55h2M-.7 -.62H.7"/>;
      })}
      {row(36).map(i=>{
        const y= i<5?4.7+i*.55:i<15?8.51+(i-5)*.56:i<27?17.55+(i-15)*.6:28.97+(i-27)*.62;
        const x= i<5?43.4+i*1.15:i<15?50.1+(i-5)*.92:i<27?64+(i-15)*.85:75.6+(i-27)*.78;
        return <path key={i} d={`M${-x} ${-y}H${x}`}/>;
      })}
      {[[-4.15,42.5],[-13.55,59.3],[-16.95,59.3],[-24.15,74.2],[-28.35,74.2]].map(([y,x])=><path key={y} d={`M${-x} ${y}H${x}`}/>)}
      {[[59.3,13.55,10],[74.2,24.15,20]].map(([r,y,n])=>row(n-1).map(j=>{
        const t=Math.PI*((j+1)/n-.5);
        return <path key={r+'-'+j} transform={`translate(${r*Math.sin(t)} ${-y}) scale(${Math.cos(t)} 1)`} d="M-1 0v-1.6a1 1 0 0 1 2 0V0M-1.25 0v-1.6a1.25 1.25 0 0 1 2.5 0V0"/>;
      }))}
      <path d="M-42.5 0H42.5M-42.5 -1H42.5"/>
    </g>
    {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'} strokeWidth=".208" opacity=".85">
      {/* The cutting plane goes through open arches. Project the next bay in elevation. */}
      <path fill="currentColor" fillOpacity=".095" d="M43.8 0H44V-2.7L55 -8.9 67 -16.5 78.6 -29V0H74.7V-4.3a1.9 1.9 0 0 0 -3.8 0V0H62.7V-3.8a1.7 1.7 0 0 0 -3.4 0V0H50.9V-2.7a1.4 1.4 0 0 0 -2.8 0V0Z"/>
      <path d="M70.45 0V-4.3a2.35 2.35 0 0 1 4.7 0V0M58.85 0V-3.8a2.15 2.15 0 0 1 4.3 0V0M47.7 0V-2.7a1.8 1.8 0 0 1 3.6 0V0M59.6 -10.6H78.6M67 -16.5H78.6M71 -22.35H78.6M68 -11.4V-13a1.65 1.65 0 0 1 3.3 0V-11.4M73 -11.4v-3a1.8 1.8 0 0 1 3.6 0v3M73 -16.5v-2a1.8 1.8 0 0 1 3.6 0v2"/>
      {[.9,11.4,23.25].map((level,i)=><g key={level} transform={'translate(0 '+(-level)+')'}>
        <path d={`M78.6 0V-10H80V0ZM85.1 0V-10H87.3V0ZM91.9 0V-10H94V0Z`} fillOpacity=".14" fill="currentColor"/>
        <path transform={'translate(0 '+(i?-1.35:0)+')'} d="M80 0V-6Q82.5 -11 85.1 -6V0M87.3 0V-6Q89.6 -10.6 91.9 -6V0M80 -6.8Q82.5 -11.8 85.1 -6.8M87.3 -6.8Q89.6 -11.4 91.9 -6.8"/>
      </g>)}
      <path d="M91.8 -34.8V-48H94V-34.8ZM42.5 0V-4.15H43.4M59.3 -13.55V-16.95H64M74.2 -24.15V-28.35H75.6"/>
      {row(9).map(i=><path key={i} transform={'translate('+(i*4.2+2.9)+' 0)'} d="M0 0V6H.62V0M0 .6H4.2M.62 3.3L3.5 .6" strokeWidth=".15"/>)}
      <path d="M0 6H42.5M42.5 0V12H94V0M44 0H94M45 0v12M90 0v12M42.5 9H94" strokeWidth=".175"/>
    </g>)}
    <use href="assets/coliseo/section.svg#tracing"/>
  </>
}
function FlavianPlan(){
  return <>
    <use href="assets/coliseo/plan.svg#tracing"/>
    <g strokeWidth=".14" opacity=".65">
      {[94,92,86.2,78.6,67.5,55.5,44.5,42.5].map(a=><ellipse key={a} rx={a} ry={a-16}/>)}
    </g>
    <path strokeDasharray="2 .9 .3 .9" d="M-97 0H97M0 -80V80" stroke={gold} strokeWidth=".2"/>
  </>
}
export function ChapelSection(){
  return <>
    <path d={elevation} opacity=".53" strokeWidth=".042"/>
    <path d={sectionFill} fill="currentColor" fillRule="evenodd" fillOpacity=".22" stroke="none"/>
    <path d={shellInside} strokeWidth=".031" fill="#171717" fillOpacity=".61"/>
    <path d={sectionDetail} strokeWidth=".038"/>
    <path d={sectionPath} strokeWidth=".093"/>
    <path d="M-16.5 -.41H-15.58M-11.2 -.41H-10.56M24.32 -.41H26.8" strokeWidth=".047"/>
  </>
}
function ChapelPlan(){
  return <>
    <path d={fittings} strokeWidth=".041" opacity=".76"/>
    <path d={floorFill} fill="currentColor" fillOpacity=".3" stroke="none" fillRule="evenodd"/>
    <path d={floorPath} strokeWidth=".097"/>
    <path d={floorDetail} strokeWidth=".049"/>
    <path d={canopy} strokeDasharray=".33 .23" strokeWidth=".05" opacity=".8"/>
    <g stroke={gold} strokeWidth=".046">
      <path d="M-17.45 -4.65H26.6" strokeDasharray=".65 .26 .09 .26"/>
      <path d="M-17.45 -4.65v-.75M26.6 -4.65v-.75" strokeWidth=".13"/>
      <g textAnchor="middle" fill={gold} stroke="none" fontSize=".75"><text x="-17.45" y="-5.75">A</text><text x="26.6" y="-5.75">A′</text></g>
    </g>
  </>
}
const axis=(n:number)=>row(n).map(i=>(i-(n-1)/2)*4.296+(i===0?.616:i===n-1?-.616:0));
function TempleSheet({section,compact}:{section:boolean;compact:boolean}){
  const half=section?0:15.44;
  const col=(x:number,y:number,h:number,w:number)=><g key={x+','+y} transform={'translate('+x+' '+y+') scale('+w+' '+h+')'} strokeWidth=".054">
    <path vectorEffect="non-scaling-stroke" strokeWidth=".75" d="M-1 0L-.78 -.91Q-1.1 -.92 -1.14 -.96H-1.2V-1H1.2V-.96H1.14Q1.1 -.92 .78 -.91L1 0ZM-.78 -.91H.78M-1.14 -.96H1.14M-.55 0L-.45 -.91M.55 0L.45 -.91M0 0V-.91"/>
  </g>;
  return <svg className={compact?'cutaway siteCut drawing':'drawing'} viewBox={section?'-42 -22 84 30':'-42 -21 84 44'}
    role="img" aria-label={'Partenón · '+(section?'Sección longitudinal':'Planta general')} stroke="currentColor" fill="none" strokeWidth={compact?.17:.09}>
    {section?<g>
      <path d="M-37 0H37M-36.19 0v-.52h.72v-.52h.72v-.52h6.15v-.72h57.2v.72h6.15v.52h.72v.52h.72V0M-34.75 -1.56H34.75"/>
      {[-1,1].map(s=><g key={s}>{col(s*33.752,-1.56,10.43,.95)}{col(s*27.1,-2.28,9.85,.83)}
        <path transform={'scale('+s+' 1)'} d="M32.75 -11.99h2v-3.29h-2ZM26.3 -12.13h1.6v-2.2h-1.6ZM21 -2.28v-11.45h1.2v11.45M21 -11.48h1.2"/>
      </g>)}
      <path d="M-34.6 -15.28H34.6V-19.2H-34.6ZM-34 -18.64H34M-34 -16H34M-28 -14.33H28M-4.8 -9.03H19v-.78H-4.8Z"/>
      {row(17).map(i=><path key={i} transform={'translate('+(i*4.12-33)+' 0)'} d="M0 -16v-2.64h.35V-16"/>)}
      {row(10).map(i=><g key={i}>{col(i*2.5-4.2,-2.28,6.75,.56)}{col(i*2.5-4.2,-9.81,4.05,.42)}</g>)}
      {[-17.4,-12.2].map(x=>col(x,-2.28,11.65,.58))}
      <path fill={gold} fillOpacity=".42" d="M-8.8 -2.28v-11.45h1.2v11.45ZM-.4 -2.28v-1.1h1.2l.53-7.5-.3-1.15 .39-.53-.2-1.2 1.2.35-.12.96 .66.34-.38 1.38.6 7.35H5v1.1ZM6.8 -2.28v-.29h8.8v.29Z"/>
      <Dim x={-38} y={0} length={19.2} vertical s={1.6}/>
    </g>:<>
      {row(3).map(i=><rect key={i} x={-34.75-.72*i} y={-15.44-.72*i} width={69.5+1.44*i} height={30.88+1.44*i}/>)}
      <rect x="-28.6" y="-10.85" width="57.2" height="21.7"/>
      <g fill="currentColor" fillOpacity=".48">
        {axis(17).map((x,i)=><g key={i}>{axis(8).map((z,j)=>i*j===0||i===16||j===7?<circle key={j} cx={x} cy={z} r=".952"/>:null)}</g>)}
        {[-1,1].map(s=><g key={s} transform={'scale('+s+' '+s+')'}>
          <path d="M-24.4 -10.85h48.8v1.15h-48.8ZM21 -9.7h1.2v7.25H21ZM21 9.7h1.2v-7.25H21Z"/>
          {row(6).map(i=><circle key={i} cx="27.1" cy={i*3.84-9.6} r=".8"/>)}
        </g>)}
        <path d="M-8.8 -9.7h1.2V9.7h-1.2Z"/>
        {[-1,1].map(s=><g key={s}>
          {row(10).map(i=><circle key={i} cx={-4.2+i*2.5} cy={5.65*s} r=".56"/>)}
          {[-17.4,-12.2].map(x=><circle key={x} cx={x} cy={3.7*s} r=".58"/>)}
        </g>)}
        {[-2.82,0,2.82].map(z=><circle key={z} cx="-4.2" cy={z} r=".56"/>)}
      </g>
      <path d="M-.62 -3.775h5.64v7.55H-.62ZM6.8 -3.4h8.8v6.8H6.8ZM7.1 -3.1h8.2v6.2H7.1Z"/>
      <path d="M-38 0H38" strokeDasharray="1 .4 .12 .4" stroke={gold}/>
      <Dim x={-38} y={15.44} length={30.88} vertical s={1.6}/><North x={39} y={-13} s={1.6}/>
    </>}
    <Dim x={-34.75} y={half+4.4} length={69.5} s={1.6}/><Scale x={24} y={half+6.6} s={2} l={10}/>
  </svg>
}

export function SiteDrawing({id,section=false,compact=false}:{id:SiteId;section?:boolean;compact?:boolean}){
  if(id==='partenon')return <TempleSheet section={section} compact={compact}/>;
  const ron=id==='ronchamp';
  const frame=ron?(section?'-18 -17.5 49 25':'-21.5 -21 54 38'):(section?'-116 -56 234 79':'-118 -97 242 200');
  return <svg className={compact?'cutaway siteCut drawing':'drawing'} viewBox={frame}
    fill="none" stroke="currentColor" strokeWidth={ron?.07:.31} strokeLinejoin="round" strokeLinecap="round" role="img"
    aria-label={(section?'Sección longitudinal':'Planta')+(ron?' · Ronchamp':' · Coliseo')+' · Cotas del modelo'}>
    {ron?section?<ChapelSection/>:<ChapelPlan/>:section?<AmphitheatreSection/>:<FlavianPlan/>}
    {!compact&&(ron?section?<><Dim x={-9.606} y={-14.5} length={35.168} label="35,17 m"/><Dim x={-9.99} y={4} length={26.078} label="26,08 m"/><Dim x={28.4} y={0} length={11.216} label="11,22 m" vertical/><Scale x={19.3} y={4}/></>:
      <><Dim x={-11.204} y={14.6} length={34.247} label="34,25 m"/><Dim x={-19.5} y={11.043} length={27.228} label="27,23 m" vertical/><Dim x={-9.99} y={-18.5} length={26.078} label="26,08 m"/><North x={28.1} y={-15.5}/><Scale x={23.5} y={11.8}/></>:
      section?<><Dim x={-94} y={16} length={188} s={4}/><Dim x={-42.5} y={-51.2} length={85} s={3.5}/><Dim x={114} y={0} length={48.5} s={4} vertical/><Scale x={-90} y={-51.2} s={4} l={20}/></>:
      <><Dim x={-94} y={91} length={188} s={5}/><Dim x={-105} y={78} length={156} s={5} vertical/><Dim x={-42.5} y={0} length={85} s={4}/><Dim x={0} y={26.5} length={53} s={3.5} vertical/><North x={97} y={-69} s={5.5}/><Scale x={72} y={71} s={5} l={25}/></>)}
  </svg>
}
