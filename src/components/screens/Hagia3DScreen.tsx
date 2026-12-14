import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Box,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FileText,
  GitCompare,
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
  HagiaCameraPreset,
  HagiaLayerKey,
  HagiaMode,
  Work3DId,
} from '@/types/harq';
import {
  HAGIA_ELEMENT_ORDER,
  HAGIA_ELEMENTS,
  HAGIA_LAYER_LABELS,
  HAGIA_LAYER_ORDER,
  HAGIA_MODE_INFO,
  PANTHEON_VS_HAGIA_MATRIX,
} from '@/data/hagiaSophia';
import { HagiaRenderMode, HagiaScene } from '@/three/HagiaScene';
import { t, UI_TEXT } from '@/data/translations';
import { ambientAudio } from '@/utils/ambientAudio';

interface Hagia3DScreenProps {
  settings: AppSettings;
  onBackToCatalog: () => void;
  onSwitchWork: (id: Work3DId) => void;
}

const DEFAULT_LAYERS: Record<HagiaLayerKey, boolean> = {
  mainDome40: true,
  pendentivesArches: true,
  halfDomesExedrae: true,
  mainPiersButtresses: true,
  tympanaCurtainWalls: true,
  colonnadesGalleries: true,
  aislesNarthex: true,
  marbleFloorsRevetment: true,
  leadRoofsShell: true,
  ottomanMinarets: false,
  thrustOverlay: false,
};

const MODES: HagiaMode[] = ['byzantine562', 'structuralCutaway', 'istanbul'];

export const Hagia3DScreen: React.FC<Hagia3DScreenProps> = ({
  settings,
  onBackToCatalog,
  onSwitchWork,
}) => {
  const { lang, theme } = settings;
  const dark = theme === 'dark';

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HagiaScene | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>('floatingRibbedDome');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<HagiaCameraPreset>('orbit');
  const [mode, setMode] = useState<HagiaMode>('byzantine562');
  const [renderMode, setRenderMode] = useState<HagiaRenderMode>('material');
  const [layers, setLayers] = useState<Record<HagiaLayerKey, boolean>>(DEFAULT_LAYERS);
  const [layersPanelOpen, setLayersPanelOpen] = useState(true);
  const [exploded, setExploded] = useState(0);
  const [sectionOn, setSectionOn] = useState(false);
  const [sunHour, setSunHour] = useState(14.5);
  const [rightTab, setRightTab] = useState<'inspect' | 'compare' | 'sheets'>('inspect');
  const [lightboxImg, setLightboxImg] = useState<{ src: string; caption: string } | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    const instance = new HagiaScene(mountRef.current, {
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
    instance.select('floatingRibbedDome');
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

  const setBatchLayers = (patch: Partial<Record<HagiaLayerKey, boolean>>) => {
    setLayers((prev) => {
      const next = { ...prev, ...patch };
      (Object.keys(patch) as HagiaLayerKey[]).forEach((k) => {
        if (patch[k] !== undefined) sceneRef.current?.setLayerVisible(k, patch[k]!);
      });
      return next;
    });
  };

  const toggleLayer = (key: HagiaLayerKey) => {
    setLayers((prev) => {
      const nextVal = !prev[key];
      sceneRef.current?.setLayerVisible(key, nextVal);
      return { ...prev, [key]: nextVal };
    });
    ambientAudio.playSubtleClick();
  };

  const applyMode = (nextMode: HagiaMode) => {
    setMode(nextMode);
    sceneRef.current?.setMode(nextMode);
    const isCut = nextMode === 'structuralCutaway';
    const isIst = nextMode === 'istanbul';
    setLayers((prev) => ({
      ...prev,
      ottomanMinarets: isIst,
      thrustOverlay: isCut,
    }));
    if (isCut) {
      setSelectedId('sphericalPendentives');
      sceneRef.current?.select('sphericalPendentives');
    } else if (isIst) {
      setSelectedId('ottomanMinaretsSinan');
      sceneRef.current?.select('ottomanMinaretsSinan');
    } else {
      setSelectedId('floatingRibbedDome');
      sceneRef.current?.select('floatingRibbedDome');
    }
    ambientAudio.playSubtleClick();
  };

  const applyLayerPreset = (preset: 'all' | 'thrusts' | 'pendentives-only' | 'no-lead') => {
    let next: Record<HagiaLayerKey, boolean>;
    if (preset === 'thrusts') {
      next = {
        ...DEFAULT_LAYERS,
        ottomanMinarets: mode === 'istanbul',
        thrustOverlay: true,
      };
      setSelectedId('structuralThrustSystem');
      sceneRef.current?.select('structuralThrustSystem');
    } else if (preset === 'pendentives-only') {
      next = {
        mainDome40: false,
        pendentivesArches: true,
        halfDomesExedrae: false,
        mainPiersButtresses: true,
        tympanaCurtainWalls: false,
        colonnadesGalleries: false,
        aislesNarthex: false,
        marbleFloorsRevetment: true,
        leadRoofsShell: false,
        ottomanMinarets: false,
        thrustOverlay: true,
      };
      setSelectedId('sphericalPendentives');
      sceneRef.current?.select('sphericalPendentives');
    } else if (preset === 'no-lead') {
      next = {
        ...DEFAULT_LAYERS,
        leadRoofsShell: false,
        ottomanMinarets: mode === 'istanbul',
      };
    } else {
      next = {
        ...DEFAULT_LAYERS,
        ottomanMinarets: mode === 'istanbul',
        thrustOverlay: mode === 'structuralCutaway',
      };
    }
    setLayers(next);
    (Object.keys(next) as HagiaLayerKey[]).forEach((k) => {
      sceneRef.current?.setLayerVisible(k, next[k]);
    });
  };

  const restoreArchitecturalShell = () => {
    setBatchLayers({
      mainDome40: true,
      pendentivesArches: true,
      halfDomesExedrae: true,
      mainPiersButtresses: true,
      tympanaCurtainWalls: true,
      colonnadesGalleries: true,
      aislesNarthex: true,
      marbleFloorsRevetment: true,
      leadRoofsShell: true,
    });
  };

  const handleCameraPreset = (preset: HagiaCameraPreset) => {
    setActivePreset(preset);
    sceneRef.current?.setCameraPreset(preset);

    if (preset === 'section') {
      if (mode === 'structuralCutaway') applyMode('byzantine562');
      setSectionOn(true);
      sceneRef.current?.setSection(true);
      setBatchLayers({
        mainDome40: true,
        pendentivesArches: true,
        halfDomesExedrae: true,
        mainPiersButtresses: true,
        tympanaCurtainWalls: true,
        colonnadesGalleries: true,
        aislesNarthex: true,
        marbleFloorsRevetment: true,
        leadRoofsShell: true,
        thrustOverlay: false,
      });
      setSelectedId('halfDomesCascade');
      sceneRef.current?.select('halfDomesCascade');
    } else if (preset === 'plan2d') {
      if (mode === 'structuralCutaway') applyMode('byzantine562');
      setSectionOn(false);
      sceneRef.current?.setSection(false);
      setBatchLayers({
        mainDome40: false,
        pendentivesArches: false,
        halfDomesExedrae: false,
        tympanaCurtainWalls: false,
        leadRoofsShell: false,
        mainPiersButtresses: true,
        colonnadesGalleries: true,
        aislesNarthex: true,
        marbleFloorsRevetment: true,
        thrustOverlay: false,
      });
      setSelectedId('mainLimestonePiers');
      sceneRef.current?.select('mainLimestonePiers');
    } else if (preset === 'pendentiveClose') {
      setSectionOn(false);
      sceneRef.current?.setSection(false);
      restoreArchitecturalShell();
      applyMode('structuralCutaway');
    } else {
      if (sectionOn) {
        setSectionOn(false);
        sceneRef.current?.setSection(false);
      }
      restoreArchitecturalShell();
      if (preset === 'domeUp') {
        if (mode === 'structuralCutaway') applyMode('byzantine562');
        setSelectedId('floatingRibbedDome');
        sceneRef.current?.select('floatingRibbedDome');
      } else if (preset === 'naveAxis') {
        if (mode === 'structuralCutaway') applyMode('byzantine562');
        setSelectedId('halfDomesCascade');
        sceneRef.current?.select('halfDomesCascade');
      } else if (preset === 'galleryColonnade') {
        if (mode === 'structuralCutaway') applyMode('byzantine562');
        setSelectedId('verdeAnticoColonnades');
        sceneRef.current?.select('verdeAnticoColonnades');
      }
    }
  };

  const handleResetAll = () => {
    setMode('byzantine562');
    sceneRef.current?.setMode('byzantine562');
    setLayers({ ...DEFAULT_LAYERS });
    (Object.keys(DEFAULT_LAYERS) as HagiaLayerKey[]).forEach((k) => {
      sceneRef.current?.setLayerVisible(k, DEFAULT_LAYERS[k]);
    });
    setExploded(0);
    sceneRef.current?.setExploded(0);
    setSectionOn(false);
    sceneRef.current?.setSection(false);
    setSunHour(14.5);
    sceneRef.current?.setSunHour(14.5);
    setActivePreset('orbit');
    sceneRef.current?.setCameraPreset('orbit');
    setSelectedId('floatingRibbedDome');
    sceneRef.current?.select('floatingRibbedDome');
  };

  const handleSelectFromList = (id: string) => {
    setSelectedId(id);
    sceneRef.current?.select(id);
    const detail = HAGIA_ELEMENTS[id];
    if (detail) {
      if (detail.layer === 'ottomanMinarets' && mode !== 'istanbul') {
        applyMode('istanbul');
      } else if (detail.layer === 'thrustOverlay' && !layers.thrustOverlay) {
        setBatchLayers({ thrustOverlay: true });
      } else if (!layers[detail.layer]) {
        setBatchLayers({ [detail.layer]: true });
      }
    }
  };

  const activeElement = selectedId ? HAGIA_ELEMENTS[selectedId] : null;
  const hoveredElement = hoveredId ? HAGIA_ELEMENTS[hoveredId] : null;

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
      {/* ─────────────── LEFT: 3D HAGIA SOPHIA STUDIO VIEWPORT ─────────────── */}
      <div className="relative flex-1 min-h-[420px] overflow-hidden select-none">
        <div ref={mountRef} className="w-full h-full" />

        {/* Top Bar (2 crisp non-wrapping Apple-monochrome rows clearing Capas HUD at top-24!) */}
        <div className="absolute top-3 left-3.5 right-3.5 flex flex-col gap-1.5 pointer-events-none">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
              <button
                onClick={onBackToCatalog}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] font-medium border backdrop-blur-xl transition ${
                  dark
                    ? 'bg-black/80 hover:bg-black/90 border-white/15 text-zinc-200'
                    : 'bg-white/90 hover:bg-white border-black/15 text-zinc-800 shadow-sm'
                }`}
              >
                <ArrowLeft className="w-3 h-3" />
                <span>{lang === 'es' ? 'Catálogo' : 'Catalog'}</span>
              </button>

              {/* 7-Monument Switcher Pill (Partenón | Panteón | Coliseo | Domus | Teatro | Termas | Sta. Sofía) */}
              <div
                className={`inline-flex p-0.5 rounded-full border backdrop-blur-xl text-[9.5px] ${
                  dark ? 'bg-black/80 border-white/15' : 'bg-white/90 border-black/15 shadow-sm'
                }`}
              >
                <button onClick={() => onSwitchWork('partenon')} className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition">
                  {lang === 'es' ? 'Partenón' : 'Parthenon'}
                </button>
                <button onClick={() => onSwitchWork('panteon')} className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition">
                  {lang === 'es' ? 'Panteón' : 'Pantheon'}
                </button>
                <button onClick={() => onSwitchWork('coliseo')} className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition">
                  {lang === 'es' ? 'Coliseo' : 'Colosseum'}
                </button>
                <button onClick={() => onSwitchWork('domus')} className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition">
                  Domus
                </button>
                <button onClick={() => onSwitchWork('teatro')} className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition">
                  {lang === 'es' ? 'Teatro' : 'Theatre'}
                </button>
                <button onClick={() => onSwitchWork('termas')} className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition">
                  {lang === 'es' ? 'Termas' : 'Thermae'}
                </button>
                <button className={`px-1.5 py-1 rounded-full font-semibold transition ${dark ? 'bg-white text-black' : 'bg-black text-white'}`}>
                  {lang === 'es' ? 'Sta. Sofía' : 'H. Sophia'}
                </button>
              </div>

              {/* 7 Camera Presets */}
              <div
                className={`inline-flex items-center p-0.5 rounded-full border backdrop-blur-xl ${
                  dark ? 'bg-black/80 border-white/15' : 'bg-white/90 border-black/15 shadow-sm'
                }`}
              >
                {(
                  [
                    { id: 'orbit', es: '360°', en: '360°' },
                    { id: 'domeUp', es: 'Cúpula 40', en: '40-Win Dome' },
                    { id: 'naveAxis', es: 'Eje', en: 'Axis' },
                    { id: 'pendentiveClose', es: 'Pechinas', en: 'Pendentives' },
                    { id: 'galleryColonnade', es: 'Tribunas', en: 'Galleries' },
                    { id: 'section', es: 'Sección', en: 'Section' },
                    { id: 'plan2d', es: 'Planta 2D', en: '2D Plan' },
                  ] as { id: HagiaCameraPreset; es: string; en: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleCameraPreset(p.id)}
                    className={`px-1.5 py-1 rounded-full text-[9.5px] font-medium transition ${
                      activePreset === p.id
                        ? dark ? 'bg-white text-black font-semibold' : 'bg-black text-white font-semibold'
                        : dark ? 'text-zinc-300 hover:text-white' : 'text-zinc-600 hover:text-black'
                    }`}
                  >
                    {p[lang]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Live 3-State Selector + PBR/Maqueta + Reset */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pointer-events-auto">
            <div className={`inline-flex items-center p-0.5 rounded-full border backdrop-blur-xl text-[10.5px] ${dark ? 'bg-black/80 border-white/15' : 'bg-white/90 border-black/15 shadow-sm'}`}>
              <span className="px-2 font-mono uppercase opacity-55">
                {lang === 'es' ? 'Estado:' : 'State:'}
              </span>
              {MODES.map((m) => (
                <button
                  key={m}
                  onClick={() => applyMode(m)}
                  className={`px-2.5 py-1 rounded-full font-medium transition ${
                    mode === m
                      ? dark ? 'bg-white text-black font-semibold' : 'bg-black text-white font-semibold'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {t(HAGIA_MODE_INFO[m].label, lang)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <div className={`inline-flex p-0.5 rounded-full border backdrop-blur-xl text-[10.5px] ${dark ? 'bg-black/80 border-white/15' : 'bg-white/90 border-black/15 shadow-sm'}`}>
                <button
                  onClick={() => { setRenderMode('material'); sceneRef.current?.setRenderMode('material'); }}
                  className={`px-2.5 py-1 rounded-full font-medium transition ${renderMode === 'material' ? (dark ? 'bg-white text-black' : 'bg-black text-white') : 'opacity-70 hover:opacity-100'}`}
                >
                  PBR
                </button>
                <button
                  onClick={() => { setRenderMode('maqueta'); sceneRef.current?.setRenderMode('maqueta'); }}
                  className={`px-2.5 py-1 rounded-full font-medium transition ${renderMode === 'maqueta' ? (dark ? 'bg-white text-black' : 'bg-black text-white') : 'opacity-70 hover:opacity-100'}`}
                >
                  {lang === 'es' ? 'Maqueta' : 'Maquette'}
                </button>
              </div>
              <button
                onClick={handleResetAll}
                className={`p-1.5 rounded-full border backdrop-blur-xl transition ${dark ? 'bg-black/80 hover:bg-black/90 border-white/15 text-zinc-200' : 'bg-white/90 hover:bg-white border-black/15 text-zinc-800 shadow-sm'}`}
                title={t(UI_TEXT.resetView, lang)}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Floating Layer Manager HUD (Left Side — cleanly below Row 2!) */}
        <div
          className={`absolute left-3.5 top-24 w-64 rounded-2xl border backdrop-blur-xl transition overflow-hidden ${
            dark ? 'bg-black/80 border-white/15 text-[#F5F5F7]' : 'bg-white/95 border-black/15 text-[#09090B] shadow-lg'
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
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => applyLayerPreset('thrusts')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    layers.thrustOverlay && layers.mainDome40
                      ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                      : dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Empujes 3D' : '3D Thrusts'}
                </button>
                <button
                  onClick={() => applyLayerPreset('pendentives-only')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    !layers.mainDome40 && layers.pendentivesArches
                      ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                      : dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Solo Pechinas' : 'Pendentives'}
                </button>
                <button
                  onClick={() => applyLayerPreset('no-lead')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    !layers.leadRoofsShell && layers.mainDome40
                      ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                      : dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Sin plomo' : 'No Lead'}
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
                {HAGIA_LAYER_ORDER.map((k) => {
                  const visible = layers[k];
                  return (
                    <button
                      key={k}
                      onClick={() => toggleLayer(k)}
                      className={`w-full px-2 py-1.5 rounded-lg flex items-center justify-between text-left text-[11px] transition ${
                        visible
                          ? dark ? 'hover:bg-white/[0.06] text-zinc-100' : 'hover:bg-black/[0.05] text-zinc-900'
                          : 'opacity-45 hover:opacity-75'
                      }`}
                    >
                      <span className="truncate pr-2">{t(HAGIA_LAYER_LABELS[k].name, lang)}</span>
                      {visible ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Live State Info Pill (Bottom-Right — high contrast!) */}
        <div
          className={`absolute right-3.5 bottom-20 max-w-[275px] rounded-2xl border backdrop-blur-xl px-3.5 py-2.5 pointer-events-none ${
            dark ? 'bg-black/85 border-white/20 text-zinc-100 shadow-lg' : 'bg-white/95 border-black/15 text-zinc-900 shadow-md'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em] opacity-60">
            <span>{HAGIA_MODE_INFO[mode].tag}</span>
            <span>Ø 31,2 M</span>
          </div>
          <div className="text-[11.5px] font-semibold mt-0.5">{t(HAGIA_MODE_INFO[mode].label, lang)}</div>
          <p className="text-[10.5px] opacity-75 leading-snug mt-1">{t(HAGIA_MODE_INFO[mode].summary, lang)}</p>
        </div>

        {/* Hover Badge */}
        {hoveredElement && (
          <div
            className={`absolute bottom-20 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full border backdrop-blur-xl text-xs font-medium pointer-events-none ${
              dark ? 'bg-black/85 border-white/20 text-white' : 'bg-white/95 border-black/15 text-black shadow-md'
            }`}
          >
            <span className="font-mono text-[10px] opacity-60 mr-2">{hoveredElement.code}</span>
            {t(hoveredElement.name, lang)}
          </div>
        )}

        {/* Bottom Precision CAD Dock */}
        <div
          className={`absolute bottom-3.5 left-3.5 right-3.5 rounded-2xl border backdrop-blur-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-5 ${
            dark ? 'bg-black/85 border-white/15 text-[#F5F5F7]' : 'bg-white/95 border-black/15 text-[#09090B] shadow-lg'
          }`}
        >
          <div className="flex-1 min-w-[165px] space-y-1">
            <div className="flex justify-between text-[10.5px] font-medium">
              <span className="opacity-75">{t(UI_TEXT.explodedView, lang)}</span>
              <span className="font-mono opacity-65">{Math.round(exploded * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={exploded}
              onChange={(e) => {
                const v = Number(e.target.value);
                setExploded(v);
                sceneRef.current?.setExploded(v);
              }}
              className="w-full accent-current h-1 cursor-pointer"
            />
          </div>

          <div className="flex-1 min-w-[165px] space-y-1">
            <div className="flex justify-between text-[10.5px] font-medium">
              <span className="inline-flex items-center gap-1 opacity-75">
                <Sun className="w-3 h-3" />
                {lang === 'es' ? 'Incidencia Solar (Bósforo)' : 'Solar Incidence (Bosphorus)'}
              </span>
              <span className="font-mono opacity-65">{Math.floor(sunHour)}:00h</span>
            </div>
            <input
              type="range"
              min={6.5}
              max={17.5}
              step={0.25}
              value={sunHour}
              onChange={(e) => {
                const v = Number(e.target.value);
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
              if (next && mode === 'structuralCutaway') applyMode('byzantine562');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition shrink-0 ${
              sectionOn
                ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                : dark ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15' : 'bg-black/[0.04] hover:bg-black/[0.09] border-black/15'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>{lang === 'es' ? 'Corte Axial (Sección)' : 'Axial Section Cut'}</span>
          </button>
        </div>
      </div>

      {/* ─────────────── RIGHT: ARCHITECTURAL INSPECTOR PANEL ─────────────── */}
      <aside
        className={`w-full lg:w-[440px] xl:w-[480px] shrink-0 border-l flex flex-col overflow-hidden ${
          dark ? 'bg-[#09090C] border-white/10' : 'bg-white border-black/10'
        }`}
      >
        <div className={`px-6 pt-5 pb-4 border-b space-y-3 ${dark ? 'border-white/10' : 'border-black/10'}`}>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] opacity-55">
              HARQ 1 · ARQUITECTURA BIZANTINA · PECHINAS Y LUZ
            </div>
            <h2 className="text-xl font-semibold tracking-[-0.025em] mt-0.5">
              {lang === 'es' ? 'Santa Sofía de Constantinopla' : 'Hagia Sophia of Constantinople'}
            </h2>
            <p className="text-xs opacity-65 mt-0.5">
              532–537 / 562 d.C. · Antemio de Tralles e Isidoro de Mileto · Ø 31,2 m · H = 55,6 m
            </p>
          </div>

          <div className={`grid grid-cols-3 p-1 rounded-xl border text-xs ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.03] border-black/10'}`}>
            {(
              [
                { id: 'inspect', icon: Box, es: 'Pieza 3D', en: '3D Part' },
                { id: 'compare', icon: GitCompare, es: 'Panteón vs. Sofía', en: 'Pantheon vs. HS' },
                { id: 'sheets', icon: FileText, es: 'Planos ETSA', en: 'ETSA Plates' },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = rightTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setRightTab(tab.id)}
                  className={`py-1.5 px-2 rounded-lg font-medium flex items-center justify-center gap-1.5 transition ${
                    active ? (dark ? 'bg-white text-black' : 'bg-black text-white') : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab[lang]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {rightTab === 'inspect' && (
            <>
              {activeElement ? (
                <div className="space-y-4">
                  <div className={`rounded-2xl border p-4 space-y-2 ${dark ? 'bg-white/[0.03] border-white/12' : 'bg-zinc-50 border-black/10'}`}>
                    <div className="text-[10px] font-mono uppercase tracking-[0.16em] opacity-60">
                      {activeElement.code} · {t(HAGIA_LAYER_LABELS[activeElement.layer].short, lang)}
                    </div>
                    <h3 className="text-lg font-semibold tracking-[-0.02em]">{t(activeElement.name, lang)}</h3>
                    <p className="text-xs opacity-70">{t(activeElement.subtitle, lang)}</p>

                    <div className={`grid grid-cols-2 gap-2 pt-2 mt-2 border-t text-[11px] ${dark ? 'border-white/10' : 'border-black/10'}`}>
                      <div>
                        <div className="text-[9.5px] font-mono uppercase opacity-50">{lang === 'es' ? 'Dimensiones' : 'Dimensions'}</div>
                        <div className="font-medium mt-0.5">{t(activeElement.dimensions, lang)}</div>
                      </div>
                      <div>
                        <div className="text-[9.5px] font-mono uppercase opacity-50">{lang === 'es' ? 'Material' : 'Material'}</div>
                        <div className="font-medium mt-0.5">{t(activeElement.material, lang)}</div>
                      </div>
                    </div>
                  </div>

                  {[
                    { num: '01', es: 'Definición arquitectónica', en: 'Architectural definition', text: activeElement.whatIsIt },
                    { num: '02', es: 'Construcción e ingeniería bizantina', en: 'Byzantine construction & engineering', text: activeElement.howItWasBuilt },
                    { num: '03', es: 'Comportamiento estructural y espacial', en: 'Structural & spatial behavior', text: activeElement.structuralRole },
                  ].map((sec) => (
                    <div key={sec.num} className={`rounded-xl border p-3.5 space-y-1 ${dark ? 'bg-white/[0.02] border-white/8' : 'bg-white border-black/8'}`}>
                      <div className="text-[10px] font-mono uppercase tracking-[0.16em] opacity-55">
                        {sec.num} · {sec[lang]}
                      </div>
                      <p className={`text-xs leading-relaxed ${dark ? 'text-zinc-300' : 'text-zinc-700'}`}>
                        {t(sec.text, lang)}
                      </p>
                    </div>
                  ))}

                  <div className={`rounded-xl border p-3.5 space-y-1 ${dark ? 'bg-white/[0.04] border-white/15' : 'bg-zinc-100 border-black/15'}`}>
                    <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] opacity-75">
                      <Info className="w-3.5 h-3.5" />
                      <span>{lang === 'es' ? 'Clave docente ETSA · HARQ 1' : 'ETSA Academic Key · HARQ 1'}</span>
                    </div>
                    <p className="text-xs leading-relaxed font-medium">{t(activeElement.etsaNote, lang)}</p>
                  </div>
                </div>
              ) : null}

              <div className="space-y-2 pt-2">
                <div className="text-[10px] font-mono uppercase tracking-[0.18em] opacity-55">
                  {lang === 'es' ? 'Índice constructivo (12 elementos)' : 'Constructive index (12 elements)'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {HAGIA_ELEMENT_ORDER.map((id) => {
                    const el = HAGIA_ELEMENTS[id];
                    const active = selectedId === id;
                    return (
                      <button
                        key={id}
                        onClick={() => handleSelectFromList(id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition text-left ${
                          active
                            ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                            : dark ? 'bg-white/[0.03] border-white/10 hover:bg-white/[0.08]' : 'bg-zinc-50 border-black/10 hover:bg-zinc-100'
                        }`}
                      >
                        <span className="font-mono text-[9.5px] opacity-60 mr-1.5">{el.code}</span>
                        {t(el.name, lang).split('(')[0].trim()}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {rightTab === 'compare' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <GitCompare className="w-4 h-4" />
                <span>{lang === 'es' ? 'Comparativa Clave HARQ 1 · Panteón vs. Santa Sofía' : 'HARQ 1 Key Comparison · Pantheon vs. Hagia Sophia'}</span>
              </div>

              <p className={`text-[11.5px] leading-relaxed ${dark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                {lang === 'es'
                  ? 'Síntesis docente (Arq. Medieval ETSA): el salto desde la masa continua romana hacia el esqueleto estructural puntual de 4 pilares y 4 pechinas esféricas que preludia la catedral gótica.'
                  : 'ETSA core synthesis: the historical leap from Roman continuous cylindrical mass to the 4-pier spherical-pendentive structural skeleton anticipating Gothic architecture.'}
              </p>

              <div className="space-y-2.5">
                {PANTHEON_VS_HAGIA_MATRIX.map((row, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border p-3.5 space-y-2 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-zinc-50 border-black/10'}`}
                  >
                    <div className="text-[10.5px] font-mono uppercase tracking-[0.14em] opacity-65">
                      0{idx + 1} · {t(row.criterion, lang)}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 text-[11.5px]">
                      <div className={`rounded-lg px-2.5 py-2 border ${dark ? 'bg-black/40 border-white/8' : 'bg-white border-black/8'}`}>
                        <span className="text-[9.5px] font-mono uppercase opacity-55 block">
                          {lang === 'es' ? 'Panteón (118–125 d.C.)' : 'Pantheon (118–125 AD)'}
                        </span>
                        <span className={dark ? 'text-zinc-300' : 'text-zinc-700'}>{t(row.pantheon, lang)}</span>
                      </div>
                      <div className={`rounded-lg px-2.5 py-2 border ${dark ? 'bg-white/[0.06] border-white/15' : 'bg-zinc-100 border-black/15'}`}>
                        <span className="text-[9.5px] font-mono uppercase opacity-65 block">
                          {lang === 'es' ? 'Santa Sofía (532–562 d.C.)' : 'Hagia Sophia (532–562 AD)'}
                        </span>
                        <span className="font-medium">{t(row.hagia, lang)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => handleCameraPreset('pendentiveClose')}
                  className={`py-2.5 px-3 rounded-xl text-[11px] font-semibold border transition ${
                    dark ? 'bg-white text-black border-white hover:bg-zinc-200' : 'bg-black text-white border-black hover:bg-zinc-800'
                  }`}
                >
                  {lang === 'es' ? 'Corte Pechinas + Empujes' : 'Pendentives & Thrusts'}
                </button>
                <button
                  onClick={() => handleCameraPreset('domeUp')}
                  className={`py-2.5 px-3 rounded-xl text-[11px] font-semibold border transition ${
                    dark ? 'bg-white/[0.06] border-white/15 hover:bg-white/[0.12]' : 'bg-black/[0.05] border-black/15 hover:bg-black/[0.1]'
                  }`}
                >
                  {lang === 'es' ? 'Ver Cúpula 40 Ventanas' : '40-Window Dome Halo'}
                </button>
              </div>

              <button
                onClick={() => onSwitchWork('panteon')}
                className={`w-full py-2.5 px-3.5 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition ${
                  dark ? 'bg-white/[0.04] border-white/15 hover:bg-white/[0.1] text-zinc-100' : 'bg-black/[0.04] border-black/15 hover:bg-black/[0.09] text-zinc-900'
                }`}
              >
                <span>{lang === 'es' ? 'Comparar directamente en el Panteón 3D' : 'Compare directly in 3D Pantheon Studio'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {rightTab === 'sheets' && (
            <div className="space-y-4">
              {[
                {
                  src: 'assets/works/hagia-plan-hd-etsa.jpg',
                  caption: lang === 'es'
                    ? 'Planta HD de Santa Sofía (mitad planta baja / mitad nivel de tribunas: 4 pilares, 4 exedras diagonales, doble nártex y ábside) · HARQ 1 ETSA (Arq. Medieval)'
                    : 'HD Floor Plan of Hagia Sophia (half ground / half upper gallery level) · ETSA HARQ 1',
                },
                {
                  src: 'assets/works/hagia-section-etsa.jpg',
                  caption: lang === 'es'
                    ? 'Sección longitudinal axial anotada (Nártex → Semicúpula Oeste → Cúpula 40 ventanas y Pechinas → Semicúpula Este → Ábside) · HARQ 1 ETSA (Arq. Bizantina)'
                    : 'Annotated Longitudinal Section (Narthex → Half-Domes → 40-Window Dome & Pendentives) · ETSA HARQ 1',
                },
                {
                  src: 'assets/works/hagia-pechina-etsa.jpg',
                  caption: lang === 'es'
                    ? 'Esquema geométrico docente de Pechina esférica (paso de planta cuadrada a cúpula circular sobre 4 arcos torales) · HARQ 1 ETSA'
                    : 'ETSA Geometric Diagram of Spherical Pendentives (square bay to circular dome) · ETSA HARQ 1',
                },
                {
                  src: 'assets/works/hagia-interior-etsa.jpg',
                  caption: lang === 'es'
                    ? 'Vista interior de la cúpula flotante de 40 ventanas, pechinas con serafines y tímpanos calados · HARQ 1 ETSA (Arq. Bizantina)'
                    : 'Interior view of the 40-window floating dome, spherical pendentives & curtain tympana · ETSA HARQ 1',
                },
              ].map((sheet) => (
                <button
                  key={sheet.src}
                  onClick={() => setLightboxImg(sheet)}
                  className={`group w-full text-left rounded-2xl border overflow-hidden transition ${
                    dark ? 'bg-white/[0.03] border-white/10 hover:border-white/30' : 'bg-zinc-50 border-black/10 hover:border-black/30'
                  }`}
                >
                  <div className="relative bg-white p-2 overflow-hidden">
                    <img src={sheet.src} alt={sheet.caption} className="w-full h-48 object-contain transition-transform duration-500 group-hover:scale-[1.02]" />
                    <div className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5 text-[11px] font-medium leading-snug">{sheet.caption}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Lightbox Modal for Official ETSA Plates */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-6"
          onClick={() => setLightboxImg(null)}
        >
          <div
            className="relative max-w-5xl w-full bg-[#0D0D10] border border-white/15 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 text-white">
              <span className="text-xs font-medium">{lightboxImg.caption}</span>
              <button onClick={() => setLightboxImg(null)} className="p-1.5 rounded-lg hover:bg-white/10 transition">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-white p-4 flex items-center justify-center max-h-[80vh]">
              <img src={lightboxImg.src} alt={lightboxImg.caption} className="max-h-[74vh] w-auto object-contain" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
