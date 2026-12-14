import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { PantheonOptics } from './pantheonOptics';
import { StudioSky, skyLightFinish, skyPrelude } from './StudioSky';

const folder = 'assets/pantheon/';

// Mixed scale triplanar stone. Use the original albedo, ornament and material
// UVs for the first layer. These grain fields have a constant size in metres.
export function finishStone(m:THREE.MeshStandardMaterial, map:THREE.Texture, coarse:THREE.Texture, scale:number, amount:number,
  sky?:StudioSky, tone=0xffffff, mineral?:THREE.Texture, flavian=false) {
  m.customProgramCacheKey = () => 'studio-stone-' + !!sky + flavian;
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      field: {value:map}, coarse: {value:coarse}, detailScale:{value:scale}, variation:{value:amount},
      stoneHue:{value:new THREE.Color(tone)}, stoneDetail:{value:mineral??map}, ...sky?.uniforms,
    });
    shader.vertexShader = 'varying vec3 surfaceP;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      vec4 site = vec4(transformed,1.);
      #ifdef USE_INSTANCING
        site = instanceMatrix * site;
      #endif
      surfaceP = (modelMatrix * site).xyz;`);
    shader.fragmentShader = `
      varying vec3 surfaceP;
      uniform sampler2D field, coarse, stoneDetail;
      uniform vec3 stoneHue;
      ${sky ? skyPrelude : ''}
      uniform float detailScale,variation;
      float tri(sampler2D tex,vec3 p,vec3 weights) {
        return dot(weights,vec3(texture2D(tex,p.zy).g,texture2D(tex,p.xz).g,texture2D(tex,p.xy).g));
      }
    `+shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 axis = normalize(cross(dFdx(surfaceP),dFdy(surfaceP)));
        vec3 weights = pow(abs(axis),vec3(6.));
        weights /= max(.001,weights.x+weights.y+weights.z);
        float grit = tri(field,surfaceP*detailScale,weights);
        float weathering = tri(coarse,surfaceP*.136,weights);
        float deposit = tri(stoneDetail,surfaceP*.45+vec3(.817,.319,.386),weights);
        float shadeRock = clamp((grit-.34)*1.4 + (weathering-.31)*1.5+(deposit-.32)*.85,-.75,.65);
        diffuseColor.rgb *= stoneHue * (1.+variation*shadeRock);
        diffuseColor.rgb *= mix(vec3(.43,.39,.33),vec3(1.),smoothstep(-.05,.79,surfaceP.y+.49*(deposit-.3)));`)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + .25*(weathering-.38), .21, 1.);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        float reliefHeight = ${flavian?'.24':'1.'}*variation*(grit * .006 + deposit * .018 + weathering * .009);
        #ifdef USE_NORMALMAP
          reliefHeight=0.;
        #endif
        vec3 dxSurf=dFdx(-vViewPosition), dySurf=dFdy(-vViewPosition);
        vec3 tangentU=cross(dySurf,normal),tangentV=cross(normal,dxSurf);
        float den=dot(dxSurf,tangentU);
        vec3 delta = sign(den)*(dFdx(reliefHeight)*tangentU+dFdy(reliefHeight)*tangentV);
        normal=normalize(normal-delta/max(.00001,abs(den)));
      `);
    if(sky){
      // A displaced micro-normal must not select different sky projections
      // per grain. Evaluate occlusion against the plane of the masonry.
      const light=flavian?skyLightFinish.replace('inverseTransformDirection(normal,viewMatrix)','axis')
        .replace('.20+.89','.33+.74'):skyLightFinish;
      shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',light);
    }
  };
}

export class StudioRender {
  // Only for the camera pass. Sun and sky visibility always use the full building.
  occludedGroups?: () => readonly THREE.Group[] | undefined;
  private optics: PantheonOptics | null;
  private maps = new Map<string,THREE.Texture>();
  private sky?: THREE.DataTexture;
  private loader = new THREE.TextureLoader();
  private unloaded = false;
  private dirty = true;
  private moving = 0;
  private ready: Promise<unknown>;
  private theme = 'light';
  private clay = false;
  private backdrop = true;
  private cut=false;
  private first = true;
  private baseExposure:number;
  private skyAtlas?: StudioSky;
  constructor(private renderer: THREE.WebGLRenderer, private scene:THREE.Scene,
    private camera: THREE.PerspectiveCamera, private sun:THREE.DirectionalLight,
    private ground:THREE.Mesh, private ultra:boolean, private work:string, private extent=68) {
    this.optics = renderer.extensions.has('EXT_color_buffer_float') ? new PantheonOptics(ultra) : null;
    this.baseExposure = renderer.toneMappingExposure;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    const floor = ground.material as THREE.MeshStandardMaterial;
    floor.roughness = .86;
    const fine = this.texture('marble_cliff_05'), grain = this.texture('plaster_grey_04');
    const colour:Record<string,number>={coliseo:0xe3d3bd,partenon:0xffebd0,domus:0xf3e9df,termas:0xece2d2};
    if(colour[work])this.skyAtlas=new StudioSky(extent,ultra);
    if(this.skyAtlas){
      sun.intensity=work==='partenon'?3.55:4.15;
      sun.color.set(0xffedcd);
      sun.shadow.bias=-.000099;
      sun.shadow.normalBias=extent*.0002;
      scene.traverse(o=>{if(o instanceof THREE.PointLight)o.intensity*=.69;});
    }
    if(work!=='atelier'){
      const done = new Set<THREE.Material>();
      scene.traverse(o => {
        if(!(o instanceof THREE.Mesh) || o===ground) return;
        const m = o.material as THREE.MeshStandardMaterial;
        if(!m.isMeshStandardMaterial || m.userData.sculpture || done.has(m) || m.transparent || m.metalness>.38 || m.emissiveIntensity>.5 && m.emissive.getHex()!==0) return;
        done.add(m);
        if(work==='coliseo' && m.userData.finish==='sand')return;
        if(m.onBeforeCompile===THREE.Material.prototype.onBeforeCompile){
          const wall=work==='termas'||work==='coliseo';
          const isMarble=work==='partenon'||work==='domus';
          const mineral=this.texture(isMarble?'marble_rock_01':wall?'rough_plaster_03':'grey_plaster_02');
          if(work==='coliseo'){
            const seat=m.userData.finish==='marble';
            finishStone(m,this.texture(seat?'Marble012_Color':'marble_rock_02'),grain,seat?.39:.49,
              seat?.76:.68,this.skyAtlas,seat?0xf4e8d8:0xf3e7d8,seat?fine:mineral,true);
            return;
          }
          if(work==='partenon'){
            m.bumpScale*=.17;
            finishStone(m,this.texture('Marble012_Color'),grain,.28,.44,this.skyAtlas,colour[work],mineral,true);
            return;
          }
          if(this.skyAtlas)m.bumpScale*=.32;
          finishStone(m,fine,grain,wall?.27:.37,this.skyAtlas?wall?.96:.71:.49,this.skyAtlas,colour[work],mineral);
        }
      });
    }
    finishStone(floor,this.texture('cobblestone_square'),grain,.32,.82,this.skyAtlas,0xbfb8ab);
    this.ready = new RGBELoader().loadAsync(folder+'kloofendal_48d_partly_cloudy_puresky.hdr').then(sky=>{
      if(this.unloaded) { sky.dispose(); return; }
      this.sky=sky;
      sky.mapping=THREE.EquirectangularReflectionMapping;
      scene.environment=sky;
      scene.environmentIntensity=this.skyAtlas?.35:.36;
      this.invalidate();
    }).catch(()=>this.invalidate());
  }
  setCut(value:boolean){this.cut=value;}
  setExtent(value:number){this.extent=value;}
  texture(id:string) {
    if(!this.maps.has(id)) {
      const t=this.loader.load(folder+id+'.jpg',this.redraw);
      t.wrapS=t.wrapT=THREE.RepeatWrapping;
      t.colorSpace=THREE.SRGBColorSpace;
      t.anisotropy=8;
      this.maps.set(id,t);
    }
    return this.maps.get(id)!;
  }
  style(theme:string,clay:boolean,backdrop:boolean) {
    if(theme===this.theme && this.clay===clay && this.backdrop===backdrop)return;
    this.theme=theme;
    this.clay=clay;
    this.backdrop=backdrop;
    this.invalidate();
  }
  redraw = () => {this.dirty=true;};
  invalidate = () => {this.dirty=true;this.renderer.shadowMap.needsUpdate=true;};
  motion = () => { this.moving=performance.now()+140; this.dirty=true; };
  private paint(quality:boolean) {
    const {camera,renderer,scene,ground,sun}=this;
    const dark=this.theme==='dark', open=this.backdrop && !this.clay;
    const occlusion=!this.cut&&(open||!ground.visible)&&renderer.clippingPlanes.length===0;
    if(this.skyAtlas&&(renderer.shadowMap.needsUpdate||occlusion!==this.skyAtlas.uniforms.skyEnabled.value))
      this.skyAtlas.update(renderer,scene,ground,occlusion);
    const neutral = dark ? 0x171716 : 0xe7e5df;
    const temple=this.work==='partenon'&&dark;
    const bg = temple?0x12100f:open ? 0xcac9c4 : neutral;
    const horizon = !temple&&open && this.sky && camera.position.y < this.extent*.36;
    scene.background=horizon ? this.sky! : new THREE.Color(bg);
    scene.backgroundIntensity=this.work==='coliseo'?.43:.94;
    scene.fog=this.work==='coliseo'&&open?new THREE.FogExp2(0xf4debf,.00185):new THREE.Fog(bg,this.extent*2.35,this.extent*5.7);
    (ground.material as THREE.MeshStandardMaterial).color.setHex(temple?0x292621:open?0xbeb9ae:dark?0x353534:0xdbd6ca);
    renderer.toneMappingExposure=this.baseExposure*(this.clay?.89:this.work==='coliseo'?.88:.96);
    const hidden = renderer.shadowMap.needsUpdate ? undefined : this.occludedGroups?.();
    if (hidden) for (const layer of hidden) layer.visible = false;
    try {
      if(this.optics) this.optics.render(renderer,scene,camera,sun,false,false,quality,this.work==='coliseo'&&!!horizon);
      else renderer.render(scene,camera);
    } finally {
      if (hidden) for (const layer of hidden) layer.visible = true;
    }
  }
  render() {
    if(this.moving && performance.now()>=this.moving) {this.moving=0;this.dirty=true;}
    if(!this.dirty || this.unloaded) return false;
    this.dirty=false;
    const {renderer}=this;
    const {x:w,y:h}=renderer.getSize(new THREE.Vector2());
    if(w<1||h<1)return false;
    const settled = !this.moving;
    let ratio = Math.min(devicePixelRatio, this.work === 'coliseo' && settled ? 2 : 1.3);
    if (settled && this.ultra && this.optics) {
      ratio = Math.min(3, Math.sqrt(8294400 / (w*h)), 4096/w, 4096/h);
    } else if (this.work === 'coliseo' && !this.ultra) {
      // The half-float mobile target has no MSAA. Resolve the narrow risers
      // at twice the CSS resolution on small screens once motion stops.
      const budget = settled ? 1850000 : 820000;
      ratio = Math.max(ratio, Math.min(settled ? 2 : 1.4, Math.sqrt(budget / (w*h))));
    }
    if(!settled) ratio=Math.min(ratio, Math.sqrt(1400000/(w*h)));
    if(Math.abs(ratio-renderer.getPixelRatio())>.01) renderer.setDrawingBufferSize(w,h,ratio);
    this.paint(!this.moving);
    if(this.first) {
      this.first=false;
      this.ready.then(()=>{if(!this.unloaded)renderer.domElement.dataset.studioReady='true';});
    }
    return true;
  }
  async capture(guides:THREE.Object3D[] = []) {
    await this.ready;
    await Promise.all([...this.maps.values()].map(t=>(t.image as HTMLImageElement | undefined)?.decode?.().catch(()=>{})));
    if(this.unloaded) throw Error('Closed view');
    const {renderer,camera}=this;
    const size = renderer.getSize(new THREE.Vector2()), dpr=renderer.getPixelRatio(), aspect=camera.aspect;
    const saved=guides.map(o=>o.visible);
    let png:Promise<Blob>;
    try {
      guides.forEach(g=>g.visible=false);
      camera.aspect=16/9;
      camera.updateProjectionMatrix();
      renderer.setDrawingBufferSize(3840,2160,1);
      this.paint(true);
      if(renderer.getContext().isContextLost())throw Error('Context lost');
      png=new Promise((resolve,reject)=>renderer.domElement.toBlob(b=>b?resolve(b):reject(Error('PNG failed')),'image/png'));
    } finally {
      guides.forEach((g,i)=>g.visible=saved[i]);
      renderer.setDrawingBufferSize(size.x,size.y,dpr);
      camera.aspect=aspect;
      camera.updateProjectionMatrix();
      this.invalidate();
    }
    return png;
  }
  dispose(){
    this.unloaded=true;
    this.optics?.dispose();
    this.skyAtlas?.dispose();
    this.sun.shadow.dispose();
    this.maps.forEach(t=>t.dispose());
    this.sky?.dispose();
  }
}
