// Longitudinal section for the archive. Project the fourteen visible bays of
// each coffer ring onto the elevation, narrowing towards the cut edges.
const series=(n:number)=>Array.from({length:n},(_,i)=>i);
function coffers(row:number,bay:number,d:number){
  const pt=(i:number,j:number)=>{
    const a=(row+i)*.197;
    return [572-231*Math.cos(a)*Math.cos((bay+j)*Math.PI/14),599-225*Math.sin(a)].join(',');
  };
  return [pt(d,d),pt(d,1-d),pt(1-d,1-d),pt(1-d,d)].join(' ');
}
function Column({x}:{x:number}){
  return <g transform={'translate('+x+' 0)'}>
    <path d="M-12 693h24v4H-12zM-11 697l3 15v120h16V712l3-15M-9 708H9M-9 712H9M-10 832h20v4h-20zM-11 836h22v4h-22zM-13 840h26v4h-26z"/>
    <path d="M-5 714v116M5 714v116M-7 698l3 9 4-9 4 9 3-9" opacity=".58"/>
  </g>
}
export function Rotunda(){
  return <svg className="cutaway" viewBox="60 354 864 506" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" role="img" aria-label="Sección longitudinal del Panteón de Roma">
    <path strokeWidth="2.3" d="M65 853h42v-4h7v-5h728V724h-31v120M842 724h21v-84h-21v52a43 43 0 0 0-43-43H812M332 691h-37v-44h37v-41h-39v-47h20v46h19M918 853h-48v-9h-7V724h8v-6h-8V611h8v-5h-8v-82l11-12h-47v-25h-17v-12h-13v-11h-15v-11h-14v-10h-13v-11h-17v-10h-15v-11h-14Q674 382 641 369v-7l-17-1v16A241 241 0 0 1 812 606H332A241 241 0 0 1 520 377v-16l-18 1v7Q462 382 434 411h-13v11h-15v10h-17v11h-13v10h-13v11h-15v11h-12v11h-18v25h-51l11 13v48H111v79h167v193"/>
    <path d="M520 362q52 8 104 0M520 367q52 8 104 0M520 377q52 14 104 0M332 610h480M332 615h480M332 691h480M332 696h480M332 702h480M332 707h480M332 720h480M332 726h480M332 844V726M278 652l-6 10H118l-7-10M118 666h154v20H118zM117 690h158M119 581h152v59H119zM119 615h152M280 661h4v182M295 844V723h39M295 725v119M316 730h13v113M824 607v-66q6-23 17-11v77zM824 604l17-45m-16 39h15m-12-7h12m-9-7h9m-6-7h6"/>
    {series(5).map(j=>series(14).map(i=><g key={j*14+i} strokeWidth="1.14" opacity=".87">
      {[.07,.145,.22].map(d=><polygon key={d} points={coffers(j,i,d)}/>)}
    </g>))}
    {series(13).map(i=><g key={i} transform={'translate('+(337+i*36.2)+' 0)'}>
      <rect y="627" width="32" height="57"/><rect x="4" y="632" width="24" height="47"/>
      {i%2===0&&<path d="M-2 627l18-7 18 7M7 639h18v34H7z"/>}
    </g>)}
    {series(9).map(i=><path key={i} d={'M'+(125+i*18)+' 581v59h3v-59'}/>)}
    {series(4).map(i=><Column x={131+i*46} key={i}/>)}
    {series(8).map(i=><Column x={350+i*63.3} key={i}/>)}
    {series(7).map(i=><g key={i} transform={'translate('+(381.6+i*63.3)+' 0)'}>
      <path d="M-17 844v-89h34v89M-14 844v-85h28v85M-17 817h34M-17 822h34M-20 755h40"/>
      {i%2===1&&<path d="M-20 755L0 743l20 12M-11 814v-41h22v41"/>}
    </g>)}
  </svg>
}
