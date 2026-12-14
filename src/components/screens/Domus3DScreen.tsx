import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  FileText,
  Home,
  Info,
  Layers,
  Maximize2,
  RotateCcw,
  Scissors,
  Sun,
  X,
} from 'lucide-react';
import {
  AppSettings,
  DomusCameraPreset,
  DomusLayerKey,
  DomusTypologyMode,
  VitruvianAtriumType,
  Work3DId,
} from '@/types/harq';
import {
  DOMUS_ELEMENT_ORDER,
  DOMUS_ELEMENTS,
  DOMUS_LAYER_LABELS,
  DOMUS_LAYER_ORDER,
  DOMUS_TYPOLOGY_INFO,
  POMPEIAN_STYLES,
  VITRUVIAN_ATRIA_INFO,
} from '@/data/domus';
import { DomusRenderMode, DomusScene } from '@/three/DomusScene';
import { t, UI_TEXT } from '@/data/translations';
import { ambientAudio } from '@/utils/ambientAudio';

interface Domus3DScreenProps {
  settings: AppSettings;
  onBackToCatalog: () => void;
  onSwitchWork: (id: Work3DId) => void;
}

const DEFAULT_LAYERS: Record<DomusLayerKey, boolean> = {
  roofTiles: true,
  roofTimber: true,
  upperFloor: false,
  masonryWalls: true,
  frescoFloors: true,
  columnsOrders: true,
  furnitureLife: true,
  waterCistern: true,
  gardenStreet: true,
  analyticAxis: false,
};

const ATRIUM_TYPES: VitruvianAtriumType[] = [
  'tuscanicum',
  'tetrastylum',
  'corinthium',
  'displuviatum',
  'testudinatum',
];

const TYPOLOGY_MODES: DomusTypologyMode[] = ['italic', 'hellenistic', 'upperFloor'];

export const Domus3DScreen: React.FC<Domus3DScreenProps> = ({
  settings,
  onBackToCatalog,
  onSwitchWork,
}) => {
  const { lang, theme } = settings;
  const dark = theme === 'dark';

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<DomusScene | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>('atriumHall');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<DomusCameraPreset>('orbit');
  const [typologyMode, setTypologyMode] = useState<DomusTypologyMode>('hellenistic');
  const [atriumType, setAtriumType] = useState<VitruvianAtriumType>('tuscanicum');
  const [renderMode, setRenderMode] = useState<DomusRenderMode>('material');
  const [layers, setLayers] = useState<Record<DomusLayerKey, boolean>>(DEFAULT_LAYERS);
  const [layersPanelOpen, setLayersPanelOpen] = useState(true);
  const [exploded, setExploded] = useState(0);
  const [extrusion, setExtrusion] = useState(1);
  const [sectionOn, setSectionOn] = useState(false);
  const [sunHour, setSunHour] = useState(11.0);
  const [rightTab, setRightTab] = useState<'inspect' | 'housing' | 'sheets'>('inspect');
  const [lightboxImg, setLightboxImg] = useState<{ src: string; caption: string } | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    const instance = new DomusScene(mountRef.current, {
      theme: settings.theme,
      quality: settings.graphicsQuality,
      onSelect: (id) => {
        setSelectedId(id);
        if (id) {
          setRightTab('inspect');
          ambientAudio.playSubtleClick();
        }
      },
      onHover: (id) => setHoveredId(id),
    });
    instance.select('atriumHall');
    instance.setGridVisible(settings.showCadGrid);
    instance.setDimensionsVisible(settings.showDimensions);
    sceneRef.current = instance;

    return () => {
      instance.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.setTheme(settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    sceneRef.current?.setGridVisible(settings.showCadGrid);
  }, [settings.showCadGrid]);

  useEffect(() => {
    sceneRef.current?.setDimensionsVisible(settings.showDimensions);
  }, [settings.showDimensions]);

  const toggleLayer = (key: DomusLayerKey) => {
    setLayers((prev) => {
      const nextVal = !prev[key];
      sceneRef.current?.setLayerVisible(key, nextVal);
      return { ...prev, [key]: nextVal };
    });
    ambientAudio.playSubtleClick();
  };

  const applyTypologyMode = (mode: DomusTypologyMode) => {
    setTypologyMode(mode);
    sceneRef.current?.setTypologyMode(mode);
    setLayers((prev) => ({ ...prev, upperFloor: mode === 'upperFloor' }));
    if (mode === 'upperFloor') {
      setSelectedId('upperCenacula');
      sceneRef.current?.select('upperCenacula');
    } else if (mode === 'italic') {
      setSelectedId('viridarium');
      sceneRef.current?.select('viridarium');
    }
    ambientAudio.playSubtleClick();
  };

  const applyAtriumType = (type: VitruvianAtriumType) => {
    setAtriumType(type);
    sceneRef.current?.setAtriumType(type);
    setSelectedId('compluviumRoof');
    sceneRef.current?.select('compluviumRoof');
    ambientAudio.playSubtleClick();
  };

  const applyLayerPreset = (mode: 'all' | 'hide-tiles' | 'open-interior' | 'axial-scheme') => {
    let next: Record<DomusLayerKey, boolean>;
    if (mode === 'hide-tiles') {
      next = { ...DEFAULT_LAYERS, upperFloor: typologyMode === 'upperFloor', roofTiles: false, roofTimber: true };
    } else if (mode === 'open-interior') {
      next = { ...DEFAULT_LAYERS, upperFloor: false, roofTiles: false, roofTimber: false };
    } else if (mode === 'axial-scheme') {
      next = { ...DEFAULT_LAYERS, upperFloor: false, roofTiles: false, roofTimber: false, analyticAxis: true };
    } else {
      next = { ...DEFAULT_LAYERS, upperFloor: typologyMode === 'upperFloor' };
    }
    setLayers(next);
    (Object.keys(next) as DomusLayerKey[]).forEach((k) => {
      sceneRef.current?.setLayerVisible(k, next[k]);
    });
  };

  const handleCameraPreset = (preset: DomusCameraPreset) => {
    setActivePreset(preset);
    sceneRef.current?.setCameraPreset(preset);

    if (preset === 'section') {
      setSectionOn(true);
      sceneRef.current?.setSection(true);
      if (extrusion < 0.2) {
        setExtrusion(1);
        sceneRef.current?.setExtrusion(1);
      }
    } else if (preset === 'plan2d') {
      setSectionOn(false);
      sceneRef.current?.setSection(false);
      setLayers((prev) => ({ ...prev, roofTiles: false, roofTimber: false, upperFloor: false, analyticAxis: true }));
      sceneRef.current?.setLayerVisible('roofTiles', false);
      sceneRef.current?.setLayerVisible('roofTimber', false);
      sceneRef.current?.setLayerVisible('upperFloor', false);
      sceneRef.current?.setLayerVisible('analyticAxis', true);
    } else {
      if (sectionOn) {
        setSectionOn(false);
        sceneRef.current?.setSection(false);
      }
      if (extrusion < 0.2) {
        setExtrusion(1);
        sceneRef.current?.setExtrusion(1);
      }
      if (preset === 'triclinium' && typologyMode === 'italic') {
        applyTypologyMode('hellenistic');
      }
      if (preset === 'triclinium') {
        setSelectedId('triclinium');
        sceneRef.current?.select('triclinium');
      } else if (preset === 'peristyleGarden') {
        if (typologyMode === 'italic') applyTypologyMode('hellenistic');
        setSelectedId('peristylium');
        sceneRef.current?.select('peristylium');
      } else if (preset === 'axialVista') {
        setSelectedId('tablinum');
        sceneRef.current?.select('tablinum');
      }
    }
  };

  const handleResetAll = () => {
    setTypologyMode('hellenistic');
    sceneRef.current?.setTypologyMode('hellenistic');
    setAtriumType('tuscanicum');
    sceneRef.current?.setAtriumType('tuscanicum');
    setLayers({ ...DEFAULT_LAYERS });
    (Object.keys(DEFAULT_LAYERS) as DomusLayerKey[]).forEach((k) => {
      sceneRef.current?.setLayerVisible(k, DEFAULT_LAYERS[k]);
    });
    setExploded(0);
    sceneRef.current?.setExploded(0);
    setExtrusion(1);
    sceneRef.current?.setExtrusion(1);
    setSectionOn(false);
    sceneRef.current?.setSection(false);
    setSunHour(11.0);
    sceneRef.current?.setSunHour(11.0);
    setActivePreset('orbit');
    sceneRef.current?.setCameraPreset('orbit');
    setSelectedId('atriumHall');
    sceneRef.current?.select('atriumHall');
  };

  const handleSelectFromList = (id: string) => {
    setSelectedId(id);
    sceneRef.current?.select(id);
    const detail = DOMUS_ELEMENTS[id];
    if (detail && !layers[detail.layer]) {
      setLayers((prev) => ({ ...prev, [detail.layer]: true }));
      sceneRef.current?.setLayerVisible(detail.layer, true);
    }
    if (id === 'upperCenacula' && typologyMode !== 'upperFloor') {
      applyTypologyMode('upperFloor');
    }
  };

  const activeElement = selectedId ? DOMUS_ELEMENTS[selectedId] : null;
  const hoveredElement = hoveredId ? DOMUS_ELEMENTS[hoveredId] : null;

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
      {/* ─────────────── LEFT: 3D PARAMETRIC DOMUS STUDIO VIEWPORT ─────────────── */}
      <div className="relative flex-1 min-h-[420px] overflow-hidden select-none">
        <div ref={mountRef} className="w-full h-full" />

        {/* Top Bar Row 1: Catalog + 3-Monument Switcher + Cameras */}
        <div className="absolute top-3 left-3.5 right-3.5 flex flex-col gap-1.5 pointer-events-none">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
              <button
                onClick={onBackToCatalog}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium border backdrop-blur-xl transition ${
                  dark
                    ? 'bg-black/72 hover:bg-black/90 border-white/15 text-zinc-200'
                    : 'bg-white/88 hover:bg-white border-black/15 text-zinc-800 shadow-sm'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{lang === 'es' ? 'Catálogo' : 'Catalog'}</span>
              </button>

              {/* 7-Monument Switcher Pill */}
              <div
                className={`inline-flex p-0.5 rounded-full border backdrop-blur-xl text-[10px] ${
                  dark ? 'bg-black/72 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'
                }`}
              >
                <button
                  onClick={() => onSwitchWork('partenon')}
                  className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition"
                >
                  {lang === 'es' ? 'Partenón' : 'Parthenon'}
                </button>
                <button
                  onClick={() => onSwitchWork('panteon')}
                  className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition"
                >
                  {lang === 'es' ? 'Panteón' : 'Pantheon'}
                </button>
                <button
                  onClick={() => onSwitchWork('coliseo')}
                  className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition"
                >
                  {lang === 'es' ? 'Coliseo' : 'Colosseum'}
                </button>
                <button
                  className={`px-1.5 py-1 rounded-full font-semibold transition ${
                    dark ? 'bg-white text-black' : 'bg-black text-white'
                  }`}
                >
                  Domus
                </button>
                <button
                  onClick={() => onSwitchWork('teatro')}
                  className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition"
                >
                  {lang === 'es' ? 'Teatro' : 'Theatre'}
                </button>
                <button
                  onClick={() => onSwitchWork('termas')}
                  className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition"
                >
                  {lang === 'es' ? 'Termas' : 'Thermae'}
                </button>
                <button
                  onClick={() => onSwitchWork('santa-sofia')}
                  className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition"
                >
                  {lang === 'es' ? 'Sta. Sofía' : 'H. Sophia'}
                </button>
              </div>

              {/* Camera Presets */}
              <div
                className={`inline-flex flex-wrap items-center p-0.5 rounded-full border backdrop-blur-xl ${
                  dark ? 'bg-black/72 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'
                }`}
              >
                {(
                  [
                    { id: 'orbit', es: '360°', en: '360°' },
                    { id: 'axialVista', es: 'Eje Axial', en: 'Axial Vista' },
                    { id: 'atriumDetail', es: 'Atrio', en: 'Atrium' },
                    { id: 'peristyleGarden', es: 'Peristilo', en: 'Peristyle' },
                    { id: 'triclinium', es: 'Triclinium', en: 'Triclinium' },
                    { id: 'section', es: 'Sección', en: 'Section' },
                    { id: 'plan2d', es: 'Planta 2D', en: '2D Plan' },
                    { id: 'elevation', es: 'Calle', en: 'Street' },
                  ] as { id: DomusCameraPreset; es: string; en: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleCameraPreset(p.id)}
                    className={`px-2 py-1 rounded-full text-[10.5px] font-medium transition ${
                      activePreset === p.id
                        ? dark
                          ? 'bg-white text-black font-semibold'
                          : 'bg-black text-white font-semibold'
                        : dark
                          ? 'text-zinc-300 hover:text-white'
                          : 'text-zinc-600 hover:text-black'
                    }`}
                  >
                    {p[lang]}
                  </button>
                ))}
              </div>
            </div>

            {/* PBR / Maquette + Reset */}
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <div
                className={`inline-flex p-0.5 rounded-full border backdrop-blur-xl text-[10.5px] ${
                  dark ? 'bg-black/72 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'
                }`}
              >
                <button
                  onClick={() => {
                    setRenderMode('material');
                    sceneRef.current?.setRenderMode('material');
                  }}
                  className={`px-2.5 py-1 rounded-full font-medium transition ${
                    renderMode === 'material'
                      ? dark ? 'bg-white text-black' : 'bg-black text-white'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  PBR
                </button>
                <button
                  onClick={() => {
                    setRenderMode('maqueta');
                    sceneRef.current?.setRenderMode('maqueta');
                  }}
                  className={`px-2.5 py-1 rounded-full font-medium transition ${
                    renderMode === 'maqueta'
                      ? dark ? 'bg-white text-black' : 'bg-black text-white'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {lang === 'es' ? 'Maqueta' : 'Maquette'}
                </button>
              </div>
              <button
                onClick={handleResetAll}
                className={`p-1.5 rounded-full border backdrop-blur-xl transition ${
                  dark
                    ? 'bg-black/72 hover:bg-black/90 border-white/15 text-zinc-200'
                    : 'bg-white/88 hover:bg-white border-black/15 text-zinc-800 shadow-sm'
                }`}
                title={t(UI_TEXT.resetView, lang)}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Top Bar Row 2: 3 Historical Typology Variants + 5 Vitruvian Atrium Types! */}
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            {/* Typology Variant Pill */}
            <div
              className={`inline-flex items-center p-0.5 rounded-full border backdrop-blur-xl text-[10px] ${
                dark ? 'bg-black/72 border-white/15' : 'bg-white/90 border-black/15 shadow-sm'
              }`}
            >
              <span className="px-2 font-mono uppercase opacity-55">
                {lang === 'es' ? 'Tipo:' : 'Type:'}
              </span>
              {TYPOLOGY_MODES.map((m) => (
                <button
                  key={m}
                  onClick={() => applyTypologyMode(m)}
                  className={`px-2.5 py-1 rounded-full font-medium transition ${
                    typologyMode === m
                      ? dark ? 'bg-white text-black font-semibold' : 'bg-black text-white font-semibold'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {t(DOMUS_TYPOLOGY_INFO[m].label, lang)}
                </button>
              ))}
            </div>

            {/* 5 Vitruvian Atria Switcher (Book VI.3) */}
            <div
              className={`inline-flex flex-wrap items-center p-0.5 rounded-full border backdrop-blur-xl text-[10px] ${
                dark ? 'bg-black/72 border-white/15' : 'bg-white/90 border-black/15 shadow-sm'
              }`}
            >
              <span className="px-2 font-mono uppercase opacity-55">
                {lang === 'es' ? 'Atrio (Vitruvio VI):' : 'Atrium (Vitruvius VI):'}
              </span>
              {ATRIUM_TYPES.map((a) => (
                <button
                  key={a}
                  onClick={() => applyAtriumType(a)}
                  className={`px-2 py-1 rounded-full font-medium transition ${
                    atriumType === a
                      ? dark ? 'bg-white text-black font-semibold' : 'bg-black text-white font-semibold'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {t(VITRUVIAN_ATRIA_INFO[a].label, lang)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Floating Layer Manager HUD (Left Side — positioned cleanly below Row 2!) */}
        <div
          className={`absolute left-3.5 top-24 w-64 rounded-2xl border backdrop-blur-xl transition overflow-hidden ${
            dark
              ? 'bg-black/74 border-white/15 text-[#F5F5F7]'
              : 'bg-white/90 border-black/15 text-[#09090B] shadow-lg'
          }`}
        >
          <button
            onClick={() => setLayersPanelOpen((v) => !v)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold"
          >
            <span className="flex items-center gap-2">
              <Layers className="w-3.5 h-3.5" />
              <span>{t(UI_TEXT.layersTitle, lang)}</span>
            </span>
            {layersPanelOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {layersPanelOpen && (
            <div className={`px-3 pb-3 pt-1.5 border-t space-y-2 ${dark ? 'border-white/10' : 'border-black/10'}`}>
              {/* Quick Presets */}
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => applyLayerPreset('hide-tiles')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    !layers.roofTiles && layers.roofTimber
                      ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                      : dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Quitar tejas' : 'Hide tiles'}
                </button>
                <button
                  onClick={() => applyLayerPreset('open-interior')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    !layers.roofTiles && !layers.roofTimber && !layers.analyticAxis
                      ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                      : dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Sin cubierta' : 'Open roof'}
                </button>
                <button
                  onClick={() => applyLayerPreset('axial-scheme')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    layers.analyticAxis
                      ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                      : dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Eje Social' : 'Social Axis'}
                </button>
                <button
                  onClick={() => applyLayerPreset('all')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Todo' : 'All'}
                </button>
              </div>

              <div className="space-y-0.5 max-h-56 overflow-y-auto pr-0.5">
                {DOMUS_LAYER_ORDER.map((key) => {
                  const on = layers[key];
                  return (
                    <button
                      key={key}
                      onClick={() => toggleLayer(key)}
                      className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-left text-[11px] transition ${
                        on
                          ? dark ? 'hover:bg-white/10 text-zinc-100' : 'hover:bg-black/5 text-zinc-900'
                          : 'opacity-42 hover:opacity-75'
                      }`}
                    >
                      <span className="truncate pr-2">{t(DOMUS_LAYER_LABELS[key].name, lang)}</span>
                      {on ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Active Vitruvian Atrium Live Caption Card (bottom right above dock) */}
        <div
          className={`pointer-events-none absolute right-3.5 bottom-24 w-64 rounded-2xl border backdrop-blur-xl p-3 space-y-1 ${
            dark
              ? 'bg-black/76 border-white/15 text-[#F5F5F7]'
              : 'bg-white/92 border-black/15 text-[#09090B] shadow-lg'
          }`}
        >
          <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-[0.14em] opacity-65">
            <span>{t(DOMUS_TYPOLOGY_INFO[typologyMode].label, lang)}</span>
            <span>{DOMUS_TYPOLOGY_INFO[typologyMode].period}</span>
          </div>
          <div className="text-xs font-semibold">
            {lang === 'es' ? `Atrio ${t(VITRUVIAN_ATRIA_INFO[atriumType].label, lang)}` : `${t(VITRUVIAN_ATRIA_INFO[atriumType].label, lang)} Atrium`}
          </div>
          <p className="text-[10.5px] opacity-80 leading-snug">
            {t(VITRUVIAN_ATRIA_INFO[atriumType].structure, lang)}
          </p>
        </div>

        {/* Live Hover Tooltip Pill */}
        {hoveredElement && (
          <div
            className={`pointer-events-none absolute top-24 right-3.5 px-3.5 py-2 rounded-xl border backdrop-blur-xl text-xs transition ${
              dark ? 'bg-black/78 border-white/20 text-white' : 'bg-white/92 border-black/20 text-black shadow-md'
            }`}
          >
            <span className="font-mono text-[10px] opacity-60 mr-2">{hoveredElement.code}</span>
            <span className="font-semibold">{t(hoveredElement.name, lang)}</span>
          </div>
        )}

        {/* Bottom Precision CAD Controls Dock */}
        <div
          className={`absolute bottom-3.5 left-3.5 right-3.5 rounded-2xl border backdrop-blur-xl px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2.5 ${
            dark
              ? 'bg-black/76 border-white/15 text-[#F5F5F7]'
              : 'bg-white/90 border-black/15 text-[#09090B] shadow-lg'
          }`}
        >
          <div className="flex-1 min-w-[140px] space-y-1">
            <div className="flex justify-between text-[10.5px] font-medium">
              <span className="opacity-75">{t(UI_TEXT.explodedView, lang)}</span>
              <span className="font-mono">{Math.round(exploded * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={exploded}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setExploded(v);
                sceneRef.current?.setExploded(v);
              }}
              className="w-full accent-current h-1 cursor-pointer"
            />
          </div>

          <div className="flex-1 min-w-[140px] space-y-1">
            <div className="flex justify-between text-[10.5px] font-medium">
              <span className="opacity-75">{t(UI_TEXT.extrusion2Dto3D, lang)}</span>
              <span className="font-mono">{Math.round(extrusion * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.02}
              max={1}
              step={0.01}
              value={extrusion}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setExtrusion(v);
                sceneRef.current?.setExtrusion(v);
              }}
              className="w-full accent-current h-1 cursor-pointer"
            />
          </div>

          <div className="flex-1 min-w-[140px] space-y-1">
            <div className="flex justify-between text-[10.5px] font-medium">
              <span className="flex items-center gap-1 opacity-75">
                <Sun className="w-3 h-3" />
                <span>{lang === 'es' ? 'Luz Compluvium' : 'Compluvium Sun'}</span>
              </span>
              <span className="font-mono">
                {`${Math.floor(sunHour).toString().padStart(2, '0')}:${Math.round((sunHour % 1) * 60)
                  .toString()
                  .padStart(2, '0')}h`}
              </span>
            </div>
            <input
              type="range"
              min={7.0}
              max={18.0}
              step={0.1}
              value={sunHour}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setSunHour(v);
                sceneRef.current?.setSunHour(v);
              }}
              className="w-full accent-current h-1 cursor-pointer"
            />
          </div>

          <button
            onClick={() => {
              const next = !sectionOn;
              setSectionOn(next);
              sceneRef.current?.setSection(next);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition shrink-0 ${
              sectionOn
                ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                : dark ? 'bg-white/[0.06] border-white/15 hover:bg-white/12' : 'bg-black/[0.05] border-black/15 hover:bg-black/10'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>{t(UI_TEXT.sectionCut, lang)}</span>
          </button>
        </div>
      </div>

      {/* ─────────────── RIGHT: CONTEXTUAL ARCHITECTURAL INSPECTOR ─────────────── */}
      <aside
        className={`w-full lg:w-[440px] xl:w-[480px] shrink-0 border-t lg:border-t-0 lg:border-l flex flex-col overflow-hidden ${
          dark ? 'bg-[#0C0C10] border-white/10 text-[#F5F5F7]' : 'bg-white border-black/10 text-[#09090B]'
        }`}
      >
        <div className={`px-6 pt-5 pb-4 border-b space-y-3 ${dark ? 'border-white/10' : 'border-black/10'}`}>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] opacity-55">
              HARQ 1 · ARQUITECTURA DOMÉSTICA · POMPEYA Y VITRUVIO (LIB. VI)
            </div>
            <h1 className="text-xl font-semibold tracking-tight">
              {lang === 'es' ? 'Domus Romana (Casa Pompeyana)' : 'Roman Domus (Pompeian House)'}
            </h1>
            <p className="text-xs opacity-70">
              {lang === 'es'
                ? '14,4 × 32,0 m · 3 Variantes Tipológicas · 5 Atrios de Vitruvio · Cisterna 3D'
                : '14.4 × 32.0 m · 3 Typological Variants · 5 Vitruvian Atria · 3D Cistern'}
            </p>
          </div>

          <div
            className={`grid grid-cols-3 p-1 rounded-xl border text-xs font-medium ${
              dark ? 'bg-white/[0.04] border-white/10' : 'bg-black/[0.04] border-black/10'
            }`}
          >
            <button
              onClick={() => setRightTab('inspect')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
                rightTab === 'inspect'
                  ? dark ? 'bg-white text-black font-semibold' : 'bg-black text-white font-semibold'
                  : 'opacity-65 hover:opacity-100'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Pieza 3D' : '3D Element'}</span>
            </button>
            <button
              onClick={() => setRightTab('housing')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
                rightTab === 'housing'
                  ? dark ? 'bg-white text-black font-semibold' : 'bg-black text-white font-semibold'
                  : 'opacity-65 hover:opacity-100'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Tipologías' : 'Typologies'}</span>
            </button>
            <button
              onClick={() => setRightTab('sheets')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
                rightTab === 'sheets'
                  ? dark ? 'bg-white text-black font-semibold' : 'bg-black text-white font-semibold'
                  : 'opacity-65 hover:opacity-100'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Planos ETSA' : 'ETSA Plans'}</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* TAB 1: CLICKED 3D ELEMENT INSPECTOR */}
          {rightTab === 'inspect' && (
            <>
              {activeElement ? (
                <div className="space-y-4">
                  <div
                    className={`p-4 rounded-2xl border space-y-2 ${
                      dark ? 'bg-white/[0.03] border-white/12' : 'bg-black/[0.025] border-black/12'
                    }`}
                  >
                    <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-current/10">
                      {activeElement.code} · {t(DOMUS_LAYER_LABELS[activeElement.layer].short, lang)}
                    </span>
                    <h2 className="text-lg font-semibold tracking-tight">{t(activeElement.name, lang)}</h2>
                    <p className="text-xs opacity-70">{t(activeElement.subtitle, lang)}</p>

                    <div
                      className={`grid grid-cols-2 gap-2.5 pt-2 border-t text-[11px] ${
                        dark ? 'border-white/10' : 'border-black/10'
                      }`}
                    >
                      <div>
                        <span className="block text-[10px] font-mono uppercase opacity-50">
                          {lang === 'es' ? 'Dimensiones' : 'Dimensions'}
                        </span>
                        <span className="font-medium">{t(activeElement.dimensions, lang)}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-mono uppercase opacity-50">
                          {lang === 'es' ? 'Material' : 'Material'}
                        </span>
                        <span className="font-medium">{t(activeElement.material, lang)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className={`p-3.5 rounded-xl border space-y-1 ${dark ? 'bg-white/[0.02] border-white/10' : 'bg-black/[0.015] border-black/10'}`}>
                      <span className="text-[10px] font-mono uppercase tracking-wider opacity-55">
                        {lang === 'es' ? '01 · Definición Arquitectónica' : '01 · Architectural Definition'}
                      </span>
                      <p className="text-xs leading-relaxed">{t(activeElement.whatIsIt, lang)}</p>
                    </div>

                    <div className={`p-3.5 rounded-xl border space-y-1 ${dark ? 'bg-white/[0.02] border-white/10' : 'bg-black/[0.015] border-black/10'}`}>
                      <span className="text-[10px] font-mono uppercase tracking-wider opacity-55">
                        {lang === 'es' ? '02 · Ejecución y Técnica Constructiva' : '02 · Construction Technique'}
                      </span>
                      <p className="text-xs leading-relaxed">{t(activeElement.howItWasBuilt, lang)}</p>
                    </div>

                    <div className={`p-3.5 rounded-xl border space-y-1 ${dark ? 'bg-white/[0.02] border-white/10' : 'bg-black/[0.015] border-black/10'}`}>
                      <span className="text-[10px] font-mono uppercase tracking-wider opacity-55">
                        {lang === 'es' ? '03 · Función Espacial y Bioclimática' : '03 · Spatial & Bioclimatic Role'}
                      </span>
                      <p className="text-xs leading-relaxed">{t(activeElement.structuralRole, lang)}</p>
                    </div>

                    <div className={`p-3.5 rounded-xl border space-y-1 ${dark ? 'bg-white/[0.04] border-white/15' : 'bg-black/[0.04] border-black/15'}`}>
                      <span className="text-[10px] font-mono uppercase tracking-wider opacity-65">
                        {lang === 'es' ? 'Clave Docente ETSA · HARQ 1' : 'ETSA Academic Key · HARQ 1'}
                      </span>
                      <p className="text-xs leading-relaxed">{t(activeElement.etsaNote, lang)}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${dark ? 'bg-white/[0.03] border-white/10 text-zinc-300' : 'bg-black/[0.03] border-black/10 text-zinc-700'}`}>
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>
                    {lang === 'es'
                      ? 'Haz clic sobre cualquier estancia o elemento (fauces, impluvium, lararium, tablinum, peristilo, triclinium, cubiertas o cisterna) para estudiar cómo funcionaba.'
                      : 'Click any room or component (fauces, impluvium, lararium, tablinum, peristyle, triclinium, roofs, or cistern) to study how it worked.'}
                  </p>
                </div>
              )}

              {/* Anatomical Index Chips (17 elements!) */}
              <div className="pt-2 space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider opacity-55">
                  {lang === 'es'
                    ? `Índice Anatómico de la Domus (${DOMUS_ELEMENT_ORDER.length} elementos)`
                    : `Domus Anatomical Index (${DOMUS_ELEMENT_ORDER.length} elements)`}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DOMUS_ELEMENT_ORDER.map((id) => {
                    const el = DOMUS_ELEMENTS[id];
                    const active = selectedId === id;
                    return (
                      <button
                        key={id}
                        onClick={() => handleSelectFromList(id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                          active
                            ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                            : dark ? 'bg-white/[0.03] border-white/10 hover:border-white/30 text-zinc-300' : 'bg-black/[0.03] border-black/10 hover:border-black/30 text-zinc-700'
                        }`}
                      >
                        <span className="font-mono text-[9.5px] opacity-60 mr-1">{el.code}</span>
                        <span>{t(el.name, lang)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: ROMAN HOUSING TYPOLOGIES, VITRUVIUS 5 ATRIA & 4 POMPEIAN STYLES */}
          {rightTab === 'housing' && (
            <div className="space-y-4 text-xs">
              <div className={`p-4 rounded-xl border space-y-2 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'}`}>
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Compass className="w-4 h-4" />
                  <span>{lang === 'es' ? 'Los 5 Tipos de Atrio de Vitruvio (Libro VI, 3)' : 'Vitruvius’s 5 Atrium Types (Book VI, 3)'}</span>
                </div>
                <div className="space-y-1.5">
                  {ATRIUM_TYPES.map((a) => {
                    const active = atriumType === a;
                    return (
                      <button
                        key={a}
                        onClick={() => applyAtriumType(a)}
                        className={`w-full text-left p-2.5 rounded-lg border transition ${
                          active
                            ? dark ? 'bg-white/12 border-white/40' : 'bg-black/8 border-black/35'
                            : dark ? 'bg-white/[0.02] border-white/10 hover:border-white/25' : 'bg-black/[0.02] border-black/10 hover:border-black/25'
                        }`}
                      >
                        <div className="font-semibold">
                          Atrium {t(VITRUVIAN_ATRIA_INFO[a].label, lang)} ({a})
                        </div>
                        <div className="text-[11px] opacity-80">{t(VITRUVIAN_ATRIA_INFO[a].note, lang)}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={`p-4 rounded-xl border space-y-2 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'}`}>
                <h3 className="font-semibold text-sm">
                  {lang === 'es' ? 'Domus vs. Insula vs. Villa Romana' : 'Domus vs. Insula vs. Roman Villa'}
                </h3>
                <div className="space-y-2 opacity-90 leading-relaxed">
                  <p>
                    <strong>· Domus (Urbana unifamiliar):</strong>{' '}
                    {lang === 'es'
                      ? 'Vivienda patricia introvertida en parcela entre medianeras (Pompeya/Herculano: Casa del Fauno 3.000 m², Casa de los Vettii 1.100 m², Casa del Poeta Trágico ≈ 400 m²).'
                      : 'Introverted patrician townhouse on an urban plot (Pompeii/Herculaneum: House of the Faun 3,000 m², Vettii 1,100 m², Tragic Poet ≈ 400 m²).'}
                  </p>
                  <p>
                    <strong>· Insula (Vivienda colectiva):</strong>{' '}
                    {lang === 'es'
                      ? 'Bloque plurifamiliar de alquiler de 4–5 alturas en opus testaceum con tabernae en planta baja, ventanas abiertas a la calle y patio interior común (Ostia Antica, Casa di Diana).'
                      : 'Multi-storey brick rental apartment block (4–5 floors) with ground tabernae, street windows & shared courtyard (Ostia Antica).'}
                  </p>
                  <p>
                    <strong>· Villa (Suburbana / Rustica / Imperial):</strong>{' '}
                    {lang === 'es'
                      ? 'Residencia exenta abierta al paisaje mediante pórticos y terrazas: Villa rustica agrícola (Boscoreale), Villa suburbana (Villa de los Misterios) o complejo imperial (Villa Adriana en Tívoli).'
                      : 'Freestanding countryside estate opening out to landscape via porticoes: Villa rustica (Boscoreale), suburban villa (Mysteries), or imperial complex (Hadrian’s Villa).'}
                  </p>
                </div>
              </div>

              <div className={`p-4 rounded-xl border space-y-2 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'}`}>
                <h3 className="font-semibold text-sm">
                  {lang === 'es' ? 'Los 4 Estilos Pictóricos Pompeyanos (A. Mau)' : 'The 4 Pompeian Wall Painting Styles (A. Mau)'}
                </h3>
                <div className="space-y-2">
                  {POMPEIAN_STYLES.map((st) => (
                    <div key={st.num} className="flex items-start gap-2.5 text-[11px]">
                      <span
                        className="w-4 h-4 rounded shrink-0 mt-0.5 flex items-center justify-center font-mono text-[9px] text-white font-bold"
                        style={{ backgroundColor: st.swatch }}
                      >
                        {st.num}
                      </span>
                      <div>
                        <div className="font-semibold">{t(st.name, lang)} <span className="font-mono text-[10px] opacity-60">({st.years})</span></div>
                        <div className="opacity-80">{t(st.detail, lang)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ETSA PLANIMETRY & ACADEMIC SOURCES */}
          {rightTab === 'sheets' && (
            <div className="space-y-4">
              {[
                {
                  src: 'assets/works/domus-pompeii-etsa.jpg',
                  title: lang === 'es'
                    ? 'Axonometría y Sección Longitudinal de Casa Pompeyana · Lámina Oficial HARQ 1 (Arq. Clásica II, p. 6 / Roth p. 242)'
                    : 'Axonometric & Longitudinal Section of a Pompeian House · Official HARQ 1 Sheet (Roth p. 242)',
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => setLightboxImg({ src: item.src, caption: item.title })}
                  className={`group cursor-pointer rounded-xl overflow-hidden border transition ${
                    dark ? 'bg-white/[0.03] border-white/12 hover:border-white/35' : 'bg-black/[0.02] border-black/12 hover:border-black/35'
                  }`}
                >
                  <div className="relative bg-white p-2">
                    <img src={item.src} alt={item.title} className="w-full max-h-72 object-contain mx-auto" />
                    <span className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 text-xs font-medium">{item.title}</div>
                </div>
              ))}

              <div className="pt-2 border-t border-current/10 space-y-1.5 text-[11px] opacity-75">
                <div className="font-mono text-[10px] uppercase tracking-wider opacity-70">
                  {lang === 'es' ? 'Fuentes Primarias y Bibliografía HARQ 1' : 'Primary Sources & HARQ 1 Bibliography'}
                </div>
                <p>· Vitruvio, M. — De Architectura, Libro VI, caps. 3–5 (Alianza Editorial, Madrid, 1995).</p>
                <p>· Roth, Leland M. — Entender la arquitectura. Sus elementos, historia y significado (GG, Barcelona, 1999, p. 242).</p>
                <p>· Adam, Jean-Pierre — La construcción romana: materiales y técnicas (Editorial de los Oficios / Routledge).</p>
                <p>· Wallace-Hadrill, Andrew — Houses and Society in Pompeii and Herculaneum (Princeton UP, 1994).</p>
                <p>· Clarke, John R. — The Houses of Roman Italy, 100 B.C.–A.D. 250 (UC Press, 1991) · Apuntes HARQ 1 ETSA-UPV.</p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Lightbox Modal for High-Res Plan */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full bg-[#111115] border border-white/15 rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 text-white">
              <span className="text-xs font-medium">{lightboxImg.caption}</span>
              <button onClick={() => setLightboxImg(null)} className="p-1 rounded-full hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 bg-white flex items-center justify-center">
              <img src={lightboxImg.src} alt={lightboxImg.caption} className="max-h-[75vh] w-auto object-contain" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
