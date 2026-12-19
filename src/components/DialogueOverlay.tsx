import { useEffect, useState } from 'react';
import { GAME_ASSETS } from '../game/assets';
import {
  SPEAKER_NAMES_I18N,
  UI_STRINGS,
  translateChoiceLabel,
  translateDialogueText,
} from '../game/i18n';
import type { DialogueChoice, DialogueLine, Language, SpeakerId } from '../game/types';
import { CharacterPortrait } from './CharacterPortrait';

interface DialogueOverlayProps {
  language: Language;
  lines: DialogueLine[];
  onChoiceSelected: (choice: DialogueChoice) => void;
  onComplete: () => void;
}

export function DialogueOverlay({
  language,
  lines,
  onChoiceSelected,
  onComplete,
}: DialogueOverlayProps) {
  const s = UI_STRINGS[language];
  const names = SPEAKER_NAMES_I18N[language];
  const isEn = language === 'en';

  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(0);
  const [choiceResponse, setChoiceResponse] = useState<{
    speaker: SpeakerId;
    text: string;
  } | null>(null);

  const line = lines[idx];
  const activeSpeaker: SpeakerId = choiceResponse
    ? choiceResponse.speaker
    : line?.speaker ?? 'narrator';
  const rawText = choiceResponse ? choiceResponse.text : line?.text ?? '';
  const activeText = translateDialogueText(activeSpeaker, rawText, language);
  const activeName = choiceResponse ? names[choiceResponse.speaker] : names[activeSpeaker];
  const activeRole = choiceResponse ? s.replyRole : isEn ? '' : line?.role ?? '';
  const isFullyRevealed = revealed >= activeText.length;
  const showingChoices =
    !choiceResponse && isFullyRevealed && line?.choices && line.choices.length > 0;

  useEffect(() => {
    setIdx(0);
    setRevealed(0);
    setChoiceResponse(null);
  }, [lines]);

  useEffect(() => {
    setRevealed(0);
  }, [idx, choiceResponse, language]);

  useEffect(() => {
    if (revealed >= activeText.length) return;
    const timer = window.setTimeout(() => {
      setRevealed((r) => Math.min(activeText.length, r + 6));
    }, 55);
    return () => window.clearTimeout(timer);
  }, [revealed, activeText.length]);

  const handleAdvance = () => {
    if (!isFullyRevealed) {
      setRevealed(activeText.length);
      return;
    }
    if (showingChoices) return;

    if (choiceResponse) {
      setChoiceResponse(null);
    }
    if (idx < lines.length - 1) {
      setIdx((i) => i + 1);
    } else {
      onComplete();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (!showingChoices) handleAdvance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!line) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center p-2 sm:p-5"
      dir={isEn ? 'ltr' : 'rtl'}
    >
      <div className="relative w-full max-w-4xl overflow-hidden rounded-xl shadow-[0_24px_56px_rgba(4,8,14,0.88)]">
        <img
          src={GAME_ASSETS.dialogueFrameOrnate}
          alt=""
          referrerPolicy="no-referrer"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-fill"
        />

        <div className="relative z-10 flex items-center gap-3.5 px-[12.5%] pt-[46px] pb-[44px] sm:gap-5 sm:px-[13%] sm:pt-[64px] sm:pb-[58px]">
          <CharacterPortrait
            speaker={activeSpeaker}
            className="h-18 w-18 sm:h-24 sm:w-24"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h3 className="font-display text-shadow-epic text-xl font-bold text-[#f2ca78] sm:text-2xl">
                  {activeName}
                </h3>
                {activeRole && (
                  <span className="text-xs text-[#d8c5a0]/90">{activeRole}</span>
                )}
              </div>
              <button
                type="button"
                onClick={onComplete}
                className="cursor-pointer px-2 py-1 text-xs text-[#d8c5a0]/85 underline-offset-4 hover:text-[#f8eed9] hover:underline"
              >
                {s.skipBtn}
              </button>
            </div>

            <p className="mt-2 min-h-[3.2rem] text-sm leading-7 text-[#f7eedc] text-shadow-epic sm:text-base sm:leading-8">
              {activeText.slice(0, revealed)}
            </p>

            {showingChoices && line.choices && (
              <div className="mt-3 flex flex-col gap-2">
                {line.choices.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      onChoiceSelected(ch);
                      setChoiceResponse({
                        speaker: ch.responseSpeaker,
                        text: ch.responseText,
                      });
                    }}
                    className={`btn-secondary-persian w-full cursor-pointer rounded-md px-4 py-2.5 text-sm font-medium ${
                      isEn ? 'text-left' : 'text-right'
                    }`}
                  >
                    {translateChoiceLabel(ch.label, language)}
                  </button>
                ))}
              </div>
            )}

            {!showingChoices && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={handleAdvance}
                  className="btn-primary-persian cursor-pointer rounded-md px-6 py-2 text-sm font-bold whitespace-nowrap"
                >
                  {!isFullyRevealed
                    ? s.revealBtn
                    : idx < lines.length - 1
                    ? s.nextBtn
                    : s.beginBattleBtn}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
