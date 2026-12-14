import {photoFor,sitePhotos} from './sitePhotos';
import {useEffect,useState} from 'react';
import {ArrowUpRight,Eye,EyeOff,Images,RotateCcw,Target} from 'lucide-react';
import type {Tour} from '@/three/Tour';
import {COLOSSEUM_ELEMENTS} from '@/data/colosseum';
import {PanelImage} from './PanelImage';
import {num} from './catalogo';
import type {Site} from './sites';

export function SiteLayers({site,scene}:{site:Site;scene:Tour|null}){
  const defaults=()=>site.layers.map(x=>x[2]);
  const [values,set]=useState(defaults),[lift,spread]=useState(0);
  useEffect(()=>()=>{
    if(!scene)return;
    scene.setExploded(0);
    site.layers.forEach(([key,,visible])=>scene.setLayerVisible(key,visible));
  },[scene,site]);
  useEffect(()=>{
    if(!scene)return;
    scene.setExploded(lift/100);
    site.layers.forEach(([key],i)=>scene.setLayerVisible(key,values[i]));
  },[scene,site,lift,values]);
  return <section className="notes dissect">
    <PanelImage image={site.stops[site.id==='coliseo'?9:0].photo} title="Despiece"/>
    <div className="split"><span>Capas del modelo</span><button onClick={()=>{set(defaults());spread(0)}}><RotateCcw/>Restaurar</button></div>
    <label className="split">Separación vertical <span>{lift} %</span></label>
    <input aria-label="Separación vertical" type="range" min="0" max="100" value={lift} onChange={e=>spread(+e.target.value)}/>
    <div className="split"><h4>Visibilidad</h4><small>{values.filter(Boolean).length} / {values.length}</small></div>
    {site.layers.map(([key,title],i)=><div className="layerLine" key={key}>
      <button aria-pressed={values[i]} onClick={()=>set(values.map((v,k)=>i===k?!v:v))}>
        {values[i]?<Eye/>:<EyeOff/>}{title}</button>
      <button aria-label={'Aislar '+title} title={'Aislar '+title} onClick={()=>{set(values.map((_,k)=>i===k));spread(0)}}><Target/></button>
    </div>)}
  </section>
}

export function SiteHistory({site,at,select,go}:{site:Site;at:number;select:(n:number)=>void;go:(n:number)=>void}){
  return <section className="notes chronicle"><PanelImage image={site.stops[site.story[at][3]].photo} title={site.title}/>
    <p>{site.location}</p>
    {site.story.map(([date,title,text,point],i)=><section key={date} className={at===i?'current':''}>
      <button aria-expanded={at===i} onClick={()=>select(i)}><time>{date}</time>{title}<small>{num(i+1)}</small></button>
      {i===at&&<><p>{text}</p><button className="see" onClick={()=>go(point)}>{site.stops[point].name}<ArrowUpRight/></button></>}
    </section>)}
    <a target="_blank" rel="noreferrer" href={site.link}>{site.source} ↗</a>
  </section>
}

const bibliography = {
  partenon:[['Museo de la Acrópolis · Galería del Partenón','https://www.theacropolismuseum.gr/en/exhibit-halls/parthenon-gallery'],['El friso jónico','https://www.theacropolismuseum.gr/en/sculptural-decoration/frieze']],
  ronchamp: [
    ['Estructura de la cubierta','https://sites-le-corbusier.org/oeuvres/chapelle-notre-dame-du-haut-ronchamp/'],
    ['Danièle Pauly · Estudio de la capilla','https://architecture-history.org/books/Le%20Corbusier%2C%20the%20Chapel%20at%20Ronchamp%20%20Pauly%2C%20Dani%C3%A8le.pdf#page=79'],
    ['Fachada norte · Fotografía de roryrory','https://www.flickr.com/photos/16707687@N00/2501817884'],
  ],
  coliseo: [
    ['La cávea y el mirador','https://colosseo.it/en/marvels/the-cavea-of-the-colosseum-and-the-belvedere-terrace/'],
    ['Galerías meridionales','https://colosseo.it/en/southern-ambulatories/'],
    ['Pretiles y balaustradas','https://colosseo.it/en/opere/barriers-and-balustrades/'],
  ],
};

export function SiteNotes({site,part,select,gallery,analysis=false}:{site:Site;part:string|null;select:(id:string|null)=>void;gallery:(photo:string)=>void;analysis?:boolean}){
  const sections=site.id==='coliseo'?Object.values(COLOSSEUM_ELEMENTS).map(d=>({id:d.id,name:d.name.es})):site.stops;
  const point=site.stops.find(s=>s.id===part);
  const el=site.id==='coliseo'&&part?COLOSSEUM_ELEMENTS[part]:undefined;
  const thumbnail=sitePhotos[site.id].find(([id])=>id===photoFor[part??''])?.[3];
  const image=point?.photo??site.stops.find(s=>el&&COLOSSEUM_ELEMENTS[s.id]?.layer===el.layer)?.photo??(site.id==='partenon'?'assets/archivo/partenon-harq.png':'assets/'+site.id+'/hero.png');
  if(analysis)return <section className="notes"><PanelImage image={site.stops[site.id==='coliseo'?9:4].photo} title="Lectura espacial"/>
    {site.analysis.map((p,i)=><div key={p}><h4>{['Planta','Sección','En el modelo'][i]}</h4><p>{p}</p></div>)}</section>
  return <section className="notes">
    <select aria-label="Elemento arquitectónico" value={part??''} onChange={e=>select(e.target.value||null)}>
      <option value="">Ficha general</option>
      {sections.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
    </select>
    <PanelImage image={thumbnail?'assets/'+thumbnail:image} title={point?.name??el?.name.es??site.title}/>
    <button className="showPhotos" onClick={()=>gallery(photoFor[part??""]??sitePhotos[site.id][0][0])}><Images/>Archivo fotográfico y láminas</button>
    {point||el?<><p>{el?.dimensions.es}</p><p>{el?.whatIsIt.es??point?.description}</p>
      <h4>Material</h4><p>{el?.material.es??point?.material}</p>
      <h4>Función</h4><p>{el?.structuralRole.es??point?.function}</p></>:<>
      <h4>{site.facts[0]}</h4><p>{site.facts[1]}</p><h4>Documentación</h4><p>{site.facts[2]}</p></>}
    <a href={site.link} target="_blank" rel="noreferrer">{site.source} ↗</a>
    {!part&&bibliography[site.id].map(([label,url])=>
      <a key={url} href={url} target="_blank" rel="noreferrer">{label} ↗</a>)}
    <a href={'assets/'+site.id+'/CREDITS.md'} download>Fuentes y créditos de las imágenes ↓</a>
  </section>
}
