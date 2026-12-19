import { Settings } from 'lucide-react';
import { GAME_ASSETS } from '../game/assets';
import { UI_STRINGS } from '../game/i18n';
import type { Language } from '../game/types';

interface StatusModalProps {
  kind: 'paused' | 'chapterClear' | 'victory' | 'defeat';
  language: Language;
  chapterTitle: string;
  stats: {
    score: number;
    bestScore: number;
    elapsedSec: number;
    parries: number;
    stealth: number;
    defeated: number;
    damageTaken?: number;
    bossHpRemaining?: number;
  };
  onResume?: () => void;
  onNextChapter?: () => void;
  onRestart: () => void;
  onOpenCodex: () => void;
  onOpenSettings: () => void;
  onTitle: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.max(0, sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function StatusModal({
  kind,
  language,
  chapterTitle,
  stats,
  onResume,
  onNextChapter,
  onRestart,
  onOpenCodex,
  onOpenSettings,
  onTitle,
}: StatusModalProps) {
  const s = UI_STRINGS[language];
  const isEn = language === 'en';

  const heading =
    kind === 'paused'
      ? s.pausedTitle
      : kind === 'chapterClear'
      ? `${s.chapterClearPrefix}: ${chapterTitle}`
      : kind === 'victory'
      ? s.victoryTitle
      : s.defeatTitle;

  const sub =
    kind === 'paused'
      ? s.pausedSub
      : kind === 'chapterClear'
      ? s.chapterClearSub
      : kind === 'victory'
      ? `${s.victorySub} — Trc studio`
      : s.defeatSub;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-3 sm:p-6"
      dir={isEn ? 'ltr' : 'rtl'}
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-xl shadow-[0_28px_64px_rgba(4,8,14,0.92)]">
        <img
          src={GAME_ASSETS.persianMenuFrameOrnate}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-fill"
        />

        <div className="relative z-10 flex flex-col px-[15%] py-[16%] text-center">
          <h2 className="font-display text-shadow-epic text-3xl font-bold text-[#f2ca78]">
            {heading}
          </h2>
          <p className="mt-2 text-xs leading-6 text-[#e4d5b9]/90 sm:text-sm">{sub}</p>

          <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[#d8a449]/35 py-3.5">
            <div>
              <p className="font-num text-xl font-bold text-[#f7eedc]">{stats.score}</p>
              <p className="mt-0.5 text-[11px] text-[#cbb896]">{s.scoreLabel}</p>
            </div>
            <div>
              <p className="font-num text-xl font-bold text-[#5dd6cc]">{stats.parries}</p>
              <p className="mt-0.5 text-[11px] text-[#cbb896]">{s.parryLabel}</p>
            </div>
            <div>
              <p className="font-num text-xl font-bold text-[#ecc06d]">
                {formatTime(stats.elapsedSec)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#cbb896]">{s.timeLabel}</p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            {kind === 'paused' && onResume && (
              <button
                type="button"
                onClick={onResume}
                className="btn-primary-persian w-full cursor-pointer rounded-md px-5 py-3 text-sm font-bold"
              >
                {s.resumeBtn}
              </button>
            )}
            {kind === 'chapterClear' && onNextChapter && (
              <button
                type="button"
                data-start="true"
                onClick={onNextChapter}
                className="btn-primary-persian w-full cursor-pointer rounded-md px-5 py-3 text-sm font-bold"
              >
                {s.nextChapterBtn}
              </button>
            )}
            {(kind === 'defeat' || kind === 'victory') && (
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="btn-primary-persian w-full cursor-pointer rounded-md px-5 py-3 text-sm font-bold"
              >
                {kind === 'victory' ? s.restartEpicBtn : s.tryAgainBtn}
              </button>
            )}
            {kind === 'paused' && (
              <button
                type="button"
                onClick={onRestart}
                className="btn-secondary-persian w-full cursor-pointer rounded-md px-5 py-2.5 text-sm font-semibold"
              >
                {s.restartStageBtn}
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenCodex}
                className="btn-secondary-persian cursor-pointer rounded-md px-3 py-2.5 text-xs font-semibold"
              >
                {s.upgradesCodexBtn}
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="btn-secondary-persian flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-2.5 text-xs font-semibold"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>{s.settingsBtn}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onTitle}
              className="cursor-pointer py-1.5 text-xs text-[#cbb896]/90 hover:text-[#f7eedc]"
            >
              {s.backToTitleBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
