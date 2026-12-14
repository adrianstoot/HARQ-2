import {Vector3,PerspectiveCamera} from 'three';
import {places} from './landmarks';

export class Markers {
  private nodes:HTMLElement[]=[];
  private points=places.map(p=>new Vector3(...(p.marker||p.at)));
  connect(host:HTMLElement|null){
    this.nodes=host?Array.from(host.querySelectorAll('button')):[];
  }

  update(camera:PerspectiveCamera,inside:boolean,cut:boolean,moving:boolean,w:number,h:number){
    const used:Vector3[]=[];
    const eye=camera.position;
    const reduced=w<600;
    this.nodes.forEach((node,i)=>{
      const p=places[i], at=this.points[i];
      let visible=!moving && (cut?p.inCut:inside===!!p.inside);
      if(visible && !p.inside) {
        if(i===5)visible=eye.x>28.4;
        else if(i===6)visible=eye.y>38 && eye.x>0;
        else if(i===7)visible=eye.z>32 && Math.abs(eye.x)<2.2 && eye.y<13;
        else visible=eye.z>48;
      }
      if(visible && cut && p.inside) visible=eye.x>1 && eye.z>1;
      if(visible && !cut && p.inside && at.y<9 && at.y>1){
        // Narrow views through the paired columns to the side altars.
        if([13,14,15,21,22,23,24,25].includes(i)) {
          const d=at.clone().setY(0).normalize();
          const chord=(at.clone().sub(eye)).setY(0);
          const angle=chord.normalize().dot(d);
          visible=angle>.954;
        }
      }
      if(visible){
        const q=at.clone().project(camera);
        q.set((q.x+1)*w/2,(1-q.y)*h/2,q.z);
        visible=Math.abs(q.z)<1 && q.x>18 && q.x<w-18 && q.y>18 && q.y<h-20 &&
          !used.some(v=>Math.hypot(v.x-q.x,v.y-q.y)<(reduced?32:34));
        if(visible){
          used.push(q);
          node.style.left=q.x+'px';node.style.top=q.y+'px';
          node.classList.toggle('flip',q.x>w*.67);
        }
      }
      node.hidden=!visible;
    });
  }
}
