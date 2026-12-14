import { ArchitectCodexProfile, BilingualText, CourseId } from '@/types/harq';

export interface CodexDirectoryItem {
  id: string;
  name: string;
  lifespan: string;
  course: CourseId;
  eraLabel: BilingualText;
  keyWork: BilingualText;
  isPrototypeActive: boolean;
}

export const CODEX_DIRECTORY: CodexDirectoryItem[] = [
  {
    id: 'le-corbusier',
    name: 'Le Corbusier',
    lifespan: '1887 – 1965',
    course: 'HARQ2',
    eraLabel: { es: 'Movimiento Moderno · T9', en: 'Modern Movement · U9' },
    keyWork: { es: 'Villa Savoye · Unité · Ronchamp', en: 'Villa Savoye · Unité · Ronchamp' },
    isPrototypeActive: true,
  },
  {
    id: 'ictino-calicrates',
    name: 'Ictino & Calícrates',
    lifespan: 's. V a.C.',
    course: 'HARQ1',
    eraLabel: { es: 'Grecia Clásica · T1', en: 'Classical Greece · U1' },
    keyWork: { es: 'Partenón de Atenas', en: 'Parthenon, Athens' },
    isPrototypeActive: false,
  },
  {
    id: 'apolodoro-damasco',
    name: 'Apolodoro de Damasco',
    lifespan: 'c. 50 – 130 d.C.',
    course: 'HARQ1',
    eraLabel: { es: 'Roma Imperial · T1', en: 'Imperial Rome · U1' },
    keyWork: { es: 'Foro y Basílica Ulpia de Trajano', en: 'Forum & Basilica Ulpia of Trajan' },
    isPrototypeActive: false,
  },
  {
    id: 'brunelleschi',
    name: 'Filippo Brunelleschi',
    lifespan: '1377 – 1446',
    course: 'HARQ1',
    eraLabel: { es: 'Quattrocento · T3', en: 'Quattrocento · U3' },
    keyWork: { es: 'Cúpula de Sta. Maria del Fiore', en: 'Dome of Sta. Maria del Fiore' },
    isPrototypeActive: false,
  },
  {
    id: 'bramante',
    name: 'Donato Bramante',
    lifespan: '1444 – 1514',
    course: 'HARQ1',
    eraLabel: { es: 'Cinquecento · T3', en: 'Cinquecento · U3' },
    keyWork: { es: 'Tempietto · San Pedro', en: 'Tempietto · St. Peter\'s' },
    isPrototypeActive: false,
  },
  {
    id: 'miguel-angel',
    name: 'Miguel Ángel Buonarroti',
    lifespan: '1475 – 1564',
    course: 'HARQ1',
    eraLabel: { es: 'Renacimiento / Manierismo · T3', en: 'Renaissance / Mannerism · U3' },
    keyWork: { es: 'Laurenziana · Capitolio · San Pedro', en: 'Laurentian · Campidoglio · St. Peter\'s' },
    isPrototypeActive: false,
  },
  {
    id: 'palladio',
    name: 'Andrea Palladio',
    lifespan: '1508 – 1580',
    course: 'HARQ1',
    eraLabel: { es: 'Manierismo · T3', en: 'Mannerism · U3' },
    keyWork: { es: 'Villa Rotonda · Basílica de Vicenza', en: 'Villa Rotonda · Basilica Palladiana' },
    isPrototypeActive: false,
  },
  {
    id: 'borromini',
    name: 'Francesco Borromini',
    lifespan: '1599 – 1667',
    course: 'HARQ1',
    eraLabel: { es: 'Barroco · T4', en: 'Baroque · U4' },
    keyWork: { es: 'San Carlo alle Quattro Fontane', en: 'San Carlo alle Quattro Fontane' },
    isPrototypeActive: false,
  },
  {
    id: 'wright',
    name: 'Frank Lloyd Wright',
    lifespan: '1867 – 1959',
    course: 'HARQ2',
    eraLabel: { es: 'Arquitectura Orgánica · T6', en: 'Organic Architecture · U6' },
    keyWork: { es: 'Casa Robie · Fallingwater · Guggenheim', en: 'Robie House · Fallingwater · Guggenheim' },
    isPrototypeActive: false,
  },
  {
    id: 'mies',
    name: 'Ludwig Mies van der Rohe',
    lifespan: '1886 – 1969',
    course: 'HARQ2',
    eraLabel: { es: 'Movimiento Moderno · T8', en: 'Modern Movement · U8' },
    keyWork: { es: 'Pabellón de Barcelona · Crown Hall', en: 'Barcelona Pavilion · Crown Hall' },
    isPrototypeActive: false,
  },
  {
    id: 'aalto',
    name: 'Alvar Aalto',
    lifespan: '1898 – 1976',
    course: 'HARQ2',
    eraLabel: { es: 'Modernidad Nórdica · T12', en: 'Nordic Modernism · U12' },
    keyWork: { es: 'Paimio · Villa Mairea · Säynätsalo', en: 'Paimio · Villa Mairea · Säynätsalo' },
    isPrototypeActive: false,
  },
];

export const LE_CORBUSIER_PROFILE: ArchitectCodexProfile = {
  id: 'le-corbusier',
  name: 'Le Corbusier',
  legalName: 'Charles-Édouard Jeanneret-Gris',
  lifespan: '6 oct. 1887 – 27 ago. 1965',
  birthPlace: { es: 'La Chaux-de-Fonds, Suiza', en: 'La Chaux-de-Fonds, Switzerland' },
  deathPlace: { es: 'Roquebrune-Cap-Martin, Francia', en: 'Roquebrune-Cap-Martin, France' },
  course: 'HARQ2',
  syllabusTopic: {
    es: 'HARQ 2 · Tema 9 · Formas bajo la luz: Le Corbusier',
    en: 'HARQ 2 · Unit 9 · Forms under light: Le Corbusier',
  },
  portrait: 'assets/codex/lc-portrait-photo.jpg',
  quote: {
    es: '«La arquitectura es el juego sabio, correcto y magnífico de los volúmenes reunidos bajo la luz.»',
    en: '“Architecture is the masterly, correct and magnificent play of masses brought together in light.”',
  },
  quoteSource: 'Vers une architecture (Hacia una arquitectura), París, 1923',
  overview: {
    es: 'Arquitecto, urbanista, teórico y pintor suizo nacionalizado francés en 1930. Figura central de la arquitectura del siglo XX: formuló la independencia del esqueleto de hormigón armado (Sistema Dom-Ino, 1914), codificó la sintaxis purista en los Cinco Puntos de una Nueva Arquitectura (1926–27), lideró los CIAM y la Carta de Atenas, creó el sistema antropométrico Modulor (1948) y, tras 1945, transformó su propio lenguaje hacia la plasticidad escultórica del béton brut.',
    en: 'Swiss-born architect, urbanist, theorist and painter, naturalized French in 1930. A central figure of 20th-century architecture: he formulated the independence of the reinforced-concrete frame (Dom-Ino System, 1914), codified Purist syntax in the Five Points of a New Architecture (1926–27), led CIAM and the Athens Charter, created the Modulor anthropometric system (1948) and, after 1945, transformed his own language towards the sculptural plasticity of béton brut.',
  },
  chronology: [
    {
      years: '1907 – 1914',
      stage: { es: 'Aprendizaje y Viaje de Oriente', en: 'Apprenticeship & Journey to the East' },
      detail: {
        es: 'Colabora con Auguste Perret en París (hormigón armado, 1908) y con Peter Behrens en Berlín (1910). En 1911 recorre Atenas, Estambul y Roma: el Partenón fija su ideal de proporción y volumen puro.',
        en: 'Works with Auguste Perret in Paris (reinforced concrete, 1908) and Peter Behrens in Berlin (1910). In 1911 travels through Athens, Istanbul and Rome: the Parthenon sets his ideal of proportion and pure volume.',
      },
    },
    {
      years: '1914 – 1931',
      stage: { es: 'Sistema Dom-Ino, Purismo y Villas Blancas', en: 'Dom-Ino System, Purism & White Villas' },
      detail: {
        es: ' Concibe la estructura Dom-Ino (1914), funda L’Esprit Nouveau con Amédée Ozenfant (1920), adopta el seudónimo Le Corbusier y culmina el ciclo purista en Villa Stein (1927) y Villa Savoye (1929–31).',
        en: 'Conceives the Dom-Ino frame (1914), co-founds L’Esprit Nouveau with Amédée Ozenfant (1920), adopts the pseudonym Le Corbusier and culminates the Purist cycle in Villa Stein (1927) and Villa Savoye (1929–31).',
      },
    },
    {
      years: '1922 – 1943',
      stage: { es: 'Teoría Urbana y CIAM', en: 'Urban Theory & CIAM' },
      detail: {
        es: 'Desarrolla la Ville Contemporaine (1922), el Plan Voisin (1925), la Ville Radieuse (1930), el Plan Obus para Argel (1931) y los principios funcionales publicados en la Carta de Atenas (1943).',
        en: 'Develops the Ville Contemporaine (1922), Plan Voisin (1925), Ville Radieuse (1930), Plan Obus for Algiers (1931) and the functional principles published in the Athens Charter (1943).',
      },
    },
    {
      years: '1945 – 1965',
      stage: { es: 'Béton Brut, Escala Cívica y Brutalismo Poético', en: 'Béton Brut, Civic Scale & Poetic Brutalism' },
      detail: {
        es: 'Construye la Unité d’Habitation de Marsella (1945–52), la capilla de Ronchamp (1950–55), el convento de La Tourette (1953–60) y el Capitolio de Chandigarh en la India (1951–65).',
        en: 'Builds the Unité d’Habitation in Marseille (1945–52), Ronchamp Chapel (1950–55), La Tourette Convent (1953–60) and the Capitol Complex of Chandigarh in India (1951–65).',
      },
    },
  ],
  domInoElements: [
    {
      id: 'footings',
      title: { es: '1. Dados de cimentación', en: '1. Pedestal footings' },
      detail: {
        es: 'Zapatas puntuales prefabricadas o in situ que elevan el forjado inferior sobre la humedad del terreno sin muros de sótano continuos.',
        en: 'Point footings elevating the lower slab above ground dampness without continuous basement load-bearing walls.',
      },
    },
    {
      id: 'columns',
      title: { es: '2. Soportes esbeltos (pilotis)', en: '2. Slender columns (pilotis)' },
      detail: {
        es: 'Seis pilares de sección cuadrada de hormigón armado retranqueados respecto al borde del forjado, liberando por completo el plano de fachada.',
        en: 'Six square reinforced-concrete columns set back from the slab edge, completely freeing the façade plane.',
      },
    },
    {
      id: 'slabs',
      title: { es: '3. Forjados planos sin vigas vistas', en: '3. Flat slabs without drop beams' },
      detail: {
        es: 'Losas horizontales lisas (forjados de bovedillas y viguetas embebidas) que permiten trazar tabiques libremente en cualquier planta.',
        en: 'Smooth flat slabs (hollow-tile ribbed construction flush on both faces) allowing partitions to be placed freely on every floor.',
      },
    },
    {
      id: 'stairs',
      title: { es: '4. Escalera exenta en voladizo', en: '4. Cantilevered independent stair' },
      detail: {
        es: 'Núcleo vertical mínimo de dos tramos que conecta las bandejas estructurales sin interferir en la cuadrícula libre.',
        en: 'Minimal two-flight vertical stair linking the structural trays without obstructing the open grid.',
      },
    },
  ],
  fivePoints: [
    {
      number: '01',
      zoneId: 'pilotis',
      title: { es: 'Los Pilotis', en: 'The Pilotis' },
      description: {
        es: 'El edificio se eleva sobre soportes puntuales de hormigón armado (retícula de ≈ 4,75 m en Villa Savoye), liberando la cota cero para la circulación, el jardín y el giro del automóvil.',
        en: 'The building rises on slender reinforced-concrete columns (≈ 4.75 m grid at Villa Savoye), freeing the ground plane for circulation, landscape and the turning radius of the automobile.',
      },
    },
    {
      number: '02',
      zoneId: 'roof',
      title: { es: 'La Terraza-Jardín', en: 'The Roof Garden' },
      description: {
        es: 'La cubierta plana devuelve a la naturaleza la superficie ocupada por la casa, protege térmicamente la losa de hormigón frente a dilataciones y culmina el recorrido arquitectónico en un solárium.',
        en: 'The flat roof returns the building footprint to nature, thermally protects the concrete slab against expansion and culminates the architectural promenade in a solarium.',
      },
    },
    {
      number: '03',
      zoneId: 'plan',
      title: { es: 'La Planta Libre', en: 'The Free Plan' },
      description: {
        es: 'Eliminado el muro de carga, cada nivel se distribuye con absoluta independencia funcional; la rampa central cose espacialmente las plantas.',
        en: 'With load-bearing walls eliminated, each level is partitioned with complete functional independence; the central ramp spatially stitches the floors together.',
      },
    },
    {
      number: '04',
      zoneId: 'window',
      title: { es: 'La Ventana Longitudinal', en: 'The Ribbon Window' },
      description: {
        es: 'La fenêtre en longueur recorre la fachada de extremo a extremo sin dinteles portantes, proporcionando iluminación homogénea y encuadrando el paisaje horizontal.',
        en: 'The fenêtre en longueur spans the façade from end to end without load-bearing lintels, providing uniform daylight and framing the horizontal landscape.',
      },
    },
    {
      number: '05',
      zoneId: 'facade',
      title: { es: 'La Fachada Libre', en: 'The Free Façade' },
      description: {
        es: 'Al retranquearse los pilares respecto al borde del forjado en voladizo, la fachada pasa a ser una membrana ligera libre de responsabilidad estructural.',
        en: 'Because columns are recessed behind the cantilevered slab edge, the façade becomes a lightweight membrane free of structural duty.',
      },
    },
  ],
  canonicalWorks: [
    {
      id: 'dom-ino',
      title: { es: 'Sistema Dom-Ino', en: 'Dom-Ino System' },
      year: '1914 – 1915',
      location: { es: 'Prototipo teórico (con Max Du Bois)', en: 'Theoretical prototype (with Max Du Bois)' },
      dimensions: '3 losas · 6 soportes retranqueados · escalera modular',
      syllabusRef: { es: 'HARQ 2 · T9 & T10 · Obligado Reconocimiento', en: 'HARQ 2 · U9 & U10 · Mandatory Recognition' },
      image: 'assets/codex/lc-domino.jpg',
      summary: {
        es: 'Prototipo estandarizado para la reconstrucción europea tras la Primera Guerra Mundial. Separa definitivamente estructura portante y cerramiento.',
        en: 'Standardized prototype for post-WWI European reconstruction. Permanently separates load-bearing structure from enclosure.',
      },
      tectonicKey: { es: 'Esqueleto independiente de hormigón armado', en: 'Independent reinforced-concrete skeleton' },
    },
    {
      id: 'villa-savoye-codex',
      title: { es: 'Villa Savoye («Les Heures Claires»)', en: 'Villa Savoye (“Les Heures Claires”)' },
      year: '1928 – 1931',
      location: { es: 'Poissy, Francia', en: 'Poissy, France' },
      dimensions: '21,5 × 19,5 m · retícula estructural 4,75 × 4,75 m',
      syllabusRef: { es: 'HARQ 2 · T9 · Obligado Reconocimiento', en: 'HARQ 2 · U9 · Mandatory Recognition' },
      image: 'assets/works/villa-savoye.jpg',
      secondaryImage: 'assets/codex/lc-savoye-sketch.jpg',
      summary: {
        es: 'Síntesis magistral de los Cinco Puntos y de la promenade architecturale: la curva de planta baja responde al radio de giro del automóvil de la época.',
        en: 'Masterful synthesis of the Five Points and the promenade architecturale: the ground-floor curve matches the turning radius of a 1920s automobile.',
      },
      tectonicKey: { es: 'Cinco Puntos + Promenade Architecturale', en: 'Five Points + Promenade Architecturale' },
    },
    {
      id: 'unite-marseille',
      title: { es: 'Unité d’Habitation (Cité Radieuse)', en: 'Unité d’Habitation (Cité Radieuse)' },
      year: '1945 – 1952',
      location: { es: 'Marsella, Francia', en: 'Marseille, France' },
      dimensions: '135 × 24 m · H 56 m · 337 viviendas en 23 tipos',
      syllabusRef: { es: 'HARQ 2 · T9 · Obligado Reconocimiento', en: 'HARQ 2 · U9 · Mandatory Recognition' },
      image: 'assets/codex/lc-t9-p9.jpg',
      secondaryImage: 'assets/codex/lc-modulor.jpg',
      summary: {
        es: 'Ciudad jardín vertical para ~1.600 habitantes dimensionada íntegramente con el Modulor. Células dúplex encajadas en sección alrededor de calles interiores cada tres plantas y equipamiento colectivo en cubierta.',
        en: 'Vertical garden city for ~1,600 residents dimensioned entirely with the Modulor. Interlocking duplex cells around internal streets every three floors and collective facilities on the roof.',
      },
      tectonicKey: { es: 'Béton brut · Modulor · Brise-soleil · Sección dúplex', en: 'Béton brut · Modulor · Brise-soleil · Duplex section' },
    },
    {
      id: 'ronchamp',
      title: { es: 'Capilla de Notre-Dame du Haut', en: 'Chapel of Notre-Dame du Haut' },
      year: '1950 – 1955',
      location: { es: 'Ronchamp, Francia', en: 'Ronchamp, France' },
      dimensions: 'Nave ≈ 25 × 15 m · muros de hasta 3 m de espesor',
      syllabusRef: { es: 'HARQ 2 · T9 · Obligado Reconocimiento', en: 'HARQ 2 · U9 · Mandatory Recognition' },
      image: 'assets/codex/lc-ronchamp-drawing.jpg',
      secondaryImage: 'assets/codex/lc-t9-p10.jpg',
      summary: {
        es: 'Giro expresivo de posguerra: muros curvos abocinados perforados por aberturas de luz coloreada y una cáscara hueca de hormigón inspirada en el caparazón de un cangrejo que flota 10 cm sobre los muros.',
        en: 'Post-war expressive shift: battered curved walls pierced by splayed coloured light apertures and a hollow concrete shell inspired by a crab carapace floating 10 cm above the walls.',
      },
      tectonicKey: { es: 'Acústica visual · Cáscara hueca de hormigón · Luz dramatizada', en: 'Visual acoustics · Hollow concrete shell · Dramatized light' },
    },
    {
      id: 'la-tourette',
      title: { es: 'Convento de Sainte-Marie de La Tourette', en: 'Convent of Sainte-Marie de La Tourette' },
      year: '1953 – 1960',
      location: { es: 'Éveux-sur-l’Arbresle, Lyon, Francia', en: 'Éveux-sur-l’Arbresle, Lyon, France' },
      dimensions: '100 celdas individuales · claustro suspendido en pendiente',
      syllabusRef: { es: 'HARQ 2 · T9 · Obligado Reconocimiento', en: 'HARQ 2 · U9 · Mandatory Recognition' },
      image: 'assets/codex/lc-t9-p11.jpg',
      summary: {
        es: 'Reinterpretación moderna de la tipología monástica cisterciense sobre una ladera pronunciada, con «cañones de luz» cenitales y paneles de vidrio ondulatoires diseñados con Iannis Xenakis.',
        en: 'Modern reinterpretation of the Cistercian monastic typology on a steep slope, featuring zenithal “light cannons” and rhythms of ondulatoires glazing designed with Iannis Xenakis.',
      },
      tectonicKey: { es: 'Hormigón visto · Ondulatoires · Cañones de luz', en: 'Exposed concrete · Ondulatoires · Light cannons' },
    },
    {
      id: 'chandigarh',
      title: { es: 'Plan Urbano y Capitolio de Chandigarh', en: 'Master Plan & Capitol Complex, Chandigarh' },
      year: '1951 – 1965',
      location: { es: 'Punyab / Haryana, India', en: 'Punjab / Haryana, India' },
      dimensions: 'Sectores de 800 × 1.200 m · Palacio de la Asamblea',
      syllabusRef: { es: 'HARQ 2 · T9 & T11 · Obligado Reconocimiento', en: 'HARQ 2 · U9 & U11 · Mandatory Recognition' },
      image: 'assets/codex/lc-t9-p12.jpg',
      secondaryImage: 'assets/codex/lc-plan-voisin.jpg',
      summary: {
        es: 'Nueva capital estatal ordenada mediante la jerarquía viaria de las «7 V» y coronada por el conjunto monumental del Capitolio (Tribunal Supremo, Secretariado y Asamblea con hiperboloide).',
        en: 'New state capital ordered by the “7 Vs” road hierarchy and crowned by the monumental Capitol Complex (High Court, Secretariat and Palace of Assembly with hyperboloid tower).',
      },
      tectonicKey: { es: 'Urbanismo de las 7 V · Parasol monumental de hormigón', en: '7 Vs urbanism · Monumental concrete parasol' },
    },
  ],
  bibliography: [
    'Temario Oficial HARQ 2 & TAR 05b Maestros — Departamento de Composición Arquitectónica, ETSA-UPV.',
    'Le Corbusier — Vers une architecture (Crès, París, 1923) / El Modulor (1948, 1955).',
    'Boesiger, W. & Stonorov, O. — Le Corbusier: Œuvre complète, 8 vols. (Birkhäuser).',
    'Curtis, W. J. R. — Le Corbusier: Ideas and Forms (Phaidon, 1986).',
    'Fondation Le Corbusier, París — Archivos catalogados y expediente UNESCO (2016).',
  ],
};
