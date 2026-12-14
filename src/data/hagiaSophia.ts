import {
  BilingualText,
  HagiaElementDetail,
  HagiaLayerKey,
  HagiaMode,
} from '@/types/harq';

export const HAGIA_LAYER_ORDER: HagiaLayerKey[] = [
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

export const HAGIA_LAYER_LABELS: Record<
  HagiaLayerKey,
  { name: BilingualText; short: BilingualText }
> = {
  mainDome40: {
    name: { es: 'Cúpula Flotante (Ø 31,2 m · 40 Nervios y 40 Ventanas)', en: 'Floating Ribbed Dome (Ø 31.2 m · 40 Ribs & 40 Windows)' },
    short: { es: 'Cúpula 40 Vent.', en: '40-Win Dome' },
  },
  pendentivesArches: {
    name: { es: '4 Pechinas Esféricas y 4 Grandes Arcos Torales', en: '4 Spherical Pendentives & 4 Great Arches' },
    short: { es: 'Pechinas 3D', en: 'Pendentives' },
  },
  halfDomesExedrae: {
    name: { es: '2 Semicúpulas, 4 Exedras y Ábside Oriental', en: '2 Half-Domes, 4 Exedrae & East Sanctuary Apse' },
    short: { es: 'Semicúpulas', en: 'Half-Domes' },
  },
  mainPiersButtresses: {
    name: { es: '4 Pilares Principales de Caliza y 4 Contrafuertes', en: '4 Ashlar Main Piers & 4 Giant Buttress Towers' },
    short: { es: 'Pilares / Contr.', en: 'Piers' },
  },
  tympanaCurtainWalls: {
    name: { es: 'Tímpanos Cortina Norte/Sur (Muros con 24 Ventanales)', en: 'North/South Curtain Tympana (24 Arched Windows)' },
    short: { es: 'Tímpanos Luz', en: 'Tympana' },
  },
  colonnadesGalleries: {
    name: { es: 'Columnatas (Verde Antico/Pórfido) y Tribunas', en: 'Colonnades (Verde Antico/Porphyry) & Galleries' },
    short: { es: 'Tribunas', en: 'Galleries' },
  },
  aislesNarthex: {
    name: { es: 'Naves Laterales Abovedadas y Doble Nártex', en: 'Vaulted Side Aisles & Double Narthex' },
    short: { es: 'Naves / Nártex', en: 'Aisles / Narthex' },
  },
  marbleFloorsRevetment: {
    name: { es: 'Pavimento de Mármol Proconnesio y Omphalion', en: 'Proconnesian Marble Floor & Imperial Omphalion' },
    short: { es: 'Pavimento', en: 'Floor' },
  },
  leadRoofsShell: {
    name: { es: 'Cubiertas de Plomo y Contrafuertes Exteriores', en: 'Lead Exterior Roofs & Outer Buttresses' },
    short: { es: 'Cubiertas Plomo', en: 'Lead Roofs' },
  },
  ottomanMinarets: {
    name: { es: '4 Minaretes Otomanos (H ≈ 60 m) y Medallones', en: '4 Ottoman Minarets (H ≈ 60 m) & Calligraphic Roundels' },
    short: { es: '4 Minaretes', en: '4 Minarets' },
  },
  thrustOverlay: {
    name: { es: 'Diagrama 3D de Empujes (Cúpula → Pechinas → Apoyos)', en: '3D Structural Thrust Flow (Dome → Pendentives → Supports)' },
    short: { es: 'Empujes 3D', en: '3D Thrusts' },
  },
};

export const HAGIA_MODE_INFO: Record<
  HagiaMode,
  { label: BilingualText; tag: string; summary: BilingualText }
> = {
  byzantine562: {
    label: { es: '562 d.C. (Bizancio)', en: 'AD 562 (Byzantium)' },
    tag: 'JUSTINIANO · ANTEMIO E ISIDORO',
    summary: {
      es: 'La Gran Iglesia imperial tras la reconstrucción peraltada de la cúpula por Isidoro el Joven (562 d.C.): mosaicos de oro, luz difusa de 40 ventanas basales, cruz bizantina y ausencia de minaretes.',
      en: 'Justinian’s Great Church after Isidore the Younger’s steeper 562 AD ribbed dome rebuild: radiant gold mosaics, 40-window halo of light, Byzantine cross finial, and pure pre-Ottoman volume.',
    },
  },
  structuralCutaway: {
    label: { es: 'Corte Pechinas + Empujes', en: 'Pendentives & Thrusts 3D' },
    tag: 'ESQUELETO ESTRUCTURAL 3D',
    summary: {
      es: 'Secciona el cuadrante Sur para desnudar las 4 pechinas esféricas, los 4 arcos torales y el flujo 3D de empujes hacia las semicúpulas (eje E–O) y los contrafuertes masivos (eje N–S).',
      en: 'Cuts away the South flank to expose the 4 spherical pendentives, 4 great arches, and live 3D thrust vectors channeling dome loads into East/West half-domes and North/South buttresses.',
    },
  },
  istanbul: {
    label: { es: 'Estambul (4 Minaretes)', en: 'Istanbul (4 Minarets)' },
    tag: 'TRANSFORMACIÓN OTOMANA · SINAN',
    summary: {
      es: 'Silueta icónica actual tras la transformación en mezquita imperial (1453) y el refuerzo sísmico de Mimar Sinan (s. XVI): 4 esbeltos minaretes (H ≈ 60 m), media luna y medallones caligráficos.',
      en: 'Iconic modern Istanbul landmark following the 1453 mosque conversion and Mimar Sinan’s 16th-c. buttressing: 4 slender minarets (H ≈ 60 m), crescent finial, and colossal calligraphic roundels.',
    },
  },
};

export const PANTHEON_VS_HAGIA_MATRIX: {
  criterion: BilingualText;
  pantheon: BilingualText;
  hagia: BilingualText;
}[] = [
  {
    criterion: { es: 'Planta y apoyo de la cúpula', en: 'Plan & dome support' },
    pantheon: { es: 'Tambor cilíndrico continuo de 6,2 m de espesor (planta circular).', en: 'Continuous 6.2 m thick cylindrical drum (circular plan).' },
    hagia: { es: 'Planta cuadrada de 31,2 m resuelta sobre solo 4 pilares mediante 4 pechinas esféricas.', en: '31.2 m square crossing supported on just 4 piers via 4 spherical pendentives.' },
  },
  {
    criterion: { es: 'Diámetro y altura a clave', en: 'Span & crown height' },
    pantheon: { es: 'Ø 43,3 m · Clave a H = 43,3 m (esfera perfecta inscrita).', en: 'Ø 43.3 m · Crown H = 43.3 m (inscribed perfect sphere).' },
    hagia: { es: 'Ø 31,2 m · Clave a H = 55,6 m (+12,3 m más alta sobre una nave de 76 m).', en: 'Ø 31.2 m · Crown H = 55.6 m (+12.3 m loftier over a 76 m nave).' },
  },
  {
    criterion: { es: 'Sistema constructivo y material', en: 'Structure & materials' },
    pantheon: { es: 'Hormigón romano (opus caementicium) monolítico con árido graduado.', en: 'Monolithic Roman concrete (opus caementicium) with graded aggregates.' },
    hagia: { es: 'Ladrillo ligero bizantino (tejas porosas de Rodas) y gruesas juntas de mortero de cal.', en: 'Lightweight Byzantine porous Rhodian brick with thick elastic lime-mortar beds.' },
  },
  {
    criterion: { es: 'Iluminación y atmósfera', en: 'Light & atmosphere' },
    pantheon: { es: 'Haz solar único, geométrico y rotatorio desde el óculo cenital (Ø 9 m).', en: 'Single rotating geometric beam of daylight from the zenith oculus (Ø 9 m).' },
    hagia: { es: 'Corona basal de 40 ventanas + tímpanos calados: luz difusa que hace «flotar» la cúpula.', en: '40-window basal light ring + pierced tympana: diffuse halo making the dome float.' },
  },
  {
    criterion: { es: 'Contrarresto de empujes', en: 'Lateral thrust resistance' },
    pantheon: { es: 'Masa perimetral uniforme (muro continuo + 7 anillos escalonados).', en: 'Uniform perimeter mass (continuous drum wall + 7 exterior step rings).' },
    hagia: { es: 'Contrarresto diferenciado: 2 semicúpulas en eje E–O + 4 contrafuertes gigantes en eje N–S.', en: 'Differentiated buttressing: 2 half-domes along E–W + 4 colossal buttresses along N–S.' },
  },
];

export const HAGIA_ELEMENT_ORDER = [
  'floatingRibbedDome',
  'sphericalPendentives',
  'halfDomesCascade',
  'fourExedraeConches',
  'mainLimestonePiers',
  'northSouthTympana',
  'verdeAnticoColonnades',
  'upperGalleriesTribuna',
  'eastSanctuaryApse',
  'doubleNarthexImperial',
  'ottomanMinaretsSinan',
  'structuralThrustSystem',
] as const;

export const HAGIA_ELEMENTS: Record<string, HagiaElementDetail> = {
  floatingRibbedDome: {
    id: 'floatingRibbedDome',
    layer: 'mainDome40',
    code: 'SOF-01',
    name: { es: 'Cúpula Nervada Flotante (Ø 31,2 m · 40 Ventanas)', en: 'Floating Ribbed Dome (Ø 31.2 m · 40 Windows)' },
    subtitle: { es: '«Suspendida del cielo por una cadena de oro» (Procopio de Cesarea)', en: '"Suspended from heaven by a golden chain" (Procopius)' },
    dimensions: { es: 'Ø 31,2 m · Clave a H = 55,6 m · 40 nervios radiales y 40 ventanas basales', en: 'Ø 31.2 m · Crown H = 55.6 m · 40 radial ribs & 40 basal windows' },
    material: { es: 'Ladrillos ligeros porosos de Rodas, mortero de ladrillo machacado, mosaico vítreo dorado y plomo', en: 'Lightweight porous Rhodian bricks, crushed-brick mortar, gold tesserae & lead roof' },
    whatIsIt: {
      es: 'Casquete hemisférico nervado de ladrillo apoyado en un anillo perforado por 40 ventanas contiguas. La banda de luz ininterrumpida en su arranque desmaterializa visualmente el peso de la bóveda.',
      en: 'Ribbed brick dome springing from a continuous collar pierced by 40 closely-spaced arched windows whose halo of light visually dissolves the dome’s immense weight.',
    },
    howItWasBuilt: {
      es: 'La primera cúpula de Antemio e Isidoro (537) era 6,2 m más rebajada y colapsó parcialmente tras un terremoto en 558. Isidoro el Joven la reconstruyó en 562 más peraltada y con 40 nervios que reducen drásticamente el empuje horizontal.',
      en: 'The original 537 dome was 6.2 m shallower and partially collapsed after an earthquake in 558. Isidore the Younger rebuilt it in 562 with a steeper ribbed profile cutting lateral thrust.',
    },
    structuralRole: {
      es: 'Los 40 nervios concentran la compresión entre las ventanas y descargan sobre la cornisa circular, dejando que la luz entre justo en la zona donde la cúpula romana clásica era más maciza.',
      en: '40 ribs channel compressive forces between the 40 windows right into the ring cornice — opening daylight precisely where classical Roman domes were thickest.',
    },
    etsaNote: {
      es: 'HARQ 1: Pregunta clásica de examen — por qué la cúpula de 537 cayó en 558 (demasiado rebajada = excesivo empuje lateral) y cómo la solución de 562 (más peraltada + 40 nervios) lleva en pie casi 1.500 años.',
      en: 'HARQ 1 exam essential: why the flatter 537 dome collapsed in 558 (excessive outward thrust) and how the steeper 40-rib 562 rebuild has endured nearly 1,500 years.',
    },
  },
  sphericalPendentives: {
    id: 'sphericalPendentives',
    layer: 'pendentivesArches',
    code: 'SOF-02',
    name: { es: '4 Pechinas Esféricas y 4 Grandes Arcos Torales', en: '4 Spherical Pendentives & 4 Great Arches' },
    subtitle: { es: 'La invención geométrica que pasa de planta cuadrada a cúpula circular', en: 'The geometric triumph converting a square bay into a circular dome base' },
    dimensions: { es: 'Cuadrado 31,2 × 31,2 m · Esfera generatriz R = 22,06 m · Altura y = 23 → 38,6 m', en: '31.2 × 31.2 m square · Generating sphere R = 22.06 m · Height y = 23 → 38.6 m' },
    material: { es: 'Ladrillo bizantino tendido en hiladas cóncavas revestido de mosaico dorado con serafines', en: 'Concave brick courses clad in gold tesserae mosaics with six-winged seraphim' },
    whatIsIt: {
      es: 'Cuatro triángulos esféricos curvilíneos (fragmentos de una esfera de radio R = 15,6√2 = 22,06 m) limitados por los 4 arcos torales semicirculares y el anillo circular de base de la cúpula.',
      en: 'Four curved spherical triangles (slices of a sphere of radius 22.06 m) bounded by the 4 semicircular great arches and the circular dome cornice.',
    },
    howItWasBuilt: {
      es: 'Antemio de Tralles (matemático especialista en cónicas) e Isidoro de Mileto (geómetra editor de Arquímedes) diseñaron estas pechinas a una escala nunca vista hasta entonces, ejecutadas con ladrillo plano y gruesas juntas de mortero elástico.',
      en: 'Engineered by mathematicians Anthemius of Tralles and Isidore of Miletus at unprecedented scale, built in flat bricks with thick flexible lime-brick-dust mortar joints.',
    },
    structuralRole: {
      es: 'Recogen de forma continua el peso anular de toda la cúpula de Ø 31,2 m y lo concentran puntualmente en las 4 esquinas sobre los 4 pilares principales de caliza.',
      en: 'Continuously collect the circular dome load and funnel it cleanly down into four discrete corner points atop the 4 colossal limestone piers.',
    },
    etsaNote: {
      es: 'HARQ 1: Diferencia obligatoria — Pechina (triángulo esférico continuo que lleva directamente al círculo) frente a Trompa (bovedilla semicónica en esquina que forma primero un octógono). Activa «Corte Pechinas + Empujes» para verlas aisladas.',
      en: 'HARQ 1 distinction: Pendentive (continuous spherical triangle leading straight to a circle) vs. Squinch (corner arch forming an octagon). Toggle "Pendentives & Thrusts 3D" to isolate them.',
    },
  },
  halfDomesCascade: {
    id: 'halfDomesCascade',
    layer: 'halfDomesExedrae',
    code: 'SOF-03',
    name: { es: '2 Grandes Semicúpulas Longitudinales (Este y Oeste)', en: '2 Colossal Longitudinal Half-Domes (East & West)' },
    subtitle: { es: 'Fusión del espacio centralizado con la nave basilical de 76 metros', en: 'Fusing central dome space with a 76-meter basilical axis' },
    dimensions: { es: 'Diámetro 31,2 m cada una · Arranque y = 23 m → clave y = 38,6 m · 5 ventanas', en: 'Diameter 31.2 m each · Springing y = 23 m → crown y = 38.6 m · 5 windows' },
    material: { es: 'Fábrica ligera de ladrillo con nervios interiores, mosaico dorado y cubierta de plomo', en: 'Lightweight ribbed brickwork, gold glass mosaics & exterior lead sheathing' },
    whatIsIt: {
      es: 'Dos inmensos cuartos de esfera adosados a los arcos torales Este y Oeste de la cúpula central, duplicando el espacio libre central sin columnas intermedias hasta alcanzar 76 m de eje procesional.',
      en: 'Two monumental quarter-spheres hugging the East and West great arches, extending the unobstructed vaulted nave along the liturgical axis to 76 meters.',
    },
    howItWasBuilt: {
      es: 'Apoyan a su vez sobre dos pares de pilares secundarios orientales/occidentales y se abren en su perímetro mediante exedras menores y cinco ventanas basales.',
      en: 'Supported in turn by secondary East/West piers and pierced along their lower edge by arched windows and diagonal exedrae.',
    },
    structuralRole: {
      es: 'Actúan como gigantescos arbotantes curvos en el eje Este–Oeste: reciben el empuje longitudinal de la cúpula central y lo escalonan progresivamente hacia el suelo a través de las exedras.',
      en: 'Serve as colossal curved buttresses along the East–West axis, stepping the main dome’s longitudinal thrust gently downward through the exedrae.',
    },
    etsaNote: {
      es: 'En «Sección» (al igual que en la lámina oficial de ETSA) se lee de inmediato esta cascada descendente: Cúpula (55,6 m) → Semicúpulas (38,6 m) → Exedras/Ábside (24 m).',
      en: 'In "Section" view (mirroring the official ETSA plate) you immediately read the cascading hierarchy: Dome (55.6 m) → Half-Domes (38.6 m) → Exedrae/Apse (24 m).',
    },
  },
  fourExedraeConches: {
    id: 'fourExedraeConches',
    layer: 'halfDomesExedrae',
    code: 'SOF-04',
    name: { es: '4 Exedras Diagonales con Bóvedas de Horno', en: '4 Diagonal Exedrae with Semidome Conches' },
    subtitle: { es: 'Nicho curvo diagonal con parejas de columnas de pórfido egipcio', en: 'Diagonal curved niches framed by Egyptian red porphyry columns' },
    dimensions: { es: 'Radio ≈ 5,4 m cada una · Doble piso de columnas (2 abajo + 6 arriba)', en: 'Radius ≈ 5.4 m each · Two-story screens (2 porphyry below + 6 above)' },
    material: { es: 'Columnas monolíticas de pórfido rojo (de Heliópolis/Baalbek) y bóvedas de ladrillo', en: 'Monolithic red porphyry shafts & brick quarter-sphere conches' },
    whatIsIt: {
      es: 'Cuatro ábsides diagonales abiertos bajo los bordes de las dos grandes semicúpulas, creando diagonales fluidas que disuelven los límites rectangulares de la nave.',
      en: 'Four curved diagonal niches opening beneath the East and West half-domes, expanding space fluidly along the diagonals.',
    },
    howItWasBuilt: {
      es: 'Sus columnas inferiores de pórfido rojo fueron expoliadas de templos romanos imperiales (Heliópolis/Éfeso) por orden de Justiniano y coronadas por arquerías superiores de 6 columnas más esbeltas.',
      en: 'Their lower red porphyry monoliths were spolia brought from imperial Roman temples on Justinian’s orders, crowned by delicate 6-column upper gallery screens.',
    },
    structuralRole: {
      es: 'Completan el último escalón del sistema de contrarresto en cascada desde las grandes semicúpulas hasta las esquinas del edificio.',
      en: 'Form the final tier in the cascading buttressing chain carrying thrusts from the half-domes down to the corners.',
    },
    etsaNote: {
      es: 'Fíjate en la planta HD de ETSA en la pestaña «Planos ETSA»: las 4 exedras diagonales convierten el espacio interior en un óvalo trilobulado fluido y continuo.',
      en: 'Inspect the HD ETSA plan in "ETSA Plates": the 4 diagonal exedrae transform the nave into a fluid, undulating spatial volume.',
    },
  },
  mainLimestonePiers: {
    id: 'mainLimestonePiers',
    layer: 'mainPiersButtresses',
    code: 'SOF-05',
    name: { es: '4 Pilares Principales de Caliza y 4 Contrafuertes Gigantes', en: '4 Ashlar Main Piers & 4 Colossal Buttress Towers' },
    subtitle: { es: 'El verdadero esqueleto portante oculto tras las pantallas de mármol', en: 'The true load-bearing skeleton concealed behind marble screens' },
    dimensions: { es: 'Pilares ≈ 6,5 × 7,5 m · Contrafuertes transversales de 20 m de canto (N–S)', en: 'Piers ≈ 6.5 × 7.5 m · 20 m deep transverse buttress towers (N–S)' },
    material: { es: 'Sillares de caliza/granito unidos con láminas de plomo (sin mortero) y ladrillo arriba', en: 'Lead-bedded ashlar limestone blocks below; brick arches & masonry above' },
    whatIsIt: {
      es: 'Cuatro macizos pilares de piedra en las esquinas del cuadrado central, vinculados hacia el Norte y el Sur por cuatro gigantescos contrafuertes transversales que cruzan por encima de las naves laterales.',
      en: 'Four massive stone corner piers braced North and South by four titanic transverse buttress towers bridging over the vaulted side aisles.',
    },
    howItWasBuilt: {
      es: 'Para evitar aplastamiento diferencial bajo cargas de miles de toneladas, los pilares se labraron en grandes sillares de piedra caliza asentados sobre delgadas láminas de plomo que repartían uniformemente las tensiones.',
      en: 'Built in cut limestone blocks bedded on thin sheets of malleable lead rather than thick mortar to distribute crushing compressive stresses evenly.',
    },
    structuralRole: {
      es: 'Mientras las semicúpulas contrarrestan el eje Este–Oeste, en el eje Norte–Sur (donde no hay semicúpulas) estos 4 contrafuertes gigantes absorben TODO el empuje transversal de la cúpula.',
      en: 'While half-domes brace the East–West axis, these 4 colossal buttresses absorb the ENTIRE North–South lateral thrust of the dome.',
    },
    etsaNote: {
      es: 'HARQ 1 (Arq_medieval p. 4): Santa Sofía inicia el tránsito histórico desde el muro masivo romano hacia el «sistema de esqueleto» que culminará en las catedrales góticas.',
      en: 'HARQ 1 lecture anchor: Hagia Sophia pioneers the historical leap from Roman mass-wall construction toward the Gothic structural skeleton.',
    },
  },
  northSouthTympana: {
    id: 'northSouthTympana',
    layer: 'tympanaCurtainWalls',
    code: 'SOF-06',
    name: { es: 'Tímpanos Cortina Norte y Sur (24 Ventanales)', en: 'North & South Curtain Tympana (24 Arched Windows)' },
    subtitle: { es: 'Muros de cierre no portantes horadados por dos pisos de luz', en: 'Non-load-bearing screen walls pierced by two tiers of windows' },
    dimensions: { es: 'Luz 31,2 m · Altura y = 23 → 38,6 m · 12 ventanales por tímpano (7 + 5)', en: 'Span 31.2 m · Height y = 23 → 38.6 m · 12 arched windows per wall (7 + 5)' },
    material: { es: 'Delgada fábrica de ladrillo enlucida con mosaicos y celosías de mármol/vidrio', en: 'Thin brick infill wall clad in mosaic with marble/glass window grilles' },
    whatIsIt: {
      es: 'Grandes semicírculos acristalados que cierran los arcos torales Norte y Sur por encima de las tribunas. Como el arco toral lleva el peso directamente a los 4 pilares, estos tímpanos quedan liberados de carga.',
      en: 'Monumental windowed lunettes closing the North and South great arches above the galleries. Because the great arch carries loads directly to the 4 piers, these walls bear no dome weight.',
    },
    howItWasBuilt: {
      es: 'Perforados por dos hileras superpuestas de ventanas (7 inferiores + 5 superiores en cada lado), inundando de luz rasante los mármoles veteados y las columnas de la nave.',
      en: 'Pierced by two stacked rows of arched windows (7 lower + 5 upper per flank), flooding the nave’s veined marbles and golden mosaics with luminous shafts.',
    },
    structuralRole: {
      es: 'Demuestran el principio del «muro cortina» estructural diez siglos antes de la arquitectura moderna y seis siglos antes del vitral gótico.',
      en: 'Demonstrate the structural "curtain wall" principle six centuries before Gothic stained glass and a millennium before modernism.',
    },
    etsaNote: {
      es: 'En el modo «Corte Pechinas + Empujes» el tímpano Sur se retira para que compruebes que la cúpula y sus arcos torales se sostienen íntegramente sin él.',
      en: 'In "Pendentives & Thrusts 3D" mode the South tympanum is removed, proving the dome and great arches stand completely independently of it.',
    },
  },
  verdeAnticoColonnades: {
    id: 'verdeAnticoColonnades',
    layer: 'colonnadesGalleries',
    code: 'SOF-07',
    name: { es: 'Columnatas de Verde Antico y Capiteles Bizantinos', en: 'Verde Antico Colonnades & Byzantine Impost Capitals' },
    subtitle: { es: 'Pantallas diáfanas de 4 columnas abajo + 6 arriba con capitel cimacio', en: 'Screen arcades of 4 shafts below + 6 above with carved basket capitals' },
    dimensions: { es: 'Planta baja: 4 monolitos H = 10,2 m · Tribuna: 6 columnas H = 7,2 m', en: 'Ground arcade: 4 monoliths H = 10.2 m · Gallery: 6 columns H = 7.2 m' },
    material: { es: 'Mármol verde de Tesalia (verde antico), capiteles de mármol blanco calado a trépano', en: 'Thessalian green marble (verde antico) & drill-carved white marble basket capitals' },
    whatIsIt: {
      es: 'Doble pantalla porticada situada entre los grandes pilares Norte y Sur, separando con transparencia visual la gran nave luminosa de las naves laterales en penumbra.',
      en: 'Two-story columnar screens stretching between the North and South main piers, subtly dividing the luminous nave from the shaded side aisles.',
    },
    howItWasBuilt: {
      es: 'Coronadas por el característico capitel bizantino troncocónico invertido (capitel-cimacio con volutas estilizadas y monogramas de Justiniano y Teodora tallados a trépano con profundo claroscuro).',
      en: 'Crowned by the signature Byzantine inverted-pyramid basket/impost capital deeply undercut by drill with floral lacework and monograms of Justinian & Theodora.',
    },
    structuralRole: {
      es: 'No cargan la cúpula central: sostienen únicamente el forjado abovedado de la tribuna y el ligero tímpano cortina superior.',
      en: 'Carry zero dome load — supporting solely the vaulted gallery floor and light curtain tympanum above.',
    },
    etsaNote: {
      es: 'HARQ 1: Pregunta frecuente — el capitel bizantino abandona las proporciones clásicas por una pirámide truncada invertida con tallado a trépano (calado) y cimacio que recibe el arranque del arco.',
      en: 'HARQ 1 detail: the Byzantine capital replaces classical orders with a deeply drill-carved inverted truncated pyramid (impost capital) designed to receive arches.',
    },
  },
  upperGalleriesTribuna: {
    id: 'upperGalleriesTribuna',
    layer: 'colonnadesGalleries',
    code: 'SOF-08',
    name: { es: 'Tribunas Superiores (Matroneo y Palco de la Emperatriz)', en: 'Upper Galleries (Matroneum & Empress Loggia)' },
    subtitle: { es: 'Galerías perimetrales en U cubiertas por bóvedas de arista', en: 'U-shaped upper perimeter galleries vaulted in groin bays' },
    dimensions: { es: 'Cota y = 12,2 m · Anchura lateral 16 m · Acceso por rampas de piedra', en: 'Level y = 12.2 m · 16 m side aisle width · Accessed via stone ramps' },
    material: { es: 'Bóvedas de ladrillo con mosaicos, antepechos de mármol tallado y rampas abovedadas', en: 'Mosaic-clad brick groin vaults, carved marble parapets & vaulted stone ramps' },
    whatIsIt: {
      es: 'Segundo piso envolvente sobre las naves laterales Norte, Sur y el Nártex Oeste, reservado históricamente a la emperatriz Teodora, la corte femenina y los concilios eclesiásticos.',
      en: 'Enveloping second-story gallery running over the North aisle, South aisle, and West Narthex — historically reserved for Empress Theodora, the imperial court, and church synods.',
    },
    howItWasBuilt: {
      es: 'En lugar de escaleras empinadas, se construyeron amplias rampas empedradas en espiral en las esquinas que permitían incluso subir a la emperatriz en litera.',
      en: 'Accessed via wide cobblestone spiral ramps tucked into the corners so the Empress could ascend directly in her imperial litter.',
    },
    structuralRole: {
      es: 'Las bóvedas de arista de las naves y tribunas arriostran lateralmente los pilares principales contra los muros perimetrales y contrafuertes.',
      en: 'The stacked aisle and gallery groin vaults brace the main piers horizontally against the perimeter walls and buttress towers.',
    },
    etsaNote: {
      es: 'Pulsa la vista «Tribunas» para recorrer este espacio elevado desde el que se aprecian los capiteles bizantinos y las 40 ventanas de la cúpula.',
      en: 'Click the "Galleries" camera preset to experience the elevated royal loggia overlooking the nave, capitals, and 40-window dome.',
    },
  },
  eastSanctuaryApse: {
    id: 'eastSanctuaryApse',
    layer: 'halfDomesExedrae',
    code: 'SOF-09',
    name: { es: 'Ábside Oriental (Presbiterio) y Bóveda de Horno', en: 'East Sanctuary Apse (Bema) & Mosaic Conch' },
    subtitle: { es: 'Foco litúrgico orientado a Jerusalén con mosaico de la Theotokos', en: 'East-facing liturgical sanctuary crowned by the Virgin Theotokos mosaic' },
    dimensions: { es: 'Anchura 11,5 m · Semicircular por dentro y poligonal de 3 paños por fuera', en: 'Width 11.5 m · Semicircular inside, 3-sided polygonal outside' },
    material: { es: 'Ladrillo, ventanales en doble registro y mosaico de fondo de oro', en: 'Brickwork, twin-tier sanctuary windows & golden glass mosaics' },
    whatIsIt: {
      es: 'Remate oriental del eje basilical que albergaba el altar imperial de oro, el synthronon del clero y la iconostasis de plata; en su bóveda de horno luce el célebre mosaico de la Virgen con el Niño (867 d.C.).',
      en: 'Eastern termination of the basilical axis housing the golden altar and clergy synthronon, crowned by the celebrated 867 AD golden mosaic of the Virgin & Child.',
    },
    howItWasBuilt: {
      es: 'Rasgo típico bizantino: perfil semicircular suave hacia el interior y poligonal facetado (3 caras) hacia el exterior para resistir mejor la intemperie y enmarcar grandes ventanales.',
      en: 'Signature Byzantine detail: smooth semicircular curve inside paired with a crisp 3-sided polygonal exterior enclosing large sanctuary windows.',
    },
    structuralRole: {
      es: 'Remata axialmente la semicúpula oriental cerrando el escalonamiento telescópico de bóvedas hacia Oriente.',
      en: 'Terminates the Eastern half-dome cleanly, completing the telescoping cascade of vaults toward the rising sun.',
    },
    etsaNote: {
      es: 'En «Estambul (4 Minaretes)», el mihrab otomano se colocó ligeramente girado hacia el Sureste (La Meca) dentro del mismo ábside oriental.',
      en: 'In "Istanbul (4 Minarets)" mode, the Ottoman mihrab sits angled slightly southeast toward Mecca inside the East apse.',
    },
  },
  doubleNarthexImperial: {
    id: 'doubleNarthexImperial',
    layer: 'aislesNarthex',
    code: 'SOF-10',
    name: { es: 'Doble Nártex Occidental y Puerta Imperial', en: 'West Double Narthex & Imperial Gate' },
    subtitle: { es: 'Vestíbulo procesional abovedado de 9 tramos en arista', en: 'Vaulted processional entrance hall of 9 groin bays' },
    dimensions: { es: 'Esonártex 60 × 11,5 m (9 tramos) · Puerta Imperial de bronce H = 7 m', en: 'Inner Narthex 60 × 11.5 m (9 bays) · 7 m tall bronze Imperial Gate' },
    material: { es: 'Bóvedas de arista revestidas de mosaico dorado, mármol proconnesio y bronce', en: 'Gold-mosaic groin vaults, Proconnesian marble walls & bronze doors' },
    whatIsIt: {
      es: 'Doble vestíbulo transversal que mediaba entre el atrio exterior y la nave sagrada, preparaba la vista mediante luz tamizada y desembocaba en la colosal Puerta Imperial reservada al Emperador.',
      en: 'Double transverse vestibule mediating between the outer atrium and sacred nave, culminating in the monumental central Imperial Gate reserved solely for the Emperor.',
    },
    howItWasBuilt: {
      es: 'Cubierto por 9 bóvedas de arista en ladrillo revestidas de mosaicos dorados y flanqueado por muros de mármol cortados en «libro abierto» (simetría de vetas).',
      en: 'Vaulted in 9 gold-mosaic brick groin bays lined with book-matched veined Proconnesian marble panels.',
    },
    structuralRole: {
      es: 'Contrarresta el frente Oeste y soporta la galería occidental donde se ubicaba la gran pantalla de acceso a las tribunas.',
      en: 'Braces the West front while carrying the wide West gallery uniting both side tribunes.',
    },
    etsaNote: {
      es: 'Al cruzar la Puerta Imperial (vista «Eje Basilical») se experimenta el golpe escenográfico de pasar de un vestíbulo bajo a los 55,6 m de la cúpula flotante.',
      en: 'Crossing the Imperial Gate ("Basilical Axis" preset) recreates the breathtaking transition from the compressed narthex to the soaring 55.6 m floating dome.',
    },
  },
  ottomanMinaretsSinan: {
    id: 'ottomanMinaretsSinan',
    layer: 'ottomanMinarets',
    code: 'SOF-11',
    name: { es: '4 Minaretes Otomanos (H ≈ 60 m) y Refuerzos de Sinan', en: '4 Ottoman Minarets (H ≈ 60 m) & Sinan Buttresses' },
    subtitle: { es: 'Diálogo histórico bizantino-otomano que definió el perfil de Estambul', en: 'Byzantine-Ottoman historical layering shaping Istanbul’s skyline' },
    dimensions: { es: '4 minaretes esbeltos H ≈ 58–62 m · 3 balcones (şerefe) · Agujas de plomo', en: '4 slender minarets H ≈ 58–62 m · Triple şerefe balconies · Lead spires' },
    material: { es: 'Ladrillo rojo (SE, s. XV) y piedra caliza blanca tallada (Mimar Sinan, s. XVI)', en: 'Red brick (SE, 15th c.) & carved pale limestone (Mimar Sinan, 16th c.)' },
    whatIsIt: {
      es: 'Cuatro esbeltas torres añadidas en los ángulos tras 1453 (dos últimos levantados por el gran arquitecto otomano Mimar Sinan bajo Selim II), acompañadas de contrafuertes sísmicos exteriores y 8 grandes medallones caligráficos interiores.',
      en: 'Four slender corner minarets added after 1453 (the western pair designed by master architect Mimar Sinan under Selim II), paired with massive seismic buttresses and 8 calligraphic medallions inside.',
    },
    howItWasBuilt: {
      es: 'Mimar Sinan estudió la mecánica de Santa Sofía con rigor científico, añadiendo potentes contrafuertes en el perímetro que salvaron la cúpula de futuros terremotos e inspiraron sus propias mezquitas imperiales (Süleymaniye y Selimiye).',
      en: 'Mimar Sinan systematically analyzed Hagia Sophia’s structural deformations, adding perimeter seismic buttresses that preserved the dome and directly inspired his Süleymaniye & Selimiye mosques.',
    },
    structuralRole: {
      es: 'Estilizan verticalmente el volumen escalonado bizantino y enmarcan la cúpula en el horizonte del Bósforo.',
      en: 'Frame the broad stepped Byzantine silhouette with soaring vertical needles along the Bosphorus skyline.',
    },
    etsaNote: {
      es: 'Alterna entre «562 d.C. (Bizancio)» y «Estambul (4 Minaretes)» para leer claramente la estratigrafía histórica original frente a las adiciones otomanas.',
      en: 'Toggle between "AD 562 (Byzantium)" and "Istanbul (4 Minarets)" to separate Justinian’s original basilica cleanly from Ottoman additions.',
    },
  },
  structuralThrustSystem: {
    id: 'structuralThrustSystem',
    layer: 'thrustOverlay',
    code: 'SOF-12',
    name: { es: 'Sistema 3D de Empujes y Comparativa con el Panteón', en: '3D Structural Thrust System & Pantheon Comparison' },
    subtitle: { es: 'De la masa continua romana al equilibrio dinámico bizantino', en: 'From Roman uniform concrete mass to Byzantine dynamic equilibrium' },
    dimensions: { es: 'Empuje radial repartido en 2 ejes diferenciados (E–O vs. N–S)', en: 'Radial dome thrust resolved across two differentiated axes (E–W vs. N–S)' },
    material: { es: 'Flujo vectorial 3D: Cúpula (oro) → Pechinas (cian) → Semicúpulas y Contrafuertes (rojo)', en: '3D force flow: Dome (gold) → Pendentives (cyan) → Half-domes & Buttresses (red)' },
    whatIsIt: {
      es: 'Visualización tridimensional de las líneas de fuerza que mantienen en equilibrio 10.000 toneladas de bóvedas a 55 metros de altura sin apoyarse en muros perimetrales continuos.',
      en: '3D visualization of the compression force paths balancing thousands of tons of masonry 55 meters overhead without continuous perimeter drum walls.',
    },
    howItWasBuilt: {
      es: 'Mientras los empujes Este–Oeste deslizan suavemente por las dos grandes semicúpulas y las cuatro exedras hasta el suelo, los empujes Norte–Sur son detenidos en seco por los 4 contrafuertes masivos transversales.',
      en: 'East–West thrusts cascade gracefully down the twin half-domes and four exedrae, while North–South thrusts are arrested directly by the 4 giant transverse buttresses.',
    },
    structuralRole: {
      es: 'Representa el eslabón estructural maestro entre el Panteón de Roma (cúpula sobre cilindro) y la catedral gótica (esqueleto puntual con arbotantes).',
      en: 'Represents the pivotal structural bridge between the Roman Pantheon (cylindrical drum) and the Gothic cathedral (point-loaded skeleton & flying buttresses).',
    },
    etsaNote: {
      es: 'Abre la pestaña «Panteón vs. Sofía» del panel derecho para consultar la tabla comparativa directa de examen HARQ 1.',
      en: 'Open the "Pantheon vs. Sophia" tab in the right panel for the side-by-side HARQ 1 exam comparison matrix.',
    },
  },
};
