import { BookOpen, Pause, Settings, Volume2, VolumeX } from 'lucide-react';
import { UI_STRINGS } from '../game/i18n';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  showTouchControls?: boolean;
  isMobileMode?: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenCodex: () => void;
  onOpenSettings: () => void;
  onInteract: () => void;
}

export function GameHud({
  hud,
  showTouchControls = true,
  isMobileMode = false,
  onToggleMute,
  onPause,
  onOpenCodex,
  onOpenSettings,
  onInteract,
}: GameHudProps) {
  const s = UI_STRINGS[hud.language];
  const isEn = hud.language === 'en';

  const stealthLabel =
    hud.stealthState === 'hidden'
      ? s.stealthHidden
      : hud.stealthState === 'suspicious'
      ? s.stealthSuspicious
      : hud.stealthState === 'alert'
      ? s.stealthAlert
      : null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5"
      dir={isEn ? 'ltr' : 'rtl'}
    >
      {/* Top Perimeter Strip */}
      <div className="flex items-start justify-between gap-3">
        {/* Vitality Gems, Stamina, Seal, Stones */}
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {Array.from({ length: hud.maxHp }).map((_, i) => {
              const full = i < hud.hp;
              const ghost = !full && i < Math.ceil(hud.hpGhost);
              return (
                <svg
                  key={i}
                  viewBox="0 0 24 24"
                  className={`h-5 w-5 sm:h-6 sm:w-6 ${full ? 'drop-shadow-[0_0_5px_rgba(236,192,109,0.55)]' : ''}`}
                  aria-hidden="true"
                >
                  <path
                    d="M12 2 L16 8 L22 12 L16 16 L12 22 L8 16 L2 12 L8 8 Z"
                    fill={full ? '#c44435' : ghost ? '#d8a449' : 'rgba(14,22,34,0.72)'}
                    stroke={full ? '#ecc06d' : 'rgba(216,164,73,0.45)'}
                    strokeWidth="1.8"
                  />
                  {full && (
                    <path d="M12 6 L14.5 12 L12 18 L9.5 12 Z" fill="#f5b878" fillOpacity="0.65" />
                  )}
                </svg>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-shadow-epic text-xs text-[#efe2c6]">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-black/60 sm:w-28">
              <div
                className="h-full bg-[#4cb4ac] transition-transform duration-75"
                style={{
                  transform: `scaleX(${Math.max(0, Math.min(1, hud.stamina / 100))})`,
                  transformOrigin: isEn ? 'left center' : 'right center',
                }}
              />
            </div>
            <span>
              {s.honorLabel} <span className="font-num font-bold text-[#ecc06d]">{hud.honor}</span>
            </span>
            <span>
              {s.pebblesLabel} <span className="font-num">{hud.pebbles}</span>
            </span>
            {hud.sealsTotal > 0 && (
              <span className="font-bold text-[#5dd6cc]">
                {s.sealsLabel} <span className="font-num">{hud.sealsLit}/{hud.sealsTotal}</span>
              </span>
            )}
            {stealthLabel && (
              <span
                className={`font-bold ${
                  hud.stealthState === 'hidden'
                    ? 'text-[#5dd6cc]'
                    : hud.stealthState === 'alert'
                    ? 'text-[#ff7854]'
                    : 'text-[#f2c15f]'
                }`}
              >
                {stealthLabel}
              </span>
            )}
          </div>
        </div>

        {/* Center Boss Bar / Title */}
        <div className="hidden max-w-md flex-col items-center text-center md:flex">
          {hud.bossName ? (
            <div className="w-72 sm:w-88">
              <p className="font-display text-shadow-epic text-sm font-bold text-[#f7ecd7]">
                {hud.bossName}
              </p>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-sm border border-[#d8a449]/75 bg-black/70">
                <div
                  className="h-full bg-gradient-to-r from-[#8e2119] via-[#c44435] to-[#e6783c] transition-all duration-150"
                  style={{
                    width: `${hud.bossMaxHp > 0 ? Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>
          ) : (
            <p className="text-shadow-epic text-xs font-medium text-[#efe2c6]/92">
              {hud.chapterTitle} · {hud.zoneTitle}
            </p>
          )}
          {hud.combo >= 2 && (
            <p className="mt-1 font-display text-shadow-epic text-lg font-bold text-[#ecc06d]">
              {hud.combo} {s.comboSuffix}
            </p>
          )}
        </div>

        {/* Utility Icons */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenCodex();
            }}
            aria-label={s.chaptersCodexBtn}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#d8a449]/50 bg-[#0e1b2a]/85 text-[#f4ead6] hover:border-[#ecc06d]"
          >
            <BookOpen className="h-4 w-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            aria-label={s.settingsBtn}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#d8a449]/50 bg-[#0e1b2a]/85 text-[#f4ead6] hover:border-[#ecc06d]"
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? s.unmuteBtn : s.muteBtn}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#d8a449]/50 bg-[#0e1b2a]/85 text-[#f4ead6] hover:border-[#ecc06d]"
          >
            {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label={s.pauseBtn}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#d8a449]/50 bg-[#0e1b2a]/85 text-[#f4ead6] hover:border-[#ecc06d]"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Transient banner message */}
      <div className="flex flex-col items-center gap-2">
        {hud.bossName && (
          <div className="w-full max-w-xs md:hidden">
            <p className="font-display text-shadow-epic text-center text-xs font-bold text-[#f7ecd7]">
              {hud.bossName}
            </p>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-sm border border-[#d8a449]/75 bg-black/65">
              <div
                className="h-full bg-[#b83b2e] transition-all duration-150"
                style={{
                  width: `${hud.bossMaxHp > 0 ? Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100) : 0}%`,
                }}
              />
            </div>
          </div>
        )}
        {hud.questKind === 'escape' && (
          <div className="w-64 max-w-[82vw] rounded-md border border-[#ff9242]/65 bg-[#1b0e0b]/85 px-3 py-1.5 shadow-lg">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#ffd399]">
              <span>{isEn ? 'Escape the Flames!' : 'فرار از دیوار آتش!'}</span>
              <span className="font-num">{Math.min(100, Math.max(0, hud.questProgress))}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-black/60">
              <div
                className="h-full bg-gradient-to-r from-[#ff6a28] to-[#ffd166] transition-all duration-100"
                style={{ width: `${Math.min(100, Math.max(0, hud.questProgress))}%` }}
              />
            </div>
          </div>
        )}
        {hud.bannerMessage && (
          <div className="rounded-md border border-[#d8a449]/65 bg-[#0c1a2a]/92 px-4 py-1.5 text-center text-xs font-semibold text-[#f7ecd7] shadow-lg sm:text-sm">
            {hud.bannerMessage}
          </div>
        )}
      </div>

      {/* Bottom Area: Contextual Interact + Desktop Control Strip (NO clunky mobile buttons!) */}
      {showTouchControls && !hud.isCutscene && (
        <div className="flex flex-col gap-2">
          {hud.nearPrompt && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={onInteract}
                className="pointer-events-auto btn-primary-persian flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-xs font-bold whitespace-nowrap sm:text-sm"
              >
                <span>{hud.nearPrompt.label}</span>
                {!isMobileMode && <span className="font-num text-[11px] opacity-85">[E]</span>}
              </button>
            </div>
          )}

          {isMobileMode ? (
            <div className="flex justify-center">
              <span className="text-shadow-epic rounded bg-black/30 px-2.5 py-0.5 text-center text-[10px] text-[#efe2c6]/82">
                {isEn
                  ? 'Hold sides: run · ↑ jump · ↓ sneak · ←/→ dash · Tap enemy · ○ stone · Hold object'
                  : 'نگه‌دار: دویدن · ↑ پرش · ↓ پنهان · ←/→ گریز · ضربه روی دشمن · ○ سنگ · نگه‌داشتن روی شیء'}
              </span>
            </div>
          ) : (
            <div className="hidden items-center justify-between text-shadow-epic text-[11px] text-[#e5d5b7]/78 lg:flex">
              <span>{hud.objective}</span>
              <span>{s.controlHintHud}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
