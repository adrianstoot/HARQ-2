import {places} from '@/three/landmarks';

const base='assets/pantheon/';
export function pointImage(index:number){
  const photo=places[index].photo;
  // Architecture uses the matching inspection camera. Works of art use the gallery original.
  return photo&&!['interior','hodegetria','mosaic','tomb'].includes(photo)
    ?base+photo+'.jpg':base+'views/study'+index+'.jpg';
}

export function PanelImage({image,title}:{image:string,title:string}){
  return <div className="panelPrint">
    <img alt="" src={image.includes('/')?image:base+'views/'+image+'.jpg'}/>
    <h2>{title}</h2>
  </div>
}
