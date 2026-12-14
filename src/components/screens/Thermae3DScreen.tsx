import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FileText,
  Flame,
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
  ThermaeCameraPreset,
  ThermaeLayerKey,
  ThermaeMode,
  Work3DId,
} from '@/types/harq';
import {
  THERMAE_CIRCUIT_STAGES,
  THERMAE_ELEMENT_ORDER,
  THERMAE_ELEMENTS,
  THERMAE_LAYER_LABELS,
  THERMAE_LAYER_ORDER,
  THERMAE_MODE_INFO,
} from '@/data/thermae';
import { ThermaeRenderMode, ThermaeScene } from '@/three/ThermaeScene';
import { t, UI_TEXT } from '@/data/translations';
import { ambientAudio } from '@/utils/ambientAudio';

interface Thermae3DScreenProps {
  settings: AppSettings;
  onBackToCatalog: () => void;
  onSwitchWork: (id: Work3DId) => void;
}

const DEFAULT_LAYERS: Record<ThermaeLayerKey, boolean> = {
  caldariumDome: true,
  groinVaults: true,
  thermalWindows: true,
  brickMasonry: true,
  marbleOrders: true,
  natatioPools: true,
  palaestraeWings: true,
  marbleFloors: true,
  hypocaustPilae: true,
  furnacesTunnels: true,
  thermalFlowOverlay: false,
};

const MODES: ThermaeMode[] = ['intact', 'thermalCutaway', 'ruin'];

export const Thermae3DScreen: React.FC<Thermae3DScreenProps> = ({
  settings,
  onBackToCatalog,
  onSwitchWork,
}) => {
  const { lang, theme } = settings;
  const dark = theme === 'dark';

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ThermaeScene | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>('frigidariumGroinVaults');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<ThermaeCameraPreset>('orbit');
  const [mode, setMode] = useState<ThermaeMode>('intact');
  const [renderMode, setRenderMode] = useState<ThermaeRenderMode>('material');
  const [layers, setLayers] = useState<Record<ThermaeLayerKey, boolean>>(DEFAULT_LAYERS);
  const [layersPanelOpen, setLayersPanelOpen] = useState(true);
  const [exploded, setExploded] = useState(0);
  const [sectionOn, setSectionOn] = useState(false);
  const [sunHour, setSunHour] = useState(14.5);
  const [rightTab, setRightTab] = useState<'inspect' | 'circuit' | 'sheets'>('inspect');
  const [lightboxImg, setLightboxImg] = useState<{ src: string; caption: string } | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    const instance = new ThermaeScene(mountRef.current, {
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
    instance.select('frigidariumGroinVaults');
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

  const toggleLayer = (key: ThermaeLayerKey) => {
    setLayers((prev) => {
      const nextVal = !prev[key];
      sceneRef.current?.setLayerVisible(key, nextVal);
      return { ...prev, [key]: nextVal };
    });
    ambientAudio.playSubtleClick();
  };

  const applyMode = (nextMode: ThermaeMode) => {
    setMode(nextMode);
    sceneRef.current?.setMode(nextMode);
    if (nextMode === 'thermalCutaway') {
      setLayers((prev) => ({ ...prev, hypocaustPilae: true, furnacesTunnels: true, thermalFlowOverlay: true }));
      sceneRef.current?.setLayerVisible('hypocaustPilae', true);
      sceneRef.current?.setLayerVisible('furnacesTunnels', true);
      sceneRef.current?.setLayerVisible('thermalFlowOverlay', true);
      setSelectedId('hypocaustPilaeSystem');
      sceneRef.current?.select('hypocaustPilaeSystem');
    } else if (nextMode === 'ruin') {
      setLayers((prev) => ({ ...prev, thermalFlowOverlay: false }));
      sceneRef.current?.setLayerVisible('thermalFlowOverlay', false);
      setSelectedId('frigidariumGroinVaults');
      sceneRef.current?.select('frigidariumGroinVaults');
    } else {
      setLayers((prev) => ({ ...prev, thermalFlowOverlay: false }));
      sceneRef.current?.setLayerVisible('thermalFlowOverlay', false);
      setSelectedId('frigidariumGroinVaults');
      sceneRef.current?.select('frigidariumGroinVaults');
    }
    ambientAudio.playSubtleClick();
  };

  const applyLayerPreset = (preset: 'all' | 'flow' | 'no-vaults' | 'hypo-only') => {
    let next: Record<ThermaeLayerKey, boolean>;
    if (preset === 'flow') {
      next = { ...DEFAULT_LAYERS, thermalFlowOverlay: true };
      setSelectedId('thermalSymmetryAxis');
      sceneRef.current?.select('thermalSymmetryAxis');
    } else if (preset === 'no-vaults') {
      next = { ...DEFAULT_LAYERS, caldariumDome: false, groinVaults: false, thermalWindows: false };
    } else if (preset === 'hypo-only') {
      next = {
        ...DEFAULT_LAYERS,
        caldariumDome: false,
        groinVaults: false,
        thermalWindows: false,
        brickMasonry: false,
        marbleOrders: false,
        palaestraeWings: false,
        marbleFloors: false,
        natatioPools: true,
        hypocaustPilae: true,
        furnacesTunnels: true,
        thermalFlowOverlay: true,
      };
      setSelectedId('hypocaustPilaeSystem');
      sceneRef.current?.select('hypocaustPilaeSystem');
    } else {
      next = { ...DEFAULT_LAYERS };
    }
    setLayers(next);
    (Object.keys(next) as ThermaeLayerKey[]).forEach((k) => {
      sceneRef.current?.setLayerVisible(k, next[k]);
    });
  };

  const handleCameraPreset = (preset: ThermaeCameraPreset) => {
    setActivePreset(preset);
    sceneRef.current?.setCameraPreset(preset);

    if (preset === 'section') {
      if (mode === 'ruin') applyMode('intact');
      setSectionOn(true);
      sceneRef.current?.setSection(true);
      setLayers((prev) => ({
        ...prev,
        caldariumDome: true,
        groinVaults: true,
        thermalWindows: true,
        hypocaustPilae: true,
        furnacesTunnels: true,
        thermalFlowOverlay: false,
      }));
      sceneRef.current?.setLayerVisible('caldariumDome', true);
      sceneRef.current?.setLayerVisible('groinVaults', true);
      sceneRef.current?.setLayerVisible('thermalWindows', true);
      sceneRef.current?.setLayerVisible('hypocaustPilae', true);
      sceneRef.current?.setLayerVisible('furnacesTunnels', true);
      sceneRef.current?.setLayerVisible('thermalFlowOverlay', false);
      setSelectedId('frigidariumGroinVaults');
      sceneRef.current?.select('frigidariumGroinVaults');
    } else if (preset === 'plan2d') {
      setSectionOn(false);
      sceneRef.current?.setSection(false);
      setLayers((prev) => ({
        ...prev,
        caldariumDome: false,
        groinVaults: false,
        thermalWindows: false,
        thermalFlowOverlay: true,
      }));
      sceneRef.current?.setLayerVisible('caldariumDome', false);
      sceneRef.current?.setLayerVisible('groinVaults', false);
      sceneRef.current?.setLayerVisible('thermalWindows', false);
      sceneRef.current?.setLayerVisible('thermalFlowOverlay', true);
    } else {
      if (sectionOn) {
        setSectionOn(false);
        sceneRef.current?.setSection(false);
      }
      if (preset === 'hypocaust') {
        applyMode('thermalCutaway');
      } else if (preset === 'frigidarium') {
        if (mode === 'ruin') applyMode('intact');
        setLayers((prev) => ({ ...prev, groinVaults: true, thermalWindows: true, marbleOrders: true }));
        sceneRef.current?.setLayerVisible('groinVaults', true);
        sceneRef.current?.setLayerVisible('thermalWindows', true);
        sceneRef.current?.setLayerVisible('marbleOrders', true);
        setSelectedId('frigidariumGroinVaults');
        sceneRef.current?.select('frigidariumGroinVaults');
      } else if (preset === 'caldarium') {
        if (mode === 'ruin') applyMode('intact');
        setSelectedId('caldariumSolarDome');
        sceneRef.current?.select('caldariumSolarDome');
      } else if (preset === 'natatio') {
        setSelectedId('natatioNymphaeum');
        sceneRef.current?.select('natatioNymphaeum');
      } else if (preset === 'palaestra') {
        setSelectedId('palaestraeGymnasia');
        sceneRef.current?.select('palaestraeGymnasia');
      }
    }
  };

  const handleResetAll = () => {
    setMode('intact');
    sceneRef.current?.setMode('intact');
    setLayers({ ...DEFAULT_LAYERS });
    (Object.keys(DEFAULT_LAYERS) as ThermaeLayerKey[]).forEach((k) => {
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
    setSelectedId('frigidariumGroinVaults');
    sceneRef.current?.select('frigidariumGroinVaults');
  };

  const handleSelectFromList = (id: string) => {
    setSelectedId(id);
    sceneRef.current?.select(id);
    const detail = THERMAE_ELEMENTS[id];
    if (detail && !layers[detail.layer]) {
      setLayers((prev) => ({ ...prev, [detail.layer]: true }));
      sceneRef.current?.setLayerVisible(detail.layer, true);
    }
  };

  const activeElement = selectedId ? THERMAE_ELEMENTS[selectedId] : null;
  const hoveredElement = hoveredId ? THERMAE_ELEMENTS[hoveredId] : null;

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
      {/* ─────────────── LEFT: 3D CARACALLA THERMAE STUDIO VIEWPORT ─────────────── */}
      <div className="relative flex-1 min-h-[420px] overflow-hidden select-none">
        <div ref={mountRef} className="w-full h-full" />

        {/* Top Bar (2 clean non-wrapping Apple-monochrome rows!) */}
        <div className="absolute top-3 left-3.5 right-3.5 flex flex-col gap-1.5 pointer-events-none">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
              <button
                onClick={onBackToCatalog}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium border backdrop-blur-xl transition ${
                  dark
                    ? 'bg-black/74 hover:bg-black/90 border-white/15 text-zinc-200'
                    : 'bg-white/88 hover:bg-white border-black/15 text-zinc-800 shadow-sm'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{lang === 'es' ? 'Catálogo' : 'Catalog'}</span>
              </button>

              {/* 6-Monument Switcher Pill (Partenón | Panteón | Coliseo | Domus | Teatro | Termas) */}
              <div
                className={`inline-flex p-0.5 rounded-full border backdrop-blur-xl text-[10px] ${
                  dark ? 'bg-black/74 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'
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
                <button className={`px-1.5 py-1 rounded-full font-semibold transition ${dark ? 'bg-white text-black' : 'bg-black text-white'}`}>
                  {lang === 'es' ? 'Termas' : 'Thermae'}
                </button>
                <button onClick={() => onSwitchWork('santa-sofia')} className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition">
                  {lang === 'es' ? 'Sta. Sofía' : 'H. Sophia'}
                </button>
              </div>

              {/* Camera Presets */}
              <div
                className={`inline-flex items-center p-0.5 rounded-full border backdrop-blur-xl ${
                  dark ? 'bg-black/74 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'
                }`}
              >
                {(
                  [
                    { id: 'orbit', es: '360°', en: '360°' },
                    { id: 'frigidarium', es: 'Frigidarium', en: 'Frigidarium' },
                    { id: 'caldarium', es: 'Caldarium', en: 'Caldarium' },
                    { id: 'hypocaust', es: 'Hypocaustum', en: 'Hypocaust' },
                    { id: 'natatio', es: 'Natatio', en: 'Natatio' },
                    { id: 'palaestra', es: 'Palestra', en: 'Palaestra' },
                    { id: 'section', es: 'Sección', en: 'Section' },
                    { id: 'plan2d', es: 'Planta 2D', en: '2D Plan' },
                  ] as { id: ThermaeCameraPreset; es: string; en: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleCameraPreset(p.id)}
                    className={`px-1.5 py-1 rounded-full text-[10px] font-medium transition ${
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

          {/* Row 2: Live 3-Mode Selector + PBR/Maqueta + Reset */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pointer-events-auto">
            <div className={`inline-flex items-center p-0.5 rounded-full border backdrop-blur-xl text-[10.5px] ${dark ? 'bg-black/74 border-white/15' : 'bg-white/90 border-black/15 shadow-sm'}`}>
              <span className="px-2 font-mono uppercase opacity-55">
                {lang === 'es' ? 'Estado:' : 'Mode:'}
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
                  {t(THERMAE_MODE_INFO[m].label, lang)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <div className={`inline-flex p-0.5 rounded-full border backdrop-blur-xl text-[10.5px] ${dark ? 'bg-black/74 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'}`}>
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
                className={`p-1.5 rounded-full border backdrop-blur-xl transition ${dark ? 'bg-black/74 hover:bg-black/90 border-white/15 text-zinc-200' : 'bg-white/88 hover:bg-white border-black/15 text-zinc-800 shadow-sm'}`}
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
            dark ? 'bg-black/76 border-white/15 text-[#F5F5F7]' : 'bg-white/92 border-black/15 text-[#09090B] shadow-lg'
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
                  onClick={() => applyLayerPreset('flow')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    layers.thermalFlowOverlay
                      ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                      : dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Flujo Térmico' : 'Thermal Flow'}
                </button>
                <button
                  onClick={() => applyLayerPreset('no-vaults')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    !layers.groinVaults && layers.brickMasonry
                      ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                      : dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Sin bóvedas' : 'Open Roof'}
                </button>
                <button
                  onClick={() => applyLayerPreset('hypo-only')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    !layers.marbleFloors && layers.hypocaustPilae
                      ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                      : dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Solo Subsuelo' : 'Subfloor Only'}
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
                {THERMAE_LAYER_ORDER.map((k) => {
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
                      <span className="truncate pr-2">{t(THERMAE_LAYER_LABELS[k].name, lang)}</span>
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
          className={`absolute right-3.5 bottom-20 max-w-[270px] rounded-2xl border backdrop-blur-xl px-3.5 py-2.5 pointer-events-none ${
            dark ? 'bg-black/84 border-white/18 text-zinc-100 shadow-lg' : 'bg-white/94 border-black/15 text-zinc-900 shadow-md'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em] opacity-60">
            <span>{THERMAE_MODE_INFO[mode].tag}</span>
            <span>VITRUVIO V.10</span>
          </div>
          <div className="text-[11.5px] font-semibold mt-0.5">{t(THERMAE_MODE_INFO[mode].label, lang)}</div>
          <p className="text-[10.5px] opacity-75 leading-snug mt-1">{t(THERMAE_MODE_INFO[mode].summary, lang)}</p>
        </div>

        {/* Hover Badge */}
        {hoveredElement && (
          <div
            className={`absolute bottom-20 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full border backdrop-blur-xl text-xs font-medium pointer-events-none ${
              dark ? 'bg-black/84 border-white/20 text-white' : 'bg-white/95 border-black/15 text-black shadow-md'
            }`}
          >
            <span className="font-mono text-[10px] opacity-60 mr-2">{hoveredElement.code}</span>
            {t(hoveredElement.name, lang)}
          </div>
        )}

        {/* Bottom Precision CAD Dock */}
        <div
          className={`absolute bottom-3.5 left-3.5 right-3.5 rounded-2xl border backdrop-blur-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-5 ${
            dark ? 'bg-black/78 border-white/15 text-[#F5F5F7]' : 'bg-white/92 border-black/15 text-[#09090B] shadow-lg'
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
                {lang === 'es' ? 'Incidencia Solar (Suroeste)' : 'Solar Angle (SW)'}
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
              if (next && mode === 'ruin') applyMode('intact');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition shrink-0 ${
              sectionOn
                ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                : dark ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15' : 'bg-black/[0.04] hover:bg-black/[0.09] border-black/15'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>{t(UI_TEXT.sectionCut, lang)}</span>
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
              HARQ 1 · ARQUITECTURA ROMANA · INGENIERÍA TÉRMICA
            </div>
            <h2 className="text-xl font-semibold tracking-[-0.025em] mt-0.5">
              {lang === 'es' ? 'Termas Imperiales de Caracalla' : 'Imperial Baths of Caracalla'}
            </h2>
            <p className="text-xs opacity-65 mt-0.5">
              212–216 d.C. · Roma · Bloque central 214 × 110 m · Hypocaustum 3D
            </p>
          </div>

          <div className={`grid grid-cols-3 p-1 rounded-xl border text-xs ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.03] border-black/10'}`}>
            {(
              [
                { id: 'inspect', icon: Box, es: 'Pieza 3D', en: '3D Part' },
                { id: 'circuit', icon: Flame, es: 'Circuito', en: 'Circuit' },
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
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab[lang]}</span>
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
                      {activeElement.code} · {t(THERMAE_LAYER_LABELS[activeElement.layer].short, lang)}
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
                    { num: '02', es: 'Ejecución e ingeniería romana', en: 'Roman construction & engineering', text: activeElement.howItWasBuilt },
                    { num: '03', es: 'Comportamiento estructural y térmico', en: 'Structural & thermal role', text: activeElement.structuralRole },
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
                  {THERMAE_ELEMENT_ORDER.map((id) => {
                    const el = THERMAE_ELEMENTS[id];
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

          {rightTab === 'circuit' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Flame className="w-4 h-4" />
                <span>{lang === 'es' ? 'Secuencia Ritual y Térmica del Baño Romano' : 'Roman Bathing Ritual & Thermal Sequence'}</span>
              </div>

              <div className="space-y-2.5">
                {THERMAE_CIRCUIT_STAGES.map((st) => (
                  <div
                    key={st.step}
                    className={`rounded-xl border p-3.5 space-y-1 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-zinc-50 border-black/10'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold">
                        <span className="font-mono opacity-55 mr-1.5">{st.step}</span>
                        {t(st.room, lang)}
                      </span>
                      <span className="text-[10px] font-mono opacity-65">{st.temp}</span>
                    </div>
                    <p className={`text-[11.5px] leading-relaxed ${dark ? 'text-zinc-300' : 'text-zinc-700'}`}>
                      {t(st.role, lang)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => handleCameraPreset('hypocaust')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition ${
                    dark ? 'bg-white text-black border-white hover:bg-zinc-200' : 'bg-black text-white border-black hover:bg-zinc-800'
                  }`}
                >
                  {lang === 'es' ? 'Corte Hypocaustum' : 'Hypocaust Cutaway'}
                </button>
                <button
                  onClick={() => handleCameraPreset('frigidarium')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition ${
                    dark ? 'bg-white/[0.06] border-white/15 hover:bg-white/[0.12]' : 'bg-black/[0.05] border-black/15 hover:bg-black/[0.1]'
                  }`}
                >
                  {lang === 'es' ? 'Ver Frigidarium 3D' : 'Frigidarium Interior'}
                </button>
              </div>
            </div>
          )}

          {rightTab === 'sheets' && (
            <div className="space-y-4">
              {[
                {
                  src: 'assets/works/caracalla-plan-etsa.jpg',
                  caption: lang === 'es'
                    ? 'Planta completa del Bloque Central de las Termas de Caracalla (Natatio, Frigidarium 3 bóvedas de arista, Tepidarium, Caldarium Ø 35 m y Palestras) · HARQ 1 ETSA'
                    : 'Full Floor Plan of the Central Block of the Baths of Caracalla · ETSA HARQ 1',
                },
                {
                  src: 'assets/works/caracalla-frigidarium-etsa.jpg',
                  caption: lang === 'es'
                    ? 'Restitución interior del Frigidarium de las Termas de Caracalla (bóvedas de arista casetonadas, columnas corintias de granito y ventanas termales) · HARQ 1 ETSA'
                    : 'Interior Reconstruction of the Frigidarium of the Baths of Caracalla · ETSA HARQ 1',
                },
                {
                  src: 'assets/works/caracalla-rome-map-etsa.jpg',
                  caption: lang === 'es'
                    ? 'Escala urbana de las Termas de Caracalla y Diocleciano en el plano de la Roma imperial · HARQ 1 (Arq. Clásica II)'
                    : 'Urban Scale of the Baths of Caracalla & Diocletian in Imperial Rome · ETSA HARQ 1',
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
          className="fixed inset-0 z-50 bg-black/88 backdrop-blur-md flex items-center justify-center p-6"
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
