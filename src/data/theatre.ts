import { BilingualText, TheatreElementDetail, TheatreLayerKey, TheatreMode } from '@/types/harq';

export const THEATRE_LAYER_ORDER: TheatreLayerKey[] = [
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

export const THEATRE_LAYER_LABELS: Record<
  TheatreLayerKey,
  { name: BilingualText; short: BilingualText }
> = {
  stageRoof: {
    name: { es: 'Tornavoz Acústico (Cubierta de Escena)', en: 'Acoustic Sounding Roof (Stage Canopy)' },
    short: { es: 'Tornavoz', en: 'Canopy' },
  },
  scaenaeFrons: {
    name: { es: 'Scaenae Frons (2 Órdenes, Valva Regia y Estatuas)', en: 'Scaenae Frons (2 Orders, Valva Regia & Statues)' },
    short: { es: 'Scaenae Frons', en: 'Scaenae' },
  },
  pulpitumStage: {
    name: { es: 'Pulpitum (Escenario), Proscaenium e Hyposcaenium', en: 'Pulpitum (Stage), Proscaenium & Hyposcaenium' },
    short: { es: 'Pulpitum', en: 'Stage' },
  },
  porticusSumma: {
    name: { es: 'Porticus in Summa Cavea y Sacellum Axial', en: 'Porticus in Summa Cavea & Axial Sacellum' },
    short: { es: 'Porticus', en: 'Porticus' },
  },
  caveaSeating: {
    name: { es: 'Cavea / Koilon (Graderío Estratificado)', en: 'Cavea / Koilon (Stratified Seating)' },
    short: { es: 'Cavea', en: 'Cavea' },
  },
  outerFacade: {
    name: { es: 'Fachada Semicircular (3 Órdenes · Tipo Marcelo)', en: 'Semicircular Façade (3 Orders · Marcellus)' },
    short: { es: 'Fachada 180°', en: '180° Façade' },
  },
  radialVaults: {
    name: { es: 'Subestructura Abovedada Radial y Aditus Maximi', en: 'Radial Vaulted Substructure & Aditus Maximi' },
    short: { es: 'Bóvedas 3D', en: '3D Vaults' },
  },
  orchestraFloor: {
    name: { es: 'Orchestra (Mármol / Proedria / Thymelé)', en: 'Orchestra (Marble / Proedria / Thymele)' },
    short: { es: 'Orchestra', en: 'Orchestra' },
  },
  postScaenam: {
    name: { es: 'Porticus Post Scaenam (Peristilo Trasero)', en: 'Porticus Post Scaenam (Rear Peristyle)' },
    short: { es: 'Post Scaenam', en: 'Post Scaenam' },
  },
  hillsideTerrain: {
    name: { es: 'Ladera Natural (Solo Teatro Griego)', en: 'Natural Hillside Terrain (Greek Mode)' },
    short: { es: 'Ladera', en: 'Hillside' },
  },
  analyticVitruvius: {
    name: { es: 'Trazado de Vitruvio (4 Triángulos / 3 Cuadrados)', en: 'Vitruvius Geometry (4 Triangles / 3 Squares)' },
    short: { es: 'Vitruvio V', en: 'Vitruvius V' },
  },
};

export const THEATRE_MODE_INFO: Record<
  TheatreMode,
  { label: BilingualText; tag: string; summary: BilingualText }
> = {
  romanIntact: {
    label: { es: 'Teatro Romano (180°)', en: 'Roman Theatre (180°)' },
    tag: 'MÉRIDA / MARCELO',
    summary: {
      es: 'Recinto semicircular cerrado y exento sobre bóvedas radiales: cavea unida a una scaenae frons monumental de doble orden corintio + porticus post scaenam.',
      en: 'Freestanding enclosed 180° vaulted monument uniting the cavea with a two-tier Corinthian scaenae frons + rear peristyle garden.',
    },
  },
  romanCutaway: {
    label: { es: 'Corte Bóvedas', en: 'Vault Cutaway' },
    tag: 'CORTE 3D',
    summary: {
      es: 'Sección abierta del cuadrante Este de la cavea que desnuda los muros radiales de ladrillo/toba, deambulatorios abovedados y túneles aditus maximi.',
      en: 'Open East cutaway exposing the radial brick/tufa walls, vaulted annular ambulatories, and covered aditus maximi beneath the marble seats.',
    },
  },
  greekComparison: {
    label: { es: 'vs. Teatro Griego (210°)', en: 'vs. Greek Theatre (210°)' },
    tag: 'EPIDAURO / PRIENE',
    summary: {
      es: 'Contrastado en vivo: apoyado sobre ladera natural, planta > semicírculo (210°), orchestra circular completa con thymelé, parodoi abiertas y skené baja abierta al paisaje.',
      en: 'Live comparison: carved into a natural hillside, >180° (210°) koilon, full 360° circular orchestra with thymele, open parodoi, and low detached skene facing the landscape.',
    },
  },
};

export const ROMAN_VS_GREEK_MATRIX = [
  {
    aspect: { es: 'Implantación y Estructura', en: 'Siting & Structure' },
    greek: { es: 'Aprovecha la ladera natural de una colina (sin bóvedas portantes).', en: 'Carved into a natural hillside slope (no load-bearing vaults).' },
    roman: { es: 'Exento en llano urbano sobre bóvedas radiales y anulares de hormigón.', en: 'Freestanding on flat urban ground atop radial & annular concrete vaults.' },
  },
  {
    aspect: { es: 'Planta de la Cavea / Koilon', en: 'Auditorium Plan' },
    greek: { es: 'Supera el semicírculo (≈ 210°, forma de herradura envolvente).', en: 'Exceeds a semicircle (≈ 210° enveloping horseshoe plan).' },
    roman: { es: 'Semicírculo exacto (180°) cerrado frontalmente por la escena.', en: 'Strict semicircle (180°) closed seamlessly by the stage house.' },
  },
  {
    aspect: { es: 'Trazado de Vitruvio (Lib. V)', en: 'Vitruvius Book V Geometry' },
    greek: { es: '3 cuadrados inscritos en el círculo de la orchestra (cap. 7).', en: '3 squares inscribed within the orchestra circle (Ch. 7).' },
    roman: { es: '4 triángulos equiláteros inscritos (12 vértices, cap. 6).', en: '4 equilateral triangles inscribed (12 vertices, Ch. 6).' },
  },
  {
    aspect: { es: 'Orchestra', en: 'Orchestra' },
    greek: { es: 'Circular completa (360°), espacio protagonista del coro + altar thymelé.', en: 'Full 360° circle for the tragic chorus + central thymele altar.' },
    roman: { es: 'Semicircular (180°), ocupada por asientos honoríficos (senadores / proedria).', en: 'Semicircular (180°), reserved for elite honorific seating (proedria).' },
  },
  {
    aspect: { es: 'Escena y Relación Espacial', en: 'Stage & Spatial Experience' },
    greek: { es: 'Skené baja separada por parodoi abiertas: el fondo es el paisaje natural.', en: 'Low skene separated by open parodoi: framed against the open landscape.' },
    roman: { es: 'Scaenae frons monumental de 2–3 órdenes unida a la cavea: espacio interior cerrado.', en: 'Monumental 2–3 tier scaenae frons fused to cavea: enclosed interior space.' },
  },
];

export const THEATRE_ELEMENTS: Record<string, TheatreElementDetail> = {
  scaenaeFrons: {
    id: 'scaenaeFrons',
    layer: 'scaenaeFrons',
    code: 'TEA-01',
    name: { es: 'Scaenae Frons (Frente Escénico de 2 Órdenes)', en: 'Scaenae Frons (Two-Tier Columnar Stage Backdrop)' },
    subtitle: { es: 'Arquitectura áulica de mármol inspirada en Mérida y Marcelo', en: 'Monumental marble backdrop inspired by Mérida & Marcellus' },
    dimensions: { es: 'Longitud 60,0 m · Altura ≈ 24,5 m · 36 columnas corintias en 2 cuerpos', en: 'Length 60.0 m · Height ≈ 24.5 m · 36 Corinthian columns in 2 tiers' },
    material: { es: 'Fustes de mármol veteado azul (Estremoz), basas/capiteles de Carrara y estatuas', en: 'Blue-veined Estremoz marble shafts, white Carrara trim & imperial statues' },
    whatIsIt: {
      es: 'Monumental telón arquitectónico permanente de piedra y mármol que cerraba el teatro a la misma altura que el borde superior de la cavea. Se articula en dos órdenes corintios superpuestos sobre alto podio, con entablamentos resaltados, frontones alternos y tres grandes vanos: la valva regia central (en exedra semicircular) y las dos valvae hospitalia laterales (en nichos rectangulares).',
      en: 'Permanent monumental marble architectural façade closing the theatre to the exact height of the upper cavea rim. Composed of two superimposed Corinthian orders atop a high podium with ressauted entablatures, alternating pediments, and three ceremonial doorways: central semicircular valva regia and flanking valvae hospitalia.',
    },
    howItWasBuilt: {
      es: 'Inspirada directamente en el Teatro Romano de Mérida (Augusta Emerita): un potente muro portante de hormigón y sillares sirve de respaldo estructural mientras parejas de columnas monolíticas de mármol azulado veteado con capiteles corintios blancos se adelantan en planta creando profundos nichos para esculturas imperiales y mitológicas.',
      en: 'Directly modeled on the Roman Theatre of Mérida: a thick concrete-and-ashlar backing wall supports projecting paired blue-veined marble Corinthian columns framing recessed niches for deified emperors and gods.',
    },
    structuralRole: {
      es: 'Además de soporte iconográfico del poder imperial (con la estatua del Emperador en el eje central sobre la valva regia), actúa como gigantesco reflector acústico vertical que proyecta la voz de los actores hacia el graderío.',
      en: 'Beyond projecting imperial iconography (with the Emperor’s statue crowning the central valva regia axis), it acts as a massive vertical acoustic baffle reflecting actors’ voices into the seats.',
    },
    etsaNote: {
      es: 'HARQ 1 · Arq. Clásica II (p. 6, Norberg-Schulz): «La elevada scaenae frons crea una poderosa sensación de espacio interior... confirmando la tendencia romana a crear recintos cerrados y axiales».',
      en: 'HARQ 1 · Classical Arch. II (p. 6, Norberg-Schulz): Highlights how the towering scaenae frons transforms the open Greek hillside into a closed, axial Roman interior.',
    },
  },

  valvaRegiaStatues: {
    id: 'valvaRegiaStatues',
    layer: 'scaenaeFrons',
    code: 'TEA-02',
    name: { es: 'Valva Regia, Valvae Hospitalia y Programa Escultórico', en: 'Valva Regia, Hospitalia & Imperial Sculptures' },
    subtitle: { es: 'Las 3 puertas dramáticas y el eje de autoridad imperial', en: 'The 3 theatrical portals & imperial axial focal point' },
    dimensions: { es: 'Valva regia central en exedra Ø 7,4 m · 2 hospitalia laterales', en: 'Central valva regia in Ø 7.4 m exedra · 2 flanking hospitalia' },
    material: { es: 'Mármol blanco estatuario, jambas molduradas y frontones clásicos', en: 'White statuary marble, molded jambs & classical pediments' },
    whatIsIt: {
      es: 'Vitruvio (V.6.8) codifica el significado teatral de las tres puertas de la scaenae frons: la valva regia central (enmarcada como un arco de triunfo o fachada de palacio) reservada al protagonista; las dos hospitalia laterales para huéspedes y personajes secundarios; y las entradas extremas (versurae) para quienes llegan del foro o del puerto.',
      en: 'Vitruvius (V.6.8) codifies the theatrical doors: the grand central valva regia (framed like a palace façade) for the protagonist, flanking hospitalia for guests, and side versurae entrances for arrivals from the forum or harbour.',
    },
    howItWasBuilt: {
      es: 'En el Teatro de Mérida, la valva regia se retranquea en una profunda exedra semicircular flanqueada por columnas adelantadas, con estatuas togadas de Augusto, Tiberio y Ceres/Plutón en los intercolumnios.',
      en: 'At Mérida, the valva regia recesses inside a semicircular exedra framed by projecting columns, flanked by togatus imperial statues and mythological deities.',
    },
    structuralRole: {
      es: 'Fija visualmente el eje simétrico del teatro: la mirada de todos los espectadores converge en la valva regia y en la estatua imperial situada encima.',
      en: 'Fixes the theatre’s strict bilateral axis so every spectator’s gaze converges upon the valva regia and imperial effigy above.',
    },
    etsaNote: {
      es: 'HARQ 1 · Arq. Clásica II (p. 6): «En el centro de la scaenae frons, sobre la puerta principal, se elevaba la estatua de una autoridad y frente a ella, más allá de los espectadores, un pequeño templo».',
      en: 'HARQ 1 · Classical Arch. II (p. 6): Notes the deliberate axial dialogue between the imperial statue over the valva regia and the small temple (sacellum) crowning the cavea opposite.',
    },
  },

  pulpitumStage: {
    id: 'pulpitumStage',
    layer: 'pulpitumStage',
    code: 'TEA-03',
    name: { es: 'Pulpitum (Escenario), Proscaenium e Hyposcaenium', en: 'Pulpitum (Stage), Proscaenium & Hyposcaenium' },
    subtitle: { es: 'Plataforma de madera baja (≤ 5 pies) y foso del telón (aulaeum)', en: 'Low timber acting deck (≤ 5 Roman ft) & curtain trench' },
    dimensions: { es: 'Longitud 60,0 m · Profundidad 8,0 m · Altura 1,50 m (5 pies)', en: 'Length 60.0 m · Depth 8.0 m · Height 1.50 m (5 Roman ft)' },
    material: { es: 'Entarimado de vigas de madera sobre muro frontal de nichos marmóreos', en: 'Timber plank deck atop marble niche-articulated front wall' },
    whatIsIt: {
      es: 'Ancha y profunda plataforma de madera donde actuaban los intérpretes romanos (mucho más baja y espaciosa que el estrecho logeion griego). Su frente hacia la orchestra (frons pulpiti / proscaenium) se decora con una secuencia rítmica de exedras semicirculares y nichos rectangulares.',
      en: 'Broad, low timber stage deck where Roman actors performed—far lower and wider than the Greek logeion. Its masonry face toward the orchestra (proscaenium) is sculpted with alternating semicircular and rectangular niches.',
    },
    howItWasBuilt: {
      es: 'Bajo el entarimado se excavaba el hyposcaenium, una cámara técnica con una zanja frontal donde se alojaban los mástiles telescópicos que hacían subir y bajar el gran telón romano (aulaeum, que al empezar la función bajaba ocultándose en el foso).',
      en: 'Beneath the planks lay the hyposcaenium housing a front slot for telescoping masts operating the Roman curtain (aulaeum, which dropped into the trench to start the play).',
    },
    structuralRole: {
      es: 'Vitruvio (V.6.2) limita su altura a 5 pies (≈ 1,50 m) para que los senadores sentados en la orchestra pudieran ver cómodamente el cuerpo entero de los actores sin alzar la vista.',
      en: 'Vitruvius (V.6.2) caps its height at 5 Roman feet (≈ 1.50 m) so senators seated in the orchestra had an unobstructed sightline to actors’ feet and gestures.',
    },
    etsaNote: {
      es: 'HARQ 1: En el teatro griego el protagonismo era del coro en la orchestra circular; en el romano el espectáculo pasa al escenario (pulpitum) y la orchestra se cede a los asientos de élite.',
      en: 'HARQ 1: While Greek drama centred on the chorus in the round orchestra, Roman spectacle moved onto the broad pulpitum.',
    },
  },

  stageRoofTornavoz: {
    id: 'stageRoofTornavoz',
    layer: 'stageRoof',
    code: 'TEA-04',
    name: { es: 'Tornavoz Acústico (Cubierta Inclinada de Escena)', en: 'Acoustic Sounding Canopy (Sloping Stage Roof)' },
    subtitle: { es: 'Voladizo de madera y teja proyectando el sonido a la cavea', en: 'Timber & terracotta canopy projecting sound into the cavea' },
    dimensions: { es: 'Vuelo ≈ 8,5 m sobre el pulpitum · Pendiente inclinada hacia atrás', en: 'Overhang ≈ 8.5 m over pulpitum · Acoustic inward tilt' },
    material: { es: 'Potentes cerchas de madera de cedro/abeto y tejas tegulae/imbrices', en: 'Heavy cedar/fir timber trusses & terracotta tegulae/imbrices' },
    whatIsIt: {
      es: 'Tejado inclinado proyectado desde la coronación de la scaenae frons sobre el pulpitum (visible claramente en la maqueta del Teatro de Marcelo en tus apuntes de Arq. Clásica II p. 6 y reconstruido en Orange), que protegía las columnas de mármol y actuaba como gran tornavoz.',
      en: 'Sloping roof projecting from the top of the scaenae frons over the stage (prominently visible in the ETSA Theatre of Marcellus model on p. 6 and at Orange), protecting the marble orders while functioning as a giant sounding board.',
    },
    howItWasBuilt: {
      es: 'Armado con cerchas de madera de gran escuadría empotradas en la coronación del muro de escena (en el Teatro de Orange se conservan intactas las ménsulas de anclaje a 36 m de altura) y cubierto con teja cerámica.',
      en: 'Framed with massive timber trusses anchored into the top of the stage wall (anchor corbels survive intact 36 m high at Orange) and clad in terracotta tiles.',
    },
    structuralRole: {
      es: 'Evita que la voz del actor se pierda verticalmente hacia el cielo, reflejando las ondas sonoras directamente hacia la media y summa cavea a casi 50 metros de distancia.',
      en: 'Prevents actors’ voices from dispersing skyward, bouncing sound waves cleanly toward the media and summa cavea nearly 50 m away.',
    },
    etsaNote: {
      es: 'HARQ 1 · Lámina Arq. Clásica II p. 6: Oculta esta capa en el visor para observar la coronación de la scaenae frons desde arriba.',
      en: 'HARQ 1 · Plate p. 6: Toggle off this layer to inspect the upper cornice of the scaenae frons from above.',
    },
  },

  orchestraFloor: {
    id: 'orchestraFloor',
    layer: 'orchestraFloor',
    code: 'TEA-05',
    name: { es: 'Orchestra Semicircular (Proedria) vs. Circular Griega', en: 'Semicircular Orchestra (Proedria) vs. Greek Circle' },
    subtitle: { es: 'De pista circular del coro griego a palco de senadores romano', en: 'From circular Greek chorus floor to Roman senatorial terrace' },
    dimensions: { es: 'Romano: semicírculo Ø 30,0 m (180°) · Griego: círculo completo Ø 26,0 m', en: 'Roman: 180° semicircle Ø 30.0 m · Greek: full 360° circle Ø 26.0 m' },
    material: { es: 'Pavimento de mármol blanco y azulado con 3 gradas anchas de proedria', en: 'White & blue-veined marble paving with 3 wide proedria tiers' },
    whatIsIt: {
      es: 'En el teatro romano la orchestra se recorta exactamente a medio círculo pavimentado en mármol noble y rodeado por tres gradas anchas y bajas (proedria) donde se colocaban los sitiales móviles (bisellia) de senadores, magistrados y sacerdotes. Al activar "vs. Teatro Griego", recupera su forma circular completa de tierra batida con el altar central de Dioniso (thymelé).',
      en: 'In the Roman theatre the orchestra is cut to an exact marble-paved semicircle bordered by three wide low tiers (proedria) for senators’ and magistrates’ honorific seats (bisellia). Switching to "vs. Greek Theatre" restores the full beaten-earth circle with its central Dionysus altar (thymele).',
    },
    howItWasBuilt: {
      es: 'Separada de la ima cavea por un murete de mármol (balteus) de ≈ 1,2 m de altura para remarcar la jerarquía social de las autoridades locales.',
      en: 'Separated from the ima cavea by a ~1.2 m marble barrier wall (balteus) emphasizing civic rank.',
    },
    structuralRole: {
      es: 'Es el círculo generador de toda la geometría vitruviana del edificio: tanto los 4 triángulos romanos como los 3 cuadrados griegos se inscriben exactamente en su circunferencia.',
      en: 'Forms the generative master circle of Vitruvian layout: both Rome’s 4 triangles and Greece’s 3 squares are inscribed directly within it.',
    },
    etsaNote: {
      es: 'HARQ 1 · Contraste fundamental de examen: Semicírculo (180°) para autoridades en Roma ↔ Círculo completo (360°) para el coro trágico en Grecia.',
      en: 'HARQ 1 · Core exam contrast: 180° elite semicircle in Rome ↔ 360° chorus circle in Greece.',
    },
  },

  caveaSeating: {
    id: 'caveaSeating',
    layer: 'caveaSeating',
    code: 'TEA-06',
    name: { es: 'Cavea Semicircular (Ima, Media, Summa) y 6 Cunei', en: 'Semicircular Cavea (Ima, Media, Summa) & 6 Cunei' },
    subtitle: { es: 'Graderío estratificado y dividido por 7 scalaria radiales', en: 'Socially stratified seating split by 7 radial scalaria' },
    dimensions: { es: 'Ø exterior 96,0 m · 3 sectores (ima/media/summa) · Aforo ≈ 6.000–12.000', en: 'Outer Ø 96.0 m · 3 tiers (ima/media/summa) · Capacity ≈ 6,000–12,000' },
    material: { es: 'Gradas de granito/mármol sobre lecho de hormigón y bóvedas radiales', en: 'Granite/marble tiers over concrete bedding & radial vaults' },
    whatIsIt: {
      es: 'Graderío semicircular estricto (180°) dividido horizontalmente en tres anillos sociales (ima cavea para caballeros y notables, media para ciudadanos y summa para las clases populares) mediante pasillos (praecinctiones) y vomitoria, y radialmente en 6 cuñas (cunei) por 7 escalerillas (scalaria) alineadas con los vértices de Vitruvio.',
      en: 'Strict 180° semicircular seating bowl divided horizontally into three social zones (ima, media, summa cavea) by praecinctiones and vomitoria, and radially into 6 wedges (cunei) by 7 stairways (scalaria) aligned to Vitruvius’s vertices.',
    },
    howItWasBuilt: {
      es: 'Mientras en Mérida la parte baja aprovecha suavemente el cerro de San Albín y la parte alta se levanta sobre hormigón, en el Teatro de Marcelo toda la cavea es una montaña artificial exenta sostenida sobre bóvedas radiales y anulares.',
      en: 'While Mérida partially hugged a gentle slope below with concrete vaults above, the Theatre of Marcellus raised its entire cavea freestanding on concrete radial vaults.',
    },
    structuralRole: {
      es: 'Su inclinación progresiva (≈ 30°–35°) optimiza tanto la isóptica visual hacia el pulpitum como la propagación acústica directa sin ecos parásitos.',
      en: 'Its steepening 30°–35° bowl optimizes both unobstructed sightlines to the pulpitum and clear acoustic propagation.',
    },
    etsaNote: {
      es: 'HARQ 1: Cambia a "vs. Teatro Griego (210°)" para ver cómo el koilon helénico desborda el semicírculo abrazando la orchestra sobre la ladera natural.',
      en: 'HARQ 1: Toggle "vs. Greek Theatre (210°)" to compare how the Hellenic koilon wraps past 180° directly onto the hillside.',
    },
  },

  porticusSummaTemple: {
    id: 'porticusSummaTemple',
    layer: 'porticusSumma',
    code: 'TEA-07',
    name: { es: 'Porticus in Summa Cavea y Templete Axial (Sacellum)', en: 'Porticus in Summa Cavea & Axial Shrine (Sacellum)' },
    subtitle: { es: 'Galería columnada de coronación acústica y templo superior', en: 'Acoustic crowning colonnade & axial temple shrine' },
    dimensions: { es: 'Cota 22,8 → 27,8 m · Columnata semicircular + templete tetrástilo', en: 'Elevation 22.8 → 27.8 m · Semicircular colonnade + tetrastyle shrine' },
    material: { es: 'Columnas de mármol/travertino, techumbre de madera y teja cerámica', en: 'Marble/travertine columns, timber roof & terracotta tiles' },
    whatIsIt: {
      es: 'Galería porticada semicircular que remata el borde superior de la summa cavea igualando exactamente la altura de la scaenae frons (prescripción acústica de Vitruvio V.6.4). En el eje central de coronación suele situarse un pequeño templo (sacellum, célebre en el Teatro de Pompeyo en Roma y en Mérida).',
      en: 'Semicircular colonnaded gallery crowning the top rim of the summa cavea to match the exact height of the scaenae frons (Vitruvius V.6.4 acoustic rule), punctuated on axis by a small tetrastyle shrine (sacellum).',
    },
    howItWasBuilt: {
      es: 'El pórtico cubierto ofrecía refugio frente al sol o la lluvia y cerraba superiormente la "caja de resonancia" del recinto teatral romano.',
      en: 'The covered colonnade sheltered spectators from sun and rain while acoustically closing the top rim of the theatre bowl.',
    },
    structuralRole: {
      es: 'Equilibra volumétricamente la altura del frente escénico y estabiliza el muro curvo exterior con su carga vertical continua.',
      en: 'Balances the vertical height of the stage wall and anchors the curved outer perimeter.',
    },
    etsaNote: {
      es: 'HARQ 1 · Arq. Clásica II (p. 6): Norberg-Schulz subraya el eje simbólico entre la estatua de la valva regia y este pequeño templo enfrentado en lo alto de la cavea.',
      en: 'HARQ 1 · Classical Arch. II (p. 6): Norberg-Schulz specifically highlights this axial dialogue with the small upper temple.',
    },
  },

  outerFacadeMarcellus: {
    id: 'outerFacadeMarcellus',
    layer: 'outerFacade',
    code: 'TEA-08',
    name: { es: 'Fachada Curva Exterior (3 Órdenes · Tipo Teatro de Marcelo)', en: 'Curved Outer Façade (3 Orders · Marcellus Type)' },
    subtitle: { es: 'Superposición de órdenes: Dórico-Toscano, Jónico y Ático', en: 'Superimposed orders: Doric-Tuscan, Ionic & Pilastered Attic' },
    dimensions: { es: 'Radio 48,0 m · 36 arcos curvos por piso · Altura ≈ 27,2 m', en: 'Radius 48.0 m · 36 curved arched bays per tier · Height ≈ 27.2 m' },
    material: { es: 'Sillares de travertino con semicolumnas adosadas y entablamentos', en: 'Travertine ashlar with engaged half-columns & continuous entablatures' },
    whatIsIt: {
      es: 'Paramento semicircular exento articulado mediante el sistema romano de arco portante sobre pilares + orden clásico aplicado en tres registros ascendentes (Dórico-Toscano en planta baja, Jónico en segunda planta y Ático macizo con pilastras y ventanas en el tercer nivel), precedente directo del Coliseo.',
      en: 'Freestanding semicircular travertine elevation articulated with pier arcades + applied classical orders across three rising tiers (Tuscan-Doric ground, Ionic second, pilastered Attic third)—the direct prototype for the Colosseum.',
    },
    howItWasBuilt: {
      es: 'El Teatro de Marcelo (inaugurado por Augusto hacia 13–11 a.C.) fijó este canon compositivo en Roma casi un siglo antes que el Anfiteatro Flavio.',
      en: 'The Theatre of Marcellus (dedicated by Augustus c. 13–11 BC) codified this iconic Roman façade grammar nearly a century before the Colosseum.',
    },
    structuralRole: {
      es: 'Sostiene los deambulatorios exteriores y contrarresta los empujes radiales de las bóvedas que cargan la summa cavea.',
      en: 'Supports outer perimeter ambulatories and resists radial thrusts from the upper cavea vaults.',
    },
    etsaNote: {
      es: 'HARQ 1 · Arq. Clásica II (p. 6) y Tema 2 (p. 8): Observa la maqueta histórica del Teatro de Marcelo en la pestaña "Planos ETSA" y compárala con la vista "Fachada" del modelo 3D.',
      en: 'HARQ 1 · Classical Arch. II (p. 6): Compare the ETSA historical model of the Theatre of Marcellus directly with the 3D "Façade" camera view.',
    },
  },

  radialVaultsAditus: {
    id: 'radialVaultsAditus',
    layer: 'radialVaults',
    code: 'TEA-09',
    name: { es: 'Bóvedas Radiales, Deambulatorios y Aditus Maximi', en: 'Radial Concrete Vaults, Ambulatories & Aditus Maximi' },
    subtitle: { es: 'Ingeniería abovedada que emancipa al teatro de la colina', en: 'Vaulted engineering liberating the theatre from hillsides' },
    dimensions: { es: '36 muros radiales de toba/ladrillo · 2 túneles abovedados aditus maximi', en: '36 radial tuff/brick walls · 2 vaulted aditus maximi tunnels' },
    material: { es: 'Opus caementicium, sillares de toba y opus testaceum (ladrillo)', en: 'Opus caementicium, volcanic tuff & opus testaceum (brick)' },
    whatIsIt: {
      es: 'Sistema celular de muros radiales y bóvedas de cañón inclinadas que crean una colina artificial hueca bajo la cavea, complementado por dos grandes pasillos abovedados laterales (aditus maximi) que sustituyen a las parodoi descubiertas griegas y soportan encima palcos honoríficos (tribunalia).',
      en: 'Cellular network of radial walls and raking concrete barrel vaults forming a hollow artificial hill under the cavea, paired with two vaulted side corridors (aditus maximi) replacing open Greek parodoi and supporting honorific boxes (tribunalia) overhead.',
    },
    howItWasBuilt: {
      es: 'Ejecutado en hormigón romano hormigonado sobre cimbras radiales repetitivas, permitiendo a los espectadores subir ordenadamente desde la fachada curva hacia los vomitoria interiores.',
      en: 'Cast in Roman concrete on reusable radial centering, channeling crowds smoothly from the curved street arcade to interior vomitoria.',
    },
    structuralRole: {
      es: 'Es la innovación decisiva respecto a Grecia: el edificio ya no depende de la geografía natural, sino que puede implantarse en el centro geométrico de cualquier ciudad de nueva planta.',
      en: 'The decisive break from Greece: freed from natural topography, the theatre could now be sited anywhere within a planned Roman city grid.',
    },
    etsaNote: {
      es: 'HARQ 1 · Activa el botón "Corte Bóvedas" arriba para abrir el cuadrante Este y estudiar cómo estas bóvedas sostienen las gradas de mármol.',
      en: 'HARQ 1 · Click "Vault Cutaway" above to dissect the East quadrant and examine how these vaults carry the marble tiers.',
    },
  },

  porticusPostScaenam: {
    id: 'porticusPostScaenam',
    layer: 'postScaenam',
    code: 'TEA-10',
    name: { es: 'Porticus Post Scaenam (Peristilo Trasero Ajardinado)', en: 'Porticus Post Scaenam (Rear Garden Peristyle)' },
    subtitle: { es: 'Refugio porticado y plaza cívica descrita por Vitruvio (V.9)', en: 'Sheltered civic peristyle prescribed by Vitruvius (V.9)' },
    dimensions: { es: 'Recinto ajardinado 60,0 × 26,0 m · Peristilo de columnas + aula sacra', en: 'Garden court 60.0 × 26.0 m · Colonnaded peristyle + cult room' },
    material: { es: 'Columnas de granito/mármol estucado, parterres vegetales y estanque', en: 'Stuccoed granite/marble columns, planted parterres & pool' },
    whatIsIt: {
      es: 'Amplio patio rectangular porticado adosado detrás del muro posterior de la escena (postscaenium), magníficamente conservado en el Teatro de Mérida y en Pompeya. Incluía jardines, estanques, esculturas y una pequeña capilla de culto imperial.',
      en: 'Expansive colonnaded garden courtyard directly behind the stage backing wall (postscaenium), famously preserved at Mérida and Pompeii—complete with pools, plantings, and an imperial cult shrine.',
    },
    howItWasBuilt: {
      es: 'Vitruvio (Libro V, cap. 9) detalla que todo gran teatro debe incorporar estos pórticos tras la escena para acoger al público ante lluvias repentinas y almacenar la maquinaria escénica (choragia).',
      en: 'Vitruvius (Book V, Ch. 9) mandates rear porticoes behind every major theatre to shelter audiences during sudden downpours and store stage machinery (choragia).',
    },
    structuralRole: {
      es: 'Integra el edificio teatral con el tejido urbano adyacente como gran jardín público y espacio de paseo en los entreactos.',
      en: 'Knits the theatre block into the surrounding city fabric as a shaded public park and intermission promenade.',
    },
    etsaNote: {
      es: 'HARQ 1 · Teatro de Mérida: El conjunto Teatro + Porticus Post Scaenam + Anfiteatro demuestra la planificación integral de los recintos de ocio en las capitales provinciales.',
      en: 'HARQ 1 · Theatre of Mérida: Demonstrates integrated civic leisure planning in Roman provincial capitals.',
    },
  },

  greekComparisonElements: {
    id: 'greekComparisonElements',
    layer: 'hillsideTerrain',
    code: 'TEA-11',
    name: { es: 'Contraste Griego · Epidauro (Ladera, 210°, Parodoi y Skené)', en: 'Greek Contrast · Epidaurus (Hillside, 210°, Parodoi & Skene)' },
    subtitle: { es: 'Arquitectura integrada en la naturaleza frente al volumen cerrado romano', en: 'Landscape-integrated architecture vs. Roman enclosed interior' },
    dimensions: { es: 'Koilon ≈ 210° · Orchestra circular Ø 26 m · Skené baja H ≈ 7,5 m', en: 'Koilon ≈ 210° · Circular orchestra Ø 26 m · Low skene H ≈ 7.5 m' },
    material: { es: 'Ladera natural excavada, bloques de piedra caliza y proskenion dórico', en: 'Excavated natural hillside, limestone seating & Doric proskenion' },
    whatIsIt: {
      es: 'Al activar el modo "vs. Teatro Griego (210°)", el visor muestra las diferencias esenciales frente al modelo romano: el graderío (koilon) se apoya directamente en una colina natural, abraza más de medio círculo (210°) rodeando una orchestra circular completa con altar (thymelé), las entradas laterales (parodoi) quedan a cielo abierto y el edificio escénico (skené/proskenion) es bajo y exento dejando ver el paisaje.',
      en: 'Switching to "vs. Greek Theatre (210°)" illustrates every structural and spatial contrast: the koilon rests directly on a sculpted hillside, sweeps 210° around a full circular orchestra with central thymele, flanking parodoi stay open to the sky, and the low detached skene frames the natural horizon.',
    },
    howItWasBuilt: {
      es: 'En Epidauro (Policleto el Joven, s. IV a.C.), las gradas de piedra caliza descansaban directamente sobre la pendiente del monte Cinortion, alcanzando una acústica prodigiosa.',
      en: 'At Epidaurus (Polykleitos the Younger, 4th c. BC), limestone benches sat directly on Mount Kynortion’s slope, achieving legendary natural acoustics.',
    },
    structuralRole: {
      es: 'Expresa la cosmovisión griega de armonía con el paisaje sagrado, en contraposición directa con la afirmación romana de control espacial e ingeniería autónoma.',
      en: 'Expresses the Greek ethos of harmony with sacred landscape, directly contrasting with Roman autonomous engineering and interior enclosure.',
    },
    etsaNote: {
      es: 'HARQ 1 · Arq. Clásica I (p. 8) y II (p. 6): Incluye la planta original de Epidauro y la perspectiva griega en la pestaña "Planos ETSA" para cotejarlas con el modelo 3D.',
      en: 'HARQ 1 · Classical Arch. I & II: Includes the original ETSA Epidaurus plan and Greek perspective plates in the "ETSA Plans" tab.',
    },
  },

  vitruviusGeometry: {
    id: 'vitruviusGeometry',
    layer: 'analyticVitruvius',
    code: 'TEA-12',
    name: { es: 'Trazado de Vitruvio (4 Triángulos vs. 3 Cuadrados)', en: 'Vitruvius Book V Geometry (4 Triangles vs. 3 Squares)' },
    subtitle: { es: 'Sistema geométrico de replanteo acústico y radial (Lib. V, 6–7)', en: 'Geometric system governing radial axes & stage depth (Book V, 6–7)' },
    dimensions: { es: '12 vértices sobre el círculo de orchestra (paso angular de 30°)', en: '12 vertices around orchestra circle (30° angular rhythm)' },
    material: { es: 'Diagrama geométrico regulador (triángulos equiláteros / cuadrados)', en: 'Regulating geometric diagram (equilateral triangles / squares)' },
    whatIsIt: {
      es: 'Regla matemática formulada por Vitruvio en el Libro V: en el Teatro Romano (cap. 6) se inscriben 4 triángulos equiláteros en la orchestra cuyos 7 vértices superiores fijan las escaleras (scalaria) de la cavea, el diámetro marca el frente del pulpitum y la base inferior del triángulo opuesto fija la línea exacta de la scaenae frons. En el Teatro Griego (cap. 7) se inscriben 3 cuadrados, haciendo retroceder el proskenion para dejar intacta la orchestra circular.',
      en: 'Vitruvius’s Book V regulating construction: in the Roman Theatre (Ch. 6), 4 inscribed equilateral triangles align the 7 cavea stairways, the diameter sets the pulpitum edge, and the opposite triangle base fixes the scaenae frons. In the Greek Theatre (Ch. 7), 3 inscribed squares push the proskenion back to preserve the full circular orchestra.',
    },
    howItWasBuilt: {
      es: 'Replantado en obra desde el centro de la orchestra con cuerdas y estacas, asegurando una relación armónica exacta entre radio de orchestra, profundidad de escena y ritmo de cuñas.',
      en: 'Struck on site with cords from the orchestra centre, ensuring harmonic proportionality across orchestra, stage, and radial wedges.',
    },
    structuralRole: {
      es: 'Vincula la acústica (armonías musicales antiguas), la geometría estelar de 12 divisiones y el replanteo constructivo real.',
      en: 'Unifies ancient musical harmonics, 12-fold circular symmetry, and practical architectural surveying.',
    },
    etsaNote: {
      es: 'HARQ 1 · Activa "Vitruvio V" y pulsa "Planta 2D" alternando entre "Teatro Romano" y "vs. Teatro Griego" para ver cambiar instantáneamente los 4 triángulos por los 3 cuadrados.',
      en: 'HARQ 1 · Enable "Vitruvius V" in "2D Plan" and switch between Roman and Greek modes to see the 4 triangles transform live into 3 squares.',
    },
  },
};

export const THEATRE_ELEMENT_ORDER = [
  'scaenaeFrons',
  'valvaRegiaStatues',
  'pulpitumStage',
  'stageRoofTornavoz',
  'orchestraFloor',
  'caveaSeating',
  'porticusSummaTemple',
  'outerFacadeMarcellus',
  'radialVaultsAditus',
  'porticusPostScaenam',
  'greekComparisonElements',
  'vitruviusGeometry',
];
