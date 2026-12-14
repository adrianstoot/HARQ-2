import {
  BilingualText,
  ParthenonElementDetail,
  ParthenonLayerKey,
  ParthenonMode,
} from '@/types/harq';

export const PARTHENON_LAYER_ORDER: ParthenonLayerKey[] = [
  'marbleRoof',
  'timberTruss',
  'pediments',
  'doricEntablature',
  'peristyle',
  'panathenaicFrieze',
  'cellaWalls',
  'athenaParthenos',
  'krepisStylobate',
  'opticalOverlay',
];

export const PARTHENON_LAYER_LABELS: Record<
  ParthenonLayerKey,
  { name: BilingualText; short: BilingualText }
> = {
  marbleRoof: {
    name: { es: 'Cubierta de Tejas de Mármol, Simas y Acróteras', en: 'Pentelic Marble Roof Tiles, Simas & Acroteria' },
    short: { es: 'Tejas Mármol', en: 'Marble Roof' },
  },
  timberTruss: {
    name: { es: 'Armadura Portante de Madera y Artesonado (Pteroma)', en: 'Cedar Timber Roof Framing & Coffered Ceilings' },
    short: { es: 'Armadura', en: 'Timber Roof' },
  },
  pediments: {
    name: { es: 'Frontones Escultóricos (Este y Oeste) y Tímpanos', en: 'Sculpted Pediments (East & West) & Tympana' },
    short: { es: 'Frontones', en: 'Pediments' },
  },
  doricEntablature: {
    name: { es: 'Entablamento Dórico (Arquitrabe, 92 Metopas, Triglifos)', en: 'Doric Entablature (Architrave, 92 Metopes, Triglyphs)' },
    short: { es: 'Entablamento', en: 'Entablature' },
  },
  peristyle: {
    name: { es: 'Peristilo Dórico Octástilo (8 × 17 = 46 Columnas)', en: 'Octastyle Doric Peristyle (8 × 17 = 46 Columns)' },
    short: { es: 'Peristilo 8×17', en: '8×17 Peristyle' },
  },
  panathenaicFrieze: {
    name: { es: 'Friso Jónico de las Panateneas (160 m) y Pórticos', en: 'Panathenaic Ionic Frieze (160 m) & Inner Porches' },
    short: { es: 'Friso Jónico', en: 'Ionic Frieze' },
  },
  cellaWalls: {
    name: { es: 'Sekos: Naos (Doble Orden en U) y Tesoro Jónico', en: 'Sekos: Naos (2-Tier U-Colonnade) & Ionic Treasury' },
    short: { es: 'Naos y Tesoro', en: 'Naos & Treasury' },
  },
  athenaParthenos: {
    name: { es: 'Atenea Partenos Crisoelefantina (Fidias, H = 11,5 m)', en: 'Athena Parthenos Chryselephantine Statue (Phidias)' },
    short: { es: 'Atenea Fidias', en: 'Athena Statue' },
  },
  krepisStylobate: {
    name: { es: 'Crepidoma Curvado (Estereóbato + Estilóbato 4:9)', en: 'Curved Krepis (Stereobate + 4:9 Stylobate)' },
    short: { es: 'Estilóbato', en: 'Stylobate' },
  },
  opticalOverlay: {
    name: { es: 'Geometría 4:9 y Curvas Ópticas (Penrose / Korres)', en: '4:9 Proportion Grid & Optical Refinements' },
    short: { es: 'Óptica 4:9', en: '4:9 Optics' },
  },
};

export const PARTHENON_MODE_INFO: Record<
  ParthenonMode,
  { label: BilingualText; tag: string; summary: BilingualText }
> = {
  classical: {
    label: { es: '432 a.C. (Mármol)', en: '432 BC (Marble)' },
    tag: 'ICTINO Y CALÍCRATES',
    summary: {
      es: 'Reconstrucción íntegra en mármol pentélico del templo inaugurado en las Panateneas del 438–432 a.C.: peristilo 8×17, doble orden dórico interior, sala jónica del tesoro y cubierta de mármol.',
      en: 'Complete 432 BC Pentelic marble reconstruction: 8×17 peristyle, two-tier interior U-colonnade, West Ionic treasury, and translucent Pentelic marble roof.',
    },
  },
  polychrome: {
    label: { es: 'Policromía Original', en: 'Original Polychromy' },
    tag: 'AZUL EGIPCIO Y CINABRIO',
    summary: {
      es: 'Los templos griegos nunca fueron completamente blancos: triglifos y mútulos en azul egipcio intenso, fondos de metopas y tímpanos en rojo cinabrio, escudos de bronce dorado en el arquitrabe y detalles dorados.',
      en: 'Classical Greek temples were vividly painted: Egyptian-blue triglyphs & mutules, cinnabar-red metope & pediment grounds, gilded bronze shields on the East architrave, and polychrome reliefs.',
    },
  },
  ruin: {
    label: { es: 'Ruina Acrópolis (Hoy)', en: 'Acropolis Ruin (Today)' },
    tag: 'TRAS BOMBARDEO 1687',
    summary: {
      es: 'Estado tras la explosión del polvorín otomano en 1687 (bombardeo veneciano de Morosini) y las anastilosis modernas del YSMA: cubierta desaparecida, crujías centrales del flanco Sur derribadas y cella abierta.',
      en: 'Post-1687 Venetian bombardment & modern YSMA anastylosis state: missing roof & pediment centers, shattered South flank mid-columns, and open interior cella floor.',
    },
  },
};

export const PARTHENON_OPTICAL_SPECS: {
  key: BilingualText;
  realMeasure: BilingualText;
  perceptualGoal: BilingualText;
}[] = [
  {
    key: { es: 'Curvatura del estilóbato (Doming)', en: 'Stylobate & Entablature Curvature' },
    realMeasure: { es: '+6,0 cm en frentes (30,88 m) · +11,0 cm en flancos (69,50 m)', en: '+6.0 cm across fronts (30.88 m) · +11.0 cm along flanks (69.50 m)' },
    perceptualGoal: { es: 'Compensa la ilusión óptica de combamiento cóncavo central en líneas horizontales largas y facilita el drenaje pluvial.', en: 'Counteracts the optical illusion of central sagging along long horizontal lines and aids rainwater runoff.' },
  },
  {
    key: { es: 'Éntasis del fuste dórico', en: 'Shaft Entasis' },
    realMeasure: { es: '+1,75 cm de abombamiento convexo máximo a 1/3 de altura', en: '+1.75 cm subtle convex swelling around 1/3 shaft height' },
    perceptualGoal: { es: 'Evita que un tronco de cono recto parezca cóncavo («estrangulado») contra la luz intensa del Ática y transmite tensión portante viva.', en: 'Prevents a straight tapered shaft from looking pinched against bright sky and conveys elastic load-bearing tension.' },
  },
  {
    key: { es: 'Inclinación convergente de columnas', en: 'Inward Column Inclination' },
    realMeasure: { es: '6,5 cm hacia el interior en 10,43 m (las de esquina en diagonal)', en: '6.5 cm inward tilt over 10.43 m (corner shafts tilt diagonally)' },
    perceptualGoal: { es: 'Anula la sensación visual de que una fachada alta se desploma hacia el espectador; los ejes convergirían a ≈ 1,8 km en el cielo.', en: 'Neutralizes the illusion of tall facades leaning outward; prolonged axes converge ~1.8 km overhead.' },
  },
  {
    key: { es: 'Engrosamiento de columnas de esquina', en: 'Corner Column Thickening' },
    realMeasure: { es: 'Ø 1,948 m en esquinas vs. Ø 1,905 m estándar (+4,3 cm)', en: 'Ø 1.948 m at corners vs. Ø 1.905 m standard (+4.3 cm)' },
    perceptualGoal: { es: 'Al recortarse contra el cielo luminoso (en lugar de la sombra del muro de la cella), la irradiación luminosa las haría parecer más delgadas.', en: 'Silhouetted against bright sky rather than the shaded cella wall, optical irradiation would make standard corner shafts look thinner.' },
  },
  {
    key: { es: 'Contracción angular (Conflicto del triglifo)', en: 'Corner Contraction (Triglyph Conflict)' },
    realMeasure: { es: 'Intereje extremo 3,68 m vs. 4,296 m estándar (-61 cm)', en: 'End bay 3.68 m vs. 4.296 m standard (-61 cm)' },
    perceptualGoal: { es: 'Resuelve el dilema clásico dórico para que el triglifo remate exactamente la arista exterior del friso sin deformar las metopas.', en: 'Resolves the canonical Doric dilemma so a triglyph cleanly closes the outer corner without stretching adjacent metopes.' },
  },
  {
    key: { es: 'Proporción canónica 4 : 9', en: 'Canonical 4 : 9 Ratio' },
    realMeasure: { es: 'Estilóbato 30,88 : 69,50 m = 4:9 · Ø col. : intereje = 4:9', en: 'Stylobate 30.88 : 69.50 m = 4:9 · Col. Ø : bay spacing = 4:9' },
    perceptualGoal: { es: 'Misma razón modular en planta, alzado frontal y proporción columna-vano: armonía matemática pitagórica.', en: 'Same modular ratio governs plan, front elevation, and column-to-bay proportion: Pythagorean visual harmony.' },
  },
];

export const PARTHENON_ELEMENT_ORDER = [
  'peristyleColumns',
  'doricEntablature',
  'pedimentsSculpture',
  'krepisStylobate',
  'opticalRefinements',
  'panathenaicFrieze',
  'cellaNaosUColonnade',
  'athenaParthenos',
  'westTreasuryIonic',
  'pronaosOpisthodomos',
  'timberRoofTruss',
  'marbleRoofTiles',
] as const;

export const PARTHENON_ELEMENTS: Record<string, ParthenonElementDetail> = {
  peristyleColumns: {
    id: 'peristyleColumns',
    layer: 'peristyle',
    code: 'PAR-01',
    name: { es: 'Peristilo Dórico Octástilo (8 × 17 Columnas)', en: 'Octastyle Doric Peristyle (8 × 17 Columns)' },
    subtitle: { es: '46 columnas estriadas en tambores con éntasis y fórmula 2N + 1', en: '46 fluted drum columns with entasis and 2N + 1 rule' },
    dimensions: { es: '46 columnas · H = 10,43 m · Ø base = 1,905 m (1,948 m en esquinas)', en: '46 columns · H = 10.43 m · Base Ø = 1.905 m (1.948 m corners)' },
    material: { es: 'Tambores de mármol pentélico con 20 estrías de arista viva y espigas empolia', en: 'Pentelic marble drums with 20 sharp-arrised flutes & wooden empolia dowels' },
    whatIsIt: {
      es: 'Columnata perimetral que envuelve por completo la cella (templo períptero). Frente a la tradición hexástila anterior (6×16 del Pre-Partenón), Ictino y Calícrates ampliaron el frente a 8 columnas aplicando la fórmula canónica 2N + 1 = 17 en los flancos.',
      en: 'Surrounding colonnade wrapping the entire sanctuary (peripteral temple). Expanding the earlier hexastyle Pre-Parthenon, Iktinos & Kallikrates adopted 8 front columns and the canonical 2N + 1 = 17 flank count.',
    },
    howItWasBuilt: {
      es: 'Cada fuste consta de 10–12 tambores cilíndricos apilados a hueso (sin mortero) centrados con cajas de madera de ciprés y pivotes (empolia), tallándose las 20 acanaladuras in situ de arriba abajo tras el montaje.',
      en: 'Each shaft comprises 10–12 dry-fitted marble drums aligned via cypress-wood empolia sockets and pegs; the 20 crisp Doric flutes were carved in situ from top to bottom after erection.',
    },
    structuralRole: {
      es: 'Sistema adintelado puro a compresión vertical: recibe el peso del arquitrabe monolítico y lo conduce al estilóbato sin generar empujes horizontales.',
      en: 'Pure post-and-lintel compression system carrying the monolithic architrave down to the stylobate with zero lateral thrust.',
    },
    etsaNote: {
      es: 'HARQ 1: Pregunta clásica de examen — ausencia de basa, 20 estrías de arista viva, collarino, equino hiperbólico muy tenso y ábaco cuadrangular. Usa el deslizador de Correcciones Ópticas para ver su inclinación interior.',
      en: 'HARQ 1 exam staple: no base, 20 sharp-edged flutes, necking rings, taut classical echinus, and square abacus. Drag the Optical Refinements slider to watch all 46 shafts tilt inward live.',
    },
  },
  doricEntablature: {
    id: 'doricEntablature',
    layer: 'doricEntablature',
    code: 'PAR-02',
    name: { es: 'Entablamento Dórico (Arquitrabe, 92 Metopas y Triglifos)', en: 'Doric Entablature (Architrave, 92 Metopes & Triglyphs)' },
    subtitle: { es: 'Petrificación del sistema carpintero arcaico + conflicto angular', en: 'Stone petrification of timber carpentry + corner contraction' },
    dimensions: { es: 'Altura total = 3,29 m (Arquitrabe 1,35 m · Friso 1,34 m · Cornisa 0,60 m)', en: 'Total height = 3.29 m (Architrave 1.35 m · Frieze 1.34 m · Cornice 0.60 m)' },
    material: { es: 'Dinteles triples de mármol pentélico con grapas de hierro emplomadas', en: 'Triple Pentelic marble lintel blocks tied with lead-sheathed iron clamps' },
    whatIsIt: {
      es: 'Corona horizontal del orden dórico formada por arquitrabe liso con tenia y régulas de 6 gotas, friso alterno de triglifos (3 listeles verticales) y 92 metopas en altorrelieve, y cornisa volada (geison) con mútulos inferiores.',
      en: 'Horizontal crown of the Doric order: plain architrave with taenia and 6-guttae regulae, alternating triglyphs and 92 high-relief metopes, and projecting geison cornice with mutules.',
    },
    howItWasBuilt: {
      es: 'Las 92 metopas narran cuatro batallas míticas alegóricas de la victoria sobre Persia: Gigantomaquia (Este), Amazonomaquia (Oeste), Centauromaquia (Sur) y Guerra de Troya (Norte). En época clásica los triglifos iban pintados de azul egipcio.',
      en: 'The 92 metopes depict four mythic struggles symbolizing victory over Persia: Gigantomachy (East), Amazonomachy (West), Centauromachy (South), and Sack of Troy (North). Triglyphs were originally painted Egyptian blue.',
    },
    structuralRole: {
      es: 'Viga perimetral adintelada formada por 3 bloques paralelos de mármol que salva vanos de 4,30 m y ata todo el perímetro del peristilo.',
      en: 'Perimeter stone lintel beam composed of three parallel marble blocks spanning 4.30 m bays and tying the entire peristyle together.',
    },
    etsaNote: {
      es: 'Activa el modo «Policromía Original» para ver el contraste cromático azul egipcio / rojo cinabrio y los escudos votivos dorados de Alejandro Magno en el arquitrabe Este.',
      en: 'Switch to "Original Polychromy" mode to see the vivid Egyptian-blue / cinnabar-red contrast and gilded votive shields on the East architrave.',
    },
  },
  pedimentsSculpture: {
    id: 'pedimentsSculpture',
    layer: 'pediments',
    code: 'PAR-03',
    name: { es: 'Frontones Escultóricos (Este y Oeste) y Acróteras', en: 'Sculpted Pediments (East & West) & Acroteria' },
    subtitle: { es: 'Nacimiento de Atenea (Este) y Disputa con Poseidón (Oeste)', en: 'Birth of Athena (East) & Contest with Poseidon (West)' },
    dimensions: { es: 'Luz ≈ 28,8 m · Altura libre del tímpano = 3,46 m · Pendiente 13,3°', en: 'Span ≈ 28.8 m · Clear tympanum height = 3.46 m · Pitch 13.3°' },
    material: { es: 'Mármol pentélico exento anclado con pernos metálicos y barras en voladizo', en: 'Free-standing Pentelic marble anchored with iron dowels & cantilevered bars' },
    whatIsIt: {
      es: 'Dos grandes triángulos escultóricos enmarcados por la cornisa horizontal y las cornisas inclinadas (geison rampante), coronados por acróteras vegetales en los vértices.',
      en: 'Twin triangular gables framed by the horizontal and raking geison cornices, crowned at the apex and eaves by floral marble acroteria.',
    },
    howItWasBuilt: {
      es: 'Fidias diseñó más de 40 estatuas colosales de bulto redondo adaptadas a la pendiente triangular: al Este el nacimiento de Atenea armada de la cabeza de Zeus; al Oeste la disputa de Atenea (olivo) y Poseidón (tridente) por el patrocinio del Ática.',
      en: 'Phidias composed over 40 over-life-size sculptures fitting the 13.3° slope: the Birth of Athena from Zeus’s head (East) and the Contest of Athena and Poseidon for Attica (West).',
    },
    structuralRole: {
      es: 'Para evitar sobrecargar la cornisa horizontal bajo estatuas de varias toneladas, los constructores insertaron barras de hierro en voladizo empotradas en el muro del tímpano.',
      en: 'To prevent cracking the horizontal cornice beneath multi-ton statues, builders embedded cantilevered iron bars into the backing tympanum wall.',
    },
    etsaNote: {
      es: 'En el modo «Ruina Acrópolis (Hoy)», observa cómo el centro de ambos frontones quedó destruido tras el bombardeo de 1687 y el posterior traslado de los mármoles por Lord Elgin.',
      en: 'Switch to "Acropolis Ruin" mode to see how the pediment centers collapsed after 1687 and Lord Elgin’s subsequent removals.',
    },
  },
  krepisStylobate: {
    id: 'krepisStylobate',
    layer: 'krepisStylobate',
    code: 'PAR-04',
    name: { es: 'Crepidoma (Estereóbato + Estilóbato Curvado 4:9)', en: 'Curved Krepis (Stereobate + 4:9 Stylobate)' },
    subtitle: { es: 'Plataforma abombada de 3 escalones sobre basamento de piedra poros', en: 'Domed 3-step marble platform on deep Poros foundation' },
    dimensions: { es: '30,88 × 69,50 m (razón 4:9) · 3 gradas H = 1,56 m + zócalo poros', en: '30.88 × 69.50 m (4:9 ratio) · 3 steps H = 1.56 m + Poros plinth' },
    material: { es: 'Mármol pentélico en los 3 peldaños; sillares de caliza poros en cimentación', en: 'Pentelic marble for the 3 steps; Poros limestone blocks for deep foundations' },
    whatIsIt: {
      es: 'Basamento escalonado que eleva el templo sobre la roca irregular de la Acrópolis: dos peldaños inferiores (estereóbato) y el plano superior sobre el que apoyan directamente las columnas (estilóbato).',
      en: 'Stepped podium lifting the temple above the Acropolis bedrock: two lower stereobate steps and the top stylobate platform supporting the column shafts directly.',
    },
    howItWasBuilt: {
      es: 'No existe ni una sola línea horizontal perfectamente recta: todo el estilóbato describe una sutil cúpula esférica que se eleva +6,0 cm en los frentes cortos y +11,0 cm en los flancos largos, tallando cada sillar a medida con precisión milimétrica.',
      en: 'Not a single straight horizontal exists: the entire stylobate forms a subtle dome rising +6.0 cm across the fronts and +11.0 cm along the flanks, requiring individually custom-cut marble blocks.',
    },
    structuralRole: {
      es: 'Aprovechó y amplió hacia el Norte y Oeste la colosal cimentación de piedra poros (hasta 11 m de profundidad en el borde Sur) construida para el Pre-Partenón destruido por los persas en 480 a.C.',
      en: 'Reused and widened northward the massive Poros limestone foundation platform (up to 11 m deep on the South slope) laid for the Pre-Parthenon destroyed by the Persians in 480 BC.',
    },
    etsaNote: {
      es: 'HARQ 1: Distinción clave de vocabulario — Crepidoma (conjunto de 3 escalones) = Estereóbato (2 inferiores) + Estilóbato (escalón superior).',
      en: 'HARQ 1 vocabulary essential: Krepis / Crepidoma (all 3 steps) = Stereobate (lower 2) + Stylobate (top column-bearing deck).',
    },
  },
  opticalRefinements: {
    id: 'opticalRefinements',
    layer: 'opticalOverlay',
    code: 'PAR-05',
    name: { es: 'Sistema de Correcciones Ópticas y Razón 4 : 9', en: 'Optical Refinements & 4 : 9 Harmonic System' },
    subtitle: { es: '«Arquitectura perfecta en su imperfección geométrica» (Penrose / Korres)', en: '"Perfected through deliberate geometric departure" (Penrose / Korres)' },
    dimensions: { es: 'Flecha +11 cm / +6 cm · Éntasis +1,75 cm · Inclinación 6,5 cm', en: 'Camber +11 cm / +6 cm · Entasis +1.75 cm · Inward tilt 6.5 cm' },
    material: { es: 'Trazado analítico 3D interactivo (amplificable de 0× a 10×)', en: 'Interactive 3D analytical overlay (scalable from 0× to 10×)' },
    whatIsIt: {
      es: 'Conjunto coordinado de desviaciones geométricas intencionadas —curvatura ascendente, éntasis, inclinación convergente, engrosamiento y contracción angular— que dotan al edificio de vitalidad escultórica.',
      en: 'Coordinated set of subtle geometric departures — upward camber, shaft entasis, inward inclination, corner thickening, and corner contraction — lending the marble temple sculptural vitality.',
    },
    howItWasBuilt: {
      es: 'Trazado mediante una proporción única 4:9 que gobierna estilóbato (30,88 : 69,50 m), alzado frontal y relación diámetro-intereje (1,905 : 4,296 m). Los arquitectos replantearon cada hilada con cuerdas tensadas y plantillas.',
      en: 'Governed by a single 4:9 proportion across plan (30.88 : 69.50 m), elevation, and column-to-bay ratio (1.905 : 4.296 m), set out per course with taut reference strings.',
    },
    structuralRole: {
      es: 'Además de corregir aberraciones ópticas de la visión humana, la curvatura del estilóbato evacuaba el agua de lluvia y la inclinación interior mejoraba la estabilidad sísmica de las columnatas.',
      en: 'Beyond correcting visual perception, stylobate camber shed rainwater while the inward inclination subtly improved seismic stability.',
    },
    etsaNote: {
      es: 'Mueve el deslizador «Correcciones Ópticas (1× ↔ 10×)» en la barra inferior y observa en «Alzado» o «Esquina Dórica» cómo se arquean el estilóbato y el entablamento y convergen las 46 columnas.',
      en: 'Drag the "Optical Refinements (1× ↔ 10×)" slider on the bottom bar while in Elevation or Doric Corner view to watch the stylobate arch and all 46 columns tilt inward.',
    },
  },
  panathenaicFrieze: {
    id: 'panathenaicFrieze',
    layer: 'panathenaicFrieze',
    code: 'PAR-06',
    name: { es: 'Friso Continuo Jónico de las Panateneas (160 m)', en: 'Continuous Panathenaic Ionic Frieze (160 m)' },
    subtitle: { es: 'Síntesis dórico-jónica única envolviendo la parte alta de la cella', en: 'Unique Doric-Ionic synthesis wrapping the upper cella wall' },
    dimensions: { es: 'Longitud continua ≈ 160 m · Altura = 1,02 m · Más de 360 figuras', en: 'Continuous length ≈ 160 m · Height = 1.02 m · Over 360 figures' },
    material: { es: 'Bajorrelieve en mármol pentélico con policromía y detalles metálicos', en: 'Pentelic marble low relief with original paint & bronze attachments' },
    whatIsIt: {
      es: 'Banda escultórica ininterrumpida —propia del orden jónico— insertada en lo alto del muro exterior de la cella y sobre las 6 columnas del pronaos y opistodomo, visible desde el pasillo del pteroma.',
      en: 'Uninterrupted sculpted narrative band — a signature Ionic element — crowning the outer cella wall and inner hexastyle porches, viewed obliquely from the peristyle walkway.',
    },
    howItWasBuilt: {
      es: 'Como se contemplaba desde abajo a contraluz en la penumbra del pteroma, Fidias talló la parte superior de cada figura con mayor relieve (≈ 5,6 cm) que la inferior (≈ 3,5 cm) para corregir el escorzo visual.',
      en: 'Viewed steeply from below in the shaded pteroma, Phidias carved the upper portions of figures deeper (~5.6 cm) than the lower edge (~3.5 cm) to optimize foreshortened legibility.',
    },
    structuralRole: {
      es: 'Corona el arquitrabe de la cella bajo los casetones de mármol del techo del pteroma, vinculando simbólicamente a la democracia ateniense (procesión cívica) con los dioses olímpicos del frente Este.',
      en: 'Crowns the cella architrave beneath the coffered marble pteroma ceiling, uniting Athenian citizens in procession with the Olympian gods on the East front.',
    },
    etsaNote: {
      es: 'HARQ 1: Detalle esencial que convierte al Partenón en una obra excepcional — combina exterior dórico con friso corrido jónico y 4 columnas jónicas interiores.',
      en: 'HARQ 1 hallmark detail: the Parthenon breaks rigid Doric orthodoxy by inserting both an Ionic continuous frieze and 4 interior Ionic columns.',
    },
  },
  cellaNaosUColonnade: {
    id: 'cellaNaosUColonnade',
    layer: 'cellaWalls',
    code: 'PAR-07',
    name: { es: 'Naos (Hekatompedon) y Doble Columnata Dórica en U', en: 'Naos (Hekatompedon) & 2-Tier U-Shaped Doric Colonnade' },
    subtitle: { es: 'Primera columnata interior en U de la arquitectura griega (100 pies áticos)', en: 'First U-shaped interior colonnade in Greek temple architecture' },
    dimensions: { es: 'Cámara Este ≈ 29,9 × 19,2 m (100 pies) · 23 columnas en 2 pisos superpuestos', en: 'East chamber ≈ 29.9 × 19.2 m (100 Attic ft) · 23 two-tier columns' },
    material: { es: 'Sillares de mármol pentélico a hueso y fustes dóricos esbeltos en 2 niveles', en: 'Dry-fitted Pentelic marble ashlar walls & slender 2-tier Doric shafts' },
    whatIsIt: {
      es: 'Santuario principal orientado al Este donde se alojaba la Atenea Partenos. En lugar de dos filas paralelas rígidas que chocaban con el muro trasero, Ictino giró la columnata en forma de U detrás de la diosa.',
      en: 'Main East-facing sanctuary housing Athena Parthenos. Rather than two dead-end aisles, Iktinos wrapped the colonnade continuously in a U behind the statue.',
    },
    howItWasBuilt: {
      es: 'Para alcanzar la enorme altura interior (≈ 13,4 m) sin columnas excesivamente gruesas que estrecharan la nave, se superpusieron dos pisos de columnas dóricas (10 por flanco + 5 en el fondo = 23 por nivel).',
      en: 'To achieve the soaring ~13.4 m ceiling height without overly bulky shafts narrowing the nave, two superimposed tiers of slender Doric columns were stacked around the U-plan.',
    },
    structuralRole: {
      es: 'Reduce la luz libre de las grandes vigas de cedro de la cubierta desde 19,2 m hasta solo ≈ 11 m en la nave central, creando además un telón arquitectónico monumental tras Atenea.',
      en: 'Cuts the clear roof-beam span from 19.2 m down to ~11 m over the central nave while framing Athena against a dramatic two-story architectural backdrop.',
    },
    etsaNote: {
      es: 'Cambia a la vista «Interior Naos» o «Corte Axial (Sección)» para recorrer la columnata superpuesta en U enmarcando a Atenea Partenos.',
      en: 'Click "Naos Interior" or "Axial Section" to inspect the two-tier U-shaped colonnade framing Athena Parthenos.',
    },
  },
  athenaParthenos: {
    id: 'athenaParthenos',
    layer: 'athenaParthenos',
    code: 'PAR-08',
    name: { es: 'Atenea Partenos Crisoelefantina (Fidias) y Estanque', en: 'Athena Parthenos Chryselephantine Statue & Basin' },
    subtitle: { es: 'Coloso de oro y marfil de 11,5 m que determinó la anchura de la cella', en: '11.5 m gold-and-ivory colossus that shaped the entire cella width' },
    dimensions: { es: 'Altura total ≈ 11,5 m (con pedestal) · Estanque reflectante ≈ 10 × 6 m', en: 'Total height ≈ 11.5 m (with pedestal) · Reflecting basin ≈ 10 × 6 m' },
    material: { es: 'Núcleo de madera de ciprés, placas desmontables de oro (>1.100 kg) y marfil', en: 'Cypress timber armature, removable gold plates (>1,100 kg) & carved ivory' },
    whatIsIt: {
      es: 'Estatua votiva monumental de la diosa patrona de Atenas sosteniendo una Nike alada en su mano derecha, escudo y serpiente Erictonio a su izquierda, y casco con esfinge y pegasos.',
      en: 'Monumental cult image of Athens’s patron goddess holding a winged Nike in her right hand, shield and serpent Erichthonios at her left, and triple-crested helmet.',
    },
    howItWasBuilt: {
      es: 'Las placas de oro eran desmontables y constituían la reserva monetaria de emergencia de la Liga de Delos. Delante del pedestal había un estanque poco profundo de agua/aceite que humedecía el aire para proteger el marfil y reflejaba la luz del amanecer.',
      en: 'Its removable gold plates served as Athens’s emergency state treasury reserve. A shallow water/oil basin in front controlled humidity to prevent ivory cracking while reflecting dawn sunlight onto the statue.',
    },
    structuralRole: {
      es: 'La escala colosal proyectada por Fidias fue la razón directa que obligó a ensanchar el Partenón de 6 a 8 columnas frontales.',
      en: 'Phidias’s colossal cult statue was the primary catalyst behind widening the Parthenon from 6 to 8 front columns.',
    },
    etsaNote: {
      es: 'HARQ 1: Pregunta frecuente — la estatua crisoelefantina de Fidias condicionó la planta excepcionalmente ancha de la cella y la columnata interior en U.',
      en: 'HARQ 1 highlight: Phidias’s chryselephantine colossus directly motivated the unusually wide cella and U-shaped colonnade.',
    },
  },
  westTreasuryIonic: {
    id: 'westTreasuryIonic',
    layer: 'cellaWalls',
    code: 'PAR-09',
    name: { es: 'Sala del Tesoro («El Partenón» · 4 Columnas Jónicas)', en: 'West Treasury Chamber ("The Parthenon" · 4 Ionic Columns)' },
    subtitle: { es: 'Cámara de las Vírgenes que dio nombre a todo el templo', en: 'Chamber of the Virgins that gave the whole temple its name' },
    dimensions: { es: 'Cámara Oeste ≈ 13,4 × 19,2 m · 4 columnas jónicas esbeltas (H ≈ 12,8 m)', en: 'West chamber ≈ 13.4 × 19.2 m · 4 tall Ionic columns (H ≈ 12.8 m)' },
    material: { es: 'Mármol pentélico con basas molduradas, fustes de 24 estrías y capiteles de volutas', en: 'Pentelic marble with molded bases, 24-flute shafts & volute capitals' },
    whatIsIt: {
      es: 'Sala cuadrada independiente accesible únicamente desde el opistodomo Oeste (sin comunicación con la naos). Custodiaba el tesoro de la Liga de Delos y los objetos sagrados de las Panateneas.',
      en: 'Independent rectangular treasury accessible solely from the West opisthodomos (walled off from the naos). It safeguarded the Delian League treasury and Panathenaic regalia.',
    },
    howItWasBuilt: {
      es: 'Para alcanzar la misma altura de techo (≈ 13,4 m) con solo 4 soportes esbeltos sin necesidad de dos pisos, los arquitectos adoptaron el orden jónico, cuya esbeltez (≈ 1:9) resolvía la altura en un único orden gigante.',
      en: 'To reach the same ~13.4 m ceiling height with only 4 slender supports rather than two stacked tiers, the architects chose the tall Ionic order (~1:9 slenderness) in a single soaring tier.',
    },
    structuralRole: {
      es: 'Sostiene cuatro grandes vigas maestras de techo artesonado dejando un amplio espacio diáfano central para vitrinas y cofres del tesoro.',
      en: 'Supports four primary coffered ceiling girders while leaving an uncluttered central chamber for treasury chests and votives.',
    },
    etsaNote: {
      es: 'Pulsa la vista «Tesoro Jónico» para ver las 4 columnas jónicas con basa y volutas dentro de un templo exteriormente dórico.',
      en: 'Select the "Ionic Treasury" camera preset to inspect the 4 volute Ionic columns inside an externally Doric temple.',
    },
  },
  pronaosOpisthodomos: {
    id: 'pronaosOpisthodomos',
    layer: 'panathenaicFrieze',
    code: 'PAR-10',
    name: { es: 'Pronaos y Opistodomo Anfipróstilos Hexástilos', en: 'Amphiprostyle Hexastyle Pronaos & Opisthodomos' },
    subtitle: { es: 'Dos pórticos interiores poco profundos de 6 columnas dóricas', en: 'Twin shallow inner porches of 6 prostyle Doric columns' },
    dimensions: { es: '6 columnas dóricas próstilas en cada frente (H = 10,08 m) + rejas metálicas', en: '6 prostyle Doric columns at each end (H = 10.08 m) + bronze grilles' },
    material: { es: 'Mármol pentélico y verjas de bronce entre columnas para custodiar ofrendas', en: 'Pentelic marble with intercolumnar bronze security grilles' },
    whatIsIt: {
      es: 'Vestíbulos de transición extremadamente comprimidos situados tras las fachadas Este (pronaos de acceso a la naos) y Oeste (opistodomo de acceso a la sala del tesoro).',
      en: 'Compact transitional porches tucked behind the East front (pronaos leading to the naos) and West front (opisthodomos leading to the West treasury).',
    },
    howItWasBuilt: {
      es: 'A diferencia del templo dórico canónico con 2 columnas in antis, el Partenón dispone 6 columnas próstilas completas delante de antas muy cortas, cerradas antiguamente con altas rejas de bronce.',
      en: 'Breaking with the traditional 2-column in-antis porch, the Parthenon sets 6 full prostyle columns before shallow antae, originally enclosed with tall bronze grilles.',
    },
    structuralRole: {
      es: 'Soportan los tramos Este y Oeste del Friso de las Panateneas y gradúan la penumbra sagrada antes de cruzar los colosales portones de bronce de la cella.',
      en: 'Carry the East and West sections of the Panathenaic frieze while stepping light down gently before the towering bronze cella doors.',
    },
    etsaNote: {
      es: 'En «Planta 2D» podrás verificar esta disposición exacta sobre el plano oficial de ETSA: 8 columnas exteriores + 6 columnas interiores próstilas.',
      en: 'Switch to "2D Plan" to compare this exact 8-outer / 6-inner column rhythm directly beside the official ETSA plan.',
    },
  },
  timberRoofTruss: {
    id: 'timberRoofTruss',
    layer: 'timberTruss',
    code: 'PAR-11',
    name: { es: 'Armadura Portante de Madera y Techos Artesonados', en: 'Cedar Timber Roof Structure & Coffered Ceilings' },
    subtitle: { es: 'Sistema griego adintelado de vigas, puntales, cumbrera y casetones', en: 'Greek prop-and-lintel cedar beams, ridge purlin & marble coffers' },
    dimensions: { es: 'Vigas maestras de cedro de sección ≈ 60 × 75 cm · Luz central ≈ 11 m', en: 'Cedar main tie-beams ≈ 60 × 75 cm section · Central clear span ≈ 11 m' },
    material: { es: 'Madera de cedro y ciprés en la cella; vigas y casetones de mármol en el pteroma', en: 'Cedar & cypress timber over the cella; monolithic marble beams & coffers over the pteroma' },
    whatIsIt: {
      es: 'Estructura oculta que sostiene la cubierta a dos aguas: sobre la cella, grandes vigas horizontales de madera con puntales verticales apoyados en las columnatas interiores (sin cerchas trianguladas modernas); sobre el peristilo (pteroma), techos planos casetonados de mármol.',
      en: 'Concealed pitched roof framing: heavy horizontal cedar girders with vertical props resting on the interior colonnades (Greek prop-and-lintel carpentry), paired with marble coffered ceilings over the pteroma walkway.',
    },
    howItWasBuilt: {
      es: 'Las cabezas de las grandes correas (purline) se empotraban en cajas talladas en los muros del tímpano. Todo el artesonado interior estaba policromado con estrellas doradas sobre fondo azul.',
      en: 'Longitudinal purlins socketed into pockets cut behind the pediment tympana. Interior wood coffers were brightly painted with gold stars on blue fields.',
    },
    structuralRole: {
      es: 'Transmite el enorme peso de las tejas de mármol directamente en vertical hacia las columnatas interiores y los muros de la cella, evitando empujes oblicuos.',
      en: 'Transfers the heavy Pentelic marble tile load vertically onto the interior colonnades and cella walls without outward thrust.',
    },
    etsaNote: {
      es: 'Pulsa «Sin cubierta» en Capas Constructivas o activa «Despiece Constructivo» para descubrir la carpintería de cedro y los casetones del pteroma.',
      en: 'Click "Hide roof" in Construction Layers or drag the Exploded View slider to inspect the cedar roof beams and marble pteroma coffers.',
    },
  },
  marbleRoofTiles: {
    id: 'marbleRoofTiles',
    layer: 'marbleRoof',
    code: 'PAR-12',
    name: { es: 'Cubierta de Tejas de Mármol Pentélico, Simas y Gárgolas', en: 'Pentelic Marble Roof Tiles, Simas & Lion-Head Spouts' },
    subtitle: { es: 'Tejas translúcidas de mármol labrado a dos aguas (13,3°)', en: 'Translucent carved Pentelic marble gable tiles (13.3° pitch)' },
    dimensions: { es: 'Faldones a 13,3° · ≈ 8.500 tejas planas (stroteres) y cobijas (kalypteres)', en: '13.3° roof slopes · ~8,500 marble pan tiles (stroteres) & cover tiles (kalypteres)' },
    material: { es: 'Mármol pentélico fino labrado (originalmente tejas de mármol de Paros/Pentélico)', en: 'Thinly carved translucent Pentelic/Parian marble tiles' },
    whatIsIt: {
      es: 'Tejado monumental íntegramente tallado en mármol (en lugar de terracota), rematado en los aleros laterales por antefijas palmeta y cabezas de león gárgolas en las esquinas.',
      en: 'Monumental roof carved entirely in marble (rather than terracotta), finished along the flanks with palmette antefixes and corner lion-head rain spouts.',
    },
    howItWasBuilt: {
      es: 'Cada teja plana llevaba rebordes laterales solapados y juntas cubiertas por tejas cobija pentagonales (sistema corintio) que hacían estanca la cubierta pese a su pendiente muy tendida de 13,3°.',
      en: 'Interlocking Corinthian-type flat pan tiles with raised flanges capped by gabled cover tiles kept the shallow 13.3° pitch completely watertight.',
    },
    structuralRole: {
      es: 'Protege la estructura de madera interior y deja pasar una tenue luz marmórea difusa cuando no hay cielorraso opaco.',
      en: 'Shields the cedar roof carpentry from Mediterranean storms while imparting crisp luminous geometry to the silhouette.',
    },
    etsaNote: {
      es: 'HARQ 1: En los apuntes se subraya expresamente que «las tejas que cubren el tejado también eran de mármol», rasgo de máximo lujo constructivo.',
      en: 'HARQ 1 lecture highlight: even the roof tiles were painstakingly carved in marble — an extraordinary display of Periclean civic wealth.',
    },
  },
};
