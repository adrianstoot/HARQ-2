import {sitePhotos} from './sitePhotos';
import type {Site} from './sites';
import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,ZoomIn,ZoomOut} from 'lucide-react';
import {num} from './catalogo';

const credit='Fotografía © E-Venise Srl · Visit Rome in Italy';
const pantheonPhotos=[
  ['sheets','Alzados y secciones','Archivo ETSA · HARQ','works/pantheon-sheets-etsa.jpg'],
  ['plan','Planta de la rotonda','Archivo ETSA · HARQ','works/pantheon-plan-etsa.jpg'],
  ['exterior','Pronaos y tambor','Archivo HARQ','works/pantheon.jpg'],
  ['interior','Interior de la rotonda','Archivo HARQ','works/pantheon-interior.jpg'],
  ['annunciation','La Anunciación','Melozzo da Forlì · Dominio público'],
  ['clemenza','Virgen de la Clemencia','Wilfredo Rodríguez · CC0'],
  ['hodegetria','Virgen con el Niño · Altar mayor','Asia · CC BY-SA 4.0','pantheon/hodegetria.png'],
  ['madonna','Madonna del Sasso','Dennis G. Jarvis · CC BY-SA 2.0'],
  ['anne','Santa Ana','Marek Mróz · CC BY 4.0'],
  ['agnes','Santa Inés','Wilfredo Rodríguez · CC0'],
  ['joseph','San José y el Niño','Jebulon · CC0'],
  ['josephDetail','San José · Detalle','Jebulon · CC0'],
  ['raphael','Busto de Rafael','Adrian Pingstone · Dominio público'],
  ['crucifix','Crucifijo de madera','Wilfredo Rodríguez · CC0'],
  ['saint','Estatua de mármol · Detalle','Wilfredo Rodríguez · CC0'],
  ['shepherds','Adoración de los pastores · Francesco Cozza',credit],
  ['magi','Adoración de los Magos · Francesco Cozza',credit],
  ['benaglia','El sueño de San José · Paolo Benaglia',credit],
  ['monaldi','Descanso en la huida a Egipto · Carlo Monaldi',credit],
  ['scripture','Capilla de San José',credit],
  ['lorenzo','San Lorenzo y Santa Inés · Clemente Maioli',credit],
  ['thomas','La incredulidad de Santo Tomás · Pietro Paolo Bonzi',credit],
  ['nicholas','La Virgen y San Nicolás',credit],
  ['coronation','Coronación de la Virgen',credit],
  ['assumption','Asunción de la Virgen · Andrea Camassei',credit],
  ['anastasius','San Anastasio · Francesco Moderati',credit],
  ['rasio','San Rasio · Bernardino Cametti',credit],
  ['mosaic','Mosaico del ábside',credit],
  ['tomb','Tumba de Humberto I y Margarita de Saboya',credit],
  ['order','Mármoles y orden corintio de la capilla del Crucifijo','Chabe01 · CC BY-SA 4.0'],
  ['aedicule','Edículo de Santa Inés','Fczarnowski · CC BY-SA 3.0'],
  ['josephAltar','Altar de San José','Szilas · CC0'],
  ['chapelRoyal','Capilla de Humberto I y Margarita de Saboya','Jilligate · CC BY-SA 4.0'],
  ['sarcophagus','Urna de Humberto I','Diego Delso, delso.photo · CC BY-SA 4.0'],
];
export default function Gallery({initial,site}:{initial:string;site?:Site}){
  const photos=site?[...sitePhotos[site.id],...site.stops.map(s=>[s.photo,'Modelo 3D · '+s.name,'HARQ · Reconstrucción',s.photo.slice(7)])]:pantheonPhotos;
  const [i,choose]=useState(Math.max(0,photos.findIndex(p=>p[0]===initial)));
  const [zoom,scale]=useState(false);
  const el=useRef<HTMLDivElement>(null);
  const [name,title,author,path,url]=photos[i];
  const move=(d:number)=>{choose(n=>(n+d+photos.length)%photos.length);scale(false)};
  useEffect(()=>{
    const keys=(e:KeyboardEvent)=>{
      if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1);
    };
    window.addEventListener('keydown',keys);
    return ()=>window.removeEventListener('keydown',keys);
  },[]);
  useEffect(()=>{
    const e=el.current!;
    e.scrollTop=(e.scrollHeight-e.clientHeight)/2;
    e.scrollLeft=(e.scrollWidth-e.clientWidth)/2;
  },[zoom]);
  return <div className="gallery">
    <div ref={el} className={zoom?'magnified':''} onClick={()=>scale(!zoom)}>
      <img src={'assets/'+(path||'pantheon/'+name+'.jpg')} alt={title}/>
    </div>
    <footer>
      <button title="Imagen anterior" onClick={()=>move(-1)}><ChevronLeft/></button>
      <div aria-live="polite">{num(i+1)} / {photos.length} &nbsp; {title}<small>{url?<a href={url} target="_blank" rel="noreferrer">{author} ↗</a>:author} · <a href={'assets/'+(site?.id??'pantheon')+'/CREDITS.md'} download>Créditos</a></small></div>
      <button title="Imagen siguiente" onClick={()=>move(1)}><ChevronRight/></button>
      <button title={zoom?'Encuadrar':'Ampliar'} onClick={()=>scale(!zoom)}>{zoom?<ZoomOut/>:<ZoomIn/>}</button>
    </footer>
  </div>
}
