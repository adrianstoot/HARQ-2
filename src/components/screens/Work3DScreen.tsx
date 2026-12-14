import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Camera,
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
  Minimize2,
  RotateCcw,
  Scissors,
  Sun,
  X,
} from 'lucide-react';
import {
  AppSettings,
  AtticEraMode,
  PantheonCameraPreset,
  PantheonLayerKey,
  Work3DId,
} from '@/types/harq';
import {
  CONCRETE_STRATA,
  LAYER_LABELS,
  LAYER_ORDER,
  PANTHEON_ELEMENT_ORDER,
  PANTHEON_ELEMENTS,
} from '@/data/pantheon';
import { PantheonScene, RenderMode } from '@/three/PantheonScene';
import { t, UI_TEXT } from '@/data/translations';
import { ambientAudio } from '@/utils/ambientAudio';

interface Work3DScreenProps {
  settings: AppSettings;
  onBackToCatalog: () => void;
  onSwitchWork: (id: Work3DId) => void;
}

const DEFAULT_LAYERS: Record<PantheonLayerKey, boolean> = {
  roofTiles: true,
  roofBattens: true,
  roofTrusses: true,
  porticoOrder: true,
  drumWalls: true,
  interiorOrder: true,
  relievingArches: true,
  domeShell: true,
  domeCoffers: true,
  floorPlan: true,
  analyticSphere: false,
};

export const Work3DScreen: React.FC<Work3DScreenProps> = ({ settings, onBackToCatalog, onSwitchWork }) => {
  const { lang, theme } = settings;
  const dark = theme === 'dark';

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<PantheonScene | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>('pediment');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<PantheonCameraPreset>('facade');
  const [renderMode, setRenderMode] = useState<RenderMode>('material');
  const [atticMode, setAtticMode] = useState<AtticEraMode>('baroque18');
  const [layers, setLayers] = useState<Record<PantheonLayerKey, boolean>>(DEFAULT_LAYERS);
  const [layersPanelOpen, setLayersPanelOpen] = useState(false);
  const [focus, setFocus] = useState(false);
  const [capture, setCapture] = useState<'idle' | 'saving' | 'error'>('idle');
  const [loading, setLoading] = useState(true);
  const [exploded, setExploded] = useState(0);
  const [extrusion, setExtrusion] = useState(1);
  const [sectionOn, setSectionOn] = useState(false);
  const [sunHour, setSunHour] = useState(11.5);
  const [rightTab, setRightTab] = useState<'inspect' | 'roma' | 'sheets'>('inspect');
  const [lightboxImg, setLightboxImg] = useState<{ src: string; caption: string } | null>(null);

  const save4K = async () => {
    const scene = sceneRef.current;
    if (!scene || capture === 'saving') return;
    setCapture('saving');
    try {
      const blob = await scene.capture4K();
      if (scene !== sceneRef.current) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `HARQ-Panteon-${activePreset}-3840x2160.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      setCapture('idle');
    } catch {
      setCapture('error');
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFocus(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!mountRef.current) return;
    const instance = new PantheonScene(mountRef.current, {
      theme: settings.theme,
      quality: settings.graphicsQuality,
      onReady: () => setLoading(false),
      onSelect: (id) => {
        setSelectedId(id);
        if (id) {
          setRightTab('inspect');
          ambientAudio.playSubtleClick();
        }
      },
      onHover: (id) => setHoveredId(id),
    });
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
    sceneRef.current?.setGridVisible(settings.showCadGrid && !focus);
  }, [settings.showCadGrid, focus]);

  useEffect(() => {
    sceneRef.current?.setDimensionsVisible(settings.showDimensions && !focus);
  }, [settings.showDimensions, focus]);

  const toggleLayer = (key: PantheonLayerKey) => {
    setLayers((prev) => {
      const nextVal = !prev[key];
      sceneRef.current?.setLayerVisible(key, nextVal);
      return { ...prev, [key]: nextVal };
    });
    ambientAudio.playSubtleClick();
  };

  const applyLayerPreset = (mode: 'all' | 'roof-anatomy' | 'arches-xray' | 'tectonic-sphere') => {
    let next: Record<PantheonLayerKey, boolean>;
    if (mode === 'roof-anatomy') {
      next = { ...DEFAULT_LAYERS, roofTiles: false, roofBattens: true, roofTrusses: true };
    } else if (mode === 'arches-xray') {
      // Isolate the 3-tier structural brick relieving arches cage & dome + floor!
      next = {
        ...DEFAULT_LAYERS,
        drumWalls: false,
        interiorOrder: false,
        roofTiles: false,
        roofBattens: false,
        relievingArches: true,
        analyticSphere: true,
      };
    } else if (mode === 'tectonic-sphere') {
      next = { ...DEFAULT_LAYERS, analyticSphere: true };
    } else {
      next = { ...DEFAULT_LAYERS };
    }
    setLayers(next);
    (Object.keys(next) as PantheonLayerKey[]).forEach((k) => {
      sceneRef.current?.setLayerVisible(k, next[k]);
    });
  };

  const handleCameraPreset = (preset: PantheonCameraPreset) => {
    setActivePreset(preset);
    setLayersPanelOpen(false);
    setHoveredId(null);
    setSectionOn(preset === 'section');
    sceneRef.current?.setSection(preset === 'section');
    if (preset === 'plan2d') {
      setExtrusion(0.04);
      sceneRef.current?.setExtrusion(0.04);
    } else if (extrusion < 0.2) {
      setExtrusion(1);
      sceneRef.current?.setExtrusion(1);
    }
    const element = { chapels: 'niches', conch: 'niches', annunciation: 'niches', clemenza: 'niches', altar: 'niches', agnes: 'aediculae', anne: 'aediculae', interior: 'niches', domeUp: 'coffers', pavement: 'floor', madonna: 'aediculae',
      facade: 'pediment', orbit: 'dome', section: 'drum', porticoDetail: 'capitals', plan2d: 'drum', elevation: 'columns' }[preset];
    setSelectedId(element);
    sceneRef.current?.select(null);
    sceneRef.current?.setCameraPreset(preset);
  };

  const handleResetAll = () => {
    applyLayerPreset('all');
    setExploded(0);
    sceneRef.current?.setExploded(0);
    setExtrusion(1);
    sceneRef.current?.setExtrusion(1);
    setSectionOn(false);
    sceneRef.current?.setSection(false);
    setSunHour(11.5);
    sceneRef.current?.setSunHour(11.5);
    setAtticMode('baroque18');
    sceneRef.current?.setAtticEra('baroque18');
    setRenderMode('material');
    sceneRef.current?.setRenderMode('material');
    setActivePreset('facade');
    sceneRef.current?.setCameraPreset('facade');
    setSelectedId('pediment');
    sceneRef.current?.select(null);
  };

  const handleSelectFromList = (id: string) => {
    setSelectedId(id);
    sceneRef.current?.select(id);
    const detail = PANTHEON_ELEMENTS[id];
    if (detail && !layers[detail.layer]) {
      setLayers((prev) => ({ ...prev, [detail.layer]: true }));
      sceneRef.current?.setLayerVisible(detail.layer, true);
    }
  };

  const activeElement = selectedId ? PANTHEON_ELEMENTS[selectedId] : null;
  const hoveredElement = hoveredId ? PANTHEON_ELEMENTS[hoveredId] : null;

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
      <div className="relative flex-1 min-w-0 min-h-[420px] overflow-hidden select-none">
        <div ref={mountRef} className="absolute inset-0" />
        {loading && <div role="status" className="absolute inset-0 grid place-items-center bg-zinc-950 text-xs font-medium text-white">
          <span className="animate-pulse">{lang === 'es' ? 'Preparando el Panteón 3D…' : 'Preparing the 3D Pantheon…'}</span>
        </div>}

        {/* Top Breadcrumb & Teaching Camera Presets Bar */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            {!focus && <button
              onClick={onBackToCatalog}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border backdrop-blur-xl transition ${
                dark
                  ? 'bg-black/70 hover:bg-black/90 border-white/15 text-zinc-200'
                  : 'bg-white/88 hover:bg-white border-black/15 text-zinc-800 shadow-sm'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Catálogo' : 'Catalog'}</span>
            </button>}

            {/* Quick Monument Switcher Pill (Panteón | Coliseo | Domus) */}
            {!focus && <div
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
                className={`px-1.5 py-1 rounded-full font-semibold transition ${
                  dark ? 'bg-white text-black' : 'bg-black text-white'
                }`}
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
            </div>}

            {/* Camera Presets Segmented Pill */}
            <div
              className={`inline-flex flex-wrap items-center p-1 rounded-full border backdrop-blur-xl ${
                dark ? 'bg-black/70 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'
              }`}
            >
              {(
                [
                  { id: 'orbit', es: '360°', en: '360°' },
                  { id: 'facade', es: 'Fachada', en: 'Façade' },
                  { id: 'porticoDetail', es: 'Pórtico', en: 'Portico' },
                  { id: 'interior', es: 'Interior', en: 'Interior' },
                  { id: 'domeUp', es: 'Cúpula', en: 'Dome' },
                  { id: 'pavement', es: 'Suelo', en: 'Floor' },
                  { id: 'madonna', es: 'Escultura', en: 'Sculpture' },
                  { id: 'section', es: 'Sección', en: 'Section' },
                  { id: 'plan2d', es: 'Planta 2D', en: '2D Plan' },
                  { id: 'elevation', es: 'Alzado', en: 'Elevation' },
                ] as { id: PantheonCameraPreset; es: string; en: string }[]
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

          {/* Top-Right Attic Phase + PBR/Maquette + Reset */}
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            {/* Attic Era Switch (Hadrianic 125 AD vs 18th-c. Posi) */}
            <div
              className={`inline-flex p-1 rounded-full border backdrop-blur-xl text-[10.5px] ${
                dark ? 'bg-black/70 border-white/15' : 'bg-white/88 border-black/15 shadow-sm'
              }`}
              title={lang === 'es' ? 'Comparar estado histórico del Ático Interior' : 'Compare Interior Attic historical state'}
            >
              <button
                onClick={() => {
                  setAtticMode('hadrianic');
                  sceneRef.current?.setAtticEra('hadrianic');
                }}
                className={`px-2.5 py-1 rounded-full font-medium transition ${
                  atticMode === 'hadrianic'
                    ? dark
                      ? 'bg-white text-black'
                      : 'bg-black text-white'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {lang === 'es' ? 'Ático 125 d.C.' : 'Attic 125 AD'}
              </button>
              <button
                onClick={() => {
                  setAtticMode('baroque18');
                  sceneRef.current?.setAtticEra('baroque18');
                }}
                className={`px-2.5 py-1 rounded-full font-medium transition ${
                  atticMode === 'baroque18'
                    ? dark
                      ? 'bg-white text-black'
                      : 'bg-black text-white'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {lang === 'es' ? 'Ático actual' : 'Current attic'}
              </button>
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
              onClick={() => setFocus(v => !v)}
              aria-pressed={focus}
              title={lang === 'es' ? 'Ampliar o reducir el visor' : 'Expand or collapse viewport'}
              className={`p-2 rounded-full border backdrop-blur-xl ${dark ? 'bg-black/70 text-white border-white/15' : 'bg-white/90 text-black border-black/15'}`}
            >
              {focus ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={save4K}
              disabled={loading || capture === 'saving'}
              title={lang === 'es' ? 'Exportar PNG sin guías a 3840 × 2160' : 'Export PNG without guides at 3840 × 2160'}
              className="inline-flex gap-1.5 items-center bg-white text-zinc-900 font-semibold border border-black/15 rounded-full py-2 px-3 text-[11px] disabled:opacity-60 hover:bg-zinc-200"
            >
              <Camera className="w-3.5 h-3.5"/>
              {capture === 'saving' ? '…' : capture === 'error' ? (lang === 'es' ? 'Reintentar 4K' : 'Retry 4K') : 'PNG 4K'}
            </button>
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

        {/* Floating Layer Manager HUD (Left Side — positioned cleanly below top toolbar!) */}
        {!focus && <div
          className={`absolute left-3.5 top-36 xl:top-28 rounded-2xl border backdrop-blur-xl transition overflow-hidden ${layersPanelOpen ? 'w-64' : ''} ${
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
                  onClick={() => applyLayerPreset('roof-anatomy')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    !layers.roofTiles && layers.roofBattens && layers.drumWalls
                      ? dark
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-white border-black'
                      : dark
                        ? 'bg-white/[0.05] border-white/10 hover:bg-white/10'
                        : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Quitar tejas' : 'Hide tiles'}
                </button>
                <button
                  onClick={() => applyLayerPreset('arches-xray')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    !layers.drumWalls && layers.relievingArches
                      ? dark
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-white border-black'
                      : dark
                        ? 'bg-white/[0.05] border-white/10 hover:bg-white/10'
                        : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Solo Arcos 3D' : 'Relieving Arches'}
                </button>
                <button
                  onClick={() => applyLayerPreset('tectonic-sphere')}
                  className={`px-2 py-1 rounded-md text-[10px] font-medium border transition ${
                    layers.analyticSphere && layers.drumWalls
                      ? dark
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-white border-black'
                      : dark
                        ? 'bg-white/[0.05] border-white/10 hover:bg-white/10'
                        : 'bg-black/[0.04] border-black/10 hover:bg-black/10'
                  }`}
                >
                  {lang === 'es' ? 'Esfera 43,3m' : '43.3m Sphere'}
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
                {LAYER_ORDER.map((key) => {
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
                      <span className="truncate pr-2">{t(LAYER_LABELS[key].name, lang)}</span>
                      {on ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>}

        {/* Floating Lancaster 6-Band Concrete Stratigraphy Legend (auto-shown during Section Cut!) */}
        {sectionOn && !focus && (
          <div
            className={`absolute right-3.5 bottom-24 w-64 rounded-2xl border backdrop-blur-xl p-3 space-y-2 ${
              dark
                ? 'bg-black/78 border-white/15 text-[#F5F5F7]'
                : 'bg-white/92 border-black/15 text-[#09090B] shadow-lg'
            }`}
          >
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] opacity-65">
              {lang === 'es' ? '6 Estratos de Hormigón (Lancaster)' : '6 Concrete Strata (Lancaster)'}
            </div>
            <div className="space-y-1">
              {CONCRETE_STRATA.map((s) => (
                <div key={s.band} className="flex items-start gap-2 text-[10px] leading-tight">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0 mt-0.5 ring-1 ring-white/25"
                    style={{ backgroundColor: s.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between font-mono text-[9.5px] opacity-70">
                      <span>{s.band} · {s.elevation}</span>
                      <span>{s.density}</span>
                    </div>
                    <div className="truncate font-medium">{t(s.aggregate, lang)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live Hover Tooltip Pill */}
        {hoveredElement && !focus && (
          <div
            className={`pointer-events-none absolute bottom-28 right-3.5 px-3.5 py-2 rounded-xl border backdrop-blur-xl text-xs transition ${
              dark ? 'bg-black/78 border-white/20 text-white' : 'bg-white/92 border-black/20 text-black shadow-md'
            }`}
          >
            <span className="font-mono text-[10px] opacity-60 mr-2">{hoveredElement.code}</span>
            <span className="font-semibold">{t(hoveredElement.name, lang)}</span>
          </div>
        )}

        {/* Bottom Precision CAD Controls Dock */}
        {!focus && <div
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

          {/* Sun / Oculus Beam Slider */}
          <div className="flex-1 min-w-[140px] space-y-1">
            <div className="flex justify-between text-[10.5px] font-medium">
              <span className="flex items-center gap-1 opacity-75">
                <Sun className="w-3 h-3" />
                <span>{t(UI_TEXT.sunAngle, lang)}</span>
              </span>
              <span className="font-mono">
                {`${Math.floor(sunHour).toString().padStart(2, '0')}:${Math.round((sunHour % 1) * 60)
                  .toString()
                  .padStart(2, '0')}h`}
              </span>
            </div>
            <input
              type="range"
              min={7.5}
              max={18.5}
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
        </div>}
      </div>

      {/* ─────────────── RIGHT: CONTEXTUAL ARCHITECTURAL INSPECTOR ─────────────── */}
      {!focus && <aside
        className={`w-full lg:w-[360px] xl:w-[386px] 2xl:w-[416px] shrink-0 border-t lg:border-t-0 lg:border-l flex flex-col overflow-hidden ${
          dark ? 'bg-[#0C0C10] border-white/10 text-[#F5F5F7]' : 'bg-white border-black/10 text-[#09090B]'
        }`}
      >
        <div className={`px-6 pt-5 pb-4 border-b space-y-3 ${dark ? 'border-white/10' : 'border-black/10'}`}>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] opacity-55">
              HARQ 1 · {lang === 'es' ? 'ROMA IMPERIAL · RECONSTRUCCIÓN 3D' : 'IMPERIAL ROME · 3D RECONSTRUCTION'}
            </div>
            <h1 className="text-xl font-semibold tracking-tight">
              {lang === 'es' ? 'Panteón de Roma (Agripa / Adriano)' : 'Pantheon of Rome (Agrippa / Hadrian)'}
            </h1>
            <p className="text-xs opacity-70">
              {lang === 'es'
                ? 'Ø 43,30 m · 140 Casetones excavados · 8 Edículos · 6 Estratos PBR'
                : 'Ø 43.30 m · 140 Carved Coffers · 8 Aediculae · 6 PBR Strata'}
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
              onClick={() => setRightTab('roma')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
                rightTab === 'roma'
                  ? dark
                    ? 'bg-white text-black font-semibold'
                    : 'bg-black text-white font-semibold'
                  : 'opacity-65 hover:opacity-100'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Era Romana' : 'Roman Era'}</span>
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
                      {activeElement.code} · {t(LAYER_LABELS[activeElement.layer].name, lang)}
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
                  <p>{t(UI_TEXT.clickToInspectHint, lang)}</p>
                </div>
              )}

              {/* Anatomical Index Chips (19 elements!) */}
              <div className="pt-2 space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider opacity-55">
                  {lang === 'es'
                    ? `Índice Anatómico del Modelo (${PANTHEON_ELEMENT_ORDER.length} elementos)`
                    : `Model Anatomical Index (${PANTHEON_ELEMENT_ORDER.length} elements)`}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PANTHEON_ELEMENT_ORDER.map((id) => {
                    const el = PANTHEON_ELEMENTS[id];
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

          {/* TAB 2: ROMAN ARCHITECTURE CONTEXT */}
          {rightTab === 'roma' && (
            <div className="space-y-4 text-xs">
              <div className={`p-4 rounded-xl border space-y-1.5 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'}`}>
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Compass className="w-4 h-4" />
                  <span>{lang === 'es' ? 'Ciudad Romana y Trazado Hipodámico' : 'Roman City & Orthogonal Grid'}</span>
                </div>
                <p className="leading-relaxed opacity-85">
                  {lang === 'es'
                    ? 'Mientras Roma creció orgánicamente sobre sustrato etrusco, las colonias romanas aplicaban la retícula ortogonal amurallada replanteada con groma: Cardo Maximus (Norte–Sur), Decumanus Maximus (Este–Oeste) y Foro en la intersección (caso estudiado de Valentia / La Almoina).'
                    : 'While Rome grew organically over Etruscan foundations, Roman colonies applied a walled orthogonal grid set out with the groma: Cardo Maximus (N–S), Decumanus Maximus (E–W) and Forum at their crossing.'}
                </p>
              </div>

              <div className={`p-4 rounded-xl border space-y-2 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'}`}>
                <h3 className="font-semibold text-sm">
                  {lang === 'es' ? 'Tipologías Domésticas Romanas' : 'Roman Residential Typologies'}
                </h3>
                <div className="space-y-2 opacity-90 leading-relaxed">
                  <p>
                    <strong>· Domus:</strong>{' '}
                    {lang === 'es'
                      ? 'Vivienda unifamiliar patricia introvertida: fauces → atrium con compluvium e impluvium → tablinum → peristylium ajardinado con triclinium y cubicula.'
                      : 'Introverted patrician house: fauces → atrium with compluvium & impluvium → tablinum → colonnaded peristylium.'}
                  </p>
                  <p>
                    <strong>· Insula:</strong>{' '}
                    {lang === 'es'
                      ? 'Bloque colectivo de alquiler de 4–5 plantas en opus testaceum con tabernae comerciales abiertas a la calle (Ostia Antica).'
                      : 'Multi-storey collective apartment block (4–5 floors in opus testaceum) with street-level commercial tabernae.'}
                  </p>
                  <p>
                    <strong>· Villa (Urbana / Rustica):</strong>{' '}
                    {lang === 'es'
                      ? 'Residencia suburbana o explotación agrícola territorial; culmen imperial en Villa Adriana (Tívoli, 118–138 d.C.).'
                      : 'Suburban estate or agricultural villa, reaching imperial scale at Hadrian’s Villa in Tivoli (AD 118–138).'}
                  </p>
                </div>
              </div>

              <div className={`p-4 rounded-xl border space-y-2 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'}`}>
                <h3 className="font-semibold text-sm">
                  {lang === 'es' ? 'Estratigrafía de 6 Bandas (Lancaster 2005)' : '6-Band Stratigraphy (Lancaster 2005)'}
                </h3>
                <div className="space-y-1.5">
                  {CONCRETE_STRATA.map((s) => (
                    <div key={s.band} className="flex items-center gap-2 text-[11px]">
                      <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
                      <span className="font-mono opacity-65 w-16 shrink-0">{s.band} ({s.density.replace('≈ ', '')})</span>
                      <span className="opacity-90">{t(s.aggregate, lang)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`p-4 rounded-xl border space-y-1.5 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'}`}>
                <h3 className="font-semibold text-sm">
                  {lang === 'es' ? 'Materiales y Aparejos (Opera)' : 'Materials & Masonry (Opera)'}
                </h3>
                <p className="leading-relaxed opacity-85">
                  {lang === 'es'
                    ? 'Opus caementicium (mortero hidráulico de cal y puzolana volcánica + cascotes), revestido con opus incertum, reticulatum, testaceum (ladrillo cocido, norma imperial del Panteón) o mixtum. En interiores, aplacados de mármoles imperiales importados de Egipto, Túnez, Grecia y Frigia.'
                    : 'Opus caementicium (hydraulic lime-pozzolana mortar + aggregate), faced with opus incertum, reticulatum, testaceum (fired brick, standard of the Pantheon) or mixtum, and clad inside with imported imperial marbles.'}
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: ETSA PLANIMETRY & ACADEMIC SOURCES */}
          {rightTab === 'sheets' && (
            <div className="space-y-4">
              {[
                {
                  src: 'assets/works/pantheon-plan-etsa.jpg',
                  title: lang === 'es' ? 'Planta General · Rotonda, 8 Machones y Cámaras Ocultas' : 'Master Floor Plan · Rotunda, 8 Piers & Hidden Chambers',
                },
                {
                  src: 'assets/works/pantheon-sheets-etsa.jpg',
                  title: lang === 'es' ? 'Sección Longitudinal y Alzados · Lámina Docente HARQ 1' : 'Longitudinal Section & Elevations · HARQ 1 Sheet',
                },
                {
                  src: 'assets/works/pantheon-interior.jpg',
                  title: lang === 'es' ? 'Fotografía Interior · Opus Sectile, Edículos y Casetones' : 'Interior Photo · Opus Sectile, Aediculae & Coffers',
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
                <p>· De Fine Licht, Kjeld — The Rotunda in Rome: A Study of Hadrian’s Pantheon (1968).</p>
                <p>· Graßhoff, G. et al. — The Bern Digital Pantheon Project (Univ. Bern / ETH Zürich, 2009).</p>
                <p>· Wilson Jones, Mark — Principles of Roman Architecture (Yale UP, 2000) &amp; The Pantheon (CUP, 2015).</p>
                <p>· Lancaster, Lynne C. — Concrete Vaulted Construction in Imperial Rome (Cambridge UP, 2005).</p>
                <p>· Desgodetz, A. (1682) · Palladio, A. (I Quattro Libri, Lib. IV) · Temario HARQ 1 ETSA-UPV.</p>
              </div>
            </div>
          )}
        </div>
      </aside>}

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
