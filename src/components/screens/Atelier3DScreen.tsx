import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Box,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  Footprints,
  Info,
  Layers,
  MapPin,
  RotateCcw,
  Scissors,
  Sun,
} from 'lucide-react';
import { AppSettings, Work3DId } from '@/types/harq';
import { WORKS } from '@/data/catalog';
import { AtelierScene, models, type View } from '@/three/atelier/AtelierScene';
import { layerKeys } from '@/three/atelier/fabric';
import type { Layer } from '@/three/atelier/builder';
import { classicalVisits } from '@/data/classicalVisits';
import { courtsVisits } from '@/data/courtsVisits';
import { europeVisits } from '@/data/europeVisits';
import { modernVisits } from '@/data/modernVisits';
import { classicalRefs } from '@/data/classicalRefs';
import { courtsRefs } from '@/data/courtsRefs';
import { europeRefs } from '@/data/europeRefs';
import { modernRefs } from '@/data/modernRefs';
import { t, UI_TEXT } from '@/data/translations';
import { ambientAudio } from '@/utils/ambientAudio';

interface Atelier3DScreenProps {
  workId: string;
  settings: AppSettings;
  onBackToCatalog: () => void;
  onSwitchWork: (id: Work3DId) => void;
}

const ALL_VISITS: Record<string, [string, string, string, string][]> = {
  ...classicalVisits,
  ...courtsVisits,
  ...europeVisits,
  ...modernVisits,
};

const ALL_REFS: Record<string, [string, string][]> = {
  ...classicalRefs,
  ...courtsRefs,
  ...europeRefs,
  ...modernRefs,
};

const LAYER_NAMES: Record<Layer, { es: string; en: string }> = {
  site: { es: 'Emplazamiento y Basamento', en: 'Site & Podium' },
  structure: { es: 'Estructura Portante', en: 'Load-Bearing Structure' },
  envelope: { es: 'Envolvente y Cerramientos', en: 'Envelope & Facades' },
  roof: { es: 'Cubierta y Bóvedas', en: 'Roof & Vaults' },
  ornament: { es: 'Detalles, Huecos y Ornamento', en: 'Details & Ornament' },
};

const DEFAULT_LAYERS: Record<Layer, boolean> = {
  site: true,
  structure: true,
  envelope: true,
  roof: true,
  ornament: true,
};

const ATELIER_ORDER = Object.keys(models);

export const Atelier3DScreen: React.FC<Atelier3DScreenProps> = ({
  workId,
  settings,
  onBackToCatalog,
  onSwitchWork,
}) => {
  const { lang, theme } = settings;
  const dark = theme === 'dark';

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<AtelierScene | null>(null);

  const work = useMemo(() => WORKS.find((w) => w.id === workId) ?? WORKS[0], [workId]);
  const visits = useMemo(() => ALL_VISITS[workId] ?? [], [workId]);
  const refs = useMemo(() => ALL_REFS[workId] ?? [], [workId]);

  const [activePreset, setActivePreset] = useState<View>('orbit');
  const [renderMode, setRenderMode] = useState<'material' | 'maqueta'>('material');
  const [layers, setLayers] = useState<Record<Layer, boolean>>(DEFAULT_LAYERS);
  const [layersPanelOpen, setLayersPanelOpen] = useState(true);
  const [sunHour, setSunHour] = useState(10.5);
  const [cutLevel, setCutLevel] = useState<number>(1);
  const [cutEnabled, setCutEnabled] = useState(false);
  const [walking, setWalking] = useState(false);
  const [activeVisitIdx, setActiveVisitIdx] = useState(0);
  const [rightTab, setRightTab] = useState<'visit' | 'info' | 'catalog'>('visit');

  useEffect(() => {
    if (!mountRef.current || !models[workId]) return;
    setActivePreset('orbit');
    setRenderMode('material');
    setLayers({ ...DEFAULT_LAYERS });
    setSunHour(10.5);
    setCutEnabled(false);
    setCutLevel(1);
    setWalking(false);
    setActiveVisitIdx(0);

    const instance = new AtelierScene(mountRef.current, workId, {
      theme: settings.theme,
      quality: settings.graphicsQuality,
    });
    sceneRef.current = instance;

    return () => {
      instance.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workId]);

  useEffect(() => {
    sceneRef.current?.setTheme(settings.theme);
  }, [settings.theme]);

  const toggleLayer = (k: Layer) => {
    setLayers((prev) => {
      const next = !prev[k];
      sceneRef.current?.setLayerVisible(k, next);
      return { ...prev, [k]: next };
    });
    ambientAudio.playSubtleClick();
  };

  const handlePreset = (v: View) => {
    if (walking) {
      setWalking(false);
      sceneRef.current?.visit.setWalking(false);
    }
    setActivePreset(v);
    sceneRef.current?.setCameraPreset(v, true);
    ambientAudio.playSubtleClick();
  };

  const handleToggleWalk = () => {
    const next = !walking;
    setWalking(next);
    sceneRef.current?.visit.setWalking(next);
    ambientAudio.playSubtleClick();
  };

  const handleReset = () => {
    if (walking) {
      setWalking(false);
      sceneRef.current?.visit.setWalking(false);
    }
    setCutEnabled(false);
    setCutLevel(1);
    sceneRef.current?.visit.setCut(null);
    setLayers({ ...DEFAULT_LAYERS });
    layerKeys.forEach((k) => sceneRef.current?.setLayerVisible(k, true));
    setRenderMode('material');
    sceneRef.current?.setRenderMode('material');
    setSunHour(10.5);
    sceneRef.current?.setSunHour(10.5);
    setActivePreset('orbit');
    sceneRef.current?.setCameraPreset('orbit', true);
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
      {/* ─────────────── LEFT: 3D ATELIER VIEWPORT ─────────────── */}
      <div className="relative flex-1 min-h-[420px] overflow-hidden select-none">
        <div ref={mountRef} className="w-full h-full" />

        {/* Top Bar (2 clean Apple-monochrome rows) */}
        <div className="absolute top-3 left-3.5 right-3.5 flex flex-col gap-1.5 pointer-events-none">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
              <button
                onClick={onBackToCatalog}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium border backdrop-blur-xl transition ${
                  dark
                    ? 'bg-black/80 hover:bg-black/90 border-white/15 text-zinc-200'
                    : 'bg-white/90 hover:bg-white border-black/15 text-zinc-800 shadow-sm'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{lang === 'es' ? 'Catálogo' : 'Catalog'}</span>
              </button>

              {/* Quick Switcher for Flagship + Modern Masterpieces */}
              <div
                className={`inline-flex p-0.5 rounded-full border backdrop-blur-xl text-[10px] ${
                  dark ? 'bg-black/80 border-white/15' : 'bg-white/90 border-black/15 shadow-sm'
                }`}
              >
                {(
                  [
                    { id: 'villa-savoye', label: 'Villa Savoye' },
                    { id: 'pabellon-barcelona', label: 'Barcelona' },
                    { id: 'casa-cascada', label: lang === 'es' ? 'Cascada' : 'Fallingwater' },
                    { id: 'villa-mairea', label: 'Mairea' },
                    { id: 'guggenheim-bilbao', label: 'Bilbao' },
                    { id: 'notre-dame', label: 'Notre-Dame' },
                    { id: 'santa-sofia', label: 'Sta. Sofía' },
                    { id: 'panteon', label: lang === 'es' ? 'Panteón' : 'Pantheon' },
                  ] as { id: Work3DId; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => onSwitchWork(item.id)}
                    className={`px-2 py-1 rounded-full transition ${
                      workId === item.id
                        ? dark
                          ? 'bg-white text-black font-semibold'
                          : 'bg-black text-white font-semibold'
                        : 'font-medium opacity-70 hover:opacity-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Camera Presets + Walk Mode + PBR/Maqueta + Reset */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pointer-events-auto">
            <div className="flex flex-wrap items-center gap-1.5">
              <div
                className={`inline-flex items-center p-0.5 rounded-full border backdrop-blur-xl ${
                  dark ? 'bg-black/80 border-white/15' : 'bg-white/90 border-black/15 shadow-sm'
                }`}
              >
                {(
                  [
                    { id: 'orbit', es: '360°', en: '360°' },
                    { id: 'detail', es: 'Detalle', en: 'Detail' },
                    { id: 'section', es: 'Sección', en: 'Section' },
                    { id: 'plan2d', es: 'Planta 2D', en: '2D Plan' },
                    { id: 'elevation', es: 'Alzado', en: 'Elevation' },
                  ] as { id: View; es: string; en: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handlePreset(p.id)}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-medium transition ${
                      activePreset === p.id && !walking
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

              <button
                onClick={handleToggleWalk}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10.5px] font-semibold border backdrop-blur-xl transition ${
                  walking
                    ? dark
                      ? 'bg-white text-black border-white'
                      : 'bg-black text-white border-black'
                    : dark
                      ? 'bg-black/80 hover:bg-black/90 border-white/15 text-zinc-200'
                      : 'bg-white/90 hover:bg-white border-black/15 text-zinc-800 shadow-sm'
                }`}
                title={lang === 'es' ? 'Modo recorrido libre (WASD + ratón)' : 'Free walk mode (WASD + mouse)'}
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>{walking ? (lang === 'es' ? 'Caminando (WASD)' : 'Walking (WASD)') : (lang === 'es' ? 'Recorrer' : 'Walk')}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <div
                className={`inline-flex p-0.5 rounded-full border backdrop-blur-xl text-[10.5px] ${
                  dark ? 'bg-black/80 border-white/15' : 'bg-white/90 border-black/15 shadow-sm'
                }`}
              >
                <button
                  onClick={() => {
                    setRenderMode('material');
                    sceneRef.current?.setRenderMode('material');
                  }}
                  className={`px-2.5 py-1 rounded-full font-medium transition ${
                    renderMode === 'material' ? (dark ? 'bg-white text-black' : 'bg-black text-white') : 'opacity-70 hover:opacity-100'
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
                    renderMode === 'maqueta' ? (dark ? 'bg-white text-black' : 'bg-black text-white') : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {lang === 'es' ? 'Maqueta' : 'Maquette'}
                </button>
              </div>
              <button
                onClick={handleReset}
                className={`p-1.5 rounded-full border backdrop-blur-xl transition ${
                  dark
                    ? 'bg-black/80 hover:bg-black/90 border-white/15 text-zinc-200'
                    : 'bg-white/90 hover:bg-white border-black/15 text-zinc-800 shadow-sm'
                }`}
                title={t(UI_TEXT.resetView, lang)}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Floating Layer Manager HUD */}
        <div
          className={`absolute left-3.5 top-24 w-60 rounded-2xl border backdrop-blur-xl transition overflow-hidden ${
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
            <div className={`px-3 pb-3 pt-1.5 border-t space-y-1 ${dark ? 'border-white/10' : 'border-black/10'}`}>
              {layerKeys.map((k) => {
                const visible = layers[k];
                return (
                  <button
                    key={k}
                    onClick={() => toggleLayer(k)}
                    className={`w-full px-2 py-1.5 rounded-lg flex items-center justify-between text-left text-[11px] transition ${
                      visible
                        ? dark
                          ? 'hover:bg-white/[0.06] text-zinc-100'
                          : 'hover:bg-black/[0.05] text-zinc-900'
                        : 'opacity-45 hover:opacity-75'
                    }`}
                  >
                    <span className="truncate pr-2">{LAYER_NAMES[k][lang]}</span>
                    {visible ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Precision CAD Dock */}
        <div
          className={`absolute bottom-3.5 left-3.5 right-3.5 rounded-2xl border backdrop-blur-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-5 ${
            dark ? 'bg-black/85 border-white/15 text-[#F5F5F7]' : 'bg-white/95 border-black/15 text-[#09090B] shadow-lg'
          }`}
        >
          <div className="flex-1 min-w-[165px] space-y-1">
            <div className="flex justify-between text-[10.5px] font-medium">
              <span className="inline-flex items-center gap-1 opacity-75">
                <Sun className="w-3 h-3" />
                {lang === 'es' ? 'Incidencia Solar' : 'Solar Incidence'}
              </span>
              <span className="font-mono opacity-65">{Math.floor(sunHour)}:00h</span>
            </div>
            <input
              type="range"
              min={7.5}
              max={18.5}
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

          <div className="flex-1 min-w-[165px] space-y-1">
            <div className="flex justify-between text-[10.5px] font-medium">
              <span className="inline-flex items-center gap-1 opacity-75">
                <Scissors className="w-3 h-3" />
                {lang === 'es' ? 'Corte Horizontal (Nivel)' : 'Horizontal Cut Level'}
              </span>
              <span className="font-mono opacity-65">{cutEnabled ? `${Math.round(cutLevel * 100)}%` : 'OFF'}</span>
            </div>
            <input
              type="range"
              min={0.08}
              max={1}
              step={0.01}
              value={cutLevel}
              onChange={(e) => {
                const v = Number(e.target.value);
                setCutLevel(v);
                const active = v < 0.99;
                setCutEnabled(active);
                sceneRef.current?.visit.setCut(active ? v : null);
              }}
              className="w-full accent-current h-1 cursor-pointer"
            />
          </div>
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
              {work.course} · #{work.numberCode} · ATELIER 3D
            </div>
            <h2 className="text-xl font-semibold tracking-[-0.025em] mt-0.5">{t(work.title, lang)}</h2>
            <p className="text-xs opacity-65 mt-0.5">
              {t(work.architect, lang)} · {t(work.dateLabel, lang)}
            </p>
          </div>

          <div className={`grid grid-cols-3 p-1 rounded-xl border text-xs ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.03] border-black/10'}`}>
            {(
              [
                { id: 'visit', icon: Compass, es: 'Visita Guiada', en: 'Guided Tour' },
                { id: 'info', icon: Info, es: 'Ficha Técnica', en: 'Specs' },
                { id: 'catalog', icon: Box, es: '18 Obras 3D', en: '18 3D Works' },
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
          {rightTab === 'visit' && (
            <div className="space-y-3">
              <div className="text-[10px] font-mono uppercase tracking-[0.18em] opacity-55">
                {lang === 'es' ? 'Lectura Espacial y Constructiva' : 'Spatial & Tectonic Reading'}
              </div>

              {visits.map(([preset, prompt, esText, enText], idx) => {
                const active = activeVisitIdx === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      setActiveVisitIdx(idx);
                      if (['orbit', 'detail', 'section', 'plan2d', 'elevation'].includes(preset)) {
                        handlePreset(preset as View);
                      }
                    }}
                    className={`w-full text-left rounded-2xl border p-4 space-y-1.5 transition ${
                      active
                        ? dark
                          ? 'bg-white/[0.06] border-white/30'
                          : 'bg-zinc-100 border-black/30'
                        : dark
                          ? 'bg-white/[0.02] border-white/10 hover:border-white/20'
                          : 'bg-zinc-50 border-black/10 hover:border-black/20'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase opacity-60">
                      <span>0{idx + 1} · {preset}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-xs font-semibold leading-snug">{prompt}</div>
                    <p className={`text-xs leading-relaxed ${dark ? 'text-zinc-300' : 'text-zinc-700'}`}>
                      {lang === 'es' ? esText : enText}
                    </p>
                  </button>
                );
              })}

              <div className={`rounded-2xl border p-4 space-y-2 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-zinc-50 border-black/10'}`}>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] opacity-55">
                  {lang === 'es' ? 'Síntesis Docente ETSA' : 'ETSA Academic Synthesis'}
                </div>
                <p className={`text-xs leading-relaxed ${dark ? 'text-zinc-300' : 'text-zinc-700'}`}>
                  {t(work.summary, lang)}
                </p>
              </div>
            </div>
          )}

          {rightTab === 'info' && (
            <div className="space-y-4">
              <div className="rounded-2xl overflow-hidden border border-current/10">
                <img src={work.image} alt={t(work.title, lang)} className="w-full h-44 object-cover" />
              </div>

              <div className={`rounded-2xl border p-4 space-y-2.5 text-xs ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-zinc-50 border-black/10'}`}>
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 mt-0.5 opacity-60 shrink-0" />
                  <div>
                    <div className="font-medium">{t(work.location, lang)}</div>
                    <div className="font-mono text-[10px] opacity-55">{work.coordinates}</div>
                  </div>
                </div>
                <div className="pt-2 border-t border-current/10 space-y-1.5">
                  <div>
                    <span className="text-[10px] font-mono uppercase opacity-55 block">{lang === 'es' ? 'Tipología y Cotas' : 'Typology & Dimensions'}</span>
                    <span className="font-medium block">{t(work.typology, lang)}</span>
                    <span className="opacity-75">{t(work.dimensions, lang)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase opacity-55 block">{lang === 'es' ? 'Materialidad' : 'Materials'}</span>
                    <span className="font-medium">{t(work.materials, lang)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] opacity-55">
                  {lang === 'es' ? 'Claves Constructivas' : 'Key Highlights'}
                </div>
                <ul className="space-y-1.5">
                  {work.highlights.map((h, i) => (
                    <li key={i} className="text-xs flex items-start gap-2 opacity-85">
                      <span className="mt-1.5 w-1 h-1 rounded-full bg-current shrink-0" />
                      <span>{t(h, lang)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {refs.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-current/10">
                  <div className="text-[10px] font-mono uppercase tracking-[0.16em] opacity-55">
                    {lang === 'es' ? 'Documentación de Referencia' : 'Reference Documentation'}
                  </div>
                  {refs.map(([label, url]) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border text-[11px] transition ${
                        dark
                          ? 'bg-white/[0.02] border-white/10 hover:bg-white/[0.08]'
                          : 'bg-zinc-50 border-black/10 hover:bg-zinc-100'
                      }`}
                    >
                      <span className="truncate pr-2">{label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-65" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {rightTab === 'catalog' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.18em] opacity-55">
                {lang === 'es' ? 'Obras 3D del Atelier (18 modelos)' : 'Atelier 3D Works (18 models)'}
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {ATELIER_ORDER.map((id) => {
                  const item = WORKS.find((w) => w.id === id);
                  if (!item) return null;
                  const active = id === workId;
                  return (
                    <button
                      key={id}
                      onClick={() => onSwitchWork(id as Work3DId)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between transition ${
                        active
                          ? dark
                            ? 'bg-white text-black border-white font-semibold'
                            : 'bg-black text-white border-black font-semibold'
                          : dark
                            ? 'bg-white/[0.03] border-white/10 hover:bg-white/[0.08]'
                            : 'bg-zinc-50 border-black/10 hover:bg-zinc-100'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs truncate">{t(item.title, lang)}</div>
                        <div className="text-[10px] opacity-65 truncate">
                          {t(item.architect, lang)} · {t(item.dateLabel, lang)}
                        </div>
                      </div>
                      <Box className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
