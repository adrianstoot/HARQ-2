import { BilingualText, ColosseumElementDetail, ColosseumLayerKey } from '@/types/harq';

export const COLOSSEUM_LAYER_ORDER: ColosseumLayerKey[] = [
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

export const COLOSSEUM_LAYER_LABELS: Record<
  ColosseumLayerKey,
  { name: BilingualText; short: BilingualText }
> = {
  velarium: {
    name: { es: 'Velarium (240 Mástiles y Velas)', en: 'Velarium (240 Masts & Sails)' },
    short: { es: 'Velarium', en: 'Velarium' },
  },
  atticWall: {
    name: { es: '4.º Cuerpo · Ático, Escudos y Ménsulas', en: '4th Tier · Attic, Shields & Corbels' },
    short: { es: 'Ático (4.º)', en: 'Attic (4th)' },
  },
  facadeOrders: {
    name: { es: 'Fachada · 3 Órdenes (Toscano/Jónico/Corintio)', en: 'Façade · 3 Orders (Tuscan/Ionic/Corinthian)' },
    short: { es: '3 Órdenes', en: '3 Orders' },
  },
  porticusColonnade: {
    name: { es: 'Porticus in Summa Cavea (Galería Superior)', en: 'Porticus in Summa Cavea (Upper Colonnade)' },
    short: { es: 'Porticus', en: 'Porticus' },
  },
  caveaSeating: {
    name: { es: 'Cavea de Mármol, Podium y Palcos Imperiales', en: 'Marble Cavea, Podium & Imperial Boxes' },
    short: { es: 'Cavea', en: 'Cavea' },
  },
  radialVaults: {
    name: { es: 'Muros Radiales (Toba/Ladrillo) y Bóvedas Anulares', en: 'Radial Walls (Tuff/Brick) & Annular Vaults' },
    short: { es: 'Bóvedas 3D', en: '3D Vaults' },
  },
  arenaFloor: {
    name: { es: 'Arena Desmontable (Tabulatum de Madera)', en: 'Removable Arena Deck (Timber Tabulatum)' },
    short: { es: 'Arena', en: 'Arena' },
  },
  hypogeum: {
    name: { es: 'Hipogeo Subterráneo (15 Corredores y Montacargas)', en: 'Subterranean Hypogeum (15 Corridors & Lifts)' },
    short: { es: 'Hipogeo', en: 'Hypogeum' },
  },
  foundation: {
    name: { es: 'Cimentación Anular Profunda (12 m)', en: 'Deep Annular Concrete Foundation (12 m)' },
    short: { es: 'Cimentación', en: 'Foundation' },
  },
  buttresses: {
    name: { es: 'Espolones de Consolidación (Valadier / Stern)', en: 'Conservation Buttresses (Valadier / Stern)' },
    short: { es: 'Valadier', en: 'Valadier' },
  },
  analyticOval: {
    name: { es: 'Trazado Oval de 4 Centros y 80 Ejes', en: '4-Centre Oval Geometry & 80 Radial Axes' },
    short: { es: 'Elipse CAD', en: 'CAD Oval' },
  },
};

export interface ColosseumMaterialZone {
  zone: string;
  elevation: string;
  material: BilingualText;
  role: BilingualText;
  color: string;
}

export const COLOSSEUM_MATERIAL_ZONES: ColosseumMaterialZone[] = [
  {
    zone: 'I · Anillo',
    elevation: '−12,0 → 0,0 m',
    material: { es: 'Opus caementicium pesado (cal, puzolana, travertino)', en: 'Heavy opus caementicium (lime, pozzolana, travertine)' },
    role: { es: 'Cimentación anular continua de 52 m de ancho sobre el lago drenado', en: 'Continuous 52 m-wide annular raft over Nero’s drained lake' },
    color: '#524b44',
  },
  {
    zone: 'II · Fachada',
    elevation: '0,0 → 48,5 m',
    material: { es: 'Sillares de travertino (Lapis Tiburtinus) en seco + grapas', en: 'Dry-laid travertine ashlar (Lapis Tiburtinus) + iron cramps' },
    role: { es: '≈ 100.000 m³ de travertino en pilares y arcos perimetrales portantes', en: '≈ 100,000 m³ travertine in perimeter load-bearing piers & arches' },
    color: '#cdc3b1',
  },
  {
    zone: 'III · Núcleo',
    elevation: '0,0 → 24,0 m',
    material: { es: 'Sillares de toba volcánica (Tufo Lionato) en muros radiales', en: 'Volcanic tuff ashlar (Tufo Lionato) in lower radial walls' },
    role: { es: 'Muros de carga intermedios más ligeros y económicos que el travertino', en: 'Lighter, economical intermediate load-bearing radial walls' },
    color: '#9b7f64',
  },
  {
    zone: 'IV · Bóvedas',
    elevation: '6,0 → 36,0 m',
    material: { es: 'Opus testaceum (ladrillo) y hormigón aligerado con toba/pómez', en: 'Opus testaceum (brick) & light tuff/pumice concrete vaults' },
    role: { es: 'Bóvedas anulares de cañón, arista y bóvedas radiales escalonadas', en: 'Annular barrel/groin vaults and stepped radial cavea vaults' },
    color: '#a96c55',
  },
  {
    zone: 'V · Cavea',
    elevation: '0,0 → 45,5 m',
    material: { es: 'Mármol blanco de Carrara y galería superior de madera', en: 'White Carrara marble seating & upper timber-roofed colonnade' },
    role: { es: 'Graderío estratificado socialmente y reflejo lumínico del cuenco', en: 'Socially stratified seating bowl and luminous interior finish' },
    color: '#e5e0d6',
  },
];

export const COLOSSEUM_ELEMENTS: Record<string, ColosseumElementDetail> = {
  tuscanOrder: {
    id: 'tuscanOrder',
    layer: 'facadeOrders',
    code: 'COL-01',
    name: { es: '1.er Cuerpo · Orden Toscano (Dórico Romano)', en: '1st Tier · Tuscan Order (Roman Doric)' },
    subtitle: { es: '80 arcos de acceso numerados (I–LXXVI + 4 axiales)', en: '80 ground entrance arches (I–LXXVI + 4 axial gates)' },
    dimensions: { es: 'Altura ≈ 10,50 m · Luz de arco ≈ 4,20 m · Módulo 6,77 m', en: 'Height ≈ 10.50 m · Arch span ≈ 4.20 m · Bay 6.77 m' },
    material: { es: 'Sillares de travertino de Tívoli unidos con grapas de hierro y plomo', en: 'Tivoli travertine ashlar joined with lead-sealed iron cramps' },
    whatIsIt: {
      es: 'Primer registro de la fachada exterior, asentado sobre un estilóbato de dos gradas. Combina 80 robustos pilares con arcos de medio punto enmarcados por semicolumnas adosadas de orden toscano (sin estrías, con basa, equino liso y ábaco cuadrado) bajo un entablamento continuo.',
      en: 'Ground register of the outer façade, set on a two-step stylobate. It pairs 80 robust piers and semicircular arches framed by engaged unfluted Tuscan half-columns under a continuous horizontal entablature.',
    },
    howItWasBuilt: {
      es: 'Sillares monolíticos de travertino tallados con extrema precisión en obra seca (opus quadratum), trabados interiormente con más de 300 toneladas de grapas de hierro fijadas con plomo fundido —cuya extracción medieval dejó los característicos agujeros en la fachada.',
      en: 'Precision-cut dry-laid travertine blocks (opus quadratum) tied together by roughly 300 tonnes of iron cramps sealed in molten lead—later looted in the Middle Ages, leaving the façade’s iconic pockmarks.',
    },
    structuralRole: {
      es: 'Asume el orden visualmente más pesado y austero en la base para transmitir solidez tectónica (principio de gradación visual hacia arriba), mientras los pilares de travertino descargan todo el peso de los 48,5 m de fachada al anillo de cimentación.',
      en: 'Establishes the heaviest, most austere order at the base for visual tectonic grounding, while the travertine piers carry the full vertical load of the 48.5 m façade down to the ring foundation.',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 1 y 2: Las 76 entradas numeradas (I–LXXVI) correspondían a sectores exactos de la cavea impresos en la tessera (entrada) del espectador; los 4 vanos axiales sin numerar servían al emperador, magistrados y procesiones.',
      en: 'HARQ 1 · Units 1–2: The 76 numbered arches (I–LXXVI) matched each spectator’s ticket (tessera), while the 4 unnumbered axial bays served the emperor, magistrates, and triumphal processions.',
    },
  },

  ionicOrder: {
    id: 'ionicOrder',
    layer: 'facadeOrders',
    code: 'COL-02',
    name: { es: '2.º Cuerpo · Orden Jónico', en: '2nd Tier · Ionic Order' },
    subtitle: { es: 'Arcadas sobre antepecho con semicolumnas de volutas', en: 'Arcades over continuous parapet with scrolled volute capitals' },
    dimensions: { es: 'Altura ≈ 11,85 m (incl. pedestal/antepecho 1,95 m)', en: 'Height ≈ 11.85 m (incl. 1.95 m parapet/pedestal)' },
    material: { es: 'Travertino tallado (fustes adosados y capiteles de volutas)', en: 'Carved travertine (engaged shafts and volute capitals)' },
    whatIsIt: {
      es: 'Segundo nivel porticado de 80 arcos abiertos que iluminan y ventilan el segundo deambulatorio anular. Las semicolumnas jónicas se elevan sobre pedestales integrados en un antepecho continuo y se rematan con capiteles de doble voluta lateral.',
      en: 'Second open arcaded storey of 80 arches illuminating and ventilating the second annular ambulatory. Engaged Ionic half-columns stand on pedestals integrated into a continuous parapet and are crowned by twin-volute capitals.',
    },
    howItWasBuilt: {
      es: 'Los pedestales elevan la proporción de las semicolumnas sin aumentar excesivamente el diámetro del fuste. En época imperial, cada uno de los 80 arcos del 2.º y 3.er cuerpo alojaba una estatua colosal de mármol o bronce recortada contra la penumbra del deambulatorio.',
      en: 'Pedestals elevate the column bay without widening the shaft. In imperial times, each of the 80 arches on the 2nd and 3rd tiers framed a heroic marble or bronze statue silhouetted against the shaded ambulatory.',
    },
    structuralRole: {
      es: 'Actúa como transición proporcional entre la gravedad dórica-toscana inferior y la esbeltez corintia superior, consolidando la fórmula renacentista de la superposición clásica que inspiraría a Alberti (Palazzo Rucellai) y Bramante.',
      en: 'Provides the proportional transition between ground-level Tuscan gravity and third-tier Corinthian slenderness—codifying the canon of superimposed orders later revived by Alberti and Bramante.',
    },
    etsaNote: {
      es: 'HARQ 1 · Clave tipológica: Al comparar el Teatro de Marcelo (2 órdenes conservados) con el Coliseo (3 órdenes + ático), los apuntes destacan la codificación definitiva de la superposición canónica romana.',
      en: 'HARQ 1 · Typological key: Comparing the Theatre of Marcellus with the Colosseum highlights the definitive Roman codification of superimposed classical orders.',
    },
  },

  corinthianOrder: {
    id: 'corinthianOrder',
    layer: 'facadeOrders',
    code: 'COL-03',
    name: { es: '3.er Cuerpo · Orden Corintio', en: '3rd Tier · Corinthian Order' },
    subtitle: { es: 'Registro superior porticado con capiteles de acanto', en: 'Uppermost open arcade with carved acanthus capitals' },
    dimensions: { es: 'Altura ≈ 11,60 m · Cota superior ≈ 34,85 m', en: 'Height ≈ 11.60 m · Top elevation ≈ 34.85 m' },
    material: { es: 'Travertino tallado con capiteles corintios foliados', en: 'Carved travertine with foliated Corinthian capitals' },
    whatIsIt: {
      es: 'Último nivel horadado por 80 grandes arcos de medio punto. Las semicolumnas adoptan el capitel corintio de hojas de acanto y ábaco cóncavo, aligerando visualmente la fachada a más de 30 metros de altura.',
      en: 'Highest open arcaded storey of 80 round arches. Engaged half-columns bear Corinthian acanthus capitals and concave abaci, visually lightening the façade more than 30 metres above the plaza.',
    },
    howItWasBuilt: {
      es: 'Construido con gran velocidad bajo Tito antes de la inauguración del año 80 d.C.; los detalles de talla de los capiteles se simplificaron conscientemente para leerse con nitidez desde la plaza situada a más de 30 m por debajo.',
      en: 'Built rapidly under Titus prior to the AD 80 inauguration; capital foliage was boldly simplified so its silhouette read crisply from ground level over 30 m below.',
    },
    structuralRole: {
      es: 'Cierra el anillo perimetral de tres pisos abovedados que recoge los empujes laterales de las bóvedas radiales de la media y summa cavea, transfiriendo el peso a los grandes pilares continuos de travertino.',
      en: 'Completes the three-storey vaulted perimeter ring that counteracts the outward thrusts of the media and summa cavea radial vaults, transferring loads down the travertine piers.',
    },
    etsaNote: {
      es: 'HARQ 1: El progreso ascendente Toscano → Jónico → Corintio traduce el paso de lo tectónico-masivo a lo esbelto-ornamental, convirtiendo la ingeniería repetitiva de 80 arcos en un frente urbano monumental.',
      en: 'HARQ 1: The ascending Tuscan → Ionic → Corinthian sequence translates mass into slenderness, turning a repetitive 80-bay engineering frame into a monumental civic façade.',
    },
  },

  atticWall: {
    id: 'atticWall',
    layer: 'atticWall',
    code: 'COL-04',
    name: { es: '4.º Cuerpo · Ático de Pilastras, Escudos y 240 Ménsulas', en: '4th Tier · Pilastered Attic, Shields & 240 Corbels' },
    subtitle: { es: 'Muro macizo de coronación y anclaje del Velarium', en: 'Solid crowning wall & Velarium mast anchorage' },
    dimensions: { es: 'Altura ≈ 13,65 m (cota 34,85 → 48,50 m) · 240 ménsulas', en: 'Height ≈ 13.65 m (34.85 → 48.50 m) · 240 corbels' },
    material: { es: 'Travertino en paramento liso, pilastras corintias y clipei de bronce', en: 'Travertine ashlar wall, Corinthian pilasters & bronze clipei shields' },
    whatIsIt: {
      es: 'Cuarto cuerpo completamente cerrado (sin arcos) dividido en 80 tramos por pilastras corintias planas. Alterna rítmicamente 40 tramos con ventanas rectangulares y 40 tramos ornamentados originalmente con grandes escudos circulares de bronce (clipei). En su franja superior sobresalen 240 ménsulas de travertino (3 por vano) alineadas con perforaciones en la cornisa de coronación.',
      en: 'Solid fourth storey (without arches) articulated into 80 bays by flat Corinthian pilasters. It alternates 40 bays pierced by rectangular windows with 40 bays originally bearing circular bronze shields (clipei). Its upper frieze projects 240 travertine corbels (3 per bay) aligned directly beneath rectangular mast sockets cut through the crowning cornice.',
    },
    howItWasBuilt: {
      es: 'Originalmente planeado con menor altura, el ático fue elevado y concluido bajo Tito y Domiciano para albergar el porticus in summa cavea y ofrecer la altura necesaria para izar los 240 mástiles de madera del velarium.',
      en: 'Raised and completed under Titus and Domitian to enclose the porticus in summa cavea and provide the structural height and lever arm needed for the 240 wooden masts of the velarium.',
    },
    structuralRole: {
      es: 'Actúa como gran viga-pared anular de arriostramiento superior y contrapeso de carga vertical que estabiliza el perímetro frente al empuje de las bóvedas inferiores y las tensiones de viento de las velas del velarium.',
      en: 'Acts as an upper annular stiffening wall and vertical dead-load counterweight stabilizing the outer perimeter against both vault thrusts below and wind uplift from the velarium sails.',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 1 (p. 9): El 4.º nivel abandona los arcos y adopta pilastras para cerrar la composición con un remate macizo que resalta visualmente el ritmo alterno de ventanas y las 240 ménsulas del toldo.',
      en: 'HARQ 1 · Unit 1: The 4th tier drops the arcade in favour of flat pilasters, giving the façade a solid visual cap punctuated by alternating windows and the 240 awning corbels.',
    },
  },

  archLintelSystem: {
    id: 'archLintelSystem',
    layer: 'facadeOrders',
    code: 'COL-05',
    name: { es: 'Articulación Arco + Dintel (Orden Aplicado)', en: 'Arch + Lintel Articulation (Applied Order)' },
    subtitle: { es: 'Síntesis constructiva etrusco-romana y lenguaje griego', en: 'Synthesis of Roman vaulted engineering & Greek trabeated language' },
    dimensions: { es: 'Pilar 2,40 × 2,70 m · Imposta + Arquivolta + Clave resaltada', en: 'Pier 2.40 × 2.70 m · Impost + Archivolt + Projecting Keystone' },
    material: { es: 'Travertino estructural tallado con arquivoltas y entablamentos', en: 'Structural travertine with carved archivolts and entablatures' },
    whatIsIt: {
      es: 'Combinación definitoria de la arquitectura imperial romana (denominada más tarde "motivo del Coliseo" o "tramo rítmico de fornix"): el arco de medio punto realiza el trabajo portante real sobre pilares, mientras la semicolumna y el entablamento adintelado proporcionan escala humana, ritmo y prestigio clásico.',
      en: 'Defining formula of Roman imperial architecture (later termed the "Colosseum motif" or theatre bay): the semicircular arch on piers carries the real structural load, while engaged half-columns and entablatures impart classical scale, rhythm, and hierarchy.',
    },
    howItWasBuilt: {
      es: 'Cada arco se construyó mediante dovelas radiales de travertino (opus quadratum) apoyadas sobre impostas molduradas; las semicolumnas están talladas solidariamente en los mismos bloques de los pilares exteriores.',
      en: 'Each arch was assembled from radial travertine voussoirs springing from molded impost blocks; the half-columns were carved integrally out of the exterior pier masonry courses.',
    },
    structuralRole: {
      es: 'Desdobla con claridad la función estructural (el arco desvía cargas lateralmente hacia los machones) de la función compositiva (la retícula ortogonal de columnas y cornisas ordena los 540 metros de perímetro elíptico).',
      en: 'Separates real structural mechanics (the arch channels forces around openings into piers) from compositional grammar (the orthogonal grid of columns and cornices orders 540 metres of curved elevation).',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 2 (Arquitectura Romana, p. 8): Es el canon que León Battista Alberti, Bramante y Miguel Ángel estudiarán en Roma para crear la fachada palaciega y eclesial del Renacimiento.',
      en: 'HARQ 1 · Unit 2: The canonical Roman syntax later studied by Alberti, Bramante, and Michelangelo to forge Renaissance civic and ecclesiastical façades.',
    },
  },

  annularVaults: {
    id: 'annularVaults',
    layer: 'radialVaults',
    code: 'COL-06',
    name: { es: 'Deambulatorios y Bóvedas Anulares', en: 'Annular Ambulatories & Barrel Vaults' },
    subtitle: { es: '4 anillos elípticos concéntricos de circulación perimetral', en: '4 concentric elliptical perimeter circulation rings' },
    dimensions: { es: 'Luz libre galería exterior ≈ 6,2 m · Interior ≈ 5,8 m', en: 'Outer ambulatory clear span ≈ 6.2 m · Inner ≈ 5.8 m' },
    material: { es: 'Opus caementicium hormigonado sobre cimbras con arcos fajones de ladrillo', en: 'Cast opus caementicium on timber centering with brick ribs' },
    whatIsIt: {
      es: 'Galerías perimetrales abovedadas que recorren ininterrumpidamente los 360° del anfiteatro en los tres pisos inferiores, permitiendo a decenas de miles de espectadores desplazarse a cubierto hacia su escalera asignada.',
      en: 'Continuous 360° vaulted perimeter corridors running around all three lower storeys, enabling tens of thousands of spectators to circulate under shelter to their assigned radial stairway.',
    },
    howItWasBuilt: {
      es: 'Se hormigonaron tramos sucesivos de bóvedas de cañón anular y bóvedas de arista en los cruces principales usando cimbras reutilizables de madera y nervios de ladrillo bipedales que compartimentaban el vertido del hormigón (Lancaster, 2005).',
      en: 'Cast in repeating bays of annular barrel vaults and intersecting groin vaults using reusable timber formwork and brick rib compartments to organize concrete pouring (Lancaster, 2005).',
    },
    structuralRole: {
      es: 'Actúan como diafragmas rígidos horizontales que atan entre sí los anillos concéntricos de pilares de travertino y toba, equilibrando los empujes radiales del graderío en todo el perímetro.',
      en: 'Act as rigid horizontal ring diaphragms tying the concentric rings of travertine and tuff piers together, equilibrating the outward radial thrusts of the seating bowl.',
    },
    etsaNote: {
      es: 'HARQ 1 · Clave constructiva: La interacción entre anillos concéntricos (bóvedas anulares) y muros radiales forma una estructura celular tridimensional hiperestática sin precedentes en la Antigüedad.',
      en: 'HARQ 1 · Tectonic key: The interplay of concentric annular vaults and radial walls forms an unprecedented 3D cellular honeycomb structure.',
    },
  },

  radialWalls: {
    id: 'radialWalls',
    layer: 'radialVaults',
    code: 'COL-07',
    name: { es: '80 Muros Radiales (Toba y Ladrillo) y Bóvedas Escalonadas', en: '80 Radial Walls (Tuff & Brick) & Stepped Vaults' },
    subtitle: { es: 'Espina estructural portante de la cavea inclinada', en: 'Load-bearing structural spine supporting the sloped cavea' },
    dimensions: { es: '80 ejes radiales · Profundidad estructural ≈ 51,5 m', en: '80 radial axes · Structural ring depth ≈ 51.5 m' },
    material: { es: 'Sillares de toba volcánica (base) + opus testaceum (pisos altos)', en: 'Volcanic tuff ashlar (lower zone) + opus testaceum (upper tiers)' },
    whatIsIt: {
      es: 'Esqueleto de 80 muros dispuestos perpendicularmente a la elipse que decrecen en escalón hacia la arena (con pendiente de 30° a 37°), entre los cuales se tienden bóvedas de cañón inclinadas que soportan directamente las gradas de mármol.',
      en: 'Skeleton of 80 load-bearing walls aligned perpendicular to the ellipse, stepping down toward the arena at 30°–37° and bridged by raking barrel vaults that directly carry the marble seating tiers.',
    },
    howItWasBuilt: {
      es: 'Los ingenieros flavios organizaron la obra en cuatro cuadrantes simultáneos (4 equipos independientes). Usaron piedra de travertino donde se concentraban las cargas puntuales, toba volcánica (Tufo Lionato) en los muros radiales inferiores y ladrillo cocido en los niveles altos para ahorrar peso y tiempo.',
      en: 'Flavian engineers divided construction into four simultaneous quadrants. Travertine took concentrated pier loads, lighter volcanic tuff formed lower radial walls, and brick-faced concrete formed the upper tiers to save weight and speed erection.',
    },
    structuralRole: {
      es: 'A diferencia del teatro griego (tallado sobre la ladera natural de una colina), esta subestructura radial autoportante permite levantar una montaña artificial exenta en el centro llano de Roma.',
      en: 'Unlike Greek theatres carved into natural hillsides, this freestanding radial vaulted substructure creates a self-supporting artificial mountain in the flat valley of Rome.',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 1 y 2: La emancipación de la topografía mediante el binomio hormigón romano + bóveda radial es la gran revolución estructural del anfiteatro romano.',
      en: 'HARQ 1 · Units 1–2: Emancipation from natural topography via Roman concrete + radial vaulting is the defining structural revolution of the Roman amphitheatre.',
    },
  },

  vomitoria: {
    id: 'vomitoria',
    layer: 'radialVaults',
    code: 'COL-08',
    name: { es: 'Escaleras Radiales y Vomitoria', en: 'Radial Stairways & Vomitoria' },
    subtitle: { es: 'Ingeniería de flujos y evacuación masiva sin cruces', en: 'Segregated crowd-flow & rapid evacuation engineering' },
    dimensions: { es: '76 entradas públicas · Evacuación total estimada ≈ 10–15 min', en: '76 public gates · Estimated full evacuation ≈ 10–15 min' },
    material: { es: 'Travertino, ladrillo y peldaños de piedra caliza/mármol', en: 'Travertine, brick and stone/marble stair treads' },
    whatIsIt: {
      es: 'Red tridimensional de escaleras radiales independientes intercaladas entre las bóvedas que desembocan en la cavea a través de puertas abovedadas llamadas vomitoria (del latín vomere, "expulsar rápidamente a la multitud").',
      en: 'Three-dimensional web of segregated radial staircases threaded between the vaults, emerging onto the seating bowl through hooded vaulted portals called vomitoria (from Latin vomere, to discharge crowds swiftly).',
    },
    howItWasBuilt: {
      es: 'Cada estamento social contaba con recorridos separados desde la calle hasta su nivel de cavea, sin mezclarse jamás senadores, caballeros y plebe. Los tramos de escalera se encajaban sobre las bóvedas rampantes de los muros radiales.',
      en: 'Each Roman social class had dedicated, non-intersecting routes from street arch to seating tier—senators, equestrians, and plebeians never crossed paths.',
    },
    structuralRole: {
      es: 'Las rampas escalonadas y sus bóvedas inclinadas actúan como tornapuntas diagonales que rigidizan longitudinalmente los muros radiales, funcionando como modelo directo de todos los estadios modernos.',
      en: 'Raking stair vaults act as diagonal stiffening struts bracing the radial walls—establishing the circulation diagram still used by every modern stadium.',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 2: El Coliseo se estudia como obra maestra de logística y distribución funcional, capaz de llenar y vaciar ≈ 50.000 personas ordenadamente.',
      en: 'HARQ 1 · Unit 2: Studied as a masterwork of functional crowd distribution capable of filling and clearing ≈ 50,000 spectators safely.',
    },
  },

  podiumImperialBox: {
    id: 'podiumImperialBox',
    layer: 'caveaSeating',
    code: 'COL-09',
    name: { es: 'Podium Senatorial y Palcos Imperiales (Pulvinar)', en: 'Senatorial Podium & Imperial Boxes (Pulvinar)' },
    subtitle: { es: 'Muro de protección de 4 m y tribunas en el eje menor', en: '4 m safety podium & axial honorific tribunes on minor axis' },
    dimensions: { es: 'Altura muro podium ≈ 4,0 m · Eje menor Norte/Sur (eje Z)', en: 'Podium wall height ≈ 4.0 m · North/South minor axis (Z-axis)' },
    material: { es: 'Travertino revestido de mármol de Carrara y balaustrada de bronce', en: 'Travertine clad in Carrara marble with bronze safety balustrade' },
    whatIsIt: {
      es: 'Plataforma anular inferior elevada 4 metros sobre la arena para proteger a los espectadores de las fieras, reservada a senadores (asientos con nombres grabados). En los dos extremos del eje menor (Norte y Sur) sobresalen dos palcos monumentales: el Pulvinar imperial al Norte y el palco de las Vestales y magistrados al Sur.',
      en: 'Lower annular terrace raised 4 m above the arena floor to shield spectators from wild beasts, reserved for senators. At both ends of the short axis stand monumental rectilinear tribunes: the Emperor’s Pulvinar (North) and the Magistrates/Vestal Virgins box (South).',
    },
    howItWasBuilt: {
      es: 'Alzados sobre los vanos axiales más anchos y profusamente decorados con estucos y mármoles polícromos; los senadores llevaban sus propias sillas plegables de marfil (sellae curules) sobre amplias gradas bajas.',
      en: 'Built above the wider axial vaulted passages and finished in fine marble and stucco; senators placed personal folding chairs (sellae curules) on the wide lower marble platforms.',
    },
    structuralRole: {
      es: 'El muro curvo del podium funciona como anillo de contención inferior que recoge las cargas de la ima cavea y delimita con nitidez el foso del hipogeo.',
      en: 'The curved podium wall forms the inner retaining ring anchoring the foot of the ima cavea and sharply bounding the sunken hypogeum basin.',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 1 (p. 9): Los apuntes subrayan que la planta ovalada no es caprichosa: acorta la distancia visual desde el eje menor, privilegiando al máximo el palco del Emperador y los magistrados.',
      en: 'HARQ 1 · Unit 1: Course notes emphasize that the oval plan deliberately brings the minor-axis Imperial and Magistrate boxes closest to the centre of the spectacle.',
    },
  },

  caveaSeating: {
    id: 'caveaSeating',
    layer: 'caveaSeating',
    code: 'COL-10',
    name: { es: 'Cavea Estratificada (Ima, Media y Summa Cavea)', en: 'Stratified Marble Cavea (Ima, Media & Summa)' },
    subtitle: { es: 'Graderío en 3 sectores sociales (maeniana) y cuñas (cunei)', en: '3 socially stratified seating tiers (maeniana) & wedges (cunei)' },
    dimensions: { es: 'Pendiente creciente 30° → 34° → 37° · ≈ 50.000 espectadores', en: 'Steepening slope 30° → 34° → 37° · ≈ 50,000 spectators' },
    material: { es: 'Gradas de mármol blanco sobre mortero y bóvedas de hormigón', en: 'White marble seating blocks over mortar bed and concrete vaults' },
    whatIsIt: {
      es: 'Cuenco continuo de gradas dividido horizontalmente por pasillos (praecinctiones) y muros separadores (baltei) en tres anillos jerárquicos: Ima Cavea (caballeros/equites), Media Cavea (ciudadanos romanos ricos y plebe media) y Summa Cavea (clases populares), compartimentados radialmente en cuñas (cunei) mediante escalerillas (scalaria).',
      en: 'Continuous seating bowl divided horizontally by circulation aisles (praecinctiones) and barrier walls (baltei) into three hierarchical rings—Ima Cavea (equestrians), Media Cavea (Roman citizens), and Summa Cavea (lower citizenry)—subdivided radially into wedges (cunei) by stairways (scalaria).',
    },
    howItWasBuilt: {
      es: 'Bloques de mármol blanco de ~40 cm de huella mínima por espectador descansaban sobre un lecho de hormigón tendido encima de las bóvedas radiales. El perfil cóncavo creciente (de 30° abajo hasta 37° arriba) garantizaba isóptica perfecta sin que nadie obstruyese la vista.',
      en: 'White marble seating blocks (~40 cm allotted width per spectator) rested on concrete bedding cast atop the radial vaults. The progressively steepening profile (30° → 37°) guaranteed unobstructed sightlines.',
    },
    structuralRole: {
      es: 'Reparte uniformemente la sobrecarga viva de 50.000 personas (~3.500 toneladas) sobre las bóvedas radiales inclinadas, al tiempo que su brillante superficie blanca reflejaba la luz solar hacia el interior.',
      en: 'Distributes the live load of 50,000 people (~3,500 tonnes) evenly into the raking radial vaults, while its bright white marble reflected daylight across the bowl.',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 1 y 2: La cavea materializa físicamente la pirámide social de la Roma imperial: la proximidad a la arena refleja exactamente el estatus jurídico del ciudadano.',
      en: 'HARQ 1 · Units 1–2: The cavea physically encodes Roman imperial social stratification—proximity to the arena mirrors legal rank.',
    },
  },

  porticusSumma: {
    id: 'porticusSumma',
    layer: 'porticusColonnade',
    code: 'COL-11',
    name: { es: 'Porticus in Summa Cavea (Columnata de Coronación)', en: 'Porticus in Summa Cavea (Upper Colonnade)' },
    subtitle: { es: 'Galería perimetral de 80 columnas corintias y gradas de madera', en: '80-column Corinthian perimeter gallery with wooden benches' },
    dimensions: { es: 'Cota 34,8 → 45,5 m · 80 columnas de mármol/granito + cubierta', en: 'Elevation 34.8 → 45.5 m · 80 marble/granite columns + roof' },
    material: { es: 'Columnas de mármol/cipollino con cubierta ligera de madera', en: 'Marble/cipollino columns with light timber lean-to roof' },
    whatIsIt: {
      es: 'Elegante pórtico columnado que coronaba el borde superior de la cavea rodeando toda la elipse. Bajo su techo de madera se situaban gradas de madera y zonas de pie destinadas a las clases más humildes (plebs pullata) y mujeres, además de ofrecer un mirador sombreado.',
      en: 'Crowning colonnaded gallery ringing the top rim of the cavea. Beneath its timber lean-to roof stood wooden benches and standing terraces for the poorest citizens (plebs pullata) and women, framing the interior skyline.',
    },
    howItWasBuilt: {
      es: 'Adosado a la cara interior del muro del 4.º cuerpo (ático), con columnas corintias de mármol y cubierta inclinada hacia el interior construida con cerchas de madera ligeras para no sobrecargar la coronación.',
      en: 'Built against the inner face of the 4th-tier attic wall using Corinthian columns supporting an inward-sloping timber roof to minimize dead weight at 45 m elevation.',
    },
    structuralRole: {
      es: 'Su cubierta ligera de madera servía además de plataforma de paso y trabajo para los marineros de la flota de Miseno encargados de maniobrar las cuerdas y poleas del velarium.',
      en: 'Its timber roof deck doubled as the elevated catwalk from which sailors of the Misenum fleet rigged and hauled the velarium ropes.',
    },
    etsaNote: {
      es: 'HARQ 1 · Apuntes Tema 2 (p. 7): Destacan explícitamente que el anillo superior se ejecutó en madera para aligerar peso en el coronamiento (y sufrió el gran incendio del 217 d.C., restaurado bajo Alejandro Severo).',
      en: 'HARQ 1 · Unit 2 notes: Explicitly note the timber upper gallery built to lighten the crown—later damaged in the great fire of AD 217 and restored under Severus Alexander.',
    },
  },

  arenaFloor: {
    id: 'arenaFloor',
    layer: 'arenaFloor',
    code: 'COL-12',
    name: { es: 'Arena Desmontable (Tabulatum y Harena)', en: 'Removable Arena Floor (Tabulatum & Harena)' },
    subtitle: { es: 'Entarimado de vigas de madera cubierto de arena con trampillas', en: 'Timber plank deck covered with sand & hidden trapdoors' },
    dimensions: { es: 'Elipse ≈ 85 × 53 m (≈ 3.540 m²) · Espesor tarima ≈ 0,45 m', en: 'Ellipse ≈ 85 × 53 m (≈ 3,540 m²) · Deck thickness ≈ 0.45 m' },
    material: { es: 'Vigas y tablones de roble/cedro + capa de 15 cm de arena amarilla', en: 'Oak/cedar beams and planking + 15 cm layer of combed sand' },
    whatIsIt: {
      es: 'Suelo escénico elíptico tendido sobre los muros del hipogeo. Su nombre latino harena ("arena") dio nombre a todos los recintos de espectáculos; la arena fina absorbía la sangre, evitaba resbalones y ocultaba las juntas de decenas de trampillas practicables.',
      en: 'Elliptical performance deck spanning the masonry walls of the hypogeum. Its Latin name harena ("sand") gave us the word "arena"; fine sand absorbed blood, provided traction, and concealed dozens of hinged trapdoors.',
    },
    howItWasBuilt: {
      es: 'Un robusto entramado de vigas maestras de madera apoyaba sobre los muros paralelos del hipogeo, recibiendo tablones machihembrados desmontables y compuertas articuladas (tabulatum) por las que irrumpían súbitamente fieras, gladiadores y decorados.',
      en: 'Heavy timber joists spanned the parallel hypogeum masonry walls, carrying removable tongue-and-groove planks and counterweighted hinged hatches through which beasts, gladiators, and scenery suddenly emerged.',
    },
    structuralRole: {
      es: 'En el año 80 d.C. (antes de que Domiciano construyera el hipogeo de fábrica) el entarimado podía desmontarse por completo para inundar la cuenca en batallas navales (naumaquias). Oculta la capa Arena en el visor para estudiar todo el hipogeo.',
      en: 'In AD 80 (before Domitian’s masonry hypogeum), the timber floor could be dismantled entirely to flood the basin for mock naval battles (naumachiae). Toggle off the Arena layer to inspect the full hypogeum beneath.',
    },
    etsaNote: {
      es: 'HARQ 1 · Lámina N1 nº 3: La famosa sección axonométrica docente muestra exactamente media arena colocada y media retirada para revelar la maquinaria subterránea.',
      en: 'HARQ 1 · Plate N1 #3: The classic course cutaway explicitly shows half the timber arena deck in place and half removed to expose the subterranean machinery.',
    },
  },

  hypogeum: {
    id: 'hypogeum',
    layer: 'hypogeum',
    code: 'COL-13',
    name: { es: 'Hipogeo Subterráneo (Domiciano, 81–96 d.C.)', en: 'Subterranean Hypogeum (Domitian, AD 81–96)' },
    subtitle: { es: 'Laberinto de 2 niveles y 15 corredores bajo la arena', en: '2-level subterranean labyrinth of 15 corridors beneath the arena' },
    dimensions: { es: 'Cuenca libre ≈ 76,1 × 44,1 m · Profundidad ≈ 6,0 m', en: 'Clear basin ≈ 76.1 × 44.1 m · Depth ≈ 6.0 m' },
    material: { es: 'Muros de toba volcánica, travertino y ladrillo (opus testaceum)', en: 'Volcanic tuff, travertine blocks & fired brick (opus testaceum)' },
    whatIsIt: {
      es: 'Gigantesco foso escénico de dos plantas bajo el suelo de la arena, organizado en un corredor axial central flanqueado simétricamente por corredores longitudinales y anillos elípticos perimetrales de servicio conectados por túneles subterráneos con el Ludus Magnus (cuartel de gladiadores al Este).',
      en: 'Massive two-storey backstage pit beneath the arena floor, organized into a wide central axial corridor flanked symmetrically by parallel longitudinal walls and concentric perimeter service galleries linked by tunnel to the Ludus Magnus gladiator school to the East.',
    },
    howItWasBuilt: {
      es: 'Añadido por el emperador Domiciano tras la inauguración de Tito. La disposición de sus 15 corredores permitía alojar simultáneamente jaulas de fieras, escenografías pintadas, rampas y cientos de operarios trabajando a la luz de lucernas de aceite.',
      en: 'Added by Emperor Domitian shortly after Titus’s inauguration. Its 15 corridors simultaneously housed animal cages, painted backdrops, hinged ramps, and hundreds of stagehands working by oil-lamp light.',
    },
    structuralRole: {
      es: 'Sus muros paralelos actúan como cimientos y apoyos intermedios de corta luz para el pesado entarimado de madera de la arena, a la vez que contienen el empuje del terreno y el drenaje perimetral.',
      en: 'Its closely spaced parallel walls provide short-span masonry bearings for the heavy timber arena floor while managing perimeter drainage.',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 1 (p. 9) y Levantamiento de Heinz-Jürgen Beste (DAI): El hipogeo convierte el anfiteatro en la máquina escenográfica más sofisticada del mundo antiguo.',
      en: 'HARQ 1 · Unit 1 & Heinz-Jürgen Beste survey (DAI): The hypogeum turned the amphitheatre into the most sophisticated theatrical machine of Antiquity.',
    },
  },

  hypogeumLifts: {
    id: 'hypogeumLifts',
    layer: 'hypogeum',
    code: 'COL-14',
    name: { es: 'Montacargas de Cabrestante y Rampas Escénicas', en: 'Capstan-Operated Lifts & Hinged Scenery Ramps' },
    subtitle: { es: '28 elevadores de contrapeso descifrados por H.-J. Beste', en: '28 counterweighted vertical lifts decoded by H.-J. Beste' },
    dimensions: { es: 'Carga ≈ 300 kg por jaula · Ascenso de 6 m en ≈ 7 segundos', en: 'Capacity ≈ 300 kg per cage · 6 m vertical lift in ≈ 7 seconds' },
    material: { es: 'Bastidores de madera de roble, poleas de bronce, cáñamo y plomo', en: 'Oak timber guide shafts, bronze pulleys, hemp rope & lead weights' },
    whatIsIt: {
      es: 'Sistema mecanizado de 28 cajas de elevación verticales con cabrestantes giratorios de 4 brazos distribuidos por el corredor perimetral y los pasillos internos, combinados con 32 rampas abatibles de gran formato para paisajes artificiales.',
      en: 'Mechanized system of 28 vertical elevator shafts powered by four-arm rotating capstans around the perimeter and inner corridors, paired with 32 large hinged ramps for unfolding artificial landscapes.',
    },
    howItWasBuilt: {
      es: 'Reconstruido experimentalmente por el arqueólogo e ingeniero alemán Heinz-Jürgen Beste a partir de las entalladuras en los muros de toba: 4 hombres hacían girar cada cabrestante elevando una jaula con un león o tigre directamente hasta una compuerta inclinada en la arena.',
      en: 'Decoded and experimentally reconstructed by German engineer-archaeologist Heinz-Jürgen Beste from socket cuts in the tuff walls: four operators cranked each capstan to hoist a caged lion straight up to a spring-loaded trapdoor.',
    },
    structuralRole: {
      es: 'Funcionaba como una máquina de teatro sincronizada que permitía "hacer brotar" súbitamente fieras, árboles o plataformas desde el subsuelo sin interrumpir el espectáculo.',
      en: 'Operated as a synchronized theatrical engine allowing beasts, props, and gladiators to materialize anywhere across the sand without halting the show.',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 1 (p. 9): Los apuntes citan expresamente "poleas y montacargas con los que subían las jaulas de animales directamente a la arena".',
      en: 'HARQ 1 · Unit 1: Course notes explicitly highlight the pulleys and lifts raising animal cages directly up onto the arena.',
    },
  },

  velarium: {
    id: 'velarium',
    layer: 'velarium',
    code: 'COL-15',
    name: { es: 'Velarium (Toldo Retráctil de 240 Mástiles)', en: 'Velarium (240-Mast Retractable Awning)' },
    subtitle: { es: 'Ingeniería textil naval operada por la flota de Miseno', en: 'Naval tensile rigging operated by the Misenum Imperial Fleet' },
    dimensions: { es: '240 mástiles (H ≈ 54 m) · 80 velas · Óculo central ≈ 60 × 38 m', en: '240 masts (H ≈ 54 m) · 80 canvas sails · Central eye ≈ 60 × 38 m' },
    material: { es: 'Mástiles de abeto, jarcia de cáñamo, velas de lino y bolardos (cippi)', en: 'Fir timber masts, hemp rigging, woven linen sails & stone bollards (cippi)' },
    whatIsIt: {
      es: 'Monumental cubierta textil retráctil en forma de corona elíptica suspendida sobre el graderío. Las 80 velas triangulares/trapezoidales de lino se deslizaban sobre cuerdas radiales atadas desde 240 mástiles perimetrales hasta un anillo central de cables tensados en el aire, dejando abierta la arena central.',
      en: 'Monumental retractable elliptical textile ring suspended above the seating bowl. Eighty radial linen sails slid along catenary ropes stretched from 240 perimeter timber masts to a suspended elliptical central tension ring, leaving the arena sunlit.',
    },
    howItWasBuilt: {
      es: 'Los 240 mástiles descansaban sobre las 240 ménsulas de travertino del 4.º cuerpo y atravesaban orificios tallados en la cornisa superior. Para equilibrar el vuelco hacia adentro, los marineros destacamentados desde la base naval de Miseno anclaban las retenidas en 160 bolardos de travertino (cippi) en la plaza exterior.',
      en: 'The 240 masts stood on the 4th-tier travertine corbels and passed through sockets cut into the top cornice. To balance inward tension, sailors detached from the imperial fleet at Misenum anchored guy-ropes to 160 stone bollards (cippi) ringing the outer plaza.',
    },
    structuralRole: {
      es: 'Primera gran estructura tensada de membrana de la historia (precursora directa de Frei Otto y las cubiertas textiles contemporáneas): daba sombra a la cavea y generaba efecto chimenea de ventilación natural.',
      en: 'History’s first monumental tensile membrane canopy (direct ancestor of Frei Otto and modern stadium tension roofs): shaded spectators and drove natural chimney ventilation.',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 1 y 2: Las 240 ménsulas y los orificios de la cornisa del ático conservados hoy en Roma constituyen la prueba material indiscutible de este sistema.',
      en: 'HARQ 1 · Units 1–2: The 240 projecting corbels and cornice sockets still visible in Rome provide direct physical proof of this tensile awning system.',
    },
  },

  foundationRing: {
    id: 'foundationRing',
    layer: 'foundation',
    code: 'COL-16',
    name: { es: 'Cimentación Anular Profunda (Anillo de 12 m)', en: 'Deep Annular Foundation Raft (12 m Deep)' },
    subtitle: { es: 'Losa elíptica de hormigón hidráulico sobre el lago de Nerón', en: 'Hydraulic concrete elliptical doughnut raft over Nero’s lake' },
    dimensions: { es: 'Profundidad ≈ 12,0 m · Anchura anillo ≈ 52,0 m · 4 drenajes radiales', en: 'Depth ≈ 12.0 m · Ring width ≈ 52.0 m · 4 radial drains' },
    material: { es: 'Opus caementicium hidráulico con árido pesado de travertino y ladrillo', en: 'Hydraulic opus caementicium with heavy travertine & brick aggregate' },
    whatIsIt: {
      es: 'Colosal "rosquilla" monolítica de hormigón romano enterrada bajo toda la cavea y la fachada (dejando hueco el centro para el hipogeo), construida tras drenar el estanque artificial de la Domus Aurea de Nerón.',
      en: 'Colossal monolithic elliptical "doughnut" of Roman concrete buried beneath the entire seating bowl and façade (leaving the central arena hollow for the hypogeum), poured after draining Nero’s Domus Aurea artificial lake.',
    },
    howItWasBuilt: {
      es: 'Los ingenieros excavaron una zanja anular hasta alcanzar el estrato firme de arcilla/grava, vertieron un cimiento hidráulico de cal y puzolana compactado en tongadas de 6 m, levantaron muros de contención de ladrillo y rellenaron otros 6 m con canales de desagüe radiales (Lancaster, 2005).',
      en: 'Engineers dug an annular trench to firm clay strata, compacted a 6 m hydraulic lime-pozzolana concrete base, built brick retaining walls, and cast a second 6 m lift integrating radial drainage culverts (Lancaster, 2005).',
    },
    structuralRole: {
      es: 'Reparte uniformemente las más de 250.000 toneladas de peso propio sobre un valle aluvial húmedo. Su notable diferencia de asentamiento entre la mitad Norte (suelo firme) y Sur (terreno blando) explica por qué el terremoto de 1349 colapsó precisamente el anillo exterior Sur.',
      en: 'Spreads over 250,000 tonnes of dead load across a wet alluvial valley. Differential soil stiffness between the firmer North side and softer South valley explains why the 1349 earthquake collapsed specifically the South outer ring.',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 2 (p. 7): Vespasiano eligió deliberadamente el terreno del estanque privado de Nerón como gesto político de restitución del espacio al pueblo de Roma.',
      en: 'HARQ 1 · Unit 2: Vespasian deliberately chose Nero’s private pleasure lake as a political gesture restoring imperial land to the Roman people.',
    },
  },

  valadierButtress: {
    id: 'valadierButtress',
    layer: 'buttresses',
    code: 'COL-17',
    name: { es: 'Espolones de Valadier (1826) y Stern (1806)', en: 'Valadier (1826) & Stern (1806) Buttresses' },
    subtitle: { es: 'Contrafuertes neoclásicos de ladrillo que estabilizan la ruina', en: 'Neoclassical brick buttresses stabilizing the outer ring' },
    dimensions: { es: 'Altura ≈ 48,5 m · Contrafuertes en ambos extremos del anillo Norte', en: 'Height ≈ 48.5 m · Buttresses capping both ends of the North ring' },
    material: { es: 'Fábrica de ladrillo (distinción histórica frente al travertino romano)', en: 'Brick masonry (deliberate visual distinction from Roman travertine)' },
    whatIsIt: {
      es: 'Dos célebres contrafuertes monumentales construidos en los extremos del tramo superviviente de 31 vanos de la fachada Norte para detener el desplome de los arcos rotos: el espolón diagonal macizo de Raffaele Stern (1806, extremo Este) y el espolón escalonado de arcos de Giuseppe Valadier (1826, extremo Oeste).',
      en: 'Two landmark neoclassical brick buttresses erected at both broken ends of the surviving 31-bay North outer façade to arrest collapse: Raffaele Stern’s diagonal spur (1806, East end) and Giuseppe Valadier’s stepped arcaded spur (1826, West end).',
    },
    howItWasBuilt: {
      es: 'Mientras Stern congeló literalmente las dovelas desprendidas con una cuña triangular maciza de ladrillo, Valadier prolongó la geometría de los tres órdenes en ladrillo escalonado y remató las bases y capiteles en travertino para distinguir honestamente la restauración moderna de la obra antigua.',
      en: 'While Stern froze the slipping voussoirs with a solid triangular brick wedge, Valadier extended the rhythm of the three arcaded tiers in stepped brick with travertine accents—pioneering modern honest restoration principles.',
    },
    structuralRole: {
      es: 'Actúan como grandes estribos de gravedad que absorben el empuje horizontal acumulado de los arcos del anillo exterior interrumpido, impidiendo el efecto dominó del resto de la fachada Norte. Activa el estado "Ruina Actual" arriba para verlos en su contexto exacto.',
      en: 'Serve as gravity abutments arresting the unbalanced lateral arch thrusts at the broken ends of the outer ring. Switch to "Present Ruin" above to inspect them in context.',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 1 (p. 10): Los apuntes citan explícitamente el "Espolón de Valadier" como hito fundacional de la teoría moderna de la restauración arquitectónica (Carta de Venecia).',
      en: 'HARQ 1 · Unit 1 (p. 10): Course notes specifically highlight the "Valadier Buttress" as a foundational landmark in modern architectural conservation theory.',
    },
  },

  analyticOval: {
    id: 'analyticOval',
    layer: 'analyticOval',
    code: 'COL-18',
    name: { es: 'Trazado Oval de 4 Centros y 80 Ejes', en: '4-Centre Oval Geometry & 80 Radial Axes' },
    subtitle: { es: 'Replanteo pitagórico (triángulos 3-4-5) y anchura constante', en: 'Pythagorean 3-4-5 triangulation & uniform cavea depth' },
    dimensions: { es: 'Exterior 188 × 156 m · Arena 85 × 53 m · Δ(a−b) = 16,0 m constante', en: 'Outer 188 × 156 m · Arena 85 × 53 m · Constant Δ(a−b) = 16.0 m' },
    material: { es: 'Trazado geométrico de obra con cuerdas, groma y 4 centros focales', en: 'Site layout geometry struck with cords, groma & 4 focal centres' },
    whatIsIt: {
      es: 'Sistema geométrico ovalado (policéntrico de 4 arcos de circunferencia tangentes, muy próximo a la elipse matemática) que permitió replantear en obra los 80 vanos idénticos y mantener una profundidad constante de cavea (~51,5 m) en todo el perímetro.',
      en: 'Polycentric 4-centre oval geometry (closely approximating a true ellipse) that let Roman surveyors lay out 80 uniform bays with ropes and keep the radial cavea depth constant (~51.5 m) around the entire perimeter.',
    },
    howItWasBuilt: {
      es: 'Según Mark Wilson Jones (1993), los agrimensores romanos trazaron sobre el terreno un par de triángulos pitagóricos 3-4-5 (visible en la planta ETSA) fijando 4 centros con estacas; desde ellos trazaron arcos concéntricos paralelos para la arena, los 4 anillos y la fachada exterior.',
      en: 'As Mark Wilson Jones (1993) proved, Roman surveyors pegged paired 3-4-5 Pythagorean triangles on the ground (visible in the ETSA plan) to fix four centres, striking parallel concentric arcs for the arena, rings, and outer façade.',
    },
    structuralRole: {
      es: 'La curva cerrada sin esquinas elimina puntos débiles a tracción y convierte todo el perímetro en un gran anillo resistente en compresión, optimizando a la vez la visibilidad hacia el eje menor.',
      en: 'The closed cornerless curve eliminates weak tension corners, working as a continuous closed compression shell while optimizing sightlines toward the minor axis.',
    },
    etsaNote: {
      es: 'HARQ 1 · Lámina N1 nº 3 (Planta): Observa las líneas discontinuas en cruz/triángulo dentro de la arena en la pestaña "Planos ETSA" — corresponden exactamente a este trazado de 4 centros.',
      en: 'HARQ 1 · Plate N1 #3 (Plan): Notice the dashed triangular construction lines inside the arena in the "ETSA Plans" tab—they map this exact 4-centre survey.',
    },
  },
};

export const COLOSSEUM_ELEMENT_ORDER = [
  'tuscanOrder',
  'ionicOrder',
  'corinthianOrder',
  'atticWall',
  'archLintelSystem',
  'annularVaults',
  'radialWalls',
  'vomitoria',
  'podiumImperialBox',
  'caveaSeating',
  'porticusSumma',
  'arenaFloor',
  'hypogeum',
  'hypogeumLifts',
  'velarium',
  'foundationRing',
  'valadierButtress',
  'analyticOval',
];
