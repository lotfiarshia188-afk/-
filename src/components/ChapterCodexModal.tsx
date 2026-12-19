import { useState } from 'react';
import { BookOpen, Lock, Shield, Sparkles, Sword, Wind, X } from 'lucide-react';
import { getBackdropUrl } from '../game/assets';
import {
  CHAPTER_TITLE_EN,
  CODEX_EN,
  UI_STRINGS,
  UPGRADE_I18N,
} from '../game/i18n';
import { getUpgradeCost, UPGRADE_MAX_LEVEL } from '../game/rules';
import { CHAPTERS, CODEX_ENTRIES } from '../game/storyData';
import type { Language, SaveData, UpgradeKey } from '../game/types';

interface ChapterCodexModalProps {
  language: Language;
  save: SaveData;
  initialTab?: 'chapters' | 'upgrades' | 'codex';
  onSelectChapter: (chapterIndex: number) => void;
  onUpgrade: (key: UpgradeKey) => void;
  onClose: () => void;
}

const UPGRADE_ICONS: Record<UpgradeKey, typeof Sword> = {
  blade: Sword,
  vitality: Shield,
  parry: Sparkles,
  agility: Wind,
};

export function ChapterCodexModal({
  language,
  save,
  initialTab = 'chapters',
  onSelectChapter,
  onUpgrade,
  onClose,
}: ChapterCodexModalProps) {
  const s = UI_STRINGS[language];
  const isEn = language === 'en';
  const [tab, setTab] = useState<'chapters' | 'upgrades' | 'codex'>(initialTab);
  const upMeta = UPGRADE_I18N[language];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-3 sm:p-6"
      dir={isEn ? 'ltr' : 'rtl'}
      role="dialog"
      aria-modal="true"
      aria-label={s.codexModalTitle}
    >
      <div className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border-2 border-[#d8a449]/75 bg-[#0b1827] shadow-[0_28px_64px_rgba(4,8,14,0.92)]">
        {/* Decorative illuminated corner accents */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#2c8c88] via-[#ecc06d] to-[#2c8c88]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#2c8c88] via-[#ecc06d] to-[#2c8c88]" />

        <div className="flex flex-col p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3 border-b border-[#d8a449]/30 pb-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#f2ca78]">
                {s.codexModalTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[#cbb896]">
                {s.honorLabel}: <span className="font-num font-semibold text-[#ecc06d]">{save.honor}</span>
                <span aria-hidden="true"> · </span>
                {s.tabletsLabel}: <span className="font-num">{save.unlockedCodex.length}/{CODEX_ENTRIES.length}</span>
              </p>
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

          <div className="mt-3 flex items-center gap-1 rounded-lg border border-[#d8a449]/25 bg-[#08121e] p-1">
            {(
              [
                { id: 'chapters', label: s.tabChapters },
                { id: 'upgrades', label: s.tabUpgrades },
                { id: 'codex', label: s.tabCodex },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex-1 cursor-pointer rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                  tab === item.id
                    ? 'bg-[#203b54] text-[#f7eedc] ring-1 ring-[#ecc06d]/50'
                    : 'text-[#b9a788] hover:text-[#f4ead6]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="custom-scroll flex-1 overflow-y-auto px-4 pb-5 sm:px-6">
          {tab === 'chapters' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CHAPTERS.map((ch) => {
                const locked = ch.index > save.highestChapter;
                const en = isEn ? CHAPTER_TITLE_EN[ch.index] : undefined;
                const title = en?.title ?? ch.title;
                const loc = en?.location ?? ch.location;
                const summary = en?.summary ?? ch.summary;
                return (
                  <button
                    key={ch.index}
                    type="button"
                    disabled={locked}
                    onClick={() => onSelectChapter(ch.index)}
                    className={`group relative flex flex-col overflow-hidden rounded-lg border transition-all ${
                      isEn ? 'text-left' : 'text-right'
                    } ${
                      locked
                        ? 'cursor-not-allowed border-[#d8a449]/15 bg-[#101925]/70 opacity-60'
                        : 'cursor-pointer border-[#d8a449]/40 bg-[#142336] hover:border-[#ecc06d]'
                    }`}
                  >
                    <div className="relative h-24 w-full overflow-hidden">
                      <img
                        src={getBackdropUrl(ch.backdrop)}
                        alt={title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover opacity-85 transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#122031] via-[#122031]/30 to-transparent" />
                      <div
                        className={`absolute bottom-2 flex items-center gap-2 ${
                          isEn ? 'left-3' : 'right-3'
                        }`}
                      >
                        <span className="font-display text-lg font-bold text-[#f7ecd7]">
                          {s.chapterPrefix} {isEn ? ch.index + 1 : ch.romanNumeral}: {title}
                        </span>
                      </div>
                      {locked && (
                        <div
                          className={`absolute top-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-[#cbb896] ${
                            isEn ? 'right-3' : 'left-3'
                          }`}
                        >
                          <Lock className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-xs text-[#ecc06d]">{loc}</p>
                      <p className="mt-1 text-xs leading-5 text-[#cbb896]">{summary}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(['blade', 'vitality', 'parry', 'agility'] as UpgradeKey[]).map((key) => {
                const Icon = UPGRADE_ICONS[key];
                const meta = upMeta[key];
                const level = save.upgrades[key];
                const cost = getUpgradeCost(level);
                const maxed = cost === null;
                const canAfford = cost !== null && save.honor >= cost;

                return (
                  <div
                    key={key}
                    className="flex flex-col justify-between rounded-lg border border-[#d8a449]/35 bg-[#142336] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-[#ecc06d]" />
                          <h3 className="text-base font-bold text-[#f4ead6]">{meta.title}</h3>
                        </div>
                        <span className="font-num text-xs text-[#4cb4ac]">
                          {level}/{UPGRADE_MAX_LEVEL}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-6 text-[#cbb896]">{meta.desc}</p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {[0, 1, 2].map((pip) => (
                          <span
                            key={pip}
                            className={`h-2 w-7 rounded-sm ${
                              pip < level ? 'bg-[#4cb4ac]' : 'bg-[#2a3c52]'
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={maxed || !canAfford}
                        onClick={() => onUpgrade(key)}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                          maxed
                            ? 'cursor-default bg-[#1f3b3c] text-[#7cdad2]'
                            : canAfford
                            ? 'btn-primary-persian cursor-pointer'
                            : 'cursor-not-allowed bg-[#1b293b] text-[#7f8fa2]'
                        }`}
                      >
                        {maxed ? s.upgradeComplete : `${s.upgradeBtnPrefix} · ${cost}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'codex' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CODEX_ENTRIES.map((entry) => {
                const unlocked = save.unlockedCodex.includes(entry.id);
                const en = isEn ? CODEX_EN[entry.id] : undefined;
                const title = en?.title ?? entry.title;
                const era = en?.era ?? entry.era;
                const detail = en?.detail ?? entry.detail;
                return (
                  <div
                    key={entry.id}
                    className={`rounded-lg border p-3.5 ${
                      unlocked
                        ? 'border-[#d8a449]/40 bg-[#142336]'
                        : 'border-[#d8a449]/15 bg-[#101824]/70 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {unlocked ? (
                          <BookOpen className="h-4 w-4 shrink-0 text-[#ecc06d]" />
                        ) : (
                          <Lock className="h-4 w-4 shrink-0 text-[#8894a3]" />
                        )}
                        <h3 className="text-sm font-bold text-[#f4ead6]">
                          {unlocked ? title : s.hiddenTablet}
                        </h3>
                      </div>
                      <span className="text-[11px] text-[#cbb896]/80">
                        {unlocked ? era : s.lockedLabel}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-6 text-[#dfd0b3]/90">
                      {unlocked ? detail : s.hiddenTabletHint}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
