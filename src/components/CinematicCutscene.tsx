import { useEffect, useState } from 'react';
import { getBackdropUrl, type BackdropKey } from '../game/assets';
import { UI_STRINGS, translateDialogueText } from '../game/i18n';
import type { DialogueLine, Language } from '../game/types';

interface CinematicCutsceneProps {
  language: Language;
  backdrop: BackdropKey;
  chapterTitle: string;
  line: DialogueLine;
  onNext: () => void;
  onSkip: () => void;
}

const EMBERS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${(i * 17 + 7) % 94}%`,
  bottom: `${(i * 23) % 35}%`,
  size: 2.5 + (i % 4) * 1.4,
  dur: `${4.5 + (i % 5) * 1.1}s`,
  delay: `${-(i * 0.7)}s`,
}));

/**
 * Full-bleed widescreen animated scene cutscene that replaces text-heavy narrator boxes.
 * Smooth Ken-Burns pan across the chapter's painted monument art, warm drifting embers,
 * cinema letterbox bars, and a brief 1-line poetic subtitle.
 */
export function CinematicCutscene({
  language,
  backdrop,
  chapterTitle,
  line,
  onNext,
  onSkip,
}: CinematicCutsceneProps) {
  const s = UI_STRINGS[language];
  const isEn = language === 'en';
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setVisible(true), 40);
    // Gentle automatic advance after 6.2s so the player can simply watch the scene unfold
    const auto = window.setTimeout(() => onNext(), 6400);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(auto);
    };
  }, [line, onNext]);

  const subtitle = translateDialogueText(line.speaker, line.text, language);
  const shortRole = isEn ? chapterTitle : line.role || chapterTitle;

  return (
    <div
      className="fixed inset-0 z-40 cursor-pointer overflow-hidden bg-[#060a12]"
      dir={isEn ? 'ltr' : 'rtl'}
      onClick={onNext}
      data-testid="cinematic-cutscene"
    >
      {/* Sweeping animated painted backdrop */}
      <img
        src={getBackdropUrl(backdrop)}
        alt={chapterTitle}
        referrerPolicy="no-referrer"
        className="animate-cutscene-pan pointer-events-none absolute inset-0 h-full w-full object-cover"
      />

      {/* Atmospheric golden haze & dark cinema vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(255,198,112,0.08) 0%, rgba(10,16,26,0.46) 65%, rgba(4,7,14,0.86) 100%)',
        }}
      />

      {/* Floating warm embers / dust motes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {EMBERS.map((e) => (
          <span
            key={e.id}
            className="animate-ember-drift absolute rounded-full bg-[#ffd27d] shadow-[0_0_8px_rgba(255,190,82,0.9)]"
            style={{
              left: e.left,
              bottom: e.bottom,
              width: e.size,
              height: e.size,
              animationDuration: e.dur,
              animationDelay: e.delay,
            }}
          />
        ))}
      </div>

      {/* Top cinema letterbox bar */}
      <div className="fixed inset-x-0 top-0 z-20 flex h-[12%] min-h-[42px] items-center justify-between bg-[#05080f]/94 px-5">
        <span className="font-display text-xs tracking-wider text-[#ecc06d]/90 sm:text-sm">
          {shortRole}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSkip();
          }}
          className="cursor-pointer rounded border border-[#d8a449]/40 bg-white/5 px-3 py-1 text-[11px] font-semibold text-[#f0e3ca] hover:border-[#ecc06d]"
        >
          {s.skipBtn}
        </button>
      </div>

      {/* Subtle golden chapter crest in center-frame */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-[34%] flex flex-col items-center px-6 text-center transition-all duration-700 ${
          visible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
      >
        <div className="mb-2 h-[1px] w-24 bg-gradient-to-r from-transparent via-[#ecc06d] to-transparent" />
        <h2 className="font-display text-shadow-epic text-3xl font-bold text-[#f7ecd7] sm:text-5xl">
          {chapterTitle}
        </h2>
        <div className="mt-2 h-[1px] w-24 bg-gradient-to-r from-transparent via-[#ecc06d] to-transparent" />
      </div>

      {/* Bottom cinema letterbox bar with concise poetic subtitle */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex min-h-[68px] h-[19%] flex-col items-center justify-center gap-1.5 bg-[#05080f]/95 px-6 text-center sm:px-14">
        <p
          className={`max-w-3xl text-xs leading-6 text-[#f6ecd6] text-shadow-epic transition-opacity duration-700 sm:text-sm ${
            visible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {subtitle}
        </p>
        <span className="text-[10px] text-[#cbb896]/65">
          {isEn ? 'Tap to continue' : 'برای ادامه لمس کنید'}
        </span>
      </div>
    </div>
  );
}
