import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Box, Compass, Layers, MapPin, Maximize2, Ruler, X } from 'lucide-react';
import type { AppSettings, Language } from '@/types/harq';
import { CODEX_DIRECTORY, LE_CORBUSIER_PROFILE, type CodexDirectoryItem } from '@/data/codex';
import { WORKS } from '@/data/catalog';
import { t } from '@/data/translations';
import './codex.css';

interface CodexScreenProps {
  settings: AppSettings;
  onOpenWork3D?: (id: string) => void;
}

type Zoom = { src: string; title: string };

// The first field is a catalogue link. It does not imply authorship.
const entries: Record<string, [string, string, string]> = {
  'ictino-calicrates': ['partenon',
    'Ictino y Calícrates proyectaron el Partenón en la Acrópolis de Atenas. En el exterior combinaron el orden dórico de la columnata con un friso jónico continuo sobre los muros de la sala.',
    'Iktinos and Kallikrates designed the Parthenon on the Athenian Acropolis. They paired a Doric colonnade with a continuous Ionic frieze above the walls of the inner chamber.'],
  'apolodoro-damasco': ['panteon',
    'Las fuentes antiguas vinculan a Apolodoro con el Foro de Trajano y su Basílica Ulpia. Su experiencia en las obras imperiales de Roma ha llevado a proponer su intervención en el Panteón. La autoría sigue abierta.',
    'Ancient sources connect Apollodorus to Trajan’s Forum and its Basilica Ulpia. His work on imperial projects in Rome has led scholars to suggest a role in the Pantheon. Its designer remains unknown.'],
  brunelleschi: ['santa-maria-fiore',
    'En Florencia, Brunelleschi resolvió cómo cubrir el gran espacio octogonal del crucero de la catedral. Dos hojas de fábrica unidas por nervios dejan entre ellas un paso que permite ascender hasta la linterna.',
    'In Florence, Brunelleschi had to span the cathedral’s vast octagonal crossing. Two masonry shells linked by ribs leave a passage that climbs to the lantern.'],
  bramante: ['tempietto',
    'Bramante recuperó en Roma el templo circular antiguo para señalar un lugar de memoria cristiana. La columnata y la capilla comparten un centro al que también apunta el eje de la cúpula.',
    'In Rome, Bramante adapted the ancient round temple to mark a Christian memorial site. The colonnade and chapel share a centre on the vertical axis of the dome.'],
  'miguel-angel': ['capitolio',
    'Escultor, pintor y arquitecto, Miguel Ángel reorganizó el Capitolio romano a partir de edificios existentes. Los nuevos frentes de los palacios reúnen la plaza en torno a la estatua ecuestre de Marco Aurelio.',
    'A sculptor, painter and architect, Michelangelo reshaped Rome’s Capitoline Hill around existing buildings. The new palace fronts draw the square together around the equestrian statue of Marcus Aurelius.'],
  palladio: ['villa-rotonda',
    'Palladio estudió los edificios de la Roma antigua y publicó Los cuatro libros de la arquitectura. En las villas del Véneto hizo del pórtico de templo una transición entre la casa y el paisaje.',
    'Palladio studied ancient Rome and published The Four Books of Architecture. In his villas in the Veneto, he adapted the temple porch to connect the house to its landscape.'],
  borromini: ['san-carlo',
    'En una parcela pequeña de Roma, Borromini hizo que los muros de San Carlo se curvaran entre las columnas. La cornisa sigue esas curvas y hace legible la forma de la iglesia desde abajo.',
    'On a small site in Rome, Borromini curved the walls of San Carlo between the columns. The cornice follows their bends and reveals the shape of the church from below.'],
  wright: ['casa-cascada',
    'Wright buscó una continuidad entre vivienda y paisaje. En la casa Kaufmann, las terrazas siguen las líneas de las rocas y una escalera baja desde la sala hasta el agua.',
    'Wright sought continuity between house and landscape. At the Kaufmann house, terraces follow the lines of the rocks and steps lead from the living room down to the water.'],
  mies: ['pabellon-barcelona',
    'En Barcelona, Mies van der Rohe y Lilly Reich combinaron piedra pulida, vidrio y acero. La cubierta se apoya en pilares delgados, lo que deja libertad para colocar los muros y dirigir el recorrido.',
    'In Barcelona, Mies van der Rohe and Lilly Reich combined polished stone, glass and steel. Slender columns carry the roof, freeing the walls to guide movement through the pavilion.'],
  aalto: ['villa-mairea',
    'En Finlandia, Alvar y Aino Aalto llevaron al interior de Villa Mairea el ritmo irregular de los árboles. Los soportes cambian de textura y de agrupación al pasar de la entrada a la sala.',
    'In Finland, Alvar and Aino Aalto brought the irregular spacing of trees into Villa Mairea. Supports change in texture and grouping between the entrance and the living room.'],
};

function authorName(author: CodexDirectoryItem, lang: Language) {
  if (lang === 'es') return author.name.replace(' & ', ' y ');
  return ({
    'ictino-calicrates': 'Iktinos and Kallikrates',
    'apolodoro-damasco': 'Apollodorus of Damascus',
    'miguel-angel': 'Michelangelo Buonarroti',
  } as Record<string, string>)[author.id] ?? author.name;
}

function years(author: CodexDirectoryItem, lang: Language) {
  if (lang === 'en') {
    if (author.id === 'ictino-calicrates') return '5th century BC';
    if (author.id === 'apolodoro-damasco') return 'c. AD 50 – 130';
  }
  return author.lifespan;
}

function PhotoDialog({ image, close, lang }: { image: Zoom; close: () => void; lang: Language }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog className="cdx-dialog" ref={dialog} onCancel={close} aria-label={image.title}
      onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <header>
        {image.title}
        <button type="button" onClick={close} aria-label={lang === 'es' ? 'Cerrar imagen' : 'Close image'}><X size={20} /></button>
      </header>
      <img src={image.src} alt={image.title} />
    </dialog>
  );
}

function AuthorSheet({ author, lang, zoom, open }: {
  author: CodexDirectoryItem; lang: Language; zoom: (image: Zoom) => void; open?: (id: string) => void;
}) {
  const es = lang === 'es';
  const [id, spanish, english] = entries[author.id];
  const work = WORKS.find(item => item.id === id)!;
  const title = t(work.title, lang);
  const related = author.id === 'apolodoro-damasco';
  const photos = [work.image, ...work.secondaryImages ?? []];
  const facts = [
    [es ? 'Lugar' : 'Location', t(work.location, lang)],
    [es ? 'Tipo' : 'Type', t(work.typology, lang)],
    [es ? 'Medidas y forma' : 'Size and form', t(work.dimensions, lang)],
    [es ? 'Materiales' : 'Materials', t(work.materials, lang)],
  ];

  return (
    <article className="cdx-sheet">
      <header>
        <div className="cdx-label">{author.course} · {t(author.eraLabel, lang)} · {years(author, lang)}</div>
        <h1>{authorName(author, lang)}</h1>
        <p>{es ? spanish : english}</p>
        <div className="cdx-key">{es ? 'Obras de referencia' : 'Selected works'} &nbsp; / &nbsp; {t(author.keyWork, lang)}</div>
      </header>
      <section className="cdx-work">
        <figure>
          {photos.map((src,i) => (
            <button type="button" key={src} onClick={() => zoom({src,title})}
              aria-label={`${es ? 'Ampliar' : 'Enlarge'} · ${title} · ${i+1}`}>
              <img src={src} alt={title} loading={i === 0 ? 'eager' : 'lazy'} />
              <Maximize2 size={16} aria-hidden />
            </button>
          ))}
        </figure>
        <div>
          <div className="cdx-label">{work.numberCode} · {t(work.dateLabel, lang)}</div>
          <h2>{title}</h2>
          <div className="cdx-author">
            <strong>{related ? (es ? 'Atribución sin confirmar' : 'Unconfirmed attribution')
              : (es ? 'Autoría documentada' : 'Documented authorship')}</strong>
            <span>{t(work.architect, lang)}</span>
          </div>
          <dl>{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          {open && <button className="cdx-action" onClick={() => open(id)}>
            <Box size={16} />{es ? 'Ver obra en 3D' : 'View in 3D'}<ArrowUpRight size={16} />
          </button>}
        </div>
      </section>
      <section className="cdx-refs">
        <h2>{es ? 'Fuentes' : 'Sources'}</h2>
        {related && <div>
          <a target="_blank" rel="noreferrer" href="https://www.mercatiditraiano.it/en/sede/area_archeologica/foro_di_traiano">
            Mercati di Traiano · {es ? 'Foro de Trajano' : 'Forum of Trajan'} ↗
          </a>
          <a target="_blank" rel="noreferrer" href="https://smarthistory.org/the-pantheon/">
            Smarthistory · {es ? 'Autoría del Panteón' : 'Attribution of the Pantheon'} ↗
          </a>
        </div>}
        {work.sources.map(source => <p key={source}>{source}</p>)}
      </section>
    </article>
  );
}

export const CodexScreen: React.FC<CodexScreenProps> = ({ settings, onOpenWork3D }) => {
  const { lang, theme } = settings;
  const dark = theme === 'dark';
  const es = lang === 'es';
  const [author, setAuthor] = useState(CODEX_DIRECTORY[0]);
  const [activeDomIno, setActiveDomIno] = useState<'footings' | 'columns' | 'slabs' | 'stairs'>('slabs');
  const [activePoint, setActivePoint] = useState<'pilotis' | 'roof' | 'plan' | 'window' | 'facade'>('pilotis');
  const [zoomImg, setZoomImg] = useState<Zoom | null>(null);
  const profile = LE_CORBUSIER_PROFILE;
  const selectedDomInoObj = profile.domInoElements.find((d) => d.id === activeDomIno)!;
  const selectedPointObj = profile.fivePoints.find((p) => p.zoneId === activePoint)!;
  const directory = es ? 'Autores' : 'Architects';
  return (
    <div className="cdx" data-theme={theme}>
      <aside className="cdx-directory">
        <header><span className="cdx-label">{es ? 'Códex' : 'Codex'} / {CODEX_DIRECTORY.length}</span><h2>{directory}</h2></header>
        <select aria-label={directory} value={author.id}
          onChange={e => setAuthor(CODEX_DIRECTORY.find(a => a.id === e.target.value)!)}>
          {CODEX_DIRECTORY.map(item => <option key={item.id} value={item.id}>{authorName(item,lang)}</option>)}
        </select>
        <nav aria-label={directory}>
          {CODEX_DIRECTORY.map((item, i) => (
            <button key={item.id} type="button" aria-current={item.id === author.id ? 'true' : undefined}
              onClick={() => setAuthor(item)}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              <span>{authorName(item,lang)}<small>{t(item.eraLabel,lang)}</small></span>
            </button>
          ))}
        </nav>
      </aside>

      {author.id !== profile.id ? (
        <main key={author.id} className="cdx-read">
          <AuthorSheet author={author} lang={lang} open={onOpenWork3D} zoom={setZoomImg} />
        </main>
      ) : (
      <main className="cdx-read cdx-le space-y-12">
        {/* 1. Architect Hero Dossier */}
        <section className="flex flex-col lg:flex-row gap-8 items-start pb-8 border-b border-current/10">
          <div className="w-full sm:w-64 lg:w-72 shrink-0 space-y-3">
            <button type="button" className="w-full aspect-square overflow-hidden border border-current/15 bg-zinc-900 cursor-zoom-in"
              onClick={() => setZoomImg({src:profile.portrait,title:profile.name})}>
              <img
                src={profile.portrait}
                alt={profile.name}
                className="w-full h-full object-cover grayscale contrast-110"
              />
            </button>
            <div
              className={`p-3.5 rounded-xl border text-[11px] space-y-1.5 font-mono ${
                dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.025] border-black/10'
              }`}
            >
              <div>
                <span className="opacity-50 block text-[9.5px]">{es ? 'NOMBRE DE NACIMIENTO' : 'BIRTH NAME'}</span>
                <span>{profile.legalName}</span>
              </div>
              <div>
                <span className="opacity-50 block text-[9.5px]">{lang === 'es' ? 'CRONOLOGÍA' : 'LIFESPAN'}</span>
                <span>{profile.lifespan}</span>
              </div>
              <div>
                <span className="opacity-50 block text-[9.5px]">{lang === 'es' ? 'ORIGEN' : 'ORIGIN'}</span>
                <span>{t(profile.birthPlace, lang)}</span>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-5">
            <div className="space-y-2">
              <span className="cdx-label">{author.course} · {t(author.eraLabel,lang)} · {author.lifespan}</span>
              <h1 className="text-4xl lg:text-5xl font-semibold tracking-[-0.035em]">{profile.name}</h1>
            </div>

            <blockquote
              className={`p-5 rounded-2xl border-l-2 ${
                dark ? 'bg-white/[0.03] border-white text-zinc-200' : 'bg-black/[0.03] border-black text-zinc-800'
              }`}
            >
              <p className="text-base lg:text-lg font-light italic leading-relaxed">{t(profile.quote, lang)}</p>
              <footer className="text-[11px] font-mono opacity-55 mt-2">— {profile.quoteSource}</footer>
            </blockquote>

            <p className={`text-sm leading-relaxed ${dark ? 'text-zinc-300' : 'text-zinc-700'}`}>
              {t(profile.overview, lang)}
            </p>
            <div className="cdx-key">
              <strong>{es ? 'Autoría documentada' : 'Documented authorship'}</strong>
              {' · Villa Savoye · '}{es ? 'Le Corbusier y Pierre Jeanneret' : 'Le Corbusier and Pierre Jeanneret'}
            </div>
            {onOpenWork3D && <button className="cdx-action" onClick={() => onOpenWork3D('villa-savoye')}>
              <Box size={16} />{es ? 'Ver Villa Savoye en 3D' : 'View Villa Savoye in 3D'}<ArrowUpRight size={16} />
            </button>}

            {/* Chronological Trajectory Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {profile.chronology.map((c, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border space-y-1 ${
                    dark ? 'bg-white/[0.025] border-white/10' : 'bg-black/[0.02] border-black/10'
                  }`}
                >
                  <span className="font-mono text-[11px] opacity-55">{c.years}</span>
                  <h3 className="text-xs font-semibold">{t(c.stage, lang)}</h3>
                  <p className="text-[11.5px] leading-relaxed opacity-80">{t(c.detail, lang)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. INTERACTIVE ARCHITECTURAL SCHEMES (DOM-INO + FIVE POINTS) */}
        <section className="space-y-6">
          <div className="space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] opacity-55">
              {lang === 'es' ? 'ESQUEMAS INTERACTIVOS DE CÁTEDRA' : 'INTERACTIVE TECTONIC DIAGRAMS'}
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">
              {lang === 'es'
                ? 'Principios Estructurales y Espaciales'
                : 'Structural & Spatial Principles'}
            </h2>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* SCHEME A: SISTEMA DOM-INO (1914) INTERACTIVE AXONOMETRIC SVG */}
            <div
              className={`rounded-2xl border p-6 space-y-5 flex flex-col justify-between ${
                dark ? 'bg-[#0F0F14] border-white/12' : 'bg-white border-black/12 shadow-sm'
              }`}
            >
              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-wider opacity-55">
                  {es ? 'Esquema 01 · Estructura de hormigón' : 'Diagram 01 · Concrete frame'} · 1914
                </span>
                <h3 className="text-lg font-semibold">
                  {lang === 'es' ? 'Sistema Dom-Ino (Esqueleto Independiente)' : 'Dom-Ino System (Independent Frame)'}
                </h3>
                <p className="text-xs opacity-70">
                  {lang === 'es'
                    ? 'Haz clic sobre cada componente del esquema axonométrico para analizar su función.'
                    : 'Click any component in the axonometric diagram to inspect its structural role.'}
                </p>
              </div>

              {/* Interactive SVG Axonometric Diagram of Maison Dom-Ino */}
              <div
                className={`rounded-xl border p-4 flex items-center justify-center ${
                  dark ? 'bg-black/40 border-white/10' : 'bg-zinc-50 border-black/10'
                }`}
              >
                <svg viewBox="0 0 460 250" className="w-full max-w-md h-auto select-none">
                  {/* Pedestal Footings */}
                  <g
                    onClick={() => setActiveDomIno('footings')}
                    className="cursor-pointer transition-opacity"
                    opacity={activeDomIno === 'footings' ? 1 : 0.48}
                  >
                    {[
                      [85, 212],
                      [195, 224],
                      [305, 236],
                      [145, 184],
                      [255, 196],
                      [365, 208],
                    ].map(([cx, cy], i) => (
                      <rect
                        key={i}
                        x={cx - 11}
                        y={cy - 5}
                        width={22}
                        height={11}
                        rx={1.5}
                        fill={activeDomIno === 'footings' ? (dark ? '#FFFFFF' : '#09090B') : 'none'}
                        stroke={dark ? '#E4E4E7' : '#18181B'}
                        strokeWidth={1.8}
                      />
                    ))}
                  </g>

                  {/* 3 Flat Slabs (Losas planas en voladizo) */}
                  <g
                    onClick={() => setActiveDomIno('slabs')}
                    className="cursor-pointer"
                    opacity={activeDomIno === 'slabs' ? 1 : 0.55}
                  >
                    {[198, 134, 70].map((baseY, idx) => (
                      <polygon
                        key={idx}
                        points={`58,${baseY} 325,${baseY + 28} 398,${baseY - 6} 131,${baseY - 34}`}
                        fill={
                          activeDomIno === 'slabs'
                            ? dark
                              ? 'rgba(255,255,255,0.22)'
                              : 'rgba(9,9,11,0.16)'
                            : dark
                              ? 'rgba(255,255,255,0.06)'
                              : 'rgba(9,9,11,0.05)'
                        }
                        stroke={dark ? '#F4F4F5' : '#09090B'}
                        strokeWidth={activeDomIno === 'slabs' ? 2.2 : 1.3}
                      />
                    ))}
                  </g>

                  {/* 6 Slender Recessed Columns (Pilotis) */}
                  <g
                    onClick={() => setActiveDomIno('columns')}
                    className="cursor-pointer"
                    opacity={activeDomIno === 'columns' ? 1 : 0.52}
                  >
                    {[
                      [85, 206, 78],
                      [195, 218, 90],
                      [305, 230, 102],
                      [145, 178, 50],
                      [255, 190, 62],
                      [365, 202, 74],
                    ].map(([x, yBot, yTop], i) => (
                      <line
                        key={i}
                        x1={x}
                        y1={yBot}
                        x2={x}
                        y2={yTop}
                        stroke={dark ? '#FFFFFF' : '#09090B'}
                        strokeWidth={activeDomIno === 'columns' ? 5 : 3}
                        strokeLinecap="square"
                      />
                    ))}
                  </g>

                  {/* Cantilevered Independent Staircase */}
                  <g
                    onClick={() => setActiveDomIno('stairs')}
                    className="cursor-pointer"
                    opacity={activeDomIno === 'stairs' ? 1 : 0.55}
                  >
                    <polyline
                      points="326,216 355,184 378,187 346,152"
                      fill="none"
                      stroke={dark ? '#FFFFFF' : '#09090B'}
                      strokeWidth={activeDomIno === 'stairs' ? 3.5 : 2}
                    />
                    <polyline
                      points="326,152 355,120 378,123 346,88"
                      fill="none"
                      stroke={dark ? '#FFFFFF' : '#09090B'}
                      strokeWidth={activeDomIno === 'stairs' ? 3.5 : 2}
                    />
                  </g>
                </svg>
              </div>

              {/* Selector Pills + Explanation */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {profile.domInoElements.map((el) => (
                    <button
                      key={el.id}
                      onClick={() => setActiveDomIno(el.id)}
                      className={`px-2.5 py-2 rounded-lg text-[11px] font-medium border text-left transition ${
                        activeDomIno === el.id
                          ? dark
                            ? 'bg-white text-black border-white'
                            : 'bg-black text-white border-black'
                          : dark
                            ? 'bg-white/[0.03] border-white/10 text-zinc-300'
                            : 'bg-black/[0.03] border-black/10 text-zinc-700'
                      }`}
                    >
                      {t(el.title, lang)}
                    </button>
                  ))}
                </div>

                <div
                  className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                    dark ? 'bg-white/[0.03] border-white/10 text-zinc-200' : 'bg-black/[0.03] border-black/10 text-zinc-800'
                  }`}
                >
                  <strong className="block mb-1">{t(selectedDomInoObj.title, lang)}</strong>
                  {t(selectedDomInoObj.detail, lang)}
                </div>
              </div>
            </div>

            {/* SCHEME B: LOS CINCO PUNTOS DE UNA NUEVA ARQUITECTURA (VILLA SAVOYE SECTION) */}
            <div
              className={`rounded-2xl border p-6 space-y-5 flex flex-col justify-between ${
                dark ? 'bg-[#0F0F14] border-white/12' : 'bg-white border-black/12 shadow-sm'
              }`}
            >
              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-wider opacity-55">
                  {es ? 'Esquema 02 · Villa Savoye' : 'Diagram 02 · Villa Savoye'} · 1926 – 1931
                </span>
                <h3 className="text-lg font-semibold">
                  {lang === 'es'
                    ? 'Los Cinco Puntos de una Nueva Arquitectura'
                    : 'The Five Points of a New Architecture'}
                </h3>
                <p className="text-xs opacity-70">
                  {lang === 'es'
                    ? 'Selecciona cualquiera de los 5 puntos sobre la sección esquemática de Villa Savoye.'
                    : 'Select any of the 5 points on the schematic cross-section of Villa Savoye.'}
                </p>
              </div>

              {/* Interactive SVG Diagram of Villa Savoye's 5 Points */}
              <div
                className={`rounded-xl border p-4 flex items-center justify-center ${
                  dark ? 'bg-black/40 border-white/10' : 'bg-zinc-50 border-black/10'
                }`}
              >
                <svg viewBox="0 0 460 250" className="w-full max-w-md h-auto select-none">
                  {/* Ground Line */}
                  <line
                    x1="30"
                    y1="215"
                    x2="430"
                    y2="215"
                    stroke={dark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)'}
                    strokeWidth="1.5"
                  />

                  {/* 2. Roof Garden / Solarium curved windbreak */}
                  <g
                    onClick={() => setActivePoint('roof')}
                    className="cursor-pointer"
                    opacity={activePoint === 'roof' ? 1 : 0.48}
                  >
                    <path
                      d="M 185,88 L 185,54 Q 230,38 270,56 L 270,88 Z"
                      fill={
                        activePoint === 'roof'
                          ? dark
                            ? 'rgba(255,255,255,0.26)'
                            : 'rgba(0,0,0,0.2)'
                          : 'none'
                      }
                      stroke={dark ? '#FFFFFF' : '#09090B'}
                      strokeWidth={activePoint === 'roof' ? 2.4 : 1.5}
                    />
                    <line
                      x1="82"
                      y1="88"
                      x2="378"
                      y2="88"
                      stroke={dark ? '#FFFFFF' : '#09090B'}
                      strokeWidth={activePoint === 'roof' ? 4 : 2}
                    />
                  </g>

                  {/* 5. Free Facade Envelope Box (cantilevered beyond inner columns) */}
                  <g
                    onClick={() => setActivePoint('facade')}
                    className="cursor-pointer"
                    opacity={activePoint === 'facade' ? 1 : 0.55}
                  >
                    <rect
                      x="78"
                      y="90"
                      width="304"
                      height="68"
                      fill={
                        activePoint === 'facade'
                          ? dark
                            ? 'rgba(255,255,255,0.16)'
                            : 'rgba(0,0,0,0.11)'
                          : 'none'
                      }
                      stroke={dark ? '#FFFFFF' : '#09090B'}
                      strokeWidth={activePoint === 'facade' ? 2.6 : 1.5}
                    />
                  </g>

                  {/* 4. Fenêtre en longueur (Continuous Horizontal Ribbon Window) */}
                  <g
                    onClick={() => setActivePoint('window')}
                    className="cursor-pointer"
                    opacity={activePoint === 'window' ? 1 : 0.55}
                  >
                    <rect
                      x="84"
                      y="113"
                      width="292"
                      height="20"
                      fill={
                        activePoint === 'window'
                          ? dark
                            ? '#FFFFFF'
                            : '#09090B'
                          : dark
                            ? 'rgba(255,255,255,0.12)'
                            : 'rgba(0,0,0,0.08)'
                      }
                      stroke={dark ? '#FFFFFF' : '#09090B'}
                      strokeWidth="1.6"
                    />
                  </g>

                  {/* 3. Free Plan & Central Promenade Ramp */}
                  <g
                    onClick={() => setActivePoint('plan')}
                    className="cursor-pointer"
                    opacity={activePoint === 'plan' ? 1 : 0.48}
                  >
                    <line
                      x1="195"
                      y1="214"
                      x2="265"
                      y2="158"
                      stroke={dark ? '#FFFFFF' : '#09090B'}
                      strokeWidth={activePoint === 'plan' ? 3.4 : 1.8}
                      strokeDasharray={activePoint === 'plan' ? 'none' : '4 3'}
                    />
                    <line
                      x1="265"
                      y1="158"
                      x2="200"
                      y2="90"
                      stroke={dark ? '#FFFFFF' : '#09090B'}
                      strokeWidth={activePoint === 'plan' ? 3.4 : 1.8}
                    />
                  </g>

                  {/* 1. Pilotis Grid */}
                  <g
                    onClick={() => setActivePoint('pilotis')}
                    className="cursor-pointer"
                    opacity={activePoint === 'pilotis' ? 1 : 0.55}
                  >
                    {[102, 166, 230, 294, 358].map((x, idx) => (
                      <line
                        key={idx}
                        x1={x}
                        y1="215"
                        x2={x}
                        y2="158"
                        stroke={dark ? '#FFFFFF' : '#09090B'}
                        strokeWidth={activePoint === 'pilotis' ? 5 : 2.8}
                      />
                    ))}
                  </g>
                </svg>
              </div>

              {/* 5 Points Selector Buttons + Description */}
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {profile.fivePoints.map((pt) => (
                    <button
                      key={pt.zoneId}
                      onClick={() => setActivePoint(pt.zoneId)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition ${
                        activePoint === pt.zoneId
                          ? dark
                            ? 'bg-white text-black border-white'
                            : 'bg-black text-white border-black'
                          : dark
                            ? 'bg-white/[0.03] border-white/10 text-zinc-300'
                            : 'bg-black/[0.03] border-black/10 text-zinc-700'
                      }`}
                    >
                      <span className="font-mono text-[10px] opacity-65 mr-1">{pt.number}</span>
                      <span>{t(pt.title, lang)}</span>
                    </button>
                  ))}
                </div>

                <div
                  className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                    dark ? 'bg-white/[0.03] border-white/10 text-zinc-200' : 'bg-black/[0.03] border-black/10 text-zinc-800'
                  }`}
                >
                  <strong className="block mb-1">
                    {selectedPointObj.number} · {t(selectedPointObj.title, lang)}
                  </strong>
                  {t(selectedPointObj.description, lang)}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. CANONICAL WORKS GALLERY (OBRAS DE OBLIGADO RECONOCIMIENTO · HARQ 2) */}
        <section className="space-y-6">
          <div className="space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] opacity-55">
              {es ? 'HARQ 2 · Tema 9 · Obras de reconocimiento' : 'HARQ 2 · Unit 9 · Works to recognise'}
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">
              {lang === 'es'
                ? 'Obras Clave, Planimetría y Croquis Originales'
                : 'Key Works, Planimetry & Original Sketches'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {profile.canonicalWorks.map((work) => (
              <article
                key={work.id}
                className={`rounded-2xl border overflow-hidden flex flex-col ${
                  dark ? 'bg-[#0F0F14] border-white/12' : 'bg-white border-black/12 shadow-sm'
                }`}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-current/10">
                  <button type="button"
                    onClick={() => setZoomImg({ src: work.image, title: t(work.title, lang) })}
                    className="relative aspect-[4/3] bg-zinc-900 cursor-pointer group overflow-hidden"
                  >
                    <img
                      src={work.image}
                      alt={t(work.title, lang)}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute bottom-2 right-2 p-1.5 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition">
                      <Maximize2 className="w-3 h-3" />
                    </span>
                  </button>

                  {work.secondaryImage ? (
                    <button type="button"
                      onClick={() =>
                        setZoomImg({
                          src: work.secondaryImage!,
                          title: t(work.title, lang),
                        })
                      }
                      className="relative aspect-[4/3] bg-white cursor-pointer group overflow-hidden p-2 flex items-center justify-center"
                    >
                      <img
                        src={work.secondaryImage}
                        alt={t(work.title, lang)}
                        className="max-h-full max-w-full object-contain transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute bottom-2 right-2 p-1.5 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition">
                        <Maximize2 className="w-3 h-3" />
                      </span>
                    </button>
                  ) : (
                    <div
                      className={`aspect-[4/3] p-5 flex flex-col justify-between text-xs ${
                        dark ? 'bg-[#131319]' : 'bg-zinc-50'
                      }`}
                    >
                      <span className="font-mono text-[10px] uppercase opacity-50">{es ? 'Ficha técnica' : 'Work details'}</span>
                      <div className="space-y-2">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 mt-0.5 opacity-60 shrink-0" />
                          <span>{t(work.location, lang)}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <Ruler className="w-3.5 h-3.5 mt-0.5 opacity-60 shrink-0" />
                          <span>{work.dimensions}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <Layers className="w-3.5 h-3.5 mt-0.5 opacity-60 shrink-0" />
                          <span>{t(work.tectonicKey, lang)}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono opacity-60">
                      <span>{work.year}</span>
                      <span>{t(work.location, lang)}</span>
                    </div>
                    <h3 className="text-base font-semibold tracking-tight">{t(work.title, lang)}</h3>
                    <p className={`text-xs leading-relaxed ${dark ? 'text-zinc-300' : 'text-zinc-700'}`}>
                      {t(work.summary, lang)}
                    </p>
                  </div>

                  <div
                    className={`pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono ${
                      dark ? 'border-white/10 text-zinc-400' : 'border-black/10 text-zinc-600'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Compass className="w-3 h-3" />
                      <span>{t(work.tectonicKey, lang)}</span>
                    </span>
                    <span className="opacity-75">{work.dimensions}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 4. BIBLIOGRAPHY */}
        <section
          className={`p-6 rounded-2xl border space-y-2 text-xs mb-8 ${
            dark ? 'bg-white/[0.025] border-white/10 text-zinc-400' : 'bg-black/[0.02] border-black/10 text-zinc-600'
          }`}
        >
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] opacity-70">
            {lang === 'es' ? 'Fuentes Académicas Verificadas' : 'Verified Academic Sources'}
          </div>
          {profile.bibliography.map((b, i) => (
            <p key={i}>· {b}</p>
          ))}
        </section>
      </main>

      )}
      {zoomImg && <PhotoDialog image={zoomImg} close={() => setZoomImg(null)} lang={lang} />}
    </div>
  );
};
