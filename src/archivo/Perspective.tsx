import type {Work} from './catalogo';

// Each rectangle isolates a single perspective within one of two transparent plates.
const plates = [
  ['partenon','erecteion','coliseo','domus','teatro','termas','majencio','santa-sofia','mezquita-cordoba','notre-dame','alhambra','santa-maria-fiore'],
  ['tempietto','capitolio','villa-rotonda','san-carlo','versalles','crystal-palace','narkomfin','pabellon-barcelona','casa-cascada','villa-savoye','villa-mairea','guggenheim-bilbao']
];
const sheets = [
  {width:1254,height:1254,frames:[
    [0,12,421,299],[424,9,404,302],[834,0,420,312],
    [0,317,411,307],[416,327,417,290],[838,326,416,284],
    [0,632,416,286],[420,622,415,300],[837,613,417,300],
    [22,918,389,336],[415,930,425,318],[849,914,405,340]
  ]},
  {width:1254,height:1254,frames:[
    [66,0,300,333],[410,3,428,338],[842,10,412,331],
    [58,335,300,353],[414,412,423,221],[840,372,414,261],
    [6,691,407,268],[418,717,416,229],[835,684,419,284],
    [4,997,410,250],[420,990,414,239],[839,972,415,276]
  ]}
];

export function Perspective({work}:{work:Work}){
  if(work.id==='ronchamp'||work.id==='coliseo'||work.id==='partenon')return <img alt={work.id==='coliseo'?'Coliseo recién construido, reconstrucción digital':work.title.es} src={'assets/archivo/'+work.id+'-harq.png'}/>;
  const sheet = plates.findIndex(ids=>ids.includes(work.id));
  if(sheet<0)return <img alt={work.title.es} src={work.id==='panteon'?'assets/pantheon/perspectiva.png':work.image}/>;
  const {width,height,frames}=sheets[sheet];
  const [x,y,w,h]=frames[plates[sheet].indexOf(work.id)];
  return <svg className="perspective" aria-hidden="true" viewBox={`0 0 ${w} ${h}`} overflow="hidden">
    <svg width={w} height={h} overflow="hidden">
      <image x={-x} y={-y} href={`assets/archivo/obras-${sheet+1}.png`} width={width} height={height}/>
    </svg>
  </svg>
}
