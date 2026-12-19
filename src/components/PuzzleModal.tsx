import { useEffect, useState } from 'react';
import { Check, RotateCw, X } from 'lucide-react';
import { GAME_ASSETS } from '../game/assets';
import { PUZZLE_EN, UI_STRINGS } from '../game/i18n';
import { advancePuzzleState, isPuzzleSolved } from '../game/rules';
import type { Language, PuzzleDefinition } from '../game/types';

interface PuzzleModalProps {
  language: Language;
  puzzle: PuzzleDefinition;
  onSolved: (puzzleId: string) => void;
  onClose: () => void;
  onClickSound: () => void;
}

export function PuzzleModal({
  language,
  puzzle,
  onSolved,
  onClose,
  onClickSound,
}: PuzzleModalProps) {
  const s = UI_STRINGS[language];
  const isEn = language === 'en';
  const loc = isEn ? PUZZLE_EN[puzzle.id] : undefined;
  const title = loc?.title ?? puzzle.title;
  const subtitle = loc?.subtitle ?? puzzle.subtitle;
  const loreHint = loc?.loreHint ?? puzzle.loreHint;

  const [state, setState] = useState<number[]>(puzzle.initialState);
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    setState(puzzle.initialState);
    setSolved(false);
  }, [puzzle]);

  const handleTurn = (index: number) => {
    if (solved) return;
    onClickSound();
    const next = advancePuzzleState(puzzle.type, state, index);
    setState(next);
    if (isPuzzleSolved(puzzle.type, next, puzzle.targetState)) {
      setSolved(true);
      window.setTimeout(() => onSolved(puzzle.id), 680);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-3 sm:p-6"
      dir={isEn ? 'ltr' : 'rtl'}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-xl shadow-[0_28px_64px_rgba(4,8,14,0.92)]">
        <img
          src={GAME_ASSETS.persianMenuFrameOrnate}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-fill"
        />

        <div className="relative z-10 px-[13%] py-[13%]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#f2ca78]">{title}</h2>
              <p className="mt-1 text-xs text-[#cbb896] sm:text-sm">{subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={s.closeBtn}
              className="btn-secondary-persian flex h-9 w-9 cursor-pointer items-center justify-center rounded-md"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-2.5 text-xs leading-6 text-[#e4d5b9]/85 sm:text-sm">{loreHint}</p>

          <div className="my-5 flex flex-col items-center justify-center">
            {puzzle.type === 'astrolabe' && (
              <div className="flex flex-col items-center gap-4">
                <div className="relative flex h-56 w-56 items-center justify-center">
                  <div className="absolute -top-3 left-1/2 h-4 w-1 -translate-x-1/2 rounded bg-[#ecc06d]" />
                  {state.map((val, i) => {
                    const size = i === 0 ? 216 : i === 1 ? 156 : 96;
                    const angle = (val % 8) * 45;
                    const aligned = val % 8 === 0;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleTurn(i)}
                        aria-label={`${s.puzzleRingPrefix} ${i + 1}`}
                        style={{
                          width: size,
                          height: size,
                          transform: `rotate(${angle}deg)`,
                        }}
                        className={`absolute cursor-pointer rounded-full border-[5px] transition-transform duration-200 ${
                          aligned
                            ? 'border-[#4cb4ac] bg-[#163638]/60 shadow-[0_0_16px_rgba(76,180,172,0.45)]'
                            : 'border-[#c89646] bg-[#172233]/50 hover:border-[#ecc06d]'
                        }`}
                      >
                        <span
                          className={`absolute left-1/2 top-1.5 h-3.5 w-3.5 -translate-x-1/2 rounded-full ${
                            aligned ? 'bg-[#7cf0e6]' : 'bg-[#f2c15f]'
                          }`}
                        />
                      </button>
                    );
                  })}
                  <div className="pointer-events-none flex h-8 w-8 items-center justify-center rounded-full bg-[#d8a449] text-[#14110e]">
                    {solved && <Check className="h-5 w-5" />}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {state.map((val, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleTurn(i)}
                      className="btn-secondary-persian flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      <span>{s.puzzleRingPrefix} {i + 1}</span>
                      <span className="font-num text-[#ecc06d]">{val % 8}/8</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {puzzle.type === 'mosaic' && (
              <div className="grid grid-cols-3 gap-2.5">
                {state.map((val, i) => {
                  const rot = (val % 4) * 90;
                  const ok = val % 4 === 0;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleTurn(i)}
                      aria-label={`Tile ${i + 1}`}
                      style={{ transform: `rotate(${rot}deg)` }}
                      className={`relative flex h-20 w-20 cursor-pointer items-center justify-center rounded-lg border-2 transition-transform duration-200 ${
                        ok
                          ? 'border-[#5dd6cc] bg-[#165154]'
                          : 'border-[#c89646]/70 bg-[#1a2c44] hover:border-[#ecc06d]'
                      }`}
                    >
                      <svg viewBox="0 0 60 60" className="h-14 w-14">
                        <polygon
                          points="30,6 37,23 54,30 37,37 30,54 23,37 6,30 23,23"
                          fill={ok ? '#4cb4ac' : '#2d6272'}
                          stroke="#ecc06d"
                          strokeWidth="1.5"
                        />
                        <circle cx="30" cy="11" r="4.5" fill={ok ? '#fff0bd' : '#d8a449'} />
                      </svg>
                    </button>
                  );
                })}
              </div>
            )}

            {puzzle.type === 'relief' && (
              <div className="flex flex-col items-center gap-4">
                <div className="flex items-center gap-2 sm:gap-3">
                  {state.map((val, i) => {
                    const rot = (val % 4) * 90;
                    const ok = val % 4 === 0;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleTurn(i)}
                        aria-label={`Slab ${i + 1}`}
                        style={{ transform: `rotate(${rot}deg)` }}
                        className={`flex h-20 w-16 cursor-pointer items-center justify-center rounded-lg border-2 transition-transform duration-200 sm:h-22 sm:w-18 ${
                          ok
                            ? 'border-[#5dd6cc] bg-[#244e52]'
                            : 'border-[#b98c4a] bg-[#3f3428] hover:border-[#ecc06d]'
                        }`}
                      >
                        <svg viewBox="0 0 60 60" className="h-12 w-12">
                          <rect
                            x="4"
                            y="22"
                            width="52"
                            height="16"
                            rx="4"
                            fill={ok ? '#57ccc3' : '#967c56'}
                          />
                          <circle cx="30" cy="30" r="6" fill="#ecc06d" />
                        </svg>
                      </button>
                    );
                  })}
                </div>
                <p className="text-center text-xs text-[#cbb896]">{s.puzzleReliefHint}</p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-[#d8a449]/30 pt-3">
            <span className="text-xs text-[#ecc06d]">
              {s.puzzleRewardPrefix} +{puzzle.rewardHonor} {s.honorLabel}
            </span>
            {solved ? (
              <span className="flex items-center gap-1.5 text-sm font-bold text-[#5dd6cc]">
                <Check className="h-4 w-4" />
                {s.puzzleSolved}
              </span>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary-persian cursor-pointer rounded-md px-4 py-1.5 text-xs font-semibold"
              >
                {s.puzzleBack}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
