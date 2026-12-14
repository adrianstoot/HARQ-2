import {useEffect,useRef,useState} from 'react';
import {ChevronLeft, ChevronRight, X} from 'lucide-react';
import {CardArt, Signature} from './Art';
import {cards, eras, rarities, useVault} from './vault';
import type {Show} from './Studio';

export function Meter({count, total}: {count: number; total: number}) {
  return <i className="gauge"><i style={{width: (100 * count) / Math.max(1,total) + '%'}} /></i>
}
const architects = -2;
const slotsPerLeaf = 25;
const medals = [
 {id:2, slot:1, name:'Constructores mayas', credit:'Autoría colectiva', position:'1% 1.4%'},
 {id:0, slot:2, name:'Apolodoro de Damasco', credit:'Atribución posible', position:'96.4% 1.4%'},
 {id:3, slot:26, name:'Le Corbusier', credit:'Arquitecto', position:'.4% 99.3%'},
 {id:1, slot:27, name:'Mies van der Rohe', credit:'Arquitecto', position:'96% 99.3%'},
];

function Medallion({medal,serial,show}:{medal:typeof medals[number];serial?:number;show:Show}){
 const dialog=useRef<HTMLDialogElement>(null);
 const {id,name,credit,position,slot}=medal;
 const work=cards[id].name;
 const face=<span aria-hidden="true" className="goldRelief" style={{backgroundPosition:position}}/>;
 return <>
  <button className="medalSlot" data-owned={serial!=null} title={name+' · '+work}
   aria-label={name+' · '+work+(serial!=null?' · En colección':' · Pendiente')}
   aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}>
    <span className="recess">{face}</span>
  </button>
  <dialog className="medalCase" ref={dialog} aria-label={name}
   onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
   <article>
    <button className="closeMedal" aria-label="Cerrar chapa" onClick={()=>dialog.current?.close()}><X/></button>
    <small>HARQ &nbsp; ◆ &nbsp; Medalla {pad(slot)}</small>
    <div data-owned={serial!=null}>{face}</div>
    <h2>{name}</h2>
    <p>{credit} · {work}</p>
    <button className="medalCard" onClick={()=>{dialog.current?.close();show({type:'card',id,serial})}}>
     {serial!=null?'Ver mi carta':'Ver carta pendiente'}
    </button>
   </article>
  </dialog>
 </>
}

const perLeaf = 6;
const spreadSize = 2 * perLeaf;
const pad=(n:number)=>String(n).padStart(2,'0');
export function Album({show,arrival,market}:{show:Show;arrival?:number;market:()=>void}){
 const {owned}=useVault();
 const [era,pick]=useState(-1), [book,select]=useState(0);
 const unique=new Set(owned.map(t=>t.id)),received=useRef<HTMLButtonElement>(null);
 const items=owned.filter(t=>era===-1||cards[t.id].era===era);
 const total=Math.max(1,Math.ceil(items.length/spreadSize)), active=Math.min(book,total-1);
 const groups=[-1,...eras.map((_,i)=>i)].map(i=>({i,name:i===-1?'Todas las épocas':eras[i],
 count:owned.filter(t=>i===-1||cards[t.id].era===i).length}));
 groups.splice(1,0,{i:architects,name:'Arquitectos',count:medals.filter(m=>unique.has(m.id)).length});
 useEffect(()=>{
   if(!arrival)return;
   pick(-1);select(Math.max(0,Math.floor(owned.findIndex(t=>t.serial===arrival)/spreadSize)));
 },[arrival]);
 useEffect(()=>{received.current?.scrollIntoView({block:'nearest'})},[arrival,active]);
 const [previous,setPrevious]=useState<{items:typeof items;active:number;era:number;direction:string}|null>(null);
 useEffect(()=>{
   if(!previous)return;
   const timer=setTimeout(()=>setPrevious(null),780);
   return ()=>clearTimeout(timer);
 },[previous]);
 function navigate(nextEra:number,nextBook:number,forward:boolean){
   if(nextEra===era&&nextBook===active)return;
   setPrevious(matchMedia('(prefers-reduced-motion: reduce)').matches?null:
     {items,active,era,direction:forward?'forward':'backward'});
   pick(nextEra);
   select(nextBook);
 }
 const chooseEra=(i:number)=>navigate(i,0,groups.findIndex(g=>g.i===i)>groups.findIndex(g=>g.i===era));
 const turn=(n:number)=>navigate(era,(active+n+total)%total,n>0);
 const spread=(items:typeof owned,active:number,era:number,old:boolean)=>(
    <div className={'leaves '+(old?'outgoing':'current')} key={active+'-'+era} aria-hidden={old} ref={node=>{if(node)node.inert=old}}>
    {[0,1].map(side=>{
     const start=active*spreadSize+perLeaf*side,tokens=items.slice(start,start+perLeaf);
     const periods=new Set(tokens.map(t=>cards[t.id].era));
     if(era===architects)return <section className="leaf" key={side}>
      <header><h2>Arquitectos</h2><p>Folio {pad(side+1)} · {side?'Movimiento moderno':'Mundo antiguo'}</p></header>
      <div className="medalTray">
       {Array.from({length:slotsPerLeaf},(_,i)=>{
        const slot=side*slotsPerLeaf+i+1;
        const m=medals.find(entry=>entry.slot===slot);
        return m?<Medallion key={slot} medal={m} show={show} serial={owned.find(t=>t.id===m.id)?.serial}/>:
         <div key={slot} className="medalSlot" aria-label={'Hueco libre '+slot}><span className="recess">{pad(slot)}</span></div>
       })}
      </div>
      <div className="medalRange">{pad(side*slotsPerLeaf+1)} — {pad((side+1)*slotsPerLeaf)}</div>
     </section>
     return <section className="leaf" key={side}>
      <header><h2>{era!==-1?eras[era]:periods.size===1?eras[cards[tokens[0].id].era]:periods.size?'Colección privada':'Nuevas adquisiciones'}</h2>
      <p>Folio {pad(active*2+side+1)} &nbsp; · &nbsp; {tokens.length} / {perLeaf} {tokens.length===1?'ejemplar':'ejemplares'}</p></header>
      <div className="sockets">{tokens.map(t=><button key={t.serial} ref={!old&&arrival===t.serial?received:undefined} className={!old&&arrival===t.serial?'arrival':''} aria-label={'Ver '+cards[t.id].name+' '+rarities[cards[t.id].rarity]+' · Ejemplar '+t.serial} onClick={()=>show({type:'card',id:t.id,serial:t.serial})}>
         <i className="socket"><CardArt sleeve id={t.id}/></i>
         <span className="cardLegend">{cards[t.id].name}<small>{t.ask?'En venta':rarities[cards[t.id].rarity]} · N.º {pad(t.serial)}</small></span></button>)}
       {Array.from({length:perLeaf-tokens.length},(_,i)=><button key={'space'+i} aria-label="Buscar carta en el mercado" onClick={market}><i className="socket empty"><Signature/></i><span aria-hidden="true">&nbsp;</span></button>)}
       <div className="folioDivider" aria-hidden="true">
        <svg viewBox="0 0 64 12" fill="none" stroke="currentColor">
         <path d="M1 6C11 6 13 1 20 4S26 10 32 10L38 6 32 2 26 6 32 10C38 10 37 7 44 4S53 6 63 6"/>
         <path fill="currentColor" stroke="none" d="M30 6l2-1.6L34 6l-2 1.6Z"/>
        </svg>
       </div>
      </div>
    </section>
    })}
    </div>
 );
 return <section className="albumView">
  <aside className="albumIndex">
   <div className="crest" aria-hidden="true"><strong>H</strong></div>
   <h1>Álbum de colección</h1>
   <section className="totals">
    <strong>{pad(owned.length)}</strong> {owned.length===1?'ejemplar':'ejemplares'}
    <Meter count={unique.size} total={cards.length}/>
    <span>{unique.size} de {cards.length} diseños</span><b>{Math.round(100*unique.size/cards.length)} %</b>
   </section>
   <h3>Índice del álbum</h3>
   <nav>{groups.map(g=><button key={g.i} aria-current={g.i===era} onClick={()=>chooseEra(g.i)}>
    <b>{g.name}</b><small>{pad(g.count)}</small>
   </button>)}</nav>
  </aside>
  <div className="bookStand">
    {total>1&&<button className="turn back" aria-label="Pasar a las páginas anteriores" onClick={()=>turn(-1)}><ChevronLeft/></button>}
    <div className="book" data-turn={previous?.direction}>
    <nav className="bookmarks" aria-label="Separadores del álbum">{groups.map(g=>
      <button key={g.i} aria-pressed={era===g.i} onClick={()=>chooseEra(g.i)}>
        <b>{g.i===-1?"Todas":g.name}</b><small>{pad(g.count)}</small>
      </button>
    )}</nav>
    {previous&&spread(previous.items,previous.active,previous.era,true)}
    {spread(items,active,era,false)}
    </div>
    {total>1&&<button className="turn next" aria-label="Pasar a las páginas siguientes" onClick={()=>turn(1)}><ChevronRight/></button>}

  </div>
 </section>
}
