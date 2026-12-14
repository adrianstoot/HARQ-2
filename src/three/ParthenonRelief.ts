import * as T from 'three';

// Model units are metres. Project the orthographic plates onto actual vertices.
// Work in the facade frame (+X outward, -Z right), then mirror at the west end.
export function carvePlate(map:T.Texture, span:number, height:number, temple:boolean, ultra:boolean){
  const nx=temple?(ultra?800:400):(ultra?200:120);
  const ny=temple?nx/8:Math.round(nx*1.55);
  const canvas=document.createElement('canvas');
  canvas.width=nx+1;canvas.height=ny+1;
  const ctx=canvas.getContext('2d')!;
  const img=map.image as HTMLImageElement;
  // Registration points on each source plate (left, top, right, baseline).
  const [l,t,r,b]=temple?[4,135,2168,598]:[40,9,980,1489];
  ctx.drawImage(img,l,t,r-l,b-t,0,0,nx+1,ny+1);
  const pixels=ctx.getImageData(0,0,nx+1,ny+1).data;
  const pos:number[]=[],uv:number[]=[],index:number[]=[];
  const stride=nx+1, offset=stride*(ny+1);
  const keep=new Uint8Array(offset);
  const bump=(u:number,v:number,x:number,y:number,a:number,h:number)=>
    Math.max(0,1-((u-x)/a)**2-((v-y)/h)**2)**1.5;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/ny,k=j*stride+i;
    const edge=1-Math.abs(2*u-1);
    const y=temple?Math.min(edge,v):v;
    const x=temple?u+(u-.5)*(.5-Math.abs(u-.5))*(-.59):u;
    const rise=1-Math.abs(2*x-1);
    const q=(Math.round((1-y)*ny)*stride+i)*4;
    const lum=(pixels[q]+2*pixels[q+1]+pixels[q+2])/1020;
    keep[k]=Number(temple||pixels[q+3]>125);
    let depth;
    if(temple){
      const taper=Math.min(1,Math.max(0,(edge-y)*18),y*24);
      const volume=bump(u,y,.5,.4,.086,.65)*.25+
        .14*(bump(u,y,.37,.31,.095,.34)+bump(u,y,.68,.28,.105,.32));
      depth=.016+taper*(volume+.055*lum+.024*Math.max(0,lum-.58));
    }else{
      // Throne back, shoulders, curls, projecting face, forearms, knees and footrest.
      const bilateral=Math.abs(u-.5);
      const seat=T.MathUtils.smoothstep(.64-y,0,.24);
      depth=.73+seat*2.7+1.5*bump(u,y,.5,.654,.4,.31)
        +1.66*bump(u,y,.5,.876,.175,.162)+.32*bump(u,y,.505,.906,.04,.055)
        +1.62*bump(bilateral,y,.377,.565,.16,.19)
        +.83*bump(bilateral,y,.182,.432,.17,.143)
        +.65*bump(bilateral,y,.192,.088,.166,.134)+.038*lum;
    }
    pos.push(depth, height*(temple?(edge?y*rise/edge:0):y),span*(.5-x));
    uv.push((l+u*(r-l))/img.width,1-(b-y*(b-t))/img.height);
  }
  const geo=new T.BufferGeometry();
  if(!temple){
    for(let i=0;i<offset;i++){
      const y=pos[i*3+1]/height;
      pos.push(-.2-.34*bump(i%stride/nx,y,.5,.88,.17,.18),pos[3*i+1],pos[3*i+2]);
      uv.push(.5,.46);
    }
  }
  const cell=(k:number)=>keep[k]&&keep[k+1]&&keep[k+stride]&&keep[k+stride+1];
  function close(a:number,b:number){index.push(a,a+offset,b,b,a+offset,b+offset)}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const a=j*stride+i,b=a+1,c=a+stride,d=c+1;
    if(!cell(a)||(temple&&j>=Math.min(i+1,nx-i)*ny*2/nx))continue;
    index.push(a,b,c,c,b,d);
    if(!temple){
      index.push(a+offset,c+offset,b+offset,c+offset,d+offset,b+offset);
      if(!i||!cell(a-1))close(c,a);
      if(i===nx-1||!cell(a+1))close(b,d);
      if(!j||!cell(a-stride))close(a,b);
      if(j===ny-1||!cell(a+stride))close(d,c);
    }
  }
  geo.setIndex(index);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  return geo;
}
