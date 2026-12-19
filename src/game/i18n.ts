import type { Language, SpeakerId } from './types';

export interface UiStrings {
  gameTitle: string;
  tagline: string;
  continueBtn: string;
  newGameBtn: string;
  startBtn: string;
  chaptersCodexBtn: string;
  settingsBtn: string;
  controlHintTitle: string;
  controlHintHud: string;
  pausedTitle: string;
  pauseBtn: string;
  muteBtn: string;
  unmuteBtn: string;
  pausedSub: string;
  chapterClearPrefix: string;
  chapterClearSub: string;
  victoryTitle: string;
  victorySub: string;
  defeatTitle: string;
  defeatSub: string;
  scoreLabel: string;
  parryLabel: string;
  timeLabel: string;
  resumeBtn: string;
  nextChapterBtn: string;
  restartStageBtn: string;
  restartEpicBtn: string;
  tryAgainBtn: string;
  upgradesCodexBtn: string;
  backToTitleBtn: string;
  codexModalTitle: string;
  honorLabel: string;
  pebblesLabel: string;
  tabletsLabel: string;
  tabChapters: string;
  tabUpgrades: string;
  tabCodex: string;
  lockedLabel: string;
  hiddenTablet: string;
  hiddenTabletHint: string;
  upgradeComplete: string;
  upgradeBtnPrefix: string;
  skipBtn: string;
  revealBtn: string;
  nextBtn: string;
  beginBattleBtn: string;
  replyRole: string;
  stealthHidden: string;
  stealthSuspicious: string;
  stealthAlert: string;
  comboSuffix: string;
  staggerWord: string;
  touchCrouch: string;
  touchPebble: string;
  touchJump: string;
  touchDash: string;
  touchAttack: string;
  settingsTitle: string;
  languageLabel: string;
  soundLabel: string;
  soundOn: string;
  soundOff: string;
  touchLabel: string;
  touchAuto: string;
  touchAlways: string;
  touchHide: string;
  closeBtn: string;
  puzzleRewardPrefix: string;
  puzzleSolved: string;
  puzzleBack: string;
  puzzleRingPrefix: string;
  puzzleReliefHint: string;
  bellRungBanner: string;
  sealLitBanner: string;
  allSealsBanner: string;
  brazierDropBanner: string;
  dropBrazierPrompt: string;
  ringBellPrompt: string;
  lightSealPrompt: string;
  interactPrompt: string;
  gateLockedSealsBanner: string;
  takedownPrompt: string;
  sealsLabel: string;
  chapterPrefix: string;
}

export const UI_STRINGS: Record<Language, UiStrings> = {
  fa: {
    gameTitle: 'سامورایی در ایران',
    tagline: 'شمشیرِ غریب، در سایهٔ تخت‌سنگ',
    continueBtn: 'ادامه سفر',
    newGameBtn: 'آغاز دوباره',
    startBtn: 'شروع ماجرا',
    chaptersCodexBtn: 'فصل‌ها و سفرنامه',
    settingsBtn: 'تنظیمات',
    controlHintTitle: 'A/D حرکت · Space پرش · S مخفی‌کاری · J ضربه · K دفاع دقیق · Shift گریز · U سنگ · E تعامل',
    controlHintHud: 'A/D حرکت · Space پرش · S/Space فرود · J ضربه · K دفاع · Shift گریز · U سنگ · E تعامل',
    pausedTitle: 'توقف بازی',
    pauseBtn: 'توقف',
    muteBtn: 'بی‌صدا',
    unmuteBtn: 'باصدا',
    pausedSub: 'لحظه‌ای در سایه ستون‌ها بیاسا.',
    chapterClearPrefix: 'پایان فصل',
    chapterClearSub: 'دروازه بعدی با وزش باد کویر گشوده شد.',
    victoryTitle: 'سپیده‌دم بر تخت‌سنگ',
    victorySub: 'شمشیر غریب در خاک آشنا آرام گرفت.',
    defeatTitle: 'شکست در میدان',
    defeatSub: 'باد هنوز از میان رواق‌ها می‌گذرد. دوباره برخیز.',
    scoreLabel: 'امتیاز',
    parryLabel: 'دفاع دقیق',
    timeLabel: 'زمان',
    resumeBtn: 'ادامه بازی',
    nextChapterBtn: 'فصل بعد',
    restartStageBtn: 'شروع دوباره مرحله',
    restartEpicBtn: 'شروع دوباره',
    tryAgainBtn: 'تلاش دوباره',
    upgradesCodexBtn: 'سفرنامه و مهارت‌ها',
    backToTitleBtn: 'بازگشت به منوی اصلی',
    codexModalTitle: 'سفرنامه و یادداشت‌ها',
    honorLabel: 'مهر',
    pebblesLabel: 'سنگ',
    tabletsLabel: 'کتیبه‌ها',
    tabChapters: 'فصل‌ها',
    tabUpgrades: 'مهارت‌ها',
    tabCodex: 'کتیبه‌ها',
    lockedLabel: 'قفل',
    hiddenTablet: 'کتیبه ناخوانا',
    hiddenTabletHint: 'در دل سکوها و رواق‌های قدیمی نهفته است.',
    upgradeComplete: 'کامل',
    upgradeBtnPrefix: 'ارتقا',
    skipBtn: 'رد کردن',
    revealBtn: 'نمایش کامل',
    nextBtn: 'ادامه',
    beginBattleBtn: 'شروع',
    replyRole: 'پاسخ',
    stealthHidden: 'پنهان',
    stealthSuspicious: 'مشکوک',
    stealthAlert: 'هشدار',
    comboSuffix: 'ضربه پیاپی',
    staggerWord: 'بی‌دفاع',
    touchCrouch: 'پنهان',
    touchPebble: 'سنگ',
    touchJump: 'پرش',
    touchDash: 'گریز',
    touchAttack: 'ضربه',
    settingsTitle: 'تنظیمات',
    languageLabel: 'زبان بازی',
    soundLabel: 'صدا و موسیقی',
    soundOn: 'روشن',
    soundOff: 'خاموش',
    touchLabel: 'دکمه‌های لمسی',
    touchAuto: 'خودکار',
    touchAlways: 'همیشه نمایش',
    touchHide: 'مخفی',
    closeBtn: 'بستن',
    puzzleRewardPrefix: 'پاداش:',
    puzzleSolved: 'رمز گشوده شد!',
    puzzleBack: 'بازگشت',
    puzzleRingPrefix: 'حلقه',
    puzzleReliefHint: 'برای هم‌راستا شدن مجرا روی هر سنگ بزنید.',
    bellRungBanner: 'زنگ برنجی به صدا درآمد — نگاه نگهبانان برگشت.',
    sealLitBanner: 'نشان نیلوفر روشن شد.',
    allSealsBanner: 'هر دو نشان روشن شدند — دروازه باز است!',
    brazierDropBanner: 'آتشدان فرو ریخت!',
    dropBrazierPrompt: 'سقوط آتشدان',
    ringBellPrompt: 'نواختن زنگ',
    lightSealPrompt: 'روشن کردن نشان',
    interactPrompt: 'تعامل',
    gateLockedSealsBanner: 'نخست نشان‌های نیلوفر را در محوطه روشن کنید.',
    takedownPrompt: 'ضربه غافلگیرکننده',
    sealsLabel: 'نشان',
    chapterPrefix: 'فصل',
  },
  en: {
    gameTitle: 'Samurai in Iran',
    tagline: 'A Foreign Blade Beneath Ancient Stone',
    continueBtn: 'Continue Journey',
    newGameBtn: 'New Game',
    startBtn: 'Start Game',
    chaptersCodexBtn: 'Chapters & Journal',
    settingsBtn: 'Settings',
    controlHintTitle: 'A/D Move · Space Jump · S Crouch · J Strike · K Parry · Shift Dash · U Pebble · E Interact',
    controlHintHud: 'A/D Move · Space Jump · S/Space Drop · J Strike · K Parry · Shift Dash · U Pebble · E Interact',
    pausedTitle: 'Paused',
    pauseBtn: 'Pause',
    muteBtn: 'Mute',
    unmuteBtn: 'Unmute',
    pausedSub: 'Catch your breath beneath the carved colonnades.',
    chapterClearPrefix: 'Chapter Complete',
    chapterClearSub: 'The distant archway unseals with the desert wind.',
    victoryTitle: 'Dawn Over the Terrace',
    victorySub: 'A stranger’s sword finds quiet ground beneath the stone stars.',
    defeatTitle: 'Fallen in Battle',
    defeatSub: 'The wind still moves through the pillars. Rise again.',
    scoreLabel: 'Score',
    parryLabel: 'Parries',
    timeLabel: 'Time',
    resumeBtn: 'Resume',
    nextChapterBtn: 'Next Chapter',
    restartStageBtn: 'Restart Stage',
    restartEpicBtn: 'Play Again',
    tryAgainBtn: 'Try Again',
    upgradesCodexBtn: 'Journal & Upgrades',
    backToTitleBtn: 'Return to Title',
    codexModalTitle: 'Traveler’s Journal',
    honorLabel: 'Seal',
    pebblesLabel: 'Stones',
    tabletsLabel: 'Tablets',
    tabChapters: 'Chapters',
    tabUpgrades: 'Skills',
    tabCodex: 'Tablets',
    lockedLabel: 'Locked',
    hiddenTablet: 'Unmarked Tablet',
    hiddenTabletHint: 'Hidden across upper ledges and carved alcoves.',
    upgradeComplete: 'Maxed',
    upgradeBtnPrefix: 'Upgrade',
    skipBtn: 'Skip',
    revealBtn: 'Show All',
    nextBtn: 'Next',
    beginBattleBtn: 'Begin',
    replyRole: 'Reply',
    stealthHidden: 'Hidden',
    stealthSuspicious: 'Wary',
    stealthAlert: 'Alert',
    comboSuffix: 'Hit Combo',
    staggerWord: 'Open',
    touchCrouch: 'Sneak',
    touchPebble: 'Stone',
    touchJump: 'Jump',
    touchDash: 'Dash',
    touchAttack: 'Slash',
    settingsTitle: 'Settings',
    languageLabel: 'Language',
    soundLabel: 'Audio & Music',
    soundOn: 'On',
    soundOff: 'Off',
    touchLabel: 'Touch Controls',
    touchAuto: 'Auto',
    touchAlways: 'Always On',
    touchHide: 'Hidden',
    closeBtn: 'Close',
    puzzleRewardPrefix: 'Reward:',
    puzzleSolved: 'Mechanism Unlocked!',
    puzzleBack: 'Back',
    puzzleRingPrefix: 'Ring',
    puzzleReliefHint: 'Rotate each stone slab to align the carved channel.',
    bellRungBanner: 'Bronze bell struck — guards turn toward the echo.',
    sealLitBanner: 'Lotus seal ignited.',
    allSealsBanner: 'All seals ignited — the archway opens!',
    brazierDropBanner: 'Hanging brazier shattered!',
    dropBrazierPrompt: 'Drop Brazier',
    ringBellPrompt: 'Ring Bell',
    lightSealPrompt: 'Light Seal',
    interactPrompt: 'Interact',
    gateLockedSealsBanner: 'Ignite the lotus seals across the terrace first.',
    takedownPrompt: 'Stealth Strike',
    sealsLabel: 'Seals',
    chapterPrefix: 'Chapter',
  },
};

export const SPEAKER_NAMES_I18N: Record<Language, Record<SpeakerId, string>> = {
  fa: {
    kenji: 'کنجی تاکدا',
    mehrafarin: 'مهرآفرین',
    farhad: 'سردار فرهاد',
    khosrow: 'شهریار خسرو',
    bahram: 'استاد بهرام',
    sovereign: 'تاریک‌پیشه',
    narrator: 'راوی',
  },
  en: {
    kenji: 'Kenji Takeda',
    mehrafarin: 'Mehrafarin',
    farhad: 'Commander Farhad',
    khosrow: 'King Khosrow',
    bahram: 'Master Bahram',
    sovereign: 'Ash Sovereign',
    narrator: 'Narrator',
  },
};

export const UPGRADE_I18N: Record<Language, Record<'blade' | 'vitality' | 'parry' | 'agility', { title: string; desc: string }>> = {
  fa: {
    blade: { title: 'لبه کاتانا', desc: 'افزایش قدرت ضربات در زنجیره سه‌گانه' },
    vitality: { title: 'پایداری جان', desc: 'افزودن دو خانه جان در هر مرتبه' },
    parry: { title: 'زمان دفاع دقیق', desc: 'پنجره بازتر برای برگرداندن ضربات دشمن' },
    agility: { title: 'چابکی باد', desc: 'سرعت حرکت و مسافت جاخالی بیشتر' },
  },
  en: {
    blade: { title: 'Tempered Edge', desc: 'Increases damage across the 3-step slash combo' },
    vitality: { title: 'Iron Breath', desc: 'Adds two vitality sockets per rank' },
    parry: { title: 'Still Deflection', desc: 'Widens the perfect parry timing window' },
    agility: { title: 'Desert Wind', desc: 'Boosts run speed and dash reach' },
  },
};

export const CHAPTER_TITLE_EN: Record<number, { title: string; location: string; summary: string }> = {
  0: {
    title: 'Harbor of Cypress',
    location: 'Southern Coast & Village Gate',
    summary: 'Shipwrecked beneath quiet cliffs, Kenji shares bread by a lantern and faces masked scouts.',
  },
  1: {
    title: 'Steps of Stone',
    location: 'Persepolis Apadana',
    summary: 'Upper balconies, hanging fire braziers, and the carved sundial guard the royal stair.',
  },
  2: {
    title: 'Turquoise Shadows',
    location: 'Mirror Courtyard',
    summary: 'Slip past lantern cones using wind bells, low shrubs, and the twin lotus seals.',
  },
  3: {
    title: 'House of Ink',
    location: 'Grand Observatory & Library',
    summary: 'Archers watch from carved ledges while the star-astrolabe keeps the vault shut.',
  },
  4: {
    title: 'Crown of Ash',
    location: 'Naqsh-e Rustam Cliffs',
    summary: 'High beneath the carved tombs, Kenji meets the Ash Sovereign beside roaring fire.',
  },
};

export const CODEX_EN: Record<string, { title: string; era: string; detail: string }> = {
  qanat: {
    title: 'Qanat Channels',
    era: 'Ancient Engineering',
    detail: 'Subterranean aqueducts carved by hand to carry mountain snowmelt miles across dry plains without losing water to the sun.',
  },
  cypress: {
    title: 'Cedar & Cypress',
    era: 'Sarv-e Abarkuh',
    detail: 'Ancient evergreen trees planted beside garden walls, standing through centuries of wind and drought.',
  },
  apadana: {
    title: 'Apadana Hall',
    era: '5th Century BCE',
    detail: 'A soaring pillared terrace where envoys climbed wide low steps bearing carved reliefs and double-bull capitals.',
  },
  hospitality: {
    title: 'Bread & Salt',
    era: 'Old Custom',
    detail: 'A traveler arriving at dusk is offered water, bread, and shelter before anyone asks their name or origin.',
  },
  caravanserai: {
    title: 'Caravanserai Courtyards',
    era: 'Silk Road',
    detail: 'Arched inns spaced a day’s ride apart, keeping merchants, scholars, and horses safe through desert nights.',
  },
  tilework: {
    title: 'Haft-Rang Tile',
    era: 'Ceramic Craft',
    detail: 'Glazed turquoise, cobalt, and saffron mosaics shaped so sunlight shifts gently across courtyard arches.',
  },
  tar_ney: {
    title: 'Tar & Ney',
    era: 'Persian Dastgah',
    detail: 'Stringed lute and reed flute whose modal melodies shift between stillness, longing, and bright resolve.',
  },
  astrolabe: {
    title: 'Brass Astrolabe',
    era: 'Astronomy',
    detail: 'Engraved rotating discs used to read star altitudes, measure night hours, and plot caravan roads.',
  },
  library: {
    title: 'Scribes’ Archive',
    era: 'House of Scrolls',
    detail: 'Cool stone chambers preserving medical treatises, star charts, poetry, and translated foreign texts.',
  },
  poetry: {
    title: 'Stone & Verse',
    era: 'Literary Craft',
    detail: 'Couplets carved into doorways and woven into borders, blending everyday speech with quiet rhythm.',
  },
  naqsh: {
    title: 'Naqsh-e Rustam',
    era: 'Cliffside Tombs',
    detail: 'Four towering rock-cut facades set directly into golden limestone cliffs north of Persepolis.',
  },
  dawn_vow: {
    title: 'The Quiet Return',
    era: 'Kenji’s Note',
    detail: 'Before leaving the terrace, Kenji writes in his travel book that strength is loudest when kept sheathed.',
  },
};

export const PUZZLE_EN: Record<string, { title: string; subtitle: string; loreHint: string }> = {
  relief_cypress: {
    title: 'Water-Channel Relief',
    subtitle: 'Align the carved aqueduct stones',
    loreHint: 'Turn each slab so the turquoise channel flows unbroken from side to side.',
  },
  astrolabe_apadana: {
    title: 'Apadana Sun-Dial',
    subtitle: 'Center the three brass rings',
    loreHint: 'Align every golden mark with the top meridian notch. Turning the outer ring nudges the inner core.',
  },
  mosaic_turquoise: {
    title: 'Mirror Mosaic',
    subtitle: 'Restore the star geometry',
    loreHint: 'Rotate all four glazed tiles until the golden tips point straight up.',
  },
  astrolabe_observatory: {
    title: 'Observatory Astrolabe',
    subtitle: 'Lock the star coordinate',
    loreHint: 'Bring all three bronze discs into vertical alignment to unseal the archive.',
  },
};

export function translateZoneTitle(zoneId: string, faFallback: string, lang: Language): string {
  if (lang === 'fa') return faFallback;
  const map: Record<string, string> = {
    c1_z1: 'Village Cypress Gate',
    c1_z2: 'Coast Watch Road',
    c2_z1: 'Apadana Staircase',
    c2_z2: 'Burning Colonnade',
    c3_z1: 'Mirror Pool Courtyard',
    c3_z2: 'Lantern Alley',
    c4_z1: 'Hall of Astrolabes',
    c5_z1: 'Cliff of Naqsh-e Rustam',
  };
  return map[zoneId] ?? faFallback;
}

export function translateObjective(zoneId: string, faFallback: string, lang: Language): string {
  if (lang === 'fa') return faFallback;
  const map: Record<string, string> = {
    c1_z1: 'Explore the terrace, ring the bell or clear scouts, then reach the archway',
    c1_z2: 'Use the upper balcony and hanging brazier to overcome the warden',
    c2_z1: 'Align the Sun-Dial astrolabe and ignite both lotus seals',
    c2_z2: 'Outrun the advancing fire wall across the shattered terrace!',
    c3_z1: 'Sneak through shrubs, ring the bell to lure guards, light the seals',
    c3_z2: 'Restore the mosaic lock and cross the moonlit courtyard',
    c4_z1: 'Drop fire on archers below and unlock the grand astrolabe',
    c5_z1: 'Defeat the Ash Sovereign beneath the rock-cut cliffs',
  };
  return map[zoneId] ?? faFallback;
}

export function translateDialogueText(speaker: SpeakerId, faText: string, lang: Language): string {
  if (lang === 'fa') return faText;
  // Crisp poetic English translations mapped cleanly by speaker & short prefix clues
  if (faText.includes('طوفان دریای جنوب')) {
    return 'Kenji’s ship broke in the southern storm. Carrying an old wound and a sealed scroll, he opened his eyes beneath stone cliffs he had only heard of in rumor.';
  }
  if (faText.includes('بیدار شدی، مسافر')) {
    return 'You are awake, traveler. Drink the warm tea before you reach for your steel. Nobody asks a stranger’s name until they have eaten.';
  }
  if (faText.includes('من غریبه‌ام')) {
    return 'I am a stranger here, yet you bandaged my chest. Why?';
  }
  if (faText.includes('مادربزرگم')) {
    return 'An old saying here: a road that shuts its door to weary feet grows cold itself. Masked raiders took the western ridge at dusk—be careful near the hanging lantern.';
  }
  if (faText.includes('تخت جمشید')) {
    return 'These wide shallow steps were cut so riders could climb beside scholars without haste. Above sits the sun-dial—and two lotus seals keep the inner gate shut.';
  }
  if (faText.includes('سردار فرهاد')) {
    return 'Your blade is steady, friend from the east. Take the upper terrace if you wish—a hanging brazier above the patrol will spare you half the fight.';
  }
  if (faText.includes('دروازه آینه')) {
    return 'Too many blades in the square below. Stay low inside the pomegranate shrubs, ring the bronze bell to draw them away, and slip past their lanterns.';
  }
  if (faText.includes('خوش آمدی، جنگجوی')) {
    return 'Sit by the fountain. Kingdoms rise and vanish, yet an intact scroll outlives every sword. If you leave tonight, carry only what keeps you calm.';
  }
  if (faText.includes('تاریک‌پیشه')) {
    return 'You crossed an ocean only to stand before burning stone? Let us see how your eastern steel holds against cinders.';
  }
  if (faText.includes('برخاستن دوباره')) {
    return 'Wait—this place breathes quieter than any fortress I knew. My vow ends here, not in vengeance, but under clear dawn.';
  }
  if (speaker === 'sovereign') {
    return 'Step forward, wanderer. Let iron speak where words fail.';
  }
  if (speaker === 'mehrafarin') {
    return 'Watch the upper stones and listen for the bronze bell. You need not meet every blade head-on.';
  }
  if (speaker === 'farhad') {
    return 'Hold your stance, wait for the flash, and answer when their guard breaks.';
  }
  if (speaker === 'khosrow') {
    return 'Every arch remembers who built it—and who chose to keep it standing.';
  }
  if (speaker === 'bahram') {
    return 'Turn the outer brass ring slowly; the inner star disc moves with it.';
  }
  if (speaker === 'kenji') {
    return 'Steady breath. Steel stays calm until the final step.';
  }
  return 'The wind carries the scent of cedar and warm stone across the silent terrace.';
}

export function translateChoiceLabel(faLabel: string, lang: Language): string {
  if (lang === 'fa') return faLabel;
  if (faLabel.includes('تشکر')) return 'Bow silently and accept the tea';
  if (faLabel.includes('درخواست کمک')) return 'Ask about the masked raiders ahead';
  if (faLabel.includes('تمدن')) return 'Ask who carved these wide terraces';
  return faLabel;
}
