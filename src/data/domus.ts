import {
  BilingualText,
  DomusElementDetail,
  DomusLayerKey,
  DomusTypologyMode,
  VitruvianAtriumType,
} from '@/types/harq';

export const DOMUS_LAYER_ORDER: DomusLayerKey[] = [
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

export const DOMUS_LAYER_LABELS: Record<
  DomusLayerKey,
  { name: BilingualText; short: BilingualText }
> = {
  roofTiles: {
    name: { es: 'Tejas Cerámicas (Tegulae e Imbrices)', en: 'Terracotta Roof Tiles (Tegulae & Imbrices)' },
    short: { es: 'Tejas', en: 'Tiles' },
  },
  roofTimber: {
    name: { es: 'Carpintería de Cubierta (Trabes y Cerchas)', en: 'Timber Roof Framing (Trabes & Rafters)' },
    short: { es: 'Carpintería', en: 'Timber' },
  },
  upperFloor: {
    name: { es: 'Planta Alta (Cenacula · Opus Craticium)', en: 'Upper Floor (Cenacula · Opus Craticium)' },
    short: { es: 'Planta Alta', en: 'Upper Floor' },
  },
  masonryWalls: {
    name: { es: 'Muros Portantes (Opus Reticulatum/Incertum)', en: 'Load-Bearing Walls (Opus Reticulatum)' },
    short: { es: 'Muros', en: 'Walls' },
  },
  frescoFloors: {
    name: { es: 'Frescos Pompeyanos y Mosaicos (Tessellatum)', en: 'Pompeian Frescoes & Mosaics (Tessellatum)' },
    short: { es: 'Frescos/Suelos', en: 'Frescoes' },
  },
  columnsOrders: {
    name: { es: 'Columnatas (Atrio y Peristilo Estucado)', en: 'Colonnades (Atrium & Stuccoed Peristyle)' },
    short: { es: 'Columnas', en: 'Columns' },
  },
  furnitureLife: {
    name: { es: 'Mobiliario y Uso (Triclinium, Lararium, Tabernae)', en: 'Furniture & Use (Triclinium, Lararium, Tabernae)' },
    short: { es: 'Mobiliario', en: 'Furniture' },
  },
  waterCistern: {
    name: { es: 'Ciclo del Agua (Impluvium, Puteal y Cisterna)', en: 'Water Cycle (Impluvium, Puteal & Cistern)' },
    short: { es: 'Cisterna', en: 'Cistern' },
  },
  gardenStreet: {
    name: { es: 'Viridarium (Jardín) y Calzada Romana (Via)', en: 'Viridarium (Garden) & Roman Street (Via)' },
    short: { es: 'Jardín/Calle', en: 'Garden/Via' },
  },
  analyticAxis: {
    name: { es: 'Eje Axial Visual y Gradiente Social', en: 'Visual Axis & Public–Private Gradient' },
    short: { es: 'Eje Axial', en: 'Axial Vista' },
  },
};

export const VITRUVIAN_ATRIA_INFO: Record<
  VitruvianAtriumType,
  { label: BilingualText; structure: BilingualText; note: BilingualText }
> = {
  tuscanicum: {
    label: { es: 'Toscano', en: 'Tuscan' },
    structure: { es: '2 vigas maestras (trabes) sin columnas · cubierta hacia el centro', en: '2 cantilevered cross-beams (trabes), no columns · inward pitch' },
    note: { es: 'El más frecuente en Pompeya (Casa del Poeta Trágico, Vettii, Fauno). Espacio diáfano sin obstáculos visuales.', en: 'Most common in Pompeii (Tragic Poet, Vettii, Faun). Unobstructed visual hall.' },
  },
  tetrastylum: {
    label: { es: 'Tetrástilo', en: 'Tetrastyle' },
    structure: { es: '4 columnas en las esquinas del impluvium descargando las trabes', en: '4 corner columns around the impluvium supporting main beams' },
    note: { es: 'Vitruvio (VI.3.1): aporta seguridad y rigidez al reducir la luz libre de las vigas maestras de madera.', en: 'Vitruvius (VI.3.1): adds structural safety by shortening the span of heavy timber cross-beams.' },
  },
  corinthium: {
    label: { es: 'Corintio', en: 'Corinthian' },
    structure: { es: 'Columnata perimetral completa (12 columnas) y gran compluvium', en: 'Full perimeter colonnade (12 columns) & enlarged compluvium' },
    note: { es: 'Versión monumental helenizada para grandes casas patricias (ej. Casa de Epidio Rufo en Pompeya).', en: 'Monumental Hellenized version for grand patrician residences (e.g. House of Epidius Rufus).' },
  },
  displuviatum: {
    label: { es: 'Displuviado', en: 'Displuviate' },
    structure: { es: 'Pendiente invertida hacia el exterior · evacuación por canalones', en: 'Inverted outward-sloping roof · drained via exterior gutters' },
    note: { es: 'Vitruvio destaca su mayor entrada de luz a los comedores de invierno, pero advierte de humedades en los muros.', en: 'Vitruvius praises brighter winter dining light, yet warns of chronic wall leaks.' },
  },
  testudinatum: {
    label: { es: 'Testudinado', en: 'Testudinate' },
    structure: { es: 'Cubierta cerrada a 4 aguas sin compluvium · permite planta superior', en: 'Fully closed hipped roof with no compluvium · enables upper rooms' },
    note: { es: 'Usado en solares pequeños o climas fríos donde interesaba aprovechar toda la superficie de la planta alta.', en: 'Used on compact plots or colder climates to maximize habitable upper-storey floor area.' },
  },
};

export const DOMUS_TYPOLOGY_INFO: Record<
  DomusTypologyMode,
  { label: BilingualText; period: string; summary: BilingualText }
> = {
  italic: {
    label: { es: 'Itálica Antigua', en: 'Early Italic' },
    period: 's. IV – II a.C.',
    summary: {
      es: 'Núcleo etrusco-itálico original: fauces → atrium → tablinum → hortus (huerto familiar sin peristilo columnado).',
      en: 'Original Etruscan-Italic core: fauces → atrium → tablinum → rear hortus (no colonnaded peristyle).',
    },
  },
  hellenistic: {
    label: { es: 'Helenística (Pompeya)', en: 'Hellenistic (Pompeii)' },
    period: 's. II a.C. – 79 d.C.',
    summary: {
      es: 'Arquetipo canónico de HARQ 1 (lámina Roth / Casa del Poeta Trágico): une el atrio itálico con el peristilo griego y triclinium.',
      en: 'Canonical HARQ 1 archetype (Roth plate / House of the Tragic Poet): fuses the Italic atrium with the Greek peristyle & triclinium.',
    },
  },
  upperFloor: {
    label: { es: 'Con Planta Alta (Cenacula)', en: 'Upper Storey (Cenacula)' },
    period: 's. I a.C. – I d.C.',
    summary: {
      es: 'Densificación urbana (Pompeya/Herculano): añade cenacula superiores en opus craticium y balcón (maenianum) sobre las tabernae.',
      en: 'Urban densification (Pompeii/Herculaneum): adds timber-framed opus craticium upper cenacula & street balcony over tabernae.',
    },
  },
};

export const POMPEIAN_STYLES = [
  {
    num: 'I',
    years: '200 – 80 a.C.',
    name: { es: 'Estilo de Incrustación', en: 'Incrustation (Masonry) Style' },
    detail: { es: 'Estuco en relieve policromado imitando grandes sillares de mármoles nobles (Casa del Fauno).', en: 'Molded polychrome stucco imitating ashlar marble blocks (House of the Faun).' },
    swatch: '#9e8c78',
  },
  {
    num: 'II',
    years: '80 – 20 a.C.',
    name: { es: 'Estilo Arquitectónico', en: 'Architectural Illusion Style' },
    detail: { es: 'Perspectivas fingidas en trompe-l’œil que rompen visualmente el muro con columnas, paisajes y pórticos (Villa de los Misterios).', en: 'Trompe-l’œil perspectives dissolving solid walls into painted colonnades and vistas.' },
    swatch: '#7c2e28',
  },
  {
    num: 'III',
    years: '20 a.C. – 45 d.C.',
    name: { es: 'Estilo Ornamental', en: 'Ornamental Style' },
    detail: { es: 'Retorno al muro plano elegante: fondos monocromos negros/rojos divididos por finísimos candelabros y pequeños cuadros centrales.', en: 'Flat refined walls: monochrome black/red panels divided by delicate candelabra and pinakes.' },
    swatch: '#262426',
  },
  {
    num: 'IV',
    years: '45 – 79 d.C.',
    name: { es: 'Estilo Ilusionista (Pompeya 79 d.C.)', en: 'Intricate / Illusionist Style (AD 79)' },
    detail: { es: 'Síntesis escenográfica de los estilos II y III: rojo pompeyano (cinabrio), zócalo negro, vanos arquitectónicos fingidos y escenas mitológicas (Vettii, Poeta Trágico).', en: 'Theatrical synthesis of Styles II & III: Pompeian cinnabar red, black dado, architectural vistas & myths.' },
    swatch: '#8f2920',
  },
];

export const DOMUS_ELEMENTS: Record<string, DomusElementDetail> = {
  faucesVestibulum: {
    id: 'faucesVestibulum',
    layer: 'frescoFloors',
    code: 'DOM-01',
    name: { es: 'Vestibulum, Ianua y Fauces (Cave Canem)', en: 'Vestibulum, Ianua & Fauces (Cave Canem)' },
    subtitle: { es: 'Umbral axial que inaugura la perspectiva telescópica', en: 'Axial threshold launching the telescopic sightline' },
    dimensions: { es: 'Anchura 2,50 m · Profundidad 4,40 m · Puerta doble de 3,2 m', en: 'Width 2.50 m · Depth 4.40 m · 3.2 m double timber door' },
    material: { es: 'Umbral de travertino, hojas de madera tachonada y mosaico tessellatum', en: 'Travertine threshold, bronze-studded oak doors & tessellatum mosaic' },
    whatIsIt: {
      es: 'Acceso principal desde la calzada romana (via): un pequeño receso exterior (vestibulum) precede a la puerta de doble hoja (ianua) y al estrecho pasillo interior (fauces) decorado en su suelo con mosaicos de bienvenida o advertencia como el célebre "CAVE CANEM" de la Casa del Poeta Trágico.',
      en: 'Main entrance from the Roman street (via): a recessed vestibule leads through heavy double doors (ianua) into a narrow corridor (fauces), famously paved with black-and-white warning mosaics like "CAVE CANEM" in the House of the Tragic Poet.',
    },
    howItWasBuilt: {
      es: 'Las puertas giraban sobre quicios de bronce empotrados en el umbral monolítico de piedra. El estrechamiento deliberado de las fauces comprimía al visitante antes de desembocar súbitamente en el espacio alto y luminoso del atrium.',
      en: 'Doors pivoted on bronze sockets set into monolithic stone thresholds. The deliberately narrow corridor compressed visitors visually before releasing them into the tall, skylit atrium.',
    },
    structuralRole: {
      es: 'Controla la transición térmica, acústica y social entre la calle ruidosa y la casa introvertida; desde su umbral se alinea la visual recta atravesando impluvium, tablinum y peristilo.',
      en: 'Regulates thermal, acoustic, and social transition from noisy street to introverted sanctuary, aligning the uninterrupted gaze through impluvium, tablinum, and peristyle.',
    },
    etsaNote: {
      es: 'HARQ 1 · Arq. Clásica II (p. 7): «Desde la puerta de la calle [fauces] se accedía al vestibulum, de ahí a un patio interior... creando un eje longitudinal que atraviesa toda la vivienda».',
      en: 'HARQ 1 · Classical Arch. II (p. 7): Highlights the symmetrical longitudinal axis beginning directly at the fauces threshold.',
    },
  },

  tabernae: {
    id: 'tabernae',
    layer: 'furnitureLife',
    code: 'DOM-02',
    name: { es: 'Tabernae Comerciales (Fachada Urbana)', en: 'Street-Front Tabernae (Commercial Shops)' },
    subtitle: { es: 'Locales de alquiler integrados en la crujía de fachada', en: 'Rental shops & thermopolium embedded in street facade' },
    dimensions: { es: '2 locales de ≈ 5,4 × 4,1 m · Mostrador de fábrica en L', en: '2 shops ≈ 5.4 × 4.1 m · L-shaped masonry service counter' },
    material: { es: 'Muro en opus reticulatum, mostrador estucado, dolia de terracota y cierres de madera', en: 'Opus reticulatum walls, stuccoed counter, terracotta dolia & wood shutters' },
    whatIsIt: {
      es: 'Tiendas y talleres independientes abiertos directamente a la acera romana a ambos lados de las fauces (como un thermopolium de comida caliente con tinajas dolia empotradas o un comercio artesanal), propiedad del dominus y alquilados a libertos o mercaderes.',
      en: 'Independent shops opening straight onto the sidewalk flanking the fauces (such as a hot-food thermopolium with sunken terracotta dolia or craft shop), owned by the dominus and leased out.',
    },
    howItWasBuilt: {
      es: 'Sus amplios vanos a calle se cerraban de noche deslizando tablones verticales de madera encajados en una ranura tallada en el umbral de piedra; a menudo incorporaban un altillo de madera (pergula) donde dormía el tendero.',
      en: 'Wide street openings closed at night with sliding vertical wooden shutters seated in a grooved stone sill, often with a timber mezzanine loft (pergula) for the shopkeeper.',
    },
    structuralRole: {
      es: 'Funcionan como colchón acústico y fachada comercial activa hacia la calle, permitiendo que el núcleo noble de la domus permanezca cerrado e introvertido sin ventanas bajas a la vía pública.',
      en: 'Act as an acoustic buffer and active commercial street frontage, allowing the noble core of the domus to turn inward with almost blank lower exterior walls.',
    },
    etsaNote: {
      es: 'HARQ 1 · Urbanismo romano: Explica la convivencia funcional entre vivienda patricia y actividad comercial en una misma parcela urbana (a diferencia de la separación moderna).',
      en: 'HARQ 1 · Roman urbanism: Illustrates mixed-use integration of patrician dwelling and street commerce within a single urban plot.',
    },
  },

  atriumHall: {
    id: 'atriumHall',
    layer: 'frescoFloors',
    code: 'DOM-03',
    name: { es: 'Atrium (Cavum Aedium · Corazón Público)', en: 'Atrium (Cavum Aedium · Public Heart)' },
    subtitle: { es: 'Gran vestíbulo central de recepción y distribución (proporción 3:2)', en: 'Grand central reception & distribution hall (3:2 ratio)' },
    dimensions: { es: 'Planta 7,2 × 10,0 m · Altura libre 5,40 m bajo trabes', en: 'Plan 7.2 × 10.0 m · 5.40 m clear height to cross-beams' },
    material: { es: 'Mosaico bícromo opus tessellatum y frescos pompeyanos de IV Estilo', en: 'Black-and-white opus tessellatum mosaic & Fourth-Style frescoes' },
    whatIsIt: {
      es: 'Salón principal y centro representativo donde el pater familias recibía cada mañana a sus clientes durante la salutatio. Articula en torno a sí los cubicula, las alae y el tablinum, recibiendo toda su iluminación y ventilación desde el techo.',
      en: 'Principal reception hall where the pater familias greeted clients during the morning salutatio. Surrounding rooms open directly onto it, drawing all daylight and ventilation from above.',
    },
    howItWasBuilt: {
      es: 'Trazado siguiendo las proporciones canónicas de Vitruvio (Libro VI, cap. 3: relación 3:2 o 5:3, con altura bajo vigas igual a 3/4 de la longitud). Usa los botones superiores de Vitruvio para transformar en vivo sus 5 sistemas estructurales de cubierta y columnas.',
      en: 'Laid out to Vitruvius’s Book VI.3 harmonic ratios (3:2 or 5:3, height beneath beams 3/4 of length). Use the top Vitruvius bar to transform its 5 structural roof & column types live.',
    },
    structuralRole: {
      es: 'Actúa como pulmón bioclimático: el agua del impluvium refresca el aire entrante por evaporación mientras el aire cálido asciende y escapa por el compluvium (efecto chimenea natural).',
      en: 'Operates as a passive bioclimatic engine: water in the impluvium cools incoming air by evaporation while warm air vents out through the compluvium.',
    },
    etsaNote: {
      es: 'HARQ 1 · Clave tipológica: El atrio es la herencia arquitectónica propiamente etrusco-itálica de la casa romana, anterior a la adopción del peristilo helenístico.',
      en: 'HARQ 1 · Typological key: The atrium represents the authentic Etruscan-Italic lineage of Roman housing, predating the Greek peristyle.',
    },
  },

  compluviumRoof: {
    id: 'compluviumRoof',
    layer: 'roofTimber',
    code: 'DOM-04',
    name: { es: 'Compluvium y Carpintería de Cubierta (5 Tipos de Vitruvio)', en: 'Compluvium & Roof Framing (5 Vitruvian Types)' },
    subtitle: { es: 'Vigas maestras (trabes), limahoyas (colliquiae) y tejas tegulae', en: 'Cross-beams (trabes), valley rafters (colliquiae) & tegulae' },
    dimensions: { es: 'Abertura luz ≈ 3,1 × 3,6 m (≈ 1/3 ancho) · Pendiente 18°', en: 'Opening ≈ 3.1 × 3.6 m (≈ 1/3 width) · 18° pitch' },
    material: { es: 'Vigas de abeto/cedro, rastreles y tejas cerámicas tegulae + imbrices', en: 'Fir/cedar heavy beams, battens & terracotta tegulae + imbrices' },
    whatIsIt: {
      es: 'Abertura rectangular central en la cubierta del atrio cuyos cuatro faldones inclinados hacia adentro (en los tipos toscano, tetrástilo y corintio) recogen el agua de lluvia y dirigen un haz cenital de luz hacia el centro de la vivienda.',
      en: 'Central rectangular roof opening whose four inward-sloping planes (in Tuscan, Tetrastyle, and Corinthian types) channel rainwater down into the impluvium while pouring zenithal daylight into the hall.',
    },
    howItWasBuilt: {
      es: 'En el atrio toscano, dos potentes vigas maestras (trabes) de 7,6 m salvan toda la luz de muro a muro recibiendo dos vigas longitudinales (interpensiva) y limahoyas diagonales (colliquiae); sobre ellas se clavan los pares y las tejas planas (tegulae) con cobijas semicilíndricas (imbrices) rematadas en gárgolas de terracota.',
      en: 'In the Tuscan atrium, two heavy cross-beams (trabes) span wall-to-wall carrying longitudinal ties (interpensiva) and corner valleys (colliquiae), topped by rafters and flat tegulae / curved imbrices tiles.',
    },
    structuralRole: {
      es: 'Define los 5 tipos de atrio clasificados por Vitruvio según si las trabes van exentas (Toscano), sobre 4 columnas (Tetrástilo), sobre columnata (Corintio), con pendiente invertida hacia fuera (Displuviado) o totalmente cerradas (Testudinado).',
      en: 'Defines Vitruvius’s five atrium classes depending on whether beams span free (Tuscan), rest on 4 columns (Tetrastyle) or a colonnade (Corinthian), pitch outward (Displuviate), or close completely (Testudinate).',
    },
    etsaNote: {
      es: 'HARQ 1 · Prueba interactiva: Oculta la capa "Tejas Cerámicas" y alterna los 5 tipos de Atrio en la barra superior para ver exactamente cómo trabaja la carpintería de madera en cada variante.',
      en: 'HARQ 1 · Interactive tip: Hide "Terracotta Roof Tiles" and cycle all 5 Atrium buttons above to inspect the real timber mechanics of each Vitruvian type.',
    },
  },

  impluviumCistern: {
    id: 'impluviumCistern',
    layer: 'waterCistern',
    code: 'DOM-05',
    name: { es: 'Impluvium, Puteal y Cisterna Subterránea', en: 'Impluvium, Puteal & Vaulted Cistern' },
    subtitle: { es: 'Sistema autónomo de captación y almacenamiento pluvial', en: 'Self-sufficient domestic rainwater harvesting & storage' },
    dimensions: { es: 'Estanque 3,1 × 3,6 × 0,24 m · Cisterna abovedada 4,6 × 3,2 × 2,6 m', en: 'Pool 3.1 × 3.6 × 0.24 m · Vaulted cistern 4.6 × 3.2 × 2.6 m' },
    material: { es: 'Brocal de mármol blanco, mortero hidráulico opus signinum y ladrillo', en: 'Carrara marble curb, waterproof opus signinum & brick vault' },
    whatIsIt: {
      es: 'Estanque rectangular somero excavado en el pavimento del atrio exactamente bajo el compluvium para recoger el agua de lluvia, conectado mediante un sumidero filtrado a una gran cisterna subterránea abovedada desde la cual se extraía agua fresca por un brocal de pozo (puteal).',
      en: 'Shallow rectangular marble-rimmed basin sunk into the atrium floor directly beneath the compluvium, draining through a settling filter into a vaulted underground cistern tapped via a fluted marble wellhead (puteal).',
    },
    howItWasBuilt: {
      es: 'Tanto el fondo del estanque como las paredes de la cisterna subterránea se revestían con opus signinum (mortero de cal con polvo y fragmentos de cerámica machacada, cocciopesto), logrando una estanqueidad perfecta durante siglos.',
      en: 'Both basin and subterranean barrel-vaulted cistern were lined with waterproof opus signinum (lime mortar blended with crushed terracotta / cocciopesto), sealing the water cleanly for centuries.',
    },
    structuralRole: {
      es: 'Garantizaba el abastecimiento hídrico autónomo incluso antes de la llegada de los acueductos públicos a Pompeya y actuaba como espejo reflejante que multiplicaba la luz natural en el atrio.',
      en: 'Guaranteed household water autonomy even prior to municipal aqueducts, while its reflective surface bounced sky light up onto the painted walls.',
    },
    etsaNote: {
      es: 'HARQ 1 · Activa "Sección" o mueve el "Despiece Constructivo" para observar la cisterna abovedada subterránea y el conducto vertical del puteal debajo del impluvium.',
      en: 'HARQ 1 · Click "Section" or drag "Exploded Assembly" to inspect the barrel-vaulted cistern and puteal shaft directly beneath the impluvium.',
    },
  },

  larariumArca: {
    id: 'larariumArca',
    layer: 'furnitureLife',
    code: 'DOM-06',
    name: { es: 'Lararium (Altar Doméstico) y Arca Fuerte', en: 'Lararium (Household Shrine) & Strongbox (Arca)' },
    subtitle: { es: 'Culto familiar a los Lares y ostentación patrimonial', en: 'Domestic cult of the Lares & display of household wealth' },
    dimensions: { es: 'Edículo lararium ≈ 1,3 × 2,4 m · Arca ≈ 1,1 × 0,75 m', en: 'Lararium aedicula ≈ 1.3 × 2.4 m · Arca ≈ 1.1 × 0.75 m' },
    material: { es: 'Estuco moldurado, columnas en miniatura, madera y herrajes de bronce', en: 'Molded stucco, miniature columns, oak & bronze-studded ironwork' },
    whatIsIt: {
      es: 'El lararium es un templete doméstico (aedicula con podio, dos columnillas y frontón triangular) donde la familia ofrecía incienso y libaciones diarias a los Lares (espíritus protectores del hogar) y al Genius del pater familias. Cerca solía exhibirse el arca (caja de caudales tachonada en bronce).',
      en: 'The lararium is a miniature temple shrine (podium, twin colonnettes, triangular pediment) where the household made daily offerings to the Lares and family Genius. Nearby stood the bronze-clad arca (strongbox).',
    },
    howItWasBuilt: {
      es: 'Adosado a un ángulo visible del atrio (como en la Casa de los Vettii o Menandro), ejecutado en fábrica de ladrillo revestida de fino estuco blanco y rojo con hornacina pintada al fresco.',
      en: 'Built against a prominent atrium wall (as in the Houses of the Vettii and Menander) in brick clad in crisp painted stucco with a frescoed cult niche.',
    },
    structuralRole: {
      es: 'Ancla la dimensión religiosa y jurídica de la familia romana en el propio umbral público de la casa.',
      en: 'Anchors Roman religious identity and family prestige visibly within the house’s public reception hall.',
    },
    etsaNote: {
      es: 'HARQ 1 · Vida cotidiana en Pompeya: La arquitectura doméstica romana integraba vivienda, despacho político, comercio y templo familiar en un solo organismo.',
      en: 'HARQ 1 · Pompeian life: Roman domestic space fused home, political office, commerce, and family shrine into one unified organism.',
    },
  },

  alaeCubicula: {
    id: 'alaeCubicula',
    layer: 'frescoFloors',
    code: 'DOM-07',
    name: { es: 'Alae (Alas Simétricas) y Cubicula (Dormitorios)', en: 'Alae (Open Wings) & Cubicula (Bedrooms)' },
    subtitle: { es: 'Crujías laterales flanqueando el atrio con frescos pompeyanos', en: 'Lateral bays flanking the atrium with Pompeian frescoes' },
    dimensions: { es: 'Cubicula ≈ 3,3 × 3,2 m · Alae abiertas ≈ 3,3 × 3,4 m', en: 'Cubicula ≈ 3.3 × 3.2 m · Open alae ≈ 3.3 × 3.4 m' },
    material: { es: 'Muros pintados al fresco (IV Estilo), pavimentos de mosaico y lechos de madera', en: 'Fourth-Style painted fresco walls, mosaic floors & timber beds (lecti)' },
    whatIsIt: {
      es: 'A ambos lados del atrio se abren los cubicula (dormitorios íntimos o gabinetes multifunción con nicho de cama y poca abertura para conservar temperatura) y, junto al fondo del atrio, las dos alae: espacios completamente abiertos a modo de ensanchamiento lateral donde se exhibían los retratos de los antepasados (imagines maiorum).',
      en: 'Flanking the atrium lie intimate cubicula (bedrooms/private chambers with recessed timber beds) and, toward the rear corners, two wide open bays called alae used to display ancestral portraits (imagines maiorum).',
    },
    howItWasBuilt: {
      es: 'Vitruvio (VI.3.4) regula la anchura de las alae entre 1/3 y 1/5 de la longitud del atrio. Sus muros interiores se recubrían con varias capas de mortero de cal y polvo de mármol (tectorium) pintadas al fresco en tonos ocre, negro y rojo cinabrio.',
      en: 'Vitruvius (VI.3.4) proportions alae at 1/3 to 1/5 of atrium length. Interior walls received multi-coat lime-marble plaster (tectorium) painted in fresco.',
    },
    structuralRole: {
      es: 'Las crujías laterales de menor altura (4,0 m frente a los 5,4 m del atrio) arriostran lateralmente los muros altos del atrio y recogen las aguas de las cubiertas perimetrales.',
      en: 'The lower side bays (4.0 m vs. 5.4 m atrium walls) laterally brace the tall atrium walls while framing clean secondary roof pitches.',
    },
    etsaNote: {
      es: 'HARQ 1 · Observa la simetría estricta de las crujías laterales en la vista "Planta 2D" y las pinturas de los cuatro estilos pompeyanos en la pestaña "Vivienda Romana".',
      en: 'HARQ 1 · Inspect the strict bilateral symmetry in "2D Plan" and the Four Pompeian Painting Styles in the "Roman Housing" tab.',
    },
  },

  tablinum: {
    id: 'tablinum',
    layer: 'masonryWalls',
    code: 'DOM-08',
    name: { es: 'Tablinum (Despacho Axial del Pater Familias)', en: 'Tablinum (Master’s Axial Study & Reception)' },
    subtitle: { es: 'Charnela ceremonial entre el mundo público y el privado', en: 'Ceremonial hinge linking public atrium and private peristyle' },
    dimensions: { es: 'Anchura 4,80 m (2/3 del atrio) · Altura libre 5,20 m', en: 'Width 4.80 m (2/3 atrium width) · Clear height 5.20 m' },
    material: { es: 'Pilastras corintias estucadas, frescos rojos/negros y mesa cartibulum', en: 'Stuccoed Corinthian pilasters, red/black frescoes & marble cartibulum' },
    whatIsIt: {
      es: 'Estancia más jerárquica de la domus, situada exactamente en el eje de simetría frente a las fauces. Servía de archivo familiar (tabulae), despacho político y sala de representación del dominus; carece de muros cerrados delante y detrás, cerrándose únicamente con cortinajes o celosías plegables de madera.',
      en: 'Most prestigious chamber of the domus, placed squarely on axis facing the fauces. Served as family archive (tabulae) and political study; left wide open front and back (screened only by curtains or folding wooden partitions).',
    },
    howItWasBuilt: {
      es: 'Su volumen sobresale ligeramente en altura respecto al atrio y al peristilo (tal como refleja la sección oficial de HARQ 1 en Arq. Clásica II p. 6), permitiendo claraboyas altas y un marco arquitectónico teatral con grandes pilastras angulares.',
      en: 'Its roof rises prominently above both atrium and peristyle (exactly as drawn in the ETSA HARQ 1 section on p. 6), creating a theatrical framed threshold.',
    },
    structuralRole: {
      es: 'Es la rótula espacial de la casa: separa el bloque itálico público (atrio) del bloque helenístico privado (peristilo) mientras preserva la continuidad absoluta del eje visual.',
      en: 'Acts as the spatial hinge bridging the public Italic front block and private Hellenistic rear block while preserving the uninterrupted axial vista.',
    },
    etsaNote: {
      es: 'HARQ 1 · Pulsa el botón "Eje Axial" arriba para experimentar la perspectiva exacta que veía un cliente desde la calle hacia el dominus sentado en el tablinum con el jardín luminoso detrás.',
      en: 'HARQ 1 · Click "Axial Vista" above to experience the exact framing a visitor saw from the street looking past the dominus toward the sunlit garden.',
    },
  },

  andronCulina: {
    id: 'andronCulina',
    layer: 'furnitureLife',
    code: 'DOM-09',
    name: { es: 'Andron (Pasillo de Servicio), Culina y Latrina', en: 'Andron (Service Passage), Culina & Latrina' },
    subtitle: { es: 'Circulación doméstica segregada y núcleo de cocina', en: 'Segregated domestic service route & masonry kitchen hearth' },
    dimensions: { es: 'Andron ancho 1,20 m · Culina 3,5 × 3,8 m con hogar elevado', en: 'Andron width 1.20 m · Culina 3.5 × 3.8 m with raised hearth' },
    material: { es: 'Mampostería de ladrillo/toba, losa cerámica de hogar y ánforas', en: 'Brick/tuff masonry, ceramic hearth deck & terracotta amphorae' },
    whatIsIt: {
      es: 'El andron es el corredor discreto junto al tablinum que permitía a esclavos y familia pasar del atrio al peristilo sin cruzar el despacho del dominus. Junto a él se agrupa la culina (cocina con poyete de obra para cocinar con brasas de carbón y leñero abovedado debajo) y la latrina para compartir desagüe.',
      en: 'The andron is the discreet corridor alongside the tablinum letting slaves and family move between atrium and peristyle without crossing the master’s study. Adjacent sits the culina (raised masonry charcoal hearth with vaulted wood niche) paired with the latrina to share drainage.',
    },
    howItWasBuilt: {
      es: 'La cocina se ubicaba en una esquina secundaria con tiro de ventilación para evacuar humos; carecía de pintura fina, revocándose con cal simple sobre opus incertum.',
      en: 'Tucked in a secondary corner with smoke venting; finished in plain limewash over opus incertum rather than costly frescoes.',
    },
    structuralRole: {
      es: 'Demuestra el temprano principio funcionalista romano de separar circulaciones nobles (eje central) de circulaciones de servicio (crujía lateral).',
      en: 'Demonstrates early Roman functional planning separating ceremonial axial circulation from lateral service corridors.',
    },
    etsaNote: {
      es: 'HARQ 1 · Compara la riqueza ornamental del eje central (fauces-atrio-tablinum-peristilo) frente a la austeridad utilitaria de la zona de servicio.',
      en: 'HARQ 1 · Contrast the ornate central ceremonial spine against the austere utilitarian service quarters.',
    },
  },

  peristylium: {
    id: 'peristylium',
    layer: 'columnsOrders',
    code: 'DOM-10',
    name: { es: 'Peristylium (Patio Columnado Helenístico)', en: 'Peristylium (Hellenistic Colonnaded Courtyard)' },
    subtitle: { es: 'Influencia griega del s. II a.C. · 14 columnas estucadas', en: '2nd c. BC Greek influence · 14 painted stucco columns' },
    dimensions: { es: 'Patio 14,4 × 9,6 m · Columnas H = 3,25 m · 4 pórticos cubiertos', en: 'Court 14.4 × 9.6 m · Columns H = 3.25 m · 4 covered porticoes' },
    material: { es: 'Toba/ladrillo revestido de estuco (1/3 rojo pompeyano + 2/3 blanco estriado)', en: 'Tuff/brick coated in stucco (lower 1/3 Pompeian red + upper 2/3 fluted white)' },
    whatIsIt: {
      es: 'Gran patio ajardinado porticado en sus cuatro lados, incorporado a la domus itálica a partir del siglo II a.C. tras el contacto cultural con el mundo helenístico. Constituía el núcleo íntimo, fresco y prestigioso reservado a la familia y sus invitados de confianza.',
      en: 'Large four-sided colonnaded garden courtyard added to the Italic domus from the 2nd century BC under Hellenistic Greek influence—serving as the intimate, shaded private realm for family and honoured guests.',
    },
    howItWasBuilt: {
      es: 'En Pompeya las columnas se ejecutaban con tambores de toba o ladrillos sectoriales revestidos con estuco de polvo de mármol: el tercio inferior liso se pintaba en rojo pompeyano (más resistente a golpes y humedad del jardín) y los dos tercios superiores se estriaban en blanco brillante.',
      en: 'Pompeian columns were built of tufa drums or shaped brick clad in marble-dust stucco: the smooth lower third was painted Pompeian red to resist garden splashes and wear, while the upper two-thirds carried crisp white fluting.',
    },
    structuralRole: {
      es: 'Sus cuatro pórticos perimetrales de cubierta inclinada hacia el jardín generan galerías sombreadas de paseo (ambulationes) que protegen del sol mediterráneo las estancias del fondo.',
      en: 'Its four inward-sloping porticoes create shaded perimeter walkways (ambulationes) shielding rear reception rooms from harsh summer sun.',
    },
    etsaNote: {
      es: 'HARQ 1 · Arq. Clásica II (p. 7): «Sólo las familias más acomodadas podían tener a continuación un patio columnario a cielo abierto... por influencia helenística». Alterna "Itálica Antigua" y "Helenística" arriba para ver exactamente esta evolución.',
      en: 'HARQ 1 · Classical Arch. II (p. 7): Toggle between "Early Italic" and "Hellenistic" above to witness this exact historical expansion in 3D.',
    },
  },

  viridarium: {
    id: 'viridarium',
    layer: 'gardenStreet',
    code: 'DOM-11',
    name: { es: 'Viridarium y Euripus (Jardín Doméstico y Estanque)', en: 'Viridarium & Euripus (Formal Garden & Pool)' },
    subtitle: { es: 'Naturaleza domesticada, parterres geométricos y fuente', en: 'Formal geometric parterres, Mediterranean shrubs & marble pool' },
    dimensions: { es: 'Jardín 7,6 × 6,0 m · Estanque central 2,8 × 1,8 m', en: 'Garden 7.6 × 6.0 m · Central marble pool 2.8 × 1.8 m' },
    material: { es: 'Murete pluteus de mármol, tierra vegetal, cipreses, laureles y fuente', en: 'Marble pluteus curb, planted parterres, cypress/laurel & marble fountain' },
    whatIsIt: {
      es: 'Transformación ornamental del antiguo huerto productivo itálico (hortus) en un jardín geométrico de placer (viridarium) con senderos de grava, setos recortados, laureles, cipreses, un murete perimetral (pluteus) y un estanque central con surtidor (euripus).',
      en: 'Ornamental evolution of the early Italic vegetable plot (hortus) into a manicured pleasure garden (viridarium) with gravel paths, clipped laurel and cypress, low marble pluteus wall, and central fountain pool.',
    },
    howItWasBuilt: {
      es: 'En Pompeya, la arqueóloga Wilhelmina Jashemski logró reconstruir con exactitud las especies plantadas vertiendo yeso en los huecos dejados por las raíces carbonizadas bajo la ceniza del 79 d.C.',
      en: 'At Pompeii, archaeologist Wilhelmina Jashemski reconstructed exact garden plantings by casting plaster into root cavities preserved under the AD 79 volcanic ash.',
    },
    structuralRole: {
      es: 'Regula el microclima del fondo de la parcela mediante evapotranspiración vegetal y agua corriente, convirtiendo el corazón privado de la casa en un oasis acústico y visual.',
      en: 'Moderates the rear microclimate through evapotranspiration and flowing water, turning the private half of the house into a cool oasis.',
    },
    etsaNote: {
      es: 'HARQ 1 · Evolución tipológica: Al cambiar a "Itálica Antigua" el viridarium helenístico se transforma en el sencillo hortus agrícola primitivo.',
      en: 'HARQ 1 · Typological shift: Switching to "Early Italic" transforms the formal viridarium back into the primitive agricultural hortus.',
    },
  },

  triclinium: {
    id: 'triclinium',
    layer: 'furnitureLife',
    code: 'DOM-12',
    name: { es: 'Triclinium (Comedor Formal · 3 Lechos en U)', en: 'Triclinium (Formal Dining Room · 3 Couches)' },
    subtitle: { es: 'Escenario social del banquete romano (convivium)', en: 'Social theatre of the Roman banquet (convivium)' },
    dimensions: { es: 'Sala 4,4 × 4,0 m · 3 lecti de 1,95 × 0,95 m + mensa central', en: 'Room 4.4 × 4.0 m · 3 lecti (1.95 × 0.95 m) + central mensa' },
    material: { es: 'Lechos de madera/mampostería con colchones, mesa de mármol y frescos IV Estilo', en: 'Timber/masonry couches with cushions, marble mensa & Style IV frescoes' },
    whatIsIt: {
      es: 'Comedor de gala donde hasta 9 comensales cenaban recostados sobre el codo izquierdo en tres divanes dispuestos en herradura (lectus summus, medius e imus) alrededor de una mesa baja central (mensa), mirando directamente hacia el jardín del peristilo.',
      en: 'Formal dining hall where up to 9 diners reclined on their left elbows across three U-shaped couches (lectus summus, medius, imus) around a low central table (mensa), facing directly out onto the peristyle garden.',
    },
    howItWasBuilt: {
      es: 'Vitruvio (VI.3.8) prescribe que la longitud del triclinium debe ser el doble de su anchura y recomienda orientar los comedores de invierno al Suroeste y los de verano al Norte hacia el jardín sombreado.',
      en: 'Vitruvius (VI.3.8) prescribes triclinia twice as long as wide, orienting winter dining rooms toward afternoon southwest warmth and summer rooms toward the cool shaded garden.',
    },
    structuralRole: {
      es: 'Suele ostentar la decoración pictórica más rica de toda la domus (como el triclinium rojo-negro de la Casa de los Vettii), diseñada para ser contemplada en reposo desde el ángulo de los lechos.',
      en: 'Typically carried the finest wall paintings in the entire house (as in the House of the Vettii), composed specifically for viewing while reclining.',
    },
    etsaNote: {
      es: 'HARQ 1 · Pulsa el botón de cámara "Triclinium" para situarte dentro del comedor y ver los 3 lecti en U, la mensa y la fuga visual hacia las columnas del peristilo.',
      en: 'HARQ 1 · Click the "Triclinium" camera preset to step inside and inspect the U-shaped lecti, mensa, and sightline toward the peristyle.',
    },
  },

  exedraOecus: {
    id: 'exedraOecus',
    layer: 'frescoFloors',
    code: 'DOM-13',
    name: { es: 'Exedra / Oecus (Salón Axial de Remate)', en: 'Exedra / Oecus (Axial Reception Salon)' },
    subtitle: { es: 'Remate escenográfico del eje longitudinal tras el peristilo', en: 'Scenographic culmination of the longitudinal axis' },
    dimensions: { es: 'Sala 5,6 × 4,0 m · Altura 4,60 m · Columnas in antis', en: 'Hall 5.6 × 4.0 m · Height 4.60 m · Columns in antis' },
    material: { es: 'Mosaico geométrico noble, columnas estucadas y muro de IV Estilo', en: 'Fine geometric mosaic, stuccoed columns & Fourth-Style fresco back wall' },
    whatIsIt: {
      es: 'Gran salón de recepción y conversación situado al fondo del peristilo cerrando monumentalmente la perspectiva axial iniciada 30 metros atrás en la puerta de la calle (célebre ejemplo: la exedra del Mosaico de Alejandro en la Casa del Fauno).',
      en: 'Grand reception and conversation hall placed at the rear of the peristyle to monumentally terminate the axial vista begun 30 metres earlier at the street door (famous exemplar: the Alexander Mosaic exedra in the House of the Faun).',
    },
    howItWasBuilt: {
      es: 'Abierto ampliamente hacia el jardín mediante un vano flanqueado por dos columnas in antis, con pavimento de mosaico polícromo y grandes paneles pictóricos en su testero.',
      en: 'Opened generously onto the garden through paired columns in antis, paved in noble mosaic and backed by monumental fresco panels.',
    },
    structuralRole: {
      es: 'Cierra la composición axial simétrica de la domus con una masa arquitectónica más elevada que equilibra el volumen del tablinum en el extremo opuesto del patio.',
      en: 'Closes the symmetrical axial composition with a taller architectural volume balancing the tablinum across the garden.',
    },
    etsaNote: {
      es: 'HARQ 1 · Composición romana (Norberg-Schulz): La axialidad culmina siempre en un foco visual definido, tanto en foros y templos como en la vivienda patricia.',
      en: 'HARQ 1 · Roman composition (Norberg-Schulz): Axial sequences always culminate in a clear focal terminus, from forums to patrician homes.',
    },
  },

  upperCenacula: {
    id: 'upperCenacula',
    layer: 'upperFloor',
    code: 'DOM-14',
    name: { es: 'Cenacula (Planta Alta en Opus Craticium y Maenianum)', en: 'Cenacula (Opus Craticium Upper Floor & Balcony)' },
    subtitle: { es: 'Ampliación vertical y balcón volado hacia la calle', en: 'Vertical densification & projecting wooden street balcony' },
    dimensions: { es: 'Cota +4,10 → +7,10 m · Voladizo maenianum ≈ 0,95 m', en: 'Elevation +4.10 → +7.10 m · 0.95 m cantilevered balcony' },
    material: { es: 'Entramado de madera relleno de mortero (opus craticium) y ventanas con postigos', en: 'Timber-framed plaster infill (opus craticium) & shuttered windows' },
    whatIsIt: {
      es: 'Estancias superiores construidas sobre la crujía delantera y las tabernae (cenacula), a menudo alquiladas de forma independiente o destinadas a la familia/servidumbre, con un característico balcón corrido de madera (maenianum) asomado a la calzada romana.',
      en: 'Upper-storey apartments built atop the street wing and tabernae (cenacula), often rented out separately or housing family/servants, projecting a wooden balcony (maenianum) over the sidewalk.',
    },
    howItWasBuilt: {
      es: 'Para aligerar el peso sobre los muros de planta baja, los romanos empleaban opus craticium (entramado ligero de madera de abeto con diagonales relleno de piedra ligera y cal, conservado prodigiosamente en la Casa del Opus Craticium de Herculano).',
      en: 'To reduce dead load on lower masonry walls, Roman builders used lightweight timber-framed opus craticium filled with rubble and lime plaster—famously preserved in Herculaneum.',
    },
    structuralRole: {
      es: 'Representa el eslabón intermedio entre la domus horizontal tradicional y la insula plurifamiliar de 4–5 alturas típica de la Roma imperial y Ostia Antica.',
      en: 'Represents the urban transitional link between the horizontal single-family domus and the 4–5 storey imperial insula of Rome and Ostia.',
    },
    etsaNote: {
      es: 'HARQ 1 · Activa arriba la variante "Planta Alta" para estudiar cómo el crecimiento demográfico romano impulsó la verticalización de la vivienda urbana.',
      en: 'HARQ 1 · Activate the "Upper Storey" variant above to see how Roman urban density drove vertical domestic expansion.',
    },
  },

  masonryOpera: {
    id: 'masonryOpera',
    layer: 'masonryWalls',
    code: 'DOM-15',
    name: { es: 'Muros Portantes (Opus Reticulatum e Incertum)', en: 'Load-Bearing Walls (Opus Reticulatum & Incertum)' },
    subtitle: { es: 'Fábricas romanas bajo el revoco pintado', en: 'Roman structural masonry hidden beneath painted stucco' },
    dimensions: { es: 'Espesor muros perimetrales 0,45 m · Interiores 0,32 m', en: 'Perimeter wall thickness 0.45 m · Partitions 0.32 m' },
    material: { es: 'Núcleo de opus caementicium con paramento de toba en rombos y esquinas de ladrillo', en: 'Opus caementicium core faced in diamond tufa blocks & brick quoins' },
    whatIsIt: {
      es: 'Sistema constructivo de los muros de carga domésticos: hormigón romano revestido con mampostería irregular (opus incertum, s. II a.C.) o pirámides cuadradas de toba a 45° (opus reticulatum, s. I a.C.–I d.C.) reforzadas en esquinas y jambas con cadenas de ladrillo (opus vittatum/testaceum).',
      en: 'Structural domestic wall assembly: Roman concrete core faced with irregular rubble (opus incertum) or 45° diamond-grid tufa pyramids (opus reticulatum) reinforced at corners and jambs with brick quoins.',
    },
    howItWasBuilt: {
      es: 'En la domus terminada, estas fábricas raramente quedaban vistas en el interior: servían de soporte rugoso perfecto para la adherencia de las 3 a 6 capas de estuco pintado al fresco.',
      en: 'In finished rooms, masonry was rarely left bare inside: its rough joints provided ideal mechanical key for 3–6 coats of painted lime-marble plaster.',
    },
    structuralRole: {
      es: 'Trabaja exclusivamente a compresión formando cajas murarias rígidas casi ciegas hacia la calle y medianeras, absorbiendo los empujes moderados de las cubiertas de madera.',
      en: 'Works purely in compression as rigid nearly windowless perimeter masonry boxes carrying timber roofs.',
    },
    etsaNote: {
      es: 'HARQ 1 · Tema 2 (Aparejos romanos): Oculta la capa "Frescos Pompeyanos" o activa el modo Maqueta para estudiar la trama geométrica pura de los muros portantes.',
      en: 'HARQ 1 · Unit 2 (Roman masonry): Toggle off "Pompeian Frescoes" to inspect the pure load-bearing wall network.',
    },
  },

  viaRomana: {
    id: 'viaRomana',
    layer: 'gardenStreet',
    code: 'DOM-16',
    name: { es: 'Via Romana (Calzada, Acera y Pasos de Peatones)', en: 'Roman Street (Basalt Via, Curb & Stepping Stones)' },
    subtitle: { es: 'Infraestructura urbana pompeyana y drenaje de calle', en: 'Pompeian street infrastructure & pedestrian crossing blocks' },
    dimensions: { es: 'Calzada 4,2 m · Aceras elevadas +0,35 m · Pasos ovales', en: 'Roadway 4.2 m · Raised sidewalks +0.35 m · Oval stepping stones' },
    material: { es: 'Lajas poligonales de basalto volcánico y bordillos de travertino/toba', en: 'Polygonal volcanic basalt flagstones & stone curbs' },
    whatIsIt: {
      es: 'Tramo de calzada urbana pavimentada con grandes bloques poligonales de basalto volcánico, flanqueada por aceras altas (+35 cm) y atravesada por bloques ovales elevados que permitían a los peatones cruzar en seco mientras dejaban paso entre ellos a las ruedas de los carros.',
      en: 'Urban street paved with polygonal volcanic basalt slabs, flanked by high sidewalks (+35 cm) and bridged by oval stepping stones allowing pedestrians to cross dry-shod while chariot wheels passed cleanly between them.',
    },
    howItWasBuilt: {
      es: 'La calzada funcionaba simultáneamente como vía rodada y canal de evacuación de aguas pluviales y sobrantes de fuentes públicas hacia los desagües periféricos.',
      en: 'The sunken basalt roadway doubled as both traffic corridor and stormwater drainage channel.',
    },
    structuralRole: {
      es: 'Establece la cota urbana y el límite físico entre el espacio cívico colectivo y el dominio privado cerrado de la domus.',
      en: 'Establishes the urban datum and sharp boundary between public civic space and the enclosed private realm.',
    },
    etsaNote: {
      es: 'HARQ 1 · Ciudad Romana: Permite entender la domus no como un objeto aislado, sino incrustada entre medianeras dentro de una manzana (insula urbana) de la retícula ortogonal.',
      en: 'HARQ 1 · Roman City: Shows the domus embedded within an orthogonal urban block rather than standing as an isolated object.',
    },
  },

  analyticAxis: {
    id: 'analyticAxis',
    layer: 'analyticAxis',
    code: 'DOM-17',
    name: { es: 'Eje Visual Axial y Gradiente Público → Privado', en: 'Axial Sightline & Public → Private Gradient' },
    subtitle: { es: 'Principio organizador de la arquitectura doméstica romana', en: 'Organizing principle of Roman domestic architecture' },
    dimensions: { es: 'Fuga visual continua de 32,0 m (Fauces → Impluvium → Tablinum → Exedra)', en: '32.0 m continuous vista (Fauces → Impluvium → Tablinum → Exedra)' },
    material: { es: 'Esquema analítico de ejes, jerarquía espacial y penetración lumínica', en: 'Analytical diagram of axes, social hierarchy & light wells' },
    whatIsIt: {
      es: 'Diagrama arquitectónico que visualiza las dos leyes fundamentales de la domus (Andrew Wallace-Hadrill y Christian Norberg-Schulz): un eje longitudinal simétrico que enmarca la autoridad del dominus, y una graduación progresiva desde el ámbito público (calle/tabernae/atrio) hasta el privado íntimo (peristilo/triclinium/cubicula traseros).',
      en: 'Analytical diagram illustrating the two core laws of the domus (Wallace-Hadrill & Norberg-Schulz): a symmetrical longitudinal axis framing the dominus’s prestige, and a progressive social gradient from public front (street/tabernae/atrium) to intimate rear (peristyle/triclinium).',
    },
    howItWasBuilt: {
      es: 'Conseguido alineando las alturas crecientes de umbrales y alternando zonas en penumbra (fauces, tablinum) con pozos de luz cenital intensa (atrium, viridarium), creando un ritmo cinematográfico de claroscuro.',
      en: 'Achieved by aligning rising thresholds and alternating shaded compression zones (fauces, tablinum) with bright daylight wells (atrium, viridarium) in cinematic chiaroscuro.',
    },
    structuralRole: {
      es: 'Ordena tanto la lectura espacial como la distribución bioclimática de luz y brisas cruzadas desde el atrio hasta el jardín.',
      en: 'Orders both spatial legibility and natural cross-ventilation breezes linking atrium and garden.',
    },
    etsaNote: {
      es: 'HARQ 1 · Arq. Clásica II (p. 6): «Las plantas solían ser simétricas en la medida de lo posible, creando un eje longitudinal que atraviesa toda la vivienda».',
      en: 'HARQ 1 · Classical Arch. II (p. 6): Emphasizes bilateral symmetry and the continuous longitudinal axis running the length of the house.',
    },
  },
};

export const DOMUS_ELEMENT_ORDER = [
  'faucesVestibulum',
  'tabernae',
  'atriumHall',
  'compluviumRoof',
  'impluviumCistern',
  'larariumArca',
  'alaeCubicula',
  'tablinum',
  'andronCulina',
  'peristylium',
  'viridarium',
  'triclinium',
  'exedraOecus',
  'upperCenacula',
  'masonryOpera',
  'viaRomana',
  'analyticAxis',
];
