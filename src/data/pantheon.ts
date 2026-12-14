import { BilingualText, PantheonElementDetail, PantheonLayerKey } from '@/types/harq';

/** Nominal model dimensions (1 unit = 1 metre). The teaching section uses
 * the conventional 43.30 m diameter. Scans distinguish the wall, column and
 * plaster surfaces and record small deformations. See Aung & Bork (2025),
 * https://doi.org/10.1007/s00004-025-00843-x, figs. 3, 18 and 20.
 */
export const PANTHEON_DIMS = {
  rotundaInnerRadius: 21.65, // ideal sphere radius
  drumWall: 6.2,             // ≈ 6.15–6.20 m wall thickness
  springing: 21.65,          // upper attic cornice = radius → inscribed sphere
  orderHeight: 12.8,         // lower Corinthian interior order + main entablature
  oculusRadius: 4.45,        // Ø ≈ 8.90 m (≈ 30 Roman feet)
  columnShaft: 11.7,         // nominal granite shaft, excluding base and capital
  columnDiameter: 1.48,
  podium: 0,                 // present-day paving at the portico threshold
  porticoFrontWidth: 34.2,
  pedimentPitchDeg: 21.8,
  foundationWidth: 7.3,
  foundationDepth: 4.5,
};

export const LAYER_ORDER: PantheonLayerKey[] = [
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

export const LAYER_LABELS: Record<PantheonLayerKey, { name: BilingualText; hint: BilingualText }> = {
  roofTiles: { name: { es: 'Tejas (tegulae e imbrices)', en: 'Tiles (tegulae & imbrices)' }, hint: { es: 'Cubierta del pórtico', en: 'Portico roof' } },
  roofBattens: { name: { es: 'Asseres y rastreles', en: 'Common rafters & battens' }, hint: { es: 'Entramado secundario', en: 'Secondary framing' } },
  roofTrusses: { name: { es: 'Cerchas y correas', en: 'Trusses & purlins' }, hint: { es: 'Armadura de cubierta', en: 'Roof trusses' } },
  porticoOrder: { name: { es: 'Pórtico corintio y frontón', en: 'Corinthian portico & pediment' }, hint: { es: '16 columnas, capiteles y arcadas', en: '16 columns, capitals and arcades' } },
  drumWalls: { name: { es: 'Tambor, machones y cimentación', en: 'Drum, piers & foundation' }, hint: { es: 'Opus testaceum y cámaras ocultas', en: 'Opus testaceum & hidden chambers' } },
  interiorOrder: { name: { es: 'Orden interior, edículos y ático', en: 'Interior order, aediculae & attic' }, hint: { es: 'Mármoles polícromos y exedras', en: 'Polychrome marbles & exedrae' } },
  relievingArches: { name: { es: 'Arcos de descarga (3 niveles)', en: 'Relieving arches (3 tiers)' }, hint: { es: 'Ladrillos bipedales estructurales', en: 'Structural bipedales arches' } },
  domeShell: { name: { es: 'Cúpula y 7 anillos escalonados', en: 'Dome & 7 step-rings' }, hint: { es: 'Hormigón graduado, plomo, óculo', en: 'Graded concrete, lead, oculus' } },
  domeCoffers: { name: { es: '140 casetones (5 × 28)', en: '140 coffers (5 × 28)' }, hint: { es: 'Cuatro rebajes, tres en la última fila', en: 'Four steps, three in the top row' } },
  floorPlan: { name: { es: 'Pavimento opus sectile y planta', en: 'Opus sectile floor & plan' }, hint: { es: 'Pórfido, giallo antico y desagües', en: 'Porphyry, giallo antico & drains' } },
  analyticSphere: { name: { es: 'Esfera inscrita Ø 43,30 m', en: 'Inscribed sphere Ø 43.30 m' }, hint: { es: 'Geometría generadora', en: 'Generative geometry' } },
};

export interface ConcreteStratum {
  band: string;
  elevation: string;
  color: string;
  aggregate: BilingualText;
  density: string;
}

/** Schematic teaching section based on Lancaster (2005). Elevations and densities are approximate. */
export const CONCRETE_STRATA: ConcreteStratum[] = [
  {
    band: 'VI',
    elevation: '38,2 – 44,35 m',
    color: '#a49b90',
    aggregate: { es: 'Toba volcánica ligera y piedra pómez (pumex)', en: 'Light volcanic tuff & pumice (pumex)' },
    density: '≈ 1.350 kg/m³',
  },
  {
    band: 'V',
    elevation: '30,8 – 38,2 m',
    color: '#86786b',
    aggregate: { es: 'Ladrillo y toba amarilla en la zona de los anillos', en: 'Brick and yellow tuff in the stepped zone' },
    density: '≈ 1.600 kg/m³',
  },
  {
    band: 'IV',
    elevation: '21,7 – 30,8 m',
    color: '#7c5c4e',
    aggregate: { es: 'Ladrillo machacado en los riñones', en: 'Crushed brick at the haunches' },
    density: '≈ 1.750 kg/m³',
  },
  {
    band: 'III',
    elevation: '12,8 – 21,7 m',
    color: '#6c5a4f',
    aggregate: { es: 'Toba y ladrillo (registro del ático)', en: 'Tuff & brick (attic drum register)' },
    density: '≈ 1.850 kg/m³',
  },
  {
    band: 'II',
    elevation: '0,0 – 12,8 m',
    color: '#5f554c',
    aggregate: { es: 'Travertino y toba (8 machones portantes)', en: 'Travertine & tuff (8 load-bearing piers)' },
    density: '≈ 2.050 kg/m³',
  },
  {
    band: 'I',
    elevation: '-4,5 – 0,0 m',
    color: '#4e4841',
    aggregate: { es: 'Travertino denso (anillo de cimentación 7,3 × 4,5 m)', en: 'Dense travertine (7.3 × 4.5 m ring foundation)' },
    density: '≈ 2.200 kg/m³',
  },
];

export const PANTHEON_ELEMENTS: Record<string, PantheonElementDetail> = {
  tiles: {
    id: 'tiles',
    layer: 'roofTiles',
    code: 'C-01',
    name: { es: 'Tejas planas y cobijas', en: 'Pan and cover tiles' },
    subtitle: { es: 'Cubierta a dos aguas del pórtico', en: 'Portico gable roof' },
    dimensions: { es: 'Pendiente ≈ 21,8° · faldón ≈ 19 m', en: 'Pitch ≈ 21.8° · slope length ≈ 19 m' },
    material: { es: 'Terracota sobre rastreles de madera', en: 'Terracotta on timber battens' },
    whatIsIt: {
      es: 'En cada faldón, las piezas planas recogen la lluvia. Las cobijas curvas protegen las juntas longitudinales y otra hilada cubre la cumbrera.',
      en: 'Flat tiles on each slope collect rainwater. Curved tiles cover the longitudinal joints and a separate row caps the ridge.',
    },
    howItWasBuilt: {
      es: 'Las hiladas se solapan desde el alero hacia la cumbrera. El modelo representa 32 hiladas por faldón.',
      en: 'Successive rows overlap from eaves to ridge. The model shows 32 rows per slope.',
    },
    structuralRole: {
      es: 'Piel estanca que transmite peso propio y viento a rastreles → asseres → correas → cerchas → entablamento.',
      en: 'Watertight skin transferring dead and wind loads to battens → rafters → purlins → trusses → entablature.',
    },
    etsaNote: { es: 'Oculta las tejas para seguir la dirección de los cabios y rastreles bajo los dos faldones.', en: 'Hide the tiles to trace the rafters and battens beneath both slopes.' },
  },
  battens: {
    id: 'battens',
    layer: 'roofBattens',
    code: 'C-02',
    name: { es: 'Asseres y rastreles', en: 'Asseres (common rafters) & battens' },
    subtitle: { es: 'Subestructura secundaria de cubierta', en: 'Secondary roof framing' },
    dimensions: { es: 'Modelo · cabios cada 0,70 m · rastreles cada 0,59 m', en: 'Model · rafters at 0.70 m · battens at 0.59 m' },
    material: { es: 'Madera y fijaciones metálicas', en: 'Timber and metal fasteners' },
    whatIsIt: {
      es: 'Los asseres son pares secundarios dispuestos según la línea de máxima pendiente sobre las correas; los rastreles forman la retícula horizontal sobre la que engarzan las tejas.',
      en: 'Asseres are secondary rafters running down the slope over the purlins; battens form the horizontal grid engaging the tiles.',
    },
    howItWasBuilt: {
      es: 'Los cabios se apoyan en las correas. La separación de los rastreles depende de la longitud útil de la teja una vez descontado el solape.',
      en: 'The rafters bear on purlins. The length of tile exposed below the overlap determines the spacing of the battens.',
    },
    structuralRole: {
      es: 'Distribuyen uniformemente la carga de cobertura hacia las correas longitudinales y las cerchas principales.',
      en: 'Uniformly distribute roof loads to the longitudinal purlins and primary trusses.',
    },
    etsaNote: {
      es: 'Desde la vista superior se distinguen los cabios perpendiculares a la cumbrera y los rastreles paralelos a ella.',
      en: 'In the overhead view, the rafters run across the ridge line and the battens run parallel to it.',
    },
  },
  trusses: {
    id: 'trusses',
    layer: 'roofTrusses',
    code: 'C-03',
    name: { es: 'Cerchas del pórtico (armadura)', en: 'Portico trusses' },
    subtitle: { es: 'Tirante, pares, pendolón, tornapuntas y correas', en: 'Tie beam, rafters, king post, struts & purlins' },
    dimensions: { es: 'Tres naves en una anchura total de 34,20 m', en: 'Three aisles across an overall width of 34.20 m' },
    material: { es: 'Cerchas de madera vistas · armadura antigua de bronce', en: 'Exposed timber trusses · ancient bronze roof frame' },
    whatIsIt: {
      es: 'Dos arcadas longitudinales dividen el pórtico en tres naves. En cada tramo, el tirante une los extremos inferiores de los pares para limitar su separación.',
      en: 'Two longitudinal arcades divide the portico into three aisles. A tie beam joins the feet of each pair of rafters to restrain their outward spread.',
    },
    howItWasBuilt: {
      es: 'Los dibujos renacentistas documentan la armadura antigua de bronce remachado. En el siglo XVII, durante el pontificado de Urbano VIII, se retiró el bronce y se colocó una armadura de madera.',
      en: 'Renaissance drawings record the riveted bronze frame. During the pontificate of Urban VIII in the seventeenth century, builders removed the bronze and installed a timber roof frame.',
    },
    structuralRole: {
      es: 'Las correas descargan en las cerchas. Las arcadas interiores y el entablamento perimetral conducen las cargas a las columnas y pilastras.',
      en: 'The purlins bear on the trusses. The inner arcades and outer entablature carry the loads down to the columns and pilasters.',
    },
    etsaNote: {
      es: 'Mira hacia arriba desde el vano central para comparar la cercha elevada de la nave principal con las laterales.',
      en: 'Look up from the central opening to compare the raised central truss with those above the side aisles.',
    },
  },
  columns: {
    id: 'columns',
    layer: 'porticoOrder',
    code: 'P-01',
    name: { es: '16 columnas monolíticas con éntasis', en: '16 monolithic columns with entasis' },
    subtitle: { es: 'Ocho columnas en el frente y dos filas interiores de cuatro', en: 'Eight front columns and two inner rows of four' },
    dimensions: { es: 'Fuste nominal 11,70 m · Ø típico de 1,48 a 1,29 m', en: 'Nominal shaft 11.70 m · typical Ø from 1.48 to 1.29 m' },
    material: { es: 'Granito gris de Mons Claudianus y granito rosa de Asuán (Egipto)', en: 'Grey Mons Claudianus & pink Aswan granite (Egypt)' },
    whatIsIt: {
      es: 'Ocho columnas forman el frente del pórtico. La nave central conduce a la puerta de bronce y las laterales terminan en grandes hornacinas.',
      en: 'Eight columns span the front of the portico. The central aisle leads to the bronze doors and the side aisles end in large niches.',
    },
    howItWasBuilt: {
      es: 'Cada fuste se talló en un bloque de granito egipcio. El gris predomina en la fachada y el rosa en las filas interiores. Las sustituciones históricas alteraron esa distribución.',
      en: 'Each shaft was cut from a single block of Egyptian granite. Grey predominates at the front and pink in the inner rows. Historical replacements altered this distribution.',
    },
    structuralRole: {
      es: 'Los fustes trabajan principalmente a compresión bajo el peso del entablamento de mármol y la cubierta.',
      en: 'The shafts work mainly in compression beneath the marble entablature and roof.',
    },
    etsaNote: {
      es: 'Compara el diámetro de los fustes en la base y bajo el capitel. El modelo incorpora las variaciones de los perfiles estudiados por Graßhoff y Berndt.',
      en: 'Compare shaft diameters at the base and below each capital. The model incorporates variations from the profiles studied by Graßhoff and Berndt.',
    },
  },
  capitals: {
    id: 'capitals',
    layer: 'porticoOrder',
    code: 'P-02',
    name: { es: 'Capiteles corintios y basas áticas', en: 'Corinthian capitals & Attic bases' },
    subtitle: { es: 'Doble corona de acanto, volutas y ábaco cóncavo', en: 'Double acanthus crown, volutes & concave abacus' },
    dimensions: { es: 'Capitel 1,85 m · basa ática 0,65 m', en: 'Capital 1.85 m · Attic base 0.65 m' },
    material: { es: 'Mármol blanco tallado', en: 'Carved white marble' },
    whatIsIt: {
      es: 'Dos coronas de hojas de acanto envuelven el cálato. Las volutas sostienen las esquinas del ábaco y un florón marca el centro de cada cara. La basa ática combina plinto, toros y escocia.',
      en: 'Two rows of acanthus leaves wrap around the bell. Volutes support the corners of the abacus, with a flower centred on each face. The Attic base combines a plinth, torus mouldings and a scotia.',
    },
    howItWasBuilt: {
      es: 'Los tallistas vaciaron la piedra entre los lóbulos de las hojas para dar profundidad al relieve. La luz oblicua hace legibles esos cortes desde la plaza.',
      en: 'Carvers cut into the stone between leaf lobes to give depth to the relief. Raking light makes the cuts legible from the square.',
    },
    structuralRole: {
      es: 'Transición geométrica y tensional entre la sección circular del fuste y el apoyo prismático del arquitrabe.',
      en: 'Geometric and load-bearing transition from the circular shaft to the rectangular architrave.',
    },
    etsaNote: {
      es: 'Ver vista «Detalle Pórtico» para inspeccionar de cerca la morfología del orden corintio.',
      en: 'Switch to “Portico Detail” camera to closely inspect the Corinthian order morphology.',
    },
  },
  entablature: {
    id: 'entablature',
    layer: 'porticoOrder',
    code: 'P-03',
    name: { es: 'Entablamento e inscripción epigráfica', en: 'Entablature & epigraphic inscription' },
    subtitle: { es: 'M·AGRIPPA·L·F·COS·TERTIVM·FECIT + inscripción severiana', en: 'M·AGRIPPA·L·F·COS·TERTIVM·FECIT + Severan inscription' },
    dimensions: { es: 'Altura 2,95 m · arquitrabe tripartito, friso y cornisa', en: 'Height 2.95 m · 3-fascia architrave, frieze & cornice' },
    material: { es: 'Mármol con letras modernas de bronce', en: 'Marble with modern bronze lettering' },
    whatIsIt: {
      es: 'El friso menciona a Marco Agripa y su tercer consulado, en el año 27 a. C. Una inscripción menor en el arquitrabe recuerda la restauración de Septimio Severo y Caracalla en el año 202.',
      en: 'The frieze names Marcus Agrippa and his third consulship in 27 BCE. A smaller inscription on the architrave records the restoration by Septimius Severus and Caracalla in 202 CE.',
    },
    howItWasBuilt: {
      es: 'Las letras antiguas se perdieron. Las de bronce que hoy se leen en el friso reproducen la dedicatoria a partir de las huellas conservadas en la piedra.',
      en: 'The ancient letters disappeared. The bronze letters visible today reproduce the dedication using the surviving impressions in the stone.',
    },
    structuralRole: {
      es: 'El entablamento enlaza las columnas del perímetro y recibe los extremos de la cubierta del pórtico.',
      en: 'The entablature ties the perimeter columns together and supports the outer edges of the portico roof.',
    },
    etsaNote: {
      es: 'El nombre de Agripa remite al primer Panteón. La rotonda actual corresponde a la reconstrucción de comienzos del siglo II d. C.',
      en: 'Agrippa’s name recalls the first Pantheon. The present rotunda dates to the early second-century rebuilding.',
    },
  },
  pediment: {
    id: 'pediment',
    layer: 'porticoOrder',
    code: 'P-04',
    name: { es: 'Frontón triangular y segundo frontón', en: 'Triangular pediment & upper ghost pediment' },
    subtitle: { es: 'Huellas de anclaje en el tímpano de mármol', en: 'Fixing holes in the marble tympanum' },
    dimensions: { es: 'Pórtico de 34,20 m · subida ≈ 7,1 m · pendiente ≈ 21,8°', en: 'Portico width 34.20 m · rise ≈ 7.1 m · pitch ≈ 21.8°' },
    material: { es: 'Mármol pentélico con cornisa de modillones', en: 'Pentelic marble with modillion raking cornice' },
    whatIsIt: {
      es: 'La cornisa inclinada enmarca el tímpano de la fachada. Detrás se distingue un segundo perfil triangular, más alto, en el cuerpo intermedio.',
      en: 'A raking cornice frames the front tympanum. A second, higher triangular outline is visible on the intermediate block behind it.',
    },
    howItWasBuilt: {
      es: 'Los sillares conservan orificios para fijaciones metálicas. La composición de la decoración perdida sigue siendo objeto de debate.',
      en: 'Holes for metal fixings survive in the marble blocks. The design of the lost decoration remains debated.',
    },
    structuralRole: { es: 'Cierra el hastial norte de la armadura de cubierta del pórtico.', en: 'Closes the north gable of the portico roof structure.' },
    etsaNote: {
      es: 'Mark Wilson Jones relaciona los dos frontones con un posible cambio de altura de las columnas durante el proyecto.',
      en: 'Mark Wilson Jones associates the two pediments with a possible change in the planned column height.',
    },
  },
  block: {
    id: 'block',
    layer: 'drumWalls',
    code: 'M-01',
    name: { es: 'Cuerpo intermedio, hornacinas y portal de bronce', en: 'Intermediate block, niches & bronze portal' },
    subtitle: { es: 'Articulación entre prisma ortogonal y cilindro', en: 'Transition from orthogonal prism to cylinder' },
    dimensions: { es: 'Ancho 34,20 m · puerta de bronce de 7,53 × 4,45 m', en: 'Width 34.20 m · bronze doorway 7.53 × 4.45 m' },
    material: { es: 'Opus testaceum, aplacado de mármol y bronce antiguo', en: 'Opus testaceum, marble revetment & ancient bronze' },
    whatIsIt: {
      es: 'El cuerpo intermedio une el pórtico rectangular con la rotonda. Dos grandes hornacinas flanquean el paso central, cerrado por dos hojas de bronce y una reja superior.',
      en: 'The intermediate block joins the rectangular portico to the rotunda. Large niches flank the central passage, with two bronze door leaves and a grille above.',
    },
    howItWasBuilt: {
      es: 'La fábrica de ladrillo y hormigón prolonga el tambor hacia el norte. Las hojas de bronce giran sobre pivotes verticales.',
      en: 'Brick-faced concrete extends the drum northward. The bronze leaves turn on vertical pivots.',
    },
    structuralRole: { es: 'Actúa como gran contrafuerte norte del tambor circular.', en: 'Acts as a massive northern buttress for the cylindrical drum.' },
    etsaNote: {
      es: 'El modelo toma como cota cero el pavimento del umbral actual. La escalinata del pórtico antiguo quedó bajo el nivel de la plaza.',
      en: 'The model takes the present threshold as its zero level. The ancient portico steps now lie beneath the square.',
    },
  },
  drum: {
    id: 'drum',
    layer: 'drumWalls',
    code: 'M-02',
    name: { es: 'Tambor vaciado, 8 machones y cámaras ocultas', en: 'Hollowed drum, 8 piers & hidden chambers' },
    subtitle: { es: 'Tres registros exteriores y una cimentación anular', en: 'Three exterior tiers and a ring foundation' },
    dimensions: { es: 'Modelo · Ø 43,30 / 55,70 m · cornisa superior a 30,80 m', en: 'Model · Ø 43.30 / 55.70 m · upper cornice at 30.80 m' },
    material: { es: 'Opus caementicium graduado con paramento opus testaceum', en: 'Graded opus caementicium with opus testaceum facing' },
    whatIsIt: {
      es: 'Siete exedras y la entrada delimitan ocho machones. En el espesor de los muros se abren cámaras a distintas alturas. El modelo simplifica sus contornos y representa las dos series inferiores en planta.',
      en: 'Seven exedrae and the entrance define eight piers. Chambers occupy the wall at several heights. The model simplifies their outlines and represents the two lower sets in plan.',
    },
    howItWasBuilt: {
      es: 'Sobre el cimiento anular, de unos 7,30 m de ancho, las caras de ladrillo contienen el núcleo de hormigón. El espesor nominal del muro es de 6,20 m.',
      en: 'Brick faces enclose the concrete core above a ring foundation about 7.30 m wide. The nominal wall thickness is 6.20 m.',
    },
    structuralRole: {
      es: 'Los machones transmiten las cargas de la cúpula al cimiento. Las cámaras reducen la masa de la fábrica y los arcos salvan sus huecos.',
      en: 'The piers transfer dome loads to the foundation. The chambers reduce masonry weight and arches span their openings.',
    },
    etsaNote: {
      es: 'En sección, compara el arranque de la cúpula a 21,65 m con la cornisa exterior a 30,80 m. El tambor oculta casi nueve metros del perfil interior.',
      en: 'In section, compare the dome springing at 21.65 m with the outer cornice at 30.80 m. The drum conceals about nine metres of the inner profile.',
    },
  },
  arches: {
    id: 'arches',
    layer: 'relievingArches',
    code: 'M-03',
    name: { es: 'Arcos de descarga en 3 niveles', en: '3-Tier brick relieving arches' },
    subtitle: { es: 'Red estructural de ladrillos bipedales embebida en el muro', en: 'Structural network of bipedales brick arches inside the wall' },
    dimensions: { es: 'Luz de los arcos mayores ≈ 11,80 m · bipedales de ≈ 59 cm', en: 'Major arch span ≈ 11.80 m · bipedales ≈ 59 cm' },
    material: { es: 'Arcos de una, dos o tres roscas de ladrillo cocido', en: 'One, two or three rings of fired brick' },
    whatIsIt: {
      es: 'Los arcos mayores se alinean con las exedras y los menores con las cámaras de los machones. La dirección del aparejo permite distinguir los arcos incluso donde el paramento es continuo.',
      en: 'Large arches align with the exedrae and smaller ones with the pier chambers. The direction of the brickwork reveals arches even in apparently solid wall surfaces.',
    },
    howItWasBuilt: {
      es: 'El ladrillo se colocaba en roscas sobre cimbras de madera. Los arcos mayores del segundo registro reúnen dos roscas de bipedales y otra de piezas menores.',
      en: 'Builders laid rings of bricks on timber centring. Large arches in the second tier combine two rings of bipedales with one of smaller bricks.',
    },
    structuralRole: {
      es: 'Los arcos ayudan a desviar parte de la carga hacia los machones. Su profundidad dentro del hormigón se representa de forma esquemática.',
      en: 'The arches help divert loads to the piers. Their depth within the concrete is shown schematically.',
    },
    etsaNote: {
      es: 'Activa «Solo arcos» y gira el modelo para comparar las luces y el número de roscas de los tres registros.',
      en: 'Isolate the arches and rotate the model to compare spans and brick rings across the three tiers.',
    },
  },
  niches: {
    id: 'niches',
    layer: 'interiorOrder',
    code: 'I-01',
    name: { es: 'Siete exedras y columnas in antis', en: 'Seven exedrae and columns in antis' },
    subtitle: { es: 'Ábside sur, dos exedras semicirculares y cuatro diagonales', en: 'South apse, two semicircular exedrae and four diagonal bays' },
    dimensions: { es: 'Profundidad 3,55 – 4,55 m · orden interior 12,80 m', en: 'Depth 3.55 – 4.55 m · interior order 12.80 m' },
    material: { es: 'Columnas acanaladas de giallo antico y pavonazzetto', en: 'Fluted giallo antico & pavonazzetto marble columns' },
    whatIsIt: {
      es: 'Dos columnas corintias acanaladas enmarcan cada una de las seis capillas laterales. El arco del ábside sur se eleva por encima del entablamento.',
      en: 'Two fluted Corinthian columns frame each of the six side chapels. The arch of the south apse rises above the entablature.',
    },
    howItWasBuilt: {
      es: 'Las exedras se integran en el tambor de hormigón y reciben revestimientos de mármol policromo. En el ábside, una bóveda de horno cubre la planta semicircular.',
      en: 'The exedrae form part of the concrete drum and carry coloured marble veneers. A half-dome covers the semicircular apse.',
    },
    structuralRole: {
      es: 'Reducen drásticamente el volumen de hormigón mientras las parejas de columnas transmiten el peso del entablamento interior.',
      en: 'Drastically cut concrete dead-weight while the paired columns carry the interior entablature across the openings.',
    },
    etsaNote: {
      es: 'Contrasta cómo el entablamento interior pasa continuo sobre las 6 exedras laterales, pero se interrumpe en el eje Norte–Sur (entrada y ábside).',
      en: 'Notice how the interior entablature runs continuously across the 6 side exedrae, yet breaks cleanly on the North–South entrance/apse axis.',
    },
  },
  aediculae: {
    id: 'aediculae',
    layer: 'interiorOrder',
    code: 'I-02',
    name: { es: 'Ocho edículos con frontones triangulares y curvos', en: 'Eight aediculae with triangular and curved pediments' },
    subtitle: { es: 'Adosados a los 8 machones entre exedras', en: 'Mounted on the 8 piers between exedrae' },
    dimensions: { es: 'Altura ≈ 9 m · pedestal, columnas y frontón', en: 'Height ≈ 9 m · pedestal, columns and pediment' },
    material: { es: 'Fustes de pórfido rojo y giallo antico · mármol blanco', en: 'Red porphyry & giallo antico shafts · white marble' },
    whatIsIt: {
      es: 'Los edículos enmarcan pinturas y esculturas. Los frontones triangulares flanquean la entrada y el ábside, y los curvos se agrupan junto a las exedras laterales semicirculares.',
      en: 'The aediculae frame paintings and sculptures. Triangular pediments flank the entrance and apse, while curved ones stand beside the semicircular side exedrae.',
    },
    howItWasBuilt: {
      es: 'Pedestales revestidos de pórfido sostienen pares de columnas exentas con capiteles corintios y entablamento moldurado, enmarcando nichos aplacados.',
      en: 'Porphyry-paneled pedestals carry paired freestanding Corinthian columns and molded entablatures framing marble-revetted niches.',
    },
    structuralRole: {
      es: 'Los pequeños órdenes de columnas y frontones dan una referencia de escala a quien recorre la rotonda.',
      en: 'These smaller orders of columns and pediments give visitors a sense of the scale of the rotunda.',
    },
    etsaNote: {
      es: 'Busca la Virgen de la Roca sobre la tumba de Rafael. Las figuras y las pinturas del modelo son interpretaciones de las obras conservadas.',
      en: 'Look for the Madonna del Sasso above Raphael’s tomb. The figures and paintings in this model are interpretations of the surviving works.',
    },
  },
  attic: {
    id: 'attic',
    layer: 'interiorOrder',
    code: 'I-03',
    name: { es: 'Ático de la rotonda', en: 'Rotunda attic' },
    subtitle: { es: 'Restitución adrianea y reforma de Paolo Posi', en: 'Hadrianic reconstruction and Paolo Posi’s remodelling' },
    dimensions: { es: 'Altura 8,85 m · 14 huecos, seis abiertos y ocho ciegos', en: 'Height 8.85 m · 14 bays, six open and eight blind' },
    material: { es: 'Mármoles y celosías en la restitución · estuco pintado en la reforma', en: 'Marbles and grilles in the reconstruction · painted stucco in the remodelling' },
    whatIsIt: {
      es: 'Entre las dos cornisas interiores, el modelo distingue seis huecos abiertos hacia las cámaras sobre las exedras laterales y ocho ciegos sobre los machones.',
      en: 'Between the two inner cornices, the model distinguishes six openings into the chambers above the side exedrae and eight blind bays over the piers.',
    },
    howItWasBuilt: {
      es: 'Paolo Posi proyectó en 1757 un nuevo ático con recuadros de estuco pintado. En la década de 1930, Alberto Terenzio restituyó parcialmente la decoración antigua.',
      en: 'In 1757 Paolo Posi designed a new attic with painted stucco panels. In the 1930s Alberto Terenzio reconstructed part of the ancient decoration.',
    },
    structuralRole: {
      es: 'El revestimiento oculta la segunda serie de arcos de descarga. La cornisa superior señala el arranque de la cúpula.',
      en: 'The wall finish conceals the second tier of relieving arches. The upper cornice marks the springing of the dome.',
    },
    etsaNote: {
      es: 'Alterna las dos versiones del ático. Las dos celosías junto al altar mayor en la vista actual ayudan a reconocer la restitución parcial.',
      en: 'Switch between the attic versions. The two grilles beside the high altar in the present-day view identify the partial reconstruction.',
    },
  },
  dome: {
    id: 'dome',
    layer: 'domeShell',
    code: 'D-01',
    name: { es: 'Cúpula de hormigón graduado', en: 'Graded-aggregate concrete dome' },
    subtitle: { es: 'Intradós esférico y cubierta de plomo', en: 'Spherical intrados and lead roof' },
    dimensions: { es: 'Modelo · luz 43,30 m · espesor de ≈ 6,2 a ≈ 1,5 m', en: 'Model · span 43.30 m · thickness from ≈ 6.2 to ≈ 1.5 m' },
    material: { es: 'Opus caementicium (ladrillo → toba → piedra pómez) + plomo', en: 'Opus caementicium (brick → tuff → pumice) + lead' },
    whatIsIt: {
      es: 'La cara interior sigue una superficie casi hemisférica de hormigón sin armadura metálica. Por fuera solo asoma la parte superior, cubierta con láminas de plomo de juntas engatilladas.',
      en: 'The interior follows a nearly hemispherical surface of unreinforced concrete. Only the upper cap is exposed outside, clad in standing-seam lead sheets.',
    },
    howItWasBuilt: {
      es: 'La fábrica pierde espesor hacia el óculo. El empleo de áridos ligeros, entre ellos la piedra pómez, reduce el peso de las zonas altas. La disposición exacta de las cimbras sigue en estudio.',
      en: 'The shell becomes thinner towards the oculus. Lightweight aggregates, including pumice, reduce weight near the crown. The precise arrangement of the centring remains under study.',
    },
    structuralRole: {
      es: 'La cúpula transmite esfuerzos de compresión a lo largo de los meridianos. Los empujes cerca del arranque quedan contenidos por el tambor y los anillos exteriores.',
      en: 'Compression runs along the meridians. The drum and exterior rings help resist outward thrust near the springing.',
    },
    etsaNote: {
      es: 'La sección representa el cambio de áridos mediante seis bandas. Sus límites y densidades son aproximaciones didácticas.',
      en: 'The section uses six bands to illustrate changes in aggregate. The boundaries and densities are teaching approximations.',
    },
  },
  steps: {
    id: 'steps',
    layer: 'domeShell',
    code: 'D-02',
    name: { es: 'Siete anillos escalonados', en: 'Seven exterior step-rings' },
    subtitle: { es: 'Sobrecarga estabilizadora sobre los riñones', en: 'Stabilizing surcharge over the haunches' },
    dimensions: { es: 'Reconstrucción entre las cotas 30,80 y 36,40 m', en: 'Reconstructed between levels 30.80 and 36.40 m' },
    material: { es: 'Hormigón revestido de fábrica y losas', en: 'Concrete with masonry facing and slab coverings' },
    whatIsIt: {
      es: 'Siete anillos concéntricos reducen progresivamente el diámetro sobre la terraza del tambor. El primero es más alto y ancho que los seis restantes.',
      en: 'Seven concentric rings step inward above the drum terrace. The first is higher and broader than the remaining six.',
    },
    howItWasBuilt: {
      es: 'En el modelo, cada grada tiene una cara vertical de fábrica y una superficie superior con ligera pendiente hacia fuera para evacuar la lluvia.',
      en: 'Each modelled terrace has a vertical masonry face and a gently sloping upper surface to shed rainwater outward.',
    },
    structuralRole: {
      es: 'Su masa contribuye a contener el empuje lateral de la cúpula. El efecto preciso de la sobrecarga depende de cómo se modele la fábrica.',
      en: 'Their mass helps resist the lateral thrust of the dome. The precise effect of this extra weight depends on how the masonry is modelled.',
    },
    etsaNote: {
      es: 'Compara el perfil escalonado exterior con el arco del intradós en la sección axial.',
      en: 'Compare the stepped exterior profile with the curve of the intrados in axial section.',
    },
  },
  oculus: {
    id: 'oculus',
    layer: 'domeShell',
    code: 'D-03',
    name: { es: 'Óculo cenital y anillo de bronce', en: 'Zenithal oculus & bronze ring' },
    subtitle: { es: 'Entrada de luz y lluvia en la parte más alta de la cúpula', en: 'Daylight and rain enter through the crown' },
    dimensions: { es: 'Modelo · luz Ø 8,90 m · arranque del collar Ø 9,27 m', en: 'Model · clear Ø 8.90 m · collar base Ø 9.27 m' },
    material: { es: 'Anillo de ladrillo y cornisa de bronce', en: 'Brick ring and bronze cornice' },
    whatIsIt: {
      es: 'La abertura cenital es la principal fuente de luz natural de la rotonda. El sol proyecta una mancha luminosa que se desplaza por la cúpula, el ático y el suelo.',
      en: 'The oculus is the main source of daylight in the rotunda. Direct sunlight casts a bright patch that travels across the dome, attic and floor.',
    },
    howItWasBuilt: {
      es: 'Un anillo de ladrillo remata el borde de la cúpula. Su cornisa conserva placas de bronce antiguas. El modelo distingue el arranque del collar y el borde libre de la moldura.',
      en: 'A brick ring finishes the edge of the dome. Its cornice retains ancient bronze plates. The model distinguishes the base of the collar from the clear opening at its lip.',
    },
    structuralRole: {
      es: 'El anillo refuerza el borde de la abertura y distribuye esfuerzos alrededor del óculo.',
      en: 'The ring stiffens the edge of the opening and distributes forces around the oculus.',
    },
    etsaNote: {
      es: 'Mueve el control de luz desde el interior para observar una simulación del recorrido solar a distintas horas.',
      en: 'In the interior view, adjust the light control to simulate the path of the sun at different hours.',
    },
  },
  coffers: {
    id: 'coffers',
    layer: 'domeCoffers',
    code: 'D-04',
    name: { es: '140 casetones en cinco filas de 28', en: '140 coffers in five rows of 28' },
    subtitle: { es: 'Cuatro rebajes en las primeras filas y tres en la superior', en: 'Four steps in the lower rows and three in the top row' },
    dimensions: { es: 'Profundidad de referencia por fila · 67, 65, 61, 54 y 48 cm', en: 'Reference depth by row · 67, 65, 61, 54 and 48 cm' },
    material: { es: 'Hormigón encofrado con revestimiento de estuco', en: 'Formwork-cast concrete finished with stucco' },
    whatIsIt: {
      es: 'Los casetones se estrechan hacia el óculo. La anchura inferior media pasa de 3,88 a 2,38 m y la altura de 4,08 a 2,39 m. Entre filas quedan bandas de unos 84 cm.',
      en: 'Coffers narrow towards the oculus. Mean lower width decreases from 3.88 to 2.38 m and height from 4.08 to 2.39 m. Bands about 84 cm wide separate the rows.',
    },
    howItWasBuilt: {
      es: 'Los moldes escalonados dejaban fondos casi planos. La cara inferior de cada rebaje se inclina para que sus aristas puedan verse desde el centro del pavimento.',
      en: 'Stepped moulds formed nearly flat back panels. The lower reveal of each step slopes to keep its edges visible from the centre of the floor.',
    },
    structuralRole: {
      es: 'Los huecos reducen el volumen de hormigón y articulan visualmente la curvatura del intradós.',
      en: 'The recesses reduce the volume of concrete and make the curvature of the intrados easier to read.',
    },
    etsaNote: {
      es: 'El modelo repite las medidas de referencia del cuadrante nordeste publicadas por Aliberti y Alonso-Rodríguez en 2017, tablas 2 y 3. En el edificio hay variaciones entre sectores.',
      en: 'The model repeats reference dimensions from the north-east quadrant published by Aliberti and Alonso-Rodríguez in 2017, tables 2 and 3. Individual sectors of the building vary.',
    },
  },
  floor: {
    id: 'floor',
    layer: 'floorPlan',
    code: 'F-01',
    name: { es: 'Pavimento opus sectile y drenajes', en: 'Opus sectile pavement & drains' },
    subtitle: { es: 'Cuadrados y discos de mármoles imperiales', en: 'Imperial marble squares and roundels' },
    dimensions: { es: 'Panel ≈ 3 m · paso ≈ 3,94 m · 22 desagües', en: 'Panel ≈ 3 m · pitch ≈ 3.94 m · 22 drains' },
    material: { es: 'Pórfido rojo, granito gris, giallo antico y pavonazzetto', en: 'Red porphyry, grey granite, giallo antico & pavonazzetto' },
    whatIsIt: {
      es: 'Franjas claras separan paneles de unos tres metros de lado. Los discos de granito gris y pórfido rojo se alternan con cuadrados de mármol dentro de una retícula de paso mayor.',
      en: 'Light bands separate panels roughly three metres square. Grey granite and red porphyry discs alternate with marble squares on a wider grid.',
    },
    howItWasBuilt: {
      es: 'Las piezas de piedra cortadas a medida se asientan sobre mortero. El modelo representa 22 orificios de drenaje, con una distribución y pendientes interpretadas.',
      en: 'Cut stone pieces are bedded in mortar. The model shows 22 drainage holes, with an interpretive arrangement and floor gradients.',
    },
    structuralRole: { es: 'Los cambios de nivel conducen el agua que entra por el óculo hacia los desagües.', en: 'Changes in floor level direct rainwater from the oculus towards the drains.' },
    etsaNote: {
      es: 'En planta, compara la distancia entre centros de dos paneles vecinos con la anchura del cuadrado de color. La diferencia corresponde a las bandas claras.',
      en: 'In plan, compare the spacing between adjacent panel centres with the width of a coloured square. The difference is the width of the light bands.',
    },
  },
  sphere: {
    id: 'sphere',
    layer: 'analyticSphere',
    code: 'G-01',
    name: { es: 'Esfera inscrita (Ø 43,30 m)', en: 'Inscribed sphere (Ø 43.30 m)' },
    subtitle: { es: 'Esquema de proporciones de la rotonda', en: 'Proportional diagram of the rotunda' },
    dimensions: { es: 'Convención docente · diámetro y altura ideal de 43,30 m', en: 'Teaching convention · ideal diameter and height of 43.30 m' },
    material: { es: 'Geometría auxiliar de análisis', en: 'Analytical reference geometry' },
    whatIsIt: {
      es: 'La esfera de referencia se centra a 21,65 m sobre el plano del suelo. Su ecuador coincide con el arranque de la cúpula y su polo superior prolonga la curva por encima del vacío del óculo.',
      en: 'The reference sphere is centred 21.65 m above the floor datum. Its equator follows the dome springing and its upper pole extends the curve across the open oculus.',
    },
    howItWasBuilt: {
      es: 'El esquema prolonga el perfil del intradós hasta formar una esfera. Los levantamientos registran pequeñas deformaciones y diámetros distintos según la superficie medida.',
      en: 'The diagram extends the curve of the intrados to form a sphere. Surveys record slight deformations and different diameters depending on the surface measured.',
    },
    structuralRole: {
      es: 'Permite comparar el radio de la cúpula con la altura del tambor interior y reconocer la proporción entre cilindro y hemisferio.',
      en: 'The sphere lets you compare the radius of the dome with the inner drum height and examine the proportions of the cylinder and hemisphere.',
    },
    etsaNote: {
      es: 'Activa la esfera en sección y localiza su centro a la altura de la cornisa superior del ático.',
      en: 'Show the sphere in section and locate its centre at the height of the upper attic cornice.',
    },
  },
};

export const PANTHEON_ELEMENT_ORDER: string[] = [
  'tiles',
  'battens',
  'trusses',
  'columns',
  'capitals',
  'entablature',
  'pediment',
  'block',
  'drum',
  'arches',
  'niches',
  'aediculae',
  'attic',
  'dome',
  'steps',
  'oculus',
  'coffers',
  'floor',
  'sphere',
];
