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
  TheatreCameraPreset,
  TheatreLayerKey,
  TheatreMode,
  Work3DId,
} from '@/types/harq';
import {
  ROMAN_VS_GREEK_MATRIX,
  THEATRE_ELEMENT_ORDER,
  THEATRE_ELEMENTS,
  THEATRE_LAYER_LABELS,
  THEATRE_LAYER_ORDER,
  THEATRE_MODE_INFO,
} from '@/data/theatre';
import { TheatreRenderMode, TheatreScene } from '@/three/TheatreScene';
import { t, UI_TEXT } from '@/data/translations';
import { ambientAudio } from '@/utils/ambientAudio';

interface Theatre3DScreenProps {
  settings: AppSettings;
  onBackToCatalog: () => void;
  onSwitchWork: (id: Work3DId) => void;
}

const DEFAULT_LAYERS: Record<TheatreLayerKey, boolean> = {
  stageRoof: true,
  scaenaeFrons: true,
  pulpitumStage: true,
  porticusSumma: true,
  caveaSeating: true,
  outerFacade: true,
  radialVaults: true,
  orchestraFloor: true,
  postScaenam: true,
  hillsideTerrain: false,
  analyticVitruvius: false,
};

const MODES: TheatreMode[] = ['romanIntact', 'romanCutaway', 'greekComparison'];

export const Theatre3DScreen: React.FC<Theatre3DScreenProps> = ({
  settings,
  onBackToCatalog,
  onSwitchWork,
}) => {
  const { lang, theme } = settings;
  const dark = theme === 'dark';

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TheatreScene | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>('scaenaeFrons');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<TheatreCameraPreset>('orbit');
  const [mode, setMode] = useState<TheatreMode>('romanIntact');
  const [renderMode, setRenderMode] = useState<TheatreRenderMode>('material');
  const [layers, setLayers] = useState<Record<TheatreLayerKey, boolean>>(DEFAULT_LAYERS);
  const [layersPanelOpen, setLayersPanelOpen] = useState(true);
  const [exploded, setExploded] = useState(0);
  const [extrusion, setExtrusion] = useState(1);
  const [sectionOn, setSectionOn] = useState(false);
  const [sunHour, setSunHour] = useState(14.0);
  const [rightTab, setRightTab] = useState<'inspect' | 'compare' | 'sheets'>('inspect');
  const [lightboxImg, setLightboxImg] = useState<{ src: string; caption: string } | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    const instance = new TheatreScene(mountRef.current, {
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
    instance.select('scaenaeFrons');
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

  const toggleLayer = (key: TheatreLayerKey) => {
    setLayers((prev) => {
      const nextVal = !prev[key];
      sceneRef.current?.setLayerVisible(key, nextVal);
      return { ...prev, [key]: nextVal };
    });
    ambientAudio.playSubtleClick();
  };

  const applyMode = (nextMode: TheatreMode) => {
    setMode(nextMode);
    sceneRef.current?.setMode(nextMode);
    setLayers((prev) => ({
      ...prev,
      hillsideTerrain: nextMode === 'greekComparison',
    }));
    if (nextMode === 'greekComparison') {
      setSelectedId('greekComparisonElements');
      sceneRef.current?.select('greekComparisonElements');
    } else if (nextMode === 'romanCutaway') {
      setSelectedId('radialVaultsAditus');
      sceneRef.current?.select('radialVaultsAditus');
    } else {
      setSelectedId('scaenaeFrons');
      sceneRef.current?.select('scaenaeFrons');
    }
    ambientAudio.playSubtleClick();
  };

  const applyLayerPreset = (preset: 'all' | 'no-canopy' | 'vault-skeleton' | 'vitruvius') => {
    let next: Record<TheatreLayerKey, boolean>;
    if (preset === 'no-canopy') {
      next = { ...DEFAULT_LAYERS, hillsideTerrain: mode === 'greekComparison', stageRoof: false };
    } else if (preset === 'vault-skeleton') {
      if (mode === 'greekComparison') applyMode('romanIntact');
      next = {
        ...DEFAULT_LAYERS,
        stageRoof: false,
        porticusSumma: false,
        caveaSeating: false,
        outerFacade: false,
        radialVaults: true,
        orchestraFloor: true,
      };
    } else if (preset === 'vitruvius') {
      next = {
        ...DEFAULT_LAYERS,
        hillsideTerrain: mode === 'greekComparison',
        stageRoof: false,
        analyticVitruvius: true,
      };
    } else {
      next = { ...DEFAULT_LAYERS, hillsideTerrain: mode === 'greekComparison' };
    }
    setLayers(next);
    (Object.keys(next) as TheatreLayerKey[]).forEach((k) => {
      sceneRef.current?.setLayerVisible(k, next[k]);
    });
  };

  const handleCameraPreset = (preset: TheatreCameraPreset) => {
    setActivePreset(preset);
    sceneRef.current?.setCameraPreset(preset);

    if (preset === 'section') {
      setSectionOn(true);
      sceneRef.current?.setSection(true);
      setLayers((prev) => ({ ...prev, stageRoof: true, analyticVitruvius: false }));
      sceneRef.current?.setLayerVisible('stageRoof', true);
      sceneRef.current?.setLayerVisible('analyticVitruvius', false);
    } else if (preset === 'plan2d') {
      setSectionOn(false);
      sceneRef.current?.setSection(false);
      setLayers((prev) => ({ ...prev, stageRoof: false, analyticVitruvius: true }));
      sceneRef.current?.setLayerVisible('stageRoof', false);
      sceneRef.current?.setLayerVisible('analyticVitruvius', true);
    } else {
      if (sectionOn) {
        setSectionOn(false);
        sceneRef.current?.setSection(false);
      }
      if (extrusion < 0.2) {
        setExtrusion(1);
        sceneRef.current?.setExtrusion(1);
      }
      if (preset === 'scaenaDetail') {
        setSelectedId('scaenaeFrons');
        sceneRef.current?.select('scaenaeFrons');
      } else if (preset === 'exteriorFacade') {
        setSelectedId('outerFacadeMarcellus');
        sceneRef.current?.select('outerFacadeMarcellus');
      } else if (preset === 'postScaenam') {
        if (mode === 'greekComparison') applyMode('romanIntact');
        setSelectedId('porticusPostScaenam');
        sceneRef.current?.select('porticusPostScaenam');
      }
    }
  };

  const handleResetAll = () => {
    setMode('romanIntact');
    sceneRef.current?.setMode('romanIntact');
    setLayers({ ...DEFAULT_LAYERS });
    (Object.keys(DEFAULT_LAYERS) as TheatreLayerKey[]).forEach((k) => {
      sceneRef.current?.setLayerVisible(k, DEFAULT_LAYERS[k]);
    });
    setExploded(0);
    sceneRef.current?.setExploded(0);
    setExtrusion(1);
    sceneRef.current?.setExtrusion(1);
    setSectionOn(false);
    sceneRef.current?.setSection(false);
    setSunHour(14.0);
    sceneRef.current?.setSunHour(14.0);
    setActivePreset('orbit');
    sceneRef.current?.setCameraPreset('orbit');
    setSelectedId('scaenaeFrons');
    sceneRef.current?.select('scaenaeFrons');
  };

  const handleSelectFromList = (id: string) => {
    setSelectedId(id);
    sceneRef.current?.select(id);
    const detail = THEATRE_ELEMENTS[id];
    if (detail && !layers[detail.layer]) {
      setLayers((prev) => ({ ...prev, [detail.layer]: true }));
      sceneRef.current?.setLayerVisible(detail.layer, true);
    }
    if (id === 'greekComparisonElements' && mode !== 'greekComparison') {
      applyMode('greekComparison');
    }
  };

  const activeElement = selectedId ? THEATRE_ELEMENTS[selectedId] : null;
  const hoveredElement = hoveredId ? THEATRE_ELEMENTS[hoveredId] : null;

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
      {/* ─────────────── LEFT: 3D THEATRE STUDIO VIEWPORT ─────────────── */}
      <div className="relative flex-1 min-h-[420px] overflow-hidden select-none">
        <div ref={mountRef} className="w-full h-full" />

        {/* Top Bar (2 clean structured rows) */}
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

              {/* 4-Monument Switcher Pill (Panteón | Coliseo | Domus | Teatro) */}
              <div
                className={`inline-flex p-0.5 rounded-full border backdrop-blur-xl text-[10.5px] ${
                  dark ? 'bg-black/72 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'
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
                <button className={`px-1.5 py-1 rounded-full font-semibold transition ${dark ? 'bg-white text-black' : 'bg-black text-white'}`}>
                  {lang === 'es' ? 'Teatro' : 'Theatre'}
                </button>
                <button onClick={() => onSwitchWork('termas')} className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition">
                  {lang === 'es' ? 'Termas' : 'Thermae'}
                </button>
                <button onClick={() => onSwitchWork('santa-sofia')} className="px-1.5 py-1 rounded-full font-medium opacity-70 hover:opacity-100 transition">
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
                    { id: 'scaenaDetail', es: 'Scaenae Frons', en: 'Scaenae Frons' },
                    { id: 'caveaView', es: 'Cavea', en: 'Cavea' },
                    { id: 'exteriorFacade', es: 'Fachada 180°', en: '180° Façade' },
                    { id: 'postScaenam', es: 'Post Scaenam', en: 'Post Scaenam' },
                    { id: 'section', es: 'Sección', en: 'Section' },
                    { id: 'plan2d', es: 'Planta 2D', en: '2D Plan' },
                  ] as { id: TheatreCameraPreset; es: string; en: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleCameraPreset(p.id)}
                    className={`px-2 py-1 rounded-full text-[10.5px] font-medium transition ${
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

            <div className="flex items-center gap-1.5 pointer-events-auto">
              <div className={`inline-flex p-0.5 rounded-full border backdrop-blur-xl text-[10.5px] ${dark ? 'bg-black/72 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'}`}>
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
                className={`p-1.5 rounded-full border backdrop-blur-xl transition ${dark ? 'bg-black/72 hover:bg-black/90 border-white/15 text-zinc-200' : 'bg-white/88 hover:bg-white border-black/15 text-zinc-800 shadow-sm'}`}
                title={t(UI_TEXT.resetView, lang)}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Row 2: Live 3-Mode Architectural Switcher (Roman Intact | Vault Cutaway | Greek Epidaurus 210°!) */}
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            <div className={`inline-flex items-center p-0.5 rounded-full border backdrop-blur-xl text-[10.5px] ${dark ? 'bg-black/72 border-white/15' : 'bg-white/90 border-black/15 shadow-sm'}`}>
              <span className="px-2 font-mono uppercase opacity-55">
                {lang === 'es' ? 'Comparativa:' : 'Mode:'}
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
                  {t(THEATRE_MODE_INFO[m].label, lang)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Floating Layer Manager HUD (Left Side — positioned cleanly below Row 2!) */}
        <div
          className={`absolute left-3.5 top-24 w-64 rounded-2xl border backdrop-blur-xl transition overflow-hidden ${
            dark ? 'bg-black/74 border-white/15 text-[#F5F5F7]' : 'bg-white/90 border-black/15 text-[#09090B] shadow-lg'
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
                  onClick={() => applyLayerPreset('vitruvius')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    layers.analyticVitruvius
                      ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                      : dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Vitruvio V' : 'Vitruvius V'}
                </button>
                <button
                  onClick={() => applyLayerPreset('vault-skeleton')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    !layers.caveaSeating && layers.radialVaults
                      ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                      : dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Solo Bóvedas' : 'Vaults Only'}
                </button>
                <button
                  onClick={() => applyLayerPreset('no-canopy')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    !layers.stageRoof && layers.caveaSeating && !layers.analyticVitruvius
                      ? dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black'
                      : dark ? 'bg-white/[0.05] border-white/10 hover:bg-white/10' : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Sin tornavoz' : 'Hide roof'}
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
                {THEATRE_LAYER_ORDER.map((key) => {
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
                      <span className="truncate pr-2">{t(THEATRE_LAYER_LABELS[key].name, lang)}</span>
                      {on ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Active Mode Live Summary Card */}
        <div
          className={`pointer-events-none absolute right-3.5 bottom-24 w-64 rounded-2xl border backdrop-blur-xl p-3 space-y-1 ${
            dark ? 'bg-black/76 border-white/15 text-[#F5F5F7]' : 'bg-white/92 border-black/15 text-[#09090B] shadow-lg'
          }`}
        >
          <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-[0.14em] opacity-65">
            <span>{THEATRE_MODE_INFO[mode].tag}</span>
            <span>{mode === 'greekComparison' ? 'VITRUVIO V.7' : 'VITRUVIO V.6'}</span>
          </div>
          <div className="text-xs font-semibold">{t(THEATRE_MODE_INFO[mode].label, lang)}</div>
          <p className="text-[10.5px] opacity-80 leading-snug">{t(THEATRE_MODE_INFO[mode].summary, lang)}</p>
        </div>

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

        {/* Bottom Precision CAD Dock */}
        <div
          className={`absolute bottom-3.5 left-3.5 right-3.5 rounded-2xl border backdrop-blur-xl px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2.5 ${
            dark ? 'bg-black/76 border-white/15 text-[#F5F5F7]' : 'bg-white/90 border-black/15 text-[#09090B] shadow-lg'
          }`}
        >
          <div className="flex-1 min-w-[140px] space-y-1">
            <div className="flex justify-between text-[10.5px] font-medium">
              <span className="opacity-75">{t(UI_TEXT.explodedView, lang)}</span>
              <span className="font-mono">{Math.round(exploded * 100)}%</span>
            </div>
            <input
              type="range" min={0} max={1} step={0.01} value={exploded}
              onChange={(e) => { const v = parseFloat(e.target.value); setExploded(v); sceneRef.current?.setExploded(v); }}
              className="w-full accent-current h-1 cursor-pointer"
            />
          </div>

          <div className="flex-1 min-w-[140px] space-y-1">
            <div className="flex justify-between text-[10.5px] font-medium">
              <span className="opacity-75">{t(UI_TEXT.extrusion2Dto3D, lang)}</span>
              <span className="font-mono">{Math.round(extrusion * 100)}%</span>
            </div>
            <input
              type="range" min={0.02} max={1} step={0.01} value={extrusion}
              onChange={(e) => { const v = parseFloat(e.target.value); setExtrusion(v); sceneRef.current?.setExtrusion(v); }}
              className="w-full accent-current h-1 cursor-pointer"
            />
          </div>

          <div className="flex-1 min-w-[140px] space-y-1">
            <div className="flex justify-between text-[10.5px] font-medium">
              <span className="flex items-center gap-1 opacity-75">
                <Sun className="w-3 h-3" />
                <span>{lang === 'es' ? 'Incidencia Solar' : 'Solar Angle'}</span>
              </span>
              <span className="font-mono">
                {`${Math.floor(sunHour).toString().padStart(2, '0')}:${Math.round((sunHour % 1) * 60).toString().padStart(2, '0')}h`}
              </span>
            </div>
            <input
              type="range" min={7.0} max={18.0} step={0.1} value={sunHour}
              onChange={(e) => { const v = parseFloat(e.target.value); setSunHour(v); sceneRef.current?.setSunHour(v); }}
              className="w-full accent-current h-1 cursor-pointer"
            />
          </div>

          <button
            onClick={() => { const next = !sectionOn; setSectionOn(next); sceneRef.current?.setSection(next); }}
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
              HARQ 1 · EDIFICIOS DE ESPECTÁCULO · VITRUVIO LIBRO V
            </div>
            <h1 className="text-xl font-semibold tracking-tight">
              {lang === 'es' ? 'Teatro Romano (Mérida / Marcelo)' : 'Roman Theatre (Mérida / Marcellus)'}
            </h1>
            <p className="text-xs opacity-70">
              {lang === 'es'
                ? 'Ø 96 m (180°) · Scaenae Frons 2 Órdenes · Comparativa 3D vs. Teatro Griego'
                : 'Ø 96 m (180°) · 2-Tier Scaenae Frons · Live 3D vs. Greek Theatre'}
            </p>
          </div>

          <div className={`grid grid-cols-3 p-1 rounded-xl border text-xs font-medium ${dark ? 'bg-white/[0.04] border-white/10' : 'bg-black/[0.04] border-black/10'}`}>
            <button
              onClick={() => setRightTab('inspect')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${rightTab === 'inspect' ? (dark ? 'bg-white text-black font-semibold' : 'bg-black text-white font-semibold') : 'opacity-65 hover:opacity-100'}`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Pieza 3D' : '3D Element'}</span>
            </button>
            <button
              onClick={() => setRightTab('compare')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${rightTab === 'compare' ? (dark ? 'bg-white text-black font-semibold' : 'bg-black text-white font-semibold') : 'opacity-65 hover:opacity-100'}`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Roma vs. Grecia' : 'Rome vs. Greece'}</span>
            </button>
            <button
              onClick={() => setRightTab('sheets')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${rightTab === 'sheets' ? (dark ? 'bg-white text-black font-semibold' : 'bg-black text-white font-semibold') : 'opacity-65 hover:opacity-100'}`}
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
                  <div className={`p-4 rounded-2xl border space-y-2 ${dark ? 'bg-white/[0.03] border-white/12' : 'bg-black/[0.025] border-black/12'}`}>
                    <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-current/10">
                      {activeElement.code} · {t(THEATRE_LAYER_LABELS[activeElement.layer].short, lang)}
                    </span>
                    <h2 className="text-lg font-semibold tracking-tight">{t(activeElement.name, lang)}</h2>
                    <p className="text-xs opacity-70">{t(activeElement.subtitle, lang)}</p>

                    <div className={`grid grid-cols-2 gap-2.5 pt-2 border-t text-[11px] ${dark ? 'border-white/10' : 'border-black/10'}`}>
                      <div>
                        <span className="block text-[10px] font-mono uppercase opacity-50">{lang === 'es' ? 'Dimensiones' : 'Dimensions'}</span>
                        <span className="font-medium">{t(activeElement.dimensions, lang)}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-mono uppercase opacity-50">{lang === 'es' ? 'Material' : 'Material'}</span>
                        <span className="font-medium">{t(activeElement.material, lang)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className={`p-3.5 rounded-xl border space-y-1 ${dark ? 'bg-white/[0.02] border-white/10' : 'bg-black/[0.015] border-black/10'}`}>
                      <span className="text-[10px] font-mono uppercase tracking-wider opacity-55">{lang === 'es' ? '01 · Definición Arquitectónica' : '01 · Architectural Definition'}</span>
                      <p className="text-xs leading-relaxed">{t(activeElement.whatIsIt, lang)}</p>
                    </div>
                    <div className={`p-3.5 rounded-xl border space-y-1 ${dark ? 'bg-white/[0.02] border-white/10' : 'bg-black/[0.015] border-black/10'}`}>
                      <span className="text-[10px] font-mono uppercase tracking-wider opacity-55">{lang === 'es' ? '02 · Ejecución y Técnica Constructiva' : '02 · Construction Technique'}</span>
                      <p className="text-xs leading-relaxed">{t(activeElement.howItWasBuilt, lang)}</p>
                    </div>
                    <div className={`p-3.5 rounded-xl border space-y-1 ${dark ? 'bg-white/[0.02] border-white/10' : 'bg-black/[0.015] border-black/10'}`}>
                      <span className="text-[10px] font-mono uppercase tracking-wider opacity-55">{lang === 'es' ? '03 · Comportamiento Espacial y Acústico' : '03 · Spatial & Acoustic Role'}</span>
                      <p className="text-xs leading-relaxed">{t(activeElement.structuralRole, lang)}</p>
                    </div>
                    <div className={`p-3.5 rounded-xl border space-y-1 ${dark ? 'bg-white/[0.04] border-white/15' : 'bg-black/[0.04] border-black/15'}`}>
                      <span className="text-[10px] font-mono uppercase tracking-wider opacity-65">{lang === 'es' ? 'Clave Docente ETSA · HARQ 1' : 'ETSA Academic Key · HARQ 1'}</span>
                      <p className="text-xs leading-relaxed">{t(activeElement.etsaNote, lang)}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${dark ? 'bg-white/[0.03] border-white/10 text-zinc-300' : 'bg-black/[0.03] border-black/10 text-zinc-700'}`}>
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>{lang === 'es' ? 'Haz clic sobre la scaenae frons, el pulpitum, la cavea, las bóvedas radiales o el porticus post scaenam para estudiarlo.' : 'Click the scaenae frons, pulpitum, cavea, radial vaults, or porticus post scaenam to inspect it.'}</p>
                </div>
              )}

              <div className="pt-2 space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider opacity-55">
                  {lang === 'es' ? `Índice Anatómico del Teatro (${THEATRE_ELEMENT_ORDER.length} elementos)` : `Theatre Anatomical Index (${THEATRE_ELEMENT_ORDER.length} elements)`}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {THEATRE_ELEMENT_ORDER.map((id) => {
                    const el = THEATRE_ELEMENTS[id];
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

          {/* TAB 2: ROMAN VS GREEK THEATRE COMPARISON TABLE */}
          {rightTab === 'compare' && (
            <div className="space-y-4 text-xs">
              <div className={`p-4 rounded-xl border space-y-2 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'}`}>
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Compass className="w-4 h-4" />
                  <span>{lang === 'es' ? 'Cuadro Comparativo · Teatro Griego vs. Romano' : 'Comparative Matrix · Greek vs. Roman Theatre'}</span>
                </div>
                <div className="space-y-2.5 pt-1">
                  {ROMAN_VS_GREEK_MATRIX.map((row, i) => (
                    <div key={i} className={`p-2.5 rounded-lg border space-y-1 ${dark ? 'bg-white/[0.02] border-white/10' : 'bg-black/[0.02] border-black/10'}`}>
                      <div className="font-mono text-[10px] uppercase tracking-wider opacity-60">{t(row.aspect, lang)}</div>
                      <p className="text-[11px] leading-snug"><strong>· {lang === 'es' ? 'Grecia:' : 'Greece:'}</strong> {t(row.greek, lang)}</p>
                      <p className="text-[11px] leading-snug"><strong>· {lang === 'es' ? 'Roma:' : 'Rome:'}</strong> {t(row.roman, lang)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => applyMode('romanIntact')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition ${mode !== 'greekComparison' ? (dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black') : (dark ? 'border-white/15 hover:bg-white/10' : 'border-black/15 hover:bg-black/10')}`}
                >
                  {lang === 'es' ? 'Ver Teatro Romano (180°)' : 'View Roman Theatre (180°)'}
                </button>
                <button
                  onClick={() => applyMode('greekComparison')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition ${mode === 'greekComparison' ? (dark ? 'bg-white text-black border-white' : 'bg-black text-white border-black') : (dark ? 'border-white/15 hover:bg-white/10' : 'border-black/15 hover:bg-black/10')}`}
                >
                  {lang === 'es' ? 'Ver Teatro Griego (210°)' : 'View Greek Theatre (210°)'}
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: ETSA PLANIMETRY & ACADEMIC SOURCES */}
          {rightTab === 'sheets' && (
            <div className="space-y-4">
              {[
                {
                  src: 'assets/works/roman-theatre-etsa.jpg',
                  title: lang === 'es'
                    ? 'Maqueta del Teatro de Marcelo (Roma) · Lámina Oficial HARQ 1 (Arq. Clásica II, p. 6)'
                    : 'Model of the Theatre of Marcellus (Rome) · Official HARQ 1 Plate (p. 6)',
                },
                {
                  src: 'assets/works/greek-theatre-plan-etsa.jpg',
                  title: lang === 'es'
                    ? 'Planta del Teatro Griego de Epidauro (>180° y Orchestra Circular) · HARQ 1 (Arq. Clásica I, p. 8)'
                    : 'Plan of the Greek Theatre of Epidaurus (>180° & Circular Orchestra) · HARQ 1 Plate',
                },
                {
                  src: 'assets/works/greek-theatre-persp-etsa.jpg',
                  title: lang === 'es'
                    ? 'Perspectiva de Teatro Griego (Skené Baja Abierta al Paisaje) · HARQ 1 (Arq. Clásica I, p. 8)'
                    : 'Greek Theatre Reconstruction (Low Skene Open to Landscape) · HARQ 1 Plate',
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => setLightboxImg({ src: item.src, caption: item.title })}
                  className={`group cursor-pointer rounded-xl overflow-hidden border transition ${dark ? 'bg-white/[0.03] border-white/12 hover:border-white/35' : 'bg-black/[0.02] border-black/12 hover:border-black/35'}`}
                >
                  <div className="relative bg-white p-2">
                    <img src={item.src} alt={item.title} className="w-full max-h-52 object-contain mx-auto" />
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
                <p>· Vitruvio, M. — De Architectura, Libro V, caps. 6 (Teatro Romano), 7 (Teatro Griego) y 9 (Porticus Post Scaenam).</p>
                <p>· Sear, Frank — Roman Theatres: An Architectural Study (Oxford University Press, 2006).</p>
                <p>· Norberg-Schulz, Ch. — Arquitectura Occidental (citado en Arq. Clásica II ETSA, p. 6).</p>
                <p>· Consorcio de la Ciudad Monumental de Mérida · Apuntes HARQ 1 ETSA-UPV.</p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {lightboxImg && (
        <div onClick={() => setLightboxImg(null)} className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-6">
          <div onClick={(e) => e.stopPropagation()} className="max-w-4xl w-full bg-[#111115] border border-white/15 rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 text-white">
              <span className="text-xs font-medium">{lightboxImg.caption}</span>
              <button onClick={() => setLightboxImg(null)} className="p-1 rounded-full hover:bg-white/10"><X className="w-4 h-4" /></button>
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
