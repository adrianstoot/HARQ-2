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
  Info,
  Landmark,
  Layers,
  Maximize2,
  RotateCcw,
  Scissors,
  Sun,
  X,
} from 'lucide-react';
import {
  AppSettings,
  ColosseumCameraPreset,
  ColosseumLayerKey,
  ColosseumStateMode,
  Work3DId,
} from '@/types/harq';
import {
  COLOSSEUM_ELEMENT_ORDER,
  COLOSSEUM_ELEMENTS,
  COLOSSEUM_LAYER_LABELS,
  COLOSSEUM_LAYER_ORDER,
  COLOSSEUM_MATERIAL_ZONES,
} from '@/data/colosseum';
import { ColosseumRenderMode, ColosseumScene } from '@/three/ColosseumScene';
import { t, UI_TEXT } from '@/data/translations';
import { ambientAudio } from '@/utils/ambientAudio';

interface Colosseum3DScreenProps {
  settings: AppSettings;
  onBackToCatalog: () => void;
  onSwitchWork: (id: Work3DId) => void;
}

const DEFAULT_LAYERS: Record<ColosseumLayerKey, boolean> = {
  velarium: true,
  atticWall: true,
  facadeOrders: true,
  porticusColonnade: true,
  caveaSeating: true,
  radialVaults: true,
  arenaFloor: true,
  hypogeum: true,
  foundation: false,
  buttresses: false,
  analyticOval: false,
};

export const Colosseum3DScreen: React.FC<Colosseum3DScreenProps> = ({
  settings,
  onBackToCatalog,
  onSwitchWork,
}) => {
  const { lang, theme } = settings;
  const dark = theme === 'dark';

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ColosseumScene | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>('tuscanOrder');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<ColosseumCameraPreset>('orbit');
  const [stateMode, setStateMode] = useState<ColosseumStateMode>('cutaway');
  const [renderMode, setRenderMode] = useState<ColosseumRenderMode>('material');
  const [layers, setLayers] = useState<Record<ColosseumLayerKey, boolean>>(DEFAULT_LAYERS);
  const [layersPanelOpen, setLayersPanelOpen] = useState(true);
  const [exploded, setExploded] = useState(0);
  const [extrusion, setExtrusion] = useState(1);
  const [sectionOn, setSectionOn] = useState(false);
  const [sunHour, setSunHour] = useState(10.5);
  const [rightTab, setRightTab] = useState<'inspect' | 'engineering' | 'sheets'>('inspect');
  const [lightboxImg, setLightboxImg] = useState<{ src: string; caption: string } | null>(null);

  // Initialize Three.js Colosseum 3D Mini-CAD Scene
  useEffect(() => {
    if (!mountRef.current) return;
    const instance = new ColosseumScene(mountRef.current, {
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
    instance.select('tuscanOrder');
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

  const toggleLayer = (key: ColosseumLayerKey) => {
    setLayers((prev) => {
      const nextVal = !prev[key];
      sceneRef.current?.setLayerVisible(key, nextVal);
      return { ...prev, [key]: nextVal };
    });
    ambientAudio.playSubtleClick();
  };

  const applyStateMode = (mode: ColosseumStateMode) => {
    setStateMode(mode);
    sceneRef.current?.setStateMode(mode);
    setLayers((prev) => ({
      ...prev,
      buttresses: mode === 'ruin',
    }));
    if (mode === 'ruin') {
      setSelectedId('valadierButtress');
      sceneRef.current?.select('valadierButtress');
    }
    ambientAudio.playSubtleClick();
  };

  const applyLayerPreset = (mode: 'all' | 'vault-skeleton' | 'open-hypogeum' | 'oval-geometry') => {
    let next: Record<ColosseumLayerKey, boolean>;
    if (mode === 'vault-skeleton') {
      next = {
        ...DEFAULT_LAYERS,
        velarium: false,
        atticWall: false,
        facadeOrders: false,
        porticusColonnade: false,
        caveaSeating: false,
        radialVaults: true,
        arenaFloor: false,
        hypogeum: true,
        foundation: true,
      };
    } else if (mode === 'open-hypogeum') {
      next = {
        ...DEFAULT_LAYERS,
        velarium: false,
        arenaFloor: false,
        hypogeum: true,
      };
    } else if (mode === 'oval-geometry') {
      next = {
        ...DEFAULT_LAYERS,
        velarium: false,
        analyticOval: true,
      };
    } else {
      next = { ...DEFAULT_LAYERS, buttresses: stateMode === 'ruin' };
    }
    setLayers(next);
    (Object.keys(next) as ColosseumLayerKey[]).forEach((k) => {
      sceneRef.current?.setLayerVisible(k, next[k]);
    });
  };

  const handleCameraPreset = (preset: ColosseumCameraPreset) => {
    setActivePreset(preset);
    sceneRef.current?.setCameraPreset(preset);

    if (preset === 'section') {
      setSectionOn(true);
      sceneRef.current?.setSection(true);
    } else if (preset === 'plan2d') {
      setSectionOn(false);
      sceneRef.current?.setSection(false);
      setExtrusion(0.03);
      sceneRef.current?.setExtrusion(0.03);
      setLayers((prev) => ({ ...prev, analyticOval: true, velarium: false }));
      sceneRef.current?.setLayerVisible('analyticOval', true);
      sceneRef.current?.setLayerVisible('velarium', false);
    } else if (preset === 'cutaway') {
      setSectionOn(false);
      sceneRef.current?.setSection(false);
      applyStateMode('cutaway');
      if (extrusion < 0.2) {
        setExtrusion(1);
        sceneRef.current?.setExtrusion(1);
      }
    } else if (preset === 'hypogeum') {
      setSectionOn(false);
      sceneRef.current?.setSection(false);
      setLayers((prev) => ({ ...prev, arenaFloor: false, hypogeum: true }));
      sceneRef.current?.setLayerVisible('arenaFloor', false);
      sceneRef.current?.setLayerVisible('hypogeum', true);
      setSelectedId('hypogeum');
      sceneRef.current?.select('hypogeum');
      if (extrusion < 0.2) {
        setExtrusion(1);
        sceneRef.current?.setExtrusion(1);
      }
    } else {
      if (sectionOn) {
        setSectionOn(false);
        sceneRef.current?.setSection(false);
      }
      if (extrusion < 0.2) {
        setExtrusion(1);
        sceneRef.current?.setExtrusion(1);
      }
    }
  };

  const handleResetAll = () => {
    setStateMode('cutaway');
    sceneRef.current?.setStateMode('cutaway');
    setLayers({ ...DEFAULT_LAYERS });
    (Object.keys(DEFAULT_LAYERS) as ColosseumLayerKey[]).forEach((k) => {
      sceneRef.current?.setLayerVisible(k, DEFAULT_LAYERS[k]);
    });
    setExploded(0);
    sceneRef.current?.setExploded(0);
    setExtrusion(1);
    sceneRef.current?.setExtrusion(1);
    setSectionOn(false);
    sceneRef.current?.setSection(false);
    setSunHour(10.5);
    sceneRef.current?.setSunHour(10.5);
    setActivePreset('orbit');
    sceneRef.current?.setCameraPreset('orbit');
    setSelectedId('tuscanOrder');
    sceneRef.current?.select('tuscanOrder');
  };

  const handleSelectFromList = (id: string) => {
    setSelectedId(id);
    sceneRef.current?.select(id);
    const detail = COLOSSEUM_ELEMENTS[id];
    if (detail && !layers[detail.layer]) {
      setLayers((prev) => ({ ...prev, [detail.layer]: true }));
      sceneRef.current?.setLayerVisible(detail.layer, true);
    }
    if (id === 'valadierButtress' && stateMode !== 'ruin') {
      applyStateMode('ruin');
    }
  };

  const activeElement = selectedId ? COLOSSEUM_ELEMENTS[selectedId] : null;
  const hoveredElement = hoveredId ? COLOSSEUM_ELEMENTS[hoveredId] : null;

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
      {/* ─────────────── LEFT: 3D MINI-CAD INTERACTIVE VIEWPORT ─────────────── */}
      <div className="relative flex-1 min-h-[420px] overflow-hidden select-none">
        <div ref={mountRef} className="w-full h-full" />

        {/* Top Breadcrumb, Monument Switcher & Camera Presets Bar */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            <button
              onClick={onBackToCatalog}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border backdrop-blur-xl transition ${
                dark
                  ? 'bg-black/70 hover:bg-black/90 border-white/15 text-zinc-200'
                  : 'bg-white/88 hover:bg-white border-black/15 text-zinc-800 shadow-sm'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Catálogo' : 'Catalog'}</span>
            </button>

            {/* 7-Monument Switcher Pill */}
            <div
              className={`inline-flex p-0.5 rounded-full border backdrop-blur-xl text-[10px] ${
                dark ? 'bg-black/70 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'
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
                className={`px-1.5 py-1 rounded-full font-semibold transition ${
                  dark ? 'bg-white text-black' : 'bg-black text-white'
                }`}
              >
                {lang === 'es' ? 'Coliseo' : 'Colosseum'}
              </button>
              <button
                onClick={() => onSwitchWork('domus')}
                className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition"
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

            {/* Camera Presets Segmented Pill */}
            <div
              className={`inline-flex flex-wrap items-center p-1 rounded-full border backdrop-blur-xl ${
                dark ? 'bg-black/70 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'
              }`}
            >
              {(
                [
                  { id: 'orbit', es: '360°', en: '360°' },
                  { id: 'ordersDetail', es: '4 Órdenes', en: '4 Orders' },
                  { id: 'interiorBowl', es: 'Cavea', en: 'Cavea' },
                  { id: 'hypogeum', es: 'Hipogeo', en: 'Hypogeum' },
                  { id: 'section', es: 'Sección', en: 'Section' },
                  { id: 'plan2d', es: 'Planta 2D', en: '2D Plan' },
                  { id: 'elevation', es: 'Alzado', en: 'Elevation' },
                ] as { id: ColosseumCameraPreset; es: string; en: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleCameraPreset(p.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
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

          {/* Top-Right Historical State Switcher + PBR/Maquette + Reset */}
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            {/* 3-Mode Architectural State Switch */}
            <div
              className={`inline-flex p-1 rounded-full border backdrop-blur-xl text-[10.5px] ${
                dark ? 'bg-black/70 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'
              }`}
            >
              {(
                [
                  { id: 'reconstructed', es: '80 d.C.', en: '80 AD' },
                  { id: 'cutaway', es: 'Corte 3D', en: 'Cutaway' },
                  { id: 'ruin', es: 'Ruina + Valadier', en: 'Ruin + Valadier' },
                ] as { id: ColosseumStateMode; es: string; en: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => applyStateMode(m.id)}
                  className={`px-2.5 py-1 rounded-full font-medium transition ${
                    stateMode === m.id
                      ? dark
                        ? 'bg-white text-black font-semibold'
                        : 'bg-black text-white font-semibold'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {m[lang]}
                </button>
              ))}
            </div>

            {/* Material vs White Maquette */}
            <div
              className={`inline-flex p-1 rounded-full border backdrop-blur-xl text-[10.5px] ${
                dark ? 'bg-black/70 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'
              }`}
            >
              <button
                onClick={() => {
                  setRenderMode('material');
                  sceneRef.current?.setRenderMode('material');
                }}
                className={`px-2.5 py-1 rounded-full font-medium transition ${
                  renderMode === 'material'
                    ? dark
                      ? 'bg-white text-black'
                      : 'bg-black text-white'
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
                    ? dark
                      ? 'bg-white text-black'
                      : 'bg-black text-white'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {lang === 'es' ? 'Maqueta' : 'Maquette'}
              </button>
            </div>

            <button
              onClick={handleResetAll}
              className={`p-2 rounded-full border backdrop-blur-xl transition ${
                dark
                  ? 'bg-black/70 hover:bg-black/90 border-white/15 text-zinc-200'
                  : 'bg-white/88 hover:bg-white border-black/15 text-zinc-800 shadow-sm'
              }`}
              title={t(UI_TEXT.resetView, lang)}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Floating Layer Manager HUD (Left Side — positioned cleanly below 2-row top toolbar!) */}
        <div
          className={`absolute left-3.5 top-24 w-64 rounded-2xl border backdrop-blur-xl transition overflow-hidden ${
            dark
              ? 'bg-black/72 border-white/15 text-[#F5F5F7]'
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
              {/* Quick Tectonic Presets */}
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => applyLayerPreset('open-hypogeum')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    !layers.arenaFloor && layers.hypogeum && layers.facadeOrders
                      ? dark
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-white border-black'
                      : dark
                        ? 'bg-white/[0.05] border-white/10 hover:bg-white/10'
                        : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Quitar arena' : 'Hide arena'}
                </button>
                <button
                  onClick={() => applyLayerPreset('vault-skeleton')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    !layers.facadeOrders && layers.radialVaults
                      ? dark
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-white border-black'
                      : dark
                        ? 'bg-white/[0.05] border-white/10 hover:bg-white/10'
                        : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Solo Bóvedas' : 'Vaults Only'}
                </button>
                <button
                  onClick={() => applyLayerPreset('oval-geometry')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    layers.analyticOval
                      ? dark
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-white border-black'
                      : dark
                        ? 'bg-white/[0.05] border-white/10 hover:bg-white/10'
                        : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Óvalo 4C' : '4C Oval'}
                </button>
                <button
                  onClick={() => applyLayerPreset('all')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    dark
                      ? 'bg-white/[0.05] border-white/10 hover:bg-white/10'
                      : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Todo' : 'All'}
                </button>
              </div>

              {/* 11 Individual Layer Toggles */}
              <div className="space-y-0.5 max-h-56 overflow-y-auto pr-0.5">
                {COLOSSEUM_LAYER_ORDER.map((key) => {
                  const on = layers[key];
                  return (
                    <button
                      key={key}
                      onClick={() => toggleLayer(key)}
                      className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-left text-[11px] transition ${
                        on
                          ? dark
                            ? 'hover:bg-white/10 text-zinc-100'
                            : 'hover:bg-black/5 text-zinc-900'
                          : 'opacity-42 hover:opacity-75'
                      }`}
                    >
                      <span className="truncate pr-2">{t(COLOSSEUM_LAYER_LABELS[key].name, lang)}</span>
                      {on ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Floating Material Stratigraphy Legend (auto-shown during Section Cut or Vaults Only!) */}
        {(sectionOn || !layers.facadeOrders) && (
          <div
            className={`absolute right-3.5 bottom-24 w-64 rounded-2xl border backdrop-blur-xl p-3 space-y-2 ${
              dark
                ? 'bg-black/78 border-white/15 text-[#F5F5F7]'
                : 'bg-white/92 border-black/15 text-[#09090B] shadow-lg'
            }`}
          >
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] opacity-65">
              {lang === 'es' ? 'Jerarquía Material Flavia (Lancaster)' : 'Flavian Material Hierarchy (Lancaster)'}
            </div>
            <div className="space-y-1.5">
              {COLOSSEUM_MATERIAL_ZONES.map((z) => (
                <div key={z.zone} className="flex items-start gap-2 text-[10px] leading-tight">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0 mt-0.5 ring-1 ring-white/25"
                    style={{ backgroundColor: z.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between font-mono text-[9.5px] opacity-70">
                      <span>{z.zone}</span>
                      <span>{z.elevation}</span>
                    </div>
                    <div className="truncate font-medium">{t(z.material, lang)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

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
          {/* Exploded View Slider */}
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

          {/* 2D Plan → 3D Extrusion Slider */}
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

          {/* Sun / Velarium Shadow Slider */}
          <div className="flex-1 min-w-[140px] space-y-1">
            <div className="flex justify-between text-[10.5px] font-medium">
              <span className="flex items-center gap-1 opacity-75">
                <Sun className="w-3 h-3" />
                <span>{lang === 'es' ? 'Incidencia Solar' : 'Solar Angle'}</span>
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

          {/* Axial Section Cut Button */}
          <button
            onClick={() => {
              const next = !sectionOn;
              setSectionOn(next);
              sceneRef.current?.setSection(next);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition shrink-0 ${
              sectionOn
                ? dark
                  ? 'bg-white text-black border-white'
                  : 'bg-black text-white border-black'
                : dark
                  ? 'bg-white/[0.06] border-white/15 hover:bg-white/12'
                  : 'bg-black/[0.05] border-black/15 hover:bg-black/10'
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
              HARQ 1 · OBRA Nº 03 · DINASTÍA FLAVIA (72–80 d.C.)
            </div>
            <h1 className="text-xl font-semibold tracking-tight">
              {lang === 'es' ? 'Coliseo · Anfiteatro Flavio' : 'Colosseum · Flavian Amphitheatre'}
            </h1>
            <p className="text-xs opacity-70">
              {lang === 'es'
                ? '188 × 156 m · H 48,5 m · 80 Arcos · 4 Órdenes · Hipogeo y Velarium'
                : '188 × 156 m · H 48.5 m · 80 Bays · 4 Orders · Hypogeum & Velarium'}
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
                  ? dark
                    ? 'bg-white text-black font-semibold'
                    : 'bg-black text-white font-semibold'
                  : 'opacity-65 hover:opacity-100'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Pieza 3D' : '3D Element'}</span>
            </button>
            <button
              onClick={() => setRightTab('engineering')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
                rightTab === 'engineering'
                  ? dark
                    ? 'bg-white text-black font-semibold'
                    : 'bg-black text-white font-semibold'
                  : 'opacity-65 hover:opacity-100'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Ingeniería' : 'Engineering'}</span>
            </button>
            <button
              onClick={() => setRightTab('sheets')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
                rightTab === 'sheets'
                  ? dark
                    ? 'bg-white text-black font-semibold'
                    : 'bg-black text-white font-semibold'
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
                      {activeElement.code} · {t(COLOSSEUM_LAYER_LABELS[activeElement.layer].short, lang)}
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
                        {lang === 'es' ? '03 · Comportamiento Estructural' : '03 · Structural Behaviour'}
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
                      ? 'Haz clic sobre cualquier parte del Coliseo (órdenes toscano/jónico/corintio, ático, muros radiales, cavea, hipogeo, montacargas o velarium) para analizar su construcción.'
                      : 'Click any part of the Colosseum (Tuscan/Ionic/Corinthian orders, attic, radial walls, cavea, hypogeum, lifts, or velarium) to inspect how it was built.'}
                  </p>
                </div>
              )}

              {/* Anatomical Index Chips (18 elements!) */}
              <div className="pt-2 space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider opacity-55">
                  {lang === 'es'
                    ? `Índice Anatómico del Coliseo (${COLOSSEUM_ELEMENT_ORDER.length} elementos)`
                    : `Colosseum Anatomical Index (${COLOSSEUM_ELEMENT_ORDER.length} elements)`}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {COLOSSEUM_ELEMENT_ORDER.map((id) => {
                    const el = COLOSSEUM_ELEMENTS[id];
                    const active = selectedId === id;
                    return (
                      <button
                        key={id}
                        onClick={() => handleSelectFromList(id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                          active
                            ? dark
                              ? 'bg-white text-black border-white'
                              : 'bg-black text-white border-black'
                            : dark
                              ? 'bg-white/[0.03] border-white/10 hover:border-white/30 text-zinc-300'
                              : 'bg-black/[0.03] border-black/10 hover:border-black/30 text-zinc-700'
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

          {/* TAB 2: FLAVIAN ENGINEERING & MATERIAL HIERARCHY */}
          {rightTab === 'engineering' && (
            <div className="space-y-4 text-xs">
              <div className={`p-4 rounded-xl border space-y-1.5 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'}`}>
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Compass className="w-4 h-4" />
                  <span>{lang === 'es' ? 'Superposición Canónica de Órdenes' : 'Canonical Superimposed Orders'}</span>
                </div>
                <p className="leading-relaxed opacity-85">
                  {lang === 'es'
                    ? 'El Coliseo consagra la articulación de arco portante sobre pilares + orden clásico aplicado en cuatro niveles ascendentes: 1.º Toscano (10,50 m), 2.º Jónico (11,85 m), 3.º Corintio (11,60 m) y 4.º Ático cerrado de pilastras corintias (13,65 m) con ventanas, clipei de bronce y 240 ménsulas.'
                    : 'The Colosseum canonizes the structural pier-arcade paired with applied classical orders across four rising tiers: 1st Tuscan (10.50 m), 2nd Ionic (11.85 m), 3rd Corinthian (11.60 m), and 4th solid pilastered Attic (13.65 m) with windows, bronze shields, and 240 corbels.'}
                </p>
              </div>

              <div className={`p-4 rounded-xl border space-y-2 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'}`}>
                <h3 className="font-semibold text-sm">
                  {lang === 'es' ? 'Jerarquía Material y Constructiva' : 'Material & Structural Hierarchy'}
                </h3>
                <div className="space-y-2">
                  {COLOSSEUM_MATERIAL_ZONES.map((z) => (
                    <div key={z.zone} className="flex items-start gap-2.5 text-[11px]">
                      <span className="w-3.5 h-3.5 rounded-sm shrink-0 mt-0.5 ring-1 ring-white/20" style={{ backgroundColor: z.color }} />
                      <div>
                        <div className="font-mono text-[10px] opacity-60">{z.zone} · {z.elevation}</div>
                        <div className="font-medium">{t(z.material, lang)}</div>
                        <div className="opacity-75">{t(z.role, lang)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`p-4 rounded-xl border space-y-2 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'}`}>
                <h3 className="font-semibold text-sm">
                  {lang === 'es' ? 'Estratificación Social de la Cavea' : 'Social Stratification of the Cavea'}
                </h3>
                <div className="space-y-1.5 opacity-90 leading-relaxed">
                  <p><strong>· Podium (0–7,5 m):</strong> {lang === 'es' ? 'Senadores, Emperador (Pulvinar Norte) y Vestales/Magistrados (Sur).' : 'Senators, Emperor (North Pulvinar) & Vestals/Magistrates (South).'}</p>
                  <p><strong>· Ima Cavea (30°):</strong> {lang === 'es' ? 'Orden ecuestre (caballeros / equites) con accesos propios.' : 'Equestrian order (equites) via segregated stairs.'}</p>
                  <p><strong>· Media &amp; Summa Cavea (34°–37°):</strong> {lang === 'es' ? 'Ciudadanos romanos divididos por censos y gremios.' : 'Roman citizens grouped by census and guilds.'}</p>
                  <p><strong>· Porticus in Summa Cavea (34–45 m):</strong> {lang === 'es' ? 'Columnata de coronación con gradas de madera para mujeres y plebs pullata.' : 'Crowning colonnade with timber seating for women & plebs pullata.'}</p>
                </div>
              </div>

              <div className={`p-4 rounded-xl border space-y-1.5 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'}`}>
                <h3 className="font-semibold text-sm">
                  {lang === 'es' ? 'Restauración Moderna: Stern (1806) y Valadier (1826)' : 'Modern Conservation: Stern (1806) & Valadier (1826)'}
                </h3>
                <p className="leading-relaxed opacity-85">
                  {lang === 'es'
                    ? 'Tras el desplome sísmico del anillo exterior Sur (1349) y el expolio de sillares, los espolones de ladrillo de Stern (cuña maciza al Este) y Valadier (arcos escalonados al Oeste) inauguraron el criterio moderno de diferenciación material entre fábrica antigua y restauración.'
                    : 'Following the 1349 earthquake collapse of the South outer ring, Stern’s East diagonal brick wedge and Valadier’s West stepped arcaded brick buttress pioneered modern material differentiation in heritage conservation.'}
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: ETSA PLANIMETRY & ACADEMIC SOURCES */}
          {rightTab === 'sheets' && (
            <div className="space-y-4">
              {[
                {
                  src: 'assets/works/colosseum-plan-etsa.jpg',
                  title: lang === 'es' ? 'Planta de 4 Niveles (Trazado Oval 4 Centros) y Alzado · Lámina ETSA' : '4-Level Plan (4-Centre Oval) & Elevation · ETSA Plate',
                },
                {
                  src: 'assets/works/colosseum-cutaway-etsa.jpg',
                  title: lang === 'es' ? 'Sección Axonométrica · Hipogeo, Cavea, Vomitoria y Mástiles · HARQ 1' : 'Axonometric Cutaway · Hypogeum, Cavea, Vomitoria & Masts · HARQ 1',
                },
                {
                  src: 'assets/works/colosseum-facade-etsa.jpg',
                  title: lang === 'es' ? 'Fachada Norte Superviviente · 4 Órdenes Superpuestos y Ménsulas' : 'Surviving North Façade · 4 Superimposed Orders & Corbels',
                },
                {
                  src: 'assets/works/colosseum-hypogeum-etsa.jpg',
                  title: lang === 'es' ? 'Interior y Hipogeo · Corredores de Toba/Ladrillo y Arena Parcial' : 'Interior & Hypogeum · Tuff/Brick Corridors & Partial Arena',
                },
                {
                  src: 'assets/works/colosseum-aerial-etsa.jpg',
                  title: lang === 'es' ? 'Vista Aérea · Anillo Exterior Norte y Espolones Stern / Valadier' : 'Aerial View · North Outer Ring & Stern / Valadier Buttresses',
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
                    <img src={item.src} alt={item.title} className="w-full max-h-48 object-contain mx-auto" />
                    <span className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 text-xs font-medium">{item.title}</div>
                </div>
              ))}

              <div className="pt-2 border-t border-current/10 space-y-1.5 text-[11px] opacity-75">
                <div className="font-mono text-[10px] uppercase tracking-wider opacity-70">
                  {lang === 'es' ? 'Fuentes Primarias y Levantamientos Verificados' : 'Primary Surveys & Academic References'}
                </div>
                <p>· Wilson Jones, Mark — Designing Amphitheatres (RM, 1993) &amp; Principles of Roman Architecture (Yale UP, 2000).</p>
                <p>· Lancaster, Lynne C. — The Process of Building the Colosseum (JRA, 2005) &amp; Concrete Vaulted Construction in Imperial Rome (CUP, 2005).</p>
                <p>· Beste, Heinz-Jürgen — Neue Forschungsergebnisse zu einem Aufzugssystem im Untergeschoß des Kolosseums (DAI Roma).</p>
                <p>· Rea, Rossella (ed.) — Rota Colisei &amp; Parco Archeologico del Colosseo · Temario HARQ 1 ETSA-UPV (Lámina N1 nº 3).</p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Lightbox Modal for High-Res Plans */}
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
