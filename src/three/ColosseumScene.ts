import {pickArchitecture} from './architecturePick';
import { buildSeating, vaultedMouth } from './flavianCavea';
import { solarPosition } from './solar';
import { VisitControls } from './VisitControls';
import { marbleBarrier, porticoFrame, ashlarCourses, drapedFigure, hypogeumFittings, tribuneDecor } from './romanDetails';
import { StudioRender } from './StudioRender';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {
  ColosseumCameraPreset,
  ColosseumLayerKey,
  ColosseumStateMode,
} from '@/types/harq';
import { COLOSSEUM_ELEMENTS } from '@/data/colosseum';
import { PBRTextureSet } from './pantheonTextures';
import { ColosseumTextureLibrary, createColosseumTextureLibrary } from './colosseumTextures';
import {
  BaySector,
  mergeSafe,
  COL_SURVEY,
  computeEllipticalFrames,
  createArchedBayGeometry, ambulatoryBay, radialFlight,
  createAtticBayGeometry,
  createConservationButtresses,
  createEllipticalProfileSweep,
  createHypogeumGeometry,
  createOrderColumnGeometry,
  createRadialWallGeometries,
  EllipticalFrame,
  getBaySector,
  gateNumbers,
  offsetInward,
} from './colosseumGeometry';

export type ColosseumRenderMode = 'material' | 'maqueta';

export interface ColosseumSceneOptions {
  theme: 'dark' | 'light';
  quality: 'ultra' | 'balanced';
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
}

// Per-face box projection in metres keeps mortar beds level in cut sections.
function projectStoneUVs(geo:THREE.BufferGeometry,width:number){
  const {uv,position:p,normal:n}=geo.attributes;
  for(let i=0;i<p.count;i++){
    const floor=Math.abs(n.getY(i))>.72;
    const side=!floor&&Math.abs(n.getX(i))>Math.abs(n.getZ(i));
    uv.setXY(i,(side?p.getZ(i):p.getX(i))/width,(floor?p.getZ(i):p.getY(i))/width);
  }
}

const SELECT_COLOR = new THREE.Color(0xcbd5e1);

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

interface SectorTaggedObject {
  obj: THREE.Object3D;
  sector: BaySector;
  kind:
    | 'outerFacade'     // R1 Tiers 1-4 (survives ONLY in 'north' during ruin; hidden in 'cutawaySE' during cutaway)
    | 'innerArcade'     // R2/R3 inner rings & radial walls (survives in ALL 3 modes)
    | 'innerCutaway'    // Dissected SE slice of R2 & radial walls (visible in 'reconstructed' AND 'ruin', hidden ONLY in 'cutaway'!)
    | 'caveaMarble'     // Marble cavea veneer (hidden in ruin & cutawaySE)
    | 'porticus'        // Upper colonnade (hidden in ruin & cutawaySE)
    | 'velarium'        // Masts, ropes & linen sails (hidden in ruin & cutawaySE)
    | 'arenaEastHalf'   // East half of removable arena floor (hidden in cutaway & ruin to reveal hypogeum!)
    | 'ruinOnly';       // Stern & Valadier conservation brick buttresses (shown primarily in ruin state)
}

export class ColosseumScene {
  onFrame=()=>{};
  private outdoor=false;
  get rig(){return {renderer:this.renderer, camera:this.camera, controls:this.controls, scene:this.scene}}
  setOutdoor(on:boolean){if(this.outdoor===on&&this.ground.visible===on)return;this.outdoor=on;this.ground.visible=on;this.studio.redraw()}
  invalidate=()=>this.studio.redraw();
  setLens(fov:number){this.fieldOfView=fov;this.fitStudioLens()}
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private labelRenderer: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private downPos = { x: 0, y: 0 };
  private opts: ColosseumSceneOptions;

  private materialMaps=new Map<string,THREE.Texture>();
  private textures: ColosseumTextureLibrary;
  private mapLoader = new THREE.TextureLoader(new THREE.LoadingManager());
  private mapsReady: Promise<void>;
  private envRT: THREE.WebGLRenderTarget;

  private root = new THREE.Group();
  private layers: Record<ColosseumLayerKey, THREE.Group> = {} as Record<ColosseumLayerKey, THREE.Group>;
  private layerVisibility: Record<ColosseumLayerKey, boolean> = {
    velarium: true,
    atticWall: true,
    facadeOrders: true,
    porticusColonnade: true,
    caveaSeating: true,
    radialVaults: true,
    arenaFloor: true,
    hypogeum: true,
    foundation: false,
    buttresses: false,
    analyticOval: false,
  };
  private sectorObjects: SectorTaggedObject[] = [];
  readonly boundary:THREE.Vector2[]=[];
  private pickables: THREE.Object3D[] = [];
  private elementMaterials = new Map<string, THREE.MeshStandardMaterial[]>();
  private originalMatProps = new Map<
    THREE.MeshStandardMaterial,
    {
      color: number;
      map: THREE.Texture | null;
      normalMap: THREE.Texture | null;
      bumpMap: THREE.Texture | null;
      roughnessMap: THREE.Texture | null;
      roughness: number;
      metalness: number;
    }
  >();

  private frames: { bays: EllipticalFrame[]; piers: EllipticalFrame[] };
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private bowlFillLight: THREE.PointLight;
  private hypogeumFillLight: THREE.PointLight;
  private grid: THREE.Group;
  private planDrawing: THREE.Group;
  private dimsGroup = new THREE.Group();
  private ground: THREE.Mesh;

  // Axial East-West section clip plane (cuts along Z=0, keeping North half z >= 0!)
  private clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -.013);
  private sectionOn = false;
  private planOn=false;
  private planPlane=new THREE.Plane(new THREE.Vector3(0,-1,0),2.45);
  private stateMode: ColosseumStateMode | undefined;
  private extrusion = 1;
  private exploded = 0;
  private hovered: string | null = null;
  private selected: string | null = null;
  private tween: {
    from: THREE.Vector3;
    to: THREE.Vector3;
    tFrom: THREE.Vector3;
    tTo: THREE.Vector3;
    start: number;
    dur: number;
  } | null = null;
  private resizeObs: ResizeObserver;
  private disposed = false;
  public readonly visit: VisitControls;
  private studio!: StudioRender;
  private monochrome = false;
  private presetPlan = false;
  private hitTime = 0;

  constructor(container: HTMLElement, opts: ColosseumSceneOptions) {
    this.container = container;
    this.opts = opts;

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 600;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.quality === 'ultra' ? 2 : 1.35));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.localClippingEnabled = true;
    container.appendChild(this.renderer.domElement);

    // Physical Studio IBL Environment for crisp travertine, marble & bronze specular shading
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.44;
    roomEnv.dispose();
    pmrem.dispose();

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(w, h);
    Object.assign(this.labelRenderer.domElement.style, {
      position: 'absolute',
      top: '0',
      left: '0',
      pointerEvents: 'none',
    });
    container.appendChild(this.labelRenderer.domElement);

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.5, 1800);
    this.camera.position.set(162, 86, -158);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 18, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = .45;
    this.controls.maxDistance = 540;
    this.controls.maxPolarAngle = Math.PI * 0.993;

    // ─── LIGHTING RIG (Roman Sun + Sky Bounce + Calibrated Bowl & Hypogeum Fill) ───
    this.hemi = new THREE.HemisphereLight(0xf1f5fa, 0x52483f, 0.72);
    this.scene.add(this.hemi);
    const fill=new THREE.DirectionalLight(0xffe6c6,.42);
    fill.position.set(-80,55,142);
    this.scene.add(fill);

    this.sun = new THREE.DirectionalLight(0xfff7ea, 2.75);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -130;
    sc.right = 130;
    sc.top = 130;
    sc.bottom = -130;
    sc.near = 10;
    sc.far = 520;
    const smSize = opts.quality === 'ultra' ? 4096 : 2048;
    this.sun.shadow.mapSize.set(smSize, smSize);
    this.sun.shadow.bias = -0.00045;
    this.sun.shadow.normalBias = 0.06;
    this.scene.add(this.sun, this.sun.target);
    this.sun.target.position.set(0, 6, 0);

    // Subtle open-bowl marble bounce light (prevents harsh black shadows inside shaded ambulatories/cavea)
    this.bowlFillLight = new THREE.PointLight(0xfff4e4, 75, 165, 1.35);
    this.bowlFillLight.position.set(0, 32, 0);
    this.scene.add(this.bowlFillLight);

    // Warm hypogeum ambient bounce so subterranean brick/tufa walls & timber lifts read with museum clarity!
    this.hypogeumFillLight = new THREE.PointLight(0xffe9cc, 62, 110, 1.35);
    this.hypogeumFillLight.position.set(8, -.4, -4);
    this.scene.add(this.hypogeumFillLight);
    const bounce=new THREE.PointLight(0xffddb5,13,28,1.48);
    bounce.position.set(-11,-1.15,0);
    this.scene.add(bounce);

    // Precomputed local material maps
    this.mapsReady = new Promise(resolve => { this.mapLoader.manager.onLoad = resolve; });
    this.textures = createColosseumTextureLibrary(() => this.studio?.redraw(), this.mapLoader);

    // Compute exact 80-bay equal-arc-length elliptical framing
    this.frames = computeEllipticalFrames(COL_SURVEY.aOut, COL_SURVEY.bOut);

    // Piazza ground plane WITH ELLIPTICAL ARENA CUTOUT so the 6m-deep Hypogeum is 100% open and never buried!
    const gShape = new THREE.Shape();
    gShape.absarc(0, 0, 460, 0, Math.PI * 2, false);
    const gHole = new THREE.Path();
    gHole.absellipse(0, 0, COL_SURVEY.aArena - 0.1, COL_SURVEY.bArena - 0.1, 0, Math.PI * 2, true, 0);
    gShape.holes.push(gHole);
    const groundGeo = new THREE.ShapeGeometry(gShape, 64);
    this.ground = new THREE.Mesh(
      groundGeo,
      new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.96, metalness: 0 }),
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = -0.06;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    this.grid = this.buildGrid();
    this.scene.add(this.grid);

    this.scene.add(this.root);
    this.buildAllLayers();

    this.planDrawing = this.buildPlanDrawing();
    this.scene.add(this.planDrawing);

    this.buildDimensions();
    this.scene.add(this.dimsGroup);

    this.studio = new StudioRender(this.renderer,this.scene,this.camera,this.sun,this.ground,opts.quality==='ultra','coliseo',199);
    // At visitor eye level the intact cavea masks the outer orders, and the deck
    // masks the hypogeum. The radial vaults remain visible through the portals.
    const { facadeOrders, hypogeum, arenaFloor, caveaSeating, porticusColonnade, atticWall } = this.layers;
    const behindBowl = [facadeOrders, hypogeum];
    this.studio.occludedGroups = () => {
      if (!this.outdoor || this.sectionOn || this.planOn || this.exploded || this.stateMode !== 'reconstructed'
        || !arenaFloor.visible || !caveaSeating.visible || !porticusColonnade.visible || !atticWall.visible
        || !facadeOrders.visible || !hypogeum.visible) return;
      const { x, y, z } = this.camera.position;
      if (Math.abs(y - 1.68) < .01 && Math.hypot(x / COL_SURVEY.aArena, z / COL_SURVEY.bArena) <= .941)
        return behindBowl;
    };
    this.controls.addEventListener('change',this.studio.motion);
    this.controls.addEventListener('start',()=>{ this.tween=null; });
    this.setTheme(opts.theme);
    this.setSunHour(10.5);
    // Sync all 11 layers with initial visibility (ensures analyticOval & foundation start cleanly hidden!)
    (Object.keys(this.layerVisibility) as ColosseumLayerKey[]).forEach((k) => {
      this.layers[k].visible = this.layerVisibility[k];
    });
    this.setStateMode('cutaway');
    this.setExtrusion(1);

    const el = this.renderer.domElement;
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointerup', this.onPointerUp);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);

    this.visit = new VisitControls(this.renderer,this.camera,this.controls,53,this.studio.motion);
    this.fitStudioLens();
    this.renderer.setAnimationLoop(this.loop);
  }

  // ───────────────────────────── PBR MATERIAL FACTORY ─────────────────────────────
  private pbrMat(
    elementId: string,
    texSet: PBRTextureSet | 'marble' | 'sand' | 'tufa' | 'paving' | null,
    opts: {
      color?: number;
      roughness?: number;
      metalness?: number;
      bumpScale?: number;
      side?: THREE.Side;
      transparent?: boolean;
      opacity?: number;
    } = {},
  ): THREE.MeshStandardMaterial {
    const color=opts.color??(texSet==='tufa'?0xccb8a4:texSet==='sand'?0xdec593:0xffffff);
    const marble=texSet==='marble';
    const sand=texSet==='sand';
    const paving=texSet==='paving';
    const masonry=texSet==='tufa'||paving;
    const wood=texSet===this.textures.timberDeck;
    const metalness = opts.metalness ?? 0;
    const roughness = Math.max(marble?.71:metalness>.35?.34:.69,opts.roughness??.76);
    const load=(name:string)=>{
      const url='assets/coliseo/'+(sand?'sand_01_':'sandstone_blocks_04_')+name+'_2k.jpg';
      if(this.materialMaps.has(url))return this.materialMaps.get(url)!;
      const t=this.mapLoader.load(url,()=>this.studio?.redraw());
      t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;
      if(name==='diff')t.colorSpace=THREE.SRGBColorSpace;
      this.materialMaps.set(url,t);
      return t;
    };
    const map=sand||masonry?load('diff'):marble?null:texSet?.map??null;
    const normalMap=sand||masonry?load('nor_gl'):null;
    const bumpMap=sand||marble||masonry?null:texSet?.bumpMap??null;
    const roughnessMap=sand||masonry?load('rough'):null;
    const m = new THREE.MeshStandardMaterial({
      color,map,bumpMap,normalMap,normalScale:new THREE.Vector2(.29,.29),
      bumpScale:Math.min(wood?.004:.0045,opts.bumpScale??.01),
      roughnessMap,roughness,metalness,
      side: opts.side ?? THREE.DoubleSide,
      transparent: opts.transparent ?? false,
      opacity: opts.opacity ?? 1.0,
    });
    if(masonry)m.normalScale.set(.38,.38);
    if(marble)m.userData.finish='marble';
    if(sand){
      m.userData.finish='sand';
      m.customProgramCacheKey=()=> 'flavian-sand';
      m.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          #ifdef USE_MAP
            vec2 uv0=vMapUv;
            vec2 uv1=mat2(.71,.71,-.71,.71)*uv0;
            vec3 macro=texture2D(map,uv1*.092).rgb;
            float patches=smoothstep(.22,.4,macro.g);
            vec3 grains=mix(texture2D(map,uv0).rgb,texture2D(map,uv1*.73).rgb,patches);
            vec3 grit=texture2D(map,uv1*3.1).rgb;
            float edge=length(uv0*vec2(4.5/42.5,4.5/26.5));
            diffuseColor.rgb*=grains*(.61+1.27*macro.g)*(.75+.89*grit.g)*
              (1.-.33*smoothstep(.89,1.,edge))*vec3(1.13,1.,1.09);
          #endif`);
      };
    }

    const list = this.elementMaterials.get(elementId) ?? [];
    list.push(m);
    this.elementMaterials.set(elementId, list);
    this.originalMatProps.set(m, { color, map, normalMap, bumpMap, roughnessMap, roughness, metalness });
    return m;
  }

  private tag<T extends THREE.Object3D>(
    obj: T,
    elementId: string,
    cast = true,
    receive = true,
  ): T {
    obj.traverse((o) => {
      o.userData.elementId = elementId;
      if ((o as THREE.Mesh).isMesh || (o as THREE.InstancedMesh).isInstancedMesh) {
        o.castShadow = cast;
        o.receiveShadow = receive;
      }
    });
    this.pickables.push(obj);
    return obj;
  }

  private registerSector(
    obj: THREE.Object3D,
    sector: BaySector,
    kind: SectorTaggedObject['kind'],
  ) {
    this.sectorObjects.push({ obj, sector, kind });
  }

  /** Helper: instantiate a geometry over a filtered list of EllipticalFrames using InstancedMesh */
  private addInstancedOverFrames(
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    frames: EllipticalFrame[],
    elementId: string,
    yBase: number,
    inwardDist: number,
    sector: BaySector,
    kind: SectorTaggedObject['kind'],
    cast = true,
    receive = true,
    widthAtDepth = false,
  ): THREE.InstancedMesh | null {
    if (frames.length === 0) return null;
    const inst = new THREE.InstancedMesh(geo, mat, frames.length);
    const dummy = new THREE.Object3D();
    frames.forEach((f, idx) => {
      const [wx, wz] = offsetInward(f, inwardDist);
      dummy.position.set(wx, yBase, wz);
      dummy.rotation.set(0, f.rotY, 0);
      // Pitch decreases toward the centre according to local curvature.
      const curvatureRadius=Math.hypot(COL_SURVEY.aOut*Math.sin(f.paramT),
        COL_SURVEY.bOut*Math.cos(f.paramT))**3/(COL_SURVEY.aOut*COL_SURVEY.bOut);
      const widthScale=widthAtDepth?f.width*(1-inwardDist/curvatureRadius)/5.44:1;
      dummy.scale.set(widthScale,1,1);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    this.tag(inst, elementId, cast, receive);
    this.registerSector(inst, sector, kind);
    parent.add(inst);
    return inst;
  }

  // ───────────────────────────── BUILD ALL LAYERS ─────────────────────────────
  private buildAllLayers() {
    const keys: ColosseumLayerKey[] = [
      'velarium',
      'atticWall',
      'facadeOrders',
      'porticusColonnade',
      'caveaSeating',
      'radialVaults',
      'arenaFloor',
      'hypogeum',
      'foundation',
      'buttresses',
      'analyticOval',
    ];
    keys.forEach((k) => {
      const g = new THREE.Group();
      g.name = k;
      this.layers[k] = g;
      this.root.add(g);
    });

    this.buildPlazaAndFoundation();
    this.buildOuterFacadeOrdersAndAttic();
    this.buildInnerRingsRadialWallsAndVaults();
    this.buildCaveaAndImperialBoxes();
    this.buildPorticusColonnade();
    this.buildArenaAndHypogeum();
    this.buildVelarium();
    this.buildConservationButtresses();
    this.buildAnalyticOvalOverlay();
  }

  // ─── 1. TRAVERTINE PLAZA, STYLOBATE STEPS, MOORING CIPPI & 12m ANNULAR FOUNDATION ───
  private buildPlazaAndFoundation() {
    const travMat = this.pbrMat('tuscanOrder', 'paving', {
      roughness: 0.86,
      bumpScale: 0.08,
    });
    const stylMat = this.pbrMat('tuscanOrder', this.textures.travertineAshlar, {
      roughness: 0.78,
      bumpScale: 0.1,
    });
    const foundMat = this.pbrMat('foundationRing', this.textures.vaultConcrete, {
      color: 0x8e867c,
      roughness: 0.94,
      bumpScale: 0.18,
    });

    // Elliptical travertine perimeter plaza apron (+17.6 m around outer facade, hollow in center for hypogeum!)
    const plazaShape = new THREE.Shape();
    plazaShape.absellipse(0, 0, COL_SURVEY.aOut + 17.6, COL_SURVEY.bOut + 17.6, 0, Math.PI * 2, false, 0);
    const plazaHole = new THREE.Path();
    plazaHole.absellipse(0, 0, COL_SURVEY.aArena - 0.1, COL_SURVEY.bArena - 0.1, 0, Math.PI * 2, true, 0);
    plazaShape.holes.push(plazaHole);
    const plazaGeo = new THREE.ExtrudeGeometry(plazaShape, { depth: 0.25, bevelEnabled: false, curveSegments: 80 });
    plazaGeo.rotateX(-Math.PI / 2);
    plazaGeo.translate(0, -0.25, 0);
    projectStoneUVs(plazaGeo,4.2);
    const plaza = new THREE.Mesh(plazaGeo, travMat);
    this.layers.radialVaults.add(this.tag(plaza, 'annularVaults', false, true));

    // 2-step Travertine Stylobate Ring (y = 0 -> 0.90 m)
    const stepProf = [
      { offset: -2.2, y: 0.0 },
      { offset: -2.2, y: 0.45 },
      { offset: -1.1, y: 0.45 },
      { offset: -1.1, y: 0.9 },
      { offset: 49.45, y: 0.9 },
      { offset: 49.45, y: 0.0 },
      { offset: -2.2, y: 0.0 },
    ];
    const stylGeo = createEllipticalProfileSweep(this.frames.bays, 0, 0, true, stepProf, 0.05, 0.2);
    projectStoneUVs(stylGeo,4.5);
    const stylMesh = new THREE.Mesh(stylGeo,travMat);
    this.layers.radialVaults.add(this.tag(stylMesh, 'tuscanOrder', false, true));

    // Cippi retained near arches XXIII–XXV. Reconstruct the perimeter at
    // half-bay intervals. The inner face has two rows of four mortises.
    const marker=new THREE.Shape();
    marker.moveTo(-.38,.014);marker.lineTo(.38,.014);marker.lineTo(.38,1.37);
    marker.absarc(0,1.37,.38,0,Math.PI,false);
    marker.closePath();
    for(const h of [.46,1.21])for(const x of [-.24,-.08,.08,.24]){
      const mortise=new THREE.Path();
      mortise.moveTo(x-.031,h-.056);mortise.lineTo(x-.031,h+.056);
      mortise.lineTo(x+.031,h+.056);mortise.lineTo(x+.031,h-.056);mortise.closePath();
      marker.holes.push(mortise);
    }
    const front=new THREE.ExtrudeGeometry(marker,{depth:.115,curveSegments:12,
      bevelSize:.008,bevelThickness:.009,bevelSegments:1}).translate(0,0,-.291);
    marker.holes=[];
    const back=new THREE.ExtrudeGeometry(marker,{depth:.448,curveSegments:12,
      bevelSize:.014,bevelThickness:.015,bevelSegments:2}).translate(0,0,-.163);
    const block=mergeSafe([front,back]);
    projectStoneUVs(block,2.1);
    const markers=new THREE.InstancedMesh(block,stylMat,160);
    const dummy=new THREE.Object3D();
    for(let k=0;k<160;k++){
      const f=(k%2?this.frames.piers:this.frames.bays)[Math.floor(k/2)];
      const [x,z]=offsetInward(f,-16.93);
      dummy.position.set(x,-.004,z);
      dummy.rotation.set(0,f.rotY,0);dummy.updateMatrix();
      markers.setMatrixAt(k,dummy.matrix);
      this.boundary.push(new THREE.Vector2(x,z));
    }
    markers.instanceMatrix.needsUpdate=true;
    this.layers.radialVaults.add(this.tag(markers,'tuscanOrder'));

    // Deep 12m Annular Opus Caementicium Foundation Doughnut Raft (y = -12.0 -> 0.0 m)!
    const fShape = new THREE.Shape();
    fShape.absellipse(0, 0, COL_SURVEY.aOut + 3.2, COL_SURVEY.bOut + 3.2, 0, Math.PI * 2, false, 0);
    const fHole = new THREE.Path();
    fHole.absellipse(0, 0, COL_SURVEY.aArena - 0.2, COL_SURVEY.bArena - 0.2, 0, Math.PI * 2, true, 0);
    fShape.holes.push(fHole);
    const fGeo = new THREE.ExtrudeGeometry(fShape, {
      depth: COL_SURVEY.foundDepth,
      bevelEnabled: false,
      curveSegments: 80,
    });
    fGeo.rotateX(-Math.PI / 2);
    fGeo.translate(0, -COL_SURVEY.foundDepth, 0);
    const fMesh = new THREE.Mesh(fGeo, foundMat);
    this.layers.foundation.add(this.tag(fMesh, 'foundationRing', false, true));
  }

  // ─── 2. OUTER FACADE: 80 BAYS × 4 SUPERIMPOSED CLASSICAL ORDERS (TUSCAN, IONIC, CORINTHIAN, ATTIC) ───
  private buildOuterFacadeOrdersAndAttic() {
    const LOrd = this.layers.facadeOrders;
    const LAtt = this.layers.atticWall;

    const travT1Mat = this.pbrMat('tuscanOrder', this.textures.travertineAshlar, { roughness: 0.78, bumpScale: 0.12 });
    const travT2Mat = this.pbrMat('ionicOrder', this.textures.travertineAshlar, { roughness: 0.76, bumpScale: 0.11 });
    const travT3Mat = this.pbrMat('corinthianOrder', this.textures.travertineAshlar, { roughness: 0.75, bumpScale: 0.11 });
    const travColT1 = this.pbrMat('tuscanOrder', this.textures.travertineDetail, { roughness: 0.7, bumpScale: 0.08 });
    const travColT2 = this.pbrMat('ionicOrder', this.textures.travertineDetail, { roughness: 0.68, bumpScale: 0.08 });
    const travColT3 = this.pbrMat('corinthianOrder', this.textures.travertineDetail, { roughness: 0.68, bumpScale: 0.08 });
    const travAtticMat = this.pbrMat('atticWall', this.textures.travertineAshlar, { roughness: 0.76, bumpScale: 0.12 });
    const bronzeShieldMat = this.pbrMat('atticWall', this.textures.bronzeShield, {
      roughness: 0.42,
      metalness: 0.72,
      bumpScale: 0.12,
    });

    const bayW = this.frames.bays[0].width; // exact ~6.77 m arc span!
    const wallDepth = 2.45;
    const rubric=this.pbrMat('tuscanOrder',null,{color:0x6a2119,roughness:.74});
    const jointMats=['tuscanOrder','ionicOrder','corinthianOrder'].map(id=>
      this.pbrMat(id,null,{color:0x8e7f6d,roughness:.91}));
    const statueMats=['ionicOrder','corinthianOrder'].map(id=>
      this.pbrMat(id,'marble',{roughness:.54,bumpScale:.018}));
    const statues=[drapedFigure(0),drapedFigure(1)];
    const joints=[
      ashlarCourses(bayW,wallDepth,8.45,2.09,5.35,0),
      ashlarCourses(bayW,wallDepth*.96,9.9,2.07,6.65,1.95),
      ashlarCourses(bayW,wallDepth*.92,9.7,2.04,6.5,1.85),
    ];

    // Build shared sculpted geometries ONCE and instance cleanly per sector!
    const t1BayGeo = createArchedBayGeometry({
      bayW,
      tierH: COL_SURVEY.t1Y1 - COL_SURVEY.t1Y0, // 10.50 m
      depth: wallDepth,
      archW: 4.18,
      springY: 5.35,
      parapetH: 0.0,
      entablatureH: 2.05,
    });
    const t2BayGeo = createArchedBayGeometry({
      bayW,
      tierH: COL_SURVEY.t2Y1 - COL_SURVEY.t2Y0, // 11.85 m
      depth: wallDepth * 0.96,
      archW: 4.14,
      springY: 6.65,
      parapetH: 1.95,
      entablatureH: 1.95,
    });
    const t3BayGeo = createArchedBayGeometry({
      bayW,
      tierH: COL_SURVEY.t3Y1 - COL_SURVEY.t3Y0, // 11.60 m
      depth: wallDepth * 0.92,
      archW: 4.08,
      springY: 6.5,
      parapetH: 1.85,
      entablatureH: 1.9,
    });

    const t1ColGeo = createOrderColumnGeometry('tuscan', COL_SURVEY.t1Y1 - COL_SURVEY.t1Y0, 2.05, 0.0);
    const t2ColGeo = createOrderColumnGeometry('ionic', COL_SURVEY.t2Y1 - COL_SURVEY.t2Y0, 1.95, 1.95);
    const t3ColGeo = createOrderColumnGeometry('corinthian', COL_SURVEY.t3Y1 - COL_SURVEY.t3Y0, 1.9, 1.85);

    const atticH = COL_SURVEY.t4Y1 - COL_SURVEY.t4Y0; // 13.65 m
    const atticWinGeo = createAtticBayGeometry('window', bayW, atticH, 1.75);
    const atticShieldGeo = createAtticBayGeometry('shield', bayW, atticH, 1.75);

    // Hammered convex bronze Clipeus Shield geometry (mounted on odd Attic bays!)
    const shieldGeo = new THREE.CylinderGeometry(1.02, 1.12, 0.24, 24);
    shieldGeo.rotateX(Math.PI / 2);
    shieldGeo.translate(0, 6.45, 1.75 / 2 + 0.14);

    // Group bays and piers by their 3 sectors so state switching is instantaneous!
    const sectors: BaySector[] = ['north', 'westSouth', 'cutawaySE'];
    sectors.forEach((sec) => {
      const secBays = this.frames.bays.filter((f) => getBaySector(f.index) === sec);
      const secPiers = this.frames.piers.filter((f) => getBaySector(f.index) === sec);
      const winBays = secBays.filter((f) => f.index % 2 === 0);
      const shdBays = secBays.filter((f) => f.index % 2 === 1);
      const numerals=new THREE.Mesh(gateNumbers(secBays),rubric);
      LOrd.add(this.tag(numerals,'tuscanOrder',false,true));
      this.registerSector(numerals,sec,'outerFacade');
      const tiers=['tuscanOrder','ionicOrder','corinthianOrder'];
      const bases=[COL_SURVEY.t1Y0,COL_SURVEY.t2Y0,COL_SURVEY.t3Y0];
      for(let t=0;t<3;t++){
        this.addInstancedOverFrames(LOrd,joints[t],jointMats[t],secBays,tiers[t],bases[t],1.2+t*.04,sec,'outerFacade',false,true);
        if(!t)continue;
        // Remove conjectural figural decoration in the surviving-ruin state.
        for(let v=0;v<2;v++) {
          const positions=secBays.filter(f=>f.index%20!==0&&(f.index+t)%2===v);
          this.addInstancedOverFrames(LOrd,statues[v],statueMats[t-1],positions,tiers[t],
            bases[t]+(t===1?3.095:2.995),1.2+t*.04,sec,'porticus');
        }
      }

      // Tier 1 Tuscan Arches & Engaged Tuscan Half-Columns
      this.addInstancedOverFrames(LOrd, t1BayGeo, travT1Mat, secBays, 'tuscanOrder', COL_SURVEY.t1Y0, 1.2, sec, 'outerFacade');
      this.addInstancedOverFrames(LOrd, t1ColGeo, travColT1, secPiers, 'tuscanOrder', COL_SURVEY.t1Y0, 0.05, sec, 'outerFacade');

      // Tier 2 Ionic Arches & Engaged Ionic Half-Columns (with twin volutes!)
      this.addInstancedOverFrames(LOrd, t2BayGeo, travT2Mat, secBays, 'ionicOrder', COL_SURVEY.t2Y0, 1.24, sec, 'outerFacade');
      this.addInstancedOverFrames(LOrd, t2ColGeo, travColT2, secPiers, 'ionicOrder', COL_SURVEY.t2Y0, 0.12, sec, 'outerFacade');

      // Tier 3 Corinthian Arches & Engaged Corinthian Half-Columns (with acanthus & abacus!)
      this.addInstancedOverFrames(LOrd, t3BayGeo, travT3Mat, secBays, 'corinthianOrder', COL_SURVEY.t3Y0, 1.28, sec, 'outerFacade');
      this.addInstancedOverFrames(LOrd, t3ColGeo, travColT3, secPiers, 'corinthianOrder', COL_SURVEY.t3Y0, 0.18, sec, 'outerFacade');

      // Tier 4 Attic Wall (alternating windows & bronze shields + pilasters + 240 travertine corbels!)
      this.addInstancedOverFrames(LAtt, atticWinGeo, travAtticMat, winBays, 'atticWall', COL_SURVEY.t4Y0, 1.48, sec, 'outerFacade');
      this.addInstancedOverFrames(LAtt, atticShieldGeo, travAtticMat, shdBays, 'atticWall', COL_SURVEY.t4Y0, 1.48, sec, 'outerFacade');
      this.addInstancedOverFrames(LAtt, shieldGeo, bronzeShieldMat, shdBays, 'atticWall', COL_SURVEY.t4Y0, 1.48, sec, 'porticus');
    });
  }

  // ─── 3. INNER CONCENTRIC ARCADES (R2, R3), 80 RADIAL TUFA/BRICK WALLS & ANNULAR VAULTS ───
  private buildInnerRingsRadialWallsAndVaults() {
    const L = this.layers.radialVaults;
    const innerTravMat = this.pbrMat('annularVaults', this.textures.travertineAshlar, { roughness: 0.82, bumpScale: 0.12 });
    const tufaMat = this.pbrMat('radialWalls', 'tufa', { roughness: 0.9, bumpScale: 0.18 });
    const brickMat = this.pbrMat('radialWalls', this.textures.opusTestaceum, { roughness: 0.88, bumpScale: 0.16 });
    const vaultMat = this.pbrMat('annularVaults', this.textures.vaultConcrete, { roughness: 0.9, bumpScale: 0.14 });
    const stairMat = this.pbrMat('vomitoria', this.textures.travertineDetail, { roughness: 0.84, bumpScale: 0.1 });

    // Compute exact equal-arc frames for Ring 2 (offset 7.8 m -> surviving southern silhouette in Ruin state!)
    const ring2Frames = computeEllipticalFrames(COL_SURVEY.aRing2, COL_SURVEY.bRing2).bays;
    const r2BayW = ring2Frames[0].width;

    // Ring 2 Inner Travertine Arcades (3 stories tall: 0.9 -> 34.85 m, seen through outer arches AND fully exposed in Ruin!)
    const r2T1Geo = createArchedBayGeometry({ bayW: r2BayW, tierH: 10.5, depth: 2.15, archW: 3.65, springY: 5.2, parapetH: 0, entablatureH: 1.55 });
    const r2T2Geo = createArchedBayGeometry({ bayW: r2BayW, tierH: 11.85, depth: 2.05, archW: 3.6, springY: 6.4, parapetH: 1.4, entablatureH: 1.5 });
    const r2T3Geo = createArchedBayGeometry({ bayW: r2BayW, tierH: 11.6, depth: 1.95, archW: 3.5, springY: 6.2, parapetH: 1.35, entablatureH: 1.45 });

    // 80 Radial Load-Bearing Stepped Walls (lower volcanic Tufa + upper Opus Testaceum brick!)
    const { tufaWallGeo, brickUpperGeo } = createRadialWallGeometries();
    projectStoneUVs(tufaWallGeo,4.3);

    // Diagonal stepped Vomitoria staircase flights spanning between radial walls (tucked cleanly beneath cavea steps!)
    const stairGeo=radialFlight(),third=ambulatoryBay();
    projectStoneUVs(stairGeo,2.4);projectStoneUVs(third,3.8);

    const sectors: BaySector[] = ['north', 'westSouth', 'cutawaySE'];
    sectors.forEach((sec) => {
      const r2Bays = ring2Frames.filter((f) => getBaySector(f.index) === sec);
      const secPiers = this.frames.piers.filter((f) => getBaySector(f.index) === sec);

      // In 'cutawaySE', split cleanly into 2 disjoint sets (zero Z-fighting!):
      // bays 63..70 stay visible as stripped bare radial skeleton during cutaway; bays 71..79 & 0..4 open wide!
      // And in 'ruin', BOTH sets stay visible so the entire 360° inner ring stands just like real Rome!
      const isCut = sec === 'cutawaySE';
      const cutKeepPiers = isCut ? secPiers.filter((f) => f.index >= 63 && f.index <= 70) : secPiers;
      const cutOpenPiers = isCut ? secPiers.filter((f) => !(f.index >= 63 && f.index <= 70)) : [];

      this.addInstancedOverFrames(L, r2T1Geo, innerTravMat, r2Bays, 'annularVaults', COL_SURVEY.t1Y0, 0, sec, isCut ? 'innerCutaway' : 'innerArcade');
      this.addInstancedOverFrames(L, r2T2Geo, innerTravMat, r2Bays, 'annularVaults', COL_SURVEY.t2Y0, 0, sec, isCut ? 'innerCutaway' : 'innerArcade');
      this.addInstancedOverFrames(L, r2T3Geo, innerTravMat, r2Bays, 'annularVaults', COL_SURVEY.t3Y0, 0, sec, isCut ? 'innerCutaway' : 'innerArcade');

      this.addInstancedOverFrames(L, tufaWallGeo, tufaMat, cutKeepPiers, 'radialWalls', COL_SURVEY.stylobateH, 0, sec, 'innerArcade');
      this.addInstancedOverFrames(L, brickUpperGeo, brickMat, cutKeepPiers, 'radialWalls', COL_SURVEY.stylobateH, 0, sec, 'innerArcade');

      if (cutOpenPiers.length > 0) {
        this.addInstancedOverFrames(L, tufaWallGeo, tufaMat, cutOpenPiers, 'radialWalls', COL_SURVEY.stylobateH, 0, sec, 'innerCutaway');
        this.addInstancedOverFrames(L, brickUpperGeo, brickMat, cutOpenPiers, 'radialWalls', COL_SURVEY.stylobateH, 0, sec, 'innerCutaway');
      }

      const thirdBays=this.frames.bays.filter(f=>getBaySector(f.index)===sec);
      this.addInstancedOverFrames(L,third,innerTravMat,thirdBays,'annularVaults',0,15.4,sec,
        isCut?'innerCutaway':'innerArcade',true,true,true);

      // Alternating radial stairways feeding the vomitoria
      const stairs = this.frames.bays.filter(f=>getBaySector(f.index)===sec&&f.index%2===0);
      const stairKeep = stairs.filter(f=>!isCut||f.index>=63&&f.index<=70);
      const stairOpen = stairs.filter(f=>isCut&&(f.index<63||f.index>70));
      this.addInstancedOverFrames(L, stairGeo, stairMat, stairKeep, 'vomitoria', 0, 0, sec, 'innerArcade');
      if (stairOpen.length > 0) {
        this.addInstancedOverFrames(L, stairGeo, stairMat, stairOpen, 'vomitoria', 0, 0, sec, 'innerCutaway');
      }
    });

    // Continuous Annular Barrel Vault Floors & Ceilings spanning between R1, R2, and R3!
    // Built per sector (north 5..35, westSouth 35..63, cutawaySE 63..5) so cutaway slices razor-clean!
    const vaultHeights = [
      { yFloor: 10.6, yTop: 11.45, offOut: 1.5, offIn: 15.8 },
      { yFloor: 22.35, yTop: 23.25, offOut: 1.6, offIn: 16.0 },
      { yFloor: 33.8, yTop: 34.85, offOut: 1.7, offIn: 10.82 },
    ];

    const sectorRanges: { sec: BaySector; s0: number; s1: number }[] = [
      { sec: 'north', s0: 5, s1: 35 },
      { sec: 'westSouth', s0: 35, s1: 63 },
      { sec: 'cutawaySE', s0: 63, s1: 5 },
    ];

    sectorRanges.forEach(({ sec, s0, s1 }) => {
      vaultHeights.forEach(({ yFloor, yTop, offOut, offIn }) => {
        // Sculpted vaulted gallery soffit profile (arched double-ambulatory underside!)
        const mid = (offOut + offIn) * 0.5;
        const prof = [
          { offset: offOut, y: yTop },
          { offset: offIn, y: yTop },
        ];
        const r=(offIn-offOut)/4;
        for(const cx of [mid+r,mid-r]) for(let i=cx<mid?1:0;i<=16;i++) {
          const a=i*Math.PI/16;
          prof.push({offset:cx+r*Math.cos(a),y:yFloor-2.27+2.35*Math.sin(a)});
        }
        prof.push({offset:offOut,y:yTop});
        const vGeo = createEllipticalProfileSweep(this.frames.bays, s0, s1, false, prof, 0.05, 0.12);
        const vMesh = new THREE.Mesh(vGeo, vaultMat);
        this.tag(vMesh, 'annularVaults', true, true);
        this.registerSector(vMesh, sec, sec === 'cutawaySE' ? 'innerCutaway' : 'innerArcade');
        L.add(vMesh);
      });
    });
  }

  // ─── 4. STRATIFIED MARBLE CAVEA, VOMITORIA PORTALS & NORTH/SOUTH IMPERIAL BOXES ───
  private buildCaveaAndImperialBoxes() {
    const L = this.layers.caveaSeating;

    const podiumMat = this.pbrMat('podiumImperialBox', 'marble', { roughness: 0.42, bumpScale: 0.06 });
    const vomDarkMat = this.pbrMat('vomitoria', null, { color: 0x403833, roughness: 0.95 });
    const vomFrameMat = this.pbrMat('vomitoria', 'marble', { roughness: 0.45 });
    const brass=this.pbrMat('podiumImperialBox',null,{color:0xd9a04c,roughness:.385,metalness:.59});
    const porphyry=this.pbrMat('podiumImperialBox','marble',{color:0x613735,roughness:.6});
    const drape=this.pbrMat('podiumImperialBox',null,{color:0x972d2b,roughness:.77});

    const course=(key:string,color:number)=>{
      const m=this.pbrMat(key,'marble',{color,roughness:.78});
      m.vertexColors=true;
      return m;
    };
    const seats=course('caveaSeating',0xe8ddd0), steps=course('vomitoria',0xd6bda1);
    const coping=course('caveaSeating',0xfff3df), bands=course('caveaSeating',0x874838);
    const door=this.pbrMat('vomitoria',this.textures.timberDeck,{color:0xb0865e});
    const mouths=[vaultedMouth(false),vaultedMouth(true),vaultedMouth(false,true)];
    const rail=marbleBarrier();
    for(const sec of ['north','westSouth','cutawaySE'] as const){
      const built=buildSeating(this.frames.bays,sec);
      const add=(o:THREE.Object3D,id:string)=>{
        L.add(this.tag(o,id));this.registerSector(o,sec,'caveaMarble');
      };
      add(new THREE.Mesh(built.seats,seats),'caveaSeating');
      add(new THREE.Mesh(built.coping,coping),'caveaSeating');
      add(new THREE.Mesh(built.bands,bands),'caveaSeating');
      add(new THREE.Mesh(built.steps,steps),'vomitoria');
      const guards=new THREE.InstancedMesh(rail,vomFrameMat,built.rails.length);
      const local=new THREE.Object3D();
      built.rails.forEach(({t,y,d},j)=>{
        const a=94-d,b=78-d;
        local.position.set(a*Math.cos(t),y,b*Math.sin(t));
        local.rotation.y=Math.atan2(Math.cos(t)/a,Math.sin(t)/b);
        local.updateMatrix();guards.setMatrixAt(j,local.matrix);
      });
      add(guards,'vomitoria');
      for(const [index,pieces] of mouths.entries()){
        const list=built.apertures.filter(a=>(a.gate?1:a.y>20?2:0)===index);
        const place=(geo:THREE.BufferGeometry,m:THREE.Material)=>{
          const inst=new THREE.InstancedMesh(geo,m,list.length);
          const local=new THREE.Object3D();
          list.forEach(({t,y,d},j)=>{
            const a=94-d,b=78-d;
            local.position.set(a*Math.cos(t),y,b*Math.sin(t));
            local.rotation.y=Math.atan2(Math.cos(t)/a,Math.sin(t)/b);
            local.updateMatrix();inst.setMatrixAt(j,local.matrix);
          });
          add(inst,'vomitoria');
        };
        place(pieces.surround,vomFrameMat);
        place(pieces.rim,podiumMat);
        place(pieces.dark,vomDarkMat);
        if(pieces.wood)place(pieces.wood,door);
      }
    }

    const tile=this.pbrMat('podiumImperialBox',this.textures.opusTestaceum,{color:0xbe9a7c,roughness:.89});
    // Monumental Imperial Box (Pulvinar, North +Z axis) & Magistrate/Vestal Box (South -Z axis)!
    [
      { zSign: -1, sec: 'westSouth' as BaySector },
      { zSign: 1, sec: 'north' as BaySector },
    ].forEach(({ zSign, sec }) => {
      const boxG = new THREE.Group();
      const baseZ = zSign * (COL_SURVEY.bArena + 2.8);

      // Rectilinear white marble tribune projecting proudly over the curved podium
      const tribune = new THREE.Mesh(new THREE.BoxGeometry(13.5, 6.2, 6.4), podiumMat);
      tribune.position.set(0, 3.1, baseZ);
      boxG.add(tribune);

      // Canopy cornice supported by 4 honorific Corinthian marble columns framing the Emperor's seat!
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.95, 6.8), podiumMat);
      canopy.position.set(0, 11.4, baseZ);
      boxG.add(canopy);
      const roof=new THREE.Mesh(new THREE.BoxGeometry(14.55,.173,6.99),tile);
      roof.position.set(0,12.063,baseZ);boxG.add(roof);
      const ribs=new THREE.InstancedMesh(new THREE.CylinderGeometry(.065,.065,6.99,10).rotateX(Math.PI/2),tile,38);
      for(let j=0;j<38;j++)ribs.setMatrixAt(j,new THREE.Matrix4().makeTranslation((j-18.5)*.381,12.15,baseZ));
      boxG.add(ribs);
      for(const [w,h,y,d] of [[13.97,.252,5.896,6.693],[14.5,.181,11.771,7.031],[14.797,.133,11.954,7.132]]) {
        boxG.add(new THREE.Mesh(new THREE.BoxGeometry(w,h,d).translate(0,y,baseZ),podiumMat));
      }
      for(const x of [-5.6,-1.9,1.9,5.6]) {
        const capital=new THREE.LatheGeometry([[.509,6.19],[.506,6.34],[.425,6.41],[.377,6.508],
          [.322,10.367],[.379,10.43],[.456,10.694],[.513,10.739],[.522,10.963]].map(([r,y])=>new THREE.Vector2(r,y)),24);
        boxG.add(new THREE.Mesh(capital.translate(x,0,baseZ-zSign*2.5),podiumMat));
      }

      const decor=tribuneDecor(podiumMat,brass,drape,porphyry);
      decor.position.z=baseZ;
      if(zSign>0)decor.rotation.y=Math.PI;
      boxG.add(decor);

      this.tag(boxG, 'podiumImperialBox', true, true);
      this.registerSector(boxG, sec, 'caveaMarble');
      L.add(boxG);
    });
  }

  // ─── 5. PORTICUS IN SUMMA CAVEA (80 CORINTHIAN INTERIOR COLUMNS + TIMBER LEAN-TO ROOF) ───
  private buildPorticusColonnade() {
    const L = this.layers.porticusColonnade;
    const colMat = this.pbrMat('porticusSumma', 'marble', { roughness: 0.42, bumpScale: 0.06 });
    const roofMat = this.pbrMat('porticusSumma', this.textures.timberDeck, { roughness: 0.82, bumpScale: 0.12 });

    // Sculpted interior Corinthian column (height 8.4 m sitting at y = 34.2 m on offset 9.8 m!)
    const colGeo = new THREE.LatheGeometry([[.55,.61],[.565,.773],[.491,.88],[.486,.94],[.439,.993],
      [.426,3.126],[.347,6.872],[.39,6.903],[.37,7.066],[.414,7.243],[.491,7.511],[.55,7.629]].map(([r,y])=>new THREE.Vector2(r,y)),32);
    const capGeo = new THREE.BoxGeometry(1.18, .233, 1.18);
    capGeo.translate(0, 7.648, 0);

    const beams=porticoFrame();
    const sectors: BaySector[] = ['north', 'westSouth', 'cutawaySE'];
    const sectorRanges: { sec: BaySector; s0: number; s1: number }[] = [
      { sec: 'north', s0: 5, s1: 35 },
      { sec: 'westSouth', s0: 35, s1: 63 },
      { sec: 'cutawaySE', s0: 63, s1: 5 },
    ];

    sectors.forEach((sec) => {
      const secBays = this.frames.bays.filter((f) => getBaySector(f.index) === sec);
      this.addInstancedOverFrames(L, beams, roofMat, secBays, 'porticusSumma', 34.2, 9.8, sec, 'porticus');
      this.addInstancedOverFrames(L, colGeo, colMat, secBays, 'porticusSumma', 34.2, 9.8, sec, 'porticus');
      this.addInstancedOverFrames(L, capGeo, colMat, secBays, 'porticusSumma', 34.2, 9.8, sec, 'porticus');
    });

    // Continuous entablature + inward-sloping timber lean-to roof spanning from Attic Wall (offset 2.2) to Colonnade (offset 10.6)!
    const roofProf = [
      { offset: 1.05, y: 44.9 },
      { offset: 11.57, y: 42.61 },
      { offset: 11.57, y: 42.48 },
      { offset: 11.39, y: 42.46 },
      { offset: 11.39, y: 42.29 },
      { offset: 11.09, y: 42.29 },
      { offset: 11.09, y: 41.94 },
      { offset: 10.64, y: 41.94 },
      { offset: 10.64, y: 41.81 },
      { offset: 10.42, y: 41.81 },
      { offset: 10.42, y: 41.9 },
      { offset: 9.4, y: 41.9 },
      { offset: 9.4, y: 42.5 },
      { offset: 1.05, y: 44.3 },
      { offset: 1.05, y: 44.9 },
    ];
    sectorRanges.forEach(({ sec, s0, s1 }) => {
      const architrave=createEllipticalProfileSweep(this.frames.bays,s0,s1,false,
        [{offset:11.09,y:41.94},{offset:11.17,y:42.04},{offset:11.17,y:42.24},{offset:11.09,y:42.29}],.08,.18);
      const edge=this.tag(new THREE.Mesh(architrave,colMat),'porticusSumma');
      this.registerSector(edge,sec,'porticus');L.add(edge);
      const rGeo = createEllipticalProfileSweep(this.frames.bays, s0, s1, false, roofProf, 0.05, 0.14);
      const rMesh = new THREE.Mesh(rGeo, roofMat);
      this.tag(rMesh, 'porticusSumma', true, true);
      this.registerSector(rMesh, sec, 'porticus');
      L.add(rMesh);
    });
  }

  // ─── 6. REMOVABLE ARENA TIMBER DECK (SPLIT IN 2 HALVES!) & SCULPTED SUBTERRANEAN HYPOGEUM ───
  private buildArenaAndHypogeum() {
    const LArena = this.layers.arenaFloor;
    const LHyp = this.layers.hypogeum;

    const sandMat = this.pbrMat('arenaFloor', 'sand', { roughness: 0.92, bumpScale: 0.12 });
    const timberMat = this.pbrMat('arenaFloor', this.textures.timberDeck, { roughness: 0.85, bumpScale: 0.14 });
    const hypMasonryMat = this.pbrMat('hypogeum', 'tufa', { roughness: 0.9, bumpScale: 0.18 });
    const hypFloorMat = this.pbrMat('hypogeum', this.textures.vaultConcrete, { color: 0x7c7369, roughness: 0.95 });
    const liftTimberMat = this.pbrMat('hypogeumLifts', this.textures.timberDeck, { color: 0xb68b60, roughness: 0.8, bumpScale: 0.15 });

    // Build West Half (x <= 0: ALWAYS present when arenaFloor layer is ON)
    // and East Half (x >= 0: opens automatically in Cutaway & Ruin states to expose the Hypogeum like ETSA p9_img5!)
    const makeHalfArena = (eastSide: boolean) => {
      const g = new THREE.Group();
      const s = new THREE.Shape();
      const a = COL_SURVEY.aArena + 0.06;
      const b = COL_SURVEY.bArena + 0.06;
      const startA = eastSide ? -Math.PI / 2 : Math.PI / 2;
      const endA = eastSide ? Math.PI / 2 : Math.PI * 1.5;
      s.absellipse(0, 0, a, b, startA, endA, false, 0);
      s.closePath();

      // Top combed harena sand layer (0.18 m)
      const sandGeo = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false, curveSegments: 48 });
      sandGeo.rotateX(-Math.PI / 2);
      const pos = sandGeo.attributes.position;
      const uv = sandGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i,pos.getX(i)/4.5,pos.getZ(i)/4.5);
      }
      const sandMesh = new THREE.Mesh(sandGeo, sandMat);
      sandMesh.position.y = -0.18;
      g.add(sandMesh);

      // Supporting heavy timber deck & transverse joists visible on the exposed cutaway edge!
      const deckGeo = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: false, curveSegments: 48 });
      deckGeo.rotateX(-Math.PI / 2);
      const deckMesh = new THREE.Mesh(deckGeo, timberMat);
      deckMesh.position.y = -0.52;
      g.add(deckMesh);

      // Visible timber support piers along x = 0 cutaway edge (authentic reconstruction detail seen in colosseum-hypogeum-etsa.jpg!)
      if (!eastSide) {
        for (let iz = -20; iz <= 20; iz += 4.0) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, COL_SURVEY.hypDepth - 0.5, 0.45), timberMat);
          post.position.set(-0.25, -(COL_SURVEY.hypDepth + 0.5) / 2, iz);
          g.add(post);
        }
      }
      return g;
    };

    const westArena = makeHalfArena(false);
    this.tag(westArena, 'arenaFloor', true, true);
    LArena.add(westArena);

    const eastArena = makeHalfArena(true);
    this.tag(eastArena, 'arenaFloor', true, true);
    this.registerSector(eastArena, 'cutawaySE', 'arenaEastHalf');
    LArena.add(eastArena);

    // Subterranean Hypogeum Masonry Corridors + Paved Basin Floor + 28 Timber Capstan Lifts!
    const { masonryGeo, floorGeo, timberLiftsGeo } = createHypogeumGeometry();
    projectStoneUVs(masonryGeo,3.8);
    const hypMasonry = new THREE.Mesh(masonryGeo, hypMasonryMat);
    const hypFloor = new THREE.Mesh(floorGeo, hypFloorMat);
    const hypLifts = new THREE.Mesh(timberLiftsGeo, liftTimberMat);
    const cord=this.pbrMat('hypogeumLifts',null,{color:0xb19169,roughness:.843});
    const straps=this.pbrMat('hypogeumLifts',null,{color:0x464039,roughness:.602,metalness:.424});
    const quoins=this.pbrMat('hypogeum','tufa',{color:0xf7debf,roughness:.862});
    const fittings=hypogeumFittings(liftTimberMat,cord,quoins,straps);
    for(const o of fittings.children)if(o instanceof THREE.Mesh&&o.material===quoins)projectStoneUVs(o.geometry,3.8);
    for(const piece of [...fittings.children])LHyp.add(this.tag(piece,(piece as THREE.Mesh).material===quoins?'hypogeum':'hypogeumLifts'));

    LHyp.add(
      this.tag(hypMasonry, 'hypogeum', true, true),
      this.tag(hypFloor, 'hypogeum', false, true),
      this.tag(hypLifts, 'hypogeumLifts', true, true),
    );
  }

  // ─── 7. RETRACTABLE VELARIUM (240 TIMBER MASTS, TENSION CABLES & 80 LINEN SAILS) ───
  private buildVelarium() {
    const L = this.layers.velarium;
    const mastMat = this.pbrMat('velarium', this.textures.timberDeck, { roughness: 0.8 });
    const sailMat = this.pbrMat('velarium', this.textures.velariumCanvas, {
      roughness: 0.88,
      bumpScale: 0.06,
      transparent: true,
      opacity: 0.92,
    });
    const ropeMat = new THREE.LineBasicMaterial({ color: 0xb8aa96, transparent: true, opacity: 0.65 });

    // 240 Tall Timber Masts (3 per bay seated on the 240 travertine corbels -> rising to y = 54.4 m!)
    const mastH = COL_SURVEY.mastTopY - 44.7; // 9.7 m
    const singleMast = new THREE.CylinderGeometry(0.14, 0.21, mastH, 8);
    const bayW = this.frames.bays[0].width;
    const corbelOffsets = [-bayW * 0.29, 0, bayW * 0.29];

    const sectors: BaySector[] = ['north', 'westSouth', 'cutawaySE'];
    sectors.forEach((sec) => {
      const secBays = this.frames.bays.filter((f) => getBaySector(f.index) === sec);
      if (secBays.length === 0) return;

      // Instanced 3 masts per bay!
      const mastInst = new THREE.InstancedMesh(singleMast, mastMat, secBays.length * 3);
      const dummy = new THREE.Object3D();
      let mIdx = 0;
      secBays.forEach((f) => {
        const [bx, bz] = offsetInward(f, 0.35);
        corbelOffsets.forEach((ox) => {
          dummy.position.set(bx + f.tanX * ox, 44.7 + mastH / 2, bz + f.tanZ * ox);
          dummy.rotation.set(0, f.rotY, 0);
          dummy.updateMatrix();
          mastInst.setMatrixAt(mIdx++, dummy.matrix);
        });
      });
      mastInst.instanceMatrix.needsUpdate = true;
      this.tag(mastInst, 'velarium', true, false);
      this.registerSector(mastInst, sec, 'velarium');
      L.add(mastInst);

      // Sculpted Catenary Billowing Woven Linen Sails & Radial Hemp Rigging Ropes!
      const sailPos: number[] = [];
      const sailUv: number[] = [];
      const ropePts: number[] = [];

      const innerEyeA = 34.5; // open elliptical sky eye (~69 × 43 m) leaving sunlit central arena!
      const innerEyeB = 21.5;

      secBays.forEach((f) => {
        const nextF = this.frames.bays[(f.index + 1) % COL_SURVEY.bays];
        const [ox0, oz0] = offsetInward(f, 0.8);
        const [ox1, oz1] = offsetInward(nextF, 0.8);

        // Inner tension ring points aligned radially with bay endpoints
        const ix0 = innerEyeA * Math.cos(f.paramT);
        const iz0 = innerEyeB * Math.sin(f.paramT);
        const ix1 = innerEyeA * Math.cos(nextF.paramT);
        const iz1 = innerEyeB * Math.sin(nextF.paramT);

        // Radial tension rigging line from mast tip (y=54.2) inward to central tension ring (y=46.6)
        ropePts.push(ox0, 54.2, oz0, ix0, 46.6, iz0);
        // Central tension ring perimeter segment
        ropePts.push(ix0, 46.6, iz0, ix1, 46.6, iz1);

        // Subdivide each radial sail into 4 catenary bays with subtle graceful downward cloth sag!
        const rSegs = 4;
        for (let s = 0; s < rSegs; s++) {
          const u0 = s / rSegs;
          const u1 = (s + 1) / rSegs;
          const sag0 = Math.sin(u0 * Math.PI) * 1.45;
          const sag1 = Math.sin(u1 * Math.PI) * 1.45;
          const y0 = 53.6 + (46.8 - 53.6) * u0 - sag0;
          const y1 = 53.6 + (46.8 - 53.6) * u1 - sag1;

          // Slight gap between adjacent radial sails (0.06 margin) so sunbeams slice dramatically onto the cavea!
          const p00x = ox0 + (ix0 - ox0) * u0;
          const p00z = oz0 + (iz0 - oz0) * u0;
          const p10x = ox1 + (ix1 - ox1) * u0;
          const p10z = oz1 + (iz1 - oz1) * u0;
          const p01x = ox0 + (ix0 - ox0) * u1;
          const p01z = oz0 + (iz0 - oz0) * u1;
          const p11x = ox1 + (ix1 - ox1) * u1;
          const p11z = oz1 + (iz1 - oz1) * u1;

          // Inset 5% horizontally from bay edges to reveal individual cloth banners!
          const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
          const a0x = lerp(p00x, p10x, 0.05), a0z = lerp(p00z, p10z, 0.05);
          const b0x = lerp(p00x, p10x, 0.95), b0z = lerp(p00z, p10z, 0.95);
          const a1x = lerp(p01x, p11x, 0.05), a1z = lerp(p01z, p11z, 0.05);
          const b1x = lerp(p01x, p11x, 0.95), b1z = lerp(p01z, p11z, 0.95);

          sailPos.push(a0x, y0, a0z, b0x, y0, b0z, b1x, y1, b1z);
          sailUv.push(0, u0, 1, u0, 1, u1);
          sailPos.push(a0x, y0, a0z, b1x, y1, b1z, a1x, y1, a1z);
          sailUv.push(0, u0, 1, u1, 0, u1);
        }
      });

      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sailPos, 3));
      sGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sailUv, 2));
      sGeo.computeVertexNormals();
      const sMesh = new THREE.Mesh(sGeo, sailMat);
      this.tag(sMesh, 'velarium', true, true);
      this.registerSector(sMesh, sec, 'velarium');
      L.add(sMesh);

      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute('position', new THREE.Float32BufferAttribute(ropePts, 3));
      const rLines = new THREE.LineSegments(rGeo, ropeMat);
      this.registerSector(rLines, sec, 'velarium');
      L.add(rLines);
    });
  }

  // ─── 8. STERN (1806) & VALADIER (1826) NEOCLASSICAL BRICK BUTTRESSES ───
  private buildConservationButtresses() {
    const L = this.layers.buttresses;
    const brickMat = this.pbrMat('valadierButtress', this.textures.opusTestaceum, {
      color: 0xd8a88e, // distinct warm terracotta brick vs Roman ivory travertine (honest restoration!)
      roughness: 0.86,
      bumpScale: 0.16,
    });
    const { sternGeo, valadierGeo } = createConservationButtresses(this.frames.bays);

    const sternMesh = new THREE.Mesh(sternGeo, brickMat);
    const valadierMesh = new THREE.Mesh(valadierGeo, brickMat);
    this.tag(sternMesh, 'valadierButtress', true, true);
    this.tag(valadierMesh, 'valadierButtress', true, true);
    this.registerSector(sternMesh, 'north', 'ruinOnly');
    this.registerSector(valadierMesh, 'north', 'ruinOnly');
    L.add(sternMesh, valadierMesh);
  }

  // ─── 9. ANALYTIC 4-CENTRE OVAL GEOMETRY (MARK WILSON JONES 3-4-5 PYTHAGOREAN LAYOUT) ───
  private buildAnalyticOvalOverlay() {
    const L = this.layers.analyticOval;
    const lineMat = new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.82 });
    const faintMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55 });
    const y = 1.25;

    // Outer & Arena ellipses + 2 intermediate structural rings
    const rings = [
      [COL_SURVEY.aOut, COL_SURVEY.bOut, lineMat],
      [COL_SURVEY.aRing3, COL_SURVEY.bRing3, faintMat],
      [COL_SURVEY.aArena, COL_SURVEY.bArena, lineMat],
    ] as const;
    rings.forEach(([a, b, mat]) => {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 120; k++) {
        const th = (k / 120) * Math.PI * 2;
        pts.push(new THREE.Vector3(a * Math.cos(th), y, b * Math.sin(th)));
      }
      L.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
    });

    // Major (188 m) & Minor (156 m) cardinal axes + 4-Centre Pythagorean 3-4-5 Triangles (ETSA Plate N1 #3!)
    const fX = 24.0; // Major axis focal centers
    const fZ = 32.0; // Minor axis focal centers (3:4:5 triangle: 24, 32, hypotenuse 40!)
    const triPts = [
      new THREE.Vector3(-COL_SURVEY.aOut - 10, y, 0), new THREE.Vector3(COL_SURVEY.aOut + 10, y, 0),
      new THREE.Vector3(0, y, -COL_SURVEY.bOut - 10), new THREE.Vector3(0, y, COL_SURVEY.bOut + 10),
      // 4-center Pythagorean diamond & extensions!
      new THREE.Vector3(-fX, y, 0), new THREE.Vector3(0, y, fZ),
      new THREE.Vector3(0, y, fZ), new THREE.Vector3(fX, y, 0),
      new THREE.Vector3(fX, y, 0), new THREE.Vector3(0, y, -fZ),
      new THREE.Vector3(0, y, -fZ), new THREE.Vector3(-fX, y, 0),
      // Focal radius projection rays
      new THREE.Vector3(-fX, y, 0), new THREE.Vector3(fX * 2.2, y, fZ * 1.6),
      new THREE.Vector3(-fX, y, 0), new THREE.Vector3(fX * 2.2, y, -fZ * 1.6),
      new THREE.Vector3(fX, y, 0), new THREE.Vector3(-fX * 2.2, y, fZ * 1.6),
      new THREE.Vector3(fX, y, 0), new THREE.Vector3(-fX * 2.2, y, -fZ * 1.6),
    ];
    L.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(triPts), lineMat));

    // Glowing focal nodes marking the 4 Roman surveying stakes
    const nodeMat = this.pbrMat('analyticOval', null, { color: 0xe2e8f0, roughness: 0.3, metalness: 0.2 });
    const nodeGeo = new THREE.SphereGeometry(1.1, 16, 12);
    [[-fX, 0], [fX, 0], [0, fZ], [0, -fZ]].forEach(([nx, nz]) => {
      const m = new THREE.Mesh(nodeGeo, nodeMat);
      m.position.set(nx, y, nz);
      L.add(this.tag(m, 'analyticOval', false, false));
    });
  }

  // ─── 10. 2D CAD PLAN, METRIC GRID & ARCHITECTURAL DIMENSIONS ───
  private buildGrid(): THREE.Group {
    const g = new THREE.Group();
    const grid = new THREE.GridHelper(320, 32, 0x62626d, 0x34343c);
    grid.position.y = -0.02;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.34;
    g.add(grid);
    return g;
  }

  private buildPlanDrawing(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55 });
    const y = 0.22;
    [
      [COL_SURVEY.aOut, COL_SURVEY.bOut],
      [COL_SURVEY.aRing2, COL_SURVEY.bRing2],
      [COL_SURVEY.aRing3, COL_SURVEY.bRing3],
      [COL_SURVEY.aRing4, COL_SURVEY.bRing4],
      [COL_SURVEY.aArena, COL_SURVEY.bArena],
    ].forEach(([a, b]) => {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 96; k++) {
        const th = (k / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(a * Math.cos(th), y, b * Math.sin(th)));
      }
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
    });

    // 80 radial bay axes in 2D plan mode
    const radPts: THREE.Vector3[] = [];
    this.frames.piers.forEach((f) => {
      const [ix, iz] = offsetInward(f, 51.5);
      radPts.push(new THREE.Vector3(f.x, y, f.z), new THREE.Vector3(ix, y, iz));
    });
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(radPts), mat));
    return g;
  }

  private buildDimensions() {
    const lineMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.72 });
    const addDim = (a: THREE.Vector3, b: THREE.Vector3, label: string, offset = new THREE.Vector3()) => {
      const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
      this.dimsGroup.add(new THREE.Line(geo, lineMat));
      const div = document.createElement('div');
      div.className = 'harq-dim-label';
      div.textContent = label;
      const obj = new CSS2DObject(div);
      obj.position.copy(a).add(b).multiplyScalar(0.5).add(offset);
      this.dimsGroup.add(obj);
    };

    // Major axis 188.0 m
    addDim(new THREE.Vector3(-COL_SURVEY.aOut, 0.8, -COL_SURVEY.bOut - 18), new THREE.Vector3(COL_SURVEY.aOut, 0.8, -COL_SURVEY.bOut - 18), 'Eje Mayor 188,0 m (620 pies)', new THREE.Vector3(0, 2.2, 0));
    // Minor axis 156.0 m
    addDim(new THREE.Vector3(COL_SURVEY.aOut + 18, 0.8, -COL_SURVEY.bOut), new THREE.Vector3(COL_SURVEY.aOut + 18, 0.8, COL_SURVEY.bOut), 'Eje Menor 156,0 m', new THREE.Vector3(0, 2.2, 0));
    // Total façade height 48.5 m (4 orders)
    addDim(new THREE.Vector3(COL_SURVEY.aOut + 8, 0, 0), new THREE.Vector3(COL_SURVEY.aOut + 8, COL_SURVEY.t4Y1, 0), 'H = 48,50 m (4 órdenes)', new THREE.Vector3(6, 0, 0));
    // Arena 85 × 53 m
    addDim(new THREE.Vector3(-COL_SURVEY.aArena, 1.5, 0), new THREE.Vector3(COL_SURVEY.aArena, 1.5, 0), 'Arena 85,0 × 53,0 m', new THREE.Vector3(0, 2.5, 0));
  }

  // ───────────────────────────── PUBLIC API ─────────────────────────────

  /** Switch live between Intact 80 AD Reconstruction, Architectural Quadrant Cutaway, and Present Ruin + Valadier! */
  public setStateMode(mode: ColosseumStateMode) {
    if(this.stateMode===mode)return;
    this.studio?.invalidate();
    this.stateMode = mode;

    // Automatically toggle conservation buttresses on for 'ruin', off for 'reconstructed'/'cutaway'
    this.layerVisibility.buttresses = mode === 'ruin';
    this.layers.buttresses.visible = this.layerVisibility.buttresses;

    this.sectorObjects.forEach(({ obj, sector, kind }) => {
      if (mode === 'reconstructed') {
        obj.visible = kind !== 'ruinOnly';
      } else if (mode === 'cutaway') {
        if (kind === 'ruinOnly' || kind === 'arenaEastHalf' || kind === 'innerCutaway') {
          obj.visible = false;
        } else if (sector === 'cutawaySE' && (kind === 'outerFacade' || kind === 'caveaMarble' || kind === 'porticus' || kind === 'velarium')) {
          obj.visible = false;
        } else {
          obj.visible = true;
        }
      } else {
        // 'ruin' state (Present-day Colosseum + Stern 1806 & Valadier 1826 Buttresses!)
        if (kind === 'ruinOnly') {
          obj.visible = true;
        } else if (kind === 'outerFacade') {
          obj.visible = sector === 'north'; // ONLY the authentic 31 northern bays of the outer 4-tier facade survive!
        } else if (kind === 'caveaMarble' || kind === 'porticus' || kind === 'velarium' || kind === 'arenaEastHalf') {
          obj.visible = false; // Bare brick/tufa inner radial structure & exposed hypogeum!
        } else {
          obj.visible = true;
        }
      }
    });
  }

  public setTheme(theme: 'dark' | 'light') {
    this.opts.theme=theme;
    this.studio?.invalidate();
    const dark = theme === 'dark';
    this.scene.background = new THREE.Color(dark ? 0x0a0a0e : 0xf0f1f4);
    this.scene.fog = new THREE.Fog(dark ? 0x0a0a0e : 0xf0f1f4, 340, 820);
    (this.ground.material as THREE.MeshStandardMaterial).color.setHex(dark ? 0x222228 : 0xdadce2);
    this.hemi.intensity = dark ? 0.68 : 0.85;
  }

  public setRenderMode(mode: ColosseumRenderMode) {
    this.monochrome = mode === 'maqueta';
    this.studio?.invalidate();
    this.originalMatProps.forEach((orig, mat) => {
      if (mode === 'maqueta') {
        mat.map = null; mat.normalMap=null;
        mat.bumpMap = null;
        mat.roughnessMap = null;
        mat.color.setHex(0xebe9e4);
        mat.roughness = 0.86;
        mat.metalness = 0.0;
      } else {
        mat.map = orig.map; mat.normalMap=orig.normalMap;
        mat.bumpMap = orig.bumpMap;
        mat.roughnessMap = orig.roughnessMap;
        mat.color.setHex(orig.color);
        mat.roughness = orig.roughness;
        mat.metalness = orig.metalness;
      }
      mat.needsUpdate = true;
    });
    this.refreshHighlight();
  }

  public setLayerVisible(key: ColosseumLayerKey, visible: boolean) {
    if(this.layers[key].visible===visible&&this.layerVisibility[key]===visible)return;
    this.studio?.invalidate();
    this.layerVisibility[key] = visible;
    if (this.layers[key]) this.layers[key].visible = visible;
    if(key==='buttresses')for(const {obj,kind} of this.sectorObjects)if(kind==='ruinOnly')obj.visible=visible;
  }

  public setExploded(amount: number) {
    if(this.exploded===amount)return;
    this.studio?.invalidate();
    this.exploded = amount;
    // Vertical tectonic disassembly exposing every structural stratum from 12m foundation to 54m velarium!
    this.layers.velarium.position.y = amount * 34;
    this.layers.atticWall.position.y = amount * 22;
    this.layers.porticusColonnade.position.y = amount * 16;
    this.layers.facadeOrders.position.y = amount * 6;
    this.layers.caveaSeating.position.y = amount * 12;
    this.layers.arenaFloor.position.y = amount * 7;
    this.layers.hypogeum.position.y = -amount * 8;
    this.layers.foundation.position.y = -amount * 18;
    if (amount > 0.08 && !this.layerVisibility.foundation) {
      this.layers.foundation.visible = true;
    } else if (amount <= 0.08) {
      this.layers.foundation.visible = this.layerVisibility.foundation;
    }
  }

  public setExtrusion(amount: number) {
    if(this.extrusion===amount&&this.planDrawing.visible===(amount<.24))return;
    this.studio?.invalidate();
    this.extrusion = Math.max(0.015, Math.min(1, amount));
    this.root.scale.y = this.extrusion;
    this.planDrawing.visible = this.extrusion < 0.24;
  }

  private userDimsEnabled = true;

  public setPlanCut(enabled:boolean){
    if(this.planOn===enabled)return;
    this.planOn=enabled;
    this.updateCut();
  }

  public setSection(enabled: boolean) {
    if(this.sectionOn===enabled)return;
    this.sectionOn=enabled;
    this.updateCut();
  }

  private updateCut(){
    const enabled=this.sectionOn;
    this.studio?.invalidate();
    const planes = enabled ? [this.clipPlane] : this.planOn?[this.planPlane]:[];
    this.studio.setCut(planes.length>0);
    // Update deduplicated material set directly (fast, zero redundant shader recompiles!)
    const seen = new Set<THREE.Material>();
    this.root.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (!m) return;
      const mats = Array.isArray(m) ? m : [m];
      mats.forEach((mat) => {
        if (seen.has(mat)) return;
        seen.add(mat);
        mat.clippingPlanes = planes;
        mat.clipShadows = true;
        mat.needsUpdate = true;
      });
    });
    // Also clip ground plane cleanly on Z=0 so the 12m deep annular foundation raft is 100% visible!
    const gMat = this.ground.material as THREE.MeshStandardMaterial;
    gMat.clippingPlanes = planes;
    gMat.needsUpdate = true;
    // Automatically reveal the 12m deep concrete foundation during axial section cut!
    this.layers.foundation.visible = enabled || this.layerVisibility.foundation || this.exploded > 0.08;
  }

  public setSunHour(hour: number) {
    this.studio?.invalidate();
    const {dir}=solarPosition(hour);
    this.sun.color.set(0xffbf89).lerp(new THREE.Color(0xfff1de),dir.y);
    this.sun.intensity=1.93+2.53*dir.y;
    this.hemi.intensity=.52+.35*dir.y;
    this.sun.position.copy(dir).multiplyScalar(240).add(this.sun.target.position);
  }

  public setGridVisible(v: boolean) {
    this.studio?.invalidate();
    this.grid.visible = v;
  }

  public setDimensionsVisible(v: boolean) {
    this.studio?.invalidate();
    this.userDimsEnabled = v;
    this.dimsGroup.visible = v;
  }

  public select(id: string | null) {
    this.selected = id;
    this.refreshHighlight();
  }

  public setCameraPreset(preset: ColosseumCameraPreset) {
    const lenses: Record<string,number>={atriumDetail:71,axialVista:65,peristyleGarden:73,triclinium:65,
      eastFront:46,doricCorner:48,naosInterior:54,opisthodomosIonic:59,ordersDetail:43,interiorBowl:66,hypogeum:62,
      frigidarium:72,caldarium:69,natatio:63,palaestra:65,domeUp:72,naveAxis:62,galleryColonnade:60};
    this.fieldOfView=lenses[preset]??39;
    this.fitStudioLens();
    this.presetPlan = preset === 'plan2d';
    this.studio?.invalidate();
    // Automatically hide exterior floating dimension labels during intimate close-up presets!
    const hideDimsForCloseUp = preset === 'ordersDetail' || preset === 'interiorBowl' || preset === 'hypogeum';
    this.dimsGroup.visible = this.userDimsEnabled && !hideDimsForCloseUp;

    const presets: Record<ColosseumCameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
      orbit: { pos: [162, 86, -158], target: [0, 18, 0] },
      ordersDetail: { pos: [49, 2.1, 130], target: [6, 21.3, 73] },
      interiorBowl: { pos: [42, 17, -31], target: [-18, 18, 16] },
      hypogeum: { pos: [52, 26, -24], target: [2, -3.2, 0] },
      cutaway: { pos: [148, 76, -138], target: [4, 15, -4] },
      section: { pos: [0, 26, -225], target: [0, 14, 0] },
      plan2d: { pos: [0, 285, 0.1], target: [0, 0, 0] },
      elevation: { pos: [0, 25, 248], target: [0, 23, 0] },
    };
    const p = presets[preset];
    this.tween = {
      from: this.camera.position.clone(),
      to: new THREE.Vector3(...p.pos),
      tFrom: this.controls.target.clone(),
      tTo: new THREE.Vector3(...p.target),
      start: performance.now(),
      dur: 760,
    };
  }

  // ───────────────────────────── INTERACTION & SELECTION ─────────────────────────────
  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickElement(): string | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit=pickArchitecture(this.raycaster.ray,this.pickables,this.sectionOn,this.planOn);
    return hit&&COLOSSEUM_ELEMENTS[hit]?hit:null;
  }

  private onPointerMove = (e: PointerEvent) => {
    if(this.outdoor||e.buttons||this.tween||performance.now()-this.hitTime<120) return;
    this.hitTime=performance.now();
    this.updatePointer(e);
    const hit = this.pickElement();
    if (hit !== this.hovered) {
      this.hovered = hit;
      this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      this.refreshHighlight();
      this.opts.onHover(hit);
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    this.downPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent) => {
    if(this.outdoor)return;
    const dist = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
    if (dist > 6) return;
    this.updatePointer(e);
    const hit = this.pickElement();
    if (hit) {
      this.selected = hit;
      this.refreshHighlight();
      this.opts.onSelect(hit);
    }
  };

  private refreshHighlight() {
    this.studio?.redraw();
    this.elementMaterials.forEach((mats, id) => {
      const isSel = id === this.selected;
      const isHov = id === this.hovered && !isSel;
      mats.forEach((m) => {
        if (isSel) {
          m.emissive.copy(SELECT_COLOR);
          m.emissiveIntensity = 0.22;
        } else if (isHov) {
          m.emissive.copy(SELECT_COLOR);
          m.emissiveIntensity = 0.10;
        } else {
          m.emissive.setHex(0x000000);
          m.emissiveIntensity = 0;
        }
      });
    });
  }

  private fieldOfView=39;
  private fitStudioLens(){
    const w=this.fieldOfView<50?1.54:1.04;
    this.camera.fov=360/Math.PI*Math.atan(Math.tan(Math.PI*this.fieldOfView/360)*Math.max(1,w/this.camera.aspect));
    this.camera.updateProjectionMatrix();
  }

  private resize() {
    this.studio?.invalidate();
    if (this.disposed) return;
    const w = this.container.clientWidth || 800;
    const h = this.container.clientHeight || 600;
    this.camera.aspect = w / h;
    this.fitStudioLens();
    this.renderer.setSize(w, h);
    this.labelRenderer.setSize(w, h);
  }

  private loop = () => {
    if(document.hidden||this.renderer.domElement.closest('[inert]'))return;
    this.visit.tick();
    if (this.disposed) return;
    if (this.tween) {
      const f = Math.min(1, (performance.now() - this.tween.start) / this.tween.dur);
      const e = easeInOutCubic(f);
      this.camera.position.lerpVectors(this.tween.from, this.tween.to, e);
      this.controls.target.lerpVectors(this.tween.tFrom, this.tween.tTo, e);
      if (f >= 1) this.tween = null;
    }
    this.onFrame();
    if(this.controls.enabled)this.controls.update();
    this.studio.style(this.opts.theme,this.monochrome,this.outdoor&&!this.sectionOn && !this.presetPlan);
    if(!this.studio.render()) return;
    this.labelRenderer.render(this.scene, this.camera);
  };

  public async capture4K() {
    await this.mapsReady;
    if (this.disposed) throw new Error('Closed view');
    if(this.tween) {
      this.camera.position.copy(this.tween.to);
      this.controls.target.copy(this.tween.tTo);
      this.tween=null;
      this.controls.update();
    }
    const selected=this.selected, hovered=this.hovered;
    this.selected=this.hovered=null;
    this.refreshHighlight();
    return this.studio.capture([this.grid,this.dimsGroup]).finally(()=>{
      if(!this.disposed){ this.selected=selected; this.hovered=hovered; this.refreshHighlight(); }
    });
  }

  public dispose() {
    this.studio.dispose();
    this.disposed = true;
    this.visit.dispose();
    this.renderer.setAnimationLoop(null);
    this.resizeObs.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener('pointermove', this.onPointerMove);
    el.removeEventListener('pointerdown', this.onPointerDown);
    el.removeEventListener('pointerup', this.onPointerUp);
    this.controls.dispose();
    this.materialMaps.forEach(t=>t.dispose());
    this.textures.dispose();
    this.envRT.dispose();
    this.scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh || (o as THREE.InstancedMesh).isInstancedMesh) {
        (o as THREE.Mesh).geometry?.dispose();
        const mat = (o as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      }
    });
    this.renderer.dispose();
    el.remove();
    this.labelRenderer.domElement.remove();
  }
}
