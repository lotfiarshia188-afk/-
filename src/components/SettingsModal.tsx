import { Globe, Volume2, VolumeX, Smartphone, X } from 'lucide-react';
import { GAME_ASSETS } from '../game/assets';
import { UI_STRINGS } from '../game/i18n';
import type { Language } from '../game/types';

export type TouchMode = 'auto' | 'always' | 'hide';

interface SettingsModalProps {
  language: Language;
  muted: boolean;
  touchMode: TouchMode;
  onChangeLanguage: (lang: Language) => void;
  onToggleMute: () => void;
  onChangeTouchMode: (mode: TouchMode) => void;
  onClose: () => void;
}

export function SettingsModal({
  language,
  muted,
  touchMode,
  onChangeLanguage,
  onToggleMute,
  onChangeTouchMode,
  onClose,
}: SettingsModalProps) {
  const s = UI_STRINGS[language];
  const isEn = language === 'en';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-3 sm:p-6"
      dir={isEn ? 'ltr' : 'rtl'}
      role="dialog"
      aria-modal="true"
      aria-label={s.settingsTitle}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-xl shadow-[0_28px_64px_rgba(4,8,14,0.92)]">
        <img
          src={GAME_ASSETS.persianMenuFrameOrnate}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-fill"
        />

        <div className="relative z-10 flex flex-col px-[15%] py-[16%]">
          <div className="flex items-center justify-between border-b border-[#d8a449]/35 pb-3">
            <h2 className="font-display text-2xl font-bold text-[#f2ca78] sm:text-3xl">
              {s.settingsTitle}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={s.closeBtn}
              className="btn-secondary-persian flex h-9 w-9 cursor-pointer items-center justify-center rounded-md"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-5">
            {/* Language Toggle */}
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#e6d5b2]">
                <Globe className="h-4 w-4 text-[#ecc06d]" />
                <span>{s.languageLabel}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-lang="fa"
                  onClick={() => onChangeLanguage('fa')}
                  className={`cursor-pointer rounded-md px-3 py-2.5 text-sm font-bold transition-colors ${
                    language === 'fa'
                      ? 'btn-primary-persian'
                      : 'btn-secondary-persian opacity-80'
                  }`}
                >
                  فارسی
                </button>
                <button
                  type="button"
                  data-lang="en"
                  onClick={() => onChangeLanguage('en')}
                  className={`cursor-pointer rounded-md px-3 py-2.5 text-sm font-bold transition-colors ${
                    language === 'en'
                      ? 'btn-primary-persian'
                      : 'btn-secondary-persian opacity-80'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {/* Audio Toggle */}
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#e6d5b2]">
                {muted ? (
                  <VolumeX className="h-4 w-4 text-[#d97b68]" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[#5dd6cc]" />
                )}
                <span>{s.soundLabel}</span>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                className={`w-full cursor-pointer rounded-md px-4 py-2.5 text-sm font-semibold ${
                  !muted ? 'btn-primary-persian' : 'btn-secondary-persian'
                }`}
              >
                {muted ? s.soundOff : s.soundOn}
              </button>
            </div>

            {/* Mobile Touch Controls Preference */}
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#e6d5b2]">
                <Smartphone className="h-4 w-4 text-[#ecc06d]" />
                <span>{s.touchLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'auto', label: s.touchAuto },
                    { id: 'always', label: s.touchAlways },
                    { id: 'hide', label: s.touchHide },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTouchMode(opt.id)}
                    className={`cursor-pointer rounded-md px-2 py-2 text-xs font-semibold ${
                      touchMode === opt.id
                        ? 'btn-primary-persian'
                        : 'btn-secondary-persian opacity-80'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-secondary-persian mt-6 w-full cursor-pointer rounded-md px-4 py-2.5 text-sm font-semibold"
          >
            {s.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
