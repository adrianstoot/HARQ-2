import { VisitControls } from './VisitControls';
import { StudioRender } from './StudioRender';
import * as THREE from 'three';
import { mergeSafe } from './colosseumGeometry';
import { createDoricColumnGeo } from './parthenonGeometry';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {
  TheatreCameraPreset,
  TheatreLayerKey,
  TheatreMode,
} from '@/types/harq';
import { THEATRE_ELEMENTS } from '@/data/theatre';
import { PBRTextureSet } from './pantheonTextures';
import { createTheatreTextureLibrary, TheatreTextureLibrary } from './theatreTextures';
import {
  createArchedBayGeometry,
  createAtticBayGeometry,
  createOrderColumnGeometry,
} from './colosseumGeometry';
import {
  buildGreekKoilonProfile,
  buildRomanCaveaProfile,
  createCircularProfileSweep,
  createClassicalStatueGeo,
  createGreekHillsideTerrainGeo,
  createRadialStairFlightGeo,
  createRomanVomitoriumParts,
  createScaenaColumnPair,
  createTheatreRadialWallGeo,
  TH_SURVEY,
} from './theatreGeometry';

export type TheatreRenderMode = 'material' | 'maqueta';

export interface TheatreSceneOptions {
  theme: 'dark' | 'light';
  quality: 'ultra' | 'balanced';
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
}

const T = TH_SURVEY;
const SELECT_COLOR = new THREE.Color(0xcbd5e1);

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

interface ModeTaggedObject {
  obj: THREE.Object3D;
  scope: 'romanAlways' | 'romanCutawayHide' | 'greekOnly';
}

export class TheatreScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private labelRenderer: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private downPos = { x: 0, y: 0 };
  private opts: TheatreSceneOptions;

  private textures: TheatreTextureLibrary;
  private envRT: THREE.WebGLRenderTarget;

  private root = new THREE.Group();
  private layers: Record<TheatreLayerKey, THREE.Group> = {} as Record<TheatreLayerKey, THREE.Group>;
  private layerVisibility: Record<TheatreLayerKey, boolean> = {
    stageRoof: true,
    scaenaeFrons: true,
    pulpitumStage: true,
    porticusSumma: true,
    caveaSeating: true,
    outerFacade: true,
    radialVaults: true,
    orchestraFloor: true,
    postScaenam: true,
    hillsideTerrain: false,
    analyticVitruvius: false,
  };
  private modeObjects: ModeTaggedObject[] = [];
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

  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private stageFillLight: THREE.PointLight;
  private grid: THREE.Group;
  private planDrawing: THREE.Group;
  private dimsGroup = new THREE.Group();
  private romanDimsGroup = new THREE.Group();
  private greekDimsGroup = new THREE.Group();
  private ground: THREE.Mesh;

  // Axial North-South Section Cut at X = +1.05 m (slices cleanly through an open vaulted bay & center of Valva Regia!)
  private clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1.05);
  private sectionOn = false;
  private userDimsEnabled = true;
  private mode: TheatreMode = 'romanIntact';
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

  constructor(container: HTMLElement, opts: TheatreSceneOptions) {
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

    this.camera = new THREE.PerspectiveCamera(39, w / h, 0.4, 1400);
    this.camera.position.set(82, 54, -84);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 10, -4);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 6.0;
    this.controls.maxDistance = 360;
    this.controls.maxPolarAngle = Math.PI * 0.993;

    // Lighting Rig
    this.hemi = new THREE.HemisphereLight(0xf2f6fb, 0x52483e, 0.72);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff7ea, 2.7);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -95; sc.right = 95; sc.top = 95; sc.bottom = -95; sc.near = 5; sc.far = 360;
    const smSize = opts.quality === 'ultra' ? 4096 : 2048;
    this.sun.shadow.mapSize.set(smSize, smSize);
    this.sun.shadow.bias = -0.00045;
    this.sun.shadow.normalBias = 0.045;
    this.scene.add(this.sun, this.sun.target);
    this.sun.target.position.set(0, 4, 0);

    // Soft calibrated bounce illuminating the marble Scaenae Frons beneath the overhanging Tornavoz roof!
    this.stageFillLight = new THREE.PointLight(0xfff4e4, 65, 95, 1.35);
    this.stageFillLight.position.set(0, 14, -4);
    this.scene.add(this.stageFillLight);

    this.textures = createTheatreTextureLibrary();

    this.ground = new THREE.Mesh(
      new THREE.CircleGeometry(320, 96),
      new THREE.MeshStandardMaterial({ color: 0x26262c, roughness: 0.96, metalness: 0 }),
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

    this.studio = new StudioRender(this.renderer,this.scene,this.camera,this.sun,this.ground,opts.quality==='ultra','teatro',120);
    this.controls.addEventListener('change',this.studio.motion);
    this.controls.addEventListener('start',()=>{ this.tween=null; });
    this.setTheme(opts.theme);
    this.setSunHour(14.0);
    (Object.keys(this.layerVisibility) as TheatreLayerKey[]).forEach((k) => {
      this.layers[k].visible = this.layerVisibility[k];
    });
    this.setMode('romanIntact');
    this.setExtrusion(1);

    const el = this.renderer.domElement;
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointerup', this.onPointerUp);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);

    this.visit = new VisitControls(this.renderer,this.camera,this.controls,31,()=>this.studio.invalidate());
    this.fitStudioLens();
    this.renderer.setAnimationLoop(this.loop);
  }

  private pbrMat(
    elementId: string,
    texSet: PBRTextureSet | null,
    opts: { color?: number; roughness?: number; metalness?: number; bumpScale?: number; side?: THREE.Side } = {},
  ): THREE.MeshStandardMaterial {
    const color = opts.color ?? 0xffffff;
    const roughness = opts.roughness ?? 0.72;
    const metalness = opts.metalness ?? 0.0;
    const map = texSet?.map ?? null;
    const bumpMap = texSet?.bumpMap ?? null;
    const roughnessMap = texSet?.roughnessMap ?? null;

    const m = new THREE.MeshStandardMaterial({
      color,
      map,
      bumpMap,
      bumpScale: opts.bumpScale ?? 0.09,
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

  private registerMode(obj: THREE.Object3D, scope: ModeTaggedObject['scope']) {
    this.modeObjects.push({ obj, scope });
  }

  private buildAllLayers() {
    const keys: TheatreLayerKey[] = [
      'stageRoof',
      'scaenaeFrons',
      'pulpitumStage',
      'porticusSumma',
      'caveaSeating',
      'outerFacade',
      'radialVaults',
      'orchestraFloor',
      'postScaenam',
      'hillsideTerrain',
      'analyticVitruvius',
    ];
    keys.forEach((k) => {
      const g = new THREE.Group();
      g.name = k;
      this.layers[k] = g;
      this.root.add(g);
    });

    this.buildRomanOuterFacadeAndVaults();
    this.buildRomanCaveaOrchestraAndPorticus();
    this.buildRomanScaenaeFronsAndPulpitum();
    this.buildPorticusPostScaenam();
    this.buildGreekTheatreComparison();
    this.buildVitruviusDiagrams();
  }

  // ─── 1. ROMAN SEMICIRCULAR OUTER FACADE (MARCELLUS 3 ORDERS) & RADIAL VAULTED SUBSTRUCTURE ───
  private buildRomanOuterFacadeAndVaults() {
    const LFac = this.layers.outerFacade;
    const LVlt = this.layers.radialVaults;

    const travMat = this.pbrMat('outerFacadeMarcellus', this.textures.travertineAshlar, { roughness: 0.78, bumpScale: 0.12 });
    const travColMat = this.pbrMat('outerFacadeMarcellus', this.textures.carraraMarble, { color: 0xe6dfd2, roughness: 0.7 });
    const tufaMat = this.pbrMat('radialVaultsAditus', this.textures.romanTufa, { roughness: 0.9, bumpScale: 0.16 });
    const brickMat = this.pbrMat('radialVaultsAditus', this.textures.romanBrick, { roughness: 0.88, bumpScale: 0.14 });

    const N = T.baysRoman; // 36 bays across 180° (step = 5° -> arc width ≈ 4.19 m at R=48m!)
    const bayW = (Math.PI * T.rOutRoman) / N;

    // Reuse sculpted Colosseum classical bay & engaged order column geometries!
    const t1BayGeo = createArchedBayGeometry({ bayW, tierH: T.t1H, depth: 2.1, archW: 2.55, springY: 4.5, parapetH: 0, entablatureH: 1.55 });
    const t2BayGeo = createArchedBayGeometry({ bayW, tierH: T.t2H, depth: 2.0, archW: 2.5, springY: 5.1, parapetH: 1.45, entablatureH: 1.5 });
    const t3BayGeo = createAtticBayGeometry('window', bayW, T.t3H, 1.55);

    const t1ColGeo = createOrderColumnGeometry('tuscan', T.t1H, 1.55, 0);
    const t2ColGeo = createOrderColumnGeometry('ionic', T.t2H, 1.5, 1.45);
    t1ColGeo.scale(0.76, 1, 0.76);
    t2ColGeo.scale(0.74, 1, 0.74);

    // Split cleanly into East Cutaway third (bays 0..11 = 0°..60°) and Main two-thirds (bays 12..35 = 60°..180°)!
    const ranges: { start: number; end: number; scope: 'romanAlways' | 'romanCutawayHide' }[] = [
      { start: 0, end: 12, scope: 'romanCutawayHide' },
      { start: 12, end: N, scope: 'romanAlways' },
    ];

    ranges.forEach(({ start, end, scope }) => {
      const count = end - start;
      const addArcInst = (geo: THREE.BufferGeometry, mat: THREE.Material, y0: number, rPos: number, isPier = false) => {
        const inst = new THREE.InstancedMesh(geo, mat, count);
        const dummy = new THREE.Object3D();
        for (let k = 0; k < count; k++) {
          const i = start + k;
          const th = ((i + (isPier ? 0 : 0.5)) / N) * Math.PI;
          dummy.position.set(rPos * Math.cos(th), y0, -rPos * Math.sin(th));
          dummy.rotation.set(0, Math.PI / 2 + th, 0);
          dummy.updateMatrix();
          inst.setMatrixAt(k, dummy.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        this.tag(inst, 'outerFacadeMarcellus', true, true);
        this.registerMode(inst, scope);
        LFac.add(inst);
      };

      addArcInst(t1BayGeo, travMat, 0, T.rOutRoman - 1.05, false);
      addArcInst(t1ColGeo, travColMat, 0, T.rOutRoman, true);
      addArcInst(t2BayGeo, travMat, T.t1H, T.rOutRoman - 1.05, false);
      addArcInst(t2ColGeo, travColMat, T.t1H, T.rOutRoman - 0.05, true);
      addArcInst(t3BayGeo, travMat, T.t1H + T.t2H, T.rOutRoman - 1.25, false);
    });

    // 36 Radial Vaulted Substructure Walls tucked cleanly below the Cavea (ALL 36 stay visible in romanCutaway!)
    const radWallGeo = createTheatreRadialWallGeo();
    const radInst = new THREE.InstancedMesh(radWallGeo, tufaMat, N + 1);
    const dummy = new THREE.Object3D();
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI;
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0, th, 0);
      dummy.updateMatrix();
      radInst.setMatrixAt(i, dummy.matrix);
    }
    radInst.instanceMatrix.needsUpdate = true;
    this.tag(radInst, 'radialVaultsAditus', true, true);
    this.registerMode(radInst, 'romanAlways');
    LVlt.add(radInst);

    // Annular Vaulted Ambulatory Floors spanning the curved perimeter (y = 8.6 m & y = 17.6 m)
    // Lower ambulatory stays partially exposed (24°..60°) inside East Cutaway so students see BOTH radial walls and vaulted floors!
    [
      { r0: 36.5, r1: 47.0, y: 8.6, cutStart: 28 },
      { r0: 40.5, r1: 47.0, y: 17.6, cutStart: 44 },
    ].forEach(({ r0, r1, y, cutStart }) => {
      const prof = [
        { r: r0, y: y - 0.65 },
        { r: r1, y: y - 0.65 },
        { r: r1, y },
        { r: r0, y },
        { r: r0, y: y - 0.65 },
      ];
      const mainA = new THREE.Mesh(createCircularProfileSweep(cutStart, 180, 42, prof, 0.06, 0.16, true), brickMat);
      const cutA = new THREE.Mesh(createCircularProfileSweep(0, cutStart, 14, prof, 0.06, 0.16, true), brickMat);
      this.tag(mainA, 'radialVaultsAditus', true, true);
      this.tag(cutA, 'radialVaultsAditus', true, true);
      this.registerMode(mainA, 'romanAlways');
      this.registerMode(cutA, 'romanCutawayHide');
      LVlt.add(mainA, cutA);
    });

    // Twin Vaulted ADITUS MAXIMI Side Entry Tunnels + Tribunalia Honorific Boxes (at Z = -3.0 -> 0.0, X = ±16..±46 m!)
    [-1, 1].forEach((side) => {
      const aditG = new THREE.Group();
      const shell = new THREE.Shape();
      shell.moveTo(-1.6,0);
      shell.lineTo(-1.1,0);
      shell.absarc(0,.15,1.1,Math.PI,0,true);
      shell.lineTo(1.1,0);
      shell.lineTo(1.6,0);
      shell.lineTo(1.6,4.8);
      shell.lineTo(-1.6,4.8);
      shell.closePath();
      const profile = shell.getPoints(24);
      for (const point of profile) if (point.y>.01 && point.y<2) point.y+=2.11;
      const tunnel = new THREE.ExtrudeGeometry(new THREE.Shape(profile),{depth:30.5,bevelEnabled:false});
      tunnel.rotateY(Math.PI/2).translate(-15.25,-2.4,0);
      const tunnelWall = new THREE.Mesh(tunnel, travMat);
      tunnelWall.position.set(side * 31.2, 2.4, -1.6);
      // Marble Tribunal box crowning the aditus maximus
      const trib = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.2, 3.4), travColMat);
      trib.position.set(side * 19.5, 5.4, -1.6);
      aditG.add(tunnelWall, trib);
      this.tag(aditG, 'radialVaultsAditus', true, true);
      this.registerMode(aditG, side > 0 ? 'romanCutawayHide' : 'romanAlways');
      LVlt.add(aditG);
    });
  }

  // ─── 2. ROMAN CAVEA (180°), MARBLE ORCHESTRA, PORTICUS IN SUMMA CAVEA & AXIAL SACELLUM ───
  private buildRomanCaveaOrchestraAndPorticus() {
    const LCav = this.layers.caveaSeating;
    const LOrc = this.layers.orchestraFloor;
    const LPor = this.layers.porticusSumma;

    const caveaMat = this.pbrMat('caveaSeating', this.textures.caveaSteps, { roughness: 0.56, bumpScale: 0.08 });
    const orchMat = this.pbrMat('orchestraFloor', this.textures.orchestraMarble, { roughness: 0.36, bumpScale: 0.04 });
    const carraraMat = this.pbrMat('porticusSummaTemple', this.textures.carraraMarble, { roughness: 0.44 });
    const tileMat = this.pbrMat('porticusSummaTemple', this.textures.terracottaTiles, { roughness: 0.82, bumpScale: 0.14 });
    const darkMat = this.pbrMat('caveaSeating', null, { color: 0x1a1715, roughness: 0.96 });

    // Semicircular Marble Orchestra Floor (180°, R = 15.0 m)
    const orchShape = new THREE.Shape();
    orchShape.absarc(0, 0, T.rOrchRoman + 0.2, 0, Math.PI, false);
    orchShape.closePath();
    const orchGeo = new THREE.ExtrudeGeometry(orchShape, { depth: 0.16, bevelEnabled: false, curveSegments: 48 });
    orchGeo.rotateX(-Math.PI / 2);
    // Note: under rotateX(-PI/2), shape +Y maps to world -Z -> absarc(0..PI) maps directly to the -Z semicircle!
    const orchMesh = new THREE.Mesh(orchGeo, orchMat);
    orchMesh.position.y = -0.14;
    this.tag(orchMesh, 'orchestraFloor', false, true);
    this.registerMode(orchMesh, 'romanAlways');
    LOrc.add(orchMesh);

    // Stratified Marble Cavea split cleanly into Main (60°..180°) and Cutaway East (0°..60°)!
    const profile = buildRomanCaveaProfile();
    const mainCavea = new THREE.Mesh(createCircularProfileSweep(60, 180, 168, profile, 0.05, 0.14, true), caveaMat);
    const cutCavea = new THREE.Mesh(createCircularProfileSweep(0, 60, 84, profile, 0.05, 0.14, true), caveaMat);
    this.tag(mainCavea, 'caveaSeating', true, true);
    this.tag(cutCavea, 'caveaSeating', true, true);
    this.registerMode(mainCavea, 'romanAlways');
    this.registerMode(cutCavea, 'romanCutawayHide');
    LCav.add(mainCavea, cutCavea);

    // 6 Radial Scalaria Stairways (dividing cunei wedges!) & Sculpted Arched Vomitoria Portals!
    const stairMat = this.pbrMat('caveaSeating', this.textures.carraraMarble, { color: 0xe6e1d8, roughness: 0.52 });
    const imaStairGeo = createRadialStairFlightGeo(15.8, 1.85, 25.16, 7.61, 1.25, 24);
    const mediaStairGeo = createRadialStairFlightGeo(26.35, 9.05, 35.71, 15.53, 1.25, 24);
    const summaStairGeo = createRadialStairFlightGeo(36.9, 17.25, 42.82, 21.73, 1.2, 16);
    const vomParts = createRomanVomitoriumParts();

    const scalariaAngles = [15, 45, 75, 105, 135, 165];
    scalariaAngles.forEach((deg) => {
      const th = THREE.MathUtils.degToRad(deg);
      const scope: 'romanAlways' | 'romanCutawayHide' = deg < 60 ? 'romanCutawayHide' : 'romanAlways';
      const scGroup = new THREE.Group();

      // Radial stepped marble staircases up Ima, Media & Summa Cavea
      [imaStairGeo, mediaStairGeo, summaStairGeo].forEach((sGeo) => {
        const st = new THREE.Mesh(sGeo, stairMat);
        st.rotation.y = th;
        scGroup.add(st);
      });

      // Twin Sculpted Arched Vomitoria Portals along lower & upper praecinctio landings!
      [
        { r: 25.55, y: 7.55 },
        { r: 36.1, y: 15.45 },
      ].forEach(({ r, y }) => {
        const vG = new THREE.Group();
        vG.add(new THREE.Mesh(vomParts.stoneGeo, stairMat), new THREE.Mesh(vomParts.voidGeo, darkMat));
        vG.position.set(r * Math.cos(th), y, -r * Math.sin(th));
        vG.rotation.y = Math.PI / 2 + th;
        scGroup.add(vG);
      });

      this.tag(scGroup, 'caveaSeating', true, true);
      this.registerMode(scGroup, scope);
      LCav.add(scGroup);
    });

    // PORTICUS IN SUMMA CAVEA (Crowning Colonnade + Marble Entablature Beam + Curved Terracotta Roof!)
    const { shaftGeo: pShaft, whiteTrimGeo: pTrim } = createScaenaColumnPair(4.2, 0.24);
    const N = 36;
    const pRanges: { s: number; e: number; scope: 'romanAlways' | 'romanCutawayHide' }[] = [
      { s: 0, e: 12, scope: 'romanCutawayHide' },
      { s: 12, e: N, scope: 'romanAlways' },
    ];
    pRanges.forEach(({ s, e, scope }) => {
      const g = new THREE.Group();
      for (let i = s; i <= e; i++) {
        if ((i===e && e!==N) || Math.abs(i-18)<=1) continue;
        const th = (i / N) * Math.PI;
        const rx = 43.3 * Math.cos(th);
        const rz = -43.3 * Math.sin(th);
        const sh = new THREE.Mesh(pShaft, carraraMat);
        const tr = new THREE.Mesh(pTrim, carraraMat);
        sh.position.set(rx, 21.75, rz);
        tr.position.set(rx, 21.75, rz);
        g.add(sh, tr);
      }
      const d0 = (s / N) * 180;
      const d1 = (e / N) * 180;
      const segs = Math.max(8, (e - s) * 2);

      // Continuous Marble Architrave/Cornice Ring Beam resting directly on the 36 Porticus capitals!
      const beamProf = [
        { r: 42.85, y: 25.85 },
        { r: 43.75, y: 25.85 },
        { r: 43.75, y: 26.45 },
        { r: 42.85, y: 26.45 },
        { r: 42.85, y: 25.85 },
      ];
      g.add(new THREE.Mesh(createCircularProfileSweep(d0, d1, segs, beamProf, 0.08, 0.25, true), carraraMat));

      // Curved terracotta roof sweeping cleanly over the upper gallery (r = 42.4 -> 48.2 m)
      const roofProf = [
        { r: 42.3, y: 26.45 },
        { r: 48.25, y: 27.65 },
        { r: 48.25, y: 27.1 },
        { r: 42.3, y: 26.05 },
        { r: 42.3, y: 26.45 },
      ];
      g.add(new THREE.Mesh(createCircularProfileSweep(d0, d1, segs, roofProf, 0.08, 0.25, true), tileMat));
      this.tag(g, 'porticusSummaTemple', true, true);
      this.registerMode(g, scope);
      LPor.add(g);
    });

    // AXIAL TETRASTYLE TEMPLE SHRINE (SACELLUM) neatly seated inside the curved outer rim (X = 0, Z = -44.2 m — facing Valva Regia!)
    const sacG = new THREE.Group();
    const cella = new THREE.Mesh(new THREE.BoxGeometry(7.8, 5.1, 4.6), carraraMat);
    cella.position.set(0, 24.3, -44.6);
    const sacEnt = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.72, 6.2), carraraMat);
    sacEnt.position.set(0, 27.15, -43.9);
    const sacDoor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.6, 0.3), darkMat);
    sacDoor.position.set(0, 23.6, -42.25);
    sacG.add(cella, sacEnt, sacDoor);
    [-3.2, -1.1, 1.1, 3.2].forEach((cx) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.8, 14), carraraMat);
      c.position.set(cx, 24.2, -41.2);
      sacG.add(c);
    });
    const pedS = new THREE.Shape();
    pedS.moveTo(-4.4, 0); pedS.lineTo(4.4, 0); pedS.lineTo(0, 1.95); pedS.closePath();
    const pedTymp = new THREE.ExtrudeGeometry(pedS, { depth: 5.8, bevelEnabled: false });
    pedTymp.translate(0, 27.5, -46.8);
    const pedRoofS = new THREE.Shape();
    pedRoofS.moveTo(-4.8, -0.1); pedRoofS.lineTo(0, 2.25); pedRoofS.lineTo(4.8, -0.1);
    pedRoofS.lineTo(4.8, 0.28); pedRoofS.lineTo(0, 2.6); pedRoofS.lineTo(-4.8, 0.28); pedRoofS.closePath();
    const pedRoof = new THREE.ExtrudeGeometry(pedRoofS, { depth: 6.4, bevelEnabled: false });
    pedRoof.translate(0, 27.42, -47.1);
    sacG.add(new THREE.Mesh(pedTymp, carraraMat), new THREE.Mesh(pedRoof, tileMat));
    this.tag(sacG, 'porticusSummaTemple', true, true);
    this.registerMode(sacG, 'romanAlways');
    LPor.add(sacG);
  }

  // ─── 3. MONUMENTAL SCAENAE FRONS (MÉRIDA 2-TIER CORINTHIAN + MARCELO ROOF) & PULPITUM STAGE ───
  private buildRomanScaenaeFronsAndPulpitum() {
    const LSca = this.layers.scaenaeFrons;
    const LPul = this.layers.pulpitumStage;
    const LRof = this.layers.stageRoof;

    const blueMarbleMat = this.pbrMat('scaenaeFrons', this.textures.blueEstremozMarble, { roughness: 0.34, bumpScale: 0.05 });
    const whiteMarbleMat = this.pbrMat('scaenaeFrons', this.textures.carraraMarble, { roughness: 0.38, bumpScale: 0.05 });
    const statueMat = this.pbrMat('valvaRegiaStatues', this.textures.carraraMarble, { color: 0xf4f1eb, roughness: 0.32 });
    const backingMat = this.pbrMat('scaenaeFrons', this.textures.travertineAshlar, { roughness: 0.8 });
    const brickMat = this.pbrMat('scaenaeFrons', this.textures.romanBrick, { roughness: 0.88 });
    const timberMat = this.pbrMat('pulpitumStage', this.textures.stageTimber, { roughness: 0.82, bumpScale: 0.1 });
    const tileMat = this.pbrMat('stageRoofTornavoz', this.textures.terracottaTiles, { roughness: 0.82, bumpScale: 0.14 });
    const doorDarkMat = this.pbrMat('valvaRegiaStatues', null, { color: 0x1c1714, roughness: 0.94 });

    // ── A) ELEVATED PULPITUM STAGE (60 × 8 m, H = 1.50 m — Vitruvius ≤ 5 Roman feet!) ──
    const pulG = new THREE.Group();
    const joints: THREE.BufferGeometry[]=[];
    for(let i=1;i<26;i++)joints.push(new THREE.BoxGeometry(T.pulpitumW,.009,.014).translate(0,T.pulpitumH+.002,T.pulpitumD*i/26));
    pulG.add(new THREE.Mesh(mergeSafe(joints),doorDarkMat));
    const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(T.pulpitumW, 0.32, T.pulpitumD), timberMat);
    stageDeck.position.set(0, T.pulpitumH - 0.16, T.pulpitumD / 2);
    const stageBase = new THREE.Mesh(new THREE.BoxGeometry(T.pulpitumW, T.pulpitumH - 0.32, T.pulpitumD - 0.4), whiteMarbleMat);
    stageBase.position.set(0, (T.pulpitumH - 0.32) / 2, T.pulpitumD / 2 + 0.2);
    pulG.add(stageDeck, stageBase);

    // Sculpted Front Proscaenium Wall with alternating semicircular & rectangular niches facing the Orchestra (Z = 0)!
    for (let nx = -26; nx <= 26; nx += 5.2) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(1.1, T.pulpitumH, 0.55), whiteMarbleMat);
      pil.position.set(nx, T.pulpitumH / 2, 0.15);
      pulG.add(pil);
      if (nx < 26) {
        const curved=Math.round(nx/5.2)%2===0;
        const face=curved?new THREE.CylinderGeometry(1.67,1.67,1.075,20,1,true,-Math.PI/2,Math.PI):new THREE.BoxGeometry(3.38,1.07,.12);
        face.scale(1,1,curved?.185:1);
        const niche = new THREE.Mesh(face, backingMat);
        niche.position.set(nx + 2.6, .619, curved?.03:.216);
        pulG.add(niche);
      }
    }
    // Hyposcaenium curtain trench slot (aulaeum) right along the front edge of the timber deck
    const slot = new THREE.Mesh(new THREE.BoxGeometry(52, 0.08, 0.38), doorDarkMat);
    slot.position.set(0, T.pulpitumH + 0.01, 0.65);
    pulG.add(slot);

    this.tag(pulG, 'pulpitumStage', true, true);
    this.registerMode(pulG, 'romanAlways');
    LPul.add(pulG);

    // ── B) MONUMENTAL 2-TIER CORINTHIAN SCAENAE FRONS (MÉRIDA SIGNATURE LAYOUT!) ──
    const scG = new THREE.Group();
    const sculpture = new THREE.Group();
    const mouldings: THREE.BufferGeometry[]=[];
    const mould=(w:number,h:number,d:number,x:number,y:number,z:number)=>{
      mouldings.push(new THREE.BoxGeometry(w,h,d).translate(x,y,z));
    };
    const yStage = T.pulpitumH; // 1.50 m
    const podH = 2.65;
    const ord1H = 9.4;
    const ent1H = 1.65;
    const ord2H = 7.4;
    const ent2H = 1.65;
    const zFront = T.scaenaZ; // +8.0 m

    // Massive structural Postscaenium backing wall (W = 62 m, H = 26.4 m, Z = +12.5 -> +15.0 m)
    // Articulated on its rear face with authentic Roman opus testaceum buttress piers, stringcourses & blind arches!
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(62.0, 26.2, 2.4), brickMat);
    backWall.position.set(0, 13.1, zFront + 5.8);
    scG.add(backWall);

    // Rear Postscaenium monumental Roman articulation (like Orange & Mérida!)
    for (let bx = -27; bx <= 27; bx += 9) {
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(1.45, 25.8, 0.75), brickMat);
      buttress.position.set(bx, 12.9, zFront + 7.25);
      scG.add(buttress);
    }
    [9.4, 18.0, 25.8].forEach((sy) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(62.6, 0.55, 0.9), backingMat);
      band.position.set(0, sy, zFront + 7.2);
      scG.add(band);
    });
    // Upright blind brick relieving arches on the rear Postscaenium (authentic Orange/Mérida Roman masonry!)
    const blindBrickMat = this.pbrMat('scaenaeFrons', this.textures.romanBrick, { color: 0x7c4c38, roughness: 0.94 });
    const bArchShape = new THREE.Shape();
    bArchShape.moveTo(-2.5, 0);
    bArchShape.lineTo(-2.5, 2.4);
    bArchShape.absarc(0, 2.4, 2.5, Math.PI, 0, true);
    bArchShape.lineTo(2.5, 0);
    bArchShape.closePath();
    const bArchGeo = new THREE.ExtrudeGeometry(bArchShape, { depth: 0.28, bevelEnabled: false, curveSegments: 14 });
    [-22.5, -13.5, -4.5, 4.5, 13.5, 22.5].forEach((ax) => {
      [2.6, 11.4].forEach((ay) => {
        const blindArch = new THREE.Mesh(bArchGeo, blindBrickMat);
        blindArch.position.set(ax, ay, zFront + 6.95);
        scG.add(blindArch);
      });
    });

    // Flanking VERSURAE / PARASCAENIA Side Wings sealing the stage seamlessly to the Cavea (X = ±30..±48 m)!
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(18.0, 26.2, 15.0), backingMat);
      wing.position.set(side * 39.0, 13.1, 7.5);
      scG.add(wing);
      for (const y of [1.32,8.06,15.2,24.21,26.13]) {
        mould(18.06,.238,15.52,side*39,y,7.5);
        mould(18.26,.105,15.81,side*39,y+.16,7.5);
      }
      for (const x of [30.61,34.8,39,43.2,47.39]){
        mould(.78,24.26,.41,side*x,12.13,-.086);
        for(const y of [1.37,8.09,15.25,24.27])mould(1.12,.34,.77,side*x,y,-.101);
      }
      for(const x of [32.7,36.9,41.1,45.3])for(const y of [4.1,11.02,19.1]){
        const inset=new THREE.Mesh(bArchGeo,blindBrickMat);
        inset.position.set(side*x,y-1.6,-.131);
        inset.scale.set(.5,.82,.59);
        scG.add(inset);
      }
      // Side Versura doorway onto the Pulpitum
      const vDoor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.6, 3.0), doorDarkMat);
      vDoor.position.set(side * 29.85, yStage + 2.3, 4.2);
      scG.add(vDoor);
    });

    // Architectural Recessed Backdrop Wall (warm travertine-marble ashlar so the 36 blue Estremoz columns & Carrara trims pop dramatically!)
    const recessWallMat = this.pbrMat('scaenaeFrons', this.textures.travertineAshlar, { color: 0xd6cdc0, roughness: 0.62, bumpScale: 0.08 });
    const wallPanels: [number, number, number, number][] = [
      [-24.2, 11.4, zFront + 1.8, 23.0], // Far West bay
      [-10.2, 10.6, zFront + 1.8, 23.0], // Mid West pier
      [10.2, 10.6, zFront + 1.8, 23.0],  // Mid East pier
      [24.2, 11.4, zFront + 1.8, 23.0],  // Far East bay
      // Recessed back walls behind the 3 doors
      [0, 10.4, zFront + 4.4, 23.0],     // Deep central Valva Regia exedra recess
      [-17.5, 6.2, zFront + 3.6, 23.0],  // West Hospitalia recess
      [17.5, 6.2, zFront + 3.6, 23.0],   // East Hospitalia recess
    ];
    wallPanels.forEach(([px, pw, pz, ph]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 1.4), recessWallMat);
      m.position.set(px, yStage + ph / 2, pz);
      scG.add(m);
    });

    // Curved CONCAVE Semicircular Exedra Wall recessing cleanly BACKWARD (+Z) behind the Valva Regia!
    // (In Three.js CylinderGeometry, theta = 0 points along +Z -> [-PI/2, +PI/2] curves into +Z away from the audience!)
    const exedraWall = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 4.6, 22.8, 24, 1, true, -Math.PI / 2, Math.PI),
      recessWallMat,
    );
    exedraWall.position.set(0, yStage + 11.4, zFront + 0.9);
    scG.add(exedraWall);

    // Continuous Projecting Marble Podium (y = 1.50 -> 4.15 m) stepping dramatically around the 3 doorways!
    [
      [-24.2, 11.4, zFront + 0.8, 3.2],
      [-10.2, 10.6, zFront + 0.8, 3.2],
      [10.2, 10.6, zFront + 0.8, 3.2],
      [24.2, 11.4, zFront + 0.8, 3.2],
    ].forEach(([px, pw, pz, pd]) => {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(pw, podH, pd), whiteMarbleMat);
      pod.position.set(px, yStage + podH / 2, pz);
      scG.add(pod);
      for(const [dy,h,d] of [[.11,.22,.35],[.28,.085,.23],[podH-.24,.12,.17],[podH-.092,.182,.34]])mould(pw+.24,h,pd+d,px,yStage+dy,pz);
    });

    // 3 Monumental Ceremonial Doorways (Valva Regia + 2 Valvae Hospitalia) with molded marble frames!
    const doors = [
      { x: 0, z: zFront + 3.6, w: 4.2, h: 6.4, ped: 'tri' as const },
      { x: -17.5, z: zFront + 2.8, w: 3.1, h: 5.2, ped: 'seg' as const },
      { x: 17.5, z: zFront + 2.8, w: 3.1, h: 5.2, ped: 'seg' as const },
    ];
    doors.forEach((d) => {
      const open = new THREE.Mesh(new THREE.BoxGeometry(d.w, d.h, 0.5), doorDarkMat);
      open.position.set(d.x, yStage + d.h / 2, d.z);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(d.w + 1.1, d.h + 0.8, 0.35), whiteMarbleMat);
      frame.position.set(d.x, yStage + d.h / 2 + 0.2, d.z + 0.12);
      sculpture.add(open,frame);
      for(const side of [-1,1]) {
        for(const [off,w,depth] of [[.09,.18,.2],[.247,.11,.269],[.383,.15,.29]])mould(w,d.h+.34,depth,d.x+side*(d.w/2+off),yStage+d.h*.5,d.z-.16);
        for(const [dy,h,depth] of [[.11,.19,.3],[.31,.122,.39],[.45,.117,.55],[.585,.13,.69]])mould(d.w+1.55,h,depth,d.x,yStage+d.h+dy,d.z-.09);
      }

      // Crowning Pediment above the door on Tier 2!
      const pShape = new THREE.Shape();
      const hw = d.w * 0.95;
      pShape.moveTo(-hw, 0);
      pShape.lineTo(hw, 0);
      if (d.ped === 'tri') pShape.lineTo(0, 2.2);
      else pShape.quadraticCurveTo(0, 3.0, -hw, 0);
      pShape.closePath();
      const pGeo = new THREE.ExtrudeGeometry(pShape, { depth: 2.2, bevelEnabled: false });
      pGeo.translate(d.x, yStage + podH + ord1H + ent1H + ord2H + ent2H, d.z - 2.6);
      sculpture.add(new THREE.Mesh(pGeo,whiteMarbleMat));
    });

    // TWO SUPERIMPOSED CORINTHIAN ORDERS OF BLUE-VEINED ESTREMOZ MARBLE COLUMNS (36 COLUMNS TOTAL!)
    const col1 = createScaenaColumnPair(ord1H, 0.44);
    const col2 = createScaenaColumnPair(ord2H, 0.36);
    const statues=[0,1,2].map(i=>createClassicalStatueGeo(3.2,i));

    // Column X positions across the 60m facade (paired rhythm framing the 3 Mérida recesses!)
    const colXs: { x: number; z: number }[] = [
      // Far West & East wings (4 each)
      { x: -28.4, z: zFront - 0.1 }, { x: -25.4, z: zFront - 0.1 }, { x: -22.4, z: zFront - 0.1 }, { x: -19.6, z: zFront - 0.1 },
      { x: 19.6, z: zFront - 0.1 }, { x: 22.4, z: zFront - 0.1 }, { x: 25.4, z: zFront - 0.1 }, { x: 28.4, z: zFront - 0.1 },
      // Mid West & East flanking piers (4 each)
      { x: -14.8, z: zFront - 0.2 }, { x: -11.6, z: zFront - 0.2 }, { x: -8.6, z: zFront - 0.2 }, { x: -5.4, z: zFront - 0.2 },
      { x: 5.4, z: zFront - 0.2 }, { x: 8.6, z: zFront - 0.2 }, { x: 11.6, z: zFront - 0.2 }, { x: 14.8, z: zFront - 0.2 },
      // Recessed central Valva Regia exedra columns (2 inner flanking)
      { x: -3.2, z: zFront + 2.2 }, { x: 3.2, z: zFront + 2.2 },
    ];

    const yOrd1 = yStage + podH;
    const yEnt1 = yOrd1 + ord1H;
    const yOrd2 = yEnt1 + ent1H;
    const yEnt2 = yOrd2 + ord2H;

    colXs.forEach(({ x, z }) => {
      if(Math.abs(x)<4)mould(1.58,podH,1.7,x,yStage+podH/2,z);
      // Tier 1 Corinthian Column (Estremoz blue marble shaft + Carrara base/capital)
      const s1 = new THREE.Mesh(col1.shaftGeo, blueMarbleMat);
      const t1 = new THREE.Mesh(col1.whiteTrimGeo, whiteMarbleMat);
      s1.position.set(x, yOrd1, z);
      t1.position.set(x, yOrd1, z);
      scG.add(s1, t1);

      // Tier 2 Corinthian Column aligned vertically above Tier 1!
      const s2 = new THREE.Mesh(col2.shaftGeo, blueMarbleMat);
      const t2 = new THREE.Mesh(col2.whiteTrimGeo, whiteMarbleMat);
      s2.position.set(x, yOrd2, z);
      t2.position.set(x, yOrd2, z);
      scG.add(s2, t2);
    });

    // Continuous Projecting Ressauted Marble Entablatures for BOTH Tier 1 & Tier 2!
    [
      { y: yEnt1 + ent1H / 2, h: ent1H },
      { y: yEnt2 + ent2H / 2, h: ent2H },
    ].forEach(({ y, h }) => {
      // Main cornice wings projecting boldly over the column pairs
      [
        [-24.0, 11.8, zFront + 0.5, 3.0],
        [-10.1, 11.2, zFront + 0.5, 3.0],
        [10.1, 11.2, zFront + 0.5, 3.0],
        [24.0, 11.8, zFront + 0.5, 3.0],
        // Recessed bridge cornices over the 3 doorways
        [0, 10.2, zFront + 3.0, 2.2],
        [-17.5, 6.0, zFront + 2.4, 2.0],
        [17.5, 6.0, zFront + 2.4, 2.0],
      ].forEach(([px, pw, pz, pd]) => {
        const ent = new THREE.Mesh(new THREE.BoxGeometry(pw, h, pd), whiteMarbleMat);
        ent.position.set(px, y, pz);
        scG.add(ent);
        for (const [dy,ht,d] of [[-.73,.124,.18],[-.56,.072,.295],[-.42,.118,.41],[.319,.099,.46],[.6,.142,.73],[.76,.114,.84]]){
          mould(pw+d,ht,pd+d,px,y+dy,pz);
        }
        const count=Math.floor(pw/.389);
        for(let i=0;i<count;i++)mould(.195,.199,.23,px+pw*((i+.5)/count-.5),y+.455,pz-pd/2-.155);
      });
    });

    // Classical White Marble Imperial & Mythological Statues standing proudly in the intercolumniations!
    // Including the central Deified Emperor statue crowning the Valva Regia on Tier 2 (Norberg-Schulz quote!)
    const statueSpots: [number, number, number][] = [
      [-23.9, yOrd1 + 0.5, zFront + 0.8],
      [-10.1, yOrd1 + 0.5, zFront + 0.8],
      [10.1, yOrd1 + 0.5, zFront + 0.8],
      [23.9, yOrd1 + 0.5, zFront + 0.8],
      // Upper tier statues + Imperial focal statue dead-center over the Valva Regia!
      [0, yOrd2 + 0.6, zFront + 2.8],
      [-10.1, yOrd2 + 0.4, zFront + 0.8],
      [10.1, yOrd2 + 0.4, zFront + 0.8],
    ];
    statueSpots.forEach(([sx, sy, sz],i) => {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.0), whiteMarbleMat);
      ped.position.set(sx, sy, sz);
      const st = new THREE.Mesh(statues[i%3], statueMat);
      st.position.set(sx, sy + 0.45, sz);
      st.rotation.y=.19*Math.sign(sx);
      mould(1.32,.131,1.24,sx,sy+.408,sz);
      mould(1.33,.204,1.24,sx,sy-.41,sz);
      sculpture.add(ped, st);
    });
    scG.add(new THREE.Mesh(mergeSafe(mouldings),whiteMarbleMat));
    this.tag(sculpture,'valvaRegiaStatues');
    this.registerMode(sculpture,'romanAlways');
    LSca.add(sculpture);
    this.tag(scG, 'scaenaeFrons', true, true);
    this.registerMode(scG, 'romanAlways');
    LSca.add(scG);

    // ── C) SLOPING TIMBER & TERRACOTTA ACOUSTIC SOUNDING ROOF (TORNAVOZ — Teatro de Marcelo!) ──
    // Slopes gently UPWARD toward the cavea (+1.05 m rise from Z=+15.0 to Z=+1.4) to reflect acoustic waves cleanly!
    const roofG = new THREE.Group();
    const roofSlope = new THREE.Mesh(new THREE.BoxGeometry(62.4, 0.48, 13.8), tileMat);
    roofSlope.rotation.x = 0.14;
    roofSlope.position.set(0, 26.85, 8.2);
    // Front carved timber fascia beam joined flush at the leading edge (Z = 1.35, Y = 27.65)!
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(62.4, 0.68, 0.48), timberMat);
    fascia.position.set(0, 27.58, 1.42);
    roofG.add(roofSlope, fascia);
    // Exposed underside timber acoustic ceiling joists (visible from Cavea & Axial Section!)
    for (let rx = -28; rx <= 28; rx += 4.0) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 13.2), timberMat);
      beam.rotation.x = 0.14;
      beam.position.set(rx, 26.42, 8.2);
      roofG.add(beam);
    }
    this.tag(roofG, 'stageRoofTornavoz', true, true);
    this.registerMode(roofG, 'romanAlways');
    LRof.add(roofG);
  }

  // ─── 4. PORTICUS POST SCAENAM (VITRUVIUS BOOK V.9 — MÉRIDA PERISTYLE GARDEN BEHIND STAGE) ───
  private buildPorticusPostScaenam() {
    const L = this.layers.postScaenam;
    const colMat = this.pbrMat('porticusPostScaenam', this.textures.carraraMarble, { color: 0xe3dcd0, roughness: 0.5 });
    const wallMat = this.pbrMat('porticusPostScaenam', this.textures.travertineAshlar, { roughness: 0.82 });
    const tileMat = this.pbrMat('porticusPostScaenam', this.textures.terracottaTiles, { roughness: 0.84 });
    const grassMat = this.pbrMat('porticusPostScaenam', this.textures.hillsideGrassRock, { color: 0x627c54, roughness: 0.94 });
    const cypressMat = this.pbrMat('porticusPostScaenam', null, { color: 0x2f4b32, roughness: 0.88 });
    const waterMat = this.pbrMat('porticusPostScaenam', null, { color: 0x3b6e76, roughness: 0.1, metalness: 0.2 });

    const g = new THREE.Group();
    const z0 = 15.0;
    const z1 = 43.0;
    const halfW = 31.0;

    // Outer perimeter enclosure walls of the civic garden courtyard
    const wW = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.2, z1 - z0), wallMat);
    wW.position.set(-halfW, 3.1, (z0 + z1) / 2);
    const wE = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.2, z1 - z0), wallMat);
    wE.position.set(halfW, 3.1, (z0 + z1) / 2);
    const wN = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 6.2, 0.9), wallMat);
    wN.position.set(0, 3.1, z1);
    g.add(wW, wE, wN);

    // Peristyle Colonnade (26 columns) + Terracotta Portico Roofs on 3 sides!
    const colGeo = new THREE.CylinderGeometry(0.26, 0.31, 4.8, 12);
    for (let x = -25; x <= 25; x += 5) {
      const c = new THREE.Mesh(colGeo, colMat);
      c.position.set(x, 2.4, z1 - 5.2);
      g.add(c);
    }
    for (let z = z0 + 4; z <= z1 - 8; z += 5) {
      [-25.5, 25.5].forEach((cx) => {
        const c = new THREE.Mesh(colGeo, colMat);
        c.position.set(cx, 2.4, z);
        g.add(c);
      });
    }
    // Sloped terracotta portico roofs
    const rN = new THREE.Mesh(new THREE.BoxGeometry(62.4, 0.35, 6.4), tileMat);
    rN.rotation.x = -0.16; rN.position.set(0, 5.4, z1 - 2.6);
    const rW = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.35, z1 - z0), tileMat);
    rW.rotation.z = -0.16; rW.position.set(-halfW + 2.8, 5.4, (z0 + z1) / 2);
    const rE = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.35, z1 - z0), tileMat);
    rE.rotation.z = 0.16; rE.position.set(halfW - 2.8, 5.4, (z0 + z1) / 2);
    g.add(rN, rW, rE);

    // Formal Garden Lawn, Central Marble Pool & Mediterranean Cypresses
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(46.0, 0.16, 20.0), grassMat);
    lawn.position.set(0, 0.08, 26.8);
    const pool = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.45, 5.4), colMat);
    pool.position.set(0, 0.25, 26.8);
    const water = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.4, 4.6), waterMat);
    water.position.set(0, 0.32, 26.8);
    g.add(lawn, pool, water);

    [[-14, 22], [-14, 31], [14, 22], [14, 31], [-7, 32], [7, 32]].forEach(([tx, tz]) => {
      const cy = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.8, 10), cypressMat);
      cy.position.set(tx, 3.0, tz);
      g.add(cy);
    });

    // Small Axial Imperial Cult Shrine (Aula Sacra of Mérida!) at rear center (Z = +43.5 m)
    const aula = new THREE.Mesh(new THREE.BoxGeometry(9.5, 7.2, 6.8), colMat);
    aula.position.set(0, 3.6, z1 + 3.2);
    const aulaRoof = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.5, 7.6), tileMat);
    aulaRoof.position.set(0, 7.4, z1 + 3.2);
    g.add(aula, aulaRoof);

    this.tag(g, 'porticusPostScaenam', true, true);
    this.registerMode(g, 'romanAlways');
    L.add(g);
  }

  // ─── 5. LIVE GREEK THEATRE COMPARISON (EPIDAURUS / PRIENE: 210° KOILON, HILLSIDE, 360° ORCHESTRA & LOW SKENÉ) ───
  private buildGreekTheatreComparison() {
    const LCav = this.layers.caveaSeating;
    const LOrc = this.layers.orchestraFloor;
    const LSca = this.layers.scaenaeFrons;
    const LHil = this.layers.hillsideTerrain;

    const limeMat = this.pbrMat('greekComparisonElements', this.textures.greekLimestone, { roughness: 0.78, bumpScale: 0.1 });
    const earthMat = this.pbrMat('orchestraFloor', this.textures.romanTufa, { color: 0xcabca6, roughness: 0.94 });
    const hillMat = this.pbrMat('greekComparisonElements', this.textures.hillsideGrassRock, { roughness: 0.94, bumpScale: 0.22 });
    const tileMat = this.pbrMat('greekComparisonElements', this.textures.terracottaTiles, { roughness: 0.84 });

    // 1) 210° Horseshoe Greek Koilon (-15° -> +195° sweeping past the diameter!)
    // + Authentic Epidaurus Radial Klimakes Stairways (13 lower + 23 upper!) + Twin Analemma Retaining Wing Walls!
    const koilonG = new THREE.Group();
    const greekKoilon = new THREE.Mesh(
      createCircularProfileSweep(-15, 195, 264, buildGreekKoilonProfile(), 0.05, 0.14, true),
      limeMat,
    );
    koilonG.add(greekKoilon);

    const kStairMat = this.pbrMat('greekComparisonElements', this.textures.carraraMarble, { color: 0xe3dfd5, roughness: 0.72 });
    const lowerKlimaxGeo = createRadialStairFlightGeo(14.5, 0.65, 30.34, 8.57, 0.95, 22);
    const upperKlimaxGeo = createRadialStairFlightGeo(32.5, 9.8, 48.0, 18.8, 0.9, 22);
    // 13 lower radial klimakes dividing the 12 lower kerkides wedges
    for (let k = 0; k <= 12; k++) {
      const deg = -15 + (210 * k) / 12;
      const st = new THREE.Mesh(lowerKlimaxGeo, kStairMat);
      st.rotation.y = THREE.MathUtils.degToRad(deg);
      koilonG.add(st);
    }
    // 23 upper radial klimakes dividing the 22 upper kerkides wedges (exact Epidaurus subdivision!)
    for (let k = 0; k <= 22; k++) {
      const deg = -15 + (210 * k) / 22;
      const st = new THREE.Mesh(upperKlimaxGeo, kStairMat);
      st.rotation.y = THREE.MathUtils.degToRad(deg);
      koilonG.add(st);
    }

    // Twin Ashlar Limestone ANALEMMA Retaining Wing Walls cleanly framing the open Parodoi at -15° & +195°!
    const anaShape = new THREE.Shape();
    anaShape.moveTo(14.0, 0);
    anaShape.lineTo(48.8, 0);
    anaShape.lineTo(48.8, 19.3);
    anaShape.lineTo(31.5, 10.3);
    anaShape.lineTo(14.0, 1.3);
    anaShape.closePath();
    const anaGeo = new THREE.ExtrudeGeometry(anaShape, { depth: 0.9, bevelEnabled: false });
    anaGeo.translate(0, 0, -0.45);
    [-15, 195].forEach((deg) => {
      const w = new THREE.Mesh(anaGeo, limeMat);
      w.rotation.y = THREE.MathUtils.degToRad(deg);
      koilonG.add(w);
    });

    this.tag(koilonG, 'greekComparisonElements', true, true);
    this.registerMode(koilonG, 'greekOnly');
    LCav.add(koilonG);

    // 2) Full 360° Circular Orchestra (beaten earth + limestone perimeter ring + central Thymelé altar of Dionysus!)
    const orchG = new THREE.Group();
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(T.rOrchGreek, T.rOrchGreek, 0.14, 56), earthMat);
    disk.position.y = -0.05;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(T.rOrchGreek, 0.28, 10, 56), limeMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.05;
    const thymele = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 1.15, 16), limeMat);
    thymele.position.y = 0.58;
    orchG.add(disk, ring, thymele);
    this.tag(orchG, 'orchestraFloor', true, true);
    this.registerMode(orchG, 'greekOnly');
    LOrc.add(orchG);

    // 3) Low Detached Greek Skené & Doric Columnar Proskenion (H = 7.4 m, Z = +14.0 -> +21.5 m — OPEN to landscape!)
    const skeneG = new THREE.Group();
    // Columnar Proskenion / Logeion platform (Z = +14.0 -> +17.2 m, H = 3.2 m)
    const proDeck = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.4, 3.2), limeMat);
    proDeck.position.set(0, 3.0, 15.6);
    skeneG.add(proDeck);
    const doric=createDoricColumnGeo(2.804,.221,.162,16,.0036);
    for (let cx = -13.0; cx <= 13.0; cx += 2.6) {
      const col = new THREE.Mesh(doric, limeMat);
      col.position.set(cx, 0, 14.2);
      skeneG.add(col);
    }
    // Low Rectangular Skené Back House (H = 7.2 m — less than 1/3 the height of Roman Scaenae Frons!)
    const skeneBody = new THREE.Mesh(new THREE.BoxGeometry(26.0, 7.0, 4.4), limeMat);
    skeneBody.position.set(0, 3.5, 19.2);
    const skeneRoof = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.42, 5.2), tileMat);
    skeneRoof.rotation.x = -0.14;
    skeneRoof.position.set(0, 7.2, 19.2);
    skeneG.add(skeneBody, skeneRoof);

    // Open flanking Parodoi gates marking the uncovered side passages between Koilon and Skené!
    [-1, 1].forEach((side) => {
      const pyl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.8, 1.4), limeMat);
      pyl.position.set(side * 16.5, 1.9, 11.5);
      skeneG.add(pyl);
    });

    this.tag(skeneG, 'greekComparisonElements', true, true);
    this.registerMode(skeneG, 'greekOnly');
    LSca.add(skeneG);

    // 4) Natural Peloponnesian Hillside Terrain + Complete Sanctuary Valley Meadow + Distant Cypresses!
    const hillG = new THREE.Group();
    const hillMesh = new THREE.Mesh(createGreekHillsideTerrainGeo(), hillMat);
    // Complete sunlit Peloponnesian meadow ground plane (y = -0.025, cleanly ABOVE this.ground at -0.06!)
    const valleyFloor = new THREE.Mesh(new THREE.CircleGeometry(155, 64), hillMat);
    valleyFloor.rotation.x = -Math.PI / 2;
    valleyFloor.position.y = -0.025;
    hillG.add(hillMesh, valleyFloor);

    // Subtle Mediterranean Cypress clusters framing the open landscape behind the low Greek Skené!
    const cypressMat = this.pbrMat('greekComparisonElements', null, { color: 0x395138, roughness: 0.9 });
    [
      [-34, 34, 8.5], [-28, 42, 7.2], [-44, 24, 9.2],
      [32, 36, 8.0], [42, 28, 9.4], [24, 46, 7.5],
      [-58, -14, 9.8], [58, -12, 9.5], [0, 56, 8.8],
    ].forEach(([cx, cz, ch]) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(1.5, ch, 9), cypressMat);
      c.position.set(cx, ch * 0.48, cz);
      hillG.add(c);
    });

    this.tag(hillG, 'greekComparisonElements', false, true);
    this.registerMode(hillG, 'greekOnly');
    LHil.add(hillG);
  }

  // ─── 6. LIVE VITRUVIUS BOOK V GEOMETRY DIAGRAMS (4 TRIANGLES FOR ROME ↔ 3 SQUARES FOR GREECE!) ───
  private buildVitruviusDiagrams() {
    const L = this.layers.analyticVitruvius;
    const brightMat = new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.92 });
    const faintMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.65 });
    const y = 0.85;

    // A) ROMAN VITRUVIUS (Book V, Ch. 6): 4 Inscribed Equilateral Triangles in R = 15.0 m Orchestra!
    const romG = new THREE.Group();
    const Rr = T.rOrchRoman;
    // Full master circle
    const cPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 96; k++) {
      const a = (k / 96) * Math.PI * 2;
      cPts.push(new THREE.Vector3(Rr * Math.cos(a), y, -Rr * Math.sin(a)));
    }
    romG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(cPts), brightMat));

    // 4 Equilateral Triangles rotated by 30° steps (12 vertices!)
    for (let t = 0; t < 4; t++) {
      const a0 = THREE.MathUtils.degToRad(30 * t);
      const pts: THREE.Vector3[] = [];
      for (let v = 0; v <= 3; v++) {
        const a = a0 + (v * Math.PI * 2) / 3;
        pts.push(new THREE.Vector3(Rr * Math.cos(a), y, -Rr * Math.sin(a)));
      }
      romG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), brightMat));
    }
    // 7 Radial Scalaria Rays extending from Orchestra out to R = 48 m + Pulpitum Diameter + Scaenae Frons Chord!
    const rayPts: THREE.Vector3[] = [
      new THREE.Vector3(-32, y, 0), new THREE.Vector3(32, y, 0),             // Pulpitum front diameter
      new THREE.Vector3(-32, y, Rr * 0.5), new THREE.Vector3(32, y, Rr * 0.5), // Exact Vitruvian Scaenae Frons chord (R/2 = 7.5 m)!
    ];
    for (let deg = 0; deg <= 180; deg += 30) {
      const a = THREE.MathUtils.degToRad(deg);
      rayPts.push(new THREE.Vector3(0, y, 0), new THREE.Vector3(48 * Math.cos(a), y, -48 * Math.sin(a)));
    }
    romG.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rayPts), faintMat));
    this.registerMode(romG, 'romanAlways');
    L.add(romG);

    // B) GREEK VITRUVIUS (Book V, Ch. 7): 3 Inscribed Squares in R = 13.0 m Circular Orchestra!
    const grkG = new THREE.Group();
    const Rg = T.rOrchGreek;
    const gcPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 96; k++) {
      const a = (k / 96) * Math.PI * 2;
      gcPts.push(new THREE.Vector3(Rg * Math.cos(a), y, -Rg * Math.sin(a)));
    }
    grkG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(gcPts), brightMat));

    // 3 Inscribed Squares rotated by 30° steps (12 vertices!)
    for (let sq = 0; sq < 3; sq++) {
      const a0 = THREE.MathUtils.degToRad(30 * sq + 15);
      const pts: THREE.Vector3[] = [];
      for (let v = 0; v <= 4; v++) {
        const a = a0 + (v * Math.PI) / 2;
        pts.push(new THREE.Vector3(Rg * Math.cos(a), y, -Rg * Math.sin(a)));
      }
      grkG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), brightMat));
    }
    // Tangent Greek Proskenion line at Z = +13.0 m + 210° horseshoe bounding rays (-15° and 195°)
    const gRayPts = [
      new THREE.Vector3(-24, y, Rg), new THREE.Vector3(24, y, Rg),
      new THREE.Vector3(0, y, 0), new THREE.Vector3(49 * Math.cos(THREE.MathUtils.degToRad(-15)), y, -49 * Math.sin(THREE.MathUtils.degToRad(-15))),
      new THREE.Vector3(0, y, 0), new THREE.Vector3(49 * Math.cos(THREE.MathUtils.degToRad(195)), y, -49 * Math.sin(THREE.MathUtils.degToRad(195))),
    ];
    grkG.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gRayPts), faintMat));
    this.registerMode(grkG, 'greekOnly');
    L.add(grkG);
  }

  // ─── 7. GRID, 2D PLAN & DIMENSIONS ───
  private buildGrid(): THREE.Group {
    const g = new THREE.Group();
    const grid = new THREE.GridHelper(220, 44, 0x62626d, 0x34343c);
    grid.position.y = -0.02;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.32;
    g.add(grid);
    return g;
  }

  private buildPlanDrawing(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55 });
    const y = 0.25;
    [T.rOrchRoman, 25.5, 36.2, T.rOutRoman].forEach((r) => {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 64; k++) {
        const a = (k / 64) * Math.PI;
        pts.push(new THREE.Vector3(r * Math.cos(a), y, -r * Math.sin(a)));
      }
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
    });
    return g;
  }

  private buildDimensions() {
    const lineMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.72 });
    const addDim = (parent: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, label: string, offset = new THREE.Vector3()) => {
      parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), lineMat));
      const div = document.createElement('div');
      div.className = 'harq-dim-label';
      div.textContent = label;
      const obj = new CSS2DObject(div);
      obj.position.copy(a).add(b).multiplyScalar(0.5).add(offset);
      parent.add(obj);
    };

    // Roman Theatre Dimensions (placed cleanly in open sky/margin space with ZERO HUD card overlap!)
    addDim(this.romanDimsGroup, new THREE.Vector3(-48, 28.5, -48), new THREE.Vector3(48, 28.5, -48), 'Cavea Ø 96,0 m (180°)', new THREE.Vector3(0, 2.2, 0));
    addDim(this.romanDimsGroup, new THREE.Vector3(-52, 0, 14), new THREE.Vector3(-52, 25.0, 14), 'Scaenae Frons H = 25,0 m', new THREE.Vector3(-4, 0, 0));

    // Greek Theatre Dimensions (live-swapped in Greek Epidaurus 210° mode!)
    addDim(this.greekDimsGroup, new THREE.Vector3(-49, 20.5, -49), new THREE.Vector3(49, 20.5, -49), 'Koilon Ø 98,0 m (210°)', new THREE.Vector3(0, 2.2, 0));
    addDim(this.greekDimsGroup, new THREE.Vector3(-22, 0, 19), new THREE.Vector3(-22, 7.4, 19), 'Skené Griega H = 7,4 m', new THREE.Vector3(-4, 1.8, 0));

    this.dimsGroup.add(this.romanDimsGroup, this.greekDimsGroup);
  }

  // ───────────────────────────── PUBLIC API ─────────────────────────────

  public setMode(mode: TheatreMode) {
    this.studio?.invalidate();
    this.mode = mode;
    const isGreek = mode === 'greekComparison';
    const isCut = mode === 'romanCutaway';

    this.modeObjects.forEach(({ obj, scope }) => {
      if (isGreek) {
        obj.visible = scope === 'greekOnly';
      } else if (isCut) {
        obj.visible = scope === 'romanAlways';
      } else {
        obj.visible = scope === 'romanAlways' || scope === 'romanCutawayHide';
      }
    });

    this.romanDimsGroup.visible = !isGreek;
    this.greekDimsGroup.visible = isGreek;

    this.layerVisibility.hillsideTerrain = isGreek;
    this.layers.hillsideTerrain.visible = isGreek;
  }

  public setTheme(theme: 'dark' | 'light') {
    this.opts.theme=theme;
    this.studio?.invalidate();
    const dark = theme === 'dark';
    this.scene.background = new THREE.Color(dark ? 0x0a0a0e : 0xf0f1f4);
    this.scene.fog = new THREE.Fog(dark ? 0x0a0a0e : 0xf0f1f4, 220, 560);
    (this.ground.material as THREE.MeshStandardMaterial).color.setHex(dark ? 0x222228 : 0xdadce2);
    this.hemi.intensity = dark ? 0.68 : 0.85;
  }

  public setRenderMode(mode: TheatreRenderMode) {
    this.monochrome = mode === 'maqueta';
    this.studio?.invalidate();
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
    this.refreshHighlight();
  }

  public setLayerVisible(key: TheatreLayerKey, visible: boolean) {
    this.studio?.invalidate();
    this.layerVisibility[key] = visible;
    if (this.layers[key]) this.layers[key].visible = visible;
  }

  public setExploded(amount: number) {
    this.studio?.invalidate();
    this.layers.stageRoof.position.y = amount * 24;
    this.layers.porticusSumma.position.y = amount * 16;
    this.layers.scaenaeFrons.position.z = amount * 10;
    this.layers.caveaSeating.position.y = amount * 10;
    this.layers.outerFacade.position.y = amount * 4;
    this.layers.postScaenam.position.z = amount * 16;
  }

  public setExtrusion(amount: number) {
    this.studio?.invalidate();
    this.extrusion = Math.max(0.015, Math.min(1, amount));
    this.root.scale.y = this.extrusion;
    this.planDrawing.visible = this.extrusion < 0.24;
  }

  public setSection(enabled: boolean) {
    this.studio?.invalidate();
    this.sectionOn = enabled;
    const planes = enabled ? [this.clipPlane] : [];
    const seen = new Set<THREE.Material>();
    this.root.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (!m) return;
      const mats = Array.isArray(m) ? m : [m];
      mats.forEach((mat) => {
        if (seen.has(mat)) return;
        seen.add(mat);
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
    const elev = THREE.MathUtils.degToRad(20 + Math.sin(f * Math.PI) * 52);
    const azim = THREE.MathUtils.degToRad(-120 + f * 220);
    const dist = 165;
    this.sun.position.set(
      Math.cos(elev) * Math.sin(azim) * dist,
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

  public setCameraPreset(preset: TheatreCameraPreset) {
    const lenses: Record<string,number>={atriumDetail:71,axialVista:65,peristyleGarden:73,triclinium:65,
      eastFront:46,doricCorner:48,naosInterior:54,opisthodomosIonic:59,ordersDetail:43,interiorBowl:66,hypogeum:62,
      frigidarium:72,caldarium:69,natatio:63,palaestra:65,domeUp:72,naveAxis:62,galleryColonnade:60};
    this.fieldOfView=lenses[preset]??41;
    this.fitStudioLens();
    this.presetPlan = preset === 'plan2d';
    this.studio?.invalidate();
    const hideDims = preset === 'scaenaDetail' || preset === 'caveaView' || preset === 'postScaenam' || preset === 'plan2d' || preset === 'section';
    this.dimsGroup.visible = this.userDimsEnabled && !hideDims;

    const presets: Record<TheatreCameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
      orbit: { pos: [82, 54, -84], target: [0, 10, -4] },
      scaenaDetail: { pos: [12, 20.0, -30], target: [0, 12.2, 8.5] },      // Elevated inside open bowl -> clear full vista of 2-tier Mérida Scaenae Frons!
      caveaView: { pos: [-26, 20.5, 6.2], target: [0, 11.5, -26.0] },      // Wide diagonal stage vista across Orchestra, Cavea, Scalaria, Porticus & Sacellum!
      exteriorFacade: { pos: [54, 24, -84], target: [0, 13, -32] },        // Semicircular Teatro de Marcelo 3-tier travertine curved arcade!
      postScaenam: { pos: [44, 24, 56], target: [0, 7.5, 22] },            // Peristyle Garden, Pool, Aula Sacra & Articulated Rear Postscaenium Brick Wall!
      section: { pos: [110, 21, -2], target: [-6, 11, -2] },               // Clean Longitudinal Axial Section Cut through Open Vaulted Bay!
      plan2d: { pos: [0, 175, 0.1], target: [0, 0, -4] },
      elevation: { pos: [0, 15, -135], target: [0, 13, -25] },             // Pure CAD Semicircular Outer Elevation!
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
      if (this.sectionOn && h.point.x > 1.1) continue;
      const id = h.object.userData.elementId as string | undefined;
      if (id && THEATRE_ELEMENTS[id]) return id;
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
    this.studio?.invalidate();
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
    this.studio.style(this.opts.theme,this.monochrome,!this.sectionOn && !this.presetPlan);
    if(!this.studio.render()) return;
    this.labelRenderer.render(this.scene, this.camera);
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
