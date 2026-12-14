import {carvePlate} from './ParthenonRelief';
import { VisitControls } from './VisitControls';
import { StudioRender } from './StudioRender';
import * as THREE from 'three';
import { mergeSafe } from './colosseumGeometry';
import { palmette } from './classicalCarving';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {
  ParthenonCameraPreset,
  ParthenonLayerKey,
  ParthenonMode,
} from '@/types/harq';
import { PARTHENON_ELEMENTS } from '@/data/parthenon';
import { PBRTextureSet } from './pantheonTextures';
import { createParthenonTextureLibrary, ParthenonTextureLibrary } from './parthenonTextures';
import {
  createAthenaParthenosParts,
  createDoricColumnGeo,
  createIonicTreasuryColumnGeo,
  createPedimentGableParts,
  createSubdividedSlab,
  createTriglyphGeo,
  deformGeoOptical,
  evalOpticalLift,
  getPeristyleGridAxes,
  PAR_SURVEY,
} from './parthenonGeometry';

export type ParthenonRenderMode = 'material' | 'maqueta';

export interface ParthenonSceneOptions {
  theme: 'dark' | 'light';
  quality: 'ultra' | 'balanced';
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
}

const P = PAR_SURVEY;
const SELECT_COLOR = new THREE.Color(0xcbd5e1);

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

interface DeformableMeshRec {
  geo: THREE.BufferGeometry;
  basePos: Float32Array;
  worldOffset: { x: number; z: number };
}

interface PeristyleColRec {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  baseY: number;
  isCorner: boolean;
  collapseInRuin: boolean;
}

interface EntabItemRec {
  obj: THREE.Object3D;
  x: number;
  z: number;
  baseY: number;
  collapseInRuin: boolean;
}

export class ParthenonScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private labelRenderer: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private downPos = { x: 0, y: 0 };
  private opts: ParthenonSceneOptions;

  private textures: ParthenonTextureLibrary;
  private envRT: THREE.WebGLRenderTarget;

  private root = new THREE.Group();
  private layers: Record<ParthenonLayerKey, THREE.Group> = {} as Record<ParthenonLayerKey, THREE.Group>;
  private layerVisibility: Record<ParthenonLayerKey, boolean> = {
    marbleRoof: true,
    timberTruss: true,
    pediments: true,
    doricEntablature: true,
    peristyle: true,
    panathenaicFrieze: true,
    cellaWalls: true,
    athenaParthenos: true,
    krepisStylobate: true,
    opticalOverlay: false,
  };

  private plates=new Map<string,THREE.Texture>();
  private plateReady=new Map<string,Promise<void>>();
  private plate(name:string){
    const existing=this.plates.get(name);
    if(existing)return existing;
    const map=new THREE.Texture();
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=8;
    this.plates.set(name,map);
    this.plateReady.set(name,new THREE.ImageLoader().loadAsync('assets/partenon/'+name+'.png').then(image=>{
      if(this.disposed)return;
      map.image=image;
      map.needsUpdate=true;
      this.studio.invalidate();
    }));
    return map;
  }
  async ready(){await Promise.all(this.plateReady.values())}
  private athena=new THREE.Group();
  private zeus=new THREE.Group();
  setZeus(value:boolean){
    this.athena.visible=!value;
    this.zeus.visible=value;
    this.studio.invalidate();
  }
  private relief(temple:boolean,width:number,height:number){
    const id=temple?'pedimentsSculpture':'zeus';
    const name=temple?'fronton':'zeus';
    const map=this.plate(name);
    const mat=this.pbrMat(id,{map,bumpMap:map},{roughness:temple?.64:.44,metalness:temple?0:.32,bumpScale:temple?.012:.009});
    mat.userData.sculpture=true;
    const mesh=new THREE.Mesh(new THREE.BufferGeometry(),mat);
    const build=()=>{
      if(this.disposed)return;
      mesh.geometry.dispose();
      mesh.geometry=carvePlate(map,width,height,temple,this.opts.quality==='ultra');
      if(temple){
        const off={x:mesh.position.x,z:0};
        this.registerDeformable(mesh.geometry,off);
        deformGeoOptical(mesh.geometry,this.deformables[this.deformables.length-1].basePos,this.opticalScale,off);
      }
      this.studio.invalidate();
    };
    this.plateReady.get(name)!.then(build);
    return mesh;
  }
  private pickables: THREE.Object3D[] = [];
  private elementMaterials = new Map<string, THREE.MeshStandardMaterial[]>();
  private originalMatProps = new Map<
    THREE.MeshStandardMaterial,
    {
      color: number;
      map: THREE.Texture | null;
      bumpMap: THREE.Texture | null;
      roughnessMap: THREE.Texture | null;
      roughness: number;
      metalness: number;
    }
  >();

  // Live optical curvature deformation targets
  private deformables: DeformableMeshRec[] = [];
  private peristyleCols: PeristyleColRec[] = [];
  private entabItems: EntabItemRec[] = [];
  private opticalScale = 1.0;

  // Polychromy & Ruin state handles
  private triglyphMat!: THREE.MeshStandardMaterial;
  private metopeBackMat!: THREE.MeshStandardMaterial;
  private tympanumMat!: THREE.MeshStandardMaterial;
  private friezeBandMat!: THREE.MeshStandardMaterial;
  private polychromeOnlyObjs: THREE.Object3D[] = [];
  private intactOnlyObjs: THREE.Object3D[] = [];
  private ruinOnlyObjs: THREE.Object3D[] = [];

  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private naosLight: THREE.PointLight;
  private treasuryLight: THREE.PointLight;
  private grid: THREE.Group;
  private planDrawing: THREE.Group;
  private dimsGroup = new THREE.Group();
  private ground: THREE.Mesh;

  // Longitudinal East-West Section Cut at Z = +3.2 m (keeps North half + FULL intact Athena Parthenos & Pedestal!)
  private clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 3.2);
  private sectionOn = false;
  private userDimsEnabled = true;
  private mode: ParthenonMode = 'classical';
  private renderMode: ParthenonRenderMode = 'material';
  private extrusion = 1;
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

  constructor(container: HTMLElement, opts: ParthenonSceneOptions) {
    this.container = container;
    this.opts = opts;

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 600;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.quality === 'ultra' ? 2 : 1.35));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.localClippingEnabled = true;
    container.appendChild(this.renderer.domElement);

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

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.09, 1200);
    this.camera.position.set(64, 24, 54);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 7.5, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = .3;
    this.controls.maxDistance = 260;
    this.controls.maxPolarAngle = Math.PI * .56;

    // Warm Mediterranean Acropolis Lighting Rig
    this.hemi = new THREE.HemisphereLight(0xf3f7fc, 0x5c5244, 0.72);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff7e8, 2.75);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -65; sc.right = 65; sc.top = 65; sc.bottom = -65; sc.near = 5; sc.far = 280;
    const smSize = opts.quality === 'ultra' ? 4096 : 2048;
    this.sun.shadow.mapSize.set(smSize, smSize);
    this.sun.shadow.bias = -0.00045;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun, this.sun.target);
    this.sun.target.position.set(0, 6, 0);

    // Calibrated Interior Sanctuary Bounce Lights (illuminating Athena Parthenos & Ionic Treasury!)
    this.naosLight = new THREE.PointLight(0xffe8c2, 68, 42, 1.3);
    this.naosLight.position.set(11.5, 9.8, 0);
    this.treasuryLight = new THREE.PointLight(0xf4efe6, 48, 30, 1.35);
    this.treasuryLight.position.set(-15.0, 9.8, 0);
    this.scene.add(this.naosLight, this.treasuryLight);

    this.textures = createParthenonTextureLibrary();

    this.ground = new THREE.Mesh(
      new THREE.CircleGeometry(240, 80),
      new THREE.MeshStandardMaterial({ color: 0x24242a, roughness: 0.96, metalness: 0 }),
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = -.035;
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

    this.studio = new StudioRender(this.renderer,this.scene,this.camera,this.sun,this.ground,opts.quality==='ultra','partenon',83);
    this.controls.addEventListener('change',this.studio.motion);
    this.controls.addEventListener('start',()=>{ this.tween=null; });
    this.setTheme(opts.theme);
    this.setSunHour(14.5);
    (Object.keys(this.layerVisibility) as ParthenonLayerKey[]).forEach((k) => {
      this.layers[k].visible = this.layerVisibility[k];
    });
    this.setOpticalScale(1.0);
    this.setMode('classical');
    this.setExtrusion(1);

    const el = this.renderer.domElement;
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointerup', this.onPointerUp);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);

    this.visit = new VisitControls(this.renderer,this.camera,this.controls,24,this.studio.motion);
    this.fitStudioLens();
    this.renderer.setAnimationLoop(this.loop);
  }

  private pbrMat(
    elementId: string,
    texSet: PBRTextureSet | null,
    opts: { color?: number; roughness?: number; metalness?: number; bumpScale?: number; side?: THREE.Side } = {},
  ): THREE.MeshStandardMaterial {
    const color = opts.color ?? 0xffffff;
    const roughness = opts.roughness ?? 0.64;
    const metalness = opts.metalness ?? 0.0;
    const map = texSet?.map ?? null;
    const bumpMap = texSet?.bumpMap ?? null;
    const roughnessMap = texSet?.roughnessMap ?? null;

    const m = new THREE.MeshStandardMaterial({
      color,
      map,
      bumpMap,
      bumpScale: opts.bumpScale ?? 0.08,
      roughnessMap,
      roughness,
      metalness,
      side: opts.side ?? THREE.DoubleSide,
    });

    const list = this.elementMaterials.get(elementId) ?? [];
    list.push(m);
    this.elementMaterials.set(elementId, list);
    this.originalMatProps.set(m, { color, map, bumpMap, roughnessMap, roughness, metalness });
    return m;
  }

  private tag<T extends THREE.Object3D>(obj: T, elementId: string, cast = true, receive = true): T {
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

  private registerDeformable(geo: THREE.BufferGeometry, worldOffset = { x: 0, z: 0 }) {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    this.deformables.push({
      geo,
      basePos: new Float32Array(pos.array as Float32Array),
      worldOffset,
    });
  }

  private buildAllLayers() {
    const keys: ParthenonLayerKey[] = [
      'marbleRoof',
      'timberTruss',
      'pediments',
      'doricEntablature',
      'peristyle',
      'panathenaicFrieze',
      'cellaWalls',
      'athenaParthenos',
      'krepisStylobate',
      'opticalOverlay',
    ];
    keys.forEach((k) => {
      const g = new THREE.Group();
      g.name = k;
      this.layers[k] = g;
      this.root.add(g);
    });

    this.buildKrepisAndFoundation();
    this.buildPeristyleAndEntablature();
    this.buildPedimentsAndRoof();
    this.buildCellaNaosTreasuryAndAthena();
    this.buildRuinDebris();
    this.rebuildOpticalOverlay();
  }

  // ─── 1. POROS LIMESTONE FOUNDATION & 3-STEP CURVED KREPIS (STEREOBATE + STYLOBATE) ───
  private buildKrepisAndFoundation() {
    const L = this.layers.krepisStylobate;
    const porosMat = this.pbrMat('krepisStylobate', this.textures.porosLimestone, { roughness: 0.9, bumpScale: 0.14 });
    const krepisMat = this.pbrMat('krepisStylobate', this.textures.pentelicFloor, { roughness: 0.56, bumpScale: 0.06 });
    const rockMat = this.pbrMat('krepisStylobate', this.textures.acropolisRock, { color: 0xb6aea0, roughness: 0.94, bumpScale: 0.16 });

    // Acropolis Bedrock Shelf supporting the Poros foundation (gives authentic Acropolis monumentality!)
    const rockPlinth = new THREE.Mesh(new THREE.CylinderGeometry(52, 60, 0.45, 24), rockMat);
    rockPlinth.scale.set(1.15, 1, 0.68);
    rockPlinth.position.y = -1.55;
    this.tag(rockPlinth, 'krepisStylobate', false, true);
    L.add(rockPlinth);

    // Deep Poros Limestone Euthynteria / Pre-Parthenon Foundation Stereobate (y = -1.5 -> 0.0 m)
    const foundGeo = createSubdividedSlab(P.styloL + 5.8, 1.55, P.styloW + 5.8, 24, 12);
    foundGeo.translate(0, -0.775, 0);
    const foundMesh = new THREE.Mesh(foundGeo, porosMat);
    this.tag(foundMesh, 'krepisStylobate', true, true);
    L.add(foundMesh);

    // 3 Canonical Pentelic Marble Krepis Steps (2 Stereobate + 1 Top Stylobate = 1.56 m!)
    // ALL 3 steps are subdivided & registered for live Penrose parabolic optical doming!
    for (let s = 0; s < 3; s++) {
      const expand = (2 - s) * P.stepTread * 2;
      const geo = createSubdividedSlab(P.styloL + expand, P.stepH, P.styloW + expand, 36, 18);
      geo.translate(0, s * P.stepH + P.stepH / 2, 0);
      this.registerDeformable(geo);
      const mesh = new THREE.Mesh(geo, krepisMat);
      this.tag(mesh, 'krepisStylobate', true, true);
      L.add(mesh);
    }

    // Small intermediate marble entrance steps carved cleanly into the middle of the East & West fronts
    [-1, 1].forEach((side) => {
      for (let st = 0; st < 5; st++) {
        const subStep = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 6.2), krepisMat);
        subStep.position.set(side * (P.halfL + 1.55 - st * 0.34), 0.13 + st * 0.28, 0);
        this.tag(subStep, 'krepisStylobate', true, true);
        L.add(subStep);
      }
    });
  }

  // ─── 2. OCTASTYLE 8×17 DORIC PERISTYLE (46 FLUTED COLUMNS) & CANONICAL DORIC ENTABLATURE ───
  private buildPeristyleAndEntablature() {
    const LPer = this.layers.peristyle;
    const LEnt = this.layers.doricEntablature;

    const colMat = this.pbrMat('peristyleColumns', this.textures.pentelicColumn, { roughness: 0.54, bumpScale: 0.06 });
    const entMat = this.pbrMat('doricEntablature', this.textures.pentelicWall, { roughness: 0.56, bumpScale: 0.07 });
    const carving=this.plate('fronton');
    const metopeReliefMat=this.pbrMat('doricEntablature',{map:carving,bumpMap:carving},{roughness:.62,bumpScale:.035});
    metopeReliefMat.userData.sculpture=true;
    const bronzeGoldMat = this.pbrMat('doricEntablature', this.textures.goldDrapery, { color: 0xe6be62, roughness: 0.32, metalness: 0.65 });

    // Dedicated Polychromy-Switchable Materials!
    this.triglyphMat = this.pbrMat('doricEntablature', this.textures.pentelicWall, { roughness: 0.56, bumpScale: 0.07 });
    this.metopeBackMat = this.pbrMat('doricEntablature', this.textures.pentelicWall, { color: 0xd9d1c2, roughness: 0.62 });

    const { xs, zs } = getPeristyleGridAxes();
    const stdColGeo = createDoricColumnGeo(P.colH, P.colRBot, P.colRTop, 20, P.entasisAmp);
    const cornerColGeo = createDoricColumnGeo(P.colH, P.colRCorner, P.colRTop + 0.02, 20, P.entasisAmp * 1.15);

    // Place all 46 Perimeter Doric Columns (8 East + 8 West + 15 North inner + 15 South inner)
    for (let ix = 0; ix < xs.length; ix++) {
      for (let iz = 0; iz < zs.length; iz++) {
        const isEdgeX = ix === 0 || ix === xs.length - 1;
        const isEdgeZ = iz === 0 || iz === zs.length - 1;
        if (!isEdgeX && !isEdgeZ) continue;

        const x = xs[ix];
        const z = zs[iz];
        const isCorner = isEdgeX && isEdgeZ;
        // Authentic 1687 Venetian bombardment collapse: mid-South flank columns (ix = 4..11 at South iz = 7) & 3 mid-North columns!
        const collapseInRuin = (iz === zs.length - 1 && ix >= 5 && ix <= 11);

        const colMesh = new THREE.Mesh(isCorner ? cornerColGeo : stdColGeo, colMat);
        colMesh.position.set(x, P.krepisH, z);
        this.tag(colMesh, 'peristyleColumns', true, true);
        LPer.add(colMesh);

        this.peristyleCols.push({ mesh: colMesh, x, z, baseY: P.krepisH, isCorner, collapseInRuin });
      }
    }

    // ── CANONICAL DORIC ENTABLATURE (Architrave + Taenia + Frieze of Triglyphs/92 Metopes + Geison Cornice) ──
    const entSpanX = xs[xs.length - 1] - xs[0] + P.colRCorner * 2.02; // ~69.45 m
    const entSpanZ = zs[zs.length - 1] - zs[0] + P.colRCorner * 2.02; // ~30.79 m
    const beamThick = 1.82;
    const zFlank = zs[zs.length - 1]; // ±14.42 m
    const xFront = xs[xs.length - 1]; // ±33.752 m

    // Build 4 perimeter lintel courses (Architrave, Frieze Backing, Geison Cornice) split so South mid-span collapses cleanly in Ruin mode!
    const addPerimeterBeam = (
      x0: number, x1: number, z0: number, z1: number,
      y0: number, h: number,
      mat: THREE.Material,
      segsX: number, segsZ: number,
      collapseInRuin = false,
    ) => {
      const w = x1 - x0;
      const d = z1 - z0;
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      const geo = createSubdividedSlab(w, h, d, segsX, segsZ);
      geo.translate(cx, y0 + h / 2, cz);
      this.registerDeformable(geo);
      const m = new THREE.Mesh(geo, mat);
      this.tag(m, 'doricEntablature', true, true);
      if (collapseInRuin) this.intactOnlyObjs.push(m);
      LEnt.add(m);
    };

    const yArch = P.entabBaseY;
    const yFrieze = yArch + P.archH;
    const yCornice = yFrieze + P.friezeH;

    // 3 horizontal bands on East (+X) & West (-X) Fronts (always survive in Ruin!)
    [-1, 1].forEach((sx) => {
      const cx = sx * xFront;
      addPerimeterBeam(cx - beamThick / 2, cx + beamThick / 2, -entSpanZ / 2, entSpanZ / 2, yArch, P.archH, entMat, 2, 24, false);
      addPerimeterBeam(cx - beamThick * 0.44, cx + beamThick * 0.44, -entSpanZ / 2 + 0.12, entSpanZ / 2 - 0.12, yFrieze, P.friezeH, this.metopeBackMat, 2, 24, false);
      addPerimeterBeam(cx - beamThick * 0.72, cx + beamThick * 0.72, -entSpanZ / 2 - 0.52, entSpanZ / 2 + 0.52, yCornice, P.corniceH, entMat, 2, 26, false);
    });

    // North Flank (-Z, intact through anastylosis) & South Flank (+Z, split into West standing | Center collapsed | East standing!)
    const flankSpans: { zSide: number; segs: [number, number, boolean][] }[] = [
      { zSide: -1, segs: [[-entSpanX / 2, entSpanX / 2, false]] },
      {
        zSide: 1,
        segs: [
          [-entSpanX / 2, xs[4] + 0.8, false],
          [xs[4] + 0.8, xs[12] - 0.8, true],   // Collapsed South mid-flank in Ruin mode!
          [xs[12] - 0.8, entSpanX / 2, false],
        ],
      },
    ];
    flankSpans.forEach(({ zSide, segs }) => {
      const cz = zSide * zFlank;
      segs.forEach(([x0, x1, col]) => {
        const sX = Math.max(4, Math.round((x1 - x0) / 1.8));
        addPerimeterBeam(x0, x1, cz - beamThick / 2, cz + beamThick / 2, yArch, P.archH, entMat, sX, 2, col);
        addPerimeterBeam(x0, x1, cz - beamThick * 0.44, cz + beamThick * 0.44, yFrieze, P.friezeH, this.metopeBackMat, sX, 2, col);
        addPerimeterBeam(x0, x1, cz - beamThick * 0.74, cz + beamThick * 0.74, yCornice, P.corniceH, entMat, sX, 2, col);
      });
    });

    // SCULPTED TRIGLYPHS (3 vertical bevelled glyphs) & 92 RELIEF METOPES + REGULAE + MUTULES!
    const trigGeo = createTriglyphGeo(0.84, P.friezeH - 0.04, 0.24);
    const pegs = (rows:number)=>Array.from({length:6*rows},(_,i)=>
      new THREE.CylinderGeometry(.026,.039,.075,8).translate((i%6-2.5)*.136,-.083,(Math.floor(i/6)-(rows-1)/2)*.145));
    const regulaGeo = mergeSafe([new THREE.BoxGeometry(.86,.114,.187),...pegs(1)]);
    const mutuleGeo = mergeSafe([new THREE.BoxGeometry(.84,.087,.552),...pegs(3)]);
    const metopeGeo = new THREE.BoxGeometry(1.273, P.friezeH - 0.14, 0.12);
    // Each metope has an independent field between two triglyphs.
    const reliefs=[[484,363,647,581],[688,292,975,582],[997,160,1240,571],[1287,322,1615,581],[1550,393,1758,579]].map(([l,t,r,b])=>{
      const geo=new THREE.PlaneGeometry(1.206,1.129,32,28);
      const {uv,position}=geo.attributes;
      for(let i=0;i<uv.count;i++){
        const u=uv.getX(i),v=uv.getY(i);
        position.setZ(i,.106+.036*Math.sin(Math.PI*u)*Math.sin(Math.PI*v));
        uv.setXY(i,(l+u*(r-l))/2172,1-(b+v*(t-b))/724);
      }
      geo.computeVertexNormals();
      return geo;
    });
    const stripe=this.pbrMat('doricEntablature',this.textures.pentelicRed,{roughness:.7});
    const fillet=new THREE.BoxGeometry(1.273,.055,.145);
    let panelIndex=0;

    const placeFriezeUnit = (
      x: number, z: number, rotY: number, isTriglyph: boolean, collapseInRuin: boolean,
    ) => {
      const g = new THREE.Group();
      const baseY = yFrieze + P.friezeH / 2;
      const mut = new THREE.Mesh(mutuleGeo, this.triglyphMat);
      mut.position.set(0,P.friezeH/2-.022,.269);
      g.add(mut);
      if (isTriglyph) {
        const tr = new THREE.Mesh(trigGeo, this.triglyphMat);
        const reg = new THREE.Mesh(regulaGeo, this.triglyphMat);
        reg.position.set(0, -P.friezeH / 2 - 0.12, 0.08);
        g.add(tr, reg);
      } else {
        const met = new THREE.Mesh(metopeGeo, this.metopeBackMat);
        met.position.set(0, 0, 0.04);
        const sculpture = new THREE.Mesh(reliefs[panelIndex++ % reliefs.length], metopeReliefMat);
        this.intactOnlyObjs.push(sculpture);
        const widthFactor=Math.abs(rotY)===Math.PI/2?Math.abs(z/zFlank):Math.abs(x/xFront);
        g.scale.x=1-.04*widthFactor**6;
        const accent=new THREE.Mesh(fillet,stripe);
        accent.position.set(0,-.619,.04);
        this.polychromeOnlyObjs.push(accent);
        g.add(met, sculpture,accent);
      }
      g.position.set(x, baseY, z);
      g.rotation.y = rotY;
      this.tag(g, 'doricEntablature', true, true);
      LEnt.add(g);
      this.entabItems.push({ obj: g, x, z, baseY, collapseInRuin });
    };

    // East (+X) & West (-X) Front Friezes: 7 bays -> 15 triglyphs + 14 metopes per front (with EXACT corner triglyphs!)
    [-1, 1].forEach((sx) => {
      const fx = sx * (xFront + beamThick * 0.45);
      const rotY = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      for (let i = 0; i < zs.length; i++) {
        // Triglyph centered over column (shifted slightly outward on corner bays for exact corner closure!)
        const tz = i === 0 ? zs[i] - 0.48 : i === zs.length - 1 ? zs[i] + 0.48 : zs[i];
        placeFriezeUnit(fx, tz, rotY, true, false);
        if (i < zs.length - 1) {
          const zNext = i + 1 === zs.length - 1 ? zs[i + 1] + 0.48 : zs[i + 1];
          const zMid = (tz + zNext) / 2;
          placeFriezeUnit(fx, zMid, rotY, true, false); // Intermediate intercolumnar triglyph
          placeFriezeUnit(fx, (tz + zMid) / 2, rotY, false, false);
          placeFriezeUnit(fx, (zMid + zNext) / 2, rotY, false, false);
        }
      }
    });

    // North (-Z) & South (+Z) Flank Friezes: 16 bays -> 33 triglyphs + 32 metopes per flank (= 92 METOPES TOTAL!)
    [-1, 1].forEach((sz) => {
      const fz = sz * (zFlank + beamThick * 0.45);
      const rotY = sz > 0 ? 0 : Math.PI;
      for (let i = 0; i < xs.length; i++) {
        const tx = i === 0 ? xs[i] - 0.48 : i === xs.length - 1 ? xs[i] + 0.48 : xs[i];
        const colTrig = sz > 0 && tx > xs[4] + 0.5 && tx < xs[12] - 0.5;
        placeFriezeUnit(tx, fz, rotY, true, colTrig);
        if (i < xs.length - 1) {
          const xNext = i + 1 === xs.length - 1 ? xs[i + 1] + 0.48 : xs[i + 1];
          const xMid = (tx + xNext) / 2;
          const colMid = sz > 0 && xMid > xs[4] + 0.5 && xMid < xs[12] - 0.5;
          placeFriezeUnit(xMid, fz, rotY, true, colMid);
          placeFriezeUnit((tx + xMid) / 2, fz, rotY, false, colMid);
          placeFriezeUnit((xMid + xNext) / 2, fz, rotY, false, colMid);
        }
      }
    });

    // Gilded Bronze Votive Shields (Polychromy Mode only — hung by Alexander the Great on the East Architrave!)
    const shieldGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.14, 24);
    shieldGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < zs.length - 1; i++) {
      const sz = (zs[i] + zs[i + 1]) / 2;
      const sh = new THREE.Mesh(shieldGeo, bronzeGoldMat);
      sh.position.set(xFront + beamThick * 0.54, yArch + P.archH * 0.5, sz);
      this.tag(sh, 'doricEntablature', true, true);
      this.polychromeOnlyObjs.push(sh);
      LEnt.add(sh);
      this.entabItems.push({ obj: sh, x: xFront, z: sz, baseY: yArch + P.archH * 0.5, collapseInRuin: false });
    }
  }

  // ─── 3. SCULPTED PEDIMENTS, CEDAR TIMBER ROOF TRUSS & PENTELIC MARBLE ROOF TILES ───
  private buildPedimentsAndRoof() {
    const LPed = this.layers.pediments;
    const LTim = this.layers.timberTruss;
    const LRof = this.layers.marbleRoof;

    const marbleMat = this.pbrMat('pedimentsSculpture', this.textures.pentelicWall, { roughness: 0.52 });
    const sculptMat = this.pbrMat('pedimentsSculpture', this.textures.pentelicColumn, { color: 0xf4eee4, roughness: 0.44 });
    this.tympanumMat = this.pbrMat('pedimentsSculpture', this.textures.pentelicWall, { color: 0xddd4c4, roughness: 0.6 });
    const cedarMat = this.pbrMat('timberRoofTruss', this.textures.cedarTimber, { roughness: 0.84, bumpScale: 0.12 });
    const cofferMat = this.pbrMat('timberRoofTruss', this.textures.pentelicWall, { color: 0xe6dfd2, roughness: 0.54 });
    const tileMat = this.pbrMat('marbleRoofTiles', this.textures.marbleRoofTiles, { roughness: 0.48, bumpScale: 0.12 });

    const { xs, zs } = getPeristyleGridAxes();
    const xFront = xs[xs.length - 1]; // ±33.752 m
    const spanZ = zs[zs.length - 1] - zs[0] + 2.95; // ~31.79 m
    const yPedBase = P.entabTopY;

    // A) EAST & WEST SCULPTED PEDIMENTS (Birth of Athena + Contest of Athena & Poseidon!)
    [-1, 1].forEach((sx) => {
      const { tympanumGeo, rakingCorniceGeo, acroteriaGeo } = createPedimentGableParts(spanZ, P.pedApexH, 1.35);
      tympanumGeo.translate(sx * (xFront - 0.15), yPedBase, 0);
      rakingCorniceGeo.translate(sx * xFront, yPedBase, 0);
      acroteriaGeo.translate(sx * xFront, yPedBase, 0);

      this.registerDeformable(tympanumGeo);
      this.registerDeformable(rakingCorniceGeo);
      this.registerDeformable(acroteriaGeo);

      const tymp = new THREE.Mesh(tympanumGeo, this.tympanumMat);
      const rake = new THREE.Mesh(rakingCorniceGeo, marbleMat);
      const acro = new THREE.Mesh(acroteriaGeo, sculptMat);
      this.tag(tymp, 'pedimentsSculpture', true, true);
      this.tag(rake, 'pedimentsSculpture', true, true);
      this.tag(acro, 'pedimentsSculpture', true, true);
      this.intactOnlyObjs.push(tymp, rake, acro);
      LPed.add(tymp, rake, acro);

      const relief=this.relief(true,spanZ,P.pedApexH);
      relief.position.set(sx*(xFront-.15+1.35/2),yPedBase,0);
      relief.rotation.y=sx<0?Math.PI:0;
      this.tag(relief,'pedimentsSculpture');
      this.intactOnlyObjs.push(relief);
      LPed.add(relief);

      // Surviving Ruin Pediment Corner Stumps (authentic post-1687 West & East corners!)
      [-1, 1].forEach((sz) => {
        const stumpShape = new THREE.Shape();
        stumpShape.moveTo(0, 0);
        stumpShape.lineTo(7.2, 0);
        stumpShape.lineTo(7.2, 1.75);
        stumpShape.closePath();
        const stGeo = new THREE.ExtrudeGeometry(stumpShape, { depth: 1.5, bevelEnabled: false });
        if (sz < 0) stGeo.scale(-1, 1, 1);
        stGeo.rotateY(Math.PI / 2);
        stGeo.translate(sx * xFront - 0.75, yPedBase, sz * (spanZ / 2));
        const stump = new THREE.Mesh(stGeo, marbleMat);
        this.tag(stump, 'pedimentsSculpture', true, true);
        this.ruinOnlyObjs.push(stump);
        LPed.add(stump);
      });
    });

    // B) EXPOSED CEDAR TIMBER PROP-AND-LINTEL ROOF STRUCTURE & MARBLE COFFERED PTEROMA CEILINGS!
    const timG = new THREE.Group();
    const roofLenX = (xFront - 0.6) * 2; // ~66.3 m
    const roofHalfW = spanZ / 2;

    // Central Ridge Beam (Koryphaios) + 4 Longitudinal Purlins spanning West -> East
    [
      { z: 0, y: yPedBase + P.pedApexH - 0.45, w: 0.75, h: 0.82 },
      { z: -5.5, y: yPedBase + P.pedApexH * 0.64, w: 0.56, h: 0.62 },
      { z: 5.5, y: yPedBase + P.pedApexH * 0.64, w: 0.56, h: 0.62 },
      { z: -10.8, y: yPedBase + P.pedApexH * 0.30, w: 0.52, h: 0.56 },
      { z: 10.8, y: yPedBase + P.pedApexH * 0.30, w: 0.52, h: 0.56 },
    ].forEach(({ z, y, w, h }) => {
      const geo = createSubdividedSlab(roofLenX, h, w, 28, 1);
      geo.translate(0, y, z);
      this.registerDeformable(geo);
      timG.add(new THREE.Mesh(geo, cedarMat));
    });

    // 15 Heavy Transverse Cedar Tie-Beams + Vertical Props resting directly over the interior Cella Colonnades!
    for (let bx = -28; bx <= 28; bx += 4.0) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.68, 21.8), cedarMat);
      tie.position.set(bx, yPedBase - 0.42, 0);
      timG.add(tie);

      // Authentic Greek prop-and-lintel vertical timber posts supporting purlins & ridge!
      [
        { z: 0, h: P.pedApexH - 0.35 },
        { z: -5.5, h: P.pedApexH * 0.62 },
        { z: 5.5, h: P.pedApexH * 0.62 },
      ].forEach(({ z, h }) => {
        const prop = new THREE.Mesh(new THREE.BoxGeometry(0.42, h, 0.42), cedarMat);
        prop.position.set(bx, yPedBase - 0.1 + h / 2, z);
        timG.add(prop);
      });
    }

    // Coffered Marble Ceiling Slabs covering the North & South Pteroma ambulatory walkways!
    [-1, 1].forEach((sz) => {
      const pterGeo = createSubdividedSlab(roofLenX, 0.38, 4.4, 24, 2);
      pterGeo.translate(0, P.entabBaseY + 1.55, sz * 12.6);
      this.registerDeformable(pterGeo);
      timG.add(new THREE.Mesh(pterGeo, cofferMat));
    });

    this.tag(timG, 'timberRoofTruss', true, true);
    this.intactOnlyObjs.push(timG);
    LTim.add(timG);

    // C) PENTELIC MARBLE ROOF TILES (2 Gable Slopes at 13.3° + Ridge Kalypteres + Flank Antefixes!)
    const slopeAng = Math.atan2(P.pedApexH, roofHalfW);
    const slopeLen = Math.hypot(roofHalfW + 0.55, P.pedApexH + 0.14);
    const roofG = new THREE.Group();

    [-1, 1].forEach((sz) => {
      const sGeo = new THREE.BoxGeometry(roofLenX + 1.4, 0.36, slopeLen, 30, 1, 8);
      sGeo.rotateX(sz * slopeAng);
      sGeo.translate(0, yPedBase + P.pedApexH * 0.5 + 0.42, sz * (roofHalfW * 0.5 + 0.15));
      this.registerDeformable(sGeo);
      roofG.add(new THREE.Mesh(sGeo, tileMat));

      // Row of carved marble Palmette Antefixes along the North & South flank eaves!
      const antGeo = palmette(.482);
      const covers: THREE.BufferGeometry[]=[];
      const relief: THREE.BufferGeometry[]=[];
      for (let ax = -32.76; ax <= 32.8; ax += .936) {
        relief.push(antGeo.clone().translate(ax,yPedBase+.482,sz*(roofHalfW+.35)));
        const cover = new THREE.CylinderGeometry(.11,.11,slopeLen,7,1,false,-Math.PI/2,Math.PI);
        cover.rotateX(-Math.PI/2+sz*slopeAng).translate(ax,yPedBase+P.pedApexH*.5+.593,sz*(roofHalfW*.5+.15));
        covers.push(cover);
      }
      const coverGeo=mergeSafe(covers);
      const reliefGeo=mergeSafe(relief);
      this.registerDeformable(coverGeo);
      this.registerDeformable(reliefGeo);
      roofG.add(new THREE.Mesh(coverGeo,marbleMat),new THREE.Mesh(reliefGeo,marbleMat));
    });

    // Carved marble Ridge Cap (Koryphaios cover tiles)
    const ridgeGeo = createSubdividedSlab(roofLenX + 1.6, 0.42, 0.78, 28, 1);
    ridgeGeo.translate(0, yPedBase + P.pedApexH + 0.62, 0);
    this.registerDeformable(ridgeGeo);
    roofG.add(new THREE.Mesh(ridgeGeo, marbleMat));

    this.tag(roofG, 'marbleRoofTiles', true, true);
    this.intactOnlyObjs.push(roofG);
    LRof.add(roofG);
  }

  // ─── 4. SEKOS / CELLA: PRONAOS, OPISTHODOMOS, 160m IONIC FRIEZE, NAOS U-COLONNADE, ATHENA & IONIC TREASURY ───
  private buildCellaNaosTreasuryAndAthena() {
    const LCel = this.layers.cellaWalls;
    const LFri = this.layers.panathenaicFrieze;
    const LAth = this.layers.athenaParthenos;

    const wallMat = this.pbrMat('cellaNaosUColonnade', this.textures.pentelicWall, { roughness: 0.56, bumpScale: 0.08 });
    const floorMat = this.pbrMat('cellaNaosUColonnade', this.textures.pentelicFloor, { roughness: 0.5 });
    const doricInnerMat = this.pbrMat('cellaNaosUColonnade', this.textures.pentelicColumn, { roughness: 0.52 });
    const ionicMat = this.pbrMat('westTreasuryIonic', this.textures.pentelicColumn, { color: 0xf0eadf, roughness: 0.46 });
    const bronzeDoorMat = this.pbrMat('pronaosOpisthodomos', null, { color: 0x3b2f24, roughness: 0.48, metalness: 0.55 });
    const poolMat = this.pbrMat('athenaParthenos', null, { color: 0x243438, roughness: 0.08, metalness: 0.28 });
    const goldMat = this.pbrMat('athenaParthenos', this.textures.goldDrapery, { color: 0xedc45c, roughness: 0.26, metalness: 0.78 });
    const ivoryMat = this.pbrMat('athenaParthenos', null, { color: 0xf7efe0, roughness: 0.36 });
    const pedMat = this.pbrMat('athenaParthenos', this.textures.pentelicWall, { color: 0xeae3d5, roughness: 0.46 });

    this.friezeBandMat = this.pbrMat('panathenaicFrieze', this.textures.panathenaicFrieze, { roughness: 0.5, bumpScale: 0.14 });

    const yF = P.cellaFloorY; // 2.28 m
    const wallH = 11.45;      // Wall rises to y = 13.73 m
    const wallT = 1.15;

    // Raised 2-step Inner Sekos Platform (57.2 × 21.7 m, y = 1.56 -> 2.28 m)
    const cellaPodium = new THREE.Mesh(
      createSubdividedSlab(P.cellaHalfL * 2, yF - P.krepisH, P.cellaHalfW * 2, 28, 12),
      floorMat,
    );
    cellaPodium.geometry.translate(0, P.krepisH + (yF - P.krepisH) / 2, 0);
    this.registerDeformable(cellaPodium.geometry);
    this.tag(cellaPodium, 'cellaNaosUColonnade', true, true);
    LCel.add(cellaPodium);

    // ── A) OUTER CELLA WALLS (North, South, East Entrance with monumental doorway, West Entrance, & Solid Partition!) ──
    const addWall = (x0: number, x1: number, z0: number, z1: number, h: number, collapseInRuin = false, y0 = yF) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), wallMat);
      m.position.set((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2);
      this.tag(m, 'cellaNaosUColonnade', true, true);
      if (collapseInRuin) this.intactOnlyObjs.push(m);
      LCel.add(m);
    };

    // North & South flank cella walls (x = -24.4 -> +24.4 m, with short projecting antae ends!)
    // Split so center sections collapse in Ruin mode while West wall & East portal piers survive!
    [-1, 1].forEach((sz) => {
      const z0 = sz > 0 ? P.cellaHalfW - wallT : -P.cellaHalfW;
      const z1 = sz > 0 ? P.cellaHalfW : -P.cellaHalfW + wallT;
      addWall(-24.4, -15.5, z0, z1, wallH, false);
      addWall(-15.5, 16.5, z0, z1, wallH, true); // Shattered during 1687 powder magazine blast!
      addWall(16.5, 24.4, z0, z1, wallH, false);
    });

    // Solid Transverse Partition Wall separating East Naos from West Treasury ("The Parthenon") at x = -8.2 m!
    addWall(-8.8, -7.6, -P.cellaHalfW + wallT, P.cellaHalfW - wallT, wallH, true);

    // East Entrance Wall (x = +21.6 m) with towering monumental Bronze Portal (W = 4.9 m, H = 9.4 m!)
    addWall(21.0, 22.2, -P.cellaHalfW + wallT, -2.45, wallH, false);
    addWall(21.0, 22.2, 2.45, P.cellaHalfW - wallT, wallH, false);
    addWall(21.0, 22.2, -2.45, 2.45, wallH - 9.2, true, yF + 9.2);

    // West Entrance Wall (x = -21.6 m) into the Ionic Treasury with monumental Bronze Portal!
    addWall(-22.2, -21.0, -P.cellaHalfW + wallT, -2.45, wallH, false);
    addWall(-22.2, -21.0, 2.45, P.cellaHalfW - wallT, wallH, false);
    addWall(-22.2, -21.0, -2.45, 2.45, wallH - 9.2, false, yF + 9.2);

    // Sculpted Open Tall Bronze Door Leaves (East Naos & West Treasury)
    [-21.2, 21.2].forEach((dx) => {
      const dir = dx > 0 ? -1 : 1;
      [-2.35, 2.35].forEach((dz) => {
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.15, 8.8, 0.22), bronzeDoorMat);
        leaf.position.set(dx + dir * 1.15, yF + 4.4, dz - Math.sign(dz) * 0.25);
        this.tag(leaf, 'pronaosOpisthodomos', true, true);
        this.intactOnlyObjs.push(leaf);
        LFri.add(leaf);
      });
    });

    // ── B) AMPHIPROSTYLE HEXASTYLE PRONAOS (EAST) & OPISTHODOMOS (WEST) + 160m PANATHENAIC IONIC FRIEZE! ──
    const porchColGeo = createDoricColumnGeo(9.85, 0.82, 0.64, 20, 0.014);
    const porchZs = [-9.6, -5.76, -1.92, 1.92, 5.76, 9.6];
    [-1, 1].forEach((sx) => {
      const px = sx * 27.1;
      porchZs.forEach((pz) => {
        const c = new THREE.Mesh(porchColGeo, doricInnerMat);
        c.position.set(px, yF, pz);
        this.tag(c, 'pronaosOpisthodomos', true, true);
        LFri.add(c);
      });
      // Porch Inner Architrave supporting the Panathenaic Ionic Frieze
      const pArch = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.15, P.cellaHalfW * 2), wallMat);
      pArch.position.set(px, yF + 9.85 + 0.575, 0);
      this.tag(pArch, 'pronaosOpisthodomos', true, true);
      LFri.add(pArch);
    });

    // Continuous 160 m PANATHENAIC IONIC FRIEZE wrapping all 4 upper exterior walls of the Sekos!
    const yPan = yF + 11.0;
    const hPan = 1.05;
    const fE = new THREE.Mesh(new THREE.BoxGeometry(0.18, hPan, P.cellaHalfW * 2), this.friezeBandMat);
    fE.position.set(27.85, yPan + hPan / 2, 0);
    const fW = new THREE.Mesh(new THREE.BoxGeometry(0.18, hPan, P.cellaHalfW * 2), this.friezeBandMat);
    fW.position.set(-27.85, yPan + hPan / 2, 0);
    const fN = new THREE.Mesh(new THREE.BoxGeometry(55.7, hPan, 0.18), this.friezeBandMat);
    fN.position.set(0, yPan + hPan / 2, -P.cellaHalfW - 0.09);
    const fS = new THREE.Mesh(new THREE.BoxGeometry(55.7, hPan, 0.18), this.friezeBandMat);
    fS.position.set(0, yPan + hPan / 2, P.cellaHalfW + 0.09);
    [fE, fW, fN, fS].forEach((m) => {
      this.tag(m, 'panathenaicFrieze', true, true);
      if (m === fN || m === fS) this.intactOnlyObjs.push(m);
      LFri.add(m);
    });

    // ── C) TWO-TIER U-SHAPED DORIC COLONNADE INSIDE THE NAOS (23 COLUMNS PER TIER!) ──
    const lowH = 6.75;
    const midArchH = 0.78;
    const upH = 4.05;
    const lowUColGeo = createDoricColumnGeo(lowH, 0.56, 0.44, 16, 0.01);
    const upUColGeo = createDoricColumnGeo(upH, 0.42, 0.34, 16, 0.008);

    const uCoords: [number, number][] = [];
    // 10 columns along North (z = -5.65) and South (z = +5.65) from x = -4.2 to +18.3 m
    for (let i = 0; i < 10; i++) {
      const ux = -4.2 + i * 2.5;
      uCoords.push([ux, -5.65], [ux, 5.65]);
    }
    // 3 intermediate rear columns closing the U behind Athena Parthenos (x = -4.2 m)
    [-2.82, 0, 2.82].forEach((uz) => uCoords.push([-4.2, uz]));

    const uG = new THREE.Group();
    uCoords.forEach(([ux, uz]) => {
      const c1 = new THREE.Mesh(lowUColGeo, doricInnerMat);
      c1.position.set(ux, yF, uz);
      const c2 = new THREE.Mesh(upUColGeo, doricInnerMat);
      c2.position.set(ux, yF + lowH + midArchH, uz);
      uG.add(c1, c2);
    });
    // Continuous U-shaped Intermediate & Upper Architraves tying the two-story interior colonnade!
    [yF + lowH + midArchH / 2, yF + lowH + midArchH + upH + 0.35].forEach((ay) => {
      [-5.65, 5.65].forEach((uz) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(23.6, midArchH, 1.05), wallMat);
        b.position.set(7.05, ay, uz);
        uG.add(b);
      });
      const bRear = new THREE.Mesh(new THREE.BoxGeometry(1.05, midArchH, 12.35), wallMat);
      bRear.position.set(-4.2, ay, 0);
      uG.add(bRear);
    });
    this.tag(uG, 'cellaNaosUColonnade', true, true);
    this.intactOnlyObjs.push(uG);
    LCel.add(uG);

    // ── D) WEST TREASURY CHAMBER ("THE PARTHENON") WITH 4 SOARING SLENDER IONIC COLUMNS! ──
    const ionicGeo = createIonicTreasuryColumnGeo(11.65, 0.58);
    const ionicG = new THREE.Group();
    [
      [-17.4, -3.7], [-17.4, 3.7],
      [-12.2, -3.7], [-12.2, 3.7],
    ].forEach(([ix, iz]) => {
      const ic = new THREE.Mesh(ionicGeo, ionicMat);
      ic.position.set(ix, yF, iz);
      ionicG.add(ic);
    });
    this.tag(ionicG, 'westTreasuryIonic', true, true);
    this.intactOnlyObjs.push(ionicG);
    LCel.add(ionicG);

    // ── E) PHIDIAS'S COLOSSAL CHRYSELEPHANTINE ATHENA PARTHENOS (H = 11.5 m) & REFLECTING BASIN! ──
    const athG = new THREE.Group();
    const { goldGeo, ivoryGeo, pedestalGeo } = createAthenaParthenosParts();
    const aGold = new THREE.Mesh(goldGeo, goldMat);
    const aIvory = new THREE.Mesh(ivoryGeo, ivoryMat);
    const aPed = new THREE.Mesh(pedestalGeo, pedMat);
    // Positioned heroically at x = +2.2 m, z = 0 facing East (+X) toward the rising sun!
    [aGold, aIvory, aPed].forEach((m) => m.position.set(2.2, yF, 0));
    athG.add(aGold, aIvory, aPed);

    // Shallow dark reflecting olive-oil/water basin lifted cleanly above the optically-cambered cella floor!
    const basinG = new THREE.Group();
    const basinRim = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.24, 6.8), pedMat);
    basinRim.position.set(0, 0.12, 0);
    const basinWater = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.2, 6.2), poolMat);
    basinWater.position.set(0, 0.17, 0);
    basinG.add(basinRim, basinWater);
    basinG.position.set(11.2, yF + 0.04, 0);
    this.entabItems.push({ obj: basinG, x: 11.2, z: 0, baseY: yF + 0.04, collapseInRuin: true });
    athG.add(basinG);

    // Lift Athena pedestal slightly with optical curvature at x = +2.2, z = 0 so she never clips the curved floor!
    const statueWrap = this.athena;
    [aGold, aIvory, aPed].forEach((m) => {
      athG.remove(m);
      m.position.set(0, 0, 0);
      statueWrap.add(m);
    });
    statueWrap.position.set(2.2, yF, 0);
    this.entabItems.push({ obj: statueWrap, x: 2.2, z: 0, baseY: yF, collapseInRuin: true });
    athG.add(statueWrap);

    this.tag(athG, 'athenaParthenos', true, true);
    this.intactOnlyObjs.push(athG);
    LAth.add(athG);
    const throne=this.relief(false,6.83,10.75);
    throne.position.set(-1.92,.75,0);
    this.zeus.add(throne);
    for(const [w,h,d,y] of [[7.55,.18,5.64,.09],[7.24,.44,5.33,.4],[7.48,.13,5.57,.685]]){
      const base=new THREE.Mesh(new THREE.BoxGeometry(d,h,w),pedMat);
      base.position.y=y;
      this.zeus.add(base);
    }
    this.zeus.position.set(2.2,yF,0);
    this.entabItems.push({obj:this.zeus,x:2.2,z:0,baseY:yF,collapseInRuin:true});
    this.tag(this.zeus,'zeus');
    this.zeus.visible=false;
    athG.add(this.zeus);
  }

  // ─── 5. FALLEN PENTELIC MARBLE COLUMN DRUMS (AUTHENTIC RUIN MODE DETAIL) ───
  private buildRuinDebris() {
    const L = this.layers.peristyle;
    const drumMat = this.pbrMat('peristyleColumns', this.textures.pentelicColumn, { roughness: 0.7 });
    const debrisG = new THREE.Group();
    const drumGeo = new THREE.CylinderGeometry(0.88, 0.92, 0.95, 20);
    [
      [-8, 19.2, 0.4, 1.4], [-5.2, 20.4, 0.9, 1.5], [-1.5, 18.8, 0.2, 0.0],
      [2.8, 21.1, 1.1, 1.5], [6.4, 19.5, 0.7, 1.4], [10.5, 20.0, 0.3, 0.0],
      [-2.0, 12.0, 0.6, 1.5], [4.5, 9.8, 1.2, 0.0],
    ].forEach(([dx, dz, ry, rx]) => {
      const m = new THREE.Mesh(drumGeo, drumMat);
      m.position.set(dx, rx > 0.5 ? -0.6 : -0.8, dz);
      m.rotation.set(rx, ry, 0);
      debrisG.add(m);
    });
    this.tag(debrisG, 'peristyleColumns', true, true);
    this.ruinOnlyObjs.push(debrisG);
    L.add(debrisG);
  }

  // ─── 6. LIVE ANALYTICAL 4:9 PROPORTION & PENROSE OPTICAL REFINEMENT OVERLAY ───
  private rebuildOpticalOverlay() {
    const L = this.layers.opticalOverlay;
    while (L.children.length > 0) {
      const ch = L.children[0];
      L.remove(ch);
      if ((ch as THREE.Line).geometry) (ch as THREE.Line).geometry.dispose();
    }

    const brightMat = new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.95 });
    const faintMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.6 });
    const scale = this.opticalScale;

    // 1) Actual Curved Stylobate Flank & Front Arcs vs. Dead-Flat Theoretical Reference Lines!
    const sPtsFlank: THREE.Vector3[] = [];
    const ePtsFlank: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = -P.halfL + (P.styloL * i) / 40;
      const dy = evalOpticalLift(x, P.halfW, scale);
      sPtsFlank.push(new THREE.Vector3(x, P.krepisH + dy + 0.08, P.halfW + 0.12));
      ePtsFlank.push(new THREE.Vector3(x, P.entabTopY + dy + 0.08, P.halfW + 0.35));
    }
    L.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(sPtsFlank), brightMat));
    L.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ePtsFlank), brightMat));

    // Dead-flat theoretical reference lines (highlights exact camber rise!)
    L.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-P.halfL, P.krepisH + 0.08, P.halfW + 0.12),
          new THREE.Vector3(P.halfL, P.krepisH + 0.08, P.halfW + 0.12),
        ]),
        faintMat,
      ),
    );

    // East Front Curved Stylobate & Entablature Arcs + Dead-Flat Reference
    const sPtsFront: THREE.Vector3[] = [];
    const ePtsFront: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const z = -P.halfW + (P.styloW * i) / 24;
      const dy = evalOpticalLift(P.halfL, z, scale);
      sPtsFront.push(new THREE.Vector3(P.halfL + 0.12, P.krepisH + dy + 0.08, z));
      ePtsFront.push(new THREE.Vector3(P.halfL + 0.35, P.entabTopY + dy + 0.08, z));
    }
    L.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(sPtsFront), brightMat));
    L.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ePtsFront), brightMat));
    L.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(P.halfL + 0.12, P.krepisH + 0.08, -P.halfW),
          new THREE.Vector3(P.halfL + 0.12, P.krepisH + 0.08, P.halfW),
        ]),
        faintMat,
      ),
    );

    // 2) Converging Column Inclination Rays rising above corner & front columns!
    const tiltRad = Math.atan((P.inwardTilt * scale) / P.colH);
    const rayPts: THREE.Vector3[] = [];
    this.peristyleCols.forEach(({ x, z, isCorner }) => {
      if (!isCorner && Math.abs(x) < P.halfL - 2 && Math.abs(z) > 10 && Math.abs(x) > 3) return;
      const y0 = P.krepisH + evalOpticalLift(x, z, scale);
      const rayH = 26;
      const dx = Math.abs(x) > P.halfL - 2.5 ? -Math.sign(x) * Math.sin(tiltRad) * rayH : 0;
      const dz = Math.abs(z) > P.halfW - 2.5 ? -Math.sign(z) * Math.sin(tiltRad) * rayH : 0;
      rayPts.push(new THREE.Vector3(x, y0, z), new THREE.Vector3(x + dx, y0 + rayH, z + dz));
    });
    L.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rayPts), faintMat));

    // 3) Canonical 4 : 9 Modular Grid across the Stylobate Plan (9 units along X × 4 units along Z!)
    const yG = P.krepisH + evalOpticalLift(0, 0, scale) + 0.25;
    const gridPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 9; i++) {
      const gx = -P.halfL + (P.styloL * i) / 9;
      gridPts.push(new THREE.Vector3(gx, yG, -P.halfW), new THREE.Vector3(gx, yG, P.halfW));
    }
    for (let j = 0; j <= 4; j++) {
      const gz = -P.halfW + (P.styloW * j) / 4;
      gridPts.push(new THREE.Vector3(-P.halfL, yG, gz), new THREE.Vector3(P.halfL, yG, gz));
    }
    L.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gridPts), faintMat));
  }

  // ─── 7. GRID, 2D PLAN & DIMENSIONS ───
  private buildGrid(): THREE.Group {
    const g = new THREE.Group();
    const grid = new THREE.GridHelper(180, 36, 0x62626d, 0x34343c);
    grid.position.y = -1.72;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.3;
    g.add(grid);
    return g;
  }

  private buildPlanDrawing(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55 });
    const rect = (w: number, d: number, y: number) => {
      const pts = [
        new THREE.Vector3(-w / 2, y, -d / 2),
        new THREE.Vector3(w / 2, y, -d / 2),
        new THREE.Vector3(w / 2, y, d / 2),
        new THREE.Vector3(-w / 2, y, d / 2),
        new THREE.Vector3(-w / 2, y, -d / 2),
      ];
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
    };
    rect(P.styloL, P.styloW, 0.35);
    rect(P.cellaHalfL * 2, P.cellaHalfW * 2, 0.38);
    return g;
  }

  private buildDimensions() {
    const lineMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.72 });
    const addDim = (a: THREE.Vector3, b: THREE.Vector3, label: string, offset = new THREE.Vector3()) => {
      this.dimsGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), lineMat));
      const div = document.createElement('div');
      div.className = 'harq-dim-label';
      div.textContent = label;
      const obj = new CSS2DObject(div);
      obj.position.copy(a).add(b).multiplyScalar(0.5).add(offset);
      this.dimsGroup.add(obj);
    };

    // Positioned cleanly in upper/margin sky space with ZERO HUD card overlap!
    addDim(new THREE.Vector3(-P.halfL, 21.4, -P.halfW - 2), new THREE.Vector3(P.halfL, 21.4, -P.halfW - 2), 'Estilóbato 69,50 m (17 col. · 9 módulos)', new THREE.Vector3(0, 1.4, 0));
    addDim(new THREE.Vector3(P.halfL + 4.5, 21.4, -P.halfW), new THREE.Vector3(P.halfL + 4.5, 21.4, P.halfW), 'Frente 30,88 m (8 col. · 4 módulos)', new THREE.Vector3(0, 1.4, 0));
    addDim(new THREE.Vector3(P.halfL + 4.5, 0, P.halfW), new THREE.Vector3(P.halfL + 4.5, 19.2, P.halfW), 'H total = 19,20 m', new THREE.Vector3(4.2, 0, 0));
  }

  // ───────────────────────────── PUBLIC API ─────────────────────────────

  /**
   * Live Penrose Optical Refinements Amplifier (`0` = rigid flat theoretical, `1` = authentic Penrose survey, `10` = didactic exaggeration!)
   */
  public setOpticalScale(scale: number) {
    this.studio?.invalidate();
    this.opticalScale = Math.max(0, Math.min(10, scale));

    // 1) Deform every horizontal structural course (Krepis, Stylobate, Entablature, Pediments, Roof!)
    this.deformables.forEach((rec) => {
      deformGeoOptical(rec.geo, rec.basePos, this.opticalScale, rec.worldOffset);
    });

    // 2) Lift & tilt all 46 Peristyle Doric columns inward (corners diagonally!)
    const tiltRad = Math.atan((P.inwardTilt * this.opticalScale) / P.colH);
    this.peristyleCols.forEach(({ mesh, x, z, baseY }) => {
      const dy = evalOpticalLift(x, z, this.opticalScale);
      mesh.position.y = baseY + dy;
      const isEndX = Math.abs(x) > P.halfL - 2.5;
      const isEndZ = Math.abs(z) > P.halfW - 2.5;
      mesh.rotation.z = isEndX ? Math.sign(x) * tiltRad : 0;
      mesh.rotation.x = isEndZ ? -Math.sign(z) * tiltRad : 0;
    });

    // 3) Keep every sculpted triglyph, metope, regula, mutule & gilded shield locked onto the curved entablature!
    this.entabItems.forEach(({ obj, x, z, baseY }) => {
      obj.position.y = baseY + evalOpticalLift(x, z, this.opticalScale);
    });

    // 4) Update live analytical curves & converging rays!
    this.rebuildOpticalOverlay();
  }

  public setMode(mode: ParthenonMode) {
    this.studio?.invalidate();
    this.mode = mode;
    const isPoly = mode === 'polychrome';
    const isRuin = mode === 'ruin';

    // Visibility toggles for Intact vs. Ruin vs. Polychromy-exclusive details
    this.intactOnlyObjs.forEach((o) => (o.visible = !isRuin));
    this.ruinOnlyObjs.forEach((o) => (o.visible = isRuin));
    this.polychromeOnlyObjs.forEach((o) => (o.visible = isPoly));
    this.peristyleCols.forEach((c) => {
      c.mesh.visible = !(isRuin && c.collapseInRuin);
    });
    this.entabItems.forEach((item) => {
      if (item.obj===this.athena||item.obj===this.zeus||this.polychromeOnlyObjs.includes(item.obj)) return;
      item.obj.visible = !(isRuin && item.collapseInRuin);
    });

    // Live Polychromy PBR Swap (Egyptian Blue Triglyphs/Mutules + Cinnabar Red Metope/Pediment Grounds!)
    if (this.renderMode === 'material') {
      if (isPoly) {
        this.triglyphMat.map = this.textures.pentelicBlue.map;
        this.triglyphMat.bumpMap = this.textures.pentelicBlue.bumpMap;
        this.triglyphMat.color.setHex(0xffffff);
        this.metopeBackMat.map = this.textures.pentelicWall.map;
        this.metopeBackMat.color.setHex(0xe4ccae);
        this.tympanumMat.map = this.textures.pentelicWall.map;
        this.tympanumMat.color.setHex(0xd0b699);
        this.friezeBandMat.color.setHex(0xf2e4c8);
      } else {
        this.triglyphMat.map = this.textures.pentelicWall.map;
        this.triglyphMat.bumpMap = this.textures.pentelicWall.bumpMap;
        this.triglyphMat.color.setHex(0xffffff);
        this.metopeBackMat.map = this.textures.pentelicWall.map;
        this.metopeBackMat.color.setHex(0xd9d1c2);
        this.tympanumMat.map = this.textures.pentelicWall.map;
        this.tympanumMat.color.setHex(0xddd4c4);
        this.friezeBandMat.color.setHex(0xffffff);
      }
      this.triglyphMat.needsUpdate = true;
      this.metopeBackMat.needsUpdate = true;
      this.tympanumMat.needsUpdate = true;
      this.friezeBandMat.needsUpdate = true;
    }

    // Update cached original props so toggling Maqueta -> PBR restores current polychromy accurately!
    const syncOrig = (mat: THREE.MeshStandardMaterial) => {
      const rec = this.originalMatProps.get(mat);
      if (rec) {
        rec.map = mat.map;
        rec.bumpMap = mat.bumpMap;
        rec.color = mat.color.getHex();
      }
    };
    if (this.renderMode === 'material') {
      syncOrig(this.triglyphMat);
      syncOrig(this.metopeBackMat);
      syncOrig(this.tympanumMat);
      syncOrig(this.friezeBandMat);
    }
  }

  public setTheme(theme: 'dark' | 'light') {
    this.opts.theme=theme;
    this.studio?.invalidate();
    const dark = theme === 'dark';
    this.scene.background = new THREE.Color(dark ? 0x0a0a0e : 0xf0f1f4);
    this.scene.fog = new THREE.Fog(dark ? 0x0a0a0e : 0xf0f1f4, 180, 460);
    (this.ground.material as THREE.MeshStandardMaterial).color.setHex(dark ? 0x222228 : 0xdadce2);
    this.hemi.intensity = dark ? 0.72 : 0.88;
  }

  public setRenderMode(mode: ParthenonRenderMode) {
    this.monochrome = mode === 'maqueta';
    this.studio?.invalidate();
    this.renderMode = mode;
    this.originalMatProps.forEach((orig, mat) => {
      if (mode === 'maqueta') {
        mat.map = null;
        mat.bumpMap = null;
        mat.roughnessMap = null;
        mat.color.setHex(0xebe9e4);
        mat.roughness = 0.86;
        mat.metalness = 0.0;
      } else {
        mat.map = orig.map;
        mat.bumpMap = orig.bumpMap;
        mat.roughnessMap = orig.roughnessMap;
        mat.color.setHex(orig.color);
        mat.roughness = orig.roughness;
        mat.metalness = orig.metalness;
      }
      mat.needsUpdate = true;
    });
    if (mode === 'material') this.setMode(this.mode);
    this.refreshHighlight();
  }

  public setLayerVisible(key: ParthenonLayerKey, visible: boolean) {
    this.studio?.invalidate();
    this.layerVisibility[key] = visible;
    if (this.layers[key]) this.layers[key].visible = visible;
  }

  public setExploded(amount: number) {
    this.studio?.invalidate();
    this.layers.marbleRoof.position.y = amount * 18;
    this.layers.timberTruss.position.y = amount * 12;
    this.layers.pediments.position.y = amount * 9;
    this.layers.doricEntablature.position.y = amount * 6;
    this.layers.panathenaicFrieze.position.y = amount * 3;
    this.layers.peristyle.position.y = amount * 1.5;
  }

  public setExtrusion(amount: number) {
    this.studio?.invalidate();
    this.extrusion = Math.max(0.015, Math.min(1, amount));
    this.planDrawing.visible=false;
    this.presetPlan=this.extrusion<.24;
    this.setSection(this.sectionOn);
  }

  public setSection(enabled: boolean) {
    this.studio?.invalidate();
    this.sectionOn = enabled;
    const planes = enabled ? [this.clipPlane] : this.presetPlan?[new THREE.Plane(new THREE.Vector3(0,-1,0),4.4)]:[];
    this.studio?.setCut(enabled||this.presetPlan);
    const seen = new Set<THREE.Material>();
    this.root.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (!m) return;
      const mats = Array.isArray(m) ? m : [m];
      mats.forEach((mat) => {
        if (seen.has(mat)) return;
        seen.add(mat);
        mat.clipShadows=true;
        mat.clippingPlanes = planes;
        mat.needsUpdate = true;
      });
    });
    const gMat = this.ground.material as THREE.MeshStandardMaterial;
    gMat.clippingPlanes = planes;
    gMat.needsUpdate = true;
  }

  public setSunHour(hour: number) {
    this.studio?.invalidate();
    const f = THREE.MathUtils.clamp((hour - 6) / 12, 0.05, 0.95);
    const elev = THREE.MathUtils.degToRad(18 + Math.sin(f * Math.PI) * 52);
    const azim = THREE.MathUtils.degToRad(-115 + f * 225);
    const dist = 135;
    this.sun.position.set(
      -Math.cos(elev) * Math.sin(azim) * dist,
      Math.sin(elev) * dist,
      Math.cos(elev) * Math.cos(azim) * dist,
    );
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

  public setCameraPreset(preset: ParthenonCameraPreset) {
    const lenses: Record<string,number>={atriumDetail:71,axialVista:65,peristyleGarden:73,triclinium:65,
      eastFront:46,doricCorner:48,naosInterior:54,opisthodomosIonic:59,ordersDetail:43,interiorBowl:66,hypogeum:62,
      frigidarium:72,caldarium:69,natatio:63,palaestra:65,domeUp:72,naveAxis:62,galleryColonnade:60};
    this.fieldOfView=lenses[preset]??41;
    this.fitStudioLens();
    this.presetPlan = preset === 'plan2d';
    this.studio?.invalidate();
    const hideDims =
      preset === 'doricCorner' ||
      preset === 'naosInterior' ||
      preset === 'opisthodomosIonic' ||
      preset === 'plan2d' ||
      preset === 'section' ||
      preset === 'elevation';
    this.dimsGroup.visible = this.userDimsEnabled && !hideDims;

    const presets: Record<ParthenonCameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
      orbit: { pos: [64, 24, 54], target: [0, 7.5, 0] },
      eastFront: { pos: [66, 2.44, 21], target: [24, 10.1, 0] },           // Heroic East Octastyle Front & Birth of Athena Pediment!
      doricCorner: { pos: [43, 5.35, 23], target: [31, 11.81, 12.5] },     // SE Doric Corner: 20 flutes, echinus, abacus, corner triglyph contraction!
      naosInterior: { pos: [19.8, 3.05, 0.0], target: [2.0, 6.84, 0] },     // Centered between open bronze doors -> full 11.5m Athena + Helmet + 2-tier U-colonnade!
      opisthodomosIonic: { pos: [-9.6, 8.8, 8.8], target: [-16.4, 11.4, -2.0] }, // Wide diagonal view across West Treasury showcasing all 4 Ionic shafts & spiral volute capitals!
      section: { pos: [0, 14.5, 80], target: [0, 8.8, 0] },               // Full Longitudinal E–W Section (Pronaos -> Naos + Athena -> Ionic Treasury -> Roof)!
      plan2d: { pos: [0, 114, 0.1], target: [0, 0, 0] },                  // Top-Down 4:9 Floor Plan comparing directly with ETSA sheet!
      elevation: { pos: [88, 10.2, 0.01], target: [0, 10.2, 0] },         // Pure East Elevation — ideal for watching live Penrose Optical Curvature!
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

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickElement(): string | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, true);
    for (const h of hits) {
      let cur: THREE.Object3D | null = h.object;
      let vis = true;
      while (cur) {
        if (!cur.visible) { vis = false; break; }
        cur = cur.parent;
      }
      if (!vis) continue;
      if (this.presetPlan && h.point.y>4.4) continue;
      if (this.sectionOn && h.point.z > 3.25) continue;
      const id = h.object.userData.elementId as string | undefined;
      if (id && (PARTHENON_ELEMENTS[id]||id==='zeus')) return id;
    }
    return null;
  }

  private onPointerMove = (e: PointerEvent) => {
    if(e.buttons||this.tween||performance.now()-this.hitTime<120) return;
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
    if (Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y) > 6) return;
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
          m.emissiveIntensity = 0.13;
        } else if (isHov) {
          m.emissive.copy(SELECT_COLOR);
          m.emissiveIntensity = 0.06;
        } else {
          m.emissive.setHex(0x000000);
          m.emissiveIntensity = 0;
        }
      });
    });
  }

  get rig(){return {camera:this.camera,scene:this.scene,renderer:this.renderer,controls:this.controls}}
  invalidate=()=>this.studio.invalidate();
  onFrame?:()=>void;
  setLens(fov:number){this.fieldOfView=fov; this.fitStudioLens()}
  private fieldOfView=41;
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
    this.visit.tick();
    if (this.disposed) return;
    if (this.tween) {
      const f = Math.min(1, (performance.now() - this.tween.start) / this.tween.dur);
      const e = easeInOutCubic(f);
      this.camera.position.lerpVectors(this.tween.from, this.tween.to, e);
      this.controls.target.lerpVectors(this.tween.tFrom, this.tween.tTo, e);
      if (f >= 1) this.tween = null;
    }
    this.controls.update();
    this.camera.updateMatrixWorld();
    this.onFrame?.();
    this.studio.style(this.opts.theme,this.monochrome,!this.sectionOn && !this.presetPlan);
    if(!this.studio.render()) return;
    if(this.dimsGroup.visible)this.labelRenderer.render(this.scene, this.camera);
  };

  public capture4K() {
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
    this.plates.forEach(t=>t.dispose());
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
