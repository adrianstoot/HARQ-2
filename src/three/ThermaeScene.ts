import { VisitControls } from './VisitControls';
import { StudioRender } from './StudioRender';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {
  ThermaeCameraPreset,
  ThermaeLayerKey,
  ThermaeMode,
} from '@/types/harq';
import { THERMAE_ELEMENTS } from '@/data/thermae';
import { PBRTextureSet } from './pantheonTextures';
import { createThermaeTextureLibrary, ThermaeTextureLibrary } from './thermaeTextures';
import {
  CAR_SURVEY,
  createCaldariumDomeSectorGeo,
  createFrigidariumColumnParts,
  createGroinVaultBayGeo,
  createThermalWindowParts,
} from './thermaeGeometry';

export type ThermaeRenderMode = 'material' | 'maqueta';

export interface ThermaeSceneOptions {
  theme: 'dark' | 'light';
  quality: 'ultra' | 'balanced';
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
}

const C = CAR_SURVEY;
const SELECT_COLOR = new THREE.Color(0xcbd5e1);

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

type ModeScope = 'always' | 'intactOnly' | 'hideInCutaway' | 'hideInRuin' | 'cutawayOrSection';

interface ModeObjRec {
  obj: THREE.Object3D;
  scope: ModeScope;
}

export class ThermaeScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private labelRenderer: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private downPos = { x: 0, y: 0 };
  private opts: ThermaeSceneOptions;

  private textures: ThermaeTextureLibrary;
  private envRT: THREE.WebGLRenderTarget;

  private root = new THREE.Group();
  private layers: Record<ThermaeLayerKey, THREE.Group> = {} as Record<ThermaeLayerKey, THREE.Group>;
  private layerVisibility: Record<ThermaeLayerKey, boolean> = {
    caldariumDome: true,
    groinVaults: true,
    thermalWindows: true,
    brickMasonry: true,
    marbleOrders: true,
    natatioPools: true,
    palaestraeWings: true,
    marbleFloors: true,
    hypocaustPilae: true,
    furnacesTunnels: true,
    thermalFlowOverlay: false,
  };

  private modeObjects: ModeObjRec[] = [];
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
  private frigLight: THREE.PointLight;
  private caldLight: THREE.PointLight;
  private furnaceGlowLight: THREE.PointLight;
  private grid: THREE.Group;
  private dimsGroup = new THREE.Group();
  private ground: THREE.Mesh;

  // Longitudinal North–South Axial Section Cut at X = +1.8 m (keeps West half X <= +1.8 m!)
  private clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1.8);
  private sectionOn = false;
  private userDimsEnabled = true;
  private mode: ThermaeMode = 'intact';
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

  constructor(container: HTMLElement, opts: ThermaeSceneOptions) {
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

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 1800);
    this.camera.position.set(138, 86, 134);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 10, 6);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = .45;
    this.controls.maxDistance = 480;
    this.controls.maxPolarAngle = Math.PI * 0.993;

    // Roman Sunlight + Interior Vault & Subterranean Furnace Lighting Rig
    this.hemi = new THREE.HemisphereLight(0xf3f6fb, 0x54463c, 0.72);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff6e8, 2.7);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -145; sc.right = 145; sc.top = 145; sc.bottom = -145; sc.near = 10; sc.far = 480;
    const smSize = opts.quality === 'ultra' ? 4096 : 2048;
    this.sun.shadow.mapSize.set(smSize, smSize);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun, this.sun.target);
    this.sun.target.position.set(0, 8, 0);

    // Interior ambient bounce lights so Frigidarium & Caldarium interiors glow cleanly!
    this.frigLight = new THREE.PointLight(0xfff3e0, 145, 95, 1.25);
    this.frigLight.position.set(0, 22, C.frigZ);
    this.caldLight = new THREE.PointLight(0xffe9cf, 120, 70, 1.3);
    this.caldLight.position.set(0, 20, C.caldZ);
    this.furnaceGlowLight = new THREE.PointLight(0xff6b2b, 95, 48, 1.35);
    this.furnaceGlowLight.position.set(16, -2.2, 42);
    this.scene.add(this.frigLight, this.caldLight, this.furnaceGlowLight);

    this.textures = createThermaeTextureLibrary();

    // Ground Plane WITH A CLEAN PUNCHED PIT HOLE under the subterranean Hypocaust & Service Galleries!
    this.ground = this.buildExcavatedGround();
    this.scene.add(this.ground);

    this.grid = this.buildGrid();
    this.scene.add(this.grid);

    this.scene.add(this.root);
    this.buildAllLayers();

    this.buildDimensions();
    this.scene.add(this.dimsGroup);

    this.studio = new StudioRender(this.renderer,this.scene,this.camera,this.sun,this.ground,opts.quality==='ultra','termas',225);
    this.controls.addEventListener('change',this.studio.motion);
    this.controls.addEventListener('start',()=>{ this.tween=null; });
    this.setTheme(opts.theme);
    this.setSunHour(14.5);
    (Object.keys(this.layerVisibility) as ThermaeLayerKey[]).forEach((k) => {
      this.layers[k].visible = this.layerVisibility[k];
    });
    this.setMode('intact');

    const el = this.renderer.domElement;
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointerup', this.onPointerUp);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);

    this.visit = new VisitControls(this.renderer,this.camera,this.controls,49,()=>this.studio.invalidate());
    this.fitStudioLens();
    this.renderer.setAnimationLoop(this.loop);
  }

  /** Builds the surrounding terrain plane with a clean cutout opening beneath the subterranean thermal complex! */
  private buildExcavatedGround(): THREE.Mesh {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, 380, 0, Math.PI * 2, false);
    // Note: under rotateX(-PI/2), shape (x, y) maps to world (x, 0, -y)!
    // Cutout covering X in [-109, +109], world Z in [-56, +68] -> shape y in [-68, +56]!
    const hole = new THREE.Path();
    hole.moveTo(-109, -68);
    hole.lineTo(109, -68);
    hole.lineTo(109, 56);
    hole.lineTo(-109, 56);
    hole.closePath();
    sh.holes.push(hole);

    const geo = new THREE.ShapeGeometry(sh, 64);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0x222228, roughness: 0.96, metalness: 0 }),
    );
    mesh.position.y = -0.15;
    mesh.receiveShadow = true;
    return mesh;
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
    const roughness = opts.roughness ?? 0.72;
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
    const keys: ThermaeLayerKey[] = [
      'caldariumDome',
      'groinVaults',
      'thermalWindows',
      'brickMasonry',
      'marbleOrders',
      'natatioPools',
      'palaestraeWings',
      'marbleFloors',
      'hypocaustPilae',
      'furnacesTunnels',
      'thermalFlowOverlay',
    ];
    keys.forEach((k) => {
      const g = new THREE.Group();
      g.name = k;
      this.layers[k] = g;
      this.root.add(g);
    });

    this.buildSubterraneanHypocaustAndFurnaces();
    this.buildFloorsAndWaterPools();
    this.buildFrigidariumAndTepidarium();
    this.buildCaldariumRotunda();
    this.buildNatatioNymphaeumAndPalaestrae();
    this.buildThermalFlowOverlay();
  }

  // ─── 1. SUBTERRANEAN HYPOCAUSTUM, PILAE GRID, VERTICAL TUBULI, PRAEFURNIA FURNACES & SERVICE TUNNELS ───
  private buildSubterraneanHypocaustAndFurnaces() {
    const LHyp = this.layers.hypocaustPilae;
    const LFur = this.layers.furnacesTunnels;

    const brickMat = this.pbrMat('praefurniaBoilersTunnels', this.textures.romanBrick, { roughness: 0.9, bumpScale: 0.14 });
    const pilaeMat = this.pbrMat('hypocaustPilaeSystem', this.textures.terracottaPilae, { color: 0xd07d58, roughness: 0.88, bumpScale: 0.12 });
    const tubuliMat = this.pbrMat('hypocaustPilaeSystem', this.textures.terracottaPilae, { color: 0xc86d48, roughness: 0.86 });
    const concreteSubMat = this.pbrMat('hypocaustPilaeSystem', this.textures.stuccoExterior, { color: 0x625a52, roughness: 0.95 });
    const emberMat = this.pbrMat('praefurniaBoilersTunnels', this.textures.emberFurnace, {
      color: 0xff6e30,
      roughness: 0.55,
      emissive: 0xe64514,
      emissiveIntensity: 0.85,
    });
    const bronzeBoilerMat = this.pbrMat('praefurniaBoilersTunnels', null, { color: 0x9c7244, roughness: 0.36, metalness: 0.72 });
    const darkVaultMat = this.pbrMat('praefurniaBoilersTunnels', null, { color: 0x1a1512, roughness: 0.96 });

    // Lower Service Basement Slab (y = -5.2 m) + Hypocaust Subfloor Slab (y = -2.4 m)
    const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(218, 0.5, 124), concreteSubMat);
    baseSlab.position.set(0, C.serviceFloorY - 0.25, 6);
    this.tag(baseSlab, 'praefurniaBoilersTunnels', false, true);
    LFur.add(baseSlab);

    // Raised Hypocaust Plenum Subfloor beneath Caldarium, Tepidarium & South Sudatoria (Z = +6 -> +64 m)
    const hypoBase = new THREE.Mesh(new THREE.BoxGeometry(196, 0.45, 58), concreteSubMat);
    hypoBase.position.set(0, C.hypoFloorY - 0.22, 35);
    this.tag(hypoBase, 'hypocaustPilaeSystem', true, true);
    LHyp.add(hypoBase);

    // Dense Instanced Forest of Terracotta Brick PILAE Stacks (y = -2.4 -> -0.35 m) lifting the Suspensura floor!
    const pilaePositions: [number, number][] = [];
    // Under Caldarium Rotunda (circular grid inside R = 17.5 m)
    for (let x = -16; x <= 16; x += 2.2) {
      for (let z = C.caldZ - 16; z <= C.caldZ + 16; z += 2.2) {
        if (Math.hypot(x, z - C.caldZ) <= 16.5) pilaePositions.push([x, z]);
      }
    }
    // Under Tepidarium (X in [-10, +10], Z in [+7, +24])
    for (let x = -9.5; x <= 9.5; x += 2.3) {
      for (let z = 8; z <= 23; z += 2.3) pilaePositions.push([x, z]);
    }
    // Under East & West South Solar Sudatoria (X in ±[24..88], Z in [+28..+50])
    [-1, 1].forEach((side) => {
      for (let x = 25; x <= 86; x += 3.0) {
        for (let z = 30; z <= 49; z += 3.0) pilaePositions.push([side * x, z]);
      }
    });

    const pilaGeo = new THREE.BoxGeometry(0.62, 2.05, 0.62);
    const pilaeInst = new THREE.InstancedMesh(pilaGeo, pilaeMat, pilaePositions.length);
    const dummy = new THREE.Object3D();
    pilaePositions.forEach(([px, pz], idx) => {
      dummy.position.set(px, C.hypoFloorY + 1.02, pz);
      dummy.updateMatrix();
      pilaeInst.setMatrixAt(idx, dummy.matrix);
    });
    pilaeInst.instanceMatrix.needsUpdate = true;
    this.tag(pilaeInst, 'hypocaustPilaeSystem', true, true);
    LHyp.add(pilaeInst);

    // Vertical Hollow Terracotta Wall Flues (TUBULI) rising along the Caldarium & SE Sudatoria inner walls!
    const tubuliG = new THREE.Group();
    const tubGeo = new THREE.BoxGeometry(0.45, 14.5, 0.35);
    // Ring of tubuli along Caldarium East & South interior wall face (exposed in thermalCutaway!)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const m = new THREE.Mesh(tubGeo, tubuliMat);
      m.position.set(17.1 * Math.cos(a), 5.4, C.caldZ + 17.1 * Math.sin(a));
      m.rotation.y = -a;
      tubuliG.add(m);
    }
    // Row of vertical tubuli lining the East Sudatoria north wall (clearly visible in thermalCutaway!)
    for (let tx = 26; tx <= 84; tx += 1.6) {
      const m = new THREE.Mesh(tubGeo, tubuliMat);
      m.position.set(tx, 5.4, 29.2);
      tubuliG.add(m);
    }
    this.tag(tubuliG, 'hypocaustPilaeSystem', true, true);
    this.registerMode(tubuliG, 'hideInRuin');
    LHyp.add(tubuliG);

    // Subterranean Vaulted Service Galleries (Criptopórticos, y = -5.2 -> -2.4 m) + Glowing PRAEFURNIA Furnaces + Bronze Boilers!
    const servG = new THREE.Group();
    // Perimeter brick foundation retaining wall along the subterranean pit
    const southGalleryWall = new THREE.Mesh(new THREE.BoxGeometry(208, 5.2, 1.6), brickMat);
    southGalleryWall.position.set(0, -2.6, 65.5);
    servG.add(southGalleryWall);

    // 10 Glowing Wood-Fired PRAEFURNIA Ovens + Tiered Bronze Water Boilers (Testudines / Miliaria) under Caldarium & South Sudatoria!
    const furnaceSpots: [number, number, number][] = [
      // Ring of 4 furnaces feeding directly into the Caldarium hypocaust!
      [18.8, 34.0, -0.5], [22.2, 44.5, 0], [18.8, 55.0, 0.5], [0, 65.0, Math.PI / 2],
      [-18.8, 34.0, 0.5], [-22.2, 44.5, 0],
      // 4 furnaces feeding the East & West South Solar Sudatoria!
      [38.0, 54.0, Math.PI / 2], [58.0, 54.0, Math.PI / 2],
      [-38.0, 54.0, Math.PI / 2], [-58.0, 54.0, Math.PI / 2],
    ];
    furnaceSpots.forEach(([fx, fz, rot]) => {
      const fg = new THREE.Group();
      // Brick furnace firebox arch
      const hood = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.8, 4.4), brickMat);
      hood.position.set(0, 1.4, 0);
      // Glowing glowing ember bed inside firebox mouth!
      const fire = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 4.65), emberMat);
      fire.position.set(0, 0.85, 0);
      // Twin cylindrical Bronze Hot-Water Boilers (Miliaria) sitting directly over the furnace!
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 2.2, 16), bronzeBoilerMat);
      b1.position.set(-0.9, 3.6, 0);
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.9, 16), bronzeBoilerMat);
      b2.position.set(0.95, 3.45, 0);
      fg.add(hood, fire, b1, b2);
      fg.position.set(fx, C.serviceFloorY, fz);
      fg.rotation.y = rot;
      servG.add(fg);
    });

    // Subterranean arched cart-tunnel piers running along Z = +58 m & X = ±24 m
    for (let gx = -92; gx <= 92; gx += 11.5) {
      if (Math.abs(gx) < 22) continue;
      const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 4.5), brickMat);
      p.position.set(gx, C.serviceFloorY + 1.6, 58.0);
      const archVoid = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.2, 1.2), darkVaultMat);
      archVoid.position.set(gx + 5.7, C.serviceFloorY + 1.1, 56.2);
      servG.add(p, archVoid);
    }

    this.tag(servG, 'praefurniaBoilersTunnels', true, true);
    LFur.add(servG);
  }

  // ─── 2. MAIN MARBLE PAVEMENTS, OPUS SECTILE, ATHLETE MOSAICS, SUSPENSURA & TURQUOISE BATH POOLS ───
  private buildFloorsAndWaterPools() {
    const LFlr = this.layers.marbleFloors;
    const LWat = this.layers.natatioPools;

    const sectileMat = this.pbrMat('opusSectileMosaics', this.textures.opusSectile, { roughness: 0.34, bumpScale: 0.04 });
    const mosaicMat = this.pbrMat('opusSectileMosaics', this.textures.palaestraMosaic, { roughness: 0.44, bumpScale: 0.05 });
    const marbleMat = this.pbrMat('opusSectileMosaics', this.textures.carraraMarble, { roughness: 0.38 });
    const coldWaterMat = this.pbrMat('natatioPools', null, { color: 0x2a8896, roughness: 0.08, metalness: 0.18, transparent: true, opacity: 0.88 });
    const hotWaterMat = this.pbrMat('caldariumSolarDome', null, { color: 0x3ba0a6, roughness: 0.08, metalness: 0.18, transparent: true, opacity: 0.88 });
    const poolRimMat = this.pbrMat('natatioPools', this.textures.carraraMarble, { color: 0xebe6dc, roughness: 0.36 });

    // Main Northern & Central Bathing Deck (Z = -55 -> +26 m — always solid above sub-grade!)
    const northDeck = new THREE.Mesh(new THREE.BoxGeometry(214, 0.55, 81), marbleMat);
    northDeck.position.set(0, -0.28, -14.5);
    this.tag(northDeck, 'opusSectileMosaics', false, true);
    LFlr.add(northDeck);

    // Frigidarium Imperial Opus Sectile Floor (58 × 24 m)
    const frigFloor = new THREE.Mesh(new THREE.BoxGeometry(58, 0.12, 24), sectileMat);
    frigFloor.position.set(0, 0.06, C.frigZ);
    this.tag(frigFloor, 'opusSectileMosaics', false, true);
    LFlr.add(frigFloor);

    // Twin Symmetrical Palaestrae Athlete Mosaic Courtyards (East & West)
    [-1, 1].forEach((side) => {
      const mos = new THREE.Mesh(new THREE.BoxGeometry(32, 0.12, 52), mosaicMat);
      mos.position.set(side * C.palaestraX, 0.06, -8);
      this.tag(mos, 'opusSectileMosaics', false, true);
      LFlr.add(mos);
    });

    // SUSPENSURA MARBLE FLOORS over the Hypocaust (split cleanly into West Keep vs. East Cutaway!)
    // West South Sudatoria & West Half of Caldarium (stay solid in thermalCutaway!)
    const suspWest = new THREE.Mesh(new THREE.BoxGeometry(92, 0.42, 30), sectileMat);
    suspWest.position.set(-60, -0.15, 40);
    const caldFloorW = new THREE.Mesh(new THREE.CylinderGeometry(18.0, 18.0, 0.42, 32, 1, false, Math.PI, Math.PI), sectileMat);
    caldFloorW.position.set(0, -0.15, C.caldZ);
    this.tag(suspWest, 'opusSectileMosaics', true, true);
    this.tag(caldFloorW, 'opusSectileMosaics', true, true);
    LFlr.add(suspWest, caldFloorW);

    // East South Sudatoria & East Half of Caldarium Suspensura (HIDE in thermalCutaway to expose glowing Pilae & Furnaces!)
    const suspEast = new THREE.Mesh(new THREE.BoxGeometry(92, 0.42, 30), sectileMat);
    suspEast.position.set(60, -0.15, 40);
    const caldFloorE = new THREE.Mesh(new THREE.CylinderGeometry(18.0, 18.0, 0.42, 32, 1, false, 0, Math.PI), sectileMat);
    caldFloorE.position.set(0, -0.15, C.caldZ);
    [suspEast, caldFloorE].forEach((m) => {
      this.tag(m, 'opusSectileMosaics', true, true);
      this.registerMode(m, 'hideInCutaway');
      LFlr.add(m);
    });

    // ── TURQUOISE BATHING POOLS (Natatio + 4 Frigidarium Plunges + 2 Tepidarium + Caldarium Central & 7 Alcoves!) ──
    const addPool = (
      x: number, z: number, w: number, d: number,
      waterMat: THREE.Material, elemId: string, hideInCut = false,
    ) => {
      const g = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 1.8, 0.65, d + 1.8), poolRimMat);
      rim.position.set(x, 0.32, z);
      const wat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.45, d), waterMat);
      wat.position.set(x, 0.48, z);
      g.add(rim, wat);
      this.tag(g, elemId, false, true);
      if (hideInCut) this.registerMode(g, 'hideInCutaway');
      LWat.add(g);
    };

    // 1) Open-Air NATATIO Olympic Pool (50 × 20 m!)
    addPool(0, C.natatioZ, C.natatioW, C.natatioD, coldWaterMat, 'natatioNymphaeum');
    // 2) 4 Corner Cold Plunge Basins flanking the Frigidarium
    [
      [-19.2, -24.5], [19.2, -24.5],
      [-19.2, 5.2], [19.2, 5.2],
    ].forEach(([px, pz]) => addPool(px, pz, 12.5, 5.8, coldWaterMat, 'natatioNymphaeum'));
    // 3) Twin Tepidarium Warm Plunge Pools
    addPool(-14.2, C.tepidZ, 5.4, 9.6, hotWaterMat, 'tepidariumHall');
    addPool(14.2, C.tepidZ, 5.4, 9.6, hotWaterMat, 'tepidariumHall');

    // 4) Caldarium Central Circular Hot Marble Basin (Ø 11.2 m!)
    const caldBasinG = new THREE.Group();
    const cRim = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.5, 0.78, 36), poolRimMat);
    cRim.position.set(0, 0.39, C.caldZ);
    const cWat = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 0.55, 36), hotWaterMat);
    cWat.position.set(0, 0.58, C.caldZ);
    caldBasinG.add(cRim, cWat);
    this.tag(caldBasinG, 'caldariumSolarDome', true, true);
    LWat.add(caldBasinG);

    // 7 Peripheral Hot Immersion Alcoves tucked between the 8 radial Caldarium piers!
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2; // 0 = +X East, PI/2 = +Z South, -PI/2 = -Z North (entrance!)
      if (Math.abs(Math.sin(ang) + 1) < 0.05) continue; // Skip North doorway from Tepidarium
      const ax = 16.5 * Math.cos(ang);
      const az = C.caldZ + 16.5 * Math.sin(ang);
      const hideCut = ax > 2.0; // East alcoves open in thermalCutaway!
      const alcG = new THREE.Group();
      const tub = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.85, 3.8), poolRimMat);
      const wat = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.65, 3.0), hotWaterMat);
      wat.position.y = 0.16;
      alcG.add(tub, wat);
      alcG.position.set(ax, 0.42, az);
      alcG.rotation.y = -ang + Math.PI / 2;
      this.tag(alcG, 'caldariumSolarDome', true, true);
      if (hideCut) this.registerMode(alcG, 'hideInCutaway');
      LWat.add(alcG);
    }
  }

  // ─── 3. FRIGIDARIUM (3 TRUE GROIN VAULTS, 8 COLOSSAL GRANITE COLUMNS, THERMAL WINDOWS) & TEPIDARIUM ───
  private buildFrigidariumAndTepidarium() {
    const LVlt = this.layers.groinVaults;
    const LWin = this.layers.thermalWindows;
    const LBrk = this.layers.brickMasonry;
    const LOrd = this.layers.marbleOrders;

    const brickMat = this.pbrMat('frigidariumGroinVaults', this.textures.romanBrick, { roughness: 0.88, bumpScale: 0.14 });
    const vaultMat = this.pbrMat('frigidariumGroinVaults', this.textures.cofferedVault, { roughness: 0.56, bumpScale: 0.12 });
    const roofTileMat = this.pbrMat('frigidariumGroinVaults', this.textures.roofTiles, { roughness: 0.84, bumpScale: 0.14 });
    const graniteMat = this.pbrMat('graniteCorinthianOrders', this.textures.egyptianGranite, { roughness: 0.36, bumpScale: 0.05 });
    const carraraMat = this.pbrMat('graniteCorinthianOrders', this.textures.carraraMarble, { roughness: 0.42 });
    const winFrameMat = this.pbrMat('thermalClerestoryWindows', this.textures.carraraMarble, { color: 0xe6dfd2, roughness: 0.5 });
    const winGlassMat = this.pbrMat('thermalClerestoryWindows', null, { color: 0xaad0e6, roughness: 0.14, metalness: 0.12, transparent: true, opacity: 0.48 });

    // A) 8 COLOSSAL BRICK BUTTRESS PIERS supporting the 3 Frigidarium Groin Vaults (ALWAYS stand in Ruin mode!)
    const pierXs = [-28.8, -9.6, 9.6, 28.8];
    const pierZs = [C.frigZ - 12.0, C.frigZ + 12.0]; // Z = -22, +2
    pierXs.forEach((px) => {
      pierZs.forEach((pz) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(4.4, 24.5, 4.6), brickMat);
        pier.position.set(px, 12.25, pz);
        this.tag(pier, 'frigidariumGroinVaults', true, true);
        LBrk.add(pier);

        // Tall upper transverse brick buttress fins rising above the side aisles (exact Caracalla ruin silhouette!)
        const fin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 12.0, 7.6), brickMat);
        fin.position.set(px, 28.0, pz + Math.sign(pz - C.frigZ) * 2.2);
        this.tag(fin, 'frigidariumGroinVaults', true, true);
        LBrk.add(fin);
      });
    });

    // B) 8 COLOSSAL MONOLITHIC EGYPTIAN GRANITE CORINTHIAN COLUMNS + RESSAUTED MARBLE ENTABLATURES!
    const { shaftGeo, marbleTrimGeo } = createFrigidariumColumnParts(13.8, 0.88);
    pierXs.forEach((px) => {
      pierZs.forEach((pz) => {
        const inwardZ = pz - Math.sign(pz - C.frigZ) * 2.6;
        const g = new THREE.Group();
        g.add(new THREE.Mesh(shaftGeo, graniteMat), new THREE.Mesh(marbleTrimGeo, carraraMat));
        g.position.set(px, 0, inwardZ);
        this.tag(g, 'graniteCorinthianOrders', true, true);
        this.registerMode(g, 'hideInRuin');
        LOrd.add(g);
      });
    });

    // C) THREE TRUE 3D COFFERED ROMAN GROIN VAULTS (BÓVEDAS DE ARISTA!) over the Frigidarium!
    const frigVaultGeo = createGroinVaultBayGeo(C.frigBayW, C.frigBayD, C.frigRiseY, 1.35, 22);
    [-19.2, 0, 19.2].forEach((bx) => {
      const vMesh = new THREE.Mesh(frigVaultGeo, vaultMat);
      vMesh.position.set(bx, C.frigSpringY, C.frigZ);
      this.tag(vMesh, 'frigidariumGroinVaults', true, true);
      this.registerMode(vMesh, 'hideInRuin');
      LVlt.add(vMesh);
    });

    // Pitched Terracotta Gable Roof sheltering the soaring 3-bay Frigidarium Clerestory (59 × 26 m)!
    const roofSlopeW = 14.5;
    [-1, 1].forEach((sz) => {
      const rSl = new THREE.Mesh(new THREE.BoxGeometry(61.5, 0.55, roofSlopeW), roofTileMat);
      rSl.rotation.x = sz * 0.28;
      rSl.position.set(0, C.frigSpringY + C.frigRiseY + 1.2, C.frigZ + sz * 6.8);
      this.tag(rSl, 'frigidariumGroinVaults', true, true);
      this.registerMode(rSl, 'hideInRuin');
      LVlt.add(rSl);
    });

    // D) 6 ICONIC SEMICIRCULAR TRIPLE-MULLIONED THERMAL CLERESTORY WINDOWS (DIOCLETIAN WINDOWS!)
    const { frameGeo: twFrame, glassGeo: twGlass } = createThermalWindowParts(14.8, 10.6, 1.1);
    [-19.2, 0, 19.2].forEach((bx) => {
      [-1, 1].forEach((sz) => {
        const wg = new THREE.Group();
        wg.add(new THREE.Mesh(twFrame, winFrameMat), new THREE.Mesh(twGlass, winGlassMat));
        wg.position.set(bx, C.frigSpringY + 0.5, C.frigZ + sz * 12.2);
        this.tag(wg, 'thermalClerestoryWindows', true, true);
        this.registerMode(wg, 'hideInRuin');
        LWin.add(wg);
      });
    });

    // End Clerestory Thermal Windows facing East & West Palaestrae!
    const { frameGeo: endWFrame, glassGeo: endWGlass } = createThermalWindowParts(17.5, 11.2, 1.1);
    [-29.0, 29.0].forEach((ex) => {
      const wg = new THREE.Group();
      wg.add(new THREE.Mesh(endWFrame, winFrameMat), new THREE.Mesh(endWGlass, winGlassMat));
      wg.rotation.y = Math.PI / 2;
      wg.position.set(ex, C.frigSpringY + 0.5, C.frigZ);
      this.tag(wg, 'thermalClerestoryWindows', true, true);
      this.registerMode(wg, 'hideInRuin');
      LWin.add(wg);
    });

    // E) TEPIDARIUM GROIN-VAULTED TRANSITION HALL (Z = +6 -> +24 m, H = 22 m)
    const tepidVaultGeo = createGroinVaultBayGeo(C.tepidW, C.tepidD, 9.2, 1.0, 16);
    const tepidVault = new THREE.Mesh(tepidVaultGeo, vaultMat);
    tepidVault.position.set(0, 13.5, C.tepidZ);
    this.tag(tepidVault, 'tepidariumHall', true, true);
    this.registerMode(tepidVault, 'hideInRuin');
    LVlt.add(tepidVault);

    // Tepidarium flanking brick walls framing the twin warm pools (stand in Ruin!)
    [-11.5, 11.5].forEach((tx) => {
      const tw = new THREE.Mesh(new THREE.BoxGeometry(2.6, 17.5, 16.5), brickMat);
      tw.position.set(tx, 8.75, C.tepidZ);
      this.tag(tw, 'tepidariumHall', true, true);
      LBrk.add(tw);
    });
  }

  // ─── 4. CALDARIUM SOLAR ROTUNDA (Ø 35m, 8 RADIAL PIERS, SOLAR WINDOW RING & SPLIT CONCRETE DOME!) ───
  private buildCaldariumRotunda() {
    const LCal = this.layers.caldariumDome;
    const LBrk = this.layers.brickMasonry;
    const LWin = this.layers.thermalWindows;

    const brickMat = this.pbrMat('caldariumSolarDome', this.textures.romanBrick, { roughness: 0.88, bumpScale: 0.14 });
    const domeMat = this.pbrMat('caldariumSolarDome', this.textures.cofferedVault, { roughness: 0.62, bumpScale: 0.12 });
    const stuccoMat = this.pbrMat('caldariumSolarDome', this.textures.stuccoExterior, { roughness: 0.78 });
    const winGlassMat = this.pbrMat('thermalClerestoryWindows', null, { color: 0xb4d6ea, roughness: 0.14, transparent: true, opacity: 0.44 });

    // 8 Colossal Radial Brick Piers framing the 7 Hot Alcoves + North Entry Arch (2 stand cleanly in Ruin!)
    for (let i = 0; i < 8; i++) {
      const ang = ((i + 0.5) / 8) * Math.PI * 2;
      const px = 19.2 * Math.cos(ang);
      const pz = C.caldZ + 19.2 * Math.sin(ang);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(4.4, 22.8, 4.8), brickMat);
      pier.position.set(px, 11.4, pz);
      pier.rotation.y = -ang;
      this.tag(pier, 'caldariumSolarDome', true, true);
      // In Ruin mode, keep the iconic 2 surviving North-West/North-East piers & hide South collapsed piers!
      if (Math.sin(ang) > 0.25) this.registerMode(pier, 'hideInRuin');
      else if (px > 3.0) this.registerMode(pier, 'hideInCutaway');
      LBrk.add(pier);
    }

    // Exterior Curved Wall Enclosures behind the 7 Hot Immersion Alcoves (y = 0 -> 14.5 m, sealing the Caldarium cleanly!)
    const buildAlcoveEncl = (phiStart: number, scope: ModeScope) => {
      const encl = new THREE.Mesh(
        new THREE.CylinderGeometry(C.caldROut - 0.3, C.caldROut - 0.3, 14.5, 24, 1, true, phiStart, Math.PI * 0.86),
        brickMat,
      );
      encl.position.set(0, 7.25, C.caldZ);
      this.tag(encl, 'caldariumSolarDome', true, true);
      this.registerMode(encl, scope);
      LBrk.add(encl);
    };
    buildAlcoveEncl(Math.PI * 1.07, 'hideInRuin'); // West & SW alcoves enclosed in intact + thermalCutaway
    buildAlcoveEncl(Math.PI * 0.07, 'intactOnly'); // East & SE alcoves open cleanly in thermalCutaway!

    // Upper Solar Window Ring Drum (y = 14.5 -> 22.5 m) + Glazed Solar Windows split West vs. East Cutaway!
    const buildDrumHalf = (phiStart: number, scope: ModeScope) => {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(C.caldROut, C.caldROut, 4.2, 24, 1, true, phiStart, Math.PI),
        stuccoMat,
      );
      ring.position.set(0, 20.6, C.caldZ);
      const glassRing = new THREE.Mesh(
        new THREE.CylinderGeometry(C.caldRIn + 1.4, C.caldRIn + 1.4, 6.4, 24, 1, true, phiStart, Math.PI),
        winGlassMat,
      );
      glassRing.position.set(0, 15.8, C.caldZ);
      g.add(ring, glassRing);
      this.tag(g, 'caldariumSolarDome', true, true);
      this.registerMode(g, scope);
      LWin.add(g);
    };
    buildDrumHalf(Math.PI, 'hideInRuin');       // West half stays in thermalCutaway, hides in Ruin
    buildDrumHalf(0, 'intactOnly');             // East half hides in BOTH thermalCutaway AND Ruin!

    // STEPPED HEMISPHERICAL CONCRETE DOME (Ø 35 m, H = 38.5 m): smooth Roman stucco exterior + coffered interior lining!
    const buildDomeHalf = (phiStart: number, scope: ModeScope) => {
      const g = new THREE.Group();
      const outerShell = new THREE.Mesh(
        createCaldariumDomeSectorGeo(C.caldRIn, C.caldROut, C.caldSpringY, phiStart, Math.PI, 28),
        stuccoMat,
      );
      // Coffered inner hemispherical vault lining (aligned 100% with LatheGeometry phiStart via +PI/2!)
      const innerCoffer = new THREE.Mesh(
        new THREE.SphereGeometry(C.caldRIn - 0.15, 28, 14, phiStart + Math.PI / 2, Math.PI, 0.2, Math.PI / 2 - 0.2),
        domeMat,
      );
      innerCoffer.position.y = C.caldSpringY;
      g.add(outerShell, innerCoffer);
      g.position.set(0, 0, C.caldZ);
      this.tag(g, 'caldariumSolarDome', true, true);
      this.registerMode(g, scope);
      LCal.add(g);
    };
    buildDomeHalf(Math.PI, 'hideInRuin');
    buildDomeHalf(0, 'intactOnly');
  }

  // ─── 5. NATATIO NYMPHAEUM SCREEN, TWIN SYMMETRICAL PALAESTRAE, EXEDRAE, APODYTERIA & SUDATORIA ───
  private buildNatatioNymphaeumAndPalaestrae() {
    const LPal = this.layers.palaestraeWings;
    const LBrk = this.layers.brickMasonry;
    const LOrd = this.layers.marbleOrders;

    const brickMat = this.pbrMat('palaestraeGymnasia', this.textures.romanBrick, { roughness: 0.88, bumpScale: 0.14 });
    const stuccoMat = this.pbrMat('palaestraeGymnasia', this.textures.stuccoExterior, { roughness: 0.78 });
    const graniteMat = this.pbrMat('palaestraeGymnasia', this.textures.egyptianGranite, { roughness: 0.4 });
    const carraraMat = this.pbrMat('natatioNymphaeum', this.textures.carraraMarble, { roughness: 0.42 });
    const tileMat = this.pbrMat('palaestraeGymnasia', this.textures.roofTiles, { roughness: 0.84 });

    // A) NATATIO THEATRICAL 3-TIER MARBLE NYMPHAEUM SCREEN WALL (Z = -28.5 m, W = 52 m, H = 21 m!)
    const nymG = new THREE.Group();
    const screenBack = new THREE.Mesh(new THREE.BoxGeometry(52, 21, 2.2), brickMat);
    screenBack.position.set(0, 10.5, -27.5);
    nymG.add(screenBack);
    // 2 Tiers of Corinthian granite columns & projecting marble entablatures facing the Natatio swimming pool!
    const nymColGeo = new THREE.CylinderGeometry(0.42, 0.48, 8.2, 14);
    for (let nx = -22; nx <= 22; nx += 5.5) {
      const c1 = new THREE.Mesh(nymColGeo, graniteMat);
      c1.position.set(nx, 4.4, -29.0);
      const c2 = new THREE.Mesh(nymColGeo, graniteMat);
      c2.position.set(nx, 14.0, -29.0);
      nymG.add(c1, c2);
    }
    [9.1, 18.8].forEach((ey) => {
      const ent = new THREE.Mesh(new THREE.BoxGeometry(52.5, 1.35, 2.8), carraraMat);
      ent.position.set(0, ey, -28.8);
      nymG.add(ent);
    });
    // Low North enclosure wall framing the Natatio courtyard
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(56, 11, 2.0), brickMat);
    northWall.position.set(0, 5.5, -53.5);
    nymG.add(northWall);
    this.tag(nymG, 'natatioNymphaeum', true, true);
    LOrd.add(nymG);

    // B) TWIN SYMMETRICAL EAST & WEST WINGS (Palaestrae, Semicircular Exedrae, Apodyteria & South Sudatoria!)
    const palColGeo = new THREE.CylinderGeometry(0.38, 0.44, 7.2, 14);
    [-1, 1].forEach((side) => {
      const isEast = side > 0;

      // 1) Outer Monumental Brick Enclosure Walls (East/West ends at X = ±106 m, North wall Z = -54 m)
      const endWall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 17.5, 108), brickMat);
      endWall.position.set(side * 105.8, 8.75, 0);
      const nWingWall = new THREE.Mesh(new THREE.BoxGeometry(78, 17.5, 2.4), brickMat);
      nWingWall.position.set(side * 66.5, 8.75, -53.5);
      this.tag(endWall, 'palaestraeGymnasia', true, true);
      this.tag(nWingWall, 'palaestraeGymnasia', true, true);
      LBrk.add(endWall, nWingWall);

      // 2) Open-Air PALAESTRA Peristyle Colonnades (3 sides around the 34 × 54 m courtyard!) + Terracotta Portico Roofs
      const pG = new THREE.Group();
      for (let pz = -30; pz <= 14; pz += 4.8) {
        const cOuter = new THREE.Mesh(palColGeo, graniteMat);
        cOuter.position.set(side * 90.0, 3.6, pz);
        pG.add(cOuter);
      }
      for (let px = 63; px <= 90; px += 4.5) {
        [-31.0, 15.0].forEach((pz) => {
          const c = new THREE.Mesh(palColGeo, graniteMat);
          c.position.set(side * px, 3.6, pz);
          pG.add(c);
        });
      }
      // Portico tiled roofs (hide in Ruin)
      const rOuter = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.5, 52), tileMat);
      rOuter.position.set(side * 97.5, 8.2, -8);
      const rN = new THREE.Mesh(new THREE.BoxGeometry(36, 0.5, 9.5), tileMat);
      rN.position.set(side * 76, 8.2, -35.5);
      const rS = new THREE.Mesh(new THREE.BoxGeometry(36, 0.5, 9.5), tileMat);
      rS.position.set(side * 76, 8.2, 19.5);
      [rOuter, rN, rS].forEach((r) => this.registerMode(r, 'hideInRuin'));
      pG.add(rOuter, rN, rS);

      // Giant Concave SEMICIRCULAR EXEDRA opening cleanly INTO the Palaestra courtyard (exact match to ETSA plan!)
      // Build in local space curving into +X (open toward -X), then rotate Y by PI for West Wing so BOTH align 100%!
      const exG = new THREE.Group();
      const exWall = new THREE.Mesh(
        new THREE.CylinderGeometry(10.5, 10.5, 16.5, 24, 1, true, 0, Math.PI),
        brickMat,
      );
      exWall.position.y = 8.25;
      const exDome = new THREE.Mesh(
        new THREE.SphereGeometry(10.6, 22, 10, Math.PI / 2, Math.PI, 0, Math.PI / 2),
        stuccoMat,
      );
      exDome.position.y = 16.4;
      this.registerMode(exDome, 'hideInRuin');
      exG.add(exWall, exDome);
      exG.position.set(side * 58.0, 0, -8.0);
      // West wing (side=-1): open toward -X (Palaestra at -76), curve into +X (center) -> rotation.y = 0!
      // East wing (side=+1): open toward +X (Palaestra at +76), curve into -X (center) -> rotation.y = PI!
      exG.rotation.y = isEast ? Math.PI : 0;
      pG.add(exG);

      // North APODYTERIUM Vaulted Entrance Wing (X = ±42..±62, Z = -52..-30)
      const apod = new THREE.Mesh(new THREE.BoxGeometry(24, 16.0, 22), brickMat);
      apod.position.set(side * 44.0, 8.0, -42.0);
      const apodRoof = new THREE.Mesh(new THREE.BoxGeometry(25, 1.2, 23), tileMat);
      apodRoof.position.set(side * 44.0, 16.5, -42.0);
      this.registerMode(apodRoof, 'hideInRuin');
      pG.add(apod, apodRoof);

      this.tag(pG, 'palaestraeGymnasia', true, true);
      LPal.add(pG);

      // 3) SOUTH SOLAR SUDATORIA / LACONICA & CORNER ELLIPTICAL HALLS (Z = +26..+53 m, X = ±24..±104 m!)
      // On the EAST Wing (side > 0), roofs & front South wall hide in `thermalCutaway` to expose the entire Hypocaust + Pilae + Tubuli!
      const sudG = new THREE.Group();
      const sBackWall = new THREE.Mesh(new THREE.BoxGeometry(76, 17.5, 2.2), brickMat);
      sBackWall.position.set(side * 64.0, 8.75, 28.0);
      sudG.add(sBackWall);

      // Transverse room divider piers (creating the 3 vaulted Sudatoria chambers per wing!)
      [34, 54, 74, 94].forEach((sx) => {
        const divW = new THREE.Mesh(new THREE.BoxGeometry(2.2, 17.0, 24.0), brickMat);
        divW.position.set(side * sx, 8.5, 40.5);
        if (isEast) this.registerMode(divW, 'hideInCutaway');
        sudG.add(divW);
      });

      // South solar windowed facade wall & vaulted terracotta roofs
      const sFrontWall = new THREE.Mesh(new THREE.BoxGeometry(78, 17.0, 2.2), brickMat);
      sFrontWall.position.set(side * 65.0, 8.5, 52.5);
      const sRoof = new THREE.Mesh(new THREE.BoxGeometry(78, 1.4, 25.5), tileMat);
      sRoof.position.set(side * 65.0, 17.6, 40.2);
      if (isEast) {
        this.registerMode(sFrontWall, 'hideInCutaway');
        this.registerMode(sRoof, 'intactOnly');
      } else {
        this.registerMode(sRoof, 'hideInRuin');
      }
      sudG.add(sFrontWall, sRoof);

      this.tag(sudG, 'sudatoriaLaconica', true, true);
      LPal.add(sudG);
    });
  }

  // ─── 6. LIVE 3D THERMAL CIRCUIT & BIAXIAL SYMMETRY ANALYTICAL OVERLAY ───
  private buildThermalFlowOverlay() {
    const L = this.layers.thermalFlowOverlay;
    const coldMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
    const tepidMat = new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.9 });
    const hotMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 });
    const axisMat = new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.78 });

    // Biaxial Symmetry Axes (N–S Thermal Axis X=0 + E–W Palaestra Axis Z=-10!)
    const axisPts = [
      new THREE.Vector3(0, 2.2, -60), new THREE.Vector3(0, 2.2, 72),
      new THREE.Vector3(-114, 2.2, C.frigZ), new THREE.Vector3(114, 2.2, C.frigZ),
    ];
    L.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(axisPts), axisMat));

    const addTubeFlow = (pts: THREE.Vector3[], mat: THREE.Material, radius = 0.45) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, radius, 8, false), mat);
      const last = pts[pts.length - 1];
      const prev = pts[pts.length - 2];
      const dir = last.clone().sub(prev).normalize();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.5, radius * 5.2, 10), mat);
      cone.position.copy(last);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      L.add(tube, cone);
    };

    // 1) COLD AQUA ANTONINIANA FLOW: North Natatio -> Frigidarium Cold Plunges!
    addTubeFlow(
      [new THREE.Vector3(0, 4.5, -56), new THREE.Vector3(0, 4.5, -40), new THREE.Vector3(0, 4.5, -10)],
      coldMat,
      0.55,
    );
    // 2) TEPID TRANSITION BRIDGE: Frigidarium -> Tepidarium -> Caldarium
    addTubeFlow(
      [new THREE.Vector3(0, 4.5, -6), new THREE.Vector3(0, 4.5, 15), new THREE.Vector3(0, 4.5, 29)],
      tepidMat,
      0.52,
    );
    // 3) HOT THERMAL CONVECTION LOOPS: Subterranean Praefurnia -> Hypocaust Pilae -> Vertical Wall Tubuli -> Caldarium Dome!
    addTubeFlow(
      [
        new THREE.Vector3(23, -3.5, 44.5),
        new THREE.Vector3(10, -1.2, 44.5),
        new THREE.Vector3(0, -1.2, 44.5),
        new THREE.Vector3(16.5, 2.5, 44.5),
        new THREE.Vector3(16.5, 16.5, 44.5),
      ],
      hotMat,
      0.55,
    );
    addTubeFlow(
      [
        new THREE.Vector3(48, -3.5, 55.0),
        new THREE.Vector3(48, -1.2, 40.0),
        new THREE.Vector3(48, -1.2, 30.0),
        new THREE.Vector3(48, 12.5, 29.5),
      ],
      hotMat,
      0.5,
    );
  }

  // ─── 7. GRID & CLEAN SKY-MARGIN DIMENSIONS ───
  private buildGrid(): THREE.Group {
    const g = new THREE.Group();
    const grid = new THREE.GridHelper(320, 40, 0x5c5c66, 0x32323a);
    grid.position.y = -5.45;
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

    // Positioned cleanly in well-separated open sky margins with ZERO overlap!
    addDim(new THREE.Vector3(-106, 40.5, -54), new THREE.Vector3(106, 40.5, -54), 'Bloque Central 214,0 m (Simetría Biaxial)', new THREE.Vector3(0, 2.2, 0));
    addDim(new THREE.Vector3(-17.5, 41.0, C.caldZ + 20), new THREE.Vector3(17.5, 41.0, C.caldZ + 20), 'Caldarium Ø 35,0 m', new THREE.Vector3(0, 2.4, 0));
    addDim(new THREE.Vector3(34, 0, C.frigZ), new THREE.Vector3(34, 38.0, C.frigZ), 'Frigidarium H = 38,0 m', new THREE.Vector3(10, 4, 0));
  }

  // ───────────────────────────── PUBLIC API ─────────────────────────────

  public setMode(mode: ThermaeMode) {
    this.studio?.invalidate();
    this.mode = mode;
    const isCut = mode === 'thermalCutaway';
    const isRuin = mode === 'ruin';

    this.modeObjects.forEach(({ obj, scope }) => {
      if (scope === 'always') obj.visible = true;
      else if (scope === 'intactOnly') obj.visible = !isCut && !isRuin;
      else if (scope === 'hideInCutaway') obj.visible = !isCut;
      else if (scope === 'hideInRuin') obj.visible = !isRuin;
      else if (scope === 'cutawayOrSection') obj.visible = isCut || this.sectionOn;
    });

    // Brighten subterranean furnace glow in Thermal Cutaway so pilae & ovens read vividly!
    this.furnaceGlowLight.intensity = isCut || this.sectionOn ? 160 : 80;
  }

  public setTheme(theme: 'dark' | 'light') {
    this.opts.theme=theme;
    this.studio?.invalidate();
    const dark = theme === 'dark';
    this.scene.background = new THREE.Color(dark ? 0x0a0a0e : 0xf0f1f4);
    this.scene.fog = new THREE.Fog(dark ? 0x0a0a0e : 0xf0f1f4, 310, 760);
    (this.ground.material as THREE.MeshStandardMaterial).color.setHex(dark ? 0x222228 : 0xdadce2);
    this.hemi.intensity = dark ? 0.72 : 0.88;
  }

  public setRenderMode(mode: ThermaeRenderMode) {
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

  public setLayerVisible(key: ThermaeLayerKey, visible: boolean) {
    this.studio?.invalidate();
    this.layerVisibility[key] = visible;
    if (this.layers[key]) this.layers[key].visible = visible;
  }

  public setExploded(amount: number) {
    this.studio?.invalidate();
    this.layers.caldariumDome.position.y = amount * 26;
    this.layers.groinVaults.position.y = amount * 22;
    this.layers.thermalWindows.position.y = amount * 16;
    this.layers.palaestraeWings.position.y = amount * 6;
    this.layers.hypocaustPilae.position.y = -amount * 7;
    this.layers.furnacesTunnels.position.y = -amount * 14;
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
    this.furnaceGlowLight.intensity = this.mode === 'thermalCutaway' || enabled ? 160 : 80;
  }

  public setSunHour(hour: number) {
    this.studio?.invalidate();
    const f = THREE.MathUtils.clamp((hour - 6) / 12, 0.05, 0.95);
    const elev = THREE.MathUtils.degToRad(20 + Math.sin(f * Math.PI) * 52);
    const azim = THREE.MathUtils.degToRad(-120 + f * 230);
    const dist = 220;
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

  public setCameraPreset(preset: ThermaeCameraPreset) {
    const lenses: Record<string,number>={atriumDetail:71,axialVista:65,peristyleGarden:73,triclinium:65,
      eastFront:46,doricCorner:48,naosInterior:54,opisthodomosIonic:59,ordersDetail:43,interiorBowl:66,hypogeum:62,
      frigidarium:72,caldarium:69,natatio:63,palaestra:65,domeUp:72,naveAxis:62,galleryColonnade:60};
    this.fieldOfView=lenses[preset]??48;
    this.fitStudioLens();
    this.presetPlan = preset === 'plan2d';
    this.studio?.invalidate();
    const hideDims = preset !== 'orbit';
    this.dimsGroup.visible = this.userDimsEnabled && !hideDims;

    const presets: Record<ThermaeCameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
      orbit: { pos: [142, 88, 138], target: [0, 10, 6] },
      // Standing cleanly inside West bay of Frigidarium looking East down the 58 m nave under all 3 Groin Vaults!
      frigidarium: { pos: [-24.5, 11.5, C.frigZ + 1.5], target: [18.0, 17.5, C.frigZ - 1.0] },
      // Inside the Ø 35 m Caldarium framing the central hot circular basin, radial piers, recessed tubs & coffered dome!
      caldarium: { pos: [-11.5, 6.2, C.caldZ - 11.2], target: [2.5, 8.8, C.caldZ + 5.0] },
      // Dramatic close-up right into the East Cutaway Hypocaust Pilae, Praefurnia Furnaces & Wall Tubuli!
      hypocaust: { pos: [52, 16.5, 76], target: [18, 1.5, 42] },
      // Clear panoramic vista right inside the 50 × 20 m Natatio courtyard facing the 3-tier marble Nymphaeum!
      natatio: { pos: [16, 11.5, -51], target: [-4, 8.5, -28] },
      // West Open-Air Palaestra looking across athlete mosaics & portico straight INTO the concave Semicircular Exedra!
      palaestra: { pos: [-88, 11.5, 14], target: [-58, 8.5, -8] },
      // Full North–South Longitudinal Axial Section framed cleanly to the right of the Capas HUD!
      section: { pos: [154, 24, 6], target: [-4, 12, 6] },
      // Pure Symmetrical Top-Down Floor Plan mirroring official ETSA Caracalla plate!
      plan2d: { pos: [0, 275, 4.0], target: [0, 0, 4] },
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
      if (this.sectionOn && h.point.x > 1.85) continue;
      const id = h.object.userData.elementId as string | undefined;
      if (id && THERMAE_ELEMENTS[id]) return id;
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
        if (orig && orig.emissiveIntensity > 0.2) return; // preserve glowing furnace embers!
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

  private fieldOfView=48;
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
