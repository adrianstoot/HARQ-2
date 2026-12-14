import React from 'react';
import { Check, Volume2, VolumeX, X } from 'lucide-react';
import { AppSettings } from '@/types/harq';
import { t, UI_TEXT } from '@/data/translations';
import { FlagEN, FlagES } from '@/components/ui/Flags';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose, settings, onUpdate }) => {
  if (!open) return null;
  const { lang, theme } = settings;
  const dark = theme === 'dark';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden transition ${
          dark ? 'bg-[#111115] border-white/15 text-[#F5F5F7]' : 'bg-white border-black/15 text-[#09090B]'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            dark ? 'border-white/10' : 'border-black/10'
          }`}
        >
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.22em] opacity-50">HARQ · STUDIO v0.1</p>
            <h2 className="text-base font-semibold tracking-tight">{t(UI_TEXT.settingsTitle, lang)}</h2>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-full transition ${
              dark ? 'hover:bg-white/10 text-zinc-400 hover:text-white' : 'hover:bg-black/10 text-zinc-500 hover:text-black'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Language with Flags */}
          <section className="space-y-2.5">
            <label className="text-xs font-medium uppercase tracking-wider opacity-60">
              {t(UI_TEXT.languageLabel, lang)}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => onUpdate({ lang: 'es' })}
                className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition ${
                  lang === 'es'
                    ? dark
                      ? 'bg-white text-black border-white'
                      : 'bg-black text-white border-black'
                    : dark
                      ? 'bg-white/[0.03] border-white/10 hover:border-white/25'
                      : 'bg-black/[0.03] border-black/10 hover:border-black/25'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <FlagES className="w-5 h-3.5" />
                  <span>Español (Principal)</span>
                </span>
                {lang === 'es' && <Check className="w-4 h-4" />}
              </button>

              <button
                onClick={() => onUpdate({ lang: 'en' })}
                className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition ${
                  lang === 'en'
                    ? dark
                      ? 'bg-white text-black border-white'
                      : 'bg-black text-white border-black'
                    : dark
                      ? 'bg-white/[0.03] border-white/10 hover:border-white/25'
                      : 'bg-black/[0.03] border-black/10 hover:border-black/25'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <FlagEN className="w-5 h-3.5" />
                  <span>English</span>
                </span>
                {lang === 'en' && <Check className="w-4 h-4" />}
              </button>
            </div>
          </section>

          {/* Appearance */}
          <section className="space-y-2.5">
            <label className="text-xs font-medium uppercase tracking-wider opacity-60">
              {t(UI_TEXT.appearanceLabel, lang)}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => onUpdate({ theme: 'dark' })}
                className={`flex items-center justify-between px-4 py-3 rounded-xl border text-xs font-medium transition ${
                  theme === 'dark'
                    ? dark
                      ? 'bg-white text-black border-white'
                      : 'bg-black text-white border-black'
                    : dark
                      ? 'bg-white/[0.03] border-white/10'
                      : 'bg-black/[0.03] border-black/10'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#09090B] ring-1 ring-white/40" />
                  <span>{t(UI_TEXT.darkMode, lang)}</span>
                </span>
                {theme === 'dark' && <Check className="w-3.5 h-3.5" />}
              </button>

              <button
                onClick={() => onUpdate({ theme: 'light' })}
                className={`flex items-center justify-between px-4 py-3 rounded-xl border text-xs font-medium transition ${
                  theme === 'light'
                    ? dark
                      ? 'bg-white text-black border-white'
                      : 'bg-black text-white border-black'
                    : dark
                      ? 'bg-white/[0.03] border-white/10'
                      : 'bg-black/[0.03] border-black/10'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#F5F5F7] ring-1 ring-black/25" />
                  <span>{t(UI_TEXT.lightMode, lang)}</span>
                </span>
                {theme === 'light' && <Check className="w-3.5 h-3.5" />}
              </button>
            </div>
          </section>

          {/* Ambient Audio */}
          <section className="space-y-3">
            <label className="text-xs font-medium uppercase tracking-wider opacity-60">
              {t(UI_TEXT.audioSectionLabel, lang)}
            </label>
            <div
              className={`p-4 rounded-xl border space-y-3 ${
                dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.03] border-black/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-sm font-medium">
                  {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-60" />}
                  <span>{settings.soundEnabled ? t(UI_TEXT.soundOn, lang) : t(UI_TEXT.soundOff, lang)}</span>
                </div>
                <button
                  onClick={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                    settings.soundEnabled
                      ? dark
                        ? 'bg-white text-black'
                        : 'bg-black text-white'
                      : dark
                        ? 'bg-white/10 text-zinc-300'
                        : 'bg-black/10 text-zinc-700'
                  }`}
                >
                  {settings.soundEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] opacity-65">
                  <span>{t(UI_TEXT.volumeLabel, lang)}</span>
                  <span className="font-mono">{Math.round(settings.soundVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={settings.soundVolume}
                  onChange={(e) => onUpdate({ soundVolume: parseFloat(e.target.value) })}
                  className="w-full accent-current cursor-pointer"
                />
              </div>
            </div>
          </section>

          {/* 3D Mini-CAD Preferences */}
          <section className="space-y-2.5">
            <label className="text-xs font-medium uppercase tracking-wider opacity-60">
              {t(UI_TEXT.cadOptionsLabel, lang)}
            </label>
            <div className="space-y-2">
              <label
                className={`flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs cursor-pointer ${
                  dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.03] border-black/10'
                }`}
              >
                <span>{t(UI_TEXT.cadGridToggle, lang)}</span>
                <input
                  type="checkbox"
                  checked={settings.showCadGrid}
                  onChange={(e) => onUpdate({ showCadGrid: e.target.checked })}
                  className="accent-current w-4 h-4"
                />
              </label>

              <label
                className={`flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs cursor-pointer ${
                  dark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.03] border-black/10'
                }`}
              >
                <span>{t(UI_TEXT.cadDimensionsToggle, lang)}</span>
                <input
                  type="checkbox"
                  checked={settings.showDimensions}
                  onChange={(e) => onUpdate({ showDimensions: e.target.checked })}
                  className="accent-current w-4 h-4"
                />
              </label>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div
          className={`px-6 py-3.5 border-t flex justify-end ${
            dark ? 'border-white/10 bg-white/[0.02]' : 'border-black/10 bg-black/[0.02]'
          }`}
        >
          <button
            onClick={onClose}
            className={`px-5 py-1.5 rounded-full text-xs font-semibold transition ${
              dark ? 'bg-white text-black hover:bg-zinc-200' : 'bg-black text-white hover:bg-zinc-800'
            }`}
          >
            {t(UI_TEXT.closeLabel, lang)}
          </button>
        </div>
      </div>
    </div>
  );
};
