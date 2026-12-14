import React from 'react';
import {
  BookOpen,
  Box,
  Compass,
  Home,
  Maximize2,
  Minus,
  Moon,
  Settings,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AppScreen, AppSettings } from '@/types/harq';
import { t, UI_TEXT } from '@/data/translations';
import { FlagEN, FlagES } from '@/components/ui/Flags';

interface TitleBarProps {
  screen: AppScreen;
  onNavigate: (s: AppScreen) => void;
  settings: AppSettings;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  screen,
  onNavigate,
  settings,
  onToggleLang,
  onToggleTheme,
  onToggleSound,
  onOpenSettings,
}) => {
  const { lang, theme, soundEnabled } = settings;
  const isStart = screen === 'start';
  const isDesktop = typeof window !== 'undefined' && Boolean(window.harqDesktop?.isDesktop);

  const navItems: { id: AppScreen; label: string; icon: React.ReactNode }[] = [
    { id: 'start', label: t(UI_TEXT.navStart, lang), icon: <Home className="w-3.5 h-3.5" /> },
    { id: 'catalog', label: t(UI_TEXT.navCatalog, lang), icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'work3d', label: t(UI_TEXT.navStudio3D, lang), icon: <Box className="w-3.5 h-3.5" /> },
    { id: 'codex', label: t(UI_TEXT.navCodex, lang), icon: <BookOpen className="w-3.5 h-3.5" /> },
  ];

  return (
    <header
      className={`app-drag h-12 shrink-0 flex items-center justify-between px-4 z-40 transition-colors duration-300 border-b ${
        isStart
          ? 'bg-black/45 text-white border-white/10 backdrop-blur-xl'
          : theme === 'dark'
            ? 'bg-[#0A0A0D]/90 text-[#F5F5F7] border-white/10 backdrop-blur-xl'
            : 'bg-white/90 text-[#09090B] border-black/10 backdrop-blur-xl'
      }`}
    >
      {/* Left Brand */}
      <div className="flex items-center gap-3 app-no-drag">
        <button
          onClick={() => onNavigate('start')}
          className="flex items-center gap-2.5 group focus:outline-none"
          title="HARQ"
        >
          <span
            className={`w-6 h-6 rounded-[6px] flex items-center justify-center text-[11px] font-bold tracking-tighter transition ${
              isStart || theme === 'dark'
                ? 'bg-white text-black group-hover:bg-zinc-200'
                : 'bg-black text-white group-hover:bg-zinc-800'
            }`}
          >
            H
          </span>
          <span className="text-sm font-semibold tracking-[0.22em]">HARQ</span>
        </button>
        <span
          className={`hidden md:inline-block text-[11px] tracking-wide pl-2.5 border-l ${
            isStart || theme === 'dark' ? 'text-zinc-400 border-white/15' : 'text-zinc-500 border-black/15'
          }`}
        >
          {t(UI_TEXT.subtitleApp, lang)}
        </span>
      </div>

      {/* Center Segmented Navigation (hidden on Start landing for pure cinema look, visible inside studio) */}
      {!isStart && (
        <nav
          className={`app-no-drag flex items-center gap-1 p-1 rounded-full border ${
            theme === 'dark' ? 'bg-white/[0.04] border-white/10' : 'bg-black/[0.04] border-black/10'
          }`}
        >
          {navItems.map((item) => {
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-medium transition-all ${
                  active
                    ? theme === 'dark'
                      ? 'bg-white text-black shadow-sm'
                      : 'bg-black text-white shadow-sm'
                    : theme === 'dark'
                      ? 'text-zinc-400 hover:text-white'
                      : 'text-zinc-600 hover:text-black'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Right System Controls */}
      <div className="app-no-drag flex items-center gap-1.5">
        {/* Language Pill with Flag */}
        <button
          onClick={onToggleLang}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
            isStart || theme === 'dark'
              ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-zinc-100'
              : 'bg-black/[0.04] hover:bg-black/[0.09] border-black/12 text-zinc-900'
          }`}
          title={t(UI_TEXT.languageLabel, lang)}
        >
          {lang === 'es' ? <FlagES /> : <FlagEN />}
          <span className="tracking-wider uppercase">{lang}</span>
        </button>

        {/* Ambient Sound Toggle */}
        <button
          onClick={onToggleSound}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
            soundEnabled
              ? isStart || theme === 'dark'
                ? 'bg-white text-black border-white'
                : 'bg-black text-white border-black'
              : isStart || theme === 'dark'
                ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-zinc-300'
                : 'bg-black/[0.04] hover:bg-black/[0.09] border-black/12 text-zinc-700'
          }`}
          title={soundEnabled ? t(UI_TEXT.soundOn, lang) : t(UI_TEXT.soundOff, lang)}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          {soundEnabled && (
            <span className="flex items-end gap-[2px] h-2.5">
              <span className="w-[2px] h-full bg-current rounded-full sound-bar-1" />
              <span className="w-[2px] h-full bg-current rounded-full sound-bar-2" />
              <span className="w-[2px] h-full bg-current rounded-full sound-bar-3" />
            </span>
          )}
        </button>

        {/* Theme Switcher */}
        {!isStart && (
          <button
            onClick={onToggleTheme}
            className={`p-1.5 rounded-full border transition ${
              theme === 'dark'
                ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-zinc-300 hover:text-white'
                : 'bg-black/[0.04] hover:bg-black/[0.09] border-black/12 text-zinc-700 hover:text-black'
            }`}
            title={t(UI_TEXT.appearanceLabel, lang)}
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        )}

        {/* Settings */}
        <button
          onClick={onOpenSettings}
          className={`p-1.5 rounded-full border transition ${
            isStart || theme === 'dark'
              ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-zinc-300 hover:text-white'
              : 'bg-black/[0.04] hover:bg-black/[0.09] border-black/12 text-zinc-700 hover:text-black'
          }`}
          title={t(UI_TEXT.settingsButton, lang)}
        >
          <Settings className="w-3.5 h-3.5" />
        </button>

        {/* Native Electron Window Buttons */}
        {isDesktop && (
          <div
            className={`flex items-center gap-0.5 ml-2 pl-2 border-l ${
              isStart || theme === 'dark' ? 'border-white/15' : 'border-black/15'
            }`}
          >
            <button
              onClick={() => window.harqDesktop?.minimize()}
              className="p-1.5 rounded hover:bg-white/10 text-current opacity-75 hover:opacity-100 transition"
              aria-label="Minimize"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => window.harqDesktop?.maximize()}
              className="p-1.5 rounded hover:bg-white/10 text-current opacity-75 hover:opacity-100 transition"
              aria-label="Maximize"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => window.harqDesktop?.close()}
              className="p-1.5 rounded hover:bg-neutral-700 hover:text-white text-current opacity-75 hover:opacity-100 transition"
              aria-label="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
