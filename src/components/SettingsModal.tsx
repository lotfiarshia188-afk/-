import { Globe, Volume2, VolumeX, Smartphone, X } from 'lucide-react';
import { UI_STRINGS } from '../game/i18n';
import type { Language } from '../game/types';
import { TazhibFrame } from './TazhibFrame';

export type TouchMode = 'auto' | 'always' | 'hide';

interface SettingsModalProps {
  language: Language;
  muted: boolean;
  touchMode: TouchMode;
  detectedMobile: boolean;
  onChangeLanguage: (lang: Language) => void;
  onToggleMute: () => void;
  onChangeTouchMode: (mode: TouchMode) => void;
  onClose: () => void;
}

export function SettingsModal({
  language,
  muted,
  touchMode,
  detectedMobile,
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
      <TazhibFrame maxWidthClass="max-w-[310px] sm:max-w-[420px]">
        <div className="my-auto flex flex-col py-1">
          <div className="flex items-center justify-between border-b border-[#d8a449]/35 pb-2.5">
            <h2 className="font-display text-xl font-bold text-[#f2ca78] sm:text-2xl">
              {s.settingsTitle}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={s.closeBtn}
              className="btn-secondary-persian flex h-8 w-8 cursor-pointer items-center justify-center rounded-md"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-3.5">
            {/* Language Toggle */}
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#e6d5b2]">
                <Globe className="h-3.5 w-3.5 text-[#ecc06d]" />
                <span>{s.languageLabel}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-lang="fa"
                  onClick={() => onChangeLanguage('fa')}
                  className={`cursor-pointer rounded-md px-2 py-2 text-xs font-bold transition-colors ${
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
                  className={`cursor-pointer rounded-md px-2 py-2 text-xs font-bold transition-colors ${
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
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#e6d5b2]">
                {muted ? (
                  <VolumeX className="h-3.5 w-3.5 text-[#d97b68]" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-[#5dd6cc]" />
                )}
                <span>{s.soundLabel}</span>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                className={`w-full cursor-pointer rounded-md px-3 py-2 text-xs font-semibold ${
                  !muted ? 'btn-primary-persian' : 'btn-secondary-persian'
                }`}
              >
                {muted ? s.soundOff : s.soundOn}
              </button>
            </div>

            {/* Adaptive Platform / Gesture Controls Mode */}
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#e6d5b2]">
                <Smartphone className="h-3.5 w-3.5 text-[#ecc06d]" />
                <span>{s.touchLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'auto', label: s.touchAuto },
                    { id: 'always', label: isEn ? 'Mobile' : 'موبایل' },
                    { id: 'hide', label: isEn ? 'Desktop' : 'سیستم' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTouchMode(opt.id)}
                    className={`cursor-pointer rounded-md px-1.5 py-2 text-[10px] font-semibold sm:text-[11px] ${
                      touchMode === opt.id
                        ? 'btn-primary-persian'
                        : 'btn-secondary-persian opacity-80'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[10px] leading-4 text-[#cbb896]/90">
                {touchMode === 'always' || (touchMode === 'auto' && detectedMobile)
                  ? isEn
                    ? 'Hold sides: run · Swipe ↑ jump · ↓ crouch · ←/→ dash · Tap enemy: strike · Draw ○: stone · Hold object: interact'
                    : 'نگه‌داشتن چپ/راست: دویدن · ↑ پرش · ↓ پنهان · ←/→ گریز · ضربه روی دشمن · دایره: سنگ · نگه‌داشتن روی شیء: تعامل'
                  : isEn
                  ? 'Keyboard: A/D move · Space jump · S crouch · J slash · K parry · Shift dash · U stone · E interact'
                  : 'کیبورد: A/D حرکت · Space پرش · S پنهان · J ضربه · K دفاع · Shift گریز · U سنگ · E تعامل'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-secondary-persian mt-4 w-full cursor-pointer rounded-md px-3 py-2 text-xs font-semibold"
          >
            {s.closeBtn}
          </button>
        </div>
      </TazhibFrame>
    </div>
  );
}

