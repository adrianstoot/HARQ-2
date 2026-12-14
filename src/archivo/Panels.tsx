import {PanelImage,pointImage} from './PanelImage';
import {Section} from './Drawings';
import {useEffect,useState} from 'react';
import {ArrowUpRight, Eye, EyeOff, RotateCcw, Target} from 'lucide-react';
import type {PantheonScene} from '@/three/PantheonScene';
import type {PantheonLayerKey} from '@/types/harq';
import {places} from '@/three/landmarks';
import {num} from './catalogo';

const layers:[PantheonLayerKey,string][]=[
  ['roofTiles','Tejas'],['roofBattens','Rastreles y correas'],['roofTrusses','Cerchas del pórtico'],
  ['domeShell','Cúpula y óculo'],['domeCoffers','Casetones'],['relievingArches','Arcos de descarga'],
  ['drumWalls','Muros del tambor'],['porticoOrder','Pórtico y cuerpo de unión'],
  ['interiorOrder','Columnas, capillas y ático'],['floorPlan','Pavimento'],
];

export function LayersPanel({scene}:{scene:PantheonScene|null}){
  const [visible,set]=useState(()=>layers.map(()=>true));
  const [lift,spread]=useState(0),[antique,era]=useState(false),[sphere,mark]=useState(false);
  function reset(){
    set(layers.map(()=>true));spread(0);era(false);mark(false);
  }
  useEffect(()=>{
    if(!scene)return;
    return ()=>{
      layers.forEach(([key])=>scene.setLayerVisible(key,true));
      scene.setLayerVisible('analyticSphere',false);
      scene.setExploded(0);scene.setAtticEra('baroque18');
    };
  },[scene]);
  useEffect(()=>{
    if(!scene)return;
    layers.forEach(([key],i)=>scene.setLayerVisible(key,visible[i]));
    scene.setLayerVisible('analyticSphere',sphere);
    scene.setExploded(lift/100);
    scene.setAtticEra(antique?'hadrianic':'baroque18');
  },[scene,lift,visible,sphere,antique]);
  return <section className="notes dissect">
    <PanelImage image="build11" title="Despiece"/><div className="split"><span>Capas del modelo</span><button onClick={reset}><RotateCcw/>Restaurar</button></div>
    <label className="split">Separación vertical <span>{lift} %</span></label>
    <input aria-label="Separación vertical" type="range" min="0" max="100" value={lift} onChange={e=>spread(+e.target.value)}/>
    <div className="split"><h4>Visibilidad</h4><small>{visible.filter(Boolean).length} / {layers.length}</small></div>
    {layers.map(([key,title],i)=><div className="layerLine" key={key}>
      <button aria-pressed={visible[i]} onClick={()=>set(visible.map((v,k)=>i===k?!v:v))}>
        {visible[i]?<Eye/>:<EyeOff/>}{title}</button>
      <button title={'Aislar '+title} aria-label={'Aislar '+title} onClick={()=>{set(visible.map((_,k)=>i===k));mark(false);spread(0)}}><Target/></button>
    </div>)}
    <h4>Lectura geométrica</h4>
    <button className="layerMode" aria-pressed={sphere} onClick={()=>{mark(!sphere);if(!sphere){spread(0);set(layers.map(([k])=>['floorPlan','porticoOrder','interiorOrder'].includes(k)))}
      else set(layers.map(()=>true))}}>Esfera inscrita · Ø 43,30 m</button>
    <h4>Diseño del ático</h4>
    <div className="pair">{['Siglo II','Siglo XVIII'].map((t,i)=><button className="layerMode" key={t} aria-pressed={antique===!i}
      onClick={()=>{era(!i);mark(false);spread(0);set(layers.map(([k])=>k==='interiorOrder'||k==='floorPlan'))}}>{t}</button>)}</div>
    <small>El estado romano del ático es una hipótesis.</small>
  </section>
}

function ImperialSection(){
  return <svg className="drawing imperial" viewBox="-35 -48 75 55" stroke="currentColor" strokeWidth=".22" fill="none" aria-label="Sección acotada de la rotonda" role="img">
    <defs><clipPath id="drum"><rect x="-28.05" y="-48" width="56.1" height="48.2"/></clipPath></defs>
    <g clipPath="url(#drum)"><Section/></g>
    <path d="M-33 0H33M-21.65 2V5M21.65 2V5M-21.65 3.5H-7M21.65 3.5H7"/>
    <path strokeDasharray=".65 .5" opacity=".8" d="M0 -47V2M0 -43.3H37V0H30M0 -21.65H37"/>
    <text stroke="none" x="0" y="4.25" textAnchor="middle" fill="currentColor" fontSize="2.6">43,30 m</text>
  </svg>
}

const dates=[
  ['27 a. C.','El templo de Agripa','Marco Vipsanio Agripa promovió el primer Panteón en el Campo de Marte. Su nombre permanece en el friso del edificio que vemos hoy.','Inscripción de Agripa'],
  ['118–125','La rotonda imperial','La reconstrucción se suele fechar en época de Adriano. El autor del proyecto sigue sin conocerse. El pórtico conduce a una sala circular de 43,30 metros de diámetro.','Óculo'],
  ['609','Santa María de los Mártires','El emperador Focas cedió el edificio a Bonifacio IV. La consagración cristiana dio un uso nuevo a la rotonda. El altar que vemos hoy corresponde a reformas posteriores.','Altar mayor'],
  ['1520','La tumba de Rafael','Tras su muerte, Rafael fue enterrado en el Panteón. La Virgen de la Roca, obra de Lorenzetto, se instaló sobre el monumento funerario.','Madonna del Sasso'],
  ['Siglo XVIII','La reforma del ático','Paolo Posi transformó la franja entre las dos grandes cornisas. En Capas puedes comparar la composición de época imperial con el trazado del siglo XVIII.','Ático'],
  ['1833','Un retrato en bronce','Giuseppe de Fabris realizó el busto de Rafael para su monumento funerario. Su marco oval se reconoce junto a las columnas del edículo.','Busto de Rafael'],
];
export function History({go,at,select}:{go?: (n:number)=>void;at:number;select:(n:number)=>void}){
  return <section className="notes chronicle"><PanelImage image={pointImage(places.findIndex(p=>p.name===dates[at][3]))} title="Dos milenios en Roma"/>
    <p>Del templo de Agripa a la basílica actual</p>
    {dates.map(([date,title,text,point],i)=><section key={date} className={at===i?'current':''}>
      <button aria-expanded={at===i} onClick={()=>select(i)}><time>{date}</time>{title}<small>{num(i+1)}</small></button>
      {i===at&&<>{i===1&&<ImperialSection/>}<p>{text}</p>
        <button className="see" disabled={!go} onClick={()=>go?.(places.findIndex(p=>p.name===point))}>{point}<ArrowUpRight/></button></>}
    </section>)}
    <a target="_blank" rel="noreferrer" href="https://direzionemuseiroma.cultura.gov.it/en/pantheon/">Museo del Panteón ↗</a>
  </section>
}
