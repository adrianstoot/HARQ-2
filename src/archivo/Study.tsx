import {type LucideIcon,DoorOpen,Church,Armchair,Table2,Blinds,PanelsTopLeft,Droplets,PanelTop,Mountain,CornerDownRight,Sunrise,DoorClosed,Columns3,Flower2,Scroll,GalleryHorizontal,Tent,Circle,ArrowUpFromLine,ArrowLeftRight,ArrowDownToLine,Crown,Route,Shell,SquareDashedBottom,Radius,Waypoints,AlignHorizontalJustifyCenter,MoveHorizontal} from 'lucide-react';
import {photoFor,sitePhotos} from './sitePhotos';
import {sites,type SiteId} from './sites';
import type {Tour} from '@/three/Tour';
import {SiteLayers,SiteHistory,SiteNotes} from './SitePanels';
import {SiteDrawing} from './SiteDrawing';
import {COLOSSEUM_ELEMENTS} from '@/data/colosseum';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Box,BrickWall,ChevronLeft,ChevronRight,Columns2,Compass,Download,Expand,FileText,Footprints,Info,Layers,Maximize2,Minus,Plus,RotateCcw,Scan,Scissors,Sun,X,ArrowUp,ArrowDown,LocateFixed,Images,List,Landmark} from 'lucide-react';
import type {PantheonScene} from '@/three/PantheonScene';
import type {PantheonCameraPreset} from '@/types/harq';
import Construction from './Construction';
import {solarPosition} from '@/three/solar';
import {PANTHEON_ELEMENTS as parts, CONCRETE_STRATA} from '@/data/pantheon';
import {num} from './catalogo';
import {History,LayersPanel} from './Panels';
import {places as pantheonPlaces} from '@/three/landmarks';
import Gallery from './Gallery';
import {Drawing} from './Drawings';
import Panorama from './Panorama';
import './study.css';
import './mesa.css';
import './exhibition.css';
import {pointImage,PanelImage} from './PanelImage';

function pantheon(scene:Tour|PantheonScene|null):scene is PantheonScene{
  return !!scene&&'setAssembly' in scene;
}


const siteIcons:Record<string,LucideIcon>={
 zeus:Crown,peristyleColumns:Columns3,doricEntablature:Layers,pedimentsSculpture:Mountain,krepisStylobate:Layers,opticalRefinements:Radius,
 panathenaicFrieze:GalleryHorizontal,cellaNaosUColonnade:Landmark,athenaParthenos:Crown,westTreasuryIonic:Scroll,
 pronaosOpisthodomos:DoorOpen,timberRoofTruss:Tent,marbleRoofTiles:PanelsTopLeft,
 shell:Shell,towers:Sun,walls:BrickWall,door:DoorOpen,glass:PanelsTopLeft,furniture:Armchair,
 floor:Table2,eastAltar:Church,cistern:Droplets,north:CornerDownRight,redChapel:Sunrise,sideAltar:Plus,
 prow:Mountain,drain:ArrowDownToLine,louvers:Blinds,innerDoor:PanelTop,lightSlot:Sun,soffit:Layers,
 tuscanOrder:DoorClosed,ionicOrder:Scroll,corinthianOrder:Flower2,atticWall:BrickWall,velarium:Tent,
 arenaFloor:Circle,caveaSeating:Layers,vomitoria:Waypoints,porticusSumma:Columns3,hypogeum:SquareDashedBottom,
 hypogeumLifts:ArrowUpFromLine,annularVaults:GalleryHorizontal,valadierButtress:Landmark,podiumImperialBox:Crown,
 westBays:Radius,eastRhythm:AlignHorizontalJustifyCenter,cornice:Layers,arenaEdge:MoveHorizontal,galleryPass:Route,hypogeumAxis:ArrowLeftRight
};
function LandmarkIcon({i}:{i:number}){
  const marks=[
    'M5 5H19V7H5ZM7 9V21M10 9V21M14 9V21M17 9V21',
    'M6 22V12L3 5H21L18 12V22M10 22V13L6 8M14 22V13L18 8M12 12V6M5 15H19',
    'M4 5H20L22 8V16L20 19H4L2 16V8ZM7 9H17M7 12H17M7 15H17',
    'M2 9L12 3L22 9ZM5 11V19M9 11V19M15 11V19M19 11V19M2 21H22',
    'M9 3V13H15V3M6 14H18V17H6ZM3 17H21V20H3Z',
    'M3 21V11A9 9 0 0 1 21 11V21M7 21V11A5 5 0 0 1 17 11V21M3 12H7M21 12H17M5 6L8 9M12 2V6M19 6L16 9M3 17H7M21 17H17',
    'M2 20V14H22V20ZM4 12A8 8 0 0 1 20 12ZM9 12Q12 -2 15 12M6 16V19M11 16V19M16 16V19'
  ];
  return <svg className="pinIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d={marks[i]||marks[3]}/></svg>
}

type Mode='3D'|'Planos'|'Construcción'|'Información'|'Interior'|'Capas'|'Historia';
const buttons=[['3D',Box],['Planos',Scan],['Capas',Layers],['Construcción',BrickWall],['Historia',Landmark],['Información',Info]] as const;
const views:Partial<Record<PantheonCameraPreset,string>>={orbit:'Perspectiva',facade:'Fachada',porticoDetail:'Capiteles',section:'Sección',plan2d:'Planta',elevation:'Alzado'};
const inside:Partial<Record<PantheonCameraPreset,string>>={interior:'Rotonda',chapels:'Capillas',conch:'Bóveda del ábside',domeUp:'Óculo',pavement:'Pavimento',madonna:'Tumba de Rafael',annunciation:'Anunciación',clemenza:'Virgen de la Clemencia',altar:'Altar mayor',agnes:'Santa Inés',anne:'Santa Ana'};
const clock=(hour:number)=>num(Math.floor(Math.round(hour*60)/60))+':'+num(Math.round(hour*60)%60);
function SunArc({time,set,latitude}:{latitude?:number,time:number,set:(v:number)=>void}){
  const t=(time-7)/10, x=30+540*t, y=54-152*t*(1-t);
  const angle=Math.round(solarPosition(time,latitude).elevation*180/Math.PI)+'°';
  return <div className="sunarc">
    <svg viewBox="0 0 600 63" className="arc" fill="none" stroke="url(#sunGold)" aria-hidden="true">
      <defs>
        <linearGradient id="sunGold"><stop stopColor="#d7a364"/><stop offset=".5" stopColor="#fff1bc"/><stop offset="1" stopColor="#d7a364"/></linearGradient>
        <radialGradient id="sunGlow"><stop stopColor="#fffedb"/><stop offset=".6" stopColor="#ffdc8c"/><stop offset="1" stopColor="#fff0c1"/></radialGradient>
      </defs>
      <path d="M30 54H570 M30 54Q300 -22 570 54"/>
      {[30,165,300,435,570].map(v=><path key={v} d={'M'+v+' 50v8'} stroke="#ffdfa1"/>)}
      {[14,586].map(v=><g key={v} transform={'translate('+v+' 54)'} stroke="currentColor" strokeLinecap="round" strokeWidth="1.25">
        <path d="M-5 0A5 5 0 0 1 5 0Z" fill="currentColor"/>
        <path d="M-8 0H8M-5 3H5M-3 6H3M0-8V-10M-6-5L-8-7M6-5L8-7"/>
      </g>)}
      <path d={'M'+x+' '+y+'V54'} stroke="#ffe0a2" strokeDasharray="2 2"/>
      <circle cx={x} cy="54" r="2" fill="#fff1b6"/>
      <circle cx={x} cy={y} r="6.8" stroke="#fff5ce" fill="url(#sunGlow)"/>
      {y<37&&<text x={x+10} y={y+11} stroke="none" fill="currentColor">{angle}</text>}
    </svg>
    <input type="range" min={420} max={1020} step={5} value={Math.round(time*60)} aria-label="Hora solar" aria-valuetext={clock(time)+' · '+angle} onChange={e=>set(+e.target.value/60)}/>
    <div>{clock(time)} · Solsticio de verano · {angle}</div>
  </div>
}

const partViews:Record<string,string>={
  tiles:'build10',battens:'build10',trusses:'build10',columns:'study0',capitals:'study1',
  entablature:'study2',pediment:'study3',block:'study7',drum:'build2',arches:'study5',
  niches:'study9',aediculae:'study11',attic:'study17',dome:'build8',steps:'study6',
  oculus:'study19',coffers:'study18',floor:'study8'
};
function Notes({part,select,gallery}:{gallery:()=>void,part:string|null,select:(id:string|null)=>void}){
  const d=part?parts[part]:null;
  return <div className="notes">
    <select aria-label="Elemento arquitectónico" value={part||''} onChange={e=>select(e.target.value||null)}>
      <option value="">Ficha general</option>
      {Object.values(parts).filter(e=>e.id!=='sphere').map(e=><option key={e.id} value={e.id}>{e.name.es}</option>)}
    </select>
    <PanelImage image={partViews[part||""]||"build11"} title={d?.name.es||"Una esfera de luz"}/>
    <button className="showPhotos" onClick={gallery}><Images/>Archivo fotográfico y láminas</button>
    {d?<><p>{d.dimensions.es}</p><p>{d.whatIsIt.es}</p>
      <h4>Material</h4><p>{d.material.es}</p><h4>Construcción</h4><p>{d.howItWasBuilt.es}</p>
      <h4>Función estructural</h4><p>{d.structuralRole.es}</p></>:<>
      
      <p>La altura interior de la rotonda coincide con su diámetro, 43,30 m. Una esfera de ese diámetro tocaría el pavimento en el centro y llegaría hasta el óculo.</p>
      <h4>Roma · Campo de Marte</h4>
      <p>Agripa promovió el primer templo. El edificio conservado se reconstruyó a comienzos del siglo II, en tiempos de Trajano y Adriano. Su arquitecto sigue sin identificarse.</p>
      <p>En 609 se consagró como Santa María de los Mártires. Los altares, la tumba de Rafael y las sepulturas reales pertenecen a distintas etapas de la iglesia.</p>
      <h4>Del pórtico a la rotonda</h4>
      <p>Dieciséis columnas de granito sostienen el pórtico. Tras el cuerpo de unión, ocho grandes machones reciben los empujes de la cúpula. Las exedras y los arcos de descarga reducen el peso propio del tambor.</p>
      <h4>Documentación</h4>
      <p>Reconstrucción interpretativa a escala. Las texturas, esculturas, pinturas y fases de obra combinan datos publicados con aproximaciones gráficas.</p>
      {[['Museos Nacionales de Roma','https://direzionemuseiroma.cultura.gov.it/en/pantheon/'],['Levantamiento de Berna','https://www.mpiwg-berlin.mpg.de/project/pantheon-project'],['Análisis geométrico','https://doi.org/10.1007/s00004-025-00843-x'],['Visita virtual del Panteón','https://www.pantheonroma.com/en/virtual-tour-pantheon/']].map(([label,url])=><a target="_blank" rel="noreferrer" key={url} href={url}>{label} ↗</a>)}
      <a href="assets/pantheon/CREDITS.md" download>Créditos de las imágenes ↓</a>
    </>}
  </div>
}

function PhotoMatch({close}:{close:()=>void}){
  const [cut,slide]=useState(48);
  return <section className="match" aria-label="Comparar las capillas">
    <img alt="Capillas del Panteón en la fotografía de referencia" src="assets/pantheon/chapels.jpg"
      style={{clipPath:'inset(0 '+(100-cut)+'% 0 0)'}} draggable={false}/>
    <div className="matchLine" style={{left:cut+'%'}}><span><ChevronLeft/><ChevronRight/></span></div>
    {cut>18&&<span className="matchPhoto">Foto real</span>}
    {cut<82&&<span className="matchModel">Modelo 3D</span>}
    <input autoFocus aria-label="Porcentaje de fotografía real" type="range" min="0" max="100" step=".1"
      value={cut} onChange={e=>slide(+e.target.value)}/>
    <button onClick={close}><ArrowLeft/>Volver al recorrido</button>
  </section>;
}

export default function Study({open,siteId,chapels=false,startPoint=-1,constructionView=false}:{siteId?:SiteId,open:(p:string)=>void,chapels?:boolean,startPoint?:number,constructionView?:boolean}){
  const site=siteId?sites[siteId]:undefined;
  const places=site?.stops??pantheonPlaces;
  const short=site?.name??'Panteón',title=site?.title??'Panteón de Roma';
  const picture=(i:number)=>{
    if(!site)return pointImage(i);
    const stop=site.stops[i];
    const path=sitePhotos[site.id].find(entry=>entry[0]===photoFor[stop.id])?.[3];
    return path?'assets/'+path:stop.photo;
  };
  const component=(id:string)=>site?site.stops.find(s=>s.id===id)?.name??(site.id==='coliseo'?COLOSSEUM_ELEMENTS[id]?.name.es:undefined):parts[id]?.name.es;
  const plan=(section:boolean)=>site?<SiteDrawing id={site.id} section={section}/>:<Drawing section={section}/>;
  const host=useRef<HTMLDivElement>(null), scene=useRef<PantheonScene|Tour|null>(null);
  const [loaded,progress]=useState(0);
  const [ready,setReady]=useState(false),[error,fail]=useState(''),[mode,setMode]=useState<Mode>(chapels?'Interior':'3D');
  const [view,setView]=useState<PantheonCameraPreset>(chapels?'chapels':'orbit'), [time,setTime]=useState(siteId==='partenon'?16:siteId==='coliseo'?9.5:11.75);
  const [part,setPart]=useState<string|null>(null),[tab,setTab]=useState(0),[expanded,enlarge]=useState(-1);
  const [walk,setWalk]=useState(false),[pano,setPano]=useState(false);
  const [clay,setClay]=useState(false),[saving,save]=useState(false);
  const interior=mode==='Interior', assembling=mode==='Construcción', layers=mode==='Capas', panel=!interior&&mode!=='3D';
  const [cut,slice]=useState(false),[moment,remember]=useState(1);
  const [matching,match]=useState(false),[showLight,toggleLight]=useState(false);
  const [photo,whichPhoto]=useState('sheets');
  const [points,show]=useState(!chapels),[focus,focusOn]=useState(-1);
  const markers=useRef<HTMLDivElement>(null);
  const detail=places[focus];
  const reference=site&&detail?sitePhotos[site.id].find(([id])=>id===photoFor[site.stops[focus].id]):undefined;
  function inspect(i:number){
    if(!ready)return;
    const target=(i+places.length)%places.length;
    focusOn(target);setPart(null);
    scene.current?.inspect(target);
  }
  function returnToView(){
    scene.current?.leaveInspection();
    match(false);focusOn(-1);
  }
  function showGallery(name:string){whichPhoto(name);enlarge(2)}
  useEffect(()=>{
    scene.current?.connectMarkers(points&&focus===-1&&!assembling&&!layers&&view!=='plan2d'?markers.current:null);
  },[points,focus,assembling,layers,view,ready]);
  function change(m:Mode){
    toggleLight(false);
    if(m===mode&&assembling)return;
    if(m==='Construcción'){scene.current?.setSection(false);scene.current?.setExtrusion(1);scene.current?.present('orbit')}
    setMode(m);setWalk(m==='Interior');setPart(null);enlarge(-1);
    if(m==='Información'&&mode!=='Capas'&&mode!=='Construcción')return;

    if(m==='Planos')setTab(0);
    setView(m==='Planos'?'section':m==='Interior'?(siteId==='partenon'?'zeus':'interior') as PantheonCameraPreset:'orbit');
    slice(m==='Planos');setClay(false);
  }
  useEffect(()=>{
    // Defer creation until after layout, including React's strict-mode remount.
    setReady(false);
    let cancelled=false;
    const frame=requestAnimationFrame(async()=>{
      if(!host.current)return;
      try{
        if(site){
          const {Tour}=await import('@/three/Tour');
          if(cancelled||!host.current)return;
          const tour=new Tour(host.current,site,setPart);
          scene.current=tour;
          await tour.load(progress);
          if(!cancelled)setReady(true);
          return;
        }
        const {PantheonScene}=await import('@/three/PantheonScene');
        if(cancelled||!host.current)return;
        const model=new PantheonScene(host.current,{
          theme:'dark', quality:window.innerWidth>800?'ultra':'balanced',
          onSelect:id=>{if(id&&parts[id])setPart(id);else setPart(null)},
          onProgress:(done,count)=>progress(Math.round(done/count*100)),onReady:()=>setReady(true)
        });
        scene.current=model;
        model.setSection(false);model.present(chapels?'chapels':'orbit');
      }catch(e){if(!cancelled){console.error(e);fail('No se pudo cargar el modelo. Puedes consultar los planos y la panorámica.')}}
    });
    return ()=>{cancelled=true;cancelAnimationFrame(frame);scene.current?.dispose();scene.current=null};
  },[]);
  useEffect(()=>{
    const s=scene.current;
    if(!ready||!s)return;
    if(assembling)return;
    if(pantheon(s))s.setAssembly(null);
    s.setSection(cut);
    s.setExtrusion(view==='plan2d'?.18:1);
    if(layers)s.presentLayers();else if(mode==='Historia'&&view==='orbit')s.presentHistory();else s.present(view,walk);
  },[ready,view,cut,walk,mode,layers]);
  useEffect(()=>{
    const s=scene.current;
    if(!ready||!s)return;
    s.setRenderMode(clay?'maqueta':'material');
  },[ready,clay]);
  useEffect(()=>{scene.current?.setSunHour(time)},[ready,time]);
  useEffect(()=>{scene.current?.select(part)},[ready,part]);
  useEffect(()=>{if(ready){if(places[startPoint])inspect(startPoint);else if(constructionView)change('Construcción')}},[ready]);

  useEffect(()=>{
    const back=(e:KeyboardEvent)=>{
      if(detail&&!matching&&expanded===-1&&!pano&&!(e.target instanceof HTMLSelectElement)){
        if(e.key==='ArrowRight')inspect(focus+1);
        if(e.key==='ArrowLeft')inspect(focus-1);
      }
      if(e.key!=='Escape')return;
      if(showLight&&!detail&&!pano&&expanded===-1)toggleLight(false);
      else if(matching)match(false);
      else if(pano)setPano(false);
      else if(expanded!==-1)enlarge(-1);
      else if(detail)returnToView();
      else if(interior||panel)change('3D');else open('');
    };
    window.addEventListener('keydown',back);return ()=>window.removeEventListener('keydown',back);
  });
  async function exportImage(){
    if(!scene.current)return;
    save(true);
    try{
      const data=await scene.current.capture4K();
      const a=document.createElement('a');
      a.download='HARQ-'+short+'-'+(detail?num(focus+1)+'-'+detail.name:view)+'.png';a.href=URL.createObjectURL(data);a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    }catch{fail('No se pudo generar la captura.')}finally{save(false)}
  }
  function selectView(v:PantheonCameraPreset){
    setPart(null);setWalk(interior&&(!!site||v==='interior'));slice(v==='section');setView(v);
    if(v===view)mode==='Historia'&&v==='orbit'?scene.current?.presentHistory():scene.current?.present(v,interior&&(!!site||v==='interior'));
  }
  function draw(i:number){
    return <button className="blueprint" key={i} onClick={()=>enlarge(i)}><span>{i?'02   Sección longitudinal':'01   Planta general'}<Expand/></span>{plan(i===1)}</button>
  }

  const visits=places.map((p,i)=><option key={i} value={i}>{num(i+1)} · {p.name}</option>);
  return <div data-site={siteId} className={'room '+(detail?'immersive inspecting':interior?'immersive':'')+(matching?(site?' paired':' matching'):'')}>
    <div className="backdropStudy" aria-hidden={expanded!==-1||pano?true:undefined} ref={node=>{if(node)node.inert=expanded!==-1||pano}}>
    {detail?<header className="tools">
      <button onClick={returnToView}><ArrowLeft/>Volver</button><b>HARQ <span> / Puntos de interés</span></b>
      <select aria-label="Elegir punto de interés" value={focus} onChange={e=>inspect(+e.target.value)}>{visits}</select>
      {reference&&<button className="pairToggle" title="Comparar con la referencia" onClick={()=>match(true)}><Columns2/><span>Foto / 3D</span></button>}
      <button disabled={saving} onClick={exportImage} title="Descargar detalle"><Download/></button>
    </header>:<header className="tools">
      <button onClick={()=>interior?change('3D'):open('')}><ArrowLeft/>{interior?short:'Archivo'}</button>
      <b>HARQ <span> / {interior?'Visita interior':short}</span></b>
      {!interior&&<button onClick={()=>open(site?'comparar/'+site.id:'comparar')} title="Comparar"><Columns2/><span>Comparar</span></button>}
      {view==='chapels'&&<button title="Comparar con la foto real" disabled={!ready} onClick={()=>{
        scene.current?.present('chapels');match(true)
      }}><Columns2/>Foto / 3D</button>}
      <button onClick={()=>setPano(true)} title={siteId&&siteId!=="ronchamp"?"Panorámica del modelo":"Panorámica fotográfica"}><Compass/>{site?"Vista 360°":"Foto 360°"}</button>
      {view==='chapels'&&<button className="captureInterior" title="Descargar capillas en 4K" disabled={!ready||saving} onClick={exportImage}><Download/></button>}
      {!interior&&<button disabled={!ready||saving} onClick={exportImage} title="Descargar vista en PNG"><Download/><span>{saving?'Guardando…':'Exportar'}</span></button>}
      <button title="Pantalla completa" onClick={()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}><Maximize2/></button>
    </header>}
    <div className="desk">
      <div className="viewport">
        <div ref={host} className="model"/>
        {matching&&(reference?<section className="sideReference" aria-label="Comparar la referencia y el modelo">
          <button autoFocus onClick={()=>match(false)}><ArrowLeft/>Volver</button>
          <figure>
            <img src={'assets/'+reference[3]} alt={reference[1]}/>
            <figcaption>{reference[1]} · {reference[4]?<a href={reference[4]} target="_blank" rel="noreferrer">{reference[2]} ↗</a>:reference[2]}</figcaption>
          </figure>
          <span>{detail?.name} · 3D</span>
        </section>:<PhotoMatch close={()=>match(false)}/>)}
        {view==='chapels'&&!detail&&<button title="Cambiar la luz solar" className="sunTime" aria-pressed={showLight}
          onClick={()=>toggleLight(!showLight)}><Sun/>{clock(time)}</button>}
        {points&&!assembling&&!layers&&!detail&&view!=='plan2d'&&<div ref={markers} className={site?'model markers siteMarkers':'model markers'}>
          {places.map((p,i)=>{const Icon=site&&siteIcons[site.stops[i].id];return <button key={i} className="point" hidden aria-label={'Enfocar '+p.name} onClick={()=>inspect(i)}>
            {Icon?<Icon className="pinIcon" aria-hidden="true"/>:!interior&&<LandmarkIcon i={i}/>}<span>{p.name}</span></button>})}
        </div>}
        {detail&&<section className="caption" key={focus}>
          <img alt="" className="captionImage" src={picture(focus)}/>
          <div className="eyebrow">{num(focus+1)} / {places.length} &nbsp; · &nbsp; {detail.type}</div>
          <h2>{detail.name}</h2><p>{detail.description}</p>
          <div>
            <button aria-label="Punto anterior" title="Punto anterior" onClick={()=>inspect(focus-1)}><ChevronLeft/></button>
            {detail.photo&&<button onClick={()=>showGallery((site&&photoFor[site.stops[focus].id])||detail.photo!)}><Images/>{site&&!photoFor[site.stops[focus].id]?"Ver lámina":"Ver foto"}</button>}
            <button onClick={()=>inspect(focus+1)}>Siguiente <ChevronRight/></button>
          </div>
        </section>}
        {!ready&&!error&&<div className="loader prepare">
          {plan(true)}<div>{loaded===100?'Iluminando el modelo…':loaded?'Cargando materiales · '+loaded+' %':'Preparando '+short+'…'}</div>
          <progress value={loaded} max={100}/></div>}
        {error&&<button className="error" onClick={()=>ready&&fail('')}>{error}</button>}
        {!detail&&!interior&&<div className="heading"><div className="eyebrow">{assembling?'Proceso constructivo':layers?'Estudio por capas':mode==='Historia'?'Historia de la obra':'Mesa de estudio 3D'}</div><h1>{title}</h1>
          <div className="eyebrow">{site?.location??'Roma, Italia · Siglo II d. C.'}</div></div>}
        {!assembling&&!layers&&!detail&&<div className="viewmenu">
          <div className="pointMenu">
            <button disabled={!ready||view==='plan2d'} onClick={()=>show(!points)} aria-pressed={points&&view!=='plan2d'} title="Mostrar u ocultar puntos de interés"><LocateFixed/><span>Puntos</span></button>
            <label title="Índice de puntos de interés"><List/>
              <select aria-label="Índice de puntos de interés" disabled={!ready||view==='plan2d'} value="" onChange={e=>{if(e.target.value)inspect(+e.target.value)}}>
                <option disabled value="">Puntos de interés</option>{visits}</select>
            </label>
          </div>
          <select disabled={!ready} value={view} aria-label="Punto de vista" onChange={e=>{const i=places.findIndex(p=>p.photo===(e.target.value==='altar'?'hodegetria':e.target.value));if(i>=0&&view!==e.target.value&&e.target.value!=='interior')inspect(i);else selectView(e.target.value as PantheonCameraPreset)}}>
            {Object.entries(site?(interior?site.inside:site.outside):(interior?inside:views)).map(([v,name])=><option value={v} key={v}>{name}</option>)}
          </select>
          {!interior?<button onClick={()=>change('Interior')}><Footprints/>Recorrer</button>:<button aria-pressed={walk} onClick={()=>{if(!site)setView('interior');setWalk(!walk);setPart(null)}}><Footprints/>{walk?'Salir del paseo':'Caminar'}</button>}
        </div>}
        {(!walk||detail)&&<div className="zoom">
          <button title="Acercar" onClick={()=>scene.current?.zoom(.83)}><Plus/></button>
          <button title="Restablecer vista" onClick={()=>detail?inspect(focus):layers?scene.current?.presentLayers():assembling&&pantheon(scene.current)?scene.current.frameStage():mode==='Historia'&&view==='orbit'?scene.current?.presentHistory():scene.current?.present(view)}><RotateCcw/></button>
          <button title="Alejar" onClick={()=>scene.current?.zoom(1.2)}><Minus/></button>
        </div>}
        {part&&component(part)&&mode!=='Información'&&!interior&&!assembling&&!layers&&<button className="picked" onClick={()=>setMode('Información')}>{component(part)}<ArrowLeft style={{transform:'rotate(180deg)'}}/></button>}
        {detail?null:interior?<>{(view!=='chapels'||showLight)&&<SunArc latitude={site?.latitude} time={time} set={setTime}/>}{walk&&<div className="walk">
          <span>WASD · Arrastra para mirar</span>
          {['KeyW','KeyS'].map((key,i)=><button key={key} aria-label={i?'Retroceder':'Avanzar'}
            onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);scene.current?.visit.move(key,true)}}
            onLostPointerCapture={()=>scene.current?.visit.move(key,false)}>{i?<ArrowDown/>:<ArrowUp/>}</button>)}
        </div>}</>:<>
        {mode==='3D'&&<div className="options">
          <button aria-pressed={cut} onClick={()=>selectView(cut?'orbit':'section')}><Scissors/>Cortar</button>
          <button aria-pressed={clay} onClick={()=>setClay(!clay)}><Box/>Maqueta</button>
        </div>}
        </>}
      </div>
      {panel&&!detail&&<aside className="drawer">
        <div className="drawerTop">
          {mode==='Planos'?([['Planos',FileText],['Análisis',Layers],['Datos',Info]] as const).map(([label,Icon],i)=>
            <button key={i} aria-pressed={i===tab} onClick={()=>setTab(i)}><Icon/>{String(label)}</button>):<b>{mode}</b>}
          <button aria-label="Cerrar panel" onClick={()=>change('3D')}><X/></button>
        </div>
        {site&&(mode!=='Planos'||tab!==0)?layers?<SiteLayers scene={ready&&scene.current&&!(pantheon(scene.current))?scene.current:null} site={site}/>:mode==='Historia'?<SiteHistory site={site} at={moment} select={remember} go={inspect}/>:<SiteNotes site={site} analysis={mode==='Planos'&&tab===1} part={part} select={setPart} gallery={showGallery}/>:layers?<LayersPanel scene={ready&&pantheon(scene.current)?scene.current:null}/>:mode==='Historia'?<History go={ready?inspect:undefined} at={moment} select={remember}/>:mode==='Planos'?tab===0?<div className="blueprints">
          {draw(0)}{draw(1)}{site&&<button className="showPhotos" onClick={()=>showGallery("sheets")}><Images/>Archivo fotográfico y láminas</button>}
          <div className="samples">{(siteId==='partenon'?[['Mármol','krepisStylobate'],['Madera','timberRoofTruss'],['Oro y marfil','athenaParthenos']]:siteId==='ronchamp'?[['Revoco','lime'],['Hormigón','roof'],['Madera','wood']]:[['Travertino','marble_cliff_05'],['Ladrillo','church_bricks_03'],['Mármol','marble_rock_01']]).map(([label,img])=><div key={img}><img src={(siteId==='partenon'?'assets/partenon/':siteId==='ronchamp'?'assets/ronchamp/':'assets/pantheon/')+img+'.jpg'} alt=""/>{label}</div>)}</div>
        </div>:tab===1?<div className="notes"><PanelImage image="study6" title="Hormigón graduado"/><p>Los áridos más ligeros se concentran en la parte alta. Observa el cambio de espesor en la sección.</p>
          {CONCRETE_STRATA.map(s=><div className="stratum" style={{borderColor:s.color}} key={s.band}>{s.band} · {s.elevation}<small>{s.aggregate.es} · {s.density}</small></div>)}
          <small>Bandas y densidades orientativas</small></div>:<Notes part={part} select={setPart} gallery={()=>showGallery('exterior')}/>:assembling?
        <Construction scene={ready&&pantheon(scene.current)?scene.current:null} hidden={pano||expanded!==-1}/>:<Notes part={part} select={setPart} gallery={()=>showGallery('exterior')}/>}
      </aside>}
    </div>
    {!detail&&!interior&&<nav className="dock">{buttons.filter(([label])=>!site||label!=='Construcción').map(([label,Icon])=><button key={label} aria-pressed={mode===label} onClick={()=>change(label)}><Icon/>{label}</button>)}
      <button className="dialSwitch" title="Iluminación" aria-label="Iluminación" aria-expanded={showLight} onClick={()=>toggleLight(!showLight)}><Sun/>{clock(time)}</button>
      {showLight&&<SunArc latitude={site?.latitude} time={time} set={setTime}/>} 
    </nav>}
    </div>
    {expanded!==-1&&<div className="enlarged" role="dialog" aria-label="Documentación">
      <header className="tools"><button onClick={()=>enlarge(-1)}><ArrowLeft/>Volver</button><b>{title}</b>
      {['Planta','Sección','Galería'].map((v,i)=><button key={i} aria-pressed={expanded===i} onClick={()=>{whichPhoto('sheets');enlarge(i)}}>{v}</button>)}</header>
      {expanded===2?<Gallery site={site} initial={photo}/>:plan(expanded===1)}</div>}
    {pano&&<Panorama site={siteId} close={()=>setPano(false)}/>}
  </div>
}
