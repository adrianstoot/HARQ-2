import * as T from 'three';

// Survey axes (east, north, elevation). The three curved chapels extend past
// the rectangular paving grid. Continue the screed into the wall cores.
export const chapels=[
  [[-10.87,.42],[-10.8,-3.9],[-10.3,-5.7],[-9.75,-6.8],[-8.75,-7.55],[-7.87,-7.72],[-6.94,-7.57],[-6.14,-7],[-5.5,-5.76],[-5.04,-3.69],[-4.91,.42]],
  [[-5.06,9.92],[-2.8,9.96],[-1.28,10.22],[-.3,10.76],[.02,11.31],[.05,11.79],[-.09,12.41],[-.58,12.96],[-1.34,13.32],[-2.84,13.6],[-5.06,13.64]],
  [[7.43,11.2],[5.16,11.26],[3.6,11.53],[2.65,12.03],[2.3,12.57],[2.22,13.12],[2.31,13.69],[2.68,14.2],[3.63,14.74],[4.99,15.01],[7.43,15.08]]
].map(loop=>loop.map(([x,y])=>new T.Vector2(x,y)));

export function finishChapels(height:Int16Array){
  const vertices:number[]=[],indices:number[]=[];
  for(const [i,loop] of chapels.entries()){
    const n=loop.length,b=vertices.length/15,top=i===0?.406:.405;
    for(const z of [top,-.54])for(const {x,y} of loop)
      vertices.push(x,y,z,0,0,z===top?1:-1,-1,-1,11,.38,.344,.306,.108,.103,.096);
    for(const [u,v,w] of T.ShapeUtils.triangulateShape(loop,[])){
      indices.push(b+u,b+v,b+w,b+w+n,b+v+n,b+u+n);
    }
    for(let j=0;j<n;j++){
      const a=b+j,c=b+(j+1)%n;
      indices.push(a,c,a+n,c,c+n,a+n);
    }
    const bounds=new T.Box2().setFromPoints(loop);
    for(let row=Math.ceil(625+bounds.min.y*25); row<=625+bounds.max.y*25;row++){
      const y=(row-625)/25;
      for(let col=Math.ceil(500+bounds.min.x*25);col<=500+bounds.max.x*25;col++){
        const x=(col-500)/25;
        let inside=false;
        for(let j=0;j<n;j++){
          const a=loop[j],c=loop[(j+1)%n];
          if((a.y>y)!==(c.y>y)&&x<a.x+(y-a.y)*(c.x-a.x)/(c.y-a.y))inside=!inside;
        }
        const idx=row*1251+col;
        if(inside)height[idx]=Math.max(height[idx],Math.round(top*1000));
      }
    }
  }
  return [new Float32Array(vertices),new Uint32Array(indices)] as const;
}

// A small exhibition plinth. The site extends beyond it in visitor mode.
// Lay the ground below the floor where the nave descends toward the altar.
export function terrain(studio:boolean,floor:Int16Array){
  const w=studio?47:118,h=studio?33:118,dx=5,dy=studio?3:0;
  const g=new T.PlaneGeometry(w,h,studio?188:236,studio?132:236);
  const a=g.getAttribute('position');
  for(let i=0;i<a.count;i++){
    const x=a.getX(i)+dx,y=a.getY(i)+dy;
    const base=x>=-20&&x<=30&&Math.abs(y)<=25?floor[Math.round((x+20)*25)+1251*Math.round((y+25)*25)]*.001:.41;
    a.setXYZ(i,x,y,Math.min(.405,base-.005));
  }
  return g;
}

// Cast-concrete reservoir and its three sculptural solids under the west spout.
// The source mesh supplies the basin bed and drain. Rebuild the upstand and
// the sloping cut of the cylinder from the photographic elevation.
export function cistern(){
  const vertices:number[]=[],indices:number[]=[];
  function append(g:T.BufferGeometry,x:number,y:number,z:number,tilt=0,spout=false){
    if(!spout)g.rotateX(Math.PI/2);
    const p=g.attributes.position;
    if(tilt){
      for(let i=0;i<p.count;i++)if(spout||p.getZ(i)>.1)p.setZ(i,p.getZ(i)+tilt*p.getX(i));
      g.computeVertexNormals();
    }
    const norm=g.attributes.normal,b=vertices.length/15;
    for(let i=0;i<p.count;i++){
      const light=.37+.42*Math.max(0,norm.getZ(i))+.14*norm.getX(i)-.12*norm.getY(i);
      vertices.push(x+p.getX(i),y+p.getY(i),z+p.getZ(i),norm.getX(i),norm.getY(i),norm.getZ(i),
        -1,-1,3,.375,.345,.298,light,light,light*.96);
    }
    for(let i=0;i<(g.index?.count??p.count);i++)indices.push((g.index?.getX(i)??i)+b);
    g.dispose();
  }
  const profile=[[2.51,.30],[2.39,1.19],[2.37,1.21],[2.24,1.21],[2.23,1.19],[2.33,.31],[2.51,.30]];
  append(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),112),-13.35,5.71,0);
  // Viewed from the west, the taller pyramid is north of the other two pieces.
  append(new T.CylinderGeometry(.602,.602,1.69,80),-13.07,4.42,1.312,-.47);
  append(new T.ConeGeometry(.81,1.64,4).rotateY(.38),-13.97,6.46,1.285);
  append(new T.ConeGeometry(.54,1.015,4).rotateY(.38),-12.75,5.71,.972);

  // Two open channels on a single concrete bed. Axis from the low
  // point of the shell to the original outlet over the cistern.
  const gutter=new T.Shape();
  gutter.moveTo(-.118,-.36);
  gutter.bezierCurveTo(-.118,-.645,.455,-.657,.462,-.338);
  gutter.lineTo(.396,-.338);
  gutter.bezierCurveTo(.375,-.56,.016,-.506,.016,-.263);
  gutter.bezierCurveTo(.016,-.112,.105,-.039,.318,-.039);
  gutter.lineTo(.318,.039);
  gutter.bezierCurveTo(.105,.039,.016,.112,.016,.263);
  gutter.bezierCurveTo(.016,.506,.375,.56,.396,.338);
  gutter.lineTo(.462,.338);
  gutter.bezierCurveTo(.455,.657,-.118,.645,-.118,.36);
  gutter.closePath();
  const channels=new T.ExtrudeGeometry(gutter,{depth:3.64,bevelEnabled:false,curveSegments:18});
  append(channels.rotateY(-Math.PI/2),-8.99,5.63,6.296,.057,true);
  return [new Float32Array(vertices),new Uint32Array(indices)] as const;
}

// Re-level the existing sill, jambs and transom together. Heights here are
// proportional estimates from photograph F20, registered to the outer wall.
// The three bands are bounded by the original reveal vertices, not the roof.
export function fitNorthOpening(vertices:Float32Array){
  for(let i=0;i<vertices.length;i+=15){
    const x=vertices[i],y=vertices[i+1],z=vertices[i+2];
    // The old straight stair had a projecting pier across the new landing.
    // Recess its front edge into the solid wall, preserving the back support.
    if(vertices[i+8]===0&&x>12.12&&x<12.5&&y>16.16&&y<16.19)vertices[i+1]-=.19;
    if(vertices[i+8]!==0 || x<7.86 || x>11.47 || y<15.15 || y>16.01)continue;
    if(z>2.66&&z<2.8)vertices[i+2]+=2.04;
    if(z>4.22&&z<4.44||z>6.21&&z<6.36)vertices[i+2]+=1.68;
  }
}

// Each flight connects the bearing edges of two landings. Sample the pitch
// at eye level to avoid a sudden camera jump at each riser.
const flights = [
  { start:9.5, end:12.10, top:4.73, count:13 },
  { start:13.33, end:15.64, top:2.39, count:11 }
];
const rise = .18;
export function stairLevel(x:number,y:number){
  if(x<8.02||x>15.64||y<16||y>17.15)return;
  for(const {start,end,top,count} of flights) {
    if(x<=end)return top-rise*count*Math.max(0,(x-start)/(end-start));
  }
}

// North service stair. The two flights share a supported landing. Keep the
// outer rail continuous and fit the transom to the slight skew of the wall.
export function northStair(height:Int16Array,clearance:Uint8Array){
  const vertices:number[]=[],indices:number[]=[];
  const iron=[.041,.038,.033],cement=[.45,.42,.386];
  function box(x:number,y:number,z:number,w:number,d:number,h:number,id=3,colour=cement,slope=0,skew=0){
    const g=new T.BoxGeometry(w,d,h).rotateY(slope).rotateZ(skew),base=vertices.length/15;
    const pos=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<pos.count;i++){
      const l=.34+.32*Math.max(0,n.getZ(i))+.06*n.getX(i);
      vertices.push(x+pos.getX(i),y+pos.getY(i),z+pos.getZ(i),n.getX(i),n.getY(i),n.getZ(i),
        -1,-1,id,...colour,l,l,l);
    }
    for(const k of g.index!.array)indices.push(base+k);
    g.dispose();
  }
  const rail=(x:number,z:number,w:number,h:number)=>box(x+w/2,17.1,z-h/2,Math.hypot(w,h)+.02,.051,.052,6,iron,Math.atan2(h,w));
  const tread=(x:number,width:number,level:number)=>{
    box(x+width/2,16.344,level-.096,width,1.56,.192);
    for(let i=Math.round(500+x*25);i<Math.round(500+(x+width)*25);i++){
      for(let j=625+16*25;j<625+17.15*25;j++){
        const k=j*1251+i;height[k]=Math.round(1000*level);
        clearance[k]=Math.min(255,Math.max(0,Math.round(100*Math.min(j/25-41.01-.192*Math.min(1,Math.max(0,i/25-31)),42.1-j/25,i/25-28.08))));
      }
    }
  };
  const landing=(x:number,w:number,z:number)=>{
    tread(x,w,z);
    for(const t of [x+.022,x+w-.022])box(t,17.1,z+.427,.037,.04,.89,6,iron);
    rail(x,z+.87,w,0);
  };
  landing(8.02,1.48,4.73);
  landing(12.1,1.23,2.39);
  for(const {start:x,end,top:z,count:n} of flights){
    const run=end-x,drop=rise*n;
    for(let i=0;i<n;i++)tread(x+i*run/n,run/n,z-rise*(i+1));
    box(x+run/2,16.345,z-drop/2-.233,Math.hypot(run,drop)+.02,1.51,.19,3,cement,Math.atan2(drop,run));
    rail(x,z+.87,run,drop);
    for(const t of [.5,1])box(x+t*run-.012,17.1,z-t*drop+.383,.036,.038,.99,6,iron);
  }
  // Support under the shared landing and the return beside the top doorway.
  box(12.2,16.51,1.289,.142,1.22,1.83);
  for (const z of [5.15,5.60])box(8.044,16.47,z,.04,1.32,.052,6,iron);
  const window=(x:number,z:number,w:number,h:number,id=6,colour=iron,reveal=0)=>
    box(x,15.65+(x-7.87)*.087+reveal,z,w,.071,h,id,colour,0,.087);
  window(9.665,7.005,3.58,2.025,45,[.109,.162,.178],-.088);
  for(let i=0;i<=6;i++)window(7.91+i*.586,7.005,.044,2.02);
  for(const h of [6.02,6.70,7.98])window(9.66,h,3.56,.055);
  // A fixed sidelight shares the frame with the intermediate door.
  for(const x of [13.085,13.342,13.60])window(x,3.46,.036,.69,6,iron,.019);
  for(const z of [3.13,3.79])window(13.34,z,.56,.041,6,iron,.019);
  window(13.34,3.46,.51,.63,45,[.109,.162,.178],-.006);
  for(const [x,z,w,h,paint]of [[8.94,4.73,1.00,1.975,[.401,.025,.02]],[12.61,2.39,.94,2.02,[.028,.156,.118]]]as const){
    const reveal=x>12?-.031:0;
    box(x,15.65+(x-7.87)*.087+reveal/2,z+h*.5,w+.08,.125+reveal,h+.07,6,iron,0,.087);
    window(x,z+h*.5,w,h,10,[...paint],reveal+.085);
    window(x+w*.34,z+.96,.13,.033,6,[.48,.46,.39],reveal+.143);
  }
  return [new Float32Array(vertices),new Uint32Array(indices)] as const;
}
