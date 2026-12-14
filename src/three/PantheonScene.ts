import { Markers } from './inspection';
import { places, type Landmark } from './landmarks';
import { VisitControls } from './VisitControls';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { buildPantheonInterior } from './pantheonInterior';
import { buildPantheonPavement } from './pantheonPavement';
import { buildYard } from './centering';
import { solarPosition } from './solar';
import { batchPantheon } from './pantheonDetails';
import { PantheonOptics } from './pantheonOptics';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { AtticEraMode, PantheonCameraPreset, PantheonLayerKey } from '@/types/harq';
import { PANTHEON_ELEMENTS } from '@/data/pantheon';
import { createPantheonTextureLibrary, finishSurface, PantheonTextureLibrary, PBRTextureSet } from './pantheonTextures';
import {
  createAtticDrumGeometry,
  createCarvedCofferedDomeGeometry,
  createCarvedLowerDrumGeometry,
  createExteriorDomeAndStepRings,
  lowerDrumPlan,
  SURVEY,
} from './pantheonGeometry';
import { buildRotundaWall, buildBrickArches, getDomeSection } from './pantheonDome';

export type RenderMode = 'material' | 'maqueta';

export interface PantheonSceneOptions {
  theme: 'dark' | 'light';
  quality: 'ultra' | 'balanced';
  onReady?: () => void;
  onProgress?:(done:number,count:number)=>void;
  onSelect: (id: string | null) => void;
  onHover?: (id: string | null) => void;
}

const R_IN = SURVEY.rIn;
const R_OUT = SURVEY.rOut;
const H_ORD = SURVEY.hOrder;
const H_SPR = SURVEY.hSpringing;
const R_OC = SURVEY.rOculus;
const PODIUM = SURVEY.podiumH;

import { buildPantheonPortico, buildPantheonRoof, COL_X, ROW_Z } from './pantheonPortico';

const SELECT_COLOR = new THREE.Color(0xcbd5e1);

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export class PantheonScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private labelRenderer: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private downPos = { x: 0, y: 0 };
  private opts: PantheonSceneOptions;

  private textures: PantheonTextureLibrary;
  private sky?: THREE.DataTexture;
  private skyReady: Promise<void>;
  private reflection = new THREE.WebGLRenderTarget(1024, 576, {
    type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
  });
  private mirror = { value: this.reflection.texture };
  private mirrorIntensity = { value: 0 };
  private reflectCam = new THREE.PerspectiveCamera();
  private pending = true;
  private frame = 0;
  private schedule(){
    if(!this.frame && !this.disposed && this.ready)this.frame=requestAnimationFrame(this.loop);
  }
  private set dirty(value:boolean){this.pending=value;if(value)this.schedule()}
  private get dirty(){return this.pending}
  private readonly portalBounds=new Map<THREE.Object3D,THREE.Box3>();
  private shadowTime=0;

  private ready = false;
  private materialMode = true;
  private inside = false;
  private photo = false;
  private preset: PantheonCameraPreset = 'orbit';
  private lastPick = 0;
  private motionEnd = 0;
  private firstFrame = true;
  private interiorRequested = false;

  private root = new THREE.Group();
  private layers: Record<PantheonLayerKey, THREE.Group> = {} as Record<PantheonLayerKey, THREE.Group>;
  private pickables: THREE.Object3D[] = [];
  private elementMaterials = new Map<string, THREE.MeshStandardMaterial[]>();
  private originalMatProps = new Map<
    THREE.MeshStandardMaterial,
    { color: number; map: THREE.Texture | null; bumpMap: THREE.Texture | null; normalMap: THREE.Texture | null; roughnessMap: THREE.Texture | null; roughness: number; metalness: number }
  >();

  private atticHadrianicGroup = new THREE.Group();
  private atticBaroqueGroup = new THREE.Group();
  private foundationMesh!: THREE.Mesh;

  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private interiorOculusLight: THREE.PointLight;
  private interiorBounceLight: THREE.PointLight;
  private porticoFillLight: THREE.PointLight;
  private optics: PantheonOptics | null;
  private grid: THREE.Group;
  private planDrawing: THREE.Group;
  private planMass = new THREE.Group();
  private yard?: ReturnType<typeof buildYard>;
  private cutLimit = new THREE.Plane(new THREE.Vector3(0,-1,0),30.81);
  private assembly: number | null = null;
  private constructionPlane = new THREE.Plane(new THREE.Vector3(0,-1,0), 0);
  private growth=false;
  private walking=false;
  private sunHour=12.5;
  private dimsGroup = new THREE.Group();
  private pocheGroup = new THREE.Group();


  private clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  private returnPlane=new THREE.Plane(new THREE.Vector3(0,0,-1),0);
  private planPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.4);
  private planCut = false;
  private lensFov = 39;
  private sectionOn = false;
  private extrusion = 1;
  private hovered: string | null = null;
  private selected: string | null = null;
  private detail?:Landmark;
  private markers=new Markers();
  private home?:{position:THREE.Vector3;target:THREE.Vector3;section:boolean;walking:boolean;inside:boolean;lens:number;mode:boolean;min:number;max:number;polar:number};
  private tween: { startFov?:number; finalFov?:number; from: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; start: number; dur: number } | null = null;
  private resizeObs: ResizeObserver;
  private disposed = false;
  public readonly visit: VisitControls;

  constructor(container: HTMLElement, opts: PantheonSceneOptions) {
    this.container = container;
    this.opts = opts;

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 600;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.localClippingEnabled = true;
    this.optics = this.renderer.extensions.has('EXT_color_buffer_float') ?
      new PantheonOptics(opts.quality === 'ultra') : null;
    container.appendChild(this.renderer.domElement);

    this.skyReady = new RGBELoader().loadAsync('assets/pantheon/kloofendal_48d_partly_cloudy_puresky.hdr')
      .then(sky => {
        if (this.disposed) { sky.dispose(); return; }
        sky.mapping = THREE.EquirectangularReflectionMapping;
        this.sky = sky;
        this.scene.environment = sky;
        this.scene.environmentIntensity = .38;
        this.setTheme(this.opts.theme);
      }).catch(e => console.warn('Pantheon HDR', e));

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(w, h);
    Object.assign(this.labelRenderer.domElement.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none' });
    container.appendChild(this.labelRenderer.domElement);

    this.camera = new THREE.PerspectiveCamera(39, w / h, .08, 650);
    this.camera.position.set(63, 37, 100);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 17.6, 9);
    this.controls.addEventListener('change', this.invalidate);
    this.controls.addEventListener('start', this.cancelTween);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 300;
    this.controls.maxPolarAngle = Math.PI * 0.495;

    // ─── LIGHTING RIG (Exterior Sun + Realistic Interior Indirect Bounce + Portico Fill) ───
    this.hemi = new THREE.HemisphereLight(0xeef2f8, 0x4b433b, 0.65);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff8ee, 2.7);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -48; sc.right = 48; sc.top = 53; sc.bottom = -48; sc.near = 70; sc.far = 245;
    this.sun.shadow.mapSize.set(opts.quality === 'ultra' ? 4096 : 2048, opts.quality === 'ultra' ? 4096 : 2048);
    this.sun.shadow.bias = -0.000108;
    this.sun.shadow.normalBias = 0.026;
    this.scene.add(this.sun, this.sun.target);
    this.sun.target.position.set(0, 0, 12);

    // Interior Zenithal Sky Light (physically calibrated for crisp chiaroscuro without overexposure!)
    this.interiorOculusLight = new THREE.PointLight(0xeef4ff, 78, 72, 1.35);
    this.interiorOculusLight.position.set(0, 36.5, 0);
    this.scene.add(this.interiorOculusLight);

    // Interior Marble Floor Bounce Light (subtle warm-neutral diffuse fill on lower order & aediculae)
    this.interiorBounceLight = new THREE.PointLight(0xfff1dc, 48, 58, 1.45);
    this.interiorBounceLight.position.set(0, 8.2, 0);
    this.scene.add(this.interiorBounceLight);

    const sanctuary = new THREE.PointLight(0xffcc88, 42, 12, 1.55);
    sanctuary.position.set(-1.9, 6.7, -19.3);
    const altar = new THREE.PointLight(0xffe6bb, 14, 6, 1.72);
    altar.position.set(1.3, 5.2, -23.6);
    this.scene.add(sanctuary, altar);

    // Soft Portico Under-Ceiling Fill
    this.porticoFillLight = new THREE.PointLight(0xffebcc, 84, 36, 1.42);
    this.porticoFillLight.position.set(-3, 10.5, 51);
    this.scene.add(this.porticoFillLight);

    this.textures = createPantheonTextureLibrary((done,n)=>{if(!this.disposed)opts.onProgress?.(done,n)});
    Promise.all([this.skyReady, this.textures.ready]).then(async () => {
      if (!this.disposed) await this.preparePrograms().catch(error=>console.warn('Pantheon shader warmup',error));
      if (!this.disposed) {
        this.ready = true;
        this.motionEnd = performance.now() + 180;
        this.relight();
      }
    });

    this.grid = this.buildGrid();
    this.scene.add(this.grid);

    this.scene.add(this.root);
    this.buildAllLayers();

    const separate = new Set<THREE.Object3D>([this.atticHadrianicGroup, this.atticBaroqueGroup, this.foundationMesh]);
    Object.values(this.layers).forEach(layer => batchPantheon(layer, separate));
    batchPantheon(this.atticHadrianicGroup, new Set());
    batchPantheon(this.atticBaroqueGroup, new Set());
    this.pickables = [];
    this.root.traverse(o => {
      if (o instanceof THREE.Mesh && o.userData.elementId) this.pickables.push(o);
    });

    this.planDrawing = this.buildPlanDrawing();
    this.scene.add(this.planDrawing);
    const fill = new THREE.MeshBasicMaterial({ color:0x967353, side:THREE.DoubleSide });
    const plan = new THREE.ShapeGeometry(lowerDrumPlan()).rotateX(-Math.PI/2);
    this.planMass.add(new THREE.Mesh(plan, fill));
    const shaft = new THREE.CircleGeometry(.74, 48).rotateX(-Math.PI/2);
    ROW_Z.forEach((z,i) => {
      for (const x of i===0 ? COL_X : [COL_X[0],COL_X[2],COL_X[5],COL_X[7]]) {
        const disc = new THREE.Mesh(shaft,fill);
        disc.position.set(x,0,z);
        this.planMass.add(disc);
      }
    });
    this.scene.add(this.planMass);

    this.buildStratifiedSectionPoche();
    this.pocheGroup.visible = false;
    this.scene.add(this.pocheGroup);

    this.buildDimensions();
    this.scene.add(this.dimsGroup);

    this.setTheme(opts.theme);
    this.setSunHour(12.5);
    this.setDimensionsVisible(false);
    this.setGridVisible(false);
    this.setExtrusion(1);
    this.setAtticEra('baroque18');
    this.setLayerVisible('analyticSphere', false);
    this.setCameraPreset('orbit');
    this.camera.position.copy(this.tween!.to);
    this.controls.target.copy(this.tween!.tTo);
    this.tween = null;
    this.controls.update();

    // Events
    const el = this.renderer.domElement;
    if(opts.onHover)el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointerup', this.onPointerUp);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);

    this.visit = new VisitControls(this.renderer,this.camera,this.controls,45,this.invalidate, true);
    this.schedule();
  }

  // ───────────────────────────── PBR MATERIAL FACTORY ─────────────────────────────
  private pbrMat(
    elementId: string,
    texSet: PBRTextureSet | null,
    opts: {
      color?: number;
      roughness?: number;
      metalness?: number;
      bumpScale?: number;
      side?: THREE.Side;
      map?: THREE.Texture;
    } = {},
  ): THREE.MeshStandardMaterial {
    const color = opts.color ?? 0xffffff;
    const roughness = opts.roughness ?? 0.65;
    const metalness = opts.metalness ?? 0.0;
    const map = opts.map ?? texSet?.map ?? null;
    const normalMap = texSet?.normalMap ?? null;
    const bumpMap = normalMap ? null : texSet?.bumpMap ?? null;
    const roughnessMap = texSet?.roughnessMap ?? null;

    const m = new THREE.MeshStandardMaterial({
      color,
      map,
      bumpMap,
      normalMap,
      normalScale: new THREE.Vector2(.36,.36),
      bumpScale: opts.bumpScale ?? 0.08,
      roughnessMap,
      roughness,
      metalness,
      side: opts.side ?? THREE.DoubleSide,
    });

    const list = this.elementMaterials.get(elementId) ?? [];
    if (texSet) {
      const mirror = elementId === 'floor';
      finishSurface(m, texSet, this.textures, mirror ? this.mirror : undefined, mirror ? this.mirrorIntensity : undefined);
    }
    list.push(m);
    this.elementMaterials.set(elementId, list);
    this.originalMatProps.set(m, { color, map, bumpMap, normalMap, roughnessMap, roughness, metalness });
    return m;
  }

  private tag<T extends THREE.Object3D>(obj: T, elementId: string, cast = true, receive = true): T {
    obj.traverse((o) => {
      o.userData.elementId = elementId;
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = cast;
        o.receiveShadow = receive;
      }
    });
    this.pickables.push(obj);
    return obj;
  }

  // ───────────────────────────── BUILD ALL LAYERS ─────────────────────────────
  private buildAllLayers() {
    const keys: PantheonLayerKey[] = [
      'roofTiles',
      'roofBattens',
      'roofTrusses',
      'porticoOrder',
      'drumWalls',
      'interiorOrder',
      'relievingArches',
      'domeShell',
      'domeCoffers',
      'floorPlan',
      'analyticSphere',
    ];
    keys.forEach((k) => {
      const g = new THREE.Group();
      g.name = k;
      this.layers[k] = g;
      this.root.add(g);
    });

    this.buildDrumAndFoundation();
    this.buildInteriorOrderAndAttic();
    this.buildThreeTierRelievingArches();
    this.buildDomeAndCarvedCoffers();
    this.buildFloorAndSphere();
    this.buildPorticoAndIntermediateBlock();
    this.buildDetailedPorticoRoof();
  }

  // ─── 1. CARVED ROTUNDA DRUM, EXTERIOR CORNICES & ANNULAR FOUNDATION ───
  private buildDrumAndFoundation() {
    const L = this.layers.drumWalls;
    const brickMat = this.pbrMat('drum', this.textures.opusTestaceum, { roughness: 0.94, bumpScale: 0.026 });
    const travMat = this.pbrMat('drum', this.textures.travertine, { roughness: 0.83, bumpScale: 0.016, color: 0xd7c6af });
    brickMat.vertexColors = travMat.vertexColors = true;

    const lower = createCarvedLowerDrumGeometry();
    const upper = createAtticDrumGeometry();
    const { facade, cornices } = buildRotundaWall(SURVEY, lower, upper);
    for (const geo of [lower, upper, facade]) L.add(this.tag(new THREE.Mesh(geo, brickMat), 'drum'));
    L.add(this.tag(new THREE.Mesh(cornices, travMat), 'drum'));

    // Annular Concrete Foundation Ring (7.3 m wide × 4.5 m deep below y=0, shown in Section Cut / Foundation study)
    const foundShape = new THREE.Shape();
    foundShape.absarc(0, 0, R_OUT + 0.55, 0, Math.PI * 2, false);
    const foundHole = new THREE.Path();
    foundHole.absarc(0, 0, R_OUT + 0.55 - SURVEY.foundationW, 0, Math.PI * 2, true);
    foundShape.holes.push(foundHole);
    const foundGeo = new THREE.ExtrudeGeometry(foundShape, { depth: SURVEY.foundationD, bevelEnabled: false, curveSegments: 96 });
    foundGeo.rotateX(-Math.PI / 2);
    foundGeo.translate(0, -SURVEY.foundationD, 0);
    const foundMat = this.pbrMat('foundation', this.textures.travertine, { color: 0x9b9286, roughness: 0.94 });
    this.foundationMesh = new THREE.Mesh(foundGeo, foundMat);
    // Bearing surface beneath the intermediate block and the pronaos.
    // Curve the back edge along the drum foundation rather than overlapping.
    const porch = new THREE.Shape();
    const footRadius=R_OUT+.55;
    porch.moveTo(-17.18, -48.25);
    porch.lineTo(17.18, -48.25);
    for(let i=0;i<=80;i++){
      const x=17.18*(1-i/40);
      porch.lineTo(x,-Math.sqrt(footRadius**2-x*x));
    }
    porch.closePath();
    const strip=new THREE.ExtrudeGeometry(porch,{depth:2.527,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,-2.53,0);
    this.foundationMesh.add(new THREE.Mesh(strip,foundMat));
    const base=new THREE.CylinderGeometry(21.1,21.1,.42,128).translate(0,-.214,0);
    const bearing=new THREE.Mesh(base,foundMat);
    bearing.name='levelling';this.foundationMesh.add(bearing);
    this.foundationMesh.visible = false; // Automatically revealed in Section Cut mode!
    L.add(this.tag(this.foundationMesh, 'drum'));
  }

  // ─── 2. TRUE INTERIOR ORDER: 7 EXEDRAE, FLUTED COLUMNS, 8 AEDICULAE & DUAL-ERA ATTIC ───
  private buildInteriorOrderAndAttic() {
    this.atticHadrianicGroup.name = 'atticHadrianic';
    this.atticBaroqueGroup.name = 'atticBaroque';
    buildPantheonInterior(this.layers.interiorOrder, this.atticHadrianicGroup, this.atticBaroqueGroup,
      this.textures, this.pbrMat.bind(this), this.tag.bind(this));
  }

  // ─── 3. TRUE 3-TIER STRUCTURAL BRICK RELIEVING ARCHES (PENETRATING THE 6.2M WALL!) ───
  private buildThreeTierRelievingArches() {
    const mat = this.pbrMat('arches', this.textures.erodedBrick, {
      color: 0xe7d2c2, roughness: 0.95, bumpScale: 0.025,
    });
    mat.vertexColors = true;
    const arches = new THREE.Mesh(buildBrickArches(SURVEY), mat);
    this.layers.relievingArches.add(this.tag(arches, 'arches'));
  }

  private buildDomeAndCarvedCoffers() {
    const shell = this.layers.domeShell;
    const stucco = this.pbrMat('dome', this.textures.concreteStucco, { roughness: 0.94, bumpScale: 0.024 });
    const coffer = this.pbrMat('coffers', this.textures.concreteStucco, { roughness: 0.94, bumpScale: 0.024 });
    const stone = this.pbrMat('steps', this.textures.travertine, { color: 0xbeb3a4, roughness: 0.9, bumpScale: 0.018 });
    const brick = this.pbrMat('steps', this.textures.erodedBrick, { roughness: 0.94, bumpScale: 0.022 });
    const lead = this.pbrMat('dome', this.textures.leadRoof, { roughness: 0.88, metalness: 0.27, bumpScale: 0.02 });
    const bronze = this.pbrMat('oculus', this.textures.bronzeAged, { roughness: 0.41, metalness: 0.67, bumpScale: 0.009 });
    const liner = this.pbrMat('oculus', this.textures.opusTestaceum, { roughness: 0.9, bumpScale: 0.018 });
    for (const m of [stucco, coffer, stone, brick, lead, bronze, liner]) m.vertexColors = true;

    const { ribsAndCrownGeo, cofferStepsGeo } = createCarvedCofferedDomeGeometry();
    shell.add(this.tag(new THREE.Mesh(ribsAndCrownGeo, stucco), 'dome'));
    this.layers.domeCoffers.add(this.tag(new THREE.Mesh(cofferStepsGeo, coffer), 'coffers'));

    const roof = createExteriorDomeAndStepRings();
    shell.add(
      this.tag(new THREE.Mesh(roof.stepRingsGeo, stone), 'steps'),
      this.tag(new THREE.Mesh(roof.risersGeo, brick), 'steps'),
      this.tag(new THREE.Mesh(roof.leadSaucerGeo, lead), 'dome'),
      this.tag(new THREE.Mesh(roof.oculusMetalGeo, bronze), 'oculus'),
      this.tag(new THREE.Mesh(roof.oculusRevealGeo, liner), 'oculus'),
    );
  }

  // ─── 5. OPUS SECTILE PAVEMENT & INSCRIBED SPHERE ───
  private buildFloorAndSphere() {
    buildPantheonPavement(this.layers.floorPlan, this.textures, this.pbrMat.bind(this), this.tag.bind(this));

    // Analytic Inscribed 43.30 m Sphere (Ø = H)
    const sph = new THREE.Mesh(
      new THREE.SphereGeometry(R_IN - 0.08, 48, 28),
      new THREE.MeshBasicMaterial({ color: 0xe6bf7d, wireframe: true, transparent: true, opacity: 0.32 }),
    );
    sph.position.y = H_SPR;
    sph.userData.elementId = 'sphere';
    this.pickables.push(sph);
    this.layers.analyticSphere.add(sph);
  }

  // ─── 6. OCTASTYLE PORTICO, SCULPTED CORINTHIAN CAPITALS, INTERMEDIATE BLOCK & BRONZE PORTAL ───
  private buildPorticoAndIntermediateBlock() {
    buildPantheonPortico(this.layers, this.textures, this.pbrMat.bind(this), this.tag.bind(this));
  }

  private buildDetailedPorticoRoof() {
    buildPantheonRoof(this.layers, this.textures, this.pbrMat.bind(this), this.tag.bind(this));
  }

  // ─── 8. STRATIFIED AXIAL SECTION POCHÉ (LYNNE LANCASTER'S 6 CONCRETE STRATA!) ───
  private buildStratifiedSectionPoche() {
    const stratMat = new THREE.MeshBasicMaterial({
      color: 0xc89268,
      map:this.textures.travertine.map,
      side: THREE.DoubleSide,
    });

    const rim = new THREE.LineBasicMaterial({color:0xffd0a4,transparent:true,opacity:.71});
    const addStratifiedPolygon = (pts: [number, number][], turn=false) => {
      // pts are [worldZ, worldY] on the axial section cut x = 0
      const sh = new THREE.Shape();
      pts.forEach(([z, y], i) => (i === 0 ? sh.moveTo(z, y) : sh.lineTo(z, y)));
      sh.closePath();
      const geo = new THREE.ShapeGeometry(sh);
      // Map UV.y strictly to world elevation [-4.5 .. 44.5] so all 6 strata align across every wall!
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const wz = pos.getX(i);
        const wy = pos.getY(i);
        uv.setXY(i, wz / 2.45, wy / 2.45);
      }
      uv.needsUpdate = true;
      const mesh = new THREE.Mesh(geo, stratMat);
      mesh.rotation.y = -Math.PI / 2; // maps shape (x=worldZ, y=worldY) -> world (0, worldY, worldZ)
      mesh.position.x = -0.025;
      if(turn){ mesh.rotation.y=Math.PI; mesh.position.set(0,0,-.018); }
      const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map(([x,y])=>new THREE.Vector3(x,y,turn?-.037:-.045))),rim);
      mesh.add(line);
      this.pocheGroup.add(mesh);
    };

    const outerFoot = R_OUT + 0.55;
    const innerFoot = outerFoot - SURVEY.foundationW;
    const depth = SURVEY.foundationD;

    // Follow the conch of the apse and cut the central coffer of each row.
    // The second radial face cuts the lateral exedra, not the high altar.
    addStratifiedPolygon([[-outerFoot,-depth],[-innerFoot,-depth],[-innerFoot,0],
      [-24.98,0],[-24.98,H_ORD],[-R_IN,H_ORD],[-R_IN,H_SPR],
      ...getDomeSection(SURVEY,-1),[-R_OUT,0],[-outerFoot,0]],true);
    addStratifiedPolygon([[innerFoot, -depth], [outerFoot, -depth], [outerFoot, 0], [innerFoot, 0]]);

    addStratifiedPolygon([[0,-.424],[innerFoot,-.424],[innerFoot,0],[0,0]]);
    addStratifiedPolygon([[0,-.424],[-innerFoot,-.424],[-innerFoot,0],[0,0]],true);

    // Keep the passage open all the way through to the bronze doors.
    addStratifiedPolygon([
      [R_IN, 16.35], [R_IN, H_SPR], ...getDomeSection(SURVEY, 1),
      [R_OUT, 28.9], [31.50, 28.9], [31.50, 12.70], [R_OUT, 12.70], [R_OUT, 16.35],
    ]);
    addStratifiedPolygon([[outerFoot,-2.53],[48.25,-2.53],[48.25,0],[outerFoot,0]]);
  }

  // ───────────────────────────── CAD HELPERS (GRID, 2D PLAN, OCULUS BEAM, DIMENSIONS) ─────────────────────────────
  private buildGrid() {
    const g = new THREE.Group();
    const fine = new THREE.GridHelper(170, 170, 0x000000, 0x000000);
    (fine.material as THREE.LineBasicMaterial).transparent = true;
    (fine.material as THREE.LineBasicMaterial).opacity = 0.045;
    const major = new THREE.GridHelper(170, 34, 0x000000, 0x000000);
    (major.material as THREE.LineBasicMaterial).transparent = true;
    (major.material as THREE.LineBasicMaterial).opacity = 0.11;
    fine.position.y = major.position.y = -.09;
    g.add(fine, major);

    const axMat = new THREE.LineDashedMaterial({ color: 0x94a3b8, dashSize: 1.4, gapSize: 0.9, transparent: true, opacity: 0.45 });
    const ax1 = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-80, 0.02, 0), new THREE.Vector3(80, 0.02, 0)]), axMat);
    const ax2 = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.02, -80), new THREE.Vector3(0, 0.02, 80)]), axMat);
    ax1.computeLineDistances();
    ax2.computeLineDistances();
    ax1.position.y = ax2.position.y = -.105;
    g.add(ax1, ax2);
    return g;
  }

  private buildPlanDrawing() {
    const g = new THREE.Group();
    const mat = new THREE.LineBasicMaterial({ color: 0x111111 });
    const y = 0.08;
    const circle = (r: number, cx = 0, cz = 0, n = 128) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        pts.push(new THREE.Vector3(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r));
      }
      return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
    };
    const rect = (x0: number, z0: number, x1: number, z1: number) =>
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x0, y, z0),
          new THREE.Vector3(x1, y, z0),
          new THREE.Vector3(x1, y, z1),
          new THREE.Vector3(x0, y, z1),
          new THREE.Vector3(x0, y, z0),
        ]),
        mat,
      );
    g.add(circle(R_IN), circle(R_OUT), circle(R_OC, 0, 0, 64));
    g.add(rect(-17.1, 22, 17.1, 31.5), rect(-17.1, 31.5, 17.1, 48.15));
    COL_X.forEach((x) => g.add(circle(0.74, x, ROW_Z[0], 24)));
    [ROW_Z[1], ROW_Z[2]].forEach((z) => [COL_X[0], COL_X[2], COL_X[5], COL_X[7]].forEach((x) => g.add(circle(0.74, x, z, 24))));
    return g;
  }

  // Dimension annotations stay outside the WebGL export.

  private label(text: string, pos: THREE.Vector3) {
    const div = document.createElement('div');
    div.className = 'harq-dim-label';
    div.textContent = text;
    const obj = new CSS2DObject(div);
    obj.position.copy(pos);
    return obj;
  }

  private dimLine(a: THREE.Vector3, b: THREE.Vector3, text: string, labelOffset = new THREE.Vector3()) {
    const mat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.72, depthTest: false });
    const dir = b.clone().sub(a).normalize();
    const perp = new THREE.Vector3(-dir.y, dir.x, 0).multiplyScalar(0.8);
    if (Math.abs(dir.y) < 0.01 && Math.abs(dir.x) < 0.01) perp.set(0.8, 0, 0);
    const pts = [a, b, a.clone().add(perp), a.clone().sub(perp), b.clone().add(perp), b.clone().sub(perp)];
    const seg = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mat);
    seg.renderOrder = 10;
    this.dimsGroup.add(seg);
    this.dimsGroup.add(this.label(text, a.clone().add(b).multiplyScalar(0.5).add(labelOffset)));
  }

  private buildDimensions() {
    this.dimLine(new THREE.Vector3(-R_IN, 49, 0), new THREE.Vector3(R_IN, 49, 0), 'Ø int. 43,30 m', new THREE.Vector3(0, 1.4, 0));
    this.dimLine(new THREE.Vector3(-33.5, 0, 0), new THREE.Vector3(-33.5, 2 * R_IN, 0), 'H 43,30 m', new THREE.Vector3(-1.8, 0, 0));
    this.dimLine(new THREE.Vector3(-R_OC, 46.6, 0), new THREE.Vector3(R_OC, 46.6, 0), 'Óculo Ø 8,90 m', new THREE.Vector3(0, 1.3, 0));
    this.dimLine(new THREE.Vector3(19.6, PODIUM + SURVEY.colBaseH, ROW_Z[0]), new THREE.Vector3(19.6, PODIUM + SURVEY.colBaseH + SURVEY.colShaftH, ROW_Z[0]), 'Fuste 11,70 m', new THREE.Vector3(2.5, 0, 0));
    this.dimLine(new THREE.Vector3(-17.1, 0, 51.8), new THREE.Vector3(17.1, 0, 51.8), 'Pórtico 34,20 m', new THREE.Vector3(0, 1.2, 0));
  }

  // ───────────────────────────── INTERACTION & SELECTION ─────────────────────────────
  private pick(ev: PointerEvent): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const visiblePickables = this.pickables.filter((o) => {
      let p: THREE.Object3D | null = o;
      while (p) {
        if (!p.visible) return false;
        p = p.parent;
      }
      return true;
    });
    const hits = this.raycaster.intersectObjects(visiblePickables, false);
    for (const h of hits) {
      if (this.sectionOn && this.clipPlane.distanceToPoint(h.point) < 0 && this.returnPlane.distanceToPoint(h.point)<0) continue;
      if (this.planCut && this.planPlane.distanceToPoint(h.point) < 0) continue;
      const id = h.object.userData.elementId as string | undefined;
      if (id) return id;
    }
    return null;
  }

  private onPointerMove = (ev: PointerEvent) => {
    if (this.walking || this.assembly !== null || ev.buttons !== 0 || this.tween || performance.now() - this.lastPick < 90) return;
    this.lastPick = performance.now();
    const id = this.pick(ev);
    if (id !== this.hovered) {
      this.hovered = id;
      this.renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
      this.refreshHighlights();
      this.opts.onHover?.(id);
    }
  };

  private onPointerDown = (ev: PointerEvent) => {
    this.downPos = { x: ev.clientX, y: ev.clientY };
  };

  private onPointerUp = (ev: PointerEvent) => {
    if (this.walking || this.detail || this.inside || this.assembly !== null) return;
    if (Math.hypot(ev.clientX - this.downPos.x, ev.clientY - this.downPos.y) > 5) return;
    const id = this.pick(ev);
    this.select(id);
    this.opts.onSelect(id);
  };

  public select(id: string | null) {
    this.selected = id;
    this.refreshHighlights();
  }

  private refreshHighlights() {
    this.dirty = true;
    this.elementMaterials.forEach((mats, id) => {
      const intensity = this.photo ? 0 : id === this.selected ? 0.041 : id === this.hovered ? 0.005 : 0;
      mats.forEach((m) => {
        if (!m.userData.emission) m.userData.emission = m.emissive.clone().multiplyScalar(m.emissiveIntensity);
        m.emissive.copy(SELECT_COLOR).multiplyScalar(intensity).add(m.userData.emission);
        m.emissiveIntensity = 1;
      });
    });
  }

  // ───────────────────────────── PUBLIC STUDIO API ─────────────────────────────
  public setLayerVisible(layer: PantheonLayerKey, visible: boolean) {
    this.layers[layer].visible = visible;
    this.relight();
  }

  public setAtticEra(mode: AtticEraMode) {
    this.atticHadrianicGroup.visible = mode === 'hadrianic';
    this.atticBaroqueGroup.visible = mode === 'baroque18';
    this.relight();
  }

  public presentHistory(){
    this.present('orbit');
    const eye=new THREE.Vector3(54,48,114);
    const target=new THREE.Vector3(1,16.3,12);
    this.lensFov=36;
    this.fitLens();
    if(this.tween){
      this.tween.to.copy(eye);
      this.tween.tTo.copy(target);
    }else{
      this.camera.position.copy(eye);
      this.controls.target.copy(target);
      this.controls.update();
    }
  }

  public presentLayers(){
    this.present('orbit');
    const height=21+this.layers.domeShell.position.y*.5;
    const eye=new THREE.Vector3(84,86+height-21,116);
    const target=new THREE.Vector3(0,height,7);
    this.lensFov=39;
    this.fitLens();
    if(this.tween){
      this.tween.to.copy(eye);
      this.tween.tTo.copy(target);
    }else{
      this.camera.position.copy(eye);this.controls.target.copy(target);
      this.controls.update();
    }
    this.relight();
  }

  public setExploded(v: number) {
    const shift=(v*24-this.layers.domeShell.position.y)*.5;
    if(shift){
      if(this.tween){this.tween.to.y+=shift;this.tween.tTo.y+=shift}
      else {this.camera.position.y+=shift;this.controls.target.y+=shift}
    }
    const offsets: Partial<Record<PantheonLayerKey, number>> = {
      roofTiles: 16,
      roofBattens: 10.5,
      roofTrusses: 5.2,
      domeShell: 24,
      domeCoffers: 12,
      relievingArches: 3.5,
    };
    (Object.keys(offsets) as PantheonLayerKey[]).forEach((k) => {
      this.layers[k].position.y = (offsets[k] ?? 0) * v;
    });
    this.relight();
  }

  public setExtrusion(v: number) {
    this.extrusion = v;
    this.root.scale.y = Math.max(0.002, v);
    this.pocheGroup.scale.y = this.root.scale.y;
    this.planDrawing.visible = v < 0.995;
    this.planPlane.constant = this.root.scale.y * 1.42;
    this.planMass.position.y = this.planPlane.constant + .001;
    if (this.planCut !== (v < .2)) {
      this.planCut = v < .2;
      this.updateClipping();
    }
    this.updateGuides();
    this.relight();
  }

  public setSection(on: boolean) {
    if (this.sectionOn === on) return;
    this.sectionOn = on;
    this.updateClipping();
    this.pocheGroup.visible = on;
    this.foundationMesh.visible = on;

    this.setTheme(this.opts.theme);
    this.relight();
  }

  private updateClipping() {
    const cuts: THREE.Plane[] = [];
    if (this.sectionOn) cuts.push(this.clipPlane,this.returnPlane);
    if (this.planCut) cuts.push(this.planPlane);
    const step=this.assembly;
    const rising=step===1||step===2?['drum','block','arches']:
      step===9?['columns','capitals','entablature','pediment']:[];
    this.elementMaterials.forEach((mats,id)=>mats.forEach(m=>{
      m.clippingPlanes = rising.includes(id)?[this.constructionPlane]:cuts;
      m.clipIntersection=this.sectionOn;
      m.clipShadows = m.clippingPlanes.length>0;
    }));
  }

  public setSunHour(hour: number) {
    this.sunHour=hour;
    const {dir,elevation}=solarPosition(hour);
    const daylight=Math.sin(elevation);
    const studio=!this.inside;
    const light=studio ? new THREE.Vector3(1.37+dir.x*1.54,.22+.48*dir.y,.68+.56*dir.z).normalize():dir;
    if(this.detail?.name==='Puertas de bronce'){
      this.porticoFillLight.position.set(-1.6,6.2,36.1);
      this.porticoFillLight.intensity=131;
    }else{
      this.porticoFillLight.position.set(-3,10.5,51);
      this.porticoFillLight.intensity=48;
    }
    this.sun.position.copy(light).multiplyScalar(160).add(this.sun.target.position);
    this.sun.intensity=studio ? 2.55+daylight*1.3 : 3.2+4.4*daylight;
    this.sun.color.set(0xffb779).lerp(new THREE.Color(studio?0xffdcae:0xfff5df),daylight);
    this.interiorOculusLight.intensity = 45 + 61*daylight;
    this.interiorBounceLight.intensity = 30 + 39*daylight;
    this.interiorBounceLight.position.set(-dir.x * 17, 6.8, -dir.z * 17);
    this.relight();
  }

  public setRenderMode(mode: RenderMode) {
    if(this.materialMode===(mode==='material'))return;
    this.materialMode = mode === 'material';
    this.elementMaterials.forEach((mats) =>
      mats.forEach((m) => {
        const orig = this.originalMatProps.get(m);
        if (!orig) return;
        if (orig.map === this.textures.friezeInscription) m.visible = this.materialMode;
        if (mode === 'maqueta') {
          m.map = null;
          m.bumpMap = null;
          m.normalMap = null;
          m.roughnessMap = null;
          m.color.set(0xf0efec);
          m.roughness = 0.85;
          m.metalness = 0.02;
        } else {
          m.map = orig.map;
          m.bumpMap = orig.bumpMap;
          m.normalMap = orig.normalMap;
          m.roughnessMap = orig.roughnessMap;
          m.color.set(orig.color);
          m.roughness = orig.roughness;
          m.metalness = orig.metalness;
        }
        m.needsUpdate = true;
      }),
    );
    this.setTheme(this.opts.theme);
    this.relight();
  }

  public setTheme(theme: 'dark' | 'light') {
    this.opts.theme = theme;
    const bg = theme === 'dark' ? 0x0b0b0e : 0xe9ebef;
    this.scene.background = null;
    this.renderer.setClearColor(bg,0);
    this.grid.children.forEach((c) => {
      if ((c as THREE.LineSegments).material) {
        const m = (c as THREE.LineSegments).material as THREE.LineBasicMaterial;
        if (!(m instanceof THREE.LineDashedMaterial)) m.color.set(theme === 'dark' ? 0xffffff : 0x000000);
      }
    });
    this.planDrawing.children.forEach((c) => ((c as THREE.Line).material as THREE.LineBasicMaterial).color.set(theme === 'dark' ? 0xe8e8ea : 0x111111));
    this.hemi.intensity = this.materialMode ? .52 : .88;
    this.dirty = true;
  }

  public setGridVisible(v: boolean) {
    this.grid.userData.enabled = v;
    this.updateGuides();
  }

  public setDimensionsVisible(v: boolean) {
    this.dimsGroup.userData.enabled = v;
    this.updateGuides();
  }

  private updateGuides() {
    const guides = !this.photo && !this.inside && !['facade', 'porticoDetail'].includes(this.preset);
    this.grid.visible = this.grid.userData.enabled !== false && guides;
    this.dimsGroup.visible = this.dimsGroup.userData.enabled !== false && guides && this.extrusion > .98 &&
      !['facade', 'porticoDetail'].includes(this.preset);
    this.labelRenderer.domElement.hidden=!this.dimsGroup.visible;
    this.dirty = true;
  }

  public setCameraPreset(preset: PantheonCameraPreset) {
    const presets: Record<PantheonCameraPreset, [THREE.Vector3, THREE.Vector3, number, number, number, number]> = {
      orbit: [new THREE.Vector3(45, 10.1, 107), new THREE.Vector3(.2, 17.9, 12), 4, 300, Math.PI * 0.525, 34],
      // Calibrated against the four shafts, four pilasters, tomb and
      // sculpture in REAL 1. Keep verticals parallel with a lens shift.
      chapels: [new THREE.Vector3(-5.94,1.425,-6.33),new THREE.Vector3(-19.655,1.425,8.225),.4,38,Math.PI*.98,58.28],
      conch: [new THREE.Vector3(5,2.2,-6.85),new THREE.Vector3(0,13.1,-21.6),.5,35,Math.PI*.98,36],
      interior: [new THREE.Vector3(0, 1.62, 19.25), new THREE.Vector3(0, 6.27, -15.5), .5, 48, Math.PI * .99, 68],
      domeUp: [new THREE.Vector3(0, 1.9, 1.5), new THREE.Vector3(0, 40, -.25), .5, 45, Math.PI * .999, 94],
      pavement: [new THREE.Vector3(1.7, 4.4, 11.5), new THREE.Vector3(-.25, .48, -.82), .4, 36, Math.PI * .99, 65],
      annunciation:[new THREE.Vector3(11.9,2.4,11.9),new THREE.Vector3(17,4.35,17),.25,32,Math.PI*.995,48],
      clemenza:[new THREE.Vector3(11.9,2.4,-11.9),new THREE.Vector3(17,4.35,-17),.25,32,Math.PI*.995,48],
      altar:[new THREE.Vector3(0,2.8,-10),new THREE.Vector3(0,7,-24),.4,32,Math.PI*.995,62],
      agnes:[new THREE.Vector3(-14.65,2.72,6.1),new THREE.Vector3(-19,4.61,7.87),.25,32,Math.PI*.995,52],
      anne:[new THREE.Vector3(14.65,2.72,-6.1),new THREE.Vector3(19,4.61,-7.87),.25,32,Math.PI*.995,52],
      madonna: [new THREE.Vector3(-14.89, 2.77, -5.68), new THREE.Vector3(-18.99, 4.54, -7.86), .24, 42, Math.PI * .99, 50],
      facade: [new THREE.Vector3(0, 3.7, 85), new THREE.Vector3(0, 12.3, 43), 2, 160, Math.PI * .92, 40],
      porticoDetail: [new THREE.Vector3(-10, 8.5, 57), new THREE.Vector3(-4, 13.1, 46.5), 1.0, 160, Math.PI * .95, 49],
      section: [new THREE.Vector3(90, 71, 86), new THREE.Vector3(0, 15, 7), 6, 300, Math.PI * 0.52, 34],
      plan2d: [new THREE.Vector3(0, 145, 10.01), new THREE.Vector3(0, 0, 10), 20, 320, Math.PI * 0.495, 36],
      elevation: [new THREE.Vector3(0, 18, 142), new THREE.Vector3(0, 18, 0), 6, 300, Math.PI * 0.495, 38],
    };
    const [pos, target, minD, maxD, maxPolar, fov] = presets[preset];
    this.lensFov = fov;
    this.controls.minDistance = minD;
    this.controls.maxDistance = maxD;
    this.controls.maxPolarAngle = maxPolar;
    this.inside = ['interior','chapels','conch','domeUp','pavement','madonna','annunciation','clemenza','altar','agnes','anne'].includes(preset);
    this.preset = preset;
    this.setSunHour(this.sunHour);
    this.fitLens();
    this.setTheme(this.opts.theme);
    this.updateGuides();
    this.tween = {
      from: this.camera.position.clone(),
      to: pos,
      tFrom: this.controls.target.clone(),
      tTo: target,
      start: performance.now(),
      dur: 730,
    };
  }

  private fitLens() {
    this.camera.near = this.preset === 'plan2d' && !this.detail ? 8 : this.inside?.045:.24;
    const width = this.detail ? (this.detail.width??.68) : this.preset === 'facade' ? 1.56 : this.preset === 'section' ? 1.32 :
      this.preset === 'orbit' ? (this.camera.aspect<1.5&&!this.photo&&!this.inside ? 1.5 : 1.24) : this.preset === 'plan2d' ? .74 : .85;
    const half = THREE.MathUtils.degToRad(this.lensFov / 2);
    this.camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(half) * Math.max(1,width/this.camera.aspect)));
    if(this.detail&&!this.photo&&this.camera.aspect<1){
      // In portrait, raise the subject above the caption.
      this.camera.setViewOffset(this.container.clientWidth,this.container.clientHeight,0,this.container.clientHeight*.09,this.container.clientWidth,this.container.clientHeight);
    }else if(this.preset==='chapels'&&!this.detail){
      const {clientWidth:w,clientHeight:h}=this.container;
      const width=this.photo?3840:w,height=this.photo?2160:h;
      this.camera.setViewOffset(width,height,0,-.079*height,width,height);
    }else if(this.camera.view)this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  private resize() {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.fitLens();
    this.renderer.setSize(w, h);
    this.labelRenderer.setSize(w, h);
    this.dirty = true;
  }

  private invalidate = () => {
    this.dirty = true;
    this.motionEnd = performance.now() + 105;
  };

  private cancelTween = () => { this.tween = null; };

  private relight() {
    this.dirty = true;
    this.renderer.shadowMap.needsUpdate = true;
  }

  // Submit the material variants together before the first draw. Poll only
  // while mounted, so navigating away during compilation is safe.
  private async preparePrograms() {
    const r=this.renderer, gl=r.getContext();
    const parallel=gl.getExtension('KHR_parallel_shader_compile');
    if(!parallel)return;
    try {
      if(this.optics)r.setRenderTarget(this.reflection);
      r.compile(this.scene,this.camera);
    } finally { r.setRenderTarget(null); }
    const deadline=performance.now()+5000;
    while(!this.disposed && performance.now()<deadline && r.info.programs?.some(p=>
      !gl.getProgramParameter(p.program,parallel.COMPLETION_STATUS_KHR))) {
      await new Promise(resolve=>setTimeout(resolve,32));
    }
  }

  // Below the roof, the bronze door is the only opening onto the
  // rotunda. Reject only bounds lying entirely beyond a portal plane.
  // Leave the actual layer settings intact for cuts, exports and picking.
  private renderView(quality:boolean){
    const l=this.layers,e=this.camera.position;
    if(this.assembly!==null||this.inside||this.sectionOn||this.planCut||this.extrusion<1||
       !l.drumWalls.visible||!l.domeShell.visible||l.domeShell.position.y!==0||
       Math.hypot(e.x,e.z)<33||e.y>=43||e.y<.2){
       this.drawScene(quality);return;
    }
    const restore:THREE.Object3D[]=[];
    const hide=(o:THREE.Object3D)=>{if(o.visible){restore.push(o);o.visible=false}};
    const dz=e.z-30.9;
    if(dz<0||Math.abs(e.x)>2.38+dz*.65){
      hide(l.interiorOrder);hide(l.domeCoffers);hide(l.floorPlan)
    }else{
      // Four conservative edge planes at the portal, including its transom.
      const planes=[
        new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(dz,0,-2.36-e.x),e),
        new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(-dz,0,e.x-2.36),e),
        new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0,dz,-.1-e.y),e),
        new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0,-dz,e.y-10.95),e)
      ];
      l.interiorOrder.traverseVisible(o=>{
        if(!(o instanceof THREE.Mesh))return;
        let box=this.portalBounds.get(o);
        if(!box){
          box=new THREE.Box3().setFromObject(o);
          this.portalBounds.set(o,box)
        }
        for(const plane of planes){
          const n=plane.normal;
          if(n.x*(n.x<0?box.min.x:box.max.x)+n.y*(n.y<0?box.min.y:box.max.y)+
             n.z*(n.z<0?box.min.z:box.max.z)+plane.constant<0){hide(o);break}
        }
      });
      if(e.y>=10.95||10.95+(10.95-e.y)*57/dz<21.5)hide(l.domeCoffers);
    }
    try{this.drawScene(quality)}finally{for(const o of restore)o.visible=true}
  }

  private drawScene(quality: boolean) {
    const { camera, renderer, scene, layers } = this;
    this.planMass.visible = this.planCut && !this.sectionOn;
    this.planMass.children[0].visible = layers.drumWalls.visible;
    for (let i=1;i<this.planMass.children.length;i++) this.planMass.children[i].visible = layers.porticoOrder.visible;
    const eye=camera.position;
    const inside = eye.y>=.1 && (eye.y<21.65 ? Math.hypot(eye.x,eye.z)<26 :
      Math.hypot(eye.x,eye.z,eye.y-21.65)<21.77);
    this.renderer.toneMappingExposure = inside && this.materialMode ? 1.145 : 1.02;
    const beam = this.materialMode && layers.domeShell.position.y < .1 && layers.domeShell.visible
      && this.extrusion > .98 && inside;
    this.mirrorIntensity.value = 0;
    if (inside && this.materialMode && layers.floorPlan.visible && (this.detail || this.preset !== 'domeUp') &&
        !this.sectionOn && quality && this.extrusion > .98) {
      // Reflect the actual interior, including the moving sun patch, in a
      // lower-resolution HDR pass. Mip sampling approximates honed stone.
      const cam = this.reflectCam;
      cam.copy(camera);
      cam.position.y = .12 - camera.position.y;
      cam.up.set(0, -1, 0);
      const dir = camera.getWorldDirection(new THREE.Vector3());
      dir.y *= -1;
      cam.lookAt(cam.position.clone().add(dir));
      const omit = [layers.floorPlan, this.grid, this.dimsGroup];
      const saved = omit.map(o => o.visible);
      try {
        omit.forEach(o => o.visible = false);
        renderer.setRenderTarget(this.reflection);
        renderer.render(scene, cam);
      } finally {
        renderer.setRenderTarget(null);
        omit.forEach((o, i) => o.visible = saved[i]);
      }
      this.mirrorIntensity.value = 1;
    }
    if (this.optics && this.materialMode && this.extrusion > .98) {
      this.optics.render(renderer, scene, camera, this.sun, inside, beam, quality);
    } else renderer.render(scene, camera);
  }

  private loop = (now: number) => {
    this.frame=0;
    this.visit.tick();
    if (!this.ready || this.disposed) return;
    if (this.tween) {
      const k = THREE.MathUtils.clamp((now - this.tween.start) / this.tween.dur, 0, 1);
      const e = this.detail ? k*k*(3-2*k) : easeInOutCubic(k);
      if(this.tween.startFov!==undefined){
        this.camera.fov=THREE.MathUtils.lerp(this.tween.startFov,this.tween.finalFov!,e);
        this.camera.updateProjectionMatrix();
        this.dirty=true;
      }
      this.camera.position.lerpVectors(this.tween.from, this.tween.to, e);
      this.controls.target.lerpVectors(this.tween.tFrom, this.tween.tTo, e);
      if (k >= 1) {this.tween=null;this.fitLens();this.dirty=true;}
    }
    this.controls.update();
    if (this.motionEnd && now >= this.motionEnd) { this.motionEnd = 0; this.dirty = true; }
    if(this.motionEnd||this.tween||this.visit.moving)this.schedule();
    if (!this.dirty || !this.container.clientWidth || !this.container.clientHeight) return;
    this.dirty = false;
    // Supersample a still Ultra view within the target pixel budget.
    // Keep controls responsive on the lower interactive buffer.
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (w < 1 || h < 1) return;
    const ultra = this.opts.quality === 'ultra' && this.optics;
    const moving = !!(this.motionEnd || this.growth || this.tween || this.visit.moving);
    const ratio = moving ? Math.min(window.devicePixelRatio, 1.35, Math.sqrt(1400000/(w*h))) : this.optics
      ? Math.min(ultra?2:1.85, Math.sqrt((ultra ? 5800000 : 1500000) / (w * h)), 4096 / w, 4096 / h)
      : Math.min(window.devicePixelRatio, 1.35);
    if (Math.abs(ratio - this.renderer.getPixelRatio()) > .01) {
      this.renderer.setDrawingBufferSize(w, h, ratio);
    }
    this.renderer.info.autoReset=false;
    this.renderer.info.reset();
    this.renderView(!moving);
    const eye = this.camera.position;
    if (!this.interiorRequested && (this.inside || this.sectionOn || this.walking || this.planCut ||
        this.assembly !== null || Math.hypot(eye.x,eye.z)<33 || !this.layers.drumWalls.visible ||
        !this.layers.domeShell.visible || this.layers.domeShell.position.y!==0)) {
      this.interiorRequested = true;
      void this.textures.refine(true).then(()=>{if(!this.disposed)this.dirty=true});
    }
    const {calls,triangles}=this.renderer.info.render;
    this.renderer.domElement.dataset.render=JSON.stringify({calls,triangles,...this.renderer.info.memory});
    this.markers.update(this.camera,this.inside,this.sectionOn,!!this.tween || !!this.detail,w,h);
    if(this.dimsGroup.visible)this.labelRenderer.render(this.scene, this.camera);
    if (this.firstFrame) {
      this.firstFrame = false;
      void this.textures.refine(false).then(()=>{if(!this.disposed)this.dirty=true});
      this.renderer.domElement.dataset.studioReady='true';
      this.opts.onReady?.();
    }
  };

  public zoom(factor:number) {
    this.tween=null;
    this.camera.position.lerp(this.controls.target,1-factor);
    this.controls.update();
  }

  public connectMarkers(host:HTMLElement|null) {
    this.markers.connect(host);
    this.dirty=true;
  }

  public inspect(index:number) {
    const p=places[index];
    const c=this.controls, cam=this.camera, wasInside=this.inside;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!this.home) this.home={
      position:cam.position.clone(),target:c.target.clone(),section:this.sectionOn,
      walking:this.walking,inside:this.inside,lens:this.lensFov,mode:this.materialMode,
      min:c.minDistance,max:c.maxDistance,polar:c.maxPolarAngle
    };
    this.visit.setWalking(false);
    this.walking=false;
    const fromFov=cam.fov;
    const a=cam.position.clone(), b=new THREE.Vector3(...p.eye);
    const prev=c.target.clone();
    const dest=new THREE.Vector3(...p.at);
    const old=this.detail;
    this.detail=p;
    this.inside=!!p.inside;
    const cut=this.sectionOn;
    this.setSection(false);
    if(!this.materialMode)this.setRenderMode('material');
    this.select(null);
    this.lensFov=p.fov;
    this.setSunHour(this.sunHour);
    this.updateGuides();
    this.fitLens();
    const finalFov=cam.fov;
    c.minDistance=.36;c.maxDistance=280;c.maxPolarAngle=Math.PI*.999;
    // Maintain clearance from the roof, portico and drum on an establishing shot.
    // Use a cut between physically separated spaces. Never fly through the wall.
    const porch=p.name==='Puertas de bronce';
    // Side-wall studies start behind the colonnade, in the chapel itself.
    const sideWall=p.photo==='monaldi'||p.photo==='benaglia';
    const redirect=sideWall || wasInside!==this.inside || cut ||
      (this.inside && (Math.hypot(a.x,a.z)>19.8||a.y>18||b.y>18)) ||
      (!this.inside && (porch || old?.name==='Puertas de bronce' ||
        (b.z>48 ? a.z<49 : b.y>46 ? a.y<45 : a.x<31)));
    if(redirect){
      a.copy(sideWall ? b : this.inside ? new THREE.Vector3(0,2.4,.4) :
        porch ? new THREE.Vector3(0,2.2,46) : b.clone().lerp(dest,-.8));
      prev.copy(dest);
      if(!sideWall)prev.add(new THREE.Vector3(.6,.35,0));
      if(!reduced) this.renderer.domElement.animate([{opacity:.06},{opacity:1}],{duration:570,easing:'ease-out'});
    } else if(this.inside){
      // A one-metre walking target must not cause an abrupt pan in the first few frames.
      prev.sub(a).normalize().multiplyScalar(Math.max(4,a.distanceTo(dest)*.55)).add(a);
    }
    const startFov=redirect ? Math.min(114,finalFov+16) : fromFov;
    if(reduced) {
      this.tween=null;cam.position.copy(b);c.target.copy(dest);c.update();
    }else{
      this.tween={from:a,to:b,tFrom:prev,tTo:dest,start:performance.now(),
        dur:Math.min(1900,1150+12*a.distanceTo(b)),startFov,finalFov};
      cam.position.copy(a);c.target.copy(prev);
      cam.fov=startFov;cam.updateProjectionMatrix();c.update();
    }
    this.relight();
  }

  public leaveInspection(){
    const home=this.home;
    if(!home)return;
    this.tween=null;this.detail=undefined;this.home=undefined;
    this.inside=home.inside;
    this.lensFov=home.lens;
    this.setSection(home.section);
    if(!home.mode)this.setRenderMode('maqueta');
    const c=this.controls;
    c.minDistance=home.min;c.maxDistance=home.max;c.maxPolarAngle=home.polar;
    this.camera.position.copy(home.position);c.target.copy(home.target);
    this.fitLens();c.update();
    this.walking=home.walking;this.visit.setWalking(home.walking);
    this.setSunHour(this.sunHour);this.updateGuides();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      this.renderer.domElement.animate([{opacity:.08},{opacity:1}],{duration:400});
    this.relight();
  }

  public present(preset:PantheonCameraPreset, walk=false) {
    this.visit.setWalking(false);
    this.walking=false;
    this.setCameraPreset(preset);
    if(walk || this.inside || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.camera.position.copy(this.tween!.to);
      this.controls.target.copy(this.tween!.tTo);
      this.tween=null;
      this.controls.update();
    }
    this.walking=walk;
    this.visit.setWalking(walk);
    this.relight();
  }

  private updateFinishes(height:number){
    const stages:[string, number][]=[['floor',0],['niches',4.2],['aediculae',8.4],['attic',15]];
    stages.forEach(([id,level])=>this.elementMaterials.get(id)?.forEach(m=>{m.visible=height>=level}));
  }

  public frameStage(close=false){
    const step=this.assembly;
    if(step===null)return;
    const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
    let eye=V(72,73,91),target=V(0,14,7);
    if(step===0){eye=V(57,85,91);target=V(0,-1,9)}
    else if(step<3){eye=V(57,54,104);target=V(6,14,7)}
    else if(step<=8){
      eye=step===3?V(62,67,62):step>=5&&step<8?V(48,88,55):V(66,51,65);
      target=V(0,step===3?12:step<8?23:19,1);
    }
    else if(step<11){eye=V(46,37,106);target=V(0,12,32)}
    if(close){
      if(step===0){eye=V(43,27,45);target=V(19,-1,15)}
      else if(step<3){eye=V(49,23,48);target=V(32,18,0)}
      else if(step<5){eye=V(26,35,29);target=V(4,23,2)}
      else if(step<8){eye=V(24,56,22);target=V(2,34,-1)}
      else if(step===8){eye=V(17,19,17);target=V(0,31,0)}
      else {eye=V(18,18,74);target=V(0,10,40)}
    }
    this.lensFov=close?47:step>=3&&step<=8?42:39;
    this.fitLens();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){
      this.tween=null;
      this.camera.position.copy(eye);this.controls.target.copy(target);
      this.controls.update();
    }else this.tween={from:this.camera.position.clone(),to:eye,tFrom:this.controls.target.clone(),tTo:target,start:performance.now(),dur:850};
    this.dirty=true;
  }

  public setAssembly(step:number|null,p=0,moving=false) {
    const prev=this.assembly;
    if(step===null&&prev===null)return;
    this.assembly=step;
    this.growth=moving;
    if(step!==null&&!this.yard){
      this.yard=buildYard(this.textures);
      this.root.add(this.yard.group);
    }
    if(this.yard)this.yard.group.visible=step!==null;
    const visible=(id:string,on:boolean)=>this.elementMaterials.get(id)?.forEach(m=>{m.visible=on});
    if(prev!==step){
      const cut=step!==null&&((step>=3&&step<=8)||step===11);
      this.setSection(cut);
      this.foundationMesh.visible=step!==null;
      this.foundationMesh.children[0].visible=true;
      this.foundationMesh.getObjectByName('levelling')!.visible=step===null||step>=3;
      this.layers.analyticSphere.visible=false;
      const limit=step!==null&&step>=3&&step<8;
      this.pocheGroup.traverse(o=>{
        const mat=(o as THREE.Mesh).material;
        if(mat&&!Array.isArray(mat))mat.clippingPlanes=limit?[this.cutLimit]:[];
      });
      const visibleFrom:Record<string,number>={
        foundation:0,drum:1,block:1,arches:1,dome:8,coffers:8,steps:8,oculus:8,
        columns:9,capitals:9,entablature:9,pediment:9,trusses:10,battens:10,tiles:10
      };
      this.elementMaterials.forEach((_,id)=>visible(id,step===null||step>=(visibleFrom[id]??11)));
      this.updateClipping();
      this.frameStage();
    }
    if(step!==null){
      const height=this.yard!.update(step,p);
      this.renderer.domElement.dataset.operation=String(step);
      this.renderer.domElement.dataset.progress=p.toFixed(3);
      if(step===0){
        this.foundationMesh.visible=p>=.695;
        this.foundationMesh.children[0].visible=p>.7;
        this.constructionPlane.constant=-2.56+2.61*THREE.MathUtils.smoothstep(p,.69,1);
      }
      if(step===1||step===2)this.constructionPlane.constant=height;
      if(step===9)this.constructionPlane.constant=-.28+p*24.8;
      if(step===10){
        const f=Math.min(p*3,2.9999),index=Math.floor(f);
        ['trusses','battens','tiles'].forEach((id,i)=>{
          visible(id,index>=i);
          this.elementMaterials.get(id)?.forEach(m=>{m.clippingPlanes=i===index?[this.constructionPlane]:[];m.clipShadows=i===index});
        });
        this.constructionPlane.constant=13.7+11.7*(f-index);
      }
      if(step===11)this.updateFinishes(p*23);
    }else{
      delete this.renderer.domElement.dataset.operation;
      delete this.renderer.domElement.dataset.progress;
    }
    // The full-resolution shadow map is static between construction updates.
    const now=performance.now();
    if(!moving||step!==prev||now-this.shadowTime>90){this.shadowTime=now;this.relight()}
    else this.dirty=true;
  }

  public async capture4K(): Promise<Blob> {
    await Promise.all([this.skyReady, this.textures.refine(true)]);
    if (this.disposed) throw new Error('View closed');
    if (this.tween) {
      this.camera.position.copy(this.tween.to);
      this.controls.target.copy(this.tween.tTo);
      this.tween = null;
      this.controls.update();
    }
    const { renderer, camera } = this;
    const size = renderer.getSize(new THREE.Vector2());
    const dpr = renderer.getPixelRatio();
    const aspect = camera.aspect;
    let png: Promise<Blob>;
    this.photo = true;
    this.refreshHighlights();
    this.updateGuides();
    try {
      camera.aspect = 3840 / 2160;
      this.fitLens();
      renderer.setDrawingBufferSize(3840, 2160, 1);
      this.renderView(true);
      if (renderer.getContext().isContextLost()) throw new Error('WebGL context lost');
      png = new Promise((resolve, reject) => renderer.domElement.toBlob(b => {
        if (b) resolve(b);
        else reject(new Error('PNG encoding failed'));
      }, 'image/png'));
    } finally {
      renderer.setDrawingBufferSize(size.x, size.y, dpr);
      camera.aspect = aspect;
      this.fitLens();
      this.photo = false;
      this.refreshHighlights();
      this.updateGuides();
      this.dirty = true;
    }
    return png;
  }

  public dispose() {
    this.disposed = true;
    this.visit.dispose();
    cancelAnimationFrame(this.frame);
    this.resizeObs.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener('pointermove', this.onPointerMove);
    el.removeEventListener('pointerdown', this.onPointerDown);
    el.removeEventListener('pointerup', this.onPointerUp);
    this.controls.dispose();
    this.textures.dispose();
    this.sky?.dispose();
    this.reflection.dispose();
    this.optics?.dispose();
    this.sun.shadow.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m instanceof THREE.InstancedMesh) m.dispose();
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else if (mat) mat.dispose();
    });
    this.renderer.dispose();
    el.remove();
    this.labelRenderer.domElement.remove();
  }

  public static elementExists(id: string) {
    return Boolean(PANTHEON_ELEMENTS[id]);
  }
}
