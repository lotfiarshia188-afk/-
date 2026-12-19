import { useEffect, useState } from 'react';
import { GAME_ASSETS } from '../game/assets';
import { loadSpriteBank } from '../game/spriteSheet';
import type { SpeakerId } from '../game/types';

interface CharacterPortraitProps {
  speaker: SpeakerId;
  className?: string;
}

export function CharacterPortrait({ speaker, className = 'w-20 h-20' }: CharacterPortraitProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (speaker === 'kenji' || speaker === 'narrator') {
      setDataUrl(null);
      return;
    }
    let mounted = true;
    loadSpriteBank().then((bank) => {
      if (!mounted) return;
      const canvas = bank.portraits[speaker];
      if (canvas) {
        setDataUrl(canvas.toDataURL('image/jpeg', 0.92));
      }
    });
    return () => {
      mounted = false;
    };
  }, [speaker]);

  if (speaker === 'kenji') {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-lg border-2 border-[#ecc06d]/80 bg-[#152438] shadow-xl ${className}`}
      >
        <img
          src={GAME_ASSETS.portraitKenji}
          alt="کنجی تاکدا"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }

  if (speaker === 'narrator') {
    return (
      <div
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-[#ecc06d]/75 bg-[#0e1b2d] shadow-xl ${className}`}
        aria-hidden="true"
      >
        <img
          src={GAME_ASSETS.titleBg}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-left opacity-80"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-lg border-2 border-[#ecc06d]/80 bg-[#142336] shadow-xl ${className}`}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={speaker}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <img
          src={GAME_ASSETS.portraitPersianSheet}
          alt={speaker}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          style={{
            objectPosition:
              speaker === 'mehrafarin'
                ? '18% 18%'
                : speaker === 'farhad'
                ? '82% 18%'
                : speaker === 'khosrow'
                ? '18% 82%'
                : '82% 82%',
          }}
        />
      )}
    </div>
  );
}
