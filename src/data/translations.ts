import { BilingualText, Language } from '@/types/harq';

export const t = (text: BilingualText, lang: Language): string => text[lang];

export const UI_TEXT = {
  subtitleApp: {
    es: 'Historia de la Arquitectura · ETSA I & II',
    en: 'History of Architecture · ETSA I & II',
  },
  heroHeadline: {
    es: 'La materia, la luz y la estructura a través del tiempo.',
    en: 'Matter, light, and structure across time.',
  },
  heroDescription: {
    es: 'Estudio interactivo 3D, archivo docente riguroso de HARQ 1 y HARQ 2, y Códex de maestros de la arquitectura.',
    en: 'Interactive 3D studio, rigorous academic archive of HARQ 1 & HARQ 2, and Codex of architectural masters.',
  },
  startButton: {
    es: 'Iniciar Estudio',
    en: 'Start Studio',
  },
  settingsButton: {
    es: 'Configuración',
    en: 'Settings',
  },
  soundOn: {
    es: 'Sonido ambiental activo',
    en: 'Ambient sound active',
  },
  soundOff: {
    es: 'Sonido ambiental desactivado',
    en: 'Ambient sound muted',
  },
  navStart: {
    es: 'Inicio',
    en: 'Home',
  },
  navCatalog: {
    es: 'Épocas y Obras',
    en: 'Eras & Works',
  },
  navStudio3D: {
    es: 'Estudio 3D',
    en: '3D Studio',
  },
  navCodex: {
    es: 'Códex',
    en: 'Codex',
  },
  viewByEras: {
    es: 'Por Épocas Históricas',
    en: 'By Historical Eras',
  },
  viewBySyllabus: {
    es: 'Por Temario ETSA (HARQ 1 / 2)',
    en: 'By ETSA Syllabus (HARQ 1 / 2)',
  },
  allCourses: {
    es: 'Todo el Temario',
    en: 'Full Curriculum',
  },
  searchPlaceholder: {
    es: 'Buscar obra, arquitecto, época o técnica...',
    en: 'Search work, architect, era, or technique...',
  },
  open3DStudio: {
    es: 'Abrir Estudio 3D Interactivo',
    en: 'Open Interactive 3D Studio',
  },
  prototypeActiveBadge: {
    es: 'Modelo 3D Multicapa Activo',
    en: 'Multi-Layer 3D Model Active',
  },
  catalogPreviewBadge: {
    es: 'Ficha Documental',
    en: 'Archival Sheet',
  },
  mandatoryBadge: {
    es: 'Obligado Reconocimiento',
    en: 'Mandatory Recognition',
  },
  layersTitle: {
    es: 'Capas Constructivas',
    en: 'Constructive Layers',
  },
  explodedView: {
    es: 'Despiece Constructivo',
    en: 'Exploded Assembly',
  },
  extrusion2Dto3D: {
    es: 'Extrusión Planta 2D → 3D',
    en: '2D Plan → 3D Extrusion',
  },
  sectionCut: {
    es: 'Corte Axial (Sección)',
    en: 'Axial Section Cut',
  },
  sunAngle: {
    es: 'Luz Cenital (Óculo)',
    en: 'Zenithal Light (Oculus)',
  },
  resetView: {
    es: 'Restablecer Vista',
    en: 'Reset View',
  },
  clickToInspectHint: {
    es: 'Haz clic sobre cualquier elemento del modelo 3D (tejas, rastreles, cerchas, capiteles, arcos de descarga, casetones...) para inspeccionar cómo se construyó.',
    en: 'Click any element on the 3D model (tiles, battens, trusses, capitals, relieving arches, coffers...) to inspect how it was built.',
  },
  settingsTitle: {
    es: 'Configuración del Sistema',
    en: 'System Preferences',
  },
  languageLabel: {
    es: 'Idioma de la Interfaz y Contenidos',
    en: 'Interface & Content Language',
  },
  appearanceLabel: {
    es: 'Apariencia Editorial',
    en: 'Editorial Appearance',
  },
  darkMode: {
    es: 'Negro Obsidiana (Estudio)',
    en: 'Obsidian Black (Studio)',
  },
  lightMode: {
    es: 'Blanco Galería (Papel)',
    en: 'Gallery White (Paper)',
  },
  audioSectionLabel: {
    es: 'Acústica Ambiental',
    en: 'Ambient Acoustics',
  },
  volumeLabel: {
    es: 'Nivel de resonancia espacial',
    en: 'Spatial resonance level',
  },
  cadOptionsLabel: {
    es: 'Precisión del Visor 3D Mini-CAD',
    en: '3D Mini-CAD Viewer Precision',
  },
  cadGridToggle: {
    es: 'Mostrar retícula métrica y ejes de replanteo',
    en: 'Show metric grid and layout axes',
  },
  cadDimensionsToggle: {
    es: 'Mostrar cotas arquitectónicas principales',
    en: 'Show primary architectural dimensions',
  },
  closeLabel: {
    es: 'Cerrar',
    en: 'Close',
  },
} as const;
