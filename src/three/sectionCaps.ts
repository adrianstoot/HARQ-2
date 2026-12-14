import * as T from 'three';
import type {SiteId} from '@/archivo/sites';

// The drawing and cap share the same triangulated section. The 2 mm bias
// places the poche on the camera side of the near-coincident cut faces.
export class SectionCaps {
  private cache=new Map<string,T.Mesh<T.BufferGeometry,T.ShaderMaterial>>();
  private requested='';
  private requests=new Map<string,AbortController>();
  constructor(private site:SiteId,private scene:T.Scene,private refresh:()=>void){}
  display(section:boolean,plan:boolean){
    if(this.site==='partenon')return;
    const key=section?'section':plan?'plan':'';
    this.requested=key;
    this.cache.forEach((mesh,name)=>mesh.visible=name===key||(name==='recess'&&section));
    if(key)this.load(key);
    if(this.site==='ronchamp'&&section)this.load('recess');
  }
  private load(key:string){
    if(this.cache.has(key)||this.requests.has(key))return;
    const recess=key==='recess',section=recess||key==='section';
    const controller=new AbortController();
    this.requests.set(key,controller);
    const {signal}=controller;
    fetch('assets/'+this.site+'/'+key+'-cap.json',{signal}).then(async res=>{
      if(!res.ok)throw Error('Missing cut surface');
      const [points,indices]:[number[],number[]]=await res.json();
      if(signal.aborted)return;
      const geometry=new T.BufferGeometry();
      const p:number[]=[],uv=points.slice();
      const ron=this.site==='ronchamp';
      for(let j=0;j<points.length;j+=2){
        p.push(points[j],section?points[j+1]:ron?1.522:2.452,
          section?(ron?(recess?-5.25:-4.648):.011):-points[j+1]);
      }
      if(recess){
        // Extrude the perimeter of each cell, not internal triangulation edges.
        const edges=new Map<string,[number,number]>();
        for(let i=0;i<indices.length;i+=3){
          for(let k=0;k<3;k++){
            const a=indices[i+k],b=indices[i+(k+1)%3];
            const edge=Math.min(a,b)+'-'+Math.max(a,b);
            if(!edges.delete(edge))edges.set(edge,[a,b]);
          }
        }
        const offset=p.length/3;
        for(let j=0;j<points.length;j+=2)p.push(points[j],points[j+1],-4.649);
        uv.push(...points);
        edges.forEach(([a,b])=>indices.push(a,b,a+offset,b,b+offset,a+offset));
      }
      geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geometry.setIndex(indices);
      const material=new T.ShaderMaterial({
        uniforms:{pitch:{value:ron?.092:.32},recess:{value:recess}},
        side:T.DoubleSide,
        vertexShader:`
          varying float depthInto;
          varying vec2 plane;
          void main(){
            plane=uv;depthInto=-position.z-4.65;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
        fragmentShader:`
          varying vec2 plane;
          varying float depthInto;
          uniform float pitch;
          uniform bool recess;
          void main(){
            float d=dot(plane,vec2(.707107,-.707107))/pitch;
            float w=max(.001,fwidth(d));
            float line=1.-smoothstep(.0,.08+w*.5,abs(fract(d)-.5));
            float ink=mix(line,.105,smoothstep(.22,.62,w));
            gl_FragColor=vec4(vec3(.82,.617,.375)*(1.-.49*ink),1.);
            if(recess)gl_FragColor.rgb=vec3(.18,.139,.108)*(.24+.54*exp(-5.*depthInto));
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`
      });
      const mesh=new T.Mesh(geometry,material);
      mesh.name='Corte · '+key;
      mesh.visible=this.requested===(recess?'section':key);
      this.scene.add(mesh);this.cache.set(key,mesh);
      this.refresh();
    }).catch(e=>{if(!signal.aborted)console.warn(e)}).finally(()=>this.requests.delete(key));
  }
  dispose(){
    this.requests.forEach(request=>request.abort());
    this.cache.forEach(m=>{m.removeFromParent();m.geometry.dispose();m.material.dispose()});
    this.cache.clear();
  }
}
