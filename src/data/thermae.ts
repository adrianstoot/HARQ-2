import {
  BilingualText,
  ThermaeElementDetail,
  ThermaeLayerKey,
  ThermaeMode,
} from '@/types/harq';

export const THERMAE_LAYER_ORDER: ThermaeLayerKey[] = [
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

export const THERMAE_LAYER_LABELS: Record<
  ThermaeLayerKey,
  { name: BilingualText; short: BilingualText }
> = {
  caldariumDome: {
    name: { es: 'Cúpula Solar del Caldarium (Ø 35 m · H = 38 m)', en: 'Caldarium Solar Dome (Ø 35 m · H = 38 m)' },
    short: { es: 'Caldarium', en: 'Caldarium' },
  },
  groinVaults: {
    name: { es: '3 Bóvedas de Arista del Frigidarium y Cubiertas', en: 'Frigidarium 3 Groin Vaults & Vaulted Roofs' },
    short: { es: 'Bóvedas Arista', en: 'Groin Vaults' },
  },
  thermalWindows: {
    name: { es: 'Ventanas Termales (Dioclecianas) y Clerestorio', en: 'Thermal Clerestory Windows (Diocletian)' },
    short: { es: 'Clerestorio', en: 'Clerestory' },
  },
  brickMasonry: {
    name: { es: 'Muros Portantes de Ladrillo (Opus Testaceum)', en: 'Structural Brick Masonry (Opus Testaceum)' },
    short: { es: 'Fábrica Ladrillo', en: 'Brick Walls' },
  },
  marbleOrders: {
    name: { es: '8 Columnas Colosales de Granito y Entablamentos', en: '8 Colossal Granite Columns & Entablatures' },
    short: { es: 'Órdenes Granito', en: 'Granite Orders' },
  },
  natatioPools: {
    name: { es: 'Natatio (50 × 22 m), Pilas Frías y Bañeras', en: 'Natatio Pool (50 × 22 m), Plunge Pools & Tubs' },
    short: { es: 'Piscinas / Agua', en: 'Pools & Water' },
  },
  palaestraeWings: {
    name: { es: 'Palestras Simétricas, Exedras, Apodyteria y Sudatoria', en: 'Symmetrical Palaestrae, Exedrae & Sudatoria' },
    short: { es: 'Palestras', en: 'Palaestrae' },
  },
  marbleFloors: {
    name: { es: 'Pavimentos Opus Sectile, Mosaicos y Suspensura', en: 'Opus Sectile Floors, Mosaics & Suspensura' },
    short: { es: 'Pavimentos', en: 'Floors' },
  },
  hypocaustPilae: {
    name: { es: 'Hypocaustum Subterráneo (Pilae y Tubuli Murales)', en: 'Subterranean Hypocaust (Pilae & Wall Tubuli)' },
    short: { es: 'Hypocaustum', en: 'Hypocaust' },
  },
  furnacesTunnels: {
    name: { es: 'Hornos Praefurnia, Calderas y Galerías de Servicio', en: 'Praefurnia Furnaces, Boilers & Service Tunnels' },
    short: { es: 'Hornos / Túneles', en: 'Furnaces' },
  },
  thermalFlowOverlay: {
    name: { es: 'Circuito Térmico 3D (Frío ↔ Caliente) y Eje Simétrico', en: '3D Thermal Circuit (Cold ↔ Hot) & Symmetry Axis' },
    short: { es: 'Flujo Térmico', en: 'Thermal Flow' },
  },
};

export const THERMAE_MODE_INFO: Record<
  ThermaeMode,
  { label: BilingualText; tag: string; summary: BilingualText }
> = {
  intact: {
    label: { es: '216 d.C. (Intactas)', en: 'AD 216 (Intact)' },
    tag: 'BLOQUE CENTRAL 214 × 110 M',
    summary: {
      es: 'Reconstrucción severiana íntegra: secuencia axial de Natatio al aire libre, Frigidarium de 3 bóvedas de arista sobre 8 columnas de granito, Tepidarium, rotonda abovedada del Caldarium y palestras gemelas.',
      en: 'Complete Severan reconstruction: axial sequence of open-air Natatio, 3-bay groin-vaulted Frigidarium on 8 granite columns, Tepidarium, Ø 35 m domed Caldarium, and twin palaestrae.',
    },
  },
  thermalCutaway: {
    label: { es: 'Corte Térmico (Hypocaustum)', en: 'Thermal Cutaway (Hypocaust)' },
    tag: 'INGENIERÍA TÉRMICA 3D',
    summary: {
      es: 'Abre en vivo el cuadrante Sureste del Caldarium y los Sudatoria, exponiendo el bosque subterráneo de pilae de ladrillo, la losa suspensura, los hornos praefurnia encendidos, calderas y chimeneas murales (tubuli).',
      en: 'Opens the SE quadrant of the Caldarium and Sudatoria live in 3D, exposing the subterranean terracotta pilae grid, suspensura floor, glowing praefurnia ovens, bronze boilers, and vertical wall tubuli.',
    },
  },
  ruin: {
    label: { es: 'Ruina Roma (Hoy)', en: 'Rome Ruin (Today)' },
    tag: 'OPUS TESTACEUM MONUMENTAL',
    summary: {
      es: 'Estado actual tras el corte de los acueductos (537 d.C.) y el terremoto del 847: bóvedas de arista y cúpula del Caldarium colapsadas dejando en pie los titánicos pilares de ladrillo, ábsides y mosaicos.',
      en: 'Present-day Roman ruin after the AD 537 aqueduct cut and 847 earthquake: collapsed groin vaults & Caldarium dome leaving the titanic Roman brick piers, apses, and excavated mosaics.',
    },
  },
};

export const THERMAE_CIRCUIT_STAGES: {
  step: string;
  room: BilingualText;
  temp: string;
  role: BilingualText;
}[] = [
  {
    step: '01',
    room: { es: 'Apodyterium y Palestra (Este / Oeste)', en: 'Apodyterium & Palaestra (East / West)' },
    temp: '20 °C · Aire libre',
    role: { es: 'Vestuarios con taquillas, untado con aceite (unctorium) y ejercicio físico en los grandes patios porticados antes del baño.', en: 'Locker changing rooms, oiling (unctorium), and athletic exercise in the twin colonnaded palaestra courtyards.' },
  },
  {
    step: '02',
    room: { es: 'Sudatoria / Laconica (Fachada Sur)', en: 'Sudatoria / Laconica (South Wing)' },
    temp: '55–65 °C · Calor seco',
    role: { es: 'Salas de sudación intensa orientadas al Suroeste con doble calentamiento: hypocaustum bajo el suelo y tubuli en los muros.', en: 'Southwest-facing sweat rooms heated both beneath the floor (hypocaust) and inside the walls (terracotta tubuli).' },
  },
  {
    step: '03',
    room: { es: 'Caldarium (Rotonda Solar Ø 35 m)', en: 'Caldarium (Ø 35 m Solar Rotunda)' },
    temp: '42–50 °C · Vapor',
    role: { es: 'Clímax térmico del conjunto: rotonda abovedada casi tan grande como el Panteón con 7 bañeras calientes perimetrales y pila circular central.', en: 'Thermal climax: concrete-domed rotunda nearly matching the Pantheon, ringed by 7 hot recessed immersion pools and a central basin.' },
  },
  {
    step: '04',
    room: { es: 'Tepidarium (Sala de Transición)', en: 'Tepidarium (Transition Hall)' },
    temp: '30–35 °C · Templado',
    role: { es: 'Cámara intermedia abovedada con dos pilas templadas laterales que aclimataban el cuerpo entre el calor del Caldarium y el frío.', en: 'Vaulted transitional chamber with twin warm side pools acclimatizing bathers between the Caldarium heat and cold water.' },
  },
  {
    step: '05',
    room: { es: 'Frigidarium (3 Bóvedas de Arista) y Natatio', en: 'Frigidarium (3 Groin Vaults) & Natatio' },
    temp: '14–18 °C · Agua fría',
    role: { es: 'Corazón cívico monumental (58 × 24 × 38 m) con 4 pilas frías bajo bóvedas de arista, culminando en la gran piscina olímpica descubierta (Natatio).', en: 'Cathedral-scale civic nave (58 × 24 × 38 m) with 4 cold plunge pools beneath 3 groin vaults, culminating in the open-air Natatio.' },
  },
];

export const THERMAE_ELEMENT_ORDER = [
  'frigidariumGroinVaults',
  'caldariumSolarDome',
  'hypocaustPilaeSystem',
  'praefurniaBoilersTunnels',
  'natatioNymphaeum',
  'tepidariumHall',
  'graniteCorinthianOrders',
  'thermalClerestoryWindows',
  'palaestraeGymnasia',
  'sudatoriaLaconica',
  'opusSectileMosaics',
  'thermalSymmetryAxis',
] as const;

export const THERMAE_ELEMENTS: Record<string, ThermaeElementDetail> = {
  frigidariumGroinVaults: {
    id: 'frigidariumGroinVaults',
    layer: 'groinVaults',
    code: 'TER-01',
    name: { es: 'Frigidarium (Nave Central de 3 Bóvedas de Arista)', en: 'Frigidarium (Central Nave of 3 Groin Vaults)' },
    subtitle: { es: 'El gran espacio catedralicio romano que inspiró la Basílica de Majencio', en: 'Cathedral-scale Roman vaulted nave inspiring the Basilica of Maxentius' },
    dimensions: { es: '58 × 24 m · Clave a H = 38 m · 3 crujías cuadradas de ~19 m', en: '58 × 24 m · Crown at H = 38 m · 3 square bays of ~19 m' },
    material: { es: 'Hormigón romano (opus caementicium) aligerado con toba y pómez + estuco casetonado', en: 'Graded Roman concrete (opus caementicium) with tufa/pumice + coffered stucco' },
    whatIsIt: {
      es: 'Salón monumental de reunión y baño frío situado en el cruce exacto de los dos ejes de simetría de las termas. Sus 3 gigantescas bóvedas de arista concentran las cargas en 8 puntos discretos.',
      en: 'Monumental civic gathering and cold-bath hall at the exact intersection of both symmetry axes. Its 3 colossal groin vaults concentrate loads onto 8 discrete piers.',
    },
    howItWasBuilt: {
      es: 'Ejecutadas sobre colosales cimbras de madera mediante hormigón por tongadas (más ligero en la clave) y arriostradas por nervaduras de ladrillo (costillas). En las 4 esquinas se abren grandes pilas de inmersión fría.',
      en: 'Poured over immense timber centering in graded concrete layers stiffened by brick ribs, flanked in the 4 corners by sunken marble cold-plunge pools.',
    },
    structuralRole: {
      es: 'Concentrar el empuje en 8 contrafuertes transversales liberó los muros altos laterales para abrir enormes ventanas semicirculares (ventanas termales), logrando una iluminación cenital sin precedentes.',
      en: 'Channeling thrusts into 8 transverse buttress piers freed the upper lunettes for huge semicircular thermal windows — revolutionizing interior Roman light.',
    },
    etsaNote: {
      es: 'HARQ 1: En los apuntes se destaca que este mismo esquema estructural de 3 bóvedas de arista + contrafuertes transversales pasó directamente a la Basílica de Majencio (#05) y siglos después a las grandes estaciones ferroviarias y catedrales.',
      en: 'HARQ 1 exam link: this exact 3-bay groin-vault + transverse buttress system directly generated the Basilica of Maxentius (#05) and later Gothic vaulted bays.',
    },
  },
  caldariumSolarDome: {
    id: 'caldariumSolarDome',
    layer: 'caldariumDome',
    code: 'TER-02',
    name: { es: 'Caldarium (Rotonda Solar Abovedada Ø 35 m)', en: 'Caldarium (Ø 35 m Domed Solar Rotunda)' },
    subtitle: { es: 'Cúpula de hormigón casi tan grande como el Panteón proyectada al sol', en: 'Concrete dome nearly matching the Pantheon projecting toward the sun' },
    dimensions: { es: 'Diámetro interior 35,0 m · Altura H ≈ 38 m · 8 pilares radiales', en: 'Interior diameter 35.0 m · Height H ≈ 38 m · 8 radial piers' },
    material: { es: 'Opus caementicium con ánforas de aligeramiento, pilares de ladrillo y mármoles', en: 'Opus caementicium lightened with hollow amphorae, brick piers & marbles' },
    whatIsIt: {
      es: 'Cámara de baño caliente proyectada fuera de la fachada Suroeste para captar la máxima radiación solar de la tarde. Albergaba una gran pila circular central y 7 bañeras rectangulares calientes entre sus 8 pilares.',
      en: 'Hot-bath rotunda projecting boldly from the SW facade to trap afternoon Mediterranean sun, housing a central circular hot pool and 7 peripheral immersion tubs.',
    },
    howItWasBuilt: {
      es: 'A diferencia del tambor continuo macizo del Panteón, la cúpula del Caldarium apoyaba sobre 8 gigantescos pilares aislados de ladrillo unidos por arcos, permitiendo abrir un anillo continuo de grandes ventanales acristalados.',
      en: 'Unlike the Pantheon’s continuous drum, the Caldarium dome sprang from 8 freestanding brick piers joined by arches, permitting a sun-drenched ring of glazed arched windows.',
    },
    structuralRole: {
      es: 'Las ánforas huecas insertadas en los riñones de la cúpula reducían el peso muerto y el empuje horizontal sobre los 8 pilares perimetrales.',
      en: 'Hollow terracotta amphorae embedded in the dome haunches reduced dead weight and lateral thrust on the 8 isolated piers.',
    },
    etsaNote: {
      es: 'Activa el modo «Corte Térmico (Hypocaustum)» o «Sección» para ver cómo todo el pavimento del Caldarium flota sobre pilae de ladrillo calentadas por hornos inferiores.',
      en: 'Switch to "Thermal Cutaway (Hypocaust)" or "Section" to see the entire Caldarium floor floating on brick pilae above glowing subterranean ovens.',
    },
  },
  hypocaustPilaeSystem: {
    id: 'hypocaustPilaeSystem',
    layer: 'hypocaustPilae',
    code: 'TER-03',
    name: { es: 'Hypocaustum, Pilae, Suspensura y Tubuli Murales', en: 'Hypocaust, Pilae, Suspensura & Wall Tubuli' },
    subtitle: { es: 'Calefacción radiante por suelo y paredes descrita por Vitruvio (V.10)', en: 'Radiant floor & wall central heating codified by Vitruvius (V.10)' },
    dimensions: { es: 'Cámara subterránea H = 1,4–2,2 m · Pilae de ladrillo bessales cada 60 cm', en: 'Subfloor plenum H = 1.4–2.2 m · Terracotta bessales pilae every 60 cm' },
    material: { es: 'Ladrillos refractarios (bessales/bipedales), hormigón cocciopesto y tubos cerámicos tubuli', en: 'Refractory bessales/bipedales bricks, waterproof cocciopesto & ceramic tubuli' },
    whatIsIt: {
      es: 'Sistema integral de climatización subterránea: el pavimento de mármol (suspensura) apoya sobre un bosque regular de columnillas de ladrillo (pilae) formando una cámara hueca por donde circulan los gases calientes de los hornos.',
      en: 'Integrated radiant heating plenum: the marble-and-concrete floor (suspensura) sits atop a dense grid of terracotta brick stacks (pilae), allowing superheated furnace gases to flow beneath.',
    },
    howItWasBuilt: {
      es: 'Para que el aire caliente no se estancara bajo el suelo, los muros de las salas calientes estaban revestidos interiormente con columnas continuas de tubos rectangulares de terracota (tubuli) que actuaban como tiro y radiadores verticales hasta las bóvedas.',
      en: 'To create continuous draft and heat the walls as well, hollow rectangular terracotta box-flues (tubuli) lined the inner masonry faces, carrying hot exhaust gases upward to roof vents.',
    },
    structuralRole: {
      es: 'Mantenía suelos y paredes a 40–55 °C de forma constante sin que entrase jamás humo en las salas de baño (los bañistas debían calzar sandalias de madera).',
      en: 'Sustained 40–55 °C floor and wall temperatures cleanly without smoke ever entering the bathing halls (bathers wore wooden clogs).',
    },
    etsaNote: {
      es: 'Pulsa la cámara «Hypocaustum» y activa «Corte Térmico (Hypocaustum)» para inspeccionar en primer plano las pilae, la losa suspensura y los tubuli ascendentes.',
      en: 'Select the "Hypocaust" camera and "Thermal Cutaway" mode to inspect the pilae stacks, suspensura floor, and vertical wall tubuli up close.',
    },
  },
  praefurniaBoilersTunnels: {
    id: 'praefurniaBoilersTunnels',
    layer: 'furnacesTunnels',
    code: 'TER-04',
    name: { es: 'Hornos Praefurnia, Calderas Testudines y Criptopórticos', en: 'Praefurnia Furnaces, Bronze Boilers & Service Tunnels' },
    subtitle: { es: 'La «ciudad invisible» subterránea de 50 hornos y galerías de carros', en: 'The invisible subterranean city of 50 furnaces & cart tunnels' },
    dimensions: { es: 'Galerías abovedadas de 6 m de ancho · ~50 hornos praefurnia + molinos', en: '6 m wide vaulted service galleries · ~50 wood-fired praefurnia ovens' },
    material: { es: 'Ladrillo refractario, bóvedas de hormigón, calderas de bronce/plomo y tuberías fistulae', en: 'Refractory brick, concrete vaults, bronze/lead boilers & lead fistulae pipes' },
    whatIsIt: {
      es: 'Red subterránea de dos niveles oculta bajo todo el complejo por donde cientos de esclavos transportaban toneladas de leña en carros y operaban los hornos (praefurnia) y calderas de agua sin cruzarse jamás con los ciudadanos.',
      en: 'Two-level subterranean logistics network hidden beneath the entire complex where workers hauled timber fuel by cart and stoked ~50 furnaces completely unseen by bathers.',
    },
    howItWasBuilt: {
      es: 'Sobre cada boca de horno (praefurnium) se instalaban tres grandes calderas cilíndricas escalonadas (miliaria / testudines de bronce para agua fría, templada y caliente) conectadas por gravedad según el esquema de Vitruvio V.10.',
      en: 'Above each furnace mouth sat tiered cylindrical bronze boilers (cold, tepid, and hot vessels interconnected by gravity, following Vitruvius Book V.10).',
    },
    structuralRole: {
      es: 'Separaba radicalmente el mundo servil, ruidoso e industrial (leña, cenizas, drenajes y molinos hidráulicos) del palacio marmóreo superior dedicado al ocio.',
      en: 'Completely segregated noisy industrial operations (fuel carts, ash, drainage, water mills) from the serene marble leisure palace overhead.',
    },
    etsaNote: {
      es: 'Además de calentar las termas, los sótanos albergaban el mayor Mitreo conservado de Roma y molinos accionados por el agua sobrante de las piscinas.',
      en: 'The subterranean galleries also housed Rome’s largest preserved Mithraeum and water-powered grain mills driven by bath runoff.',
    },
  },
  natatioNymphaeum: {
    id: 'natatioNymphaeum',
    layer: 'natatioPools',
    code: 'TER-05',
    name: { es: 'Natatio (Piscina Olímpica) y Pantalla Nymphaeum', en: 'Natatio (Open-Air Pool) & Nymphaeum Screen Wall' },
    subtitle: { es: 'Piscina descubierta de 50 × 22 m con telón escenográfico de mármol', en: 'Open-air 50 × 22 m swimming pool framed by a theatrical marble screen' },
    dimensions: { es: '50 × 22 m · Profundidad 1,35 m · Fachada Sur de 3 cuerpos con nichos', en: '50 × 22 m · Depth 1.35 m · 3-story niched marble screen facade' },
    material: { es: 'Mármol blanco impermeable, columnas de granito, estatuas y bronce dorado', en: 'Waterproof white marble lining, granite columns, statues & gilded bronze' },
    whatIsIt: {
      es: 'Gran piscina rectangular descubierta situada en el eje Norte de las termas, alimentada continuamente por un ramal propio del acueducto Aqua Marcia (Aqua Antoniniana).',
      en: 'Monumental open-air swimming basin on the North axis, continuously fed by a dedicated branch of the Aqua Marcia aqueduct (Aqua Antoniniana).',
    },
    howItWasBuilt: {
      es: 'Su muro Sur, que la separa del Frigidarium, se trató como una monumental scaenae frons teatral con exedras semicirculares, parejas de columnas corintias y 18 nichos con estatuas reflejadas en el agua.',
      en: 'Its South backing wall separating it from the Frigidarium was composed like a theatre scaenae frons with curved exedrae, paired Corinthian columns, and 18 statue niches mirrored in the water.',
    },
    structuralRole: {
      es: 'Cerraba el recorrido termal al aire libre refrescando el cuerpo y ofreciendo un gran espejo de agua monumental al sol.',
      en: 'Crowned the bathing ritual in open air while creating a dazzling luminous mirror reflecting the sky and marble facade.',
    },
    etsaNote: {
      es: 'Pulsa la cámara «Natatio» para contemplar el telón escenográfico marmóreo reflejándose sobre la piscina de 50 metros.',
      en: 'Select the "Natatio" camera preset to inspect the theatrical marble nymphaeum screen facing the 50-meter swimming pool.',
    },
  },
  tepidariumHall: {
    id: 'tepidariumHall',
    layer: 'groinVaults',
    code: 'TER-06',
    name: { es: 'Tepidarium (Cámara Templada Intermedia)', en: 'Tepidarium (Transitional Warm Hall)' },
    subtitle: { es: 'Articulación espacial y climática entre el Frigidarium y el Caldarium', en: 'Spatial & climatic hinge linking Frigidarium and Caldarium' },
    dimensions: { es: '22 × 18 m · Altura ≈ 22 m · 2 pilas laterales templadas', en: '22 × 18 m · Height ≈ 22 m · Twin lateral warm plunge pools' },
    material: { es: 'Bóveda de arista de hormigón, estucos polícromos y bañeras revestidas en mármol', en: 'Concrete groin vault, painted stucco & marble-lined plunge pools' },
    whatIsIt: {
      es: 'Sala abovedada de escala más íntima que conecta axialmente el gigantesco Frigidarium frío con la rotonda abrasadora del Caldarium.',
      en: 'Intimately scaled vaulted chamber axially linking the soaring cold Frigidarium to the intense solar heat of the Caldarium rotunda.',
    },
    howItWasBuilt: {
      es: 'Calentada suavemente por un hypocaustum secundario (a menor temperatura que el Caldarium) y flanqueada por dos pilas templadas elevadas sobre gradas.',
      en: 'Gently warmed by a secondary hypocaust circuit and flanked by twin elevated warm marble immersion basins.',
    },
    structuralRole: {
      es: 'Actúa como esclusa térmica que evita pérdidas bruscas de calor del Caldarium hacia la enorme nave fría del Frigidarium.',
      en: 'Functions as a thermal airlock preventing heat loss from the Caldarium into the vast unheated Frigidarium nave.',
    },
    etsaNote: {
      es: 'En la vista «Sección» se percibe claramente el contraste dramático de escala: catedral de 38 m → esclusa íntima de 22 m → rotonda solar de 38 m.',
      en: 'In "Section" view you can immediately read the dramatic spatial rhythm: 38 m cathedral nave → 22 m hinge hall → 38 m solar dome.',
    },
  },
  graniteCorinthianOrders: {
    id: 'graniteCorinthianOrders',
    layer: 'marbleOrders',
    code: 'TER-07',
    name: { es: '8 Columnas Colosales de Granito Egipcio y Entablamentos', en: '8 Colossal Egyptian Granite Columns & Entablatures' },
    subtitle: { es: 'Orden corintio gigantesco articulando el arranque de las bóvedas de arista', en: 'Giant Corinthian order articulating the springing of the groin vaults' },
    dimensions: { es: '8 monolitos de H ≈ 14,5 m · Ø 1,65 m · Peso ≈ 100 toneladas cada fuste', en: '8 monoliths H ≈ 14.5 m · Ø 1.65 m · ~100 tons per granite shaft' },
    material: { es: 'Granito gris/rojo de Egipto (Mons Claudianus / Asuán), capiteles corintios de Carrara', en: 'Egyptian gray/red granite monoliths with white Carrara Corinthian capitals' },
    whatIsIt: {
      es: 'Ocho gigantescas columnas corintias exentas adosadas delante de los grandes pilares de ladrillo del Frigidarium, coronadas por trozos de entablamento resaltado (ressauts) de los que visualmente parecen nacer las bóvedas.',
      en: 'Eight colossal freestanding Corinthian columns standing before the Frigidarium brick piers, crowned by projecting ressauted entablatures from which the groin vaults visually spring.',
    },
    howItWasBuilt: {
      es: 'Importadas desde Egipto en barcazas especiales por el Tíber. Una de estas columnas originales aún sigue en pie hoy en la Piazza Santa Trinita de Florencia (donada por Pío IV a Cosme de Médici en 1563).',
      en: 'Shipped from Egyptian quarries up the Tiber. One original Caracalla monolith still stands in Florence’s Piazza Santa Trinita (gifted by Pope Pius IV to Cosimo de’ Medici in 1563).',
    },
    structuralRole: {
      es: 'Función dual: transmiten parte de la carga vertical de las aristas de la bóveda y humanizan mediante el lenguaje clásico griego la titánica masa estructural de hormigón romano.',
      en: 'Dual role: carry partial vertical vault loads while translating colossal Roman concrete engineering into legible classical proportion.',
    },
    etsaNote: {
      es: 'Observa el grabado oficial de ETSA en la pestaña «Planos ETSA» junto a la vista 3D «Frigidarium»: los entablamentos resaltados sobre columnas corintias son la firma visual de las termas imperiales.',
      en: 'Compare the official ETSA engraving in the "ETSA Plates" tab beside the 3D "Frigidarium" preset: ressauted entablatures atop giant granite columns define imperial bath interiors.',
    },
  },
  thermalClerestoryWindows: {
    id: 'thermalClerestoryWindows',
    layer: 'thermalWindows',
    code: 'TER-08',
    name: { es: 'Ventanas Termales (Dioclecianas) de Clerestorio', en: 'Thermal (Diocletian) Clerestory Windows' },
    subtitle: { es: 'Grandes lunetos semicirculares tripartitos sobre las cubiertas laterales', en: 'Monumental triple-mullioned semicircular lunette windows' },
    dimensions: { es: 'Luz ≈ 16 m × altura 8 m · Parteluz tripartito con celosías de bronce y vidrio', en: 'Span ≈ 16 m × height 8 m · Triple-divided bronze & glass mullions' },
    material: { es: 'Arcos de ladrillo, montantes de mármol/bronce y placas translúcidas de vidrio soplado', en: 'Brick relieving arches, marble/bronze mullions & translucent blown glass' },
    whatIsIt: {
      es: 'Aberturas semicirculares colosales situadas en lo alto de los muros del Frigidarium, bajo el intradós de las bóvedas de arista y por encima de los tejados de las estancias adyacentes.',
      en: 'Colossal semicircular lunette openings placed high in the Frigidarium nave walls beneath the groin vault arches, rising cleanly above surrounding roofs.',
    },
    howItWasBuilt: {
      es: 'Divididas en 3 vanos mediante dos montantes verticales (ventana termal o diocleciana), cerradas con bastidores de bronce acristalados que dejaban entrar el sol reteniendo el calor interior.',
      en: 'Divided into three lights by twin vertical mullions (the famous "thermal" or "Diocletian" window), glazed in bronze frames to flood the hall with sun while retaining warmth.',
    },
    structuralRole: {
      es: 'Solo posibles gracias a la bóveda de arista (que descarga el muro de luneto); sería imposible abrirlas bajo una bóveda de cañón continua.',
      en: 'Made structurally possible solely by the groin vault (which relieves the lunette wall of load) — impossible under a continuous barrel vault.',
    },
    etsaNote: {
      es: 'Palladio recuperaría siglos después esta misma «ventana termal» en sus villas e iglesias venecianas (Il Redentore, San Giorgio Maggiore), clave de HARQ 1 Renacimiento.',
      en: 'Palladio revived this exact "thermal window" in his Renaissance villas and Venetian churches (Il Redentore, San Giorgio Maggiore) — directly linking HARQ 1 Rome to Renaissance!',
    },
  },
  palaestraeGymnasia: {
    id: 'palaestraeGymnasia',
    layer: 'palaestraeWings',
    code: 'TER-09',
    name: { es: 'Palestras Simétricas (Este y Oeste), Exedras y Apodyteria', en: 'Symmetrical Palaestrae (East & West), Exedrae & Apodyteria' },
    subtitle: { es: 'Patios gimnásticos gemelos con columnatas y mosaicos de atletas', en: 'Twin open-air colonnaded gymnasia with famous athlete mosaics' },
    dimensions: { es: '2 patios de 50 × 28 m + exedras semicirculares Ø 20 m + vestuarios', en: '2 courtyards of 50 × 28 m + Ø 20 m semicircular exedrae + changing halls' },
    material: { es: 'Columnas de mármol giallo antico/granito, mosaicos de teselas y bóvedas de cañón', en: 'Giallo antico/granite columns, tessellated mosaics & barrel vaults' },
    whatIsIt: {
      es: 'Dos grandes patios deportivos idénticos situados en los extremos Este y Oeste del bloque central, rodeados en tres lados por pórticos cubiertos y abiertos hacia enormes exedras semicirculares de lectura y descanso.',
      en: 'Twin mirror-image athletic courtyards anchoring the East and West wings, bordered on three sides by covered porticoes opening into giant semicircular reading/lounging exedrae.',
    },
    howItWasBuilt: {
      es: 'Los pavimentos de las exedras estaban decorados con los célebres mosaicos polícromos de atletas y gladiadores (hoy conservados en los Museos Vaticanos). Los vestuarios (apodyteria) conectaban las entradas Norte con las palestras.',
      en: 'The exedrae pavements featured the celebrated polychrome portraits of Roman athletes (now in the Vatican Museums). Twin apodyteria connected the North entrances directly to the courts.',
    },
    structuralRole: {
      es: 'Equilibran compositivamente la fachada de 214 m y demuestran que las termas imperiales eran auténticos centros culturales y cívicos (deporte, filosofía, bibliotecas y negocios), no solo baños.',
      en: 'Balance the 214 m symmetrical plan while proving imperial thermae functioned as civic cultural campuses (athletics, philosophy, libraries, social life), not merely baths.',
    },
    etsaNote: {
      es: 'Compara en «Planta 2D» la simetría especular perfecta de ambas palestras y sus exedras exactamente como aparece en la lámina oficial de Arq. Clásica II.',
      en: 'Inspect the mirror symmetry of both palaestrae and semicircular exedrae in "2D Plan" directly alongside the official ETSA plan.',
    },
  },
  sudatoriaLaconica: {
    id: 'sudatoriaLaconica',
    layer: 'palaestraeWings',
    code: 'TER-10',
    name: { es: 'Sudatoria y Laconica (Salas Solares de Sauna Sur)', en: 'Sudatoria & Laconica (South Solar Sweat Chambers)' },
    subtitle: { es: 'Batería simétrica de salas cálidas flanqueando el Caldarium al Suroeste', en: 'Symmetrical heated dry-sauna rooms flanking the Caldarium' },
    dimensions: { es: '4 cámaras abovedadas (2 por ala) + 2 salas elípticas en esquina Sur', en: '4 vaulted heated chambers (2 per wing) + 2 elliptical South corner halls' },
    material: { es: 'Muros dobles con tubuli, bóvedas de cañón/arista y ventanales orientados al sol', en: 'Double-skin tubuli walls, concrete vaults & sun-facing glazed apertures' },
    whatIsIt: {
      es: 'Serie de estancias de calor seco intenso dispuestas a ambos lados del Caldarium a lo largo de toda la fachada Suroeste, aprovechando el asoleamiento invernal y la proximidad directa de la red de hornos.',
      en: 'Chain of dry-heat sweat chambers lining the entire Southwest facade on both sides of the Caldarium, maximizing passive solar gain and furnace proximity.',
    },
    howItWasBuilt: {
      es: 'Todas descansan sobre la misma plataforma continua de hypocaustum que el Caldarium, permitiendo regular temperaturas crecientes según la sala.',
      en: 'All rest atop the continuous southern hypocaust plenum shared with the Caldarium, creating graded heat zones.',
    },
    structuralRole: {
      es: 'Concentrar todos los espacios calientes en el borde Sur optimizaba drásticamente el consumo de leña y centralizaba los túneles de servicio subterráneos.',
      en: 'Clustering every heated room along the South edge minimized fuel loss and consolidated subterranean furnace logistics.',
    },
    etsaNote: {
      es: 'Vitruvio (Lib. V.10) prescribía orientar las salas calientes al Suroeste para aprovechar el sol desde mediodía hasta el atardecer, hora habitual del baño romano.',
      en: 'Vitruvius (Book V.10) explicitly mandated Southwest orientation for heated bath rooms to harness solar warmth from midday to evening — prime Roman bathing hours.',
    },
  },
  opusSectileMosaics: {
    id: 'opusSectileMosaics',
    layer: 'marbleFloors',
    code: 'TER-11',
    name: { es: 'Pavimentos Polícromos (Opus Sectile y Mosaicos)', en: 'Polychrome Pavements (Opus Sectile & Mosaics)' },
    subtitle: { es: 'Mármoles importados de todo el Imperio sobre mortero hidráulico', en: 'Imported Imperial marbles laid over waterproof hydraulic mortar' },
    dimensions: { es: 'Más de 18.000 m² de pavimentos marmóreos y mosaicos geométricos', en: 'Over 18,000 m² of polychrome marble & geometric mosaic flooring' },
    material: { es: 'Pórfido rojo, serpentino verde, giallo antico, mármol pavonazzetto y teselas', en: 'Red porphyry, green serpentine, giallo antico, pavonazzetto & tesserae' },
    whatIsIt: {
      es: 'Lujosa piel cromática que recubría por completo la tosca estructura de hormigón y ladrillo: discos de pórfido y cuadrados marmóreos (opus sectile) en el Frigidarium y mosaicos marinos/geométricos en palestras.',
      en: 'Sumptuous polychrome skin clothing the raw brick-and-concrete shell: porphyry discs & marble opus sectile in the Frigidarium, geometric/marine mosaics in the palaestrae.',
    },
    howItWasBuilt: {
      es: 'Colocados sobre varias capas de opus signinum (mortero hidráulico con polvo de teja machacada) que impedía filtraciones de agua hacia los hypocaustos y bóvedas inferiores.',
      en: 'Bedded in multi-layer waterproof opus signinum (crushed-tile hydraulic mortar) preventing moisture seepage into subfloor hypocausts.',
    },
    structuralRole: {
      es: 'En las salas calientes, el espesor de 30–40 cm de la losa suspensura acumulaba enorme inercia térmica, irradiando calor suave y uniforme durante horas.',
      en: 'In heated rooms, the 30–40 cm suspensura slab provided massive thermal inertia, radiating even heat for hours.',
    },
    etsaNote: {
      es: 'Recuerda el contraste clásico de HARQ 1: al igual que en el Panteón, el exterior era de ladrillo/estuco sobrio mientras el interior desplegaba todo el lujo cromático del Imperio.',
      en: 'Key HARQ 1 theme: just like the Pantheon, a sober brick/stucco exterior concealed a jewel-box interior of imported Imperial marbles.',
    },
  },
  thermalSymmetryAxis: {
    id: 'thermalSymmetryAxis',
    layer: 'thermalFlowOverlay',
    code: 'TER-12',
    name: { es: 'Composición Biaxial Simétrica y Circuito Térmico 3D', en: 'Biaxial Symmetry & 3D Thermal Circuit' },
    subtitle: { es: 'Método clásico imperial de ejes monumentales y visuales largas', en: 'Imperial composition of monumental symmetry axes & long vistas' },
    dimensions: { es: 'Eje térmico N–S = 110 m · Eje transversal E–O = 214 m', en: 'N–S thermal axis = 110 m · E–W transverse axis = 214 m' },
    material: { es: 'Diagrama analítico 3D (azul frío ↔ violeta templado ↔ rojo caliente)', en: '3D analytical diagram (cold blue ↔ tepid violet ↔ hot red)' },
    whatIsIt: {
      es: 'Esquema compositivo maestro de las grandes termas imperiales (inaugurado en Trajano y perfeccionado en Caracalla y Diocleciano): un eje central único de agua (Natatio–Frigidarium–Tepidarium–Caldarium) flanqueado por dos mitades perfectamente especulares.',
      en: 'Master plan of imperial thermae (pioneered by Trajan and perfected in Caracalla & Diocletian): a singular central water axis flanked by twin mirror-image leisure wings.',
    },
    howItWasBuilt: {
      es: 'Esta duplicación simétrica permitía absorber hasta 1.600 bañistas simultáneos (más de 6.000 al día) sin cuellos de botella ni aglomeraciones en vestuarios o palestras.',
      en: 'This bilateral duplication accommodated up to 1,600 simultaneous bathers (6,000+ daily) without crowding bottlenecks in locker halls or gymnasia.',
    },
    structuralRole: {
      es: 'Crea grandiosas perspectivas visuales cruzadas a través de pantallas de columnas que multiplican la sensación de inmensidad del espacio interior romano.',
      en: 'Generates sweeping cross-axial vistas through colossal colonnade screens, amplifying the grandeur of Roman interior space.',
    },
    etsaNote: {
      es: 'Activa el botón «Flujo Térmico» en Capas Constructivas para visualizar las trayectorias de agua fría, gases calientes ascendentes y los ejes de simetría.',
      en: 'Toggle "Thermal Flow" in Construction Layers to visualize cold water circulation, rising furnace heat convection, and both symmetry axes.',
    },
  },
};
