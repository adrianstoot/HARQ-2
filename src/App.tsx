import {lazy, Suspense, useEffect, useState} from 'react';
import {Minus, Square, X} from 'lucide-react';
import {initial,works} from './archivo/catalogo';
import '@fontsource-variable/inter/wght.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/baskervville/latin-400.css';
import './archivo/archivo.css';
import './archivo/edicion.css';
const Studio=lazy(()=>import('./ediciones/Studio'));
import './archivo/actualizacion.css';
import './archivo/cronologia.css';
import Entrance from './archivo/Cover';

const Study=lazy(()=>import('./archivo/Study'));
const Compare=lazy(()=>import('./archivo/Compare'));

export default function App(){
  const [index,choose]=useState(initial);
  const [route,setRoute]=useState(location.hash.slice(1));
  useEffect(()=>{
    const update=()=>setRoute(location.hash.slice(1));
    window.addEventListener('hashchange',update);
    return ()=>window.removeEventListener('hashchange',update);
  },[]);
  const [slug,action,number]=route.split('/');
  const site=slug==='ronchamp'||slug==='coliseo'||slug==='partenon'?slug:undefined;
  useEffect(()=>{
    const selected=works.findIndex(w=>w.id===slug);
    if(selected>=0)choose(selected);
  },[slug]);
  const open=(path:string)=>{location.hash=path||'archivo'};
  const desktop=window.harqDesktop;
  return <div className="harq">
    {desktop?.isDesktop&&<div className="window app-drag">HARQ
      <button className="app-no-drag" onClick={()=>desktop.minimize()}><Minus/></button>
      <button className="app-no-drag" onClick={()=>desktop.maximize()}><Square/></button>
      <button className="app-no-drag" onClick={()=>desktop.close()}><X/></button>
    </div>}
    <Suspense fallback={<div className="loader">Abriendo el archivo…</div>}>
      {slug==='comparar'?<Compare open={open} from={action}/>:site?<Study key={route} siteId={site} open={open} startPoint={action==='punto'?Number(number):-1}/>:(route==='panteon'||route.startsWith('panteon/'))?<Study key={route} open={open} startPoint={route.startsWith('panteon/punto/')?Number(route.split('/')[2]):-1} constructionView={route==='panteon/construccion'} chapels={route==='panteon/capillas'}/>:
        ['archivo','arquitectos','nft','mercado','sobres'].includes(route)?
          <Studio route={route==='arquitectos'?'archivo':route} open={open} choose={choose} index={index}/>:<Entrance enter={()=>open('archivo')} nft={()=>open('nft')}/>}
    </Suspense>
  </div>
}
