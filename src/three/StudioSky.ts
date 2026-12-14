import * as THREE from 'three';

// Approximate the solid angle of visible sky with depth projections, sharing
// one atlas across the whole site. Unlike screen-space occlusion this also
// accounts for a portico roof or an upper gallery behind the observer.
export class StudioSky {
  private atlas:THREE.WebGLRenderTarget;
  private camera=new THREE.OrthographicCamera();
  private depth=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});
  private matrices:THREE.Matrix4[]=[];
  private key='';
  private step:number;
  readonly uniforms;
  constructor(private span:number,ultra:boolean) {
    this.step=ultra?1024:512;
    const w=4*this.step,h=3*this.step;
    this.atlas=new THREE.WebGLRenderTarget(w,h,{
      depthTexture:new THREE.DepthTexture(w,h),minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter
    });
    this.depth.colorWrite=false;
    for(let i=0;i<12;i++)this.matrices.push(new THREE.Matrix4());
    this.uniforms={horizonMap:{value:this.atlas.depthTexture},sunFrames:{value:this.matrices},
      skyScale:{value:span},skyEnabled:{value:false}};
  }
  update(renderer:THREE.WebGLRenderer,scene:THREE.Scene,ground:THREE.Mesh,active:boolean){
    this.uniforms.skyEnabled.value=active;
    if(!active)return;
    const hide:THREE.Object3D[]=[];
    const stamp:number[]=[];
    scene.traverseVisible(o=>{
      if(o instanceof THREE.Mesh){
        const m=o.material;
        if(o===ground||Array.isArray(m)||!m.visible||m.transparent||!o.castShadow)hide.push(o);
        else stamp.push(o.id,o.position.y,o.scale.y);
      }else if(o instanceof THREE.Line || o instanceof THREE.Points) hide.push(o);
      else if(o instanceof THREE.Group) stamp.push(o.id,o.position.y,o.scale.y);
    });
    const key=stamp.join(' ');
    if(this.key===key)return;
    this.key=key;
    const {camera:cam,span:d,atlas,step}=this;
    const saved=scene.overrideMaterial,bg=scene.background,shadows=renderer.shadowMap.enabled;
    const clip=renderer.clippingPlanes,auto=renderer.autoClear;
    const target=new THREE.Vector3(0,d*.09,0);
    try{
      renderer.clippingPlanes=[];
      hide.forEach(o=>o.visible=false);
      scene.overrideMaterial=this.depth;scene.background=null;
      renderer.shadowMap.enabled=false;renderer.autoClear=false;
      Object.assign(cam,{left:-d*.67,right:d*.67,top:d*.67,bottom:-d*.67,near:d*.23,far:d*2.23});
      cam.updateProjectionMatrix();renderer.setRenderTarget(atlas);renderer.clear();
      for(let i=0;i<12;i++){
        const a=i*2.39996323,y=(i+.45)/12,r=Math.sqrt(1-y*y);
        cam.position.set(r*Math.cos(a),y,r*Math.sin(a)).multiplyScalar(1.23*d).add(target);
        cam.lookAt(target);cam.updateMatrixWorld();
        this.matrices[i].multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
        atlas.viewport.set((i%4)*step,Math.floor(i/4)*step,step,step);
        renderer.setRenderTarget(atlas);
        renderer.render(scene,cam);
      }
    }finally{
      renderer.setRenderTarget(null);renderer.autoClear=auto;
      renderer.clippingPlanes=clip;renderer.shadowMap.enabled=shadows;
      scene.overrideMaterial=saved;scene.background=bg;
      hide.forEach(o=>o.visible=true);
    }
  }
  dispose(){this.atlas.dispose();this.depth.dispose();}
}

export const skyPrelude=`
  uniform sampler2D horizonMap;
  uniform mat4 sunFrames[12];
  uniform float skyScale;
  uniform bool skyEnabled;
  float skyLight(vec3 pt, vec3 n){
    if(!skyEnabled) return 1.;
    float light=0.;
    float weights=.0001;
    for(int i=0;i<12;i++){
      mat4 frame=sunFrames[i];
      vec3 toward=-normalize(vec3(frame[0].z,frame[1].z,frame[2].z));
      float cosine=max(0.,dot(n,toward));
      vec3 q=(frame*vec4(pt + n*skyScale*.0016,1.)).xyz*.5+.5;
      vec2 tileXY=vec2(float(i%4),float(i/4));
      vec2 at=(tileXY+clamp(q.xy,.002,.998))/vec2(4.,3.);
      float gap=q.z-texture2D(horizonMap,at).x;
      float farSide=1.-smoothstep(.0,.0013,gap);
      float nearSide=1.-smoothstep(.0,.055,gap);
      float w=.085+cosine;
      light+=w*mix(farSide,nearSide,.28);
      weights+=w;
    }
    return light/weights;
  }`;
export const skyLightFinish=`
    #include <aomap_fragment>
    vec3 nSite=inverseTransformDirection(normal,viewMatrix);
    float vSky=skyLight(surfaceP,nSite);
    float wallLight=.20+.89*pow(vSky,1.03);
    reflectedLight.indirectDiffuse*=mix(vec3(.97,.90,.83),vec3(.83,.94,1.15),vSky)*wallLight;
    reflectedLight.indirectSpecular*=.15+.85*vSky;
    reflectedLight.directDiffuse*=.63+.37*smoothstep(0.,.41,vSky);
    reflectedLight.directSpecular*=.39+.61*vSky;
`;
