import { useEffect, useState } from 'react';
import { GAME_ASSETS, type BackdropKey } from '../game/assets';
import {
  SPEAKER_NAMES_I18N,
  UI_STRINGS,
  translateChoiceLabel,
  translateDialogueText,
} from '../game/i18n';
import type { DialogueChoice, DialogueLine, Language, SpeakerId } from '../game/types';
import { CharacterPortrait } from './CharacterPortrait';
import { CinematicCutscene } from './CinematicCutscene';

interface DialogueOverlayProps {
  language: Language;
  backdrop: BackdropKey;
  chapterTitle: string;
  lines: DialogueLine[];
  onChoiceSelected: (choice: DialogueChoice) => void;
  onComplete: () => void;
}

export function DialogueOverlay({
  language,
  backdrop,
  chapterTitle,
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

  // Replace plain text narrator boxes with a full-bleed watchable animated cutscene!
  if (!choiceResponse && activeSpeaker === 'narrator') {
    return (
      <CinematicCutscene
        language={language}
        backdrop={backdrop}
        chapterTitle={chapterTitle}
        line={line}
        onNext={() => {
          if (idx < lines.length - 1) {
            setIdx((i) => i + 1);
          } else {
            onComplete();
          }
        }}
        onSkip={onComplete}
      />
    );
  }

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center p-2 sm:p-4"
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

        <div className="relative z-10 flex max-h-[42dvh] items-center gap-3 overflow-y-auto px-[15%] py-[24px] sm:gap-4 sm:px-[16.5%] sm:py-[48px] [scrollbar-width:thin]">
          <CharacterPortrait
            speaker={activeSpeaker}
            className="hidden h-16 w-16 shrink-0 sm:block sm:h-20 sm:w-20"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <CharacterPortrait
                  speaker={activeSpeaker}
                  className="h-9 w-9 shrink-0 sm:hidden"
                />
                <div className="min-w-0">
                  <h3 className="truncate font-display text-shadow-epic text-base font-bold text-[#f2ca78] sm:text-xl">
                    {activeName}
                  </h3>
                  {activeRole && (
                    <span className="block truncate text-[10px] text-[#d8c5a0]/90 sm:text-xs">{activeRole}</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onComplete}
                className="shrink-0 cursor-pointer px-2 py-1 text-[11px] text-[#d8c5a0]/85 underline-offset-4 hover:text-[#f8eed9] hover:underline"
              >
                {s.skipBtn}
              </button>
            </div>

            <p className="mt-1.5 min-h-[2.6rem] text-xs leading-6 text-[#f7eedc] text-shadow-epic sm:mt-2 sm:min-h-[3.2rem] sm:text-sm sm:leading-7">
              {activeText.slice(0, revealed)}
            </p>

            {showingChoices && line.choices && (
              <div className="mt-2.5 flex flex-col gap-1.5">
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
                    className={`btn-secondary-persian w-full cursor-pointer rounded-md px-3 py-2 text-xs font-medium leading-snug sm:text-sm ${
                      isEn ? 'text-left' : 'text-right'
                    }`}
                  >
                    {translateChoiceLabel(ch.label, language)}
                  </button>
                ))}
              </div>
            )}

            {!showingChoices && (
              <div className="mt-2.5 flex justify-end">
                <button
                  type="button"
                  onClick={handleAdvance}
                  className="btn-primary-persian cursor-pointer rounded-md px-5 py-1.5 text-xs font-bold whitespace-nowrap sm:px-6 sm:py-2 sm:text-sm"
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
