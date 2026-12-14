import { VisitControls } from './VisitControls';
import { StudioRender } from './StudioRender';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {
  HagiaCameraPreset,
  HagiaLayerKey,
  HagiaMode,
} from '@/types/harq';
import { HAGIA_ELEMENTS } from '@/data/hagiaSophia';
import { PBRTextureSet } from './pantheonTextures';
import { createHagiaTextureLibrary, HagiaTextureLibrary } from './hagiaTextures';
import {
  createByzantineColumnParts,
  createFloatingDomeSectorParts,
  createGreatArchGeo,
  createHalfDomeParts,
  createOttomanMinaretParts,
  createSinglePendentiveGeo,
  HS_SURVEY,
} from './hagiaGeometry';
import { hagiaFinish } from './hagiaFinish';

export type HagiaRenderMode = 'material' | 'maqueta';

export interface HagiaSceneOptions {
  theme: 'dark' | 'light';
  quality: 'ultra' | 'balanced';
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
}

const H = HS_SURVEY;
const SELECT_COLOR = new THREE.Color(0xcbd5e1);

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

type ModeScope = 'always' | 'hideInCutaway' | 'byzantineOnly' | 'istanbulOnly';

interface ModeRec {
  obj: THREE.Object3D;
  scope: ModeScope;
}

export class HagiaScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private labelRenderer: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private downPos = { x: 0, y: 0 };
  private opts: HagiaSceneOptions;

  private textures: HagiaTextureLibrary;
  private envRT: THREE.WebGLRenderTarget;

  private root = new THREE.Group();
  private layers: Record<HagiaLayerKey, THREE.Group> = {} as Record<HagiaLayerKey, THREE.Group>;
  private layerVisibility: Record<HagiaLayerKey, boolean> = {
    mainDome40: true,
    pendentivesArches: true,
    halfDomesExedrae: true,
    mainPiersButtresses: true,
    tympanaCurtainWalls: true,
    colonnadesGalleries: true,
    aislesNarthex: true,
    marbleFloorsRevetment: true,
    leadRoofsShell: true,
    ottomanMinarets: false,
    thrustOverlay: false,
  };

  private modeObjects: ModeRec[] = [];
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
      emissive: number;
      emissiveIntensity: number;
    }
  >();

  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private domeHaloLight: THREE.PointLight;
  private naveBounceLight: THREE.PointLight;
  private grid: THREE.Group;
  private dimsGroup = new THREE.Group();
  private ground: THREE.Mesh;

  // Longitudinal West–East Axial Section Cut at Z = +1.6 m (keeps North half Z <= +1.6 m, mirroring ETSA plate!)
  private clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1.6);
  private sectionOn = false;
  private userDimsEnabled = true;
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

  constructor(container: HTMLElement, opts: HagiaSceneOptions) {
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

    this.camera = new THREE.PerspectiveCamera(39, w / h, 0.4, 1500);
    this.camera.position.set(110, 68, 118);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(-6, 22, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 6.0;
    this.controls.maxDistance = 360;
    this.controls.maxPolarAngle = Math.PI * 0.993;

    // Golden Bosphorus Daylight + Luminous Byzantine Interior Halo Lighting!
    this.hemi = new THREE.HemisphereLight(0xf3f6fc, 0x5c4d3e, 0.72);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff5e4, 2.75);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -95; sc.right = 95; sc.top = 95; sc.bottom = -95; sc.near = 5; sc.far = 360;
    const smSize = opts.quality === 'ultra' ? 4096 : 2048;
    this.sun.shadow.mapSize.set(smSize, smSize);
    this.sun.shadow.bias = -0.00045;
    this.sun.shadow.normalBias = 0.045;
    this.scene.add(this.sun, this.sun.target);
    this.sun.target.position.set(0, 18, 0);

    // Warm golden glow radiating inside the 40-window dome & golden mosaics!
    this.domeHaloLight = new THREE.PointLight(0xffe9b8, 220, 105, 1.2);
    this.domeHaloLight.position.set(0, 41, 0);
    this.naveBounceLight = new THREE.PointLight(0xfff1d6, 130, 88, 1.3);
    this.naveBounceLight.position.set(0, 14, 0);
    this.scene.add(this.domeHaloLight, this.naveBounceLight);

    this.textures = createHagiaTextureLibrary();

    this.ground = new THREE.Mesh(
      new THREE.CircleGeometry(280, 72),
      new THREE.MeshStandardMaterial({ color: 0x222228, roughness: 0.96, metalness: 0 }),
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = -0.06;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    this.grid = this.buildGrid();
    this.scene.add(this.grid);

    this.scene.add(this.root);
    this.buildAllLayers();

    this.buildDimensions();
    this.scene.add(this.dimsGroup);

    this.studio = new StudioRender(this.renderer,this.scene,this.camera,this.sun,this.ground,opts.quality==='ultra','santa-sofia',104);
    this.controls.addEventListener('change',this.studio.motion);
    this.controls.addEventListener('start',()=>{ this.tween=null; });
    this.setTheme(opts.theme);
    this.setSunHour(14.5);
    (Object.keys(this.layerVisibility) as HagiaLayerKey[]).forEach((k) => {
      this.layers[k].visible = this.layerVisibility[k];
    });
    this.setMode('byzantine562');

    const el = this.renderer.domElement;
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointerup', this.onPointerUp);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);

    this.visit = new VisitControls(this.renderer,this.camera,this.controls,78,()=>this.studio.invalidate());
    this.fitStudioLens();
    this.renderer.setAnimationLoop(this.loop);
  }

  private pbrMat(
    elementId: string,
    texSet: PBRTextureSet | null,
    opts: {
      color?: number;
      roughness?: number;
      metalness?: number;
      bumpScale?: number;
      side?: THREE.Side;
      transparent?: boolean;
      opacity?: number;
      emissive?: number;
      emissiveIntensity?: number;
    } = {},
  ): THREE.MeshStandardMaterial {
    const color = opts.color ?? 0xffffff;
    const roughness = opts.roughness ?? 0.68;
    const metalness = opts.metalness ?? 0.0;
    const emissive = opts.emissive ?? 0x000000;
    const emissiveIntensity = opts.emissiveIntensity ?? 0.0;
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
      transparent: opts.transparent ?? false,
      opacity: opts.opacity ?? 1.0,
      emissive,
      emissiveIntensity,
    });

    const list = this.elementMaterials.get(elementId) ?? [];
    list.push(m);
    this.elementMaterials.set(elementId, list);
    this.originalMatProps.set(m, { color, map, bumpMap, roughnessMap, roughness, metalness, emissive, emissiveIntensity });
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

  private registerMode(obj: THREE.Object3D, scope: ModeScope) {
    this.modeObjects.push({ obj, scope });
  }

  private buildAllLayers() {
    const keys: HagiaLayerKey[] = [
      'mainDome40',
      'pendentivesArches',
      'halfDomesExedrae',
      'mainPiersButtresses',
      'tympanaCurtainWalls',
      'colonnadesGalleries',
      'aislesNarthex',
      'marbleFloorsRevetment',
      'leadRoofsShell',
      'ottomanMinarets',
      'thrustOverlay',
    ];
    keys.forEach((k) => {
      const g = new THREE.Group();
      g.name = k;
      this.layers[k] = g;
      this.root.add(g);
    });

    this.buildFloorsAndMainPiers();
    this.buildPendentivesArchesAndFloatingDome();
    this.buildHalfDomesExedraeAndApse();
    this.buildTympanaColonnadesAislesAndNarthex();
    this.buildOttomanMinaretsAndMedallions();
    hagiaFinish(this.layers, this.textures, this.pbrMat.bind(this), this.tag.bind(this), this.registerMode.bind(this));
    this.buildThrustFlowOverlay();
  }

  // ─── 1. PROCONNESIAN MARBLE FLOOR, IMPERIAL OMPHALION, 4 MAIN PIERS & 4 COLOSSAL BUTTRESS TOWERS ───
  private buildFloorsAndMainPiers() {
    const LFlr = this.layers.marbleFloorsRevetment;
    const LPir = this.layers.mainPiersButtresses;

    const marbleFloorMat = this.pbrMat('doubleNarthexImperial', this.textures.proconnesianMarble, { roughness: 0.32, bumpScale: 0.04 });
    const porphyryMat = this.pbrMat('doubleNarthexImperial', this.textures.redPorphyry, { roughness: 0.28 });
    const verdeMat = this.pbrMat('verdeAnticoColonnades', this.textures.verdeAntico, { roughness: 0.3 });
    const pierStoneMat = this.pbrMat('mainLimestonePiers', this.textures.ashlarLimestone, { roughness: 0.72, bumpScale: 0.1 });
    const extPlasterMat = this.pbrMat('mainLimestonePiers', this.textures.byzantineExterior, { roughness: 0.84, bumpScale: 0.12 });

    // Main Sanctuary & Narthex Marble Pavement Platform (86 × 72 m)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(86, 0.45, 72), marbleFloorMat);
    floor.position.set(-4.0, 0.22, 0);
    this.tag(floor, 'doubleNarthexImperial', false, true);
    LFlr.add(floor);

    // Famous Imperial OMPHALION (Byzantine Coronation Polychrome Medallion in SE crossing bay!)
    const omphG = new THREE.Group();
    const oBase = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.08, 7.2), marbleFloorMat);
    const oCenter = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.1, 28), porphyryMat);
    omphG.add(oBase, oCenter);
    [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([dx, dz]) => {
      const sat = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.1, 20), verdeMat);
      sat.position.set(dx, 0.01, dz);
      omphG.add(sat);
    });
    omphG.position.set(7.2, 0.46, 6.8);
    this.tag(omphG, 'doubleNarthexImperial', false, true);
    LFlr.add(omphG);

    // 4 COLOSSAL ASHLAR LIMESTONE MAIN PIERS at corners of the 31.2 m central crossing (±18.2, ±18.2)
    // + 4 GIGANTIC EXTERIOR TRANSVERSE BUTTRESS TOWERS bracing North & South dome thrusts!
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sz) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(6.0, 24.5, 6.2), pierStoneMat);
        pier.position.set(sx * 18.2, 12.25, sz * 18.2);
        this.tag(pier, 'mainLimestonePiers', true, true);
        LPir.add(pier);

        // Colossal Exterior Transverse Buttress Tower bridging North/South over the vaulted side aisles!
        const butUpper = new THREE.Mesh(new THREE.BoxGeometry(5.6, 15.6, 14.5), extPlasterMat);
        butUpper.position.set(sx * 18.2, 30.8, sz * 27.5);
        const butOuter = new THREE.Mesh(new THREE.BoxGeometry(6.4, 24.5, 5.8), extPlasterMat);
        butOuter.position.set(sx * 18.2, 12.25, sz * 33.0);
        // Connecting transverse flying bridge arch between main pier & outer buttress tower at gallery level!
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.2, 10.2), pierStoneMat);
        bridge.position.set(sx * 18.2, 22.8, sz * 25.6);
        this.tag(butUpper, 'mainLimestonePiers', true, true);
        this.tag(butOuter, 'mainLimestonePiers', true, true);
        this.tag(bridge, 'mainLimestonePiers', true, true);
        LPir.add(butUpper, butOuter, bridge);
      });

      // 4 Secondary East & West Piers supporting the twin Great Half-Domes & 4 Diagonal Exedrae!
      [-1, 1].forEach((sz) => {
        const secPier = new THREE.Mesh(new THREE.BoxGeometry(5.2, 23.8, 5.2), pierStoneMat);
        secPier.position.set(sx * 30.2, 11.9, sz * 11.2);
        this.tag(secPier, 'mainLimestonePiers', true, true);
        LPir.add(secPier);
      });
    });
  }

  // ─── 2. 4 EXACT 3D SPHERICAL PENDENTIVES, 4 GREAT ARCHES & 40-WINDOW FLOATING RIBBED DOME! ───
  private buildPendentivesArchesAndFloatingDome() {
    const LPen = this.layers.pendentivesArches;
    const LDom = this.layers.mainDome40;
    const LRof = this.layers.leadRoofsShell;

    const mosaicMat = this.pbrMat('sphericalPendentives', this.textures.goldMosaic, { roughness: 0.42, metalness: 0.22, bumpScale: 0.08 });
    const domeGoldMat = this.pbrMat('floatingRibbedDome', this.textures.goldDomeRibs, { roughness: 0.38, metalness: 0.26, bumpScale: 0.1 });
    const brickMat = this.pbrMat('floatingRibbedDome', this.textures.byzantineExterior, { roughness: 0.82, bumpScale: 0.12 });
    const leadMat = this.pbrMat('floatingRibbedDome', this.textures.leadSheathing, { roughness: 0.56, metalness: 0.32, bumpScale: 0.1 });
    const finialGoldMat = this.pbrMat('floatingRibbedDome', null, { color: 0xe6be58, roughness: 0.28, metalness: 0.85 });
    const glowWinMat = this.pbrMat('floatingRibbedDome', null, {
      color: 0xfff8e6,
      roughness: 0.15,
      emissive: 0xffefc8,
      emissiveIntensity: 0.78,
      transparent: true,
      opacity: 0.9,
    });

    // A) 4 SEMICIRCULAR GREAT ARCHES (ARCOS TORALES, Ø 31.2 m, y = 23.0 -> 38.6 m)
    const greatArchGeo = createGreatArchGeo(H.halfSpan * 2, 2.25, 3.2);
    // North & South Great Arches (spanning X = -15.6..+15.6 at Z = ±15.6)
    [-1, 1].forEach((sz) => {
      const a = new THREE.Mesh(greatArchGeo, mosaicMat);
      a.position.set(0, H.archSpringY, sz * H.halfSpan);
      this.tag(a, 'sphericalPendentives', true, true);
      LPen.add(a);
    });
    // East & West Great Arches (spanning Z = -15.6..+15.6 at X = ±15.6)
    [-1, 1].forEach((sx) => {
      const a = new THREE.Mesh(greatArchGeo, mosaicMat);
      a.rotation.y = Math.PI / 2;
      a.position.set(sx * H.halfSpan, H.archSpringY, 0);
      this.tag(a, 'sphericalPendentives', true, true);
      LPen.add(a);
    });

    // B) ALL 4 MATHEMATICALLY EXACT 3D SPHERICAL PENDENTIVES (PECHINAS ESFÉRICAS!)
    // Always kept visible in structuralCutaway so all 4 spherical triangles stand out heroically!
    ([
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as [1 | -1, 1 | -1][]).forEach(([sx, sz]) => {
      const penGeo = createSinglePendentiveGeo(H.halfSpan, H.archSpringY, 1.25, sx, sz, 22, 14);
      const penMesh = new THREE.Mesh(penGeo, mosaicMat);
      this.tag(penMesh, 'sphericalPendentives', true, true);
      LPen.add(penMesh);
    });

    // C) 40-RIBBED "FLOATING" DOME (Ø 31.2 m, H = 55.6 m) split into Main 30 Bays vs. SE Cutaway 10 Bays!
    const buildDomeSector = (b0: number, b1: number, scope: ModeScope) => {
      const parts = createFloatingDomeSectorParts(H.halfSpan, H.corniceY, H.domeApexY, b0, b1, 40);
      const innerG = new THREE.Group();
      innerG.add(
        new THREE.Mesh(parts.innerMosaicGeo, domeGoldMat),
        new THREE.Mesh(parts.brickPiersGeo, brickMat),
        new THREE.Mesh(parts.windowGlassGeo, glowWinMat),
        new THREE.Mesh(parts.interiorRibsGeo, domeGoldMat),
      );
      this.tag(innerG, 'floatingRibbedDome', true, true);
      this.registerMode(innerG, scope);
      LDom.add(innerG);

      const leadShell = new THREE.Mesh(parts.outerLeadGeo, leadMat);
      this.tag(leadShell, 'floatingRibbedDome', true, true);
      this.registerMode(leadShell, scope);
      LRof.add(leadShell);
    };

    // South 90° cutaway window (bays 35..40 & 0..5 -> phi in [-PI/4, +PI/4] facing +Z South!)
    // Opens straight toward the Pechinas cutaway camera while keeping 30 bays (75%) solid!
    buildDomeSector(0, 5, 'hideInCutaway');
    buildDomeSector(35, 40, 'hideInCutaway');
    buildDomeSector(5, 35, 'always');

    // D) CROWNING FINIALS AT APEX (y = 56.5 -> 60.8 m): Byzantine Cross (562 AD) ↔ Ottoman Crescent (Istanbul)!
    const crossG = new THREE.Group();
    const cStem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 4.0, 10), finialGoldMat);
    cStem.position.y = H.domeApexY + 2.6;
    const cBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.28, 0.26), finialGoldMat);
    cBar.position.y = H.domeApexY + 3.4;
    crossG.add(cStem, cBar);
    this.tag(crossG, 'floatingRibbedDome', true, false);
    this.registerMode(crossG, 'byzantineOnly');
    LDom.add(crossG);

    const cresG = new THREE.Group();
    const crStem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 3.8, 12), finialGoldMat);
    crStem.position.y = H.domeApexY + 2.5;
    const crRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.16, 10, 22, Math.PI * 1.45), finialGoldMat);
    crRing.rotation.z = -Math.PI * 0.22;
    crRing.position.y = H.domeApexY + 4.8;
    cresG.add(crStem, crRing);
    this.tag(cresG, 'ottomanMinaretsSinan', true, false);
    this.registerMode(cresG, 'istanbulOnly');
    LDom.add(cresG);
  }

  // ─── 3. 2 COLOSSAL HALF-DOMES, 4 DIAGONAL EXEDRAE CONCHES & EAST POLYGONAL SANCTUARY APSE! ───
  private buildHalfDomesExedraeAndApse() {
    const LHal = this.layers.halfDomesExedrae;
    const LRof = this.layers.leadRoofsShell;
    const LCol = this.layers.colonnadesGalleries;

    const mosaicMat = this.pbrMat('halfDomesCascade', this.textures.goldMosaic, { roughness: 0.42, metalness: 0.22 });
    const leadMat = this.pbrMat('halfDomesCascade', this.textures.leadSheathing, { roughness: 0.56, metalness: 0.32 });
    const extMat = this.pbrMat('eastSanctuaryApse', this.textures.byzantineExterior, { roughness: 0.82 });
    const porphyryMat = this.pbrMat('fourExedraeConches', this.textures.redPorphyry, { roughness: 0.32 });
    const capMat = this.pbrMat('verdeAnticoColonnades', this.textures.proconnesianMarble, { color: 0xeee9df, roughness: 0.44 });
    const glowWinMat = this.pbrMat('eastSanctuaryApse', null, {
      color: 0xfff8e6,
      emissive: 0xffefc8,
      emissiveIntensity: 0.7,
    });

    // A) EAST (+X) & WEST (-X) GREAT HALF-DOMES (Ø 31.2 m, y = 23.0 -> 38.6 m!)
    const hdParts = createHalfDomeParts(H.halfSpan, H.archSpringY, 1.15);
    [-1, 1].forEach((sx) => {
      const inner = new THREE.Mesh(hdParts.innerGeo, mosaicMat);
      const outer = new THREE.Mesh(hdParts.outerGeo, leadMat);
      inner.position.set(sx * H.halfSpan, 0, 0);
      outer.position.set(sx * H.halfSpan, 0, 0);
      if (sx < 0) {
        inner.rotation.y = Math.PI;
        outer.rotation.y = Math.PI;
      }
      this.tag(inner, 'halfDomesCascade', true, true);
      this.tag(outer, 'halfDomesCascade', true, true);
      LHal.add(inner);
      LRof.add(outer);

    });

    // B) 4 DIAGONAL EXEDRAE CONCHES (R = 5.6 m) WITH TWIN RED PORPHYRY COLUMNS BELOW & 6 COLUMNS ABOVE!
    const exParts = createHalfDomeParts(5.6, 17.8, 0.85);
    const exColLow = createByzantineColumnParts(10.2, 0.52);
    const exColHigh = createByzantineColumnParts(7.2, 0.36);

    [
      { sx: 1, sz: -1, rot: -Math.PI / 4 },
      { sx: 1, sz: 1, rot: Math.PI / 4 },
      { sx: -1, sz: -1, rot: (-3 * Math.PI) / 4 },
      { sx: -1, sz: 1, rot: (3 * Math.PI) / 4 },
    ].forEach(({ sx, sz, rot }) => {
      const cx = sx * 24.6;
      const cz = sz * 12.6;
      const inner = new THREE.Mesh(exParts.innerGeo, mosaicMat);
      const outer = new THREE.Mesh(exParts.outerGeo, leadMat);
      inner.position.set(cx, 0, cz);
      outer.position.set(cx, 0, cz);
      inner.rotation.y = -rot;
      outer.rotation.y = -rot;
      this.tag(inner, 'fourExedraeConches', true, true);
      this.tag(outer, 'fourExedraeConches', true, true);
      LHal.add(inner);
      LRof.add(outer);

      // Curved masonry backing wall beneath the exedra conch + twin porphyry ground columns & upper columns
      const colG = new THREE.Group();
      [-0.42, 0.42].forEach((da) => {
        const a = rot + da;
        const px = cx + 4.9 * Math.cos(a);
        const pz = cz + 4.9 * Math.sin(a);
        const sh = new THREE.Mesh(exColLow.shaftGeo, porphyryMat);
        const cp = new THREE.Mesh(exColLow.capitalBaseGeo, capMat);
        sh.position.set(px, 0.45, pz);
        cp.position.set(px, 0.45, pz);
        colG.add(sh, cp);
      });
      [-0.65, -0.22, 0.22, 0.65].forEach((da) => {
        const a = rot + da;
        const px = cx + 4.9 * Math.cos(a);
        const pz = cz + 4.9 * Math.sin(a);
        const sh = new THREE.Mesh(exColHigh.shaftGeo, porphyryMat);
        const cp = new THREE.Mesh(exColHigh.capitalBaseGeo, capMat);
        sh.position.set(px, H.galleryY, pz);
        cp.position.set(px, H.galleryY, pz);
        colG.add(sh, cp);
      });
      this.tag(colG, 'fourExedraeConches', true, true);
      LCol.add(colG);
    });

    // C) EAST SANCTUARY APSE (BEMA — Semicircular Golden Conch inside, 3-Sided Polygonal Outside!)
    const apseParts = createHalfDomeParts(6.35, 18.2, 0.72);
    const apseIn = new THREE.Mesh(apseParts.innerGeo, mosaicMat);
    const apseOut = new THREE.Mesh(apseParts.outerGeo, leadMat);
    apseIn.position.set(31.2, 0, 0);
    apseOut.position.set(31.55, 0, 0);
    // Golden triumphal arch rim framing the East Sanctuary Apse cleanly from inside the nave
    const apseRim = new THREE.Mesh(new THREE.TorusGeometry(6.35, 0.42, 10, 26, Math.PI), mosaicMat);
    apseRim.rotation.y = Math.PI / 2;
    apseRim.position.set(31.2, 18.2, 0);
    // Polygonal 3-sided exterior sanctuary drum (y = 0 -> 18.5 m) with twin-tier glowing windows!
    const apseWall = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 18.4, 6, 1, true, 0, Math.PI), extMat);
    apseWall.position.set(31.2, 9.2, 0);
    const apseWinG = new THREE.Group();
    [-0.52, 0, 0.52].forEach((ang) => {
      [7.2, 13.8].forEach((wy) => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.2, 1.9), glowWinMat);
        w.position.set(31.2 + 6.35 * Math.cos(ang), wy, 6.35 * Math.sin(ang));
        w.rotation.y = -ang;
        apseWinG.add(w);
      });
    });
    this.tag(apseIn, 'eastSanctuaryApse', true, true);
    this.tag(apseOut, 'eastSanctuaryApse', true, true);
    this.tag(apseRim, 'eastSanctuaryApse', true, true);
    this.tag(apseWall, 'eastSanctuaryApse', true, true);
    this.tag(apseWinG,'eastSanctuaryApse',false,false);
    LHal.add(apseIn, apseRim, apseWall, apseWinG);
    LRof.add(apseOut);
  }

  // ─── 4. NORTH/SOUTH CURTAIN TYMPANA (24 WINDOWS), VERDE ANTICO COLONNADES, GALLERIES & DOUBLE NARTHEX! ───
  private buildTympanaColonnadesAislesAndNarthex() {
    const LTym = this.layers.tympanaCurtainWalls;
    const LCol = this.layers.colonnadesGalleries;
    const LAis = this.layers.aislesNarthex;
    const LRof = this.layers.leadRoofsShell;

    const extMat = this.pbrMat('aislesNarthex', this.textures.byzantineExterior, { roughness: 0.84, bumpScale: 0.12 });
    const tympMat = this.pbrMat('northSouthTympana', this.textures.byzantineExterior, { color: 0xe6cda6, roughness: 0.72 });
    const verdeMat = this.pbrMat('verdeAnticoColonnades', this.textures.verdeAntico, { roughness: 0.34, bumpScale: 0.05 });
    const capMat = this.pbrMat('verdeAnticoColonnades', this.textures.proconnesianMarble, { color: 0xefebe2, roughness: 0.44 });
    const leadMat = this.pbrMat('aislesNarthex', this.textures.leadSheathing, { roughness: 0.56, metalness: 0.3 });
    const bronzeDoorMat = this.pbrMat('doubleNarthexImperial', null, { color: 0x3b2c1e, roughness: 0.44, metalness: 0.62 });
    const glowWinMat = this.pbrMat('northSouthTympana', null, {
      color: 0xfff8e6,
      emissive: 0xffefc8,
      emissiveIntensity: 0.72,
    });

    // A) NORTH & SOUTH NON-LOAD-BEARING CURTAIN TYMPANA (each pierced by 12 glowing arched windows: 7 + 5!)
    const tympShape = new THREE.Shape();
    tympShape.absarc(0, 0, H.halfSpan - 0.1, 0, Math.PI, false);
    tympShape.closePath();

    // Punch 7 lower + 5 upper arched window holes right through the tympanum!
    const punchArchedWin = (cx: number, y0: number, w: number, h: number) => {
      const r = w / 2;
      const hole = new THREE.Path();
      hole.moveTo(cx - r, y0);
      hole.lineTo(cx - r, y0 + h - r);
      hole.absarc(cx, y0 + h - r, r, Math.PI, 0, true);
      hole.lineTo(cx + r, y0);
      hole.closePath();
      tympShape.holes.push(hole);
    };
    for (let i = -3; i <= 3; i++) punchArchedWin(i * 3.4, 1.4, 1.9, 5.2);
    for (let i = -2; i <= 2; i++) punchArchedWin(i * 3.6, 8.0, 1.85, 4.6);

    const tympGeo = new THREE.ExtrudeGeometry(tympShape, { depth: 1.15, bevelEnabled: false, curveSegments: 28 });
    tympGeo.translate(0, 0, -0.575);

    [-1, 1].forEach((sz) => {
      const tg = new THREE.Group();
      const wall = new THREE.Mesh(tympGeo, tympMat);
      // Glowing glass backing behind the 12 pierced window apertures
      const glassDisc = new THREE.Mesh(new THREE.CircleGeometry(H.halfSpan - 1.2, 24, 0, Math.PI), glowWinMat);
      glassDisc.position.z = sz * 0.1;
      tg.add(wall, glassDisc);
      tg.position.set(0, H.archSpringY, sz * H.halfSpan);
      this.tag(tg, 'northSouthTympana', true, true);
      // South curtain tympanum hides in structuralCutaway to prove the Great Arch & Pendentives need ZERO load support from it!
      if (sz > 0) this.registerMode(tg, 'hideInCutaway');
      LTym.add(tg);
    });


    // C) VAULTED NORTH & SOUTH SIDE AISLES + UPPER GALLERIES (Z = ±16..±35 m) + EXTERIOR PERIMETER WALLS!
    [-1, 1].forEach((sz) => {
      const aG = new THREE.Group();
      // Upper Gallery Floor Slab (y = 12.2 m)
      const galFloor = new THREE.Mesh(new THREE.BoxGeometry(68, 0.8, 18.5), capMat);
      galFloor.position.set(0, H.galleryY, sz * 25.5);
      // Outer Flank Enclosure Wall with upper & lower arched window rows

      // Sloped Lead Roof covering the upper gallery!
      const gRoof = new THREE.Mesh(new THREE.BoxGeometry(72, 0.85, 19.5), leadMat);
      gRoof.rotation.x = sz * 0.08;
      gRoof.position.set(-1.5, 23.2, sz * 25.8);

      aG.add(galFloor);
      this.tag(aG, 'upperGalleriesTribuna', true, true);
      this.tag(gRoof, 'upperGalleriesTribuna', true, true);
      if (sz > 0) {
        this.registerMode(aG, 'hideInCutaway');
        this.registerMode(gRoof, 'hideInCutaway');
      }
      LAis.add(aG);
      LRof.add(gRoof);
    });

    // East Sanctuary Flanking Perimeter Walls (closing East end around the polygonal Apse!)
    [-1, 1].forEach((sz) => {
      const eWall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 22.8, 28.5), extMat);
      eWall.position.set(34.8, 11.4, sz * 20.5);
      this.tag(eWall, 'aislesNarthex', true, true);
      if (sz > 0) this.registerMode(eWall, 'hideInCutaway');
      LAis.add(eWall);
    });

    // D) WEST DOUBLE NARTHEX (X = -32 -> -46 m, 2 stories) & MONUMENTAL IMPERIAL GATE!
    const narG = new THREE.Group();

    // Inner Narthex dividing wall (X = -32.0 m) pierced centrally by the 7 m tall Imperial Gate!
    [-1, 1].forEach((sz) => {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(1.8, 22.8, 32.0), extMat);
      seg.position.set(-32.2, 11.4, sz * 18.8);
      narG.add(seg);
    });
    const impLint = new THREE.Mesh(new THREE.BoxGeometry(1.8, 14.8, 5.6), extMat);
    impLint.position.set(-32.2, 15.4, 0);
    const impDoor = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 4.6), bronzeDoorMat);
    impDoor.position.set(-32.2, 4.0, 0);
    // West Gallery floor + Lead Roof over the Double Narthex
    const nFloor = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.8, 70.0), capMat);
    nFloor.position.set(-38.8, H.galleryY, 0);
    const nRoof = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.9, 71.0), leadMat);
    nRoof.position.set(-38.8, 22.2, 0);
    narG.add(impLint, impDoor, nFloor);
    this.tag(narG, 'doubleNarthexImperial', true, true);
    this.tag(nRoof, 'doubleNarthexImperial', true, true);
    LAis.add(narG);
    LRof.add(nRoof);
  }

  // ─── 5. 4 SLENDER OTTOMAN MINARETS (H ≈ 60m) & INTERIOR CALLIGRAPHIC MEDALLIONS (ISTANBUL STATE!) ───
  private buildOttomanMinaretsAndMedallions() {
    const LMin = this.layers.ottomanMinarets;
    const stoneMat = this.pbrMat('ottomanMinaretsSinan', this.textures.minaretStone, { roughness: 0.72, bumpScale: 0.1 });
    const brickMinMat = this.pbrMat('ottomanMinaretsSinan', this.textures.byzantineBrick, { roughness: 0.85, bumpScale: 0.12 });
    const leadMat = this.pbrMat('ottomanMinaretsSinan', this.textures.leadSheathing, { roughness: 0.52, metalness: 0.36 });
    const medGreenMat = this.pbrMat('ottomanMinaretsSinan', null, { color: 0x163829, roughness: 0.45 });
    const medGoldMat = this.pbrMat('ottomanMinaretsSinan', null, { color: 0xe6bd5c, roughness: 0.3, metalness: 0.75 });

    const { stoneGeo, leadSpireGeo } = createOttomanMinaretParts(61.5);
    const minSpots: [number, number, boolean][] = [
      [-47.8, -37.2, false], // NW Sinan limestone minaret
      [-47.8, 37.2, false],  // SW Sinan limestone minaret
      [38.2, -37.2, false],  // NE minaret
      [38.2, 37.2, true],    // SE red-brick Fatih/Bayezid minaret!
    ];
    minSpots.forEach(([mx, mz, isBrick]) => {
      const mg = new THREE.Group();
      mg.add(new THREE.Mesh(stoneGeo, isBrick ? brickMinMat : stoneMat), new THREE.Mesh(leadSpireGeo, leadMat));
      mg.position.set(mx, 0, mz);
      this.tag(mg, 'ottomanMinaretsSinan', true, true);
      this.registerMode(mg, 'istanbulOnly');
      LMin.add(mg);
    });

  }

  // ─── 6. LIVE 3D STRUCTURAL FORCE-FLOW THRUST DIAGRAM (DOME -> PENDENTIVES -> HALF-DOMES & BUTTRESSES!) ───
  private buildThrustFlowOverlay() {
    const L = this.layers.thrustOverlay;
    const goldFlow = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.92 });
    const cyanFlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.94 });
    const redFlow = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 });

    const addArrow = (pts: THREE.Vector3[], mat: THREE.Material, radius = 0.45) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 8, false), mat);
      const last = pts[pts.length - 1];
      const prev = pts[pts.length - 2];
      const dir = last.clone().sub(prev).normalize();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.5, radius * 5.0, 10), mat);
      cone.position.copy(last);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      L.add(tube, cone);
    };

    // 1) Gold Compression Meridian Lines flowing down from Dome Apex -> Circular Cornice (y = 55.6 -> 38.6)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addArrow(
        [
          new THREE.Vector3(2.5 * Math.cos(a), 54.8, 2.5 * Math.sin(a)),
          new THREE.Vector3(10.5 * Math.cos(a), 49.0, 10.5 * Math.sin(a)),
          new THREE.Vector3(15.6 * Math.cos(a), 39.2, 15.6 * Math.sin(a)),
        ],
        goldFlow,
        0.38,
      );
    }

    // 2) Cyan Spherical Pendentive Funnels channeling circular ring loads into the 4 Corner Piers!
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
      addArrow(
        [
          new THREE.Vector3(sx * 11.0, 38.6, sz * 11.0),
          new THREE.Vector3(sx * 14.5, 31.5, sz * 14.5),
          new THREE.Vector3(sx * 17.6, 22.8, sz * 17.6),
          new THREE.Vector3(sx * 18.2, 6.0, sz * 18.2),
        ],
        cyanFlow,
        0.52,
      );

      // 3) Transverse North & South Buttress Thrust Vectors arrested by the 4 Giant Exterior Buttress Towers!
      addArrow(
        [
          new THREE.Vector3(sx * 18.2, 34.5, sz * 17.5),
          new THREE.Vector3(sx * 18.2, 28.0, sz * 26.5),
          new THREE.Vector3(sx * 18.2, 10.0, sz * 33.5),
        ],
        redFlow,
        0.5,
      );
    });

    // 4) Longitudinal East & West Cascade Vectors sliding down the 2 Great Half-Domes into the Exedrae & Apse!
    [-1, 1].forEach((sx) => {
      addArrow(
        [
          new THREE.Vector3(sx * 15.6, 38.6, 0),
          new THREE.Vector3(sx * 25.5, 34.0, 0),
          new THREE.Vector3(sx * 31.2, 23.0, 0),
          new THREE.Vector3(sx * 35.5, 10.0, 0),
        ],
        redFlow,
        0.54,
      );
    });
  }

  // ─── 7. GRID & OPEN-SKY DIMENSIONS ───
  private buildGrid(): THREE.Group {
    const g = new THREE.Group();
    const grid = new THREE.GridHelper(200, 40, 0x5c5c66, 0x32323a);
    grid.position.y = -0.02;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.28;
    g.add(grid);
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

    addDim(new THREE.Vector3(-H.halfSpan, 60.5, 0), new THREE.Vector3(H.halfSpan, 60.5, 0), 'Cúpula Ø 31,2 m · 40 vent.', new THREE.Vector3(0, 2.0, 0));
    addDim(new THREE.Vector3(38, 0, 12), new THREE.Vector3(38, H.domeApexY, 12), 'H = 55,6 m', new THREE.Vector3(5.5, 0, 0));
  }

  // ───────────────────────────── PUBLIC API ─────────────────────────────

  public setMode(mode: HagiaMode) {
    this.studio?.invalidate();
    const isCut = mode === 'structuralCutaway';
    const isIst = mode === 'istanbul';

    this.modeObjects.forEach(({ obj, scope }) => {
      if (scope === 'always') obj.visible = true;
      else if (scope === 'hideInCutaway') obj.visible = !isCut;
      else if (scope === 'byzantineOnly') obj.visible = !isIst;
      else if (scope === 'istanbulOnly') obj.visible = isIst;
    });

    this.layerVisibility.ottomanMinarets = isIst;
    this.layers.ottomanMinarets.visible = isIst;
    this.layerVisibility.thrustOverlay = isCut;
    this.layers.thrustOverlay.visible = isCut;
  }

  public setTheme(theme: 'dark' | 'light') {
    this.opts.theme=theme;
    this.studio?.invalidate();
    const dark = theme === 'dark';
    this.scene.background = new THREE.Color(dark ? 0x0a0a0e : 0xf0f1f4);
    this.scene.fog = new THREE.Fog(dark ? 0x0a0a0e : 0xf0f1f4, 240, 620);
    (this.ground.material as THREE.MeshStandardMaterial).color.setHex(dark ? 0x222228 : 0xdadce2);
    this.hemi.intensity = dark ? 0.72 : 0.88;
  }

  public setRenderMode(mode: HagiaRenderMode) {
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
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      } else {
        mat.map = orig.map;
        mat.bumpMap = orig.bumpMap;
        mat.roughnessMap = orig.roughnessMap;
        mat.color.setHex(orig.color);
        mat.roughness = orig.roughness;
        mat.metalness = orig.metalness;
        mat.emissive.setHex(orig.emissive);
        mat.emissiveIntensity = orig.emissiveIntensity;
      }
      mat.needsUpdate = true;
    });
    this.refreshHighlight();
  }

  public setLayerVisible(key: HagiaLayerKey, visible: boolean) {
    this.studio?.invalidate();
    this.layerVisibility[key] = visible;
    if (this.layers[key]) this.layers[key].visible = visible;
  }

  public setExploded(amount: number) {
    this.studio?.invalidate();
    this.layers.leadRoofsShell.position.y = amount * 26;
    this.layers.mainDome40.position.y = amount * 20;
    this.layers.pendentivesArches.position.y = amount * 12;
    this.layers.halfDomesExedrae.position.y = amount * 7;
    this.layers.tympanaCurtainWalls.position.y = amount * 4;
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
    const elev = THREE.MathUtils.degToRad(18 + Math.sin(f * Math.PI) * 52);
    const azim = THREE.MathUtils.degToRad(-115 + f * 225);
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

  public setCameraPreset(preset: HagiaCameraPreset) {
    const lenses: Record<string,number>={atriumDetail:71,axialVista:65,peristyleGarden:73,triclinium:65,
      eastFront:46,doricCorner:48,naosInterior:54,opisthodomosIonic:59,ordersDetail:43,interiorBowl:66,hypogeum:62,
      frigidarium:72,caldarium:69,natatio:63,palaestra:65,domeUp:72,naveAxis:62,galleryColonnade:60};
    this.fieldOfView=lenses[preset]??39;
    this.fitStudioLens();
    this.presetPlan = preset === 'plan2d';
    this.studio?.invalidate();
    const hideDims = preset !== 'orbit';
    this.dimsGroup.visible = this.userDimsEnabled && !hideDims;

    // Allow steep upward gazing inside the cathedral without dipping below ground outside!
    const isInterior = preset === 'domeUp' || preset === 'naveAxis' || preset === 'galleryColonnade';
    this.controls.maxPolarAngle = isInterior ? Math.PI * 0.94 : Math.PI * 0.495;

    const presets: Record<HagiaCameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
      // Wide editorial 3/4 view framing all 4 minarets & cascading domes cleanly without colliding with HUD
      orbit: { pos: [110, 68, 118], target: [-6, 22, 0] },
      // Dramatic upward gaze from the marble floor right into the 40-Window Floating Dome, 40 Ribs & 4 Pendentives!
      domeUp: { pos: [-9.0, 11.5, 9.5], target: [2.0, 44.5, -2.5] },
      // Sweeping 76m Liturgical Axis from the West Imperial Gate -> West Half-Dome -> Main Dome -> East Apse!
      naveAxis: { pos: [-28.5, 9.5, 0.4], target: [26.0, 20.5, 0] },
      // South Architectural Cutaway looking straight between the twin South buttresses onto the Pendentives & 3D Thrusts!
      pendentiveClose: { pos: [3, 35, 64], target: [0, 31, -2] },
      // Interior Nave/Gallery perspective framing both tiers of Verde Antico columns, Byzantine capitals & North 12-window Tympanum!
      galleryColonnade: { pos: [-9.5, 16.5, 11.2], target: [2.5, 19.5, -15.6] },
      // Full West–East Longitudinal Axial Section (mirroring official ETSA hagia-section-etsa.jpg plate!)
      section: { pos: [-8, 25, 134], target: [-8, 24, 0] },
      // Pure Top-Down Architectural Floor Plan mirroring official ETSA hagia-plan-hd-etsa.jpg plate!
      plan2d: { pos: [-11, 178, 0.1], target: [-11, 0, 0] },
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
      if (this.sectionOn && h.point.z > 1.65) continue;
      const id = h.object.userData.elementId as string | undefined;
      if (id && HAGIA_ELEMENTS[id]) return id;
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
        const orig = this.originalMatProps.get(m);
        if (orig && orig.emissiveIntensity > 0.2) return; // preserve glowing 40 dome windows!
        if (isSel) {
          m.emissive.copy(SELECT_COLOR);
          m.emissiveIntensity = 0.035;
        } else if (isHov) {
          m.emissive.copy(SELECT_COLOR);
          m.emissiveIntensity = 0.016;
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
