import { VisitControls } from './VisitControls';
import { StudioRender } from './StudioRender';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {
  DomusCameraPreset,
  DomusLayerKey,
  DomusTypologyMode,
  VitruvianAtriumType,
} from '@/types/harq';
import { DOMUS_ELEMENTS } from '@/data/domus';
import { PBRTextureSet } from './pantheonTextures';
import { createDomusTextureLibrary, DomusTextureLibrary } from './domusTextures';
import {
  createCourtyardRoofPair,
  createPiercedWall,
  createPompeianColumnGeo,
  createShedRoofPair,
  createSubterraneanCisternGeo,
  createTestudinateRoofPair,
  pottery,
  cypressCrown,
  DOM_SURVEY,
} from './domusGeometry';

export type DomusRenderMode = 'material' | 'maqueta';

export interface DomusSceneOptions {
  theme: 'dark' | 'light';
  quality: 'ultra' | 'balanced';
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
}

const S = DOM_SURVEY;
const SELECT_COLOR = new THREE.Color(0xcbd5e1);

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export class DomusScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private labelRenderer: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private downPos = { x: 0, y: 0 };
  private opts: DomusSceneOptions;

  private textures: DomusTextureLibrary;
  private envRT: THREE.WebGLRenderTarget;

  private root = new THREE.Group();
  private layers: Record<DomusLayerKey, THREE.Group> = {} as Record<DomusLayerKey, THREE.Group>;
  private layerVisibility: Record<DomusLayerKey, boolean> = {
    roofTiles: true,
    roofTimber: true,
    upperFloor: false,
    masonryWalls: true,
    frescoFloors: true,
    columnsOrders: true,
    furnitureLife: true,
    waterCistern: true,
    gardenStreet: true,
    analyticAxis: false,
  };

  // Typological & Vitruvian dynamic sub-groups
  private hellenisticGroups: THREE.Object3D[] = [];
  private italicOnlyGroups: THREE.Object3D[] = [];
  private lowerStreetRoofGroups: THREE.Object3D[] = [];
  private upperFloorGroups: THREE.Object3D[] = [];

  private atriumRoofTiles: Record<VitruvianAtriumType, THREE.Object3D> = {} as Record<VitruvianAtriumType, THREE.Object3D>;
  private atriumRoofTimber: Record<VitruvianAtriumType, THREE.Object3D> = {} as Record<VitruvianAtriumType, THREE.Object3D>;
  private atriumCols: Partial<Record<VitruvianAtriumType, THREE.Object3D>> = {};
  private impluviumStandardGroup = new THREE.Group();
  private impluviumCorinthianGroup = new THREE.Group();
  private impluviumClosedFloorGroup = new THREE.Group();
  private cisternGroup = new THREE.Group();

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
  private atriumLight: THREE.PointLight;
  private tablinumLight: THREE.PointLight;
  private rearLight: THREE.PointLight;
  private grid: THREE.Group;
  private planDrawing: THREE.Group;
  private dimsGroup = new THREE.Group();
  private ground: THREE.Mesh;

  // Longitudinal Axial Section Cut along X=0 (keeps West half X <= 0; viewed from East +X so Street is LEFT & Peristyle is RIGHT — matching ETSA drawing!)
  private clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  private sectionOn = false;
  private userDimsEnabled = true;
  private typologyMode: DomusTypologyMode = 'hellenistic';
  private atriumType: VitruvianAtriumType = 'tuscanicum';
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

  constructor(container: HTMLElement, opts: DomusSceneOptions) {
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
    this.scene.environmentIntensity = 0.42;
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

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.15, 600);
    this.camera.position.set(27, 22, 26);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 2.5, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = .19;
    this.controls.maxDistance = 120;
    this.controls.maxPolarAngle = Math.PI * 0.993;

    // ─── LIGHTING RIG (Mediterranean Sun + Calibrated Domestic Interior Bounce) ───
    this.hemi = new THREE.HemisphereLight(0xf3f6fb, 0x54493f, 0.72);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff6e8, 2.65);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 140;
    const smSize = opts.quality === 'ultra' ? 4096 : 2048;
    this.sun.shadow.mapSize.set(smSize, smSize);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.025;
    this.scene.add(this.sun, this.sun.target);
    this.sun.target.position.set(0, 1, 0);

    // Subtle interior fill lights so frescoes, Lararium, Tablinum & Triclinium glow cleanly without blowing out!
    this.atriumLight = new THREE.PointLight(0xfff4e2, 22, 18, 1.45);
    this.atriumLight.position.set(0, 4.3, 6.6);
    this.scene.add(this.atriumLight);

    this.tablinumLight = new THREE.PointLight(0xfff0d8, 14, 14, 1.5);
    this.tablinumLight.position.set(0, 4.1, -0.4);
    this.scene.add(this.tablinumLight);

    this.rearLight = new THREE.PointLight(0xfff3de, 18, 18, 1.45);
    this.rearLight.position.set(-2.2, 3.6, -13.8);
    this.scene.add(this.rearLight);

    this.textures = createDomusTextureLibrary();

    // Ground plane with clean cistern recess cutout directly below the impluvium (y = -0.06)
    const gShape = new THREE.Shape();
    gShape.absarc(0, 0, 140, 0, Math.PI * 2, false);
    const gHole = new THREE.Path();
    gHole.moveTo(-2.1, -9.1);
    gHole.lineTo(2.1, -9.1);
    gHole.lineTo(2.1, -4.1);
    gHole.lineTo(-2.1, -4.1);
    gHole.closePath();
    gShape.holes.push(gHole);
    this.ground = new THREE.Mesh(
      new THREE.ShapeGeometry(gShape, 48),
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

    this.studio = new StudioRender(this.renderer,this.scene,this.camera,this.sun,this.ground,opts.quality==='ultra','domus',37);
    this.controls.addEventListener('change',this.studio.motion);
    this.controls.addEventListener('start',()=>{ this.tween=null; });
    this.setTheme(opts.theme);
    this.setSunHour(11.0);
    (Object.keys(this.layerVisibility) as DomusLayerKey[]).forEach((k) => {
      this.layers[k].visible = this.layerVisibility[k];
    });
    this.setTypologyMode('hellenistic');
    this.setAtriumType('tuscanicum');
    this.setExtrusion(1);

    const el = this.renderer.domElement;
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointerup', this.onPointerUp);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);

    this.visit = new VisitControls(this.renderer,this.camera,this.controls,12,()=>this.studio.invalidate());
    this.fitStudioLens();
    this.renderer.setAnimationLoop(this.loop);
  }

  // ───────────────────────────── MATERIAL & TAGGING ─────────────────────────────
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
    } = {},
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
      bumpScale: opts.bumpScale ?? 0.06,
      roughnessMap,
      roughness,
      metalness,
      side: opts.side ?? THREE.DoubleSide,
      transparent: opts.transparent ?? false,
      opacity: opts.opacity ?? 1.0,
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
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = cast;
        o.receiveShadow = receive;
      }
    });
    this.pickables.push(obj);
    return obj;
  }

  private buildAllLayers() {
    const keys: DomusLayerKey[] = [
      'roofTiles',
      'roofTimber',
      'upperFloor',
      'masonryWalls',
      'frescoFloors',
      'columnsOrders',
      'furnitureLife',
      'waterCistern',
      'gardenStreet',
      'analyticAxis',
    ];
    keys.forEach((k) => {
      const g = new THREE.Group();
      g.name = k;
      this.layers[k] = g;
      this.root.add(g);
    });

    this.buildMasonryWallsAndFrescoes();
    this.buildFloorsAndMosaics();
    this.buildWaterCycleAndCistern();
    this.buildVitruvianAtria5Types();
    this.buildPeristyliumViridariumAndHortus();
    this.buildSecondaryRoofsAndUpperFloor();
    this.buildInteriorFurnishingsAndLife();
    this.buildRomanStreetAndAxis();
  }

  // ─── 1. LOAD-BEARING MASONRY WALLS (OPUS RETICULATUM) & INTERIOR IV-STYLE POMPEIAN FRESCO LININGS ───
  private buildMasonryWallsAndFrescoes() {
    const LW = this.layers.masonryWalls;
    const LF = this.layers.frescoFloors;

    const extPlasterMat = this.pbrMat('masonryOpera', this.textures.exteriorPlaster, { roughness: 0.88, bumpScale: 0.08 });
    const retMat = this.pbrMat('masonryOpera', this.textures.opusReticulatum, { roughness: 0.9, bumpScale: 0.14 });
    const redFrescoMat = this.pbrMat('atriumHall', this.textures.pompeianRedFresco, { roughness: 0.56, bumpScale: 0.04 });
    const ochreFrescoMat = this.pbrMat('alaeCubicula', this.textures.pompeianOchreFresco, { roughness: 0.58, bumpScale: 0.04 });
    const tablinumFrescoMat = this.pbrMat('tablinum', this.textures.pompeianRedFresco, { roughness: 0.52, bumpScale: 0.04 });
    const rearFrescoMat = this.pbrMat('exedraOecus', this.textures.pompeianRedFresco, { roughness: 0.54, bumpScale: 0.04 });

    const addWall = (
      x0: number, z0: number, x1: number, z1: number,
      h: number, thick: number,
      openings: { u0: number; u1: number; h0: number; h1: number }[],
      elementId: string,
      mat: THREE.Material,
      targetList?: THREE.Object3D[],
    ) => {
      const m = new THREE.Mesh(createPiercedWall(x0, z0, x1, z1, 0, h, thick, openings), mat);
      this.tag(m, elementId, true, true);
      LW.add(m);
      targetList?.push(m);
      return m;
    };

    // ── A) FRONT STREET FACADE (Z = +16.0, X = -7.2 -> +7.2): Taberna I + Fauces + Taberna II ──
    // Length = 14.4 m; u=0 is X=-7.2, u=7.2 is X=0
    addWall(-S.halfW, S.zStreet, S.halfW, S.zStreet, S.hSide, S.wallExt, [
      { u0: 0.85, u1: 4.85, h0: 0.0, h1: 3.15 },  // Wide Taberna I street shutter opening
      { u0: 6.05, u1: 8.35, h0: 0.0, h1: 3.35 },  // Noble Fauces / Ianua doorway
      { u0: 9.55, u1: 13.55, h0: 0.0, h1: 3.15 }, // Wide Taberna II street shutter opening
    ], 'masonryOpera', extPlasterMat);

    // Fauces corridor walls (X = ±1.25, Z = +11.6 -> +16.0)
    addWall(-S.xFauces, S.zAtriumN, -S.xFauces, S.zStreet, S.hSide, S.wallInt, [], 'faucesVestibulum', retMat);
    addWall(S.xFauces, S.zAtriumN, S.xFauces, S.zStreet, S.hSide, S.wallInt, [
      { u0: 1.8, u1: 2.8, h0: 0.0, h1: 2.35 }, // internal door into Taberna II
    ], 'faucesVestibulum', retMat);

    // North Atrium Wall (Z = +11.6): split into lower side-wing segments (4.05m) & tall central Atrium wall (5.45m) so zero wall pokes through side shed roofs!
    addWall(-S.halfW, S.zAtriumN, -S.xAtrium, S.zAtriumN, S.hSide, S.wallInt, [], 'alaeCubicula', retMat);
    addWall(S.xAtrium, S.zAtriumN, S.halfW, S.zAtriumN, S.hSide, S.wallInt, [], 'alaeCubicula', retMat);
    addWall(-S.xAtrium, S.zAtriumN, S.xAtrium, S.zAtriumN, S.hAtriumWall, S.wallInt, [
      { u0: 2.35, u1: 4.85, h0: 0.0, h1: 3.65 }, // Axial Fauces -> Atrium entry!
    ], 'atriumHall', retMat);

    // ── B) EXTERIOR WEST & EAST PERIMETER WALLS (Front + Atrium + Tablinum core: Z = -2.4 -> +16.0) ──
    addWall(-S.halfW, S.zTablinumS, -S.halfW, S.zStreet, S.hSide, S.wallExt, [], 'masonryOpera', extPlasterMat);
    addWall(S.halfW, S.zTablinumS, S.halfW, S.zStreet, S.hSide, S.wallExt, [], 'masonryOpera', extPlasterMat);

    // ── C) ATRIUM INNER SIDE WALLS (X = ±3.6, Z = +1.6 -> +11.6, H = 5.45 m!) ──
    // Length = 10.0 m (u=0 is Z=+1.6 South, u=10.0 is Z=+11.6 North):
    // Alae wide opening (u: 0.35 -> 3.15), Cubiculum 2 door (u: 4.5 -> 5.65), Cubiculum 1 door (u: 7.65 -> 8.8)
    const atrSideOpenings = [
      { u0: 0.35, u1: 3.15, h0: 0.0, h1: 3.55 }, // Wide open Ala portal!
      { u0: 4.45, u1: 5.65, h0: 0.0, h1: 2.55 }, // Cubiculum 2 doorway
      { u0: 7.65, u1: 8.85, h0: 0.0, h1: 2.55 }, // Cubiculum 1 doorway
    ];
    addWall(-S.xAtrium, S.zAtriumS, -S.xAtrium, S.zAtriumN, S.hAtriumWall, S.wallInt, atrSideOpenings, 'atriumHall', retMat);
    addWall(S.xAtrium, S.zAtriumS, S.xAtrium, S.zAtriumN, S.hAtriumWall, S.wallInt, atrSideOpenings, 'atriumHall', retMat);

    // Partitions dividing Cubicula & Alae inside West & East lateral bays (Z = +8.4 and Z = +5.0)
    [S.zAtriumS + 3.4, S.zAtriumS + 6.8].forEach((zp) => {
      addWall(-S.halfW, zp, -S.xAtrium, zp, S.hSide, 0.24, [], 'alaeCubicula', retMat);
      addWall(S.xAtrium, zp, S.halfW, zp, S.hSide, 0.24, [], 'alaeCubicula', retMat);
    });

    // ── D) SOUTH ATRIUM / TABLINUM HINGE WALLS (Z = +1.6 & Z = -2.4: side wings 4.05m, central Tablinum 5.75m!) ──
    addWall(-S.halfW, S.zAtriumS, -S.xAtrium, S.zAtriumS, S.hSide, S.wallInt, [
      { u0: 1.2, u1: 2.4, h0: 0.0, h1: 2.55 }, // West Winter Room door
    ], 'alaeCubicula', retMat);
    addWall(S.xAtrium, S.zAtriumS, S.halfW, S.zAtriumS, S.hSide, S.wallInt, [
      { u0: 1.0, u1: 2.1, h0: 0.0, h1: 2.35 }, // Culina service doorway
    ], 'andronCulina', retMat);
    addWall(-S.xAtrium, S.zAtriumS, S.xAtrium, S.zAtriumS, S.hTablinum, S.wallInt, [
      { u0: 1.35, u1: 5.85, h0: 0.0, h1: 4.35 }, // Grand Axial Tablinum Front Portal!
      { u0: 6.15, u1: 7.05, h0: 0.0, h1: 2.85 }, // Andron service corridor entry!
    ], 'tablinum', retMat);

    // Tablinum side partition walls (X = -2.4, X = +2.4, X = +3.6 from Z=-2.4 to Z=+1.6)
    addWall(-S.xTablinum, S.zTablinumS, -S.xTablinum, S.zAtriumS, S.hTablinum, S.wallInt, [], 'tablinum', retMat);
    addWall(S.xTablinum, S.zTablinumS, S.xTablinum, S.zAtriumS, S.hTablinum, S.wallInt, [], 'tablinum', retMat);
    addWall(S.xAtrium, S.zTablinumS, S.xAtrium, S.zAtriumS, S.hSide, 0.26, [], 'andronCulina', retMat);

    // Rear wall of Tablinum/Hinge opening wide onto Peristyle or Italic Hortus (Z = -2.4)
    addWall(-S.halfW, S.zTablinumS, -S.xAtrium, S.zTablinumS, S.hSide, S.wallInt, [], 'alaeCubicula', retMat);
    addWall(S.xAtrium, S.zTablinumS, S.halfW, S.zTablinumS, S.hSide, S.wallInt, [
      { u0: 0.9, u1: 1.9, h0: 1.5, h1: 2.6 }, // Culina smoke/light window
    ], 'andronCulina', retMat);
    addWall(-S.xAtrium, S.zTablinumS, S.xAtrium, S.zTablinumS, S.hTablinum - 0.3, S.wallInt, [
      { u0: 1.35, u1: 5.85, h0: 0.0, h1: 4.35 }, // Grand Axial Tablinum Rear Portal onto Garden!
      { u0: 6.15, u1: 7.05, h0: 0.0, h1: 2.85 }, // Andron exit into Peristyle!
    ], 'tablinum', retMat);

    // ── E) HELLENISTIC REAR PERISTYLE & RECEPTION WING WALLS (Z = -16.0 -> -2.4) ──
    addWall(-S.halfW, S.zRear, -S.halfW, S.zTablinumS, S.hSide, S.wallExt, [], 'peristylium', extPlasterMat, this.hellenisticGroups);
    addWall(S.halfW, S.zRear, S.halfW, S.zTablinumS, S.hSide, S.wallExt, [], 'peristylium', extPlasterMat, this.hellenisticGroups);
    // Rear boundary wall (Z = -16.0) with Posticum rear service door at East corner!
    addWall(-S.halfW, S.zRear, S.halfW, S.zRear, S.hRearWing, S.wallExt, [
      { u0: 11.6, u1: 12.7, h0: 0.0, h1: 2.4 }, // Posticum back door
    ], 'exedraOecus', extPlasterMat, this.hellenisticGroups);

    // Rear Reception Wing Front Wall (Z = -12.0: West Summer Triclinium + Central Exedra/Oecus + East Chamber)
    addWall(-S.halfW, S.zPeristyleS, S.halfW, S.zPeristyleS, S.hRearWing, S.wallInt, [
      { u0: 0.85, u1: 3.65, h0: 0.0, h1: 3.25 },  // Wide Triclinium view onto Peristyle!
      { u0: 4.75, u1: 9.65, h0: 0.0, h1: 3.85 },  // Monumental Axial Exedra/Oecus Portal!
      { u0: 10.8, u1: 12.1, h0: 0.0, h1: 2.65 },  // East Garden Chamber door
    ], 'exedraOecus', retMat, this.hellenisticGroups);

    // Partitions separating Triclinium (-7.2..-2.8), Exedra (-2.8..+2.8), and East Rear Chamber (+2.8..+7.2)
    addWall(-2.8, S.zRear, -2.8, S.zPeristyleS, S.hRearWing, S.wallInt, [], 'triclinium', retMat, this.hellenisticGroups);
    addWall(2.8, S.zRear, 2.8, S.zPeristyleS, S.hRearWing, S.wallInt, [], 'exedraOecus', retMat, this.hellenisticGroups);

    // ── F) ITALIC PRIMITIVE HORTUS ENCLOSURE WALL (low stone garden wall shown ONLY in 'italic' mode!) ──
    addWall(-S.halfW, -11.5, -S.halfW, S.zTablinumS, 2.6, S.wallExt, [], 'viridarium', extPlasterMat, this.italicOnlyGroups);
    addWall(S.halfW, -11.5, S.halfW, S.zTablinumS, 2.6, S.wallExt, [], 'viridarium', extPlasterMat, this.italicOnlyGroups);
    addWall(-S.halfW, -11.5, S.halfW, -11.5, 2.6, S.wallExt, [
      { u0: 6.4, u1: 7.9, h0: 0.0, h1: 2.2 }, // Rear hortus garden gate
    ], 'viridarium', extPlasterMat, this.italicOnlyGroups);

    // ── G) INTERIOR POMPEIAN FOURTH-STYLE FRESCO LININGS (separate 'frescoFloors' layer so hiding reveals raw Opus Reticulatum!) ──
    const addFrescoPlane = (
      x0: number, z0: number, x1: number, z1: number,
      h: number,
      openings: { u0: number; u1: number; h0: number; h1: number }[],
      mat: THREE.Material,
      elementId: string,
      targetList?: THREE.Object3D[],
    ) => {
      const m = new THREE.Mesh(createPiercedWall(x0, z0, x1, z1, 0.02, h, 0.04, openings), mat);
      this.tag(m, elementId, false, true);
      LF.add(m);
      targetList?.push(m);
    };

    // Atrium interior red IV-style frescoes (West, East, North & South faces cleanly offset inside masonry!)
    addFrescoPlane(-S.xAtrium + 0.18, S.zAtriumS, -S.xAtrium + 0.18, S.zAtriumN, 4.6, atrSideOpenings, redFrescoMat, 'atriumHall');
    addFrescoPlane(S.xAtrium - 0.18, S.zAtriumS, S.xAtrium - 0.18, S.zAtriumN, 4.6, atrSideOpenings, redFrescoMat, 'atriumHall');
    addFrescoPlane(-S.xAtrium + 0.18, S.zAtriumN - 0.18, S.xAtrium - 0.18, S.zAtriumN - 0.18, 4.6, [
      { u0: 2.25, u1: 4.65, h0: 0.0, h1: 3.65 },
    ], redFrescoMat, 'atriumHall');
    // Atrium South wall facing incoming visitor (frames the Tablinum & Andron portals in Pompeian Red!)
    addFrescoPlane(-S.xAtrium + 0.18, S.zAtriumS + 0.18, S.xAtrium - 0.18, S.zAtriumS + 0.18, 5.2, [
      { u0: 1.17, u1: 5.67, h0: 0.0, h1: 4.35 },
      { u0: 5.97, u1: 6.87, h0: 0.0, h1: 2.85 },
    ], redFrescoMat, 'tablinum');
    // Fauces interior red fresco corridor walls flanking Cave Canem
    addFrescoPlane(-S.xFauces + 0.18, S.zAtriumN, -S.xFauces + 0.18, S.zStreet, 3.85, [], redFrescoMat, 'faucesVestibulum');
    addFrescoPlane(S.xFauces - 0.18, S.zAtriumN, S.xFauces - 0.18, S.zStreet, 3.85, [
      { u0: 1.8, u1: 2.8, h0: 0.0, h1: 2.35 },
    ], redFrescoMat, 'faucesVestibulum');

    // Molded White Stucco Framing Pilasters & Architrave crowning the Axial Tablinum Portal!
    const pilMat = this.pbrMat('tablinum', this.textures.marbleCarrara, { roughness: 0.42 });
    [-2.28, 2.28].forEach((px) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.34, 4.4, 0.46), pilMat);
      pil.position.set(px, 2.2, S.zAtriumS + 0.05);
      LF.add(this.tag(pil, 'tablinum', true, true));
    });
    const tabLintel = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.36, 0.54), pilMat);
    tabLintel.position.set(0, 4.48, S.zAtriumS + 0.06);
    LF.add(this.tag(tabLintel, 'tablinum', true, true));
    for (const [w,h,y,d] of [[5.125,.074,4.291,.58],[5.28,.116,4.677,.637],[5.413,.078,4.774,.708]]) {
      LF.add(this.tag(new THREE.Mesh(new THREE.BoxGeometry(w,h,d).translate(0,y,S.zAtriumS+.061),pilMat),'tablinum'));
    }
    for(const side of [-1,1]) {
      for (const [w,h,y] of [[.475,.165,.0825],[.413,.074,.202],[.437,.067,4.153],[.501,.097,4.235]]) {
        LF.add(this.tag(new THREE.Mesh(new THREE.BoxGeometry(w,h,.57).translate(side*2.28,y,S.zAtriumS+.056),pilMat),'tablinum'));
      }
    }

    // Warm Roman Ochre frescoes lining Cubicula & Alae
    addFrescoPlane(-S.halfW + 0.26, S.zAtriumS, -S.halfW + 0.26, S.zAtriumN, 3.8, [], ochreFrescoMat, 'alaeCubicula');
    addFrescoPlane(S.halfW - 0.26, S.zAtriumS, S.halfW - 0.26, S.zAtriumN, 3.8, [], ochreFrescoMat, 'alaeCubicula');

    // Deep Crimson Tablinum fresco walls
    addFrescoPlane(-S.xTablinum + 0.18, S.zTablinumS, -S.xTablinum + 0.18, S.zAtriumS, 4.8, [], tablinumFrescoMat, 'tablinum');
    addFrescoPlane(S.xTablinum - 0.18, S.zTablinumS, S.xTablinum - 0.18, S.zAtriumS, 4.8, [], tablinumFrescoMat, 'tablinum');

    // Hellenistic Peristyle ambulatory walls, Exedra & Summer Triclinium IV-Style frescoes!
    addFrescoPlane(-S.halfW + 0.26, S.zPeristyleS, -S.halfW + 0.26, S.zTablinumS, 3.6, [], ochreFrescoMat, 'peristylium', this.hellenisticGroups);
    addFrescoPlane(S.halfW - 0.26, S.zPeristyleS, S.halfW - 0.26, S.zTablinumS, 3.6, [], ochreFrescoMat, 'peristylium', this.hellenisticGroups);
    addFrescoPlane(-S.halfW + 0.26, S.zRear + 0.26, S.halfW - 0.26, S.zRear + 0.26, 4.2, [
      { u0: 11.4, u1: 12.6, h0: 0.0, h1: 2.4 },
    ], rearFrescoMat, 'exedraOecus', this.hellenisticGroups);
    addFrescoPlane(-S.halfW + 0.26, S.zRear + 0.26, -S.halfW + 0.26, S.zPeristyleS - 0.18, 4.2, [], redFrescoMat, 'triclinium', this.hellenisticGroups);
    addFrescoPlane(-2.8 - 0.18, S.zRear + 0.26, -2.8 - 0.18, S.zPeristyleS - 0.18, 4.2, [], redFrescoMat, 'triclinium', this.hellenisticGroups);
  }

  // ─── 2. FLOOR MOSAICS (OPUS TESSELLATUM, CAVE CANEM, TABLINUM MARBLE THRESHOLD) ───
  private buildFloorsAndMosaics() {
    const LF = this.layers.frescoFloors;
    const mosaicMat = this.pbrMat('atriumHall', this.textures.opusTessellatum, { roughness: 0.46, bumpScale: 0.04 });
    const caveCanemMat = this.pbrMat('faucesVestibulum', this.textures.caveCanemMosaic, { roughness: 0.45, bumpScale: 0.04 });
    const signinumFloorMat = this.pbrMat('tabernae', this.textures.opusSigninum, { roughness: 0.82, bumpScale: 0.08 });
    const marbleMat = this.pbrMat('tablinum', this.textures.marbleCarrara, { roughness: 0.36, bumpScale: 0.04 });

    // Front + Atrium + Tablinum base slab with central hole for Impluvium!
    const frontFloor = new THREE.Shape();
    frontFloor.moveTo(-S.halfW, -S.zStreet);
    frontFloor.lineTo(S.halfW, -S.zStreet);
    frontFloor.lineTo(S.halfW, -S.zTablinumS);
    frontFloor.lineTo(-S.halfW, -S.zTablinumS);
    frontFloor.closePath();

    const impHole = new THREE.Path();
    impHole.moveTo(-1.52, -8.38);
    impHole.lineTo(1.52, -8.38);
    impHole.lineTo(1.52, -4.82);
    impHole.lineTo(-1.52, -4.82);
    impHole.closePath();
    frontFloor.holes.push(impHole);

    const fGeo = new THREE.ExtrudeGeometry(frontFloor, { depth: 0.16, bevelEnabled: false });
    fGeo.rotateX(-Math.PI / 2);
    const pos = fGeo.attributes.position;
    const uv = fGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 6.0, pos.getZ(i) / 6.0);
    const fMesh = new THREE.Mesh(fGeo, mosaicMat);
    fMesh.position.y = -0.16;
    LF.add(this.tag(fMesh, 'atriumHall', false, true));

    // Iconic "CAVE CANEM" Mosaic Mat in the Fauces Entrance (Z = +12.3 -> +15.1, X = -1.1 -> +1.1)!
    const ccMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), caveCanemMat);
    ccMesh.rotation.x = -Math.PI / 2;
    ccMesh.position.set(0, 0.012, 13.9);
    LF.add(this.tag(ccMesh, 'faucesVestibulum', false, true));

    // Opus Signinum utilitarian floors for Tabernae & Culina
    [
      { x: -4.4, z: 13.8, w: 5.4, l: 4.1, id: 'tabernae' },
      { x: 4.4, z: 13.8, w: 5.4, l: 4.1, id: 'tabernae' },
      { x: 5.4, z: -0.4, w: 3.3, l: 3.7, id: 'andronCulina' },
    ].forEach((r) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.l), signinumFloorMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(r.x, 0.01, r.z);
      LF.add(this.tag(m, r.id, false, true));
    });

    // Elevated Marble Tablinum Platform (+0.12 m step framing the pater familias!)
    const tabSlab = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.12, 3.85), marbleMat);
    tabSlab.position.set(0, 0.06, -0.4);
    LF.add(this.tag(tabSlab, 'tablinum', false, true));

    // Hellenistic Peristyle Ambulatory + Rear Wing Mosaic Floor (with hollow central Viridarium garden!)
    const perFloor = new THREE.Shape();
    perFloor.moveTo(-S.halfW, -S.zTablinumS);
    perFloor.lineTo(S.halfW, -S.zTablinumS);
    perFloor.lineTo(S.halfW, -S.zRear);
    perFloor.lineTo(-S.halfW, -S.zRear);
    perFloor.closePath();

    const gHole = new THREE.Path();
    gHole.moveTo(-S.xGarden, 4.2);   // world Z = -4.2 -> shape v = +4.2
    gHole.lineTo(S.xGarden, 4.2);
    gHole.lineTo(S.xGarden, 10.2);   // world Z = -10.2 -> shape v = +10.2
    gHole.lineTo(-S.xGarden, 10.2);
    gHole.closePath();
    perFloor.holes.push(gHole);

    const pGeo = new THREE.ExtrudeGeometry(perFloor, { depth: 0.16, bevelEnabled: false });
    pGeo.rotateX(-Math.PI / 2);
    const pPos = pGeo.attributes.position;
    const pUv = pGeo.attributes.uv;
    for (let i = 0; i < pPos.count; i++) pUv.setXY(i, pPos.getX(i) / 5.5, pPos.getZ(i) / 5.5);
    const pMesh = new THREE.Mesh(pGeo, mosaicMat);
    pMesh.position.y = -0.16;
    this.tag(pMesh, 'peristylium', false, true);
    this.hellenisticGroups.push(pMesh);
    LF.add(pMesh);
  }

  // ─── 3. WATER CYCLE: IMPLUVIUM (STANDARD / CORINTHIAN / CLOSED), PUTEAL & VAULTED CISTERN ───
  private buildWaterCycleAndCistern() {
    const L = this.layers.waterCistern;
    const marbleMat = this.pbrMat('impluviumCistern', this.textures.marbleCarrara, { roughness: 0.34, bumpScale: 0.04 });
    const signinumMat = this.pbrMat('impluviumCistern', this.textures.opusSigninum, { roughness: 0.72, bumpScale: 0.08 });
    const waterMat = this.pbrMat('impluviumCistern', null, {
      color: 0x3b6e75,
      roughness: 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: 0.82,
    });
    const mosaicMat = this.pbrMat('atriumHall', this.textures.opusTessellatum, { roughness: 0.46 });

    const cz = 6.6; // center of Atrium (between Z=+1.6 and Z=+11.6)

    const buildImpluviumBasin = (target: THREE.Group, halfX: number, halfZ: number) => {
      // White Carrara marble outer curb frame
      const curbW = 0.28;
      const bars: [number, number, number, number][] = [
        [0, cz + halfZ, halfX * 2 + curbW, curbW],
        [0, cz - halfZ, halfX * 2 + curbW, curbW],
        [-halfX, cz, curbW, halfZ * 2],
        [halfX, cz, curbW, halfZ * 2],
      ];
      bars.forEach(([x, z, w, d]) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), marbleMat);
        m.position.set(x, 0.04, z);
        target.add(m);
      });
      // Sunken waterproof opus signinum basin floor
      const floor = new THREE.Mesh(new THREE.BoxGeometry(halfX * 2, 0.12, halfZ * 2), signinumMat);
      floor.position.set(0, -0.24, cz);
      target.add(floor);
      // Shimmering rainwater surface
      const water = new THREE.Mesh(new THREE.BoxGeometry(halfX * 2 - 0.12, 0.08, halfZ * 2 - 0.12), waterMat);
      water.position.set(0, -0.1, cz);
      target.add(water);
      // Sculpted fluted marble Puteal (wellhead tapping the cistern below!)
      const puteal = new THREE.Mesh(new THREE.LatheGeometry(
        [[.293,-.39],[.464,-.39],[.464,-.315],[.409,-.281],[.384,-.248],[.357,.267],
         [.407,.294],[.414,.387],[.292,.387],[.293,-.39]].map(([r,y])=>new THREE.Vector2(r,y)),48), marbleMat);
      puteal.position.set(0, 0.39, cz - halfZ - 0.52);
      const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 10, 20), marbleMat);
      pRim.rotation.x = Math.PI / 2;
      pRim.position.set(0, 0.78, cz - halfZ - 0.52);
      target.add(puteal, pRim);
      const flutes=new THREE.InstancedMesh(new THREE.CylinderGeometry(.026,.028,.537,8),marbleMat,24);
      for(let i=0;i<24;i++) {
        const a=i*Math.PI/12;
        flutes.setMatrixAt(i,new THREE.Matrix4().makeTranslation(.377*Math.cos(a),.399,puteal.position.z+.377*Math.sin(a)));
      }
      target.add(flutes);
    };

    buildImpluviumBasin(this.impluviumStandardGroup, 1.55, 1.8);
    buildImpluviumBasin(this.impluviumCorinthianGroup, 2.25, 2.85);

    // Solid mosaic inlay closing the center floor when Atrium is TESTUDINATUM (no compluvium!)
    const closedPatch = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 3.7), mosaicMat);
    closedPatch.position.set(0, -0.08, cz);
    this.impluviumClosedFloorGroup.add(closedPatch);

    // Vaulted Subterranean Rainwater Cistern directly beneath the Impluvium (-3.45 -> -0.20 m)!
    const { cisternShellGeo, cisternWaterGeo } = createSubterraneanCisternGeo(0, cz);
    const cShell = new THREE.Mesh(cisternShellGeo, signinumMat);
    const cWater = new THREE.Mesh(cisternWaterGeo, waterMat);
    this.cisternGroup.add(cShell, cWater);

    this.tag(this.impluviumStandardGroup, 'impluviumCistern', true, true);
    this.tag(this.impluviumCorinthianGroup, 'impluviumCistern', true, true);
    this.tag(this.impluviumClosedFloorGroup, 'atriumHall', false, true);
    this.tag(this.cisternGroup, 'impluviumCistern', false, true);
    L.add(this.impluviumStandardGroup, this.impluviumCorinthianGroup, this.impluviumClosedFloorGroup, this.cisternGroup);
  }

  // ─── 4. ALL 5 VITRUVIAN ATRIUM ROOF & COLUMN SYSTEMS (BOOK VI, CH. 3) ───
  private buildVitruvianAtria5Types() {
    const LTiles = this.layers.roofTiles;
    const LTimb = this.layers.roofTimber;
    const LCols = this.layers.columnsOrders;

    const tileMat = this.pbrMat('compluviumRoof', this.textures.terracottaTiles, { roughness: 0.82, bumpScale: 0.14 });
    const timberMat = this.pbrMat('compluviumRoof', this.textures.timberCedar, { roughness: 0.84, bumpScale: 0.1 });
    const colShaftMat = this.pbrMat('columnsOrders', this.textures.stuccoColumnRedWhite, { roughness: 0.56, bumpScale: 0.06 });
    const colTrimMat = this.pbrMat('columnsOrders', this.textures.marbleCarrara, { roughness: 0.44 });

    const ox0 = -S.xAtrium - 0.25;
    const ox1 = S.xAtrium + 0.25;
    const oz0 = S.zAtriumS - 0.15;
    const oz1 = S.zAtriumN + 0.15;

    const registerAtriumRoof = (
      type: VitruvianAtriumType,
      pair: { tilesGeo: THREE.BufferGeometry; timberGeo: THREE.BufferGeometry },
    ) => {
      const tm = new THREE.Mesh(pair.tilesGeo, tileMat);
      const bm = new THREE.Mesh(pair.timberGeo, timberMat);
      this.tag(tm, 'compluviumRoof', true, true);
      this.tag(bm, 'compluviumRoof', true, true);
      this.atriumRoofTiles[type] = tm;
      this.atriumRoofTimber[type] = bm;
      LTiles.add(tm);
      LTimb.add(bm);
    };

    // 1) TUSCANICUM: Cantilevered trabes without columns, inward 18° compluvium slope!
    const tuscanPair = createCourtyardRoofPair({
      ox0, ox1, oz0, oz1,
      ix0: -1.55, ix1: 1.55, iz0: 4.8, iz1: 8.4,
      yOut: 6.32, yIn: 5.45,
      addCrossBeams: true,
    });
    registerAtriumRoof('tuscanicum', tuscanPair);

    // 2) TETRASTYLUM: Same inward roof + 4 sculpted Tuscan-Ionic columns on the 4 corners of the impluvium!
    const tetraPair = createCourtyardRoofPair({
      ox0, ox1, oz0, oz1,
      ix0: -1.55, ix1: 1.55, iz0: 4.8, iz1: 8.4,
      yOut: 6.32, yIn: 5.45,
      addCrossBeams: true,
    });
    registerAtriumRoof('tetrastylum', tetraPair);
    const tetraCols = new THREE.Group();
    const { shaftGeo: tShaft, stoneTrimGeo: tTrim } = createPompeianColumnGeo(5.15, 0.24, 'tuscan');
    [[-1.55, 4.8], [1.55, 4.8], [-1.55, 8.4], [1.55, 8.4]].forEach(([cx, cz]) => {
      const sh = new THREE.Mesh(tShaft, colShaftMat);
      const tr = new THREE.Mesh(tTrim, colTrimMat);
      sh.position.set(cx, 0.1, cz);
      tr.position.set(cx, 0.1, cz);
      tetraCols.add(sh, tr);
    });
    this.tag(tetraCols, 'compluviumRoof', true, true);
    this.atriumCols.tetrastylum = tetraCols;
    LCols.add(tetraCols);

    // 3) CORINTHIUM: Enlarged bright compluvium (4.5 × 5.7 m) supported by a 12-COLUMN CORINTHIAN COLONNADE!
    const corPair = createCourtyardRoofPair({
      ox0, ox1, oz0, oz1,
      ix0: -2.25, ix1: 2.25, iz0: 3.75, iz1: 9.45,
      yOut: 6.18, yIn: 5.55,
      addCrossBeams: false,
    });
    registerAtriumRoof('corinthium', corPair);
    const corCols = new THREE.Group();
    const { shaftGeo: cShaft, stoneTrimGeo: cTrim } = createPompeianColumnGeo(5.3, 0.22, 'corinthian');
    const corPts: [number, number][] = [
      // West & East rows (4 each)
      [-2.25, 3.75], [-2.25, 5.65], [-2.25, 7.55], [-2.25, 9.45],
      [2.25, 3.75], [2.25, 5.65], [2.25, 7.55], [2.25, 9.45],
      // North & South intermediate pairs
      [-0.75, 3.75], [0.75, 3.75], [-0.75, 9.45], [0.75, 9.45],
    ];
    corPts.forEach(([cx, cz]) => {
      const sh = new THREE.Mesh(cShaft, colShaftMat);
      const tr = new THREE.Mesh(cTrim, colTrimMat);
      sh.position.set(cx, 0.1, cz);
      tr.position.set(cx, 0.1, cz);
      corCols.add(sh, tr);
    });
    this.tag(corCols, 'compluviumRoof', true, true);
    this.atriumCols.corinthium = corCols;
    LCols.add(corCols);

    // 4) DISPLUVIATUM: INVERTED outward-sloping roof (high central rim 6.65 m -> low outer eaves 5.48 m)!
    const dispPair = createCourtyardRoofPair({
      ox0, ox1, oz0, oz1,
      ix0: -1.55, ix1: 1.55, iz0: 4.8, iz1: 8.4,
      yOut: 5.48, yIn: 6.65,
      addCrossBeams: true,
    });
    registerAtriumRoof('displuviatum', dispPair);

    // 5) TESTUDINATUM: Completely closed 4-slope hipped roof with NO compluvium + coffered ceiling!
    const testPair = createTestudinateRoofPair(ox0, ox1, oz0, oz1, 5.55, 7.15);
    registerAtriumRoof('testudinatum', testPair);
  }

  // ─── 5. HELLENISTIC PERISTYLIUM (14 COLUMNS), VIRIDARIUM GARDEN & ITALIC HORTUS ───
  private buildPeristyliumViridariumAndHortus() {
    const LCols = this.layers.columnsOrders;
    const LGard = this.layers.gardenStreet;
    const LTiles = this.layers.roofTiles;
    const LTimb = this.layers.roofTimber;

    const colShaftMat = this.pbrMat('peristylium', this.textures.stuccoColumnRedWhite, { roughness: 0.56, bumpScale: 0.06 });
    const colTrimMat = this.pbrMat('peristylium', this.textures.marbleCarrara, { roughness: 0.44 });
    const soilMat = this.pbrMat('viridarium', this.textures.gardenSoil, { roughness: 0.94, bumpScale: 0.14 });
    const foliageMat = this.pbrMat('viridarium', null, { color: 0x3b593c, roughness: 0.88 });
    const cypressMat = this.pbrMat('viridarium', null, { color: 0x2d4a31, roughness: 0.86 });
    const waterMat = this.pbrMat('viridarium', null, { color: 0x3b7178, roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.84 });
    const tileMat = this.pbrMat('peristylium', this.textures.terracottaTiles, { roughness: 0.82, bumpScale: 0.14 });
    const timberMat = this.pbrMat('peristylium', this.textures.timberCedar, { roughness: 0.84, bumpScale: 0.1 });

    // 14 Authentic Pompeian Peristyle Columns ringing the Viridarium (X = ±3.95, Z = -4.05..-10.35)!
    const perColG = new THREE.Group();
    const { shaftGeo, stoneTrimGeo } = createPompeianColumnGeo(S.hPeristyleCol, 0.21, 'tuscan');
    const colCoords: [number, number][] = [
      // The centre bay on each short side frames the fountain from the tablinum.
      [-3.95, -4.05], [-1.317, -4.05], [1.317, -4.05], [3.95, -4.05],
      [-3.95, -10.35], [-1.317, -10.35], [1.317, -10.35], [3.95, -10.35],
      [-3.95, -5.625], [-3.95, -7.2], [-3.95, -8.775],
      [3.95, -5.625], [3.95, -7.2], [3.95, -8.775],
    ];
    colCoords.forEach(([cx, cz]) => {
      const sh = new THREE.Mesh(shaftGeo, colShaftMat);
      const tr = new THREE.Mesh(stoneTrimGeo, colTrimMat);
      sh.position.set(cx, 0, cz);
      tr.position.set(cx, 0, cz);
      perColG.add(sh, tr);
    });

    // Two tall columns IN ANTIS framing the axial Rear Exedra / Oecus!
    const { shaftGeo: exShaft, stoneTrimGeo: exTrim } = createPompeianColumnGeo(3.85, 0.23, 'corinthian');
    [-1.15, 1.15].forEach((cx) => {
      const sh = new THREE.Mesh(exShaft, colShaftMat);
      const tr = new THREE.Mesh(exTrim, colTrimMat);
      sh.position.set(cx, 0, S.zPeristyleS);
      tr.position.set(cx, 0, S.zPeristyleS);
      perColG.add(sh, tr);
    });

    // Architrave ring tying all 14 peristyle columns cleanly together!
    const archH = 0.34;
    const archY = S.hPeristyleCol + archH / 2;
    [
      [0, -4.05, 8.3, 0.38],
      [0, -10.35, 8.3, 0.38],
      [-3.95, -7.2, 0.38, 6.7],
      [3.95, -7.2, 0.38, 6.7],
    ].forEach(([x, z, w, d]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, archH, d), colTrimMat);
      b.position.set(x, archY, z);
      perColG.add(b);
    });

    this.tag(perColG, 'peristylium', true, true);
    this.hellenisticGroups.push(perColG);
    LCols.add(perColG);

    // Peristyle Portico Inward-Sloping Roofs (draining toward the Viridarium garden!)
    const perRoof = createCourtyardRoofPair({
      ox0: -S.halfW - 0.15, ox1: S.halfW + 0.15,
      oz0: S.zPeristyleS, oz1: S.zTablinumS,
      ix0: -3.75, ix1: 3.75,
      iz0: -10.15, iz1: -4.25,
      yOut: 4.35, yIn: 3.65,
      addCrossBeams: false,
    });
    const perTileMesh = new THREE.Mesh(perRoof.tilesGeo, tileMat);
    const perTimbMesh = new THREE.Mesh(perRoof.timberGeo, timberMat);
    this.tag(perTileMesh, 'peristylium', true, true);
    this.tag(perTimbMesh, 'peristylium', true, true);
    this.hellenisticGroups.push(perTileMesh, perTimbMesh);
    LTiles.add(perTileMesh);
    LTimb.add(perTimbMesh);

    // Formal Viridarium Garden + Low Marble Pluteus + Central Euripus Fountain Pool + Cypresses!
    const virG = new THREE.Group();
    const gBed = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.24, 6.0), soilMat);
    gBed.position.set(0, -0.08, -7.2);
    virG.add(gBed);

    // Low white marble pluteus garden curb & central pool (euripus)
    const poolCurb = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 1.85), colTrimMat);
    poolCurb.position.set(0, 0.21, -7.2);
    const poolWater = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.36, 1.5), waterMat);
    poolWater.position.set(0, 0.26, -7.2);
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.72, 14), colTrimMat);
    fBase.position.set(0, 0.56, -7.2);
    const fBowl = new THREE.Mesh(new THREE.LatheGeometry(
      [[.122,-.138],[.312,-.109],[.474,-.051],[.537,.036],[.559,.116],[.508,.127],
       [.448,.044],[.286,.004],[0,-.013]].map(([r,y])=>new THREE.Vector2(r,y)),48), colTrimMat);
    fBowl.position.set(0, 0.96, -7.2);
    virG.add(poolCurb, poolWater, fBase, fBowl);
    virG.add(new THREE.Mesh(new THREE.CylinderGeometry(.471,.452,.024,48).translate(0,1.016,-7.2),waterMat));
    const fountainJets:THREE.Vector3[][]=[];
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      fountainJets.push(Array.from({length:11},(_,j)=>{
        const t=j/10,r=.121+.582*t;
        return new THREE.Vector3(r*Math.cos(a),1.021+1.462*t-2.069*t*t,-7.2+r*Math.sin(a));
      }));
    }
    for(const path of fountainJets) virG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),14,.012,6),waterMat));
    const crownGeometry=cypressCrown();
    const shoots=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),foliageMat,480);
    const seedling=new THREE.Object3D();
    let twig=0;

    // Clipped Roman garden box hedges & 4 slender Mediterranean cypresses
    [[-2.5, -5.3], [2.5, -5.3], [-2.5, -9.1], [2.5, -9.1]].forEach(([tx, tz]) => {
      for(let i=0;i<120;i++) {
        const a=i*2.39996,r=Math.sqrt(i/120);
        seedling.position.set(tx+.679*r*Math.cos(a),.347+.095*Math.sin(1.823*i),tz+.51*r*Math.sin(a));
        seedling.scale.set(.157,.319-r*.084,.144);
        seedling.rotation.set(.41*r,a,.332*Math.sin(i));
        seedling.updateMatrix();
        shoots.setMatrixAt(twig++,seedling.matrix);
      }
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.9, 8), timberMat);
      trunk.position.set(tx, 0.55, tz);
      const crown = new THREE.Mesh(crownGeometry, cypressMat);
      crown.position.set(tx, 2.05, tz);
      crown.rotation.y=tz+tx;
      virG.add(trunk, crown);
    });
    virG.add(shoots);

    this.tag(virG, 'viridarium', true, true);
    this.hellenisticGroups.push(virG);
    LGard.add(virG);

    // ITALIC PRIMITIVE HORTUS (simple rear kitchen garden replacing Peristyle in 'italic' mode!)
    const hortG = new THREE.Group();
    const hGround = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.18, 8.9), soilMat);
    hGround.position.set(0, -0.05, -6.95);
    hortG.add(hGround);
    // Raised kitchen vegetable rows & simple wooden garden arbor
    for (let r = 0; r < 4; r++) {
      const row = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.32, 0.75), foliageMat);
      row.position.set(-3.4, 0.18, -4.4 - r * 1.65);
      const row2 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.32, 0.75), foliageMat);
      row2.position.set(3.4, 0.18, -4.4 - r * 1.65);
      hortG.add(row, row2);
    }
    [[-5.2, -9.8], [5.2, -9.8], [-5.2, -4.2]].forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.2, 8), timberMat);
      trunk.position.set(tx, 0.6, tz);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), cypressMat);
      crown.position.set(tx, 1.9, tz);
      hortG.add(trunk, crown);
    });
    this.tag(hortG, 'viridarium', true, true);
    this.italicOnlyGroups.push(hortG);
    LGard.add(hortG);
  }

  // ─── 6. SECONDARY SHED ROOFS (STREET, SIDE CUBICULA, TABLINUM, REAR WING) & UPPER CENACULA FLOOR ───
  private buildSecondaryRoofsAndUpperFloor() {
    const LTiles = this.layers.roofTiles;
    const LTimb = this.layers.roofTimber;
    const LUp = this.layers.upperFloor;

    const tileMat = this.pbrMat('compluviumRoof', this.textures.terracottaTiles, { roughness: 0.82, bumpScale: 0.14 });
    const timberMat = this.pbrMat('compluviumRoof', this.textures.timberCedar, { roughness: 0.84, bumpScale: 0.1 });
    const cratMat = this.pbrMat('upperCenacula', this.textures.opusCraticium, { roughness: 0.86, bumpScale: 0.12 });

    const addShed = (
      p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3,
      id: string,
      targetList?: THREE.Object3D[],
      parentTile: THREE.Object3D = LTiles,
      parentTimb: THREE.Object3D = LTimb,
    ) => {
      const pair = createShedRoofPair(p0, p1, p2, p3, 7);
      const tm = new THREE.Mesh(pair.tilesGeo, tileMat);
      const bm = new THREE.Mesh(pair.timberGeo, timberMat);
      this.tag(tm, id, true, true);
      this.tag(bm, id, true, true);
      parentTile.add(tm);
      parentTimb.add(bm);
      targetList?.push(tm, bm);
    };

    // 1) Front Street Wing Roof (Tabernae & Fauces, sloping forward toward Roman street — hidden when Upper Cenacula is active!)
    addShed(
      new THREE.Vector3(-7.45, 5.15, S.zAtriumN),
      new THREE.Vector3(7.45, 5.15, S.zAtriumN),
      new THREE.Vector3(7.45, 4.15, S.zStreet + 0.55),
      new THREE.Vector3(-7.45, 4.15, S.zStreet + 0.55),
      'tabernae',
      this.lowerStreetRoofGroups,
    );

    // 2) West & East Side Cubicula/Alae Roofs (sloping gently outward away from tall Atrium walls!)
    addShed(
      new THREE.Vector3(-S.xAtrium, 5.18, S.zTablinumS),
      new THREE.Vector3(-S.xAtrium, 5.18, S.zAtriumN),
      new THREE.Vector3(-7.45, 4.15, S.zAtriumN),
      new THREE.Vector3(-7.45, 4.15, S.zTablinumS),
      'alaeCubicula',
    );
    addShed(
      new THREE.Vector3(S.xAtrium, 5.18, S.zAtriumN),
      new THREE.Vector3(S.xAtrium, 5.18, S.zTablinumS),
      new THREE.Vector3(7.45, 4.15, S.zTablinumS),
      new THREE.Vector3(7.45, 4.15, S.zAtriumN),
      'alaeCubicula',
    );

    // 3) Elevated Axial Tablinum Roof (prominent focal volume matching ETSA section p. 6!)
    addShed(
      new THREE.Vector3(-S.xAtrium - 0.1, 6.28, S.zAtriumS + 0.1),
      new THREE.Vector3(S.xAtrium + 0.1, 6.28, S.zAtriumS + 0.1),
      new THREE.Vector3(S.xAtrium + 0.1, 5.45, S.zTablinumS - 0.25),
      new THREE.Vector3(-S.xAtrium - 0.1, 5.45, S.zTablinumS - 0.25),
      'tablinum',
    );

    // 4) Rear Reception Wing Roof (Exedra & Triclinium, sloping toward the Peristyle — Hellenistic only!)
    addShed(
      new THREE.Vector3(-7.45, 5.45, S.zRear - 0.25),
      new THREE.Vector3(7.45, 5.45, S.zRear - 0.25),
      new THREE.Vector3(7.45, 4.55, S.zPeristyleS + 0.35),
      new THREE.Vector3(-7.45, 4.55, S.zPeristyleS + 0.35),
      'exedraOecus',
      this.hellenisticGroups,
    );

    // 5) OPTIONAL UPPER FLOOR: CENACULA IN OPUS CRATICIUM + MAENIANUM BALCONY (Herculaneum/Pompeii Variant!)
    const upG = new THREE.Group();
    const y0 = S.hSide; // 4.05 m
    const hUp = 2.95;
    for(const x of [-5.1,-2.5,0,2.5,5.1]) {
      for (const s of [-1,1]) {
        upG.add(new THREE.Mesh(new THREE.BoxGeometry(.091,1.39,.102).translate(x+s*.612,5.58,16.161),timberMat));
        upG.add(new THREE.Mesh(new THREE.BoxGeometry(1.361,.088,.169).translate(x,5.58+s*.664,16.162),timberMat));
        upG.add(new THREE.Mesh(new THREE.BoxGeometry(.54,1.242,.062).translate(x+s*.902,5.58,16.204),timberMat));
      }
    }

    // Upper floor timber slab over Front Wing (Z = +11.6 -> +16.0)
    const upFloorSlab = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.24, 4.6), timberMat);
    upFloorSlab.position.set(0, y0 + 0.12, 13.8);
    upG.add(upFloorSlab);

    // Opus Craticium perimeter walls with rhythmic shuttered upper windows facing the Roman street!
    const upFront = new THREE.Mesh(createPiercedWall(-S.halfW, S.zStreet, S.halfW, S.zStreet, y0, hUp, 0.32, [
      { u0: 1.5, u1: 2.7, h0: 0.9, h1: 2.15 },
      { u0: 4.1, u1: 5.3, h0: 0.9, h1: 2.15 },
      { u0: 6.6, u1: 7.8, h0: 0.9, h1: 2.15 },
      { u0: 9.1, u1: 10.3, h0: 0.9, h1: 2.15 },
      { u0: 11.7, u1: 12.9, h0: 0.9, h1: 2.15 },
    ]), cratMat);
    const upBack = new THREE.Mesh(createPiercedWall(-S.halfW, S.zAtriumN, S.halfW, S.zAtriumN, y0, hUp, 0.3, [
      { u0: 2.0, u1: 3.4, h0: 0.9, h1: 2.1 },
      { u0: 11.0, u1: 12.4, h0: 0.9, h1: 2.1 },
    ]), cratMat);
    const upW = new THREE.Mesh(createPiercedWall(-S.halfW, S.zAtriumN, -S.halfW, S.zStreet, y0, hUp, 0.32, []), cratMat);
    const upE = new THREE.Mesh(createPiercedWall(S.halfW, S.zAtriumN, S.halfW, S.zStreet, y0, hUp, 0.32, []), cratMat);
    upG.add(upFront, upBack, upW, upE);

    // Cantilevered Wooden Street Balcony (Maenianum) over the Roman sidewalk!
    const balcDeck = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.18, 1.05), timberMat);
    balcDeck.position.set(0, y0 + 0.14, S.zStreet + 0.55);
    const balcRail = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.88, 0.12), timberMat);
    balcRail.position.set(0, y0 + 0.65, S.zStreet + 1.02);
    upG.add(balcDeck, balcRail);
    for (let bx = -6.6; bx <= 6.6; bx += 1.65) {
      const corb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 1.15), timberMat);
      corb.position.set(bx, y0 - 0.05, S.zStreet + 0.48);
      upG.add(corb);
    }

    // Raised Terracotta Roof over Cenacula!
    const upRoof = createShedRoofPair(
      new THREE.Vector3(-7.55, y0 + hUp + 0.85, S.zAtriumN - 0.2),
      new THREE.Vector3(7.55, y0 + hUp + 0.85, S.zAtriumN - 0.2),
      new THREE.Vector3(7.55, y0 + hUp - 0.15, S.zStreet + 1.25),
      new THREE.Vector3(-7.55, y0 + hUp - 0.15, S.zStreet + 1.25),
      9,
    );
    upG.add(new THREE.Mesh(upRoof.tilesGeo, tileMat), new THREE.Mesh(upRoof.timberGeo, timberMat));

    this.tag(upG, 'upperCenacula', true, true);
    this.upperFloorGroups.push(upG);
    LUp.add(upG);
  }

  // ─── 7. INTERIOR FURNISHINGS & DAILY LIFE (TRICLINIUM LECTI, LARARIUM, THERMOPOLIUM, CULINA, CUBICULA) ───
  private buildInteriorFurnishingsAndLife() {
    const L = this.layers.furnitureLife;
    const timberMat = this.pbrMat('triclinium', this.textures.timberCedar, { roughness: 0.78 });
    const fabricMat = this.pbrMat('triclinium', null, { color: 0x862c25, roughness: 0.86 });
    const creamClothMat = this.pbrMat('triclinium', null, { color: 0xdcd3c3, roughness: 0.85 });
    const marbleMat = this.pbrMat('larariumArca', this.textures.marbleCarrara, { roughness: 0.36 });
    const bronzeMat = this.pbrMat('larariumArca', null, { color: 0x6b563c, roughness: 0.38, metalness: 0.75 });
    const terraMat = this.pbrMat('tabernae', this.textures.terracottaTiles, { roughness: 0.82 });
    const brickMat = this.pbrMat('andronCulina', this.textures.opusSigninum, { roughness: 0.86 });

    // 1) LARARIUM AEDICULA SHRINE (NW corner of Atrium: X = -2.85, Z = +10.95)
    const larG = new THREE.Group();
    const larPod = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.62), marbleMat);
    larPod.position.set(0, 0.575, 0);
    const larBack = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.92, 0.16), fabricMat);
    larBack.position.set(0, 1.61, -0.22);
    larG.add(larPod, larBack);
    [-0.44, 0.44].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.92, 12), marbleMat);
      col.position.set(cx, 1.61, 0.2);
      larG.add(col);
    });
    // Miniature Triangular Pediment
    const pedS = new THREE.Shape();
    pedS.moveTo(-0.62, 0); pedS.lineTo(0.62, 0); pedS.lineTo(0, 0.38); pedS.closePath();
    const pedG = new THREE.ExtrudeGeometry(pedS, { depth: 0.68, bevelEnabled: false });
    pedG.translate(0, 2.07, -0.34);
    larG.add(new THREE.Mesh(pedG, marbleMat));
    // Miniature bronze Lares statuettes inside niche
    [-0.18, 0, 0.18].forEach((sx) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.28, 8), bronzeMat);
      st.position.set(sx, 1.3, 0);
      larG.add(st);
    });
    larG.position.set(-2.65, 0, 11.05);
    larG.rotation.y=Math.PI;
    L.add(this.tag(larG, 'larariumArca', true, true));

    // 2) ARCA (Bronze-Clad Household Strongbox on East Atrium wall)
    const arca = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.85, 1.15), bronzeMat);
    arca.position.set(3.0, 0.425, 3.0);
    L.add(this.tag(arca, 'larariumArca', true, true));

    // 3) DOUBLE TIMBER ENTRANCE DOORS (IANUA) half-open in the Fauces!
    for(const [x,w,h] of [[-4.35,4,3.15],[0,2.3,3.35],[4.35,4,3.15]]) {
      for(const s of [-1,1]) {
        const jamb=new THREE.Mesh(new THREE.BoxGeometry(.213,h,.533),timberMat);
        jamb.position.set(x+s*(w/2+.102),h/2,16.007);
        L.add(this.tag(jamb,'faucesVestibulum'));
      }
      const lintel=new THREE.Mesh(new THREE.BoxGeometry(w+.732,.238,.607),timberMat);
      lintel.position.set(x,h+.119,16.051);
      L.add(this.tag(lintel,'faucesVestibulum'));
      const threshold=new THREE.Mesh(new THREE.BoxGeometry(w+.165,.078,.632),marbleMat);
      threshold.position.set(x,.039,16.081);
      L.add(this.tag(threshold,'faucesVestibulum'));
    }
    [-1, 1].forEach((side) => {
      const door = new THREE.Group();
      door.add(new THREE.Mesh(new THREE.BoxGeometry(1.089,3.25,.102),timberMat));
      door.position.set(side * .836, 1.671, 15.35);
      door.rotation.y = side * 1.15;
      for(const sign of [-1,1]) {
        door.add(new THREE.Mesh(new THREE.BoxGeometry(.087,3.25,.159).translate(.482*sign,0,0),timberMat));
        door.add(new THREE.Mesh(new THREE.BoxGeometry(1.056,.063,.17).translate(0,sign*1.442,0),bronzeMat));
      }
      for(const y of [-1.043,0,1.043]) {
        door.add(new THREE.Mesh(new THREE.BoxGeometry(.768,.877,.147).translate(0,y,0),timberMat));
      }
      door.add(new THREE.Mesh(new THREE.TorusGeometry(.081,.014,7,24).translate(-side*.299,-.139,.11),bronzeMat));
      L.add(this.tag(door, 'faucesVestibulum', true, true));
    });

    // 4) TABERNA I THERMOPOLIUM COUNTER WITH 4 SUNKEN TERRACOTTA DOLIA!
    const thermG = new THREE.Group();
    const cMain = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.92, 0.78), marbleMat);
    cMain.position.set(-4.1, 0.46, 15.15);
    const cSide = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.92, 2.2), marbleMat);
    cSide.position.set(-2.78, 0.46, 14.2);
    thermG.add(cMain, cSide);
    [-5.1, -4.3, -3.5, -2.8].forEach((dx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 14), terraMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(dx, 0.94, 15.15);
      thermG.add(rim);
    });
    // Taberna II shop counter
    const cShop2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.92, 0.75), marbleMat);
    cShop2.position.set(4.3, 0.46, 15.1);
    thermG.add(cShop2);
    L.add(this.tag(thermG, 'tabernae', true, true));

    // 5) CUBICULA ROMAN BEDS (LECTI) + TABLINUM CARTIBULUM MARBLE TABLE
    const buildBed = (x: number, z: number, rotY: number) => {
      const g = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.46, 1.0), timberMat);
      frame.position.y = 0.28;
      const matt = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 0.92), creamClothMat);
      matt.position.y = 0.56;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.82, 1.0), timberMat);
      head.position.set(-0.92, 0.52, 0);
      g.add(frame, matt, head);
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      return g;
    };
    L.add(this.tag(buildBed(-5.6, 10.1, 0), 'alaeCubicula', true, true));
    L.add(this.tag(buildBed(-5.6, 6.7, 0), 'alaeCubicula', true, true));
    L.add(this.tag(buildBed(5.6, 10.1, Math.PI), 'alaeCubicula', true, true));
    L.add(this.tag(buildBed(5.6, 6.7, Math.PI), 'alaeCubicula', true, true));

    // Marble Cartibulum reception table in Tablinum
    const cartG = new THREE.Group();
    const cTop = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 0.82), marbleMat);
    cTop.position.set(0, 0.9, -0.4);
    [-0.58, 0.58].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.68), marbleMat);
      leg.position.set(lx, 0.425, -0.4);
      cartG.add(leg);
    });
    cartG.add(cTop);
    L.add(this.tag(cartG, 'tablinum', true, true));

    // 6) CULINA RAISED MASONRY HEARTH (FOCUS) & AMPHORAE (East Hinge Room: X = +3.6..+7.2, Z = -2.4..+1.6)
    const culG = new THREE.Group();
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.88, 0.92), brickMat);
    hearth.position.set(5.6, 0.44, -1.7);
    culG.add(hearth);
    const ceramic=pottery();
    [4.4, 6.6].forEach((ax) => {
      const amph = new THREE.Mesh(ceramic, terraMat);
      amph.position.set(ax, .012, 0.8);
      culG.add(amph);
    });
    L.add(this.tag(culG, 'andronCulina', true, true));
    for(let j=0;j<7;j++){
      const vase=new THREE.Mesh(ceramic,terraMat);
      vase.scale.setScalar(.52+(j%3)*.131);
      vase.position.set(3.128+j*.397,.931,15.116);
      L.add(this.tag(vase,'tabernae'));
    }

    // 7) SUMMER TRICLINIUM: 3 RECLINING COUCHES (LECTI) IN U-SHAPE + CENTRAL ROUND MENSA! (Hellenistic Rear West Room)
    const triG = new THREE.Group();
    const makeLectus = (x: number, z: number, rotY: number) => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.48, 0.94), timberMat);
      base.position.y = 0.24;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.16, 0.88), fabricMat);
      pad.position.y = 0.56;
      const pillow = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.82, 12), creamClothMat);
      pillow.rotation.x = Math.PI / 2;
      pillow.position.set(-0.74, 0.72, 0);
      g.add(base, pad, pillow);
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      return g;
    };
    const tx = -5.0;
    const tz = -14.1;
    // Canonical U-arrangement opening North (+Z) toward the sunlit Peristyle garden!
    triG.add(makeLectus(tx, tz - 1.05, 0));              // Lectus Medius (back center)
    triG.add(makeLectus(tx - 1.15, tz + 0.15, -Math.PI / 2)); // Lectus Summus (West)
    triG.add(makeLectus(tx + 1.15, tz + 0.15, Math.PI / 2));  // Lectus Imus (East)
    // Round Marble Mensa Table + Bronze Pitcher
    const mensaTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 20), marbleMat);
    mensaTop.position.set(tx, 0.58, tz + 0.05);
    const mensaPed = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.54, 12), marbleMat);
    mensaPed.position.set(tx, 0.27, tz + 0.05);
    const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.11, 0.28, 10), bronzeMat);
    jug.position.set(tx, 0.74, tz + 0.05);
    triG.add(mensaTop, mensaPed, jug);

    this.tag(triG, 'triclinium', true, true);
    this.hellenisticGroups.push(triG);
    L.add(triG);
  }

  // ─── 8. ROMAN BASALT STREET (VIA + SIDEWALK + STEPPING STONES) & AXIAL SIGHTLINE DIAGRAM ───
  private buildRomanStreetAndAxis() {
    const LG = this.layers.gardenStreet;
    const LA = this.layers.analyticAxis;

    const basaltMat = this.pbrMat('viaRomana', this.textures.basaltRoad, { roughness: 0.9, bumpScale: 0.12 });
    const curbMat = this.pbrMat('viaRomana', this.textures.exteriorPlaster, { color: 0xbcb4a6, roughness: 0.85 });

    // Raised Pompeian Sidewalk in front of the Domus (Z = +16.0 -> +17.6, y = -0.15 -> +0.18)
    const walk = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.24, 1.65), curbMat);
    walk.position.set(0, -0.04, 16.82);
    // Sunken Basalt Flagstone Roadway (Z = +17.6 -> +21.6)
    const road = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.14, 4.0), basaltMat);
    road.position.set(0, -0.16, 19.6);
    LG.add(this.tag(walk, 'viaRomana', false, true), this.tag(road, 'viaRomana', false, true));

    // Iconic Pompeian Oval Pedestrian Stepping Stones bridging the street (allowing chariot wheels between them!)
    [-1.1, 0, 1.1].forEach((sx) => {
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.26, 14), curbMat);
      stone.scale.set(1.0, 1.0, 1.45);
      stone.position.set(sx, -0.02, 19.6);
      LG.add(this.tag(stone, 'viaRomana', true, true));
    });

    // Analytic Longitudinal Sightline Axis + Public -> Semi-Public -> Private Social Zones Overlay!
    const lineMat = new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.88 });
    const axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 1.65, 19.0),
      new THREE.Vector3(0, 1.65, -15.2),
    ]);
    LA.add(new THREE.Line(axisGeo, lineMat));

    // Glowing axial milestone nodes (Fauces -> Impluvium -> Tablinum -> Viridarium -> Exedra)
    const nodeMat = this.pbrMat('analyticAxis', null, { color: 0xe2e8f0, roughness: 0.25, metalness: 0.2 });
    [15.0, 6.6, -0.4, -7.2, -13.8].forEach((nz) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), nodeMat);
      m.position.set(0, 1.65, nz);
      LA.add(this.tag(m, 'analyticAxis', false, false));
    });

    // Subtle translucent horizontal zone strips showing Public -> Semi-Public -> Private progression!
    const makeZone = (z0: number, z1: number, hex: number) => {
      const zMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(14.0, Math.abs(z1 - z0)),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.14, side: THREE.DoubleSide }),
      );
      zMesh.rotation.x = -Math.PI / 2;
      zMesh.position.set(0, 0.18, (z0 + z1) / 2);
      LA.add(zMesh);
    };
    makeZone(16.0, 1.6, 0xf8fafc);   // Public: Tabernae + Fauces + Atrium
    makeZone(1.6, -2.4, 0x94a3b8);   // Transition Hinge: Tablinum + Andron
    makeZone(-2.4, -16.0, 0x475569); // Private: Peristylium + Triclinium + Exedra
  }

  // ─── 9. CAD GRID, 2D PLAN DRAWING & DIMENSIONS ───
  private buildGrid(): THREE.Group {
    const g = new THREE.Group();
    const grid = new THREE.GridHelper(64, 32, 0x62626d, 0x34343c);
    grid.position.y = -0.04;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.32;
    g.add(grid);
    return g;
  }

  private buildPlanDrawing(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.65 });
    const y = 0.12;
    const rect = (x0: number, z0: number, x1: number, z1: number) => {
      const pts = [
        new THREE.Vector3(x0, y, z0), new THREE.Vector3(x1, y, z0),
        new THREE.Vector3(x1, y, z1), new THREE.Vector3(x0, y, z1),
        new THREE.Vector3(x0, y, z0),
      ];
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
    };
    rect(-S.halfW, -S.halfL, S.halfW, S.halfL);
    rect(-S.xAtrium, S.zAtriumS, S.xAtrium, S.zAtriumN);
    rect(-1.55, 4.8, 1.55, 8.4);
    rect(-S.xTablinum, S.zTablinumS, S.xTablinum, S.zAtriumS);
    rect(-S.xGarden, -10.2, S.xGarden, -4.2);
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
    addDim(new THREE.Vector3(-S.halfW, 0.3, 22.8), new THREE.Vector3(S.halfW, 0.3, 22.8), 'Fachada 14,40 m', new THREE.Vector3(0, 0.6, 0));
    addDim(new THREE.Vector3(9.5, 0.3, -16.0), new THREE.Vector3(9.5, 0.3, 16.0), 'Eje Axial 32,00 m (Atrio + Peristilo)', new THREE.Vector3(0, 0.6, 0));
    addDim(new THREE.Vector3(8.8, 0, 6.6), new THREE.Vector3(8.8, 6.3, 6.6), 'Atrio H = 6,3 m', new THREE.Vector3(1.5, 0, 0));
  }

  // ───────────────────────────── PUBLIC API ─────────────────────────────

  /** Live 3-mode Historical Typology Switcher (Italic / Hellenistic / Upper Cenacula) */
  public setTypologyMode(mode: DomusTypologyMode) {
    this.studio?.invalidate();
    this.typologyMode = mode;
    const isItalic = mode === 'italic';
    const isUpper = mode === 'upperFloor';

    this.hellenisticGroups.forEach((o) => { o.visible = !isItalic; });
    this.italicOnlyGroups.forEach((o) => { o.visible = isItalic; });
    this.lowerStreetRoofGroups.forEach((o) => { o.visible = !isUpper; });
    this.upperFloorGroups.forEach((o) => { o.visible = isUpper; });

    this.layerVisibility.upperFloor = isUpper;
    this.layers.upperFloor.visible = isUpper;
  }

  /** Live 5-Type Vitruvian Atrium Switcher (Book VI, Ch. 3) */
  public setAtriumType(type: VitruvianAtriumType) {
    this.studio?.invalidate();
    this.atriumType = type;
    const allTypes: VitruvianAtriumType[] = ['tuscanicum', 'tetrastylum', 'corinthium', 'displuviatum', 'testudinatum'];
    allTypes.forEach((t) => {
      if (this.atriumRoofTiles[t]) this.atriumRoofTiles[t].visible = t === type;
      if (this.atriumRoofTimber[t]) this.atriumRoofTimber[t].visible = t === type;
      if (this.atriumCols[t]) this.atriumCols[t]!.visible = t === type;
    });

    // Update impluvium floor pool automatically to match the Vitruvian roof!
    this.impluviumStandardGroup.visible = type === 'tuscanicum' || type === 'tetrastylum' || type === 'displuviatum';
    this.impluviumCorinthianGroup.visible = type === 'corinthium';
    this.impluviumClosedFloorGroup.visible = type === 'testudinatum';
  }

  public setTheme(theme: 'dark' | 'light') {
    this.opts.theme=theme;
    this.studio?.invalidate();
    const dark = theme === 'dark';
    this.scene.background = new THREE.Color(dark ? 0x0a0a0e : 0xf0f1f4);
    this.scene.fog = new THREE.Fog(dark ? 0x0a0a0e : 0xf0f1f4, 85, 220);
    (this.ground.material as THREE.MeshStandardMaterial).color.setHex(dark ? 0x202026 : 0xdadce2);
    this.hemi.intensity = dark ? 0.68 : 0.85;
  }

  public setRenderMode(mode: DomusRenderMode) {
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

  public setLayerVisible(key: DomusLayerKey, visible: boolean) {
    this.studio?.invalidate();
    this.layerVisibility[key] = visible;
    if (this.layers[key]) this.layers[key].visible = visible;
  }

  public setExploded(amount: number) {
    this.studio?.invalidate();
    this.exploded = amount;
    this.layers.roofTiles.position.y = amount * 9.5;
    this.layers.roofTimber.position.y = amount * 5.8;
    this.layers.upperFloor.position.y = amount * 4.2;
    this.layers.columnsOrders.position.y = amount * 2.2;
    this.layers.masonryWalls.position.y = amount * 0.8;
    this.cisternGroup.position.y = -amount * 3.8;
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
    // Also clip ground plane on X=0 so the vaulted underground cistern beneath the impluvium shines cleanly!
    const gMat = this.ground.material as THREE.MeshStandardMaterial;
    gMat.clippingPlanes = planes;
    gMat.needsUpdate = true;
  }

  public setSunHour(hour: number) {
    this.studio?.invalidate();
    const f = THREE.MathUtils.clamp((hour - 6) / 12, 0.05, 0.95);
    const elev = THREE.MathUtils.degToRad(20 + Math.sin(f * Math.PI) * 55);
    const azim = THREE.MathUtils.degToRad(-110 + f * 220);
    const dist = 58;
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

  public setCameraPreset(preset: DomusCameraPreset) {
    const lenses: Record<string,number>={atriumDetail:71,axialVista:65,peristyleGarden:73,triclinium:65,
      eastFront:46,doricCorner:48,naosInterior:54,opisthodomosIonic:59,ordersDetail:43,interiorBowl:66,hypogeum:62,
      frigidarium:72,caldarium:69,natatio:63,palaestra:65,domeUp:72,naveAxis:62,galleryColonnade:60};
    this.fieldOfView=lenses[preset]??41;
    this.fitStudioLens();
    this.presetPlan = preset === 'plan2d';
    this.studio?.invalidate();
    const hideDims = preset === 'axialVista' || preset === 'atriumDetail' || preset === 'peristyleGarden' || preset === 'triclinium';
    this.dimsGroup.visible = this.userDimsEnabled && !hideDims;

    const presets: Record<DomusCameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
      orbit: { pos: [27, 22, 26], target: [0, 2.5, 0] },
      axialVista: { pos: [0, 2.0, 15.2], target: [0, 1.8, -12.0] },        // Telescopic Roman axial gaze: Fauces -> Impluvium -> Tablinum -> Viridarium -> Exedra!
      atriumDetail: { pos: [-1.55, 1.74, 11.48], target: [0.34, 1.83, 5.52] },   // Centered cleanly inside Atrium between all 5 Vitruvian column grids!
      peristyleGarden: { pos: [-1.46, 1.69, -4.11], target: [0.68, 1.92, -10.6] }, // Sweeping unobstructed vista across the entire Peristylium, Viridarium & Exedra!
      triclinium: { pos: [-4.4, 2.15, -10.9], target: [-5.0, 1.0, -14.8] }, // Inside Summer Triclinium showing U-shaped 3 lecti + mensa!
      section: { pos: [33, 4.8, 0], target: [-2, 1.8, 0] },                 // Exact ETSA Longitudinal Section (Street LEFT, Cistern & Atrium CENTER, Peristyle RIGHT)!
      plan2d: { pos: [0, 52, 0.1], target: [0, 0, 0] },
      elevation: { pos: [0, 4.2, 34], target: [0, 2.8, 16] },               // Roman Street Elevation (Via, Stepping Stones, Tabernae & Fauces)!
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

  // ───────────────────────────── INTERACTION ─────────────────────────────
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
      if (this.sectionOn && h.point.x > 0.05) continue;
      const id = h.object.userData.elementId as string | undefined;
      if (id && DOMUS_ELEMENTS[id]) return id;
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
          m.emissiveIntensity = 0.22;
        } else if (isHov) {
          m.emissive.copy(SELECT_COLOR);
          m.emissiveIntensity = 0.1;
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
      if ((o as THREE.Mesh).isMesh) {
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
