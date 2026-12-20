import { Settings } from 'lucide-react';
import { UI_STRINGS } from '../game/i18n';
import type { Language } from '../game/types';
import { TitleLivingCanvas } from './TitleLivingCanvas';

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
      {/* Real-time 60fps Living Title Scene: breathing samurai, wind-whipped cloak, katana glint, sunbeams, birds, petals & embers */}
      <TitleLivingCanvas />

      {/* Contrast scrim keeping animated samurai sharp while menu buttons glow */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background: isEn
            ? 'linear-gradient(90deg, rgba(8, 16, 28, 0.84) 0%, rgba(10, 20, 34, 0.56) 36%, rgba(10, 18, 30, 0.06) 66%, rgba(8, 14, 24, 0.02) 100%)'
            : 'linear-gradient(270deg, rgba(8, 16, 28, 0.84) 0%, rgba(10, 20, 34, 0.56) 36%, rgba(10, 18, 30, 0.06) 66%, rgba(8, 14, 24, 0.02) 100%)',
        }}
      />

      {/* Compact landscape-friendly menu column (fits cleanly on 844x390 phones!) */}
      <div className="relative z-10 flex h-full w-full max-w-[440px] flex-col justify-between px-6 py-4 sm:px-9 sm:py-6">
        {/* Studio mark & Settings */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium tracking-wide text-[#e5cfa1]/85 sm:text-sm" dir="ltr">
            Trc studio
          </span>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={s.settingsBtn}
            className="btn-secondary-persian flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-semibold sm:text-xs"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>{s.settingsBtn}</span>
          </button>
        </div>

        {/* Title Lockup with gently breathing & slowly rotating Shamsa emblem */}
        <div className="my-auto flex flex-col items-start gap-2.5 sm:gap-4">
          <div className="flex items-center gap-3">
            <svg
              viewBox="0 0 96 96"
              className="h-12 w-12 shrink-0 drop-shadow-[0_0_14px_rgba(236,192,109,0.35)] sm:h-16 sm:w-16"
              aria-hidden="true"
            >
              <g className="origin-center animate-shamsa-spin" style={{ transformOrigin: '48px 48px' }}>
                <circle cx="48" cy="48" r="38" fill="none" stroke="#d8a449" strokeWidth="1.6" strokeOpacity="0.72" />
                <path
                  d="M48 8 L54 22 L68 18 L66 32 L80 38 L70 48 L80 58 L66 64 L68 78 L54 74 L48 88 L42 74 L28 78 L30 64 L16 58 L26 48 L16 38 L30 32 L28 18 L42 22 Z"
                  fill="rgba(216,164,73,0.14)"
                  stroke="#ecc06d"
                  strokeWidth="1.2"
                  strokeOpacity="0.65"
                />
              </g>
              <circle cx="48" cy="44" r="18" fill="#b83b2e" fillOpacity="0.94" />
              <path d="M48 22 Q58 46 53 68 L43 68 Q38 46 48 22 Z" fill="#0e1928" stroke="#ecc06d" strokeWidth="1" />
              <path d="M22 66 L74 30" stroke="#f4ead6" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M27 60 L33 68" stroke="#d8a449" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <div>
              <h1 className="font-display text-shadow-epic text-3xl font-bold leading-tight text-[#f7ecd7] sm:text-5xl">
                {s.gameTitle}
              </h1>
              <p className="mt-0.5 text-xs text-[#dfd0b3]/90 sm:text-sm">
                {s.tagline}
              </p>
            </div>
          </div>

          <div className="mt-1 flex w-full max-w-[268px] flex-col gap-2 sm:gap-2.5">
            {hasSave ? (
              <>
                <button
                  type="button"
                  data-start="true"
                  onClick={onContinue}
                  className="btn-primary-persian relative w-full cursor-pointer overflow-hidden rounded-md px-5 py-2.5 text-sm font-bold whitespace-nowrap sm:py-3 sm:text-base"
                >
                  <span className="animate-btn-shimmer pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                  <span className="relative z-10">{s.continueBtn}</span>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onStartNew}
                    className="btn-secondary-persian cursor-pointer rounded-md px-3 py-2 text-xs font-semibold whitespace-nowrap"
                  >
                    {s.newGameBtn}
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCodex}
                    className="btn-secondary-persian cursor-pointer rounded-md px-3 py-2 text-xs font-semibold whitespace-nowrap"
                  >
                    {s.chaptersCodexBtn}
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  data-start="true"
                  onClick={onStartNew}
                  className="btn-primary-persian relative w-full cursor-pointer overflow-hidden rounded-md px-5 py-2.5 text-sm font-bold whitespace-nowrap sm:py-3 sm:text-base"
                >
                  <span className="animate-btn-shimmer pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                  <span className="relative z-10">{s.startBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenCodex}
                  className="btn-secondary-persian w-full cursor-pointer rounded-md px-5 py-2 text-xs font-semibold whitespace-nowrap"
                >
                  {s.chaptersCodexBtn}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Crisp one-line mobile gesture summary */}
        <p className="text-[10px] leading-4 text-[#cbb896]/82 sm:text-[11px]">
          {isEn
            ? 'Hold: run · ↑ Jump · ↓ Sneak · ←/→ Dash · Tap enemy · ○ Stone · Hold object'
            : 'نگه‌دار: دویدن · ↑ پرش · ↓ پنهان · ←/→ گریز · ضربه روی دشمن · ○ سنگ · تعامل'}
        </p>
      </div>

      <div className="hidden flex-1 sm:block" aria-hidden="true" />
    </div>
  );
}

