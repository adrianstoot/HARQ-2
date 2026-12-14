import React, { useState } from 'react';
import { ArrowRight, BookOpen, Box, Settings, Volume2, VolumeX } from 'lucide-react';
import { AppScreen, AppSettings } from '@/types/harq';
import { t, UI_TEXT } from '@/data/translations';
import { FlagEN, FlagES } from '@/components/ui/Flags';

interface StartScreenProps {
  settings: AppSettings;
  onStart: () => void;
  onNavigate: (s: AppScreen) => void;
  onOpenWork3D: (workId: string) => void;
  onToggleSound: () => void;
  onSetLang: (lang: 'es' | 'en') => void;
  onOpenSettings: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  settings,
  onStart,
  onNavigate,
  onOpenWork3D,
  onToggleSound,
  onSetLang,
  onOpenSettings,
}) => {
  const { lang, soundEnabled } = settings;
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 14;
    const ny = (e.clientY / window.innerHeight - 0.5) * 10;
    setParallax({ x: -nx, y: -ny });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative flex-1 w-full h-full overflow-hidden bg-[#060608] text-white flex flex-col justify-between"
    >
      {/* Full-Resolution Pure Monochrome Architectural Hero Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="w-full h-full transition-transform duration-700 ease-out"
          style={{
            transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.04)`,
          }}
        >
          <img
            src="assets/hero-harq.jpg"
            alt="HARQ Monumental Architecture"
            className="w-full h-full object-cover object-center animate-hero-drift select-none"
            draggable={false}
          />
        </div>
        {/* Studio chiaroscuro gradients for razor-sharp Apple editorial typography */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#050507]/92 via-[#060608]/62 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/25 to-[#050507]/50" />
      </div>

      {/* Subtle Architectural CAD Crosshair Lines */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.08]">
        <div className="absolute left-12 top-0 bottom-0 w-px bg-white" />
        <div className="absolute right-12 top-0 bottom-0 w-px bg-white" />
        <div className="absolute left-0 right-0 bottom-24 h-px bg-white" />
      </div>

      {/* Top Metadata Strip */}
      <div className="relative z-10 px-10 lg:px-20 pt-8 flex items-center justify-between">
        <div className="flex items-center gap-3 text-[11px] font-mono tracking-[0.24em] text-zinc-400 uppercase">
          <span>ETSA · HARQ I &amp; HARQ II</span>
          <span className="opacity-40">/</span>
          <span>INTERACTIVE ARCHITECTURAL ARCHIVE</span>
        </div>

        {/* Language Flag Selector Pill */}
        <div className="flex items-center gap-1 p-1 rounded-full bg-white/[0.07] border border-white/15 backdrop-blur-xl">
          <button
            onClick={() => onSetLang('es')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition ${
              lang === 'es' ? 'bg-white text-black shadow-sm' : 'text-zinc-300 hover:text-white'
            }`}
          >
            <FlagES />
            <span>ES</span>
          </button>
          <button
            onClick={() => onSetLang('en')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition ${
              lang === 'en' ? 'bg-white text-black shadow-sm' : 'text-zinc-300 hover:text-white'
            }`}
          >
            <FlagEN />
            <span>EN</span>
          </button>
        </div>
      </div>

      {/* Main Editorial Centerpiece */}
      <div className="relative z-10 px-10 lg:px-20 my-auto max-w-4xl space-y-7">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.08] border border-white/15 backdrop-blur-md text-[11px] font-mono tracking-[0.18em] text-zinc-200 uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            <span>{lang === 'es' ? 'Edición Académica Interactiva' : 'Interactive Academic Edition'}</span>
          </div>

          <h1 className="text-6xl sm:text-7xl lg:text-[88px] font-semibold tracking-[-0.04em] leading-none text-white">
            HARQ
          </h1>

          <p className="text-xl sm:text-2xl lg:text-3xl font-light tracking-[-0.015em] text-zinc-200 max-w-2xl leading-snug">
            {t(UI_TEXT.heroHeadline, lang)}
          </p>
        </div>

        <p className="text-sm sm:text-base text-zinc-400 max-w-xl leading-relaxed font-normal">
          {t(UI_TEXT.heroDescription, lang)}
        </p>

        {/* Primary Action Row: START + Direct Shortcuts + Settings + Sound */}
        <div className="flex flex-wrap items-center gap-3.5 pt-2">
          <button
            onClick={onStart}
            className="group inline-flex items-center gap-3 px-8 py-4 rounded-full bg-white text-black text-sm font-semibold tracking-wide hover:bg-zinc-200 active:scale-[0.99] transition-all shadow-[0_0_40px_rgba(255,255,255,0.18)]"
          >
            <span>{t(UI_TEXT.startButton, lang)}</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>

          <button
            onClick={() => onOpenWork3D('santa-sofia')}
            className="inline-flex items-center gap-2.5 px-5 py-4 rounded-full bg-white/[0.11] hover:bg-white/[0.18] text-white text-xs font-medium border border-white/25 backdrop-blur-xl transition"
          >
            <Box className="w-4 h-4 opacity-90" />
            <span>{lang === 'es' ? 'Estudio 3D · Santa Sofía' : '3D Studio · Hagia Sophia'}</span>
          </button>

          <button
            onClick={() => onOpenWork3D('termas')}
            className="inline-flex items-center gap-2 px-4 py-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-medium border border-white/15 backdrop-blur-xl transition"
          >
            <Box className="w-4 h-4 opacity-85" />
            <span>{lang === 'es' ? 'Termas 3D' : 'Thermae 3D'}</span>
          </button>

          <button
            onClick={() => onOpenWork3D('partenon')}
            className="inline-flex items-center gap-2 px-4 py-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-medium border border-white/15 backdrop-blur-xl transition"
          >
            <Box className="w-4 h-4 opacity-85" />
            <span>{lang === 'es' ? 'Partenón 3D' : 'Parthenon 3D'}</span>
          </button>

          <button
            onClick={() => onOpenWork3D('teatro')}
            className="inline-flex items-center gap-2 px-4 py-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-medium border border-white/15 backdrop-blur-xl transition"
          >
            <Box className="w-4 h-4 opacity-85" />
            <span>{lang === 'es' ? 'Teatro 3D' : 'Theatre 3D'}</span>
          </button>

          <button
            onClick={() => onOpenWork3D('domus')}
            className="inline-flex items-center gap-2 px-4 py-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-medium border border-white/15 backdrop-blur-xl transition"
          >
            <Box className="w-4 h-4 opacity-85" />
            <span>Domus 3D</span>
          </button>

          <button
            onClick={() => onOpenWork3D('coliseo')}
            className="inline-flex items-center gap-2 px-4 py-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-medium border border-white/15 backdrop-blur-xl transition"
          >
            <Box className="w-4 h-4 opacity-85" />
            <span>{lang === 'es' ? 'Coliseo 3D' : 'Colosseum 3D'}</span>
          </button>

          <button
            onClick={() => onOpenWork3D('panteon')}
            className="inline-flex items-center gap-2 px-4 py-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-medium border border-white/15 backdrop-blur-xl transition"
          >
            <Box className="w-4 h-4 opacity-85" />
            <span>{lang === 'es' ? 'Panteón 3D' : 'Pantheon 3D'}</span>
          </button>

          <button
            onClick={() => onOpenWork3D('villa-savoye')}
            className="inline-flex items-center gap-2 px-4 py-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-medium border border-white/15 backdrop-blur-xl transition"
          >
            <Box className="w-4 h-4 opacity-85" />
            <span>Villa Savoye 3D</span>
          </button>

          <button
            onClick={() => onNavigate('codex')}
            className="inline-flex items-center gap-2.5 px-5 py-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-medium border border-white/15 backdrop-blur-xl transition"
          >
            <BookOpen className="w-4 h-4 opacity-85" />
            <span>{lang === 'es' ? 'Códex · Le Corbusier' : 'Codex · Le Corbusier'}</span>
          </button>
        </div>
      </div>

      {/* Bottom Dock: Ambient Sound + Configuration + Architectural Caption */}
      <div className="relative z-10 px-10 lg:px-20 pb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSound}
            className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full text-xs font-medium border backdrop-blur-xl transition ${
              soundEnabled
                ? 'bg-white text-black border-white'
                : 'bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 border-white/15'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-75" />}
            <span>{soundEnabled ? t(UI_TEXT.soundOn, lang) : t(UI_TEXT.soundOff, lang)}</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 border border-white/15 backdrop-blur-xl transition"
          >
            <Settings className="w-3.5 h-3.5 opacity-80" />
            <span>{t(UI_TEXT.settingsButton, lang)}</span>
          </button>
        </div>

        <div className="text-right font-mono text-[11px] text-zinc-400 tracking-wider">
          <span className="text-zinc-200">PANTHEON · ROMA</span> · Ø 43,30 M · OPUS CAEMENTICIUM · c. 118–125 AD
        </div>
      </div>
    </div>
  );
};
