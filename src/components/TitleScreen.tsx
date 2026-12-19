import { Settings } from 'lucide-react';
import { GAME_ASSETS } from '../game/assets';
import { UI_STRINGS } from '../game/i18n';
import type { Language } from '../game/types';

interface TitleScreenProps {
  language: Language;
  hasSave: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenCodex: () => void;
  onOpenSettings: () => void;
}

export function TitleScreen({
  language,
  hasSave,
  onStartNew,
  onContinue,
  onOpenCodex,
  onOpenSettings,
}: TitleScreenProps) {
  const s = UI_STRINGS[language];
  const isEn = language === 'en';

  return (
    <div
      className="fixed inset-0 z-30 flex items-stretch justify-between overflow-hidden"
      dir={isEn ? 'ltr' : 'rtl'}
    >
      {/* Illustrated Key-Art Backdrop */}
      <img
        src={GAME_ASSETS.titleBg}
        alt={s.gameTitle}
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover object-left"
      />

      {/* Contrast scrim keeping samurai clearly visible while text pops */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background: isEn
            ? 'linear-gradient(90deg, rgba(10, 18, 30, 0.88) 0%, rgba(12, 22, 36, 0.65) 42%, rgba(12, 22, 36, 0.14) 72%, rgba(10, 16, 26, 0.08) 100%)'
            : 'linear-gradient(270deg, rgba(10, 18, 30, 0.88) 0%, rgba(12, 22, 36, 0.65) 42%, rgba(12, 22, 36, 0.14) 72%, rgba(10, 16, 26, 0.08) 100%)',
        }}
      />

      <div className="relative z-10 flex h-full w-full max-w-xl flex-col justify-between px-7 py-8 sm:px-12 sm:py-11 md:max-w-[540px]">
        {/* Studio mark & Settings */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium tracking-wide text-[#e5cfa1]/85" dir="ltr">
            Trc studio
          </span>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={s.settingsBtn}
            className="btn-secondary-persian flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>{s.settingsBtn}</span>
          </button>
        </div>

        {/* Title Lockup */}
        <div className="my-auto flex flex-col items-start gap-5">
          <svg
            viewBox="0 0 96 96"
            className="h-16 w-16 sm:h-20 sm:w-20"
            aria-hidden="true"
          >
            <circle cx="48" cy="48" r="38" fill="none" stroke="#d8a449" strokeWidth="1.6" strokeOpacity="0.65" />
            <path
              d="M48 8 L54 22 L68 18 L66 32 L80 38 L70 48 L80 58 L66 64 L68 78 L54 74 L48 88 L42 74 L28 78 L30 64 L16 58 L26 48 L16 38 L30 32 L28 18 L42 22 Z"
              fill="rgba(216,164,73,0.12)"
              stroke="#d8a449"
              strokeWidth="1.2"
              strokeOpacity="0.55"
            />
            <circle cx="48" cy="44" r="18" fill="#b83b2e" fillOpacity="0.92" />
            <path d="M48 22 Q58 46 53 68 L43 68 Q38 46 48 22 Z" fill="#0e1928" stroke="#ecc06d" strokeWidth="1" />
            <path d="M22 66 L74 30" stroke="#f4ead6" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M27 60 L33 68" stroke="#d8a449" strokeWidth="3" strokeLinecap="round" />
          </svg>

          <div>
            <h1 className="font-display text-shadow-epic text-5xl font-bold leading-[1.15] text-[#f7ecd7] sm:text-6xl">
              {s.gameTitle}
            </h1>
            <p className="mt-3 max-w-sm text-base leading-7 text-[#dfd0b3]/90">
              {s.tagline}
            </p>
          </div>

          <div className="mt-2 flex w-full max-w-xs flex-col gap-3">
            {hasSave ? (
              <>
                <button
                  type="button"
                  data-start="true"
                  onClick={onContinue}
                  className="btn-primary-persian w-full cursor-pointer rounded-md px-6 py-3.5 text-base font-bold whitespace-nowrap"
                >
                  {s.continueBtn}
                </button>
                <button
                  type="button"
                  onClick={onStartNew}
                  className="btn-secondary-persian w-full cursor-pointer rounded-md px-6 py-3 text-sm font-semibold whitespace-nowrap"
                >
                  {s.newGameBtn}
                </button>
              </>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={onStartNew}
                className="btn-primary-persian w-full cursor-pointer rounded-md px-6 py-3.5 text-base font-bold whitespace-nowrap"
              >
                {s.startBtn}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCodex}
              className="btn-secondary-persian w-full cursor-pointer rounded-md px-6 py-3 text-sm font-semibold whitespace-nowrap"
            >
              {s.chaptersCodexBtn}
            </button>
          </div>
        </div>

        <p className="text-xs text-[#cbb896]/80">{s.controlHintTitle}</p>
      </div>

      <div className="hidden flex-1 md:block" aria-hidden="true" />
    </div>
  );
}
