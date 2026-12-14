import {useEffect,useRef,useState} from 'react';
import {ArrowRight,Check,Instagram,UserRound,X,Youtube} from 'lucide-react';
import './cover.css';

const languages={
  es:{name:'Español',lang:'Idioma',account:'Cuenta',enter:'Entrar',title:'Archivo digital arquitectónico',login:'Iniciar sesión',register:'Crear cuenta',google:'Continuar con Google',pending:'El acceso con Google estará disponible próximamente.',close:'Cerrar'},
  en:{name:'English',lang:'Language',account:'Account',enter:'Enter',title:'Digital architectural archive',login:'Sign in',register:'Create account',google:'Continue with Google',pending:'Google sign-in is coming soon.',close:'Close'},
  it:{name:'Italiano',lang:'Lingua',account:'Profilo',enter:'Entra',title:'Archivio digitale di architettura',login:'Accedi',register:'Crea account',google:'Continua con Google',pending:'L’accesso con Google sarà disponibile a breve.',close:'Chiudi'}
};
type Language=keyof typeof languages;

function Threshold(){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current!,ctx=canvas.getContext('2d');
    if(!ctx)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const dust=Array.from({length:730},()=>({
      u:Math.random(),v:Math.random(),seed:Math.random()*6.28,
      speed:.014+Math.random()*.058,r:.72+Math.random()**3*1.65
    }));
    let frame=0,last=-100;
    const draw=(now:number)=>{
      if(!reduced.matches&&!document.hidden)frame=requestAnimationFrame(draw);
      if(now-last<22)return;
      last=now;
      const t=now/1000,open=(1-Math.cos(t*.83))*.5;
      const width=2+open*12;
      ctx.clearRect(0,0,1240,1260);
      ctx.save();
      ctx.translate(-1055,-275);
      // Project the arch and floor joint into the 5118 × 2860 cover.
      ctx.translate(-5,-2);
      ctx.globalCompositeOperation='lighter';
      // Light through a narrow opening at the free edge of the door.
      const light=ctx.createLinearGradient(1490,0,1853,0);
      light.addColorStop(0,'#ffb36700');
      light.addColorStop(.6,'#efa55848');
      light.addColorStop(1,'#ffca85cc');
      ctx.beginPath();
      ctx.moveTo(1496,780);
      ctx.bezierCurveTo(1496,540,1853,540,1853,780);
      ctx.lineTo(1853,1276);
      ctx.lineTo(1853-width,1276+width*.42);
      ctx.lineTo(1853-width,780);
      ctx.bezierCurveTo(1853-width,540+width*.44,1496,540,1496,780);
      ctx.fillStyle=light;
      ctx.shadowColor='#ffad55';
      ctx.shadowBlur=22;
      ctx.globalAlpha=.35+open*.52;
      ctx.fill();
      ctx.shadowBlur=0;
      const halo=(x:number,y:number,rx:number,ry:number,strength:number)=>{
        ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
        const g=ctx.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,'#ffca88');g.addColorStop(.34,'#f5964a65');g.addColorStop(1,'#cd603000');
        ctx.fillStyle=g;ctx.globalAlpha=strength;ctx.fillRect(-1,-1,2,2);ctx.restore();
      }
      halo(1847,932,105+open*86,530,.17+open*.17);
      halo(1845,1275,75,28,.38+open*.4);
      halo(1770-open*55,1277,300+open*230,42+open*39,.12+.17*open);
      halo(1847,1282,12+width,195,.14+open*.12);
      const a=t*.78;
      halo(1674+178*Math.cos(a*.5),780-179*Math.abs(Math.sin(a*.5)),44,44,.26);
      ctx.fillStyle='#ffce94';
      for(const p of dust){
        const life=(p.v+t*p.speed)%1;
        // Some grains follow the rim, others rise in the air or scatter along the sill.
        const rim=p.seed<1.38, floor=p.seed>5.47;
        const arc=Math.max(0,life-.5)*5.56;
        const distance=(p.u-.5)*(28+120*life);
        const x=rim?1674+(177+distance)*Math.cos(arc):floor?1849-528*life:
          1849+(p.u-.617)*(140+life*1020)+Math.sin(t*.61+p.seed+life*6)*42;
        const y=rim?Math.max(780,1275-life*990)-(178+distance)*Math.sin(arc):
          floor?1278+(p.u-.53)*(25+life*77)-life*life*35:1291-life*896+Math.cos(t*.54+p.seed)*19;
        const alpha=Math.sin(life*Math.PI)*(.67+.31*Math.sin(t*1.7+p.seed))*(.74+.26*open);
        ctx.globalAlpha=alpha;
        ctx.beginPath();ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fill();
        if(p.r>1.65){ctx.globalAlpha=alpha*.15;ctx.beginPath();ctx.arc(x,y,p.r*2.7,0,Math.PI*2);ctx.fill()}
      }
      ctx.restore();
    };
    const sync=()=>{cancelAnimationFrame(frame);last=-100;if(!document.hidden)draw(reduced.matches?0:performance.now())};
    sync();reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
    return ()=>{cancelAnimationFrame(frame);reduced.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync)};
  },[]);
  return <canvas aria-hidden="true" ref={ref} width="1240" height="1260"/>;
}

export default function Entrance({enter,nft}:{enter:()=>void;nft:()=>void}){
  const [language,setLanguage]=useState<Language>(()=>{const code=localStorage.getItem('harq.cover.lang');return code==='en'||code==='it'?code:'es'});
  const l=languages[language];
  const [menu,toggle]=useState(false),[register,join]=useState(false),[pending,stop]=useState(false);
  const account=useRef<HTMLDialogElement>(null),tools=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(account.current?.open)return;
      if(e.key==='Escape')toggle(false);
      if(e.key==='Enter'&&!menu&&!e.repeat&&!(e.target instanceof HTMLButtonElement))enter();
    };
    const away=(e:PointerEvent)=>{if(!tools.current?.contains(e.target as Node))toggle(false)};
    window.addEventListener('keydown',key);window.addEventListener('pointerdown',away);
    return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('pointerdown',away)};
  },[enter,menu]);
  return <main className="portal" lang={language}>
    <div className="gateway">
      <Threshold/>
      <h1 aria-label={'HARQ · '+l.title}><i/><i/></h1>
      {language!=='es'&&<div className="translatedTitle">{l.title}</div>}
      <button className="portalNFT" aria-label="NFT" onClick={nft}><i/></button>
      <button className="portalEnter" aria-label={l.enter} onClick={enter}>
        <i/>{language!=='es'&&<span>{l.enter}<ArrowRight/></span>}
      </button>
    </div>
    <div className="portalTools" ref={tools}>
      <button aria-label={l.lang} aria-expanded={menu} onClick={()=>toggle(!menu)}><i className={'flag '+language}/></button>
      <button aria-label={l.account} onClick={()=>{toggle(false);stop(false);join(false);account.current?.showModal()}}><UserRound/></button>
      {menu&&<div className="langPicker">{(Object.keys(languages) as Language[]).map(code=>
        <button key={code} lang={code} onClick={()=>{setLanguage(code);localStorage.setItem('harq.cover.lang',code);toggle(false)}}>
          <i className={'flag '+code}/>{languages[code].name}{language===code&&<Check/>}
        </button>)}</div>}
    </div>
    <div className="portalSocial" aria-hidden="true"><Instagram/><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 3h5l13 18h-5zM21 3l-7.5 8M3 21l7.5-8"/></svg><Youtube/></div>
    <dialog ref={account} aria-label={l.account} onClick={e=>{if(e.target===account.current)account.current.close()}}>
      <section>
        <button className="portalClose" aria-label={l.close} onClick={()=>account.current?.close()}><X/></button>
        <b>HARQ</b>
        <h2>{register?l.register:l.login}</h2>
        <button className="googleAction" onClick={()=>stop(true)}><strong aria-hidden="true">G</strong>{l.google}</button>
        {pending&&<p role="status">{l.pending}</p>}
        <button className="changeMode" onClick={()=>{join(!register);stop(false)}}>{register?l.login:l.register}<ArrowRight/></button>
      </section>
    </dialog>
  </main>
}
