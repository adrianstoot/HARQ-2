import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Box,
  Calendar,
  CheckCircle2,
  Layers,
  MapPin,
  Ruler,
  Search,
  X,
} from 'lucide-react';
import { AppScreen, AppSettings, CourseId, EraId, WorkItem } from '@/types/harq';
import { ERAS, WORKS } from '@/data/catalog';
import { t, UI_TEXT } from '@/data/translations';

interface CatalogScreenProps {
  settings: AppSettings;
  onOpenWork3D: (workId: string) => void;
  onOpenCodex: (architectId?: string) => void;
  onNavigate: (s: AppScreen) => void;
}

export const CatalogScreen: React.FC<CatalogScreenProps> = ({
  settings,
  onOpenWork3D,
  onOpenCodex,
}) => {
  const { lang, theme } = settings;
  const dark = theme === 'dark';

  const [groupMode, setGroupMode] = useState<'eras' | 'syllabus'>('eras');
  const [courseFilter, setCourseFilter] = useState<'ALL' | CourseId>('ALL');
  const [eraFilter, setEraFilter] = useState<'ALL' | EraId>('ALL');
  const [query, setQuery] = useState('');
  const [inspectedWork, setInspectedWork] = useState<WorkItem | null>(null);

  const filteredWorks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORKS.filter((w) => {
      if (courseFilter !== 'ALL' && w.course !== courseFilter) return false;
      if (eraFilter !== 'ALL' && w.eraId !== eraFilter) return false;
      if (!q) return true;
      const hay = [
        t(w.title, lang),
        t(w.architect, lang),
        t(w.location, lang),
        t(w.syllabusTopic, lang),
        t(w.materials, lang),
        w.dateLabel[lang],
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [courseFilter, eraFilter, query, lang]);

  const visibleEras = useMemo(() => {
    return ERAS.filter((era) => {
      if (courseFilter !== 'ALL' && era.course !== courseFilter) return false;
      if (eraFilter !== 'ALL' && era.id !== eraFilter) return false;
      return filteredWorks.some((w) => w.eraId === era.id);
    });
  }, [courseFilter, eraFilter, filteredWorks]);

  return (
    <div className="relative flex-1 flex overflow-hidden">
      {/* Main Scrollable Editorial Catalog */}
      <div className="flex-1 overflow-y-auto px-6 lg:px-12 py-8 space-y-8">
        {/* Top Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-current/10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.22em] opacity-55">
              <span>ETSA · UPV</span>
              <span>/</span>
              <span>HARQ 1 &amp; HARQ 2</span>
              <span>/</span>
              <span>{WORKS.length} {lang === 'es' ? 'OBRAS INDEXADAS' : 'INDEXED WORKS'}</span>
            </div>
            <h1 className="text-3xl lg:text-4xl font-semibold tracking-[-0.03em]">
              {lang === 'es' ? 'Archivo de Épocas y Obras' : 'Archive of Eras & Works'}
            </h1>
            <p className={`text-sm leading-relaxed ${dark ? 'text-zinc-400' : 'text-zinc-600'}`}>
              {lang === 'es'
                ? 'Recorrido cronológico y docente completo desde la Acrópolis clásica hasta la arquitectura contemporánea. Las 25 obras del catálogo —incluyendo Santa Sofía, Panteón, Partenón, Coliseo, Domus, Teatro, Termas, Notre-Dame y Villa Savoye de Le Corbusier— cuentan con Estudio 3D interactivo.'
                : 'Complete chronological and academic journey from the classical Acropolis to contemporary architecture. All 25 catalog works — including Hagia Sophia, Pantheon, Parthenon, Colosseum, Domus, Theatre, Thermae, Notre-Dame, and Le Corbusier’s Villa Savoye — feature interactive 3D Studios.'}
            </p>
          </div>

          {/* Highlighted Quick Launch Pills for the Active 3D Masterpieces */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => onOpenWork3D('santa-sofia')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition shadow-sm ${
                dark ? 'bg-white text-black hover:bg-zinc-200' : 'bg-black text-white hover:bg-zinc-800'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? '3D · Santa Sofía' : '3D · Hagia Sophia'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => onOpenWork3D('termas')}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full text-xs font-medium border transition ${
                dark
                  ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/20 text-zinc-100'
                  : 'bg-black/[0.06] hover:bg-black/[0.11] border-black/20 text-zinc-900'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? '3D · Termas' : '3D · Thermae'}</span>
            </button>

            <button
              onClick={() => onOpenWork3D('partenon')}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full text-xs font-medium border transition ${
                dark
                  ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/20 text-zinc-100'
                  : 'bg-black/[0.06] hover:bg-black/[0.11] border-black/20 text-zinc-900'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? '3D · Partenón' : '3D · Parthenon'}</span>
            </button>

            <button
              onClick={() => onOpenWork3D('teatro')}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full text-xs font-medium border transition ${
                dark
                  ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/20 text-zinc-100'
                  : 'bg-black/[0.06] hover:bg-black/[0.11] border-black/20 text-zinc-900'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? '3D · Teatro' : '3D · Theatre'}</span>
            </button>

            <button
              onClick={() => onOpenWork3D('domus')}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full text-xs font-medium border transition ${
                dark
                  ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/20 text-zinc-100'
                  : 'bg-black/[0.06] hover:bg-black/[0.11] border-black/20 text-zinc-900'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D · Domus</span>
            </button>

            <button
              onClick={() => onOpenWork3D('coliseo')}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full text-xs font-medium border transition ${
                dark
                  ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/20 text-zinc-100'
                  : 'bg-black/[0.06] hover:bg-black/[0.11] border-black/20 text-zinc-900'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? '3D · Coliseo' : '3D · Colosseum'}</span>
            </button>

            <button
              onClick={() => onOpenWork3D('panteon')}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full text-xs font-medium border transition ${
                dark
                  ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/20 text-zinc-100'
                  : 'bg-black/[0.06] hover:bg-black/[0.11] border-black/20 text-zinc-900'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? '3D · Panteón' : '3D · Pantheon'}</span>
            </button>

            <button
              onClick={() => onOpenWork3D('villa-savoye')}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full text-xs font-medium border transition ${
                dark
                  ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/20 text-zinc-100'
                  : 'bg-black/[0.06] hover:bg-black/[0.11] border-black/20 text-zinc-900'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D · Villa Savoye</span>
            </button>

            <button
              onClick={() => onOpenCodex('le-corbusier')}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full text-xs font-medium border transition ${
                dark
                  ? 'bg-white/[0.04] hover:bg-white/[0.09] border-white/15 text-zinc-200'
                  : 'bg-black/[0.04] hover:bg-black/[0.08] border-black/15 text-zinc-800'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{lang === 'es' ? 'Códex · Le Corbusier' : 'Codex · Le Corbusier'}</span>
            </button>
          </div>
        </div>

        {/* Filter & Grouping Toolbar */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Group Mode + Course Filter */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className={`inline-flex p-1 rounded-full border ${
                  dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.03] border-black/10'
                }`}
              >
                <button
                  onClick={() => {
                    setGroupMode('eras');
                    setCourseFilter('ALL');
                  }}
                  className={`px-3.5 py-1 rounded-full text-xs font-medium transition ${
                    groupMode === 'eras'
                      ? dark
                        ? 'bg-white text-black'
                        : 'bg-black text-white'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  {t(UI_TEXT.viewByEras, lang)}
                </button>
                <button
                  onClick={() => setGroupMode('syllabus')}
                  className={`px-3.5 py-1 rounded-full text-xs font-medium transition ${
                    groupMode === 'syllabus'
                      ? dark
                        ? 'bg-white text-black'
                        : 'bg-black text-white'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  {t(UI_TEXT.viewBySyllabus, lang)}
                </button>
              </div>

              {/* HARQ 1 / HARQ 2 Filter */}
              <div
                className={`inline-flex p-1 rounded-full border ${
                  dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.03] border-black/10'
                }`}
              >
                {(['ALL', 'HARQ1', 'HARQ2'] as const).map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setCourseFilter(c);
                      setEraFilter('ALL');
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                      courseFilter === c
                        ? dark
                          ? 'bg-white/20 text-white'
                          : 'bg-black/15 text-black font-semibold'
                        : 'opacity-60 hover:opacity-100'
                    }`}
                  >
                    {c === 'ALL' ? t(UI_TEXT.allCourses, lang) : c === 'HARQ1' ? 'HARQ 1' : 'HARQ 2'}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-80">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(UI_TEXT.searchPlaceholder, lang)}
                className={`w-full pl-9 pr-8 py-2 rounded-full text-xs border focus:outline-none transition ${
                  dark
                    ? 'bg-white/[0.04] border-white/12 focus:border-white/35 text-white placeholder:text-zinc-500'
                    : 'bg-black/[0.03] border-black/12 focus:border-black/35 text-black placeholder:text-zinc-400'
                }`}
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Era Quick-Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => setEraFilter('ALL')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-medium border whitespace-nowrap transition ${
                eraFilter === 'ALL'
                  ? dark
                    ? 'bg-white text-black border-white'
                    : 'bg-black text-white border-black'
                  : dark
                    ? 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
                    : 'bg-black/[0.03] border-black/10 text-zinc-600 hover:text-black'
              }`}
            >
              {lang === 'es' ? 'Todas las épocas' : 'All eras'}
            </button>
            {ERAS.filter((e) => courseFilter === 'ALL' || e.course === courseFilter).map((era) => (
              <button
                key={era.id}
                onClick={() => setEraFilter(era.id === eraFilter ? 'ALL' : era.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-medium border whitespace-nowrap transition ${
                  eraFilter === era.id
                    ? dark
                      ? 'bg-white text-black border-white'
                      : 'bg-black text-white border-black'
                    : dark
                      ? 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
                      : 'bg-black/[0.03] border-black/10 text-zinc-600 hover:text-black'
                }`}
              >
                <span className="font-mono opacity-60 mr-1.5">{era.code}</span>
                <span>{t(era.name, lang)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Grouped Sections by Era / Syllabus */}
        <div className="space-y-12 pb-12">
          {visibleEras.map((era) => {
            const worksInEra = filteredWorks.filter((w) => w.eraId === era.id);
            return (
              <section key={era.id} className="space-y-5">
                {/* Section Header */}
                <div
                  className={`flex flex-col md:flex-row md:items-end justify-between gap-3 pb-3 border-b ${
                    dark ? 'border-white/10' : 'border-black/10'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 text-[11px] font-mono uppercase tracking-wider opacity-60">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          dark ? 'bg-white/10 text-white' : 'bg-black/10 text-black'
                        }`}
                      >
                        {era.course}
                      </span>
                      <span>{groupMode === 'syllabus' ? t(era.syllabusRef, lang) : t(era.period, lang)}</span>
                    </div>
                    <h2 className="text-xl lg:text-2xl font-semibold tracking-tight flex items-baseline gap-3">
                      <span className="font-mono text-sm opacity-45">{era.code}</span>
                      <span>{t(era.name, lang)}</span>
                    </h2>
                    <p className={`text-xs ${dark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      {t(era.tagline, lang)}
                    </p>
                  </div>

                  <div
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-mono border self-start md:self-auto ${
                      dark ? 'bg-white/[0.03] border-white/10 text-zinc-300' : 'bg-black/[0.03] border-black/10 text-zinc-700'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5 opacity-65" />
                    <span>{t(era.structuralKey, lang)}</span>
                  </div>
                </div>

                {/* Architectural Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {worksInEra.map((work) => {
                    const is3D = work.hasInteractive3D;
                    const selected = inspectedWork?.id === work.id;
                    return (
                      <article
                        key={work.id}
                        onClick={() => (is3D ? onOpenWork3D(work.id) : setInspectedWork(work))}
                        className={`group cursor-pointer rounded-2xl overflow-hidden border transition-all duration-300 flex flex-col ${
                          is3D
                            ? dark
                              ? 'bg-[#14141A] border-white/40 hover:border-white shadow-[0_0_35px_rgba(255,255,255,0.07)]'
                              : 'bg-white border-black/45 hover:border-black shadow-lg'
                            : selected
                              ? dark
                                ? 'bg-[#15151B] border-white/35'
                                : 'bg-white border-black/35 shadow-md'
                              : dark
                                ? 'bg-[#0E0E12] border-white/10 hover:border-white/25'
                                : 'bg-white border-black/10 hover:border-black/25 shadow-sm'
                        }`}
                      >
                        {/* Image Container */}
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-900">
                          <img
                            src={work.image}
                            alt={t(work.title, lang)}
                            className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                          {/* Top Badges */}
                          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                            <span className="px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-md text-white font-mono text-[10px] tracking-wider border border-white/15">
                              {work.course} · #{work.numberCode}
                            </span>

                            {is3D ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-black text-[10px] font-semibold tracking-wide shadow-md">
                                <Box className="w-3 h-3" />
                                <span>{t(UI_TEXT.prototypeActiveBadge, lang)}</span>
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-zinc-200 text-[10px] font-medium border border-white/15">
                                {t(UI_TEXT.catalogPreviewBadge, lang)}
                              </span>
                            )}
                          </div>

                          {/* Date & Location overlay */}
                          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-zinc-200">
                            <span className="font-mono">{t(work.dateLabel, lang)}</span>
                            <span className="truncate max-w-[58%] opacity-90">{t(work.location, lang)}</span>
                          </div>
                        </div>

                        {/* Card Body */}
                        <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-mono opacity-55 truncate">
                              {t(work.syllabusTopic, lang)}
                            </div>
                            <h3 className="text-base font-semibold tracking-tight leading-snug">
                              {t(work.title, lang)}
                            </h3>
                            <p className={`text-xs font-medium ${dark ? 'text-zinc-300' : 'text-zinc-700'}`}>
                              {t(work.architect, lang)}
                            </p>
                            <p className={`text-xs leading-relaxed line-clamp-2 pt-1 ${dark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                              {t(work.summary, lang)}
                            </p>
                          </div>

                          {/* Card Footer */}
                          <div
                            className={`pt-3 border-t flex items-center justify-between text-[11px] ${
                              dark ? 'border-white/10' : 'border-black/10'
                            }`}
                          >
                            <span className="font-mono opacity-65 truncate max-w-[65%]">
                              {t(work.dimensions, lang)}
                            </span>

                            {is3D ? (
                              <span className="inline-flex items-center gap-1 font-semibold">
                                <span>{lang === 'es' ? 'Estudio 3D' : '3D Studio'}</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </span>
                            ) : (
                              <span className="opacity-65 group-hover:opacity-100 transition">
                                {lang === 'es' ? 'Ver ficha →' : 'Inspect →'}
                              </span>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* Right Slide-Over Archival Sheet Drawer for Non-3D Catalog Works */}
      {inspectedWork && (
        <aside
          className={`w-full max-w-md shrink-0 border-l overflow-y-auto p-6 space-y-5 transition-all ${
            dark ? 'bg-[#0D0D11] border-white/12 text-[#F5F5F7]' : 'bg-white border-black/12 text-[#09090B]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] opacity-55">
                {inspectedWork.course} · #{inspectedWork.numberCode}
              </span>
              <h2 className="text-xl font-semibold tracking-tight">{t(inspectedWork.title, lang)}</h2>
              <p className="text-xs opacity-75">{t(inspectedWork.architect, lang)}</p>
            </div>
            <button
              onClick={() => setInspectedWork(null)}
              className={`p-1.5 rounded-full border transition ${
                dark ? 'border-white/15 hover:bg-white/10' : 'border-black/15 hover:bg-black/10'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-xl overflow-hidden border border-current/10 bg-zinc-900">
            <img
              src={inspectedWork.image}
              alt={t(inspectedWork.title, lang)}
              className="w-full max-h-64 object-contain mx-auto"
            />
          </div>

          {inspectedWork.isMandatoryRecognition && (
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium border ${
                dark ? 'bg-white/[0.06] border-white/15' : 'bg-black/[0.05] border-black/15'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t(UI_TEXT.mandatoryBadge, lang)} · ETSA</span>
            </div>
          )}

          {/* Metadata Table */}
          <div
            className={`rounded-xl border p-4 space-y-2.5 text-xs ${
              dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Calendar className="w-3.5 h-3.5 mt-0.5 opacity-60 shrink-0" />
              <div>
                <span className="opacity-55 block text-[10px] uppercase">{lang === 'es' ? 'Cronología' : 'Chronology'}</span>
                <span className="font-medium">{t(inspectedWork.dateLabel, lang)}</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-3.5 h-3.5 mt-0.5 opacity-60 shrink-0" />
              <div>
                <span className="opacity-55 block text-[10px] uppercase">{lang === 'es' ? 'Ubicación' : 'Location'}</span>
                <span className="font-medium">{t(inspectedWork.location, lang)}</span>
                <span className="block font-mono text-[10px] opacity-55">{inspectedWork.coordinates}</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Ruler className="w-3.5 h-3.5 mt-0.5 opacity-60 shrink-0" />
              <div>
                <span className="opacity-55 block text-[10px] uppercase">{lang === 'es' ? 'Tipología y Cotas' : 'Typology & Dimensions'}</span>
                <span className="font-medium block">{t(inspectedWork.typology, lang)}</span>
                <span className="opacity-80">{t(inspectedWork.dimensions, lang)}</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Layers className="w-3.5 h-3.5 mt-0.5 opacity-60 shrink-0" />
              <div>
                <span className="opacity-55 block text-[10px] uppercase">{lang === 'es' ? 'Materialidad' : 'Materials'}</span>
                <span className="font-medium">{t(inspectedWork.materials, lang)}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-[11px] font-mono uppercase tracking-wider opacity-55">
              {lang === 'es' ? 'Síntesis Arquitectónica' : 'Architectural Synthesis'}
            </h4>
            <p className={`text-xs leading-relaxed ${dark ? 'text-zinc-300' : 'text-zinc-700'}`}>
              {t(inspectedWork.summary, lang)}
            </p>
            <ul className="space-y-1.5 pt-1">
              {inspectedWork.highlights.map((h, idx) => (
                <li key={idx} className="text-xs flex items-start gap-2 opacity-85">
                  <span className="mt-1.5 w-1 h-1 rounded-full bg-current shrink-0" />
                  <span>{t(h, lang)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Link to Le Corbusier Codex if applicable, or link to 3D Pantheon showcase */}
          <div className="pt-2 space-y-2">
            {inspectedWork.architectId === 'le-corbusier' && (
              <button
                onClick={() => onOpenCodex('le-corbusier')}
                className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold transition ${
                  dark ? 'bg-white text-black hover:bg-zinc-200' : 'bg-black text-white hover:bg-zinc-800'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{lang === 'es' ? 'Abrir Monográfico de Le Corbusier en el Códex' : 'Open Le Corbusier Monograph in Codex'}</span>
              </button>
            )}

            <div
              className={`p-3.5 rounded-xl border text-[11px] space-y-2 ${
                dark ? 'bg-white/[0.03] border-white/10 text-zinc-400' : 'bg-black/[0.03] border-black/10 text-zinc-600'
              }`}
            >
              <p>
                {lang === 'es'
                  ? 'Actualmente el Estudio 3D Mini-CAD interactivo multicapa está activo para 7 monumentos: Santa Sofía, Termas de Caracalla, Partenón, Panteón, Coliseo, Domus y Teatro Romano.'
                  : 'Currently the full multi-layer interactive 3D Mini-CAD Studio is active for 7 monuments: Hagia Sophia, Baths of Caracalla, Parthenon, Pantheon, Colosseum, Domus, and Roman Theatre.'}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => onOpenWork3D('santa-sofia')}
                  className="inline-flex items-center gap-1.5 font-semibold text-current underline underline-offset-4"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{lang === 'es' ? '3D · Santa Sofía' : 'Hagia Sophia 3D'}</span>
                </button>
                <button
                  onClick={() => onOpenWork3D('termas')}
                  className="inline-flex items-center gap-1.5 font-semibold text-current underline underline-offset-4"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{lang === 'es' ? '3D · Termas' : 'Thermae 3D'}</span>
                </button>
                <button
                  onClick={() => onOpenWork3D('partenon')}
                  className="inline-flex items-center gap-1.5 font-semibold text-current underline underline-offset-4"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{lang === 'es' ? '3D · Partenón' : 'Parthenon 3D'}</span>
                </button>
                <button
                  onClick={() => onOpenWork3D('teatro')}
                  className="inline-flex items-center gap-1.5 font-semibold text-current underline underline-offset-4"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{lang === 'es' ? '3D · Teatro' : 'Theatre 3D'}</span>
                </button>
                <button
                  onClick={() => onOpenWork3D('domus')}
                  className="inline-flex items-center gap-1.5 font-semibold text-current underline underline-offset-4"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{lang === 'es' ? '3D · Domus' : 'Domus 3D'}</span>
                </button>
                <button
                  onClick={() => onOpenWork3D('coliseo')}
                  className="inline-flex items-center gap-1.5 font-semibold text-current underline underline-offset-4"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{lang === 'es' ? '3D · Coliseo' : 'Colosseum 3D'}</span>
                </button>
                <button
                  onClick={() => onOpenWork3D('panteon')}
                  className="inline-flex items-center gap-1.5 font-semibold text-current underline underline-offset-4"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{lang === 'es' ? '3D · Panteón' : 'Pantheon 3D'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-current/10 space-y-1">
            <span className="text-[10px] font-mono uppercase opacity-45">
              {lang === 'es' ? 'Fuentes verificadas' : 'Verified sources'}
            </span>
            {inspectedWork.sources.map((s, i) => (
              <p key={i} className="text-[11px] opacity-65">
                · {s}
              </p>
            ))}
          </div>
        </aside>
      )}
    </div>
  );
};
