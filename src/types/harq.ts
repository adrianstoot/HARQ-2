export type Language = 'es' | 'en';
export type ThemeMode = 'dark' | 'light';
export type GraphicsQuality = 'ultra' | 'balanced';
export type AppScreen = 'start' | 'catalog' | 'work3d' | 'codex';
export type Work3DId =
  | 'partenon'
  | 'panteon'
  | 'coliseo'
  | 'domus'
  | 'teatro'
  | 'termas'
  | 'santa-sofia'
  | 'erecteion'
  | 'majencio'
  | 'mezquita-cordoba'
  | 'notre-dame'
  | 'alhambra'
  | 'santa-maria-fiore'
  | 'tempietto'
  | 'capitolio'
  | 'villa-rotonda'
  | 'san-carlo'
  | 'versalles'
  | 'crystal-palace'
  | 'narkomfin'
  | 'pabellon-barcelona'
  | 'casa-cascada'
  | 'villa-savoye'
  | 'villa-mairea'
  | 'guggenheim-bilbao';
export type CourseId = 'HARQ1' | 'HARQ2';

export type EraId =
  | 'grecia'
  | 'roma'
  | 'edad-media'
  | 'renacimiento'
  | 'barroco'
  | 'industrial-vanguardias'
  | 'movimiento-moderno'
  | 'contemporanea';

export interface BilingualText {
  es: string;
  en: string;
}

export interface AppSettings {
  lang: Language;
  theme: ThemeMode;
  soundEnabled: boolean;
  soundVolume: number; // 0..1
  graphicsQuality: GraphicsQuality;
  showCadGrid: boolean;
  showDimensions: boolean;
}

export interface EraDefinition {
  id: EraId;
  course: CourseId;
  code: string;
  name: BilingualText;
  period: BilingualText;
  syllabusRef: BilingualText;
  tagline: BilingualText;
  structuralKey: BilingualText;
}

export interface WorkItem {
  id: string;
  numberCode: string;
  title: BilingualText;
  architect: BilingualText;
  architectId?: string;
  course: CourseId;
  eraId: EraId;
  syllabusTopic: BilingualText;
  dateLabel: BilingualText;
  yearSort: number;
  location: BilingualText;
  coordinates: string;
  typology: BilingualText;
  dimensions: BilingualText;
  materials: BilingualText;
  image: string;
  secondaryImages?: string[];
  hasInteractive3D: boolean;
  isMandatoryRecognition?: boolean;
  summary: BilingualText;
  highlights: BilingualText[];
  sources: string[];
}

export type PantheonLayerKey =
  | 'roofTiles'
  | 'roofBattens'
  | 'roofTrusses'
  | 'porticoOrder'
  | 'drumWalls'
  | 'interiorOrder'
  | 'relievingArches'
  | 'domeShell'
  | 'domeCoffers'
  | 'floorPlan'
  | 'analyticSphere';

export type PantheonCameraPreset =
  | 'orbit'
  | 'chapels' | 'conch'
  | 'interior'
  | 'domeUp'
  | 'pavement'
  | 'annunciation' | 'clemenza' | 'altar' | 'agnes' | 'anne'
  | 'madonna'
  | 'facade'
  | 'porticoDetail'
  | 'section'
  | 'plan2d'
  | 'elevation';

export type AtticEraMode = 'hadrianic' | 'baroque18';

export interface PantheonElementDetail {
  id: string;
  layer: PantheonLayerKey;
  code: string;
  name: BilingualText;
  subtitle: BilingualText;
  dimensions: BilingualText;
  material: BilingualText;
  whatIsIt: BilingualText;
  howItWasBuilt: BilingualText;
  structuralRole: BilingualText;
  etsaNote: BilingualText;
}

export type ColosseumLayerKey =
  | 'velarium'
  | 'atticWall'
  | 'facadeOrders'
  | 'porticusColonnade'
  | 'caveaSeating'
  | 'radialVaults'
  | 'arenaFloor'
  | 'hypogeum'
  | 'foundation'
  | 'buttresses'
  | 'analyticOval';

export type ColosseumCameraPreset =
  | 'orbit'
  | 'ordersDetail'
  | 'interiorBowl'
  | 'hypogeum'
  | 'cutaway'
  | 'section'
  | 'plan2d'
  | 'elevation';

export type ColosseumStateMode = 'reconstructed' | 'cutaway' | 'ruin';

export interface ColosseumElementDetail {
  id: string;
  layer: ColosseumLayerKey;
  code: string;
  name: BilingualText;
  subtitle: BilingualText;
  dimensions: BilingualText;
  material: BilingualText;
  whatIsIt: BilingualText;
  howItWasBuilt: BilingualText;
  structuralRole: BilingualText;
  etsaNote: BilingualText;
}

export type DomusLayerKey =
  | 'roofTiles'
  | 'roofTimber'
  | 'upperFloor'
  | 'masonryWalls'
  | 'frescoFloors'
  | 'columnsOrders'
  | 'furnitureLife'
  | 'waterCistern'
  | 'gardenStreet'
  | 'analyticAxis';

export type DomusCameraPreset =
  | 'orbit'
  | 'axialVista'
  | 'atriumDetail'
  | 'peristyleGarden'
  | 'triclinium'
  | 'section'
  | 'plan2d'
  | 'elevation';

export type DomusTypologyMode = 'italic' | 'hellenistic' | 'upperFloor';

export type VitruvianAtriumType =
  | 'tuscanicum'
  | 'tetrastylum'
  | 'corinthium'
  | 'displuviatum'
  | 'testudinatum';

export interface DomusElementDetail {
  id: string;
  layer: DomusLayerKey;
  code: string;
  name: BilingualText;
  subtitle: BilingualText;
  dimensions: BilingualText;
  material: BilingualText;
  whatIsIt: BilingualText;
  howItWasBuilt: BilingualText;
  structuralRole: BilingualText;
  etsaNote: BilingualText;
}

export type TheatreLayerKey =
  | 'stageRoof'
  | 'scaenaeFrons'
  | 'pulpitumStage'
  | 'porticusSumma'
  | 'caveaSeating'
  | 'outerFacade'
  | 'radialVaults'
  | 'orchestraFloor'
  | 'postScaenam'
  | 'hillsideTerrain'
  | 'analyticVitruvius';

export type TheatreCameraPreset =
  | 'orbit'
  | 'scaenaDetail'
  | 'caveaView'
  | 'exteriorFacade'
  | 'postScaenam'
  | 'section'
  | 'plan2d'
  | 'elevation';

export type TheatreMode = 'romanIntact' | 'romanCutaway' | 'greekComparison';

export interface TheatreElementDetail {
  id: string;
  layer: TheatreLayerKey;
  code: string;
  name: BilingualText;
  subtitle: BilingualText;
  dimensions: BilingualText;
  material: BilingualText;
  whatIsIt: BilingualText;
  howItWasBuilt: BilingualText;
  structuralRole: BilingualText;
  etsaNote: BilingualText;
}

export type ParthenonLayerKey =
  | 'marbleRoof'
  | 'timberTruss'
  | 'pediments'
  | 'doricEntablature'
  | 'peristyle'
  | 'panathenaicFrieze'
  | 'cellaWalls'
  | 'athenaParthenos'
  | 'krepisStylobate'
  | 'opticalOverlay';

export type ParthenonCameraPreset =
  | 'orbit'
  | 'eastFront'
  | 'doricCorner'
  | 'naosInterior'
  | 'opisthodomosIonic'
  | 'section'
  | 'plan2d'
  | 'elevation';

export type ParthenonMode = 'classical' | 'polychrome' | 'ruin';

export interface ParthenonElementDetail {
  id: string;
  layer: ParthenonLayerKey;
  code: string;
  name: BilingualText;
  subtitle: BilingualText;
  dimensions: BilingualText;
  material: BilingualText;
  whatIsIt: BilingualText;
  howItWasBuilt: BilingualText;
  structuralRole: BilingualText;
  etsaNote: BilingualText;
}

export type ThermaeLayerKey =
  | 'caldariumDome'
  | 'groinVaults'
  | 'thermalWindows'
  | 'brickMasonry'
  | 'marbleOrders'
  | 'natatioPools'
  | 'palaestraeWings'
  | 'marbleFloors'
  | 'hypocaustPilae'
  | 'furnacesTunnels'
  | 'thermalFlowOverlay';

export type ThermaeCameraPreset =
  | 'orbit'
  | 'frigidarium'
  | 'caldarium'
  | 'hypocaust'
  | 'natatio'
  | 'palaestra'
  | 'section'
  | 'plan2d';

export type ThermaeMode = 'intact' | 'thermalCutaway' | 'ruin';

export interface ThermaeElementDetail {
  id: string;
  layer: ThermaeLayerKey;
  code: string;
  name: BilingualText;
  subtitle: BilingualText;
  dimensions: BilingualText;
  material: BilingualText;
  whatIsIt: BilingualText;
  howItWasBuilt: BilingualText;
  structuralRole: BilingualText;
  etsaNote: BilingualText;
}

export type HagiaLayerKey =
  | 'mainDome40'
  | 'pendentivesArches'
  | 'halfDomesExedrae'
  | 'mainPiersButtresses'
  | 'tympanaCurtainWalls'
  | 'colonnadesGalleries'
  | 'aislesNarthex'
  | 'marbleFloorsRevetment'
  | 'ottomanMinarets'
  | 'leadRoofsShell'
  | 'thrustOverlay';

export type HagiaCameraPreset =
  | 'orbit'
  | 'domeUp'
  | 'naveAxis'
  | 'pendentiveClose'
  | 'galleryColonnade'
  | 'section'
  | 'plan2d';

export type HagiaMode = 'byzantine562' | 'structuralCutaway' | 'istanbul';

export interface HagiaElementDetail {
  id: string;
  layer: HagiaLayerKey;
  code: string;
  name: BilingualText;
  subtitle: BilingualText;
  dimensions: BilingualText;
  material: BilingualText;
  whatIsIt: BilingualText;
  howItWasBuilt: BilingualText;
  structuralRole: BilingualText;
  etsaNote: BilingualText;
}

export interface CodexWorkEntry {
  id: string;
  title: BilingualText;
  year: string;
  location: BilingualText;
  dimensions: string;
  syllabusRef: BilingualText;
  image: string;
  secondaryImage?: string;
  summary: BilingualText;
  tectonicKey: BilingualText;
}

export interface ArchitectCodexProfile {
  id: string;
  name: string;
  legalName: string;
  lifespan: string;
  birthPlace: BilingualText;
  deathPlace: BilingualText;
  course: CourseId;
  syllabusTopic: BilingualText;
  portrait: string;
  quote: BilingualText;
  quoteSource: string;
  overview: BilingualText;
  chronology: {
    years: string;
    stage: BilingualText;
    detail: BilingualText;
  }[];
  fivePoints: {
    number: string;
    title: BilingualText;
    zoneId: 'pilotis' | 'roof' | 'plan' | 'window' | 'facade';
    description: BilingualText;
  }[];
  domInoElements: {
    id: 'footings' | 'columns' | 'slabs' | 'stairs';
    title: BilingualText;
    detail: BilingualText;
  }[];
  canonicalWorks: CodexWorkEntry[];
  bibliography: string[];
}

declare global {
  interface Window {
    harqDesktop?: {
      isDesktop: boolean;
      minimize: () => Promise<void>;
      maximize: () => Promise<boolean>;
      toggleFullscreen: () => Promise<boolean>;
      close: () => Promise<void>;
      isMaximized: () => Promise<boolean>;
    };
  }
}
