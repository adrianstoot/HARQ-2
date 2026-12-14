import {SiteDrawing} from './SiteDrawing';
import {useEffect, useLayoutEffect, useRef, useState, type ReactNode, type CSSProperties} from 'react';
import {ArrowUpRight, Box, LockKeyhole, BookOpen, DraftingCompass, Search, X} from 'lucide-react';
import {Pin} from '../ediciones/Art';
import {Rotunda} from './Rotunda';
import '@fontsource-variable/jost';
import {Dust} from './Aurea';
import {initial, num, periods, works, year, type Work} from './catalogo';
import {captions, creditFor} from './profiles';

import {Perspective} from './Perspective';
const groups = periods.map((_,era)=>works.flatMap((w,i)=>w.period===era?[i]:[]));
const allWorks = works.map((_,i)=>i);
type Panel = 'profile' | 'work' | 'index';

// The different portrait formats keep their own focal points within the medallion.
const crops: Record<number,[number,string]> = {
  0:[1.06,'50% 24%'], 4:[1.95,'50% 26%'], 5:[2.7,'49% 26%'], 7:[1.23,'50% 28%'],
  12:[1.35,'60% 28%'], 15:[1.25,'50% 30%'], 17:[2.4,'50% 4%'], 21:[1.75,'74% 14%'], 24:[1.9,'53% 14%']
};
function Portraits({work}:{work:Work}){
  const {photos}=creditFor(work);
  return <span className="cameos" aria-hidden="true">
    {photos ? photos.map(id=>{
      const [scale,origin]=crops[id]??[1,'50% 30%'];
      return <span key={id}><img alt="" src={'assets/people/'+id+'.jpg'}
        style={{transform:'scale('+scale+')',transformOrigin:origin,objectPosition:origin}}/></span>
    }) : <span>{work.id==='partenon'?<Pin index={1}/>:<DraftingCompass/>}</span>}
  </span>
}

function Sheet({label,close,children,variant=''}:{
  label:string, close:()=>void, children:ReactNode, variant?:string
}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const d=dialog.current!;
    d.showModal();
    const current=d.querySelector<HTMLButtonElement>('[aria-current=true]')??d.querySelector<HTMLButtonElement>('.workList button');
    if(current) {
      current.focus({preventScroll:true});
      const list=current.parentElement!;
      list.scrollTop=current.offsetTop-list.offsetTop+(current.offsetHeight-list.clientHeight)*.5;
    }
    return ()=>d.close();
  },[]);
  return <dialog ref={dialog} className={'archiveSheet '+variant} aria-label={label}
    onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}>
    <div>
      <button className="dismiss" aria-label="Cerrar" onClick={close}><X/></button>
      {children}
    </div>
  </dialog>
}

function WorkList({index,select}:{index:number,select:(i:number)=>void}){
  const list=allWorks;
  return <>
    <small>Archivo histórico &nbsp; · &nbsp; {list.length} {list.length===1?'obra':'obras'}</small>
    <h2>Índice de obras</h2>
    <div className="workList" onKeyDown={e=>{
      const buttons=Array.from(e.currentTarget.querySelectorAll('button'));
      const pos=buttons.indexOf(e.target as HTMLButtonElement);
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();
        buttons[(pos+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus();
      }
    }}>
      {list.map(i=><button key={i} aria-current={i===index} onClick={()=>select(i)}>
        <span>{num(i+1)}</span><Perspective work={works[i]}/>
        <strong>{works[i].titleShort}</strong><span>{year(works[i].yearSort)}</span>
      </button>)}
    </div>
  </>
}

function Epochs({index,select}:{index:number,select:(i:number)=>void}){
  const rail=useRef<HTMLElement>(null);
  const fan=useRef<HTMLDivElement>(null);
  const active=works[index].period;
  const [expanded,expand]=useState(true);
  const group=groups[active];
  useEffect(()=>{
    if(!expanded)return;
    const escape=(event:KeyboardEvent)=>{
      if(event.key==='Escape'&&!document.querySelector('dialog[open]')){
        expand(false);
        document.getElementById('era-'+active)?.focus();
      }
    };
    const away=(event:PointerEvent)=>{
      if(matchMedia('(max-width:950px), (orientation:portrait)').matches &&
        event.target instanceof Element && !event.target.closest('.archiveFoot'))expand(false);
    };
    document.addEventListener('keydown',escape);
    document.addEventListener('pointerdown',away);
    return ()=>{
      document.removeEventListener('keydown',escape);
      document.removeEventListener('pointerdown',away);
    };
  },[active,expanded]);

  useLayoutEffect(()=>{
    const nav=rail.current!;
    const icon=nav.querySelector<HTMLElement>('[aria-current=true] .medal')!;
    const foot=nav.parentElement!;
    function place(){
      if(!fan.current)return;
      const box=icon.getBoundingClientRect(), parent=foot.getBoundingClientRect();
      const x=box.left+box.width/2-parent.left;
      // Anchor to the medal even during a horizontal touch scroll.
      fan.current.style.left=x+'px';
      fan.current.style.top=box.top+box.height/2-parent.top+'px';
    }
    function center(){
      const item=icon.parentElement!;
      nav.scrollLeft=item.offsetLeft+(item.offsetWidth-nav.clientWidth)/2;
      place();
    }
    center();
    const observer=new ResizeObserver(center);
    observer.observe(nav);
    observer.observe(icon);
    nav.addEventListener('scroll',place);
    return ()=>{observer.disconnect();nav.removeEventListener('scroll',place)};
  },[active,expanded]);

  const step=Math.min(39.8,199/Math.max(1,group.length-1));
  return <>
    <nav ref={rail} className="epochs" aria-label="Épocas" onKeyDown={e=>{
      if(e.key==='ArrowUp'&&expanded){e.preventDefault();fan.current?.querySelector<HTMLButtonElement>('[aria-current=true]')?.focus()}
    }} onWheel={e=>{
      if(Math.abs(e.deltaY)>Math.abs(e.deltaX))e.currentTarget.scrollLeft+=e.deltaY;
    }} onScroll={e=>{
      const nav=e.currentTarget;
      const current=nav.querySelector<HTMLElement>('[aria-current=true]')!;
      const centre=current.offsetLeft+current.offsetWidth/2;
      if(centre<nav.scrollLeft || centre>nav.scrollLeft+nav.clientWidth)expand(false);
    }}>
      {periods.map((title,i)=><button key={title} aria-label={title} aria-current={i===active}
        aria-expanded={expanded&&active===i} id={'era-'+i}
        onClick={()=>{
          if(i!==active)select(i===works[initial].period?initial:groups[i][0]);
          expand(i!==active||!expanded);
        }}>
        <b className="medal" aria-hidden="true">
          <i style={{backgroundPosition:(i%4*100/3)+'% '+(i<4?0:100)+'%'}}/>
          {i===active&&<b className="orbit">
            {Array.from({length:28},(_,j)=><em key={j} style={{
              rotate:j*137.5+'deg',animationDelay:-(j*1.73)+'s',animationDuration:(2.2+(j*7%11)*.19)+'s'
            }}/>)}
          </b>}
        </b>
        <span>{title}</span>
      </button>)}
    </nav>
    {expanded&&<div key={active} ref={fan} className="satellites" role="group" aria-label={'Obras de '+periods[active]}
      style={{'--sweep':step*(group.length-1)+'deg'} as CSSProperties}
      onKeyDown={e=>{
        if(e.key==='ArrowDown'){
          e.preventDefault();
          document.getElementById('era-'+active)?.focus({preventScroll:true});
        }
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          e.preventDefault();e.stopPropagation();
          const next=(group.indexOf(index)+(e.key==='ArrowRight'?1:-1)+group.length)%group.length;
          select(group[next]);
          e.currentTarget.querySelectorAll('button')[next]?.focus({preventScroll:true});
        }
      }}>
      {group.map((id,j)=>{
        const offset=j-(group.length-1)/2;
        const angle=offset*step*Math.PI/180;
        return <button key={id} aria-label={works[id].titleShort} aria-current={id===index}
          style={{left:(50+50*Math.sin(angle))+'%',top:(100-100*Math.cos(angle))+'%',
             '--phase':(-j*2.37)+'s',
            '--shift':'calc(var(--arc) * '+(-Math.sin(angle))+')',
            '--rise':'calc(var(--arc) * '+(1.47-Math.cos(angle))+')',
            animationDelay:Math.abs(offset)*10+'ms'} as CSSProperties}
          onClick={()=>select(id)}>
          <i className="lunarPath" aria-hidden="true"/>
          <b className="gem"><Perspective work={works[id]}/></b>
          <i className="lunarPath nearArc" aria-hidden="true"/>
          <span aria-hidden="true">{works[id].titleShort}</span>
        </button>
      })}
    </div>}
  </>
}

export default function Archive({index,choose,open,search}:{
  search:()=>void,
  index:number, choose:(i:number)=>void, open:(path:string)=>void
}){
  const [panel,show]=useState<Panel|null>(null);
  const touch=useRef<React.Touch|null>(null);
  const work=works[index], pantheon=work.id==='panteon', credit=creditFor(work);
  const select=(i:number)=>{show(null);choose(i)};
  const shift=(d:number)=>select((index+d+works.length)%works.length);
  const addition=work.id==='ronchamp'||work.id==='coliseo'||work.id==='partenon'?work.id:null;
  const unlocked=pantheon||addition;
  const explore=()=>unlocked?open(work.id):show('work');
  const close=()=>show(null);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.metaKey||e.altKey||e.ctrlKey)return;
      if(document.querySelector('dialog[open]'))return;
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();
        shift(e.key==='ArrowRight'?1:-1);
      }
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  });
  return <main className="workArchive">
    <div className="quickNav">
      <button onClick={()=>open('inicio')} aria-label="Volver a la portada">HARQ</button>
      <button className="openIndex" onClick={()=>show('index')} aria-haspopup="dialog">Obras</button>
      <button onClick={search} aria-label="Buscar en el archivo"><Search/></button>
    </div>
    <section className="exhibit"
      onTouchStart={e=>{touch.current=e.touches.length===1?e.touches[0]:null}}
      onTouchCancel={()=>{touch.current=null}}
      onTouchEnd={e=>{
        if(!touch.current)return;
        const dx=e.changedTouches[0].clientX-touch.current.clientX;
        const dy=e.changedTouches[0].clientY-touch.current.clientY;
        touch.current=null;
        if(Math.abs(dx)>Math.max(52,1.5*Math.abs(dy)))shift(dx<0?1:-1);
      }}>
      <div className={'archiveLabel'+(unlocked?' rotundaLabel':'')}>
      <header className="workIntro" key={'intro-'+index} aria-live="polite">
        <p className="workDate">{work.city} <i/>{work.date}</p>
        <h1 className={work.titleShort.length>13?'longName':''}>{work.titleShort}</h1>
        {pantheon&&<Rotunda/>}
        {addition&&<SiteDrawing id={addition} compact/>}
        <p className="workCaption">{captions[work.id]}</p>
      </header>
      <div className="workActions">
        <button className="signature" onClick={()=>show('profile')} aria-haspopup="dialog">
          <Portraits work={work}/>
          <span><small>{credit.role}</small>
            <strong>{(credit.short??credit.names.join(' y '))||'Autoría desconocida'}</strong>
          </span>
        </button>
        <button className="enterWork" onClick={explore}>
          {unlocked?<Box/>:<BookOpen/>}{unlocked?'Explorar en 3D':'Ver ficha'}
        </button>
      </div>
      </div>
      <div className={'showpiece'+(unlocked?' isModel':' isLocked')}>
        <Dust/>
        <div className="objectPlate" key={work.id}>
          <button className="modelArt" aria-label={'Abrir '+work.titleShort} onClick={explore}>
            <Perspective work={work}/>
            {!unlocked&&<span className="lockedMark"><LockKeyhole/>3D bloqueado</span>}
          </button>
        </div>
      </div>
    </section>
    <div className="archiveFoot">
      <Epochs index={index} select={select}/>
    </div>
    {panel==='index'&&<Sheet label="Índice de obras" variant="listSheet" close={close}><WorkList index={index} select={select}/></Sheet>}

    {panel==='profile'&&<Sheet label="Perfil de autoría" variant="profileSheet" close={close}>
      <Portraits work={work}/>
      <small>{credit.role}</small>
      <h2>{credit.names.length?credit.names.map(n=><span key={n}>{n}</span>):'Autoría desconocida'}</h2>
      <p>{credit.note}</p>
      <h3>{work.titleShort} · {work.date}</h3>
      <p>{work.typology.es}</p>
      {pantheon&&<a href="https://smarthistory.org/the-pantheon/" rel="noreferrer" target="_blank">Smarthistory <ArrowUpRight/></a>}
      {credit.photos&&<a href="assets/people/CREDITS.md" download>Créditos de imagen</a>}
    </Sheet>}
    {panel==='work'&&<Sheet label="Ficha de la obra" close={close}>
      <small>{work.location.es} · {work.date}</small>
      <h2>{work.title.es}</h2>
      <p>{work.summary.es}</p><h3>Autoría y contexto</h3><p>{work.architect.es}</p>
      <h3>Dimensiones</h3><p>{work.dimensions.es}</p><h3>Materiales</h3><p>{work.materials.es}</p>
      <button className="enterWork" onClick={()=>{choose(initial);open('panteon')}}>Estudiar el Panteón en 3D <ArrowUpRight/></button>
    </Sheet>}
  </main>
}
