import type { BackdropKey } from './assets';

export type GamePhase =
  | 'title'
  | 'dialogue'
  | 'playing'
  | 'puzzle'
  | 'paused'
  | 'chapterClear'
  | 'victory'
  | 'defeat';

export type Language = 'fa' | 'en';

export type DastgahMode = 'homayoun' | 'shur' | 'chahargah' | 'mahour';

export type SpeakerId =
  | 'kenji'
  | 'mehrafarin'
  | 'farhad'
  | 'khosrow'
  | 'bahram'
  | 'sovereign'
  | 'narrator';

export type AllySpeakerId = 'mehrafarin' | 'farhad' | 'khosrow' | 'bahram';

export type PlatformMode = 'auto' | 'mobile' | 'desktop';

export interface DialogueChoice {
  id: string;
  label: string;
  honorDelta: number;
  responseSpeaker: SpeakerId;
  responseText: string;
  codexId?: string;
}

export interface DialogueLine {
  speaker: SpeakerId;
  name: string;
  role: string;
  text: string;
  emotion?: 'calm' | 'warm' | 'urgent' | 'noble' | 'sad' | 'fierce';
  choices?: DialogueChoice[];
}

export type EnemyArchetype = 'scout' | 'archer' | 'warden' | 'assassin' | 'boss';

export interface EnemySpawn {
  id: string;
  archetype: EnemyArchetype;
  x: number;
  patrolMinX: number;
  patrolMaxX: number;
  isStealthGuard?: boolean;
  facing?: 1 | -1;
}

export interface CoverSpot {
  x: number;
  width: number;
  kind: 'reeds' | 'pillar' | 'curtain';
}

export interface PropItem {
  x: number;
  kind: 'lantern' | 'brazier' | 'cypress' | 'banner' | 'column' | 'carpet';
}

export interface PlatformDef {
  id: string;
  x: number;
  width: number;
  elevation: number; // px above groundY
}

export interface HangingBrazierDef {
  id: string;
  x: number;
  height: number; // px above groundY where hanging brazier sits
  splashRadius: number;
}

export interface InteractiveObject {
  id: string;
  x: number;
  yOffset?: number; // negative px when placed atop an elevated platform
  kind: 'puzzle' | 'codex' | 'shrine' | 'ally' | 'gate' | 'bell' | 'seal';
  label: string;
  puzzleId?: string;
  codexId?: string;
  dialogue?: DialogueLine[];
  allySpeaker?: SpeakerId;
  requiresPuzzleId?: string;
  requiresAllDefeated?: boolean;
}

export type PuzzleType = 'astrolabe' | 'mosaic' | 'relief';

export interface PuzzleDefinition {
  id: string;
  type: PuzzleType;
  title: string;
  subtitle: string;
  loreHint: string;
  rewardHonor: number;
  rewardCodexId?: string;
  initialState: number[];
  targetState: number[];
}

export interface FireHazardDef {
  id: string;
  x: number;
  width: number;
}

export interface CutsceneTriggerDef {
  id: string;
  triggerX: number;
  panToX: number;
  speaker: SpeakerId;
  lines: DialogueLine[];
}

export interface CompanionDef {
  speaker: AllySpeakerId;
  offsetX: number;
  canAssistCombat?: boolean;
}

export interface ZoneDefinition {
  id: string;
  chapterIndex: number;
  zoneIndex: number;
  title: string;
  objective: string;
  backdrop: BackdropKey;
  lighting: 'golden' | 'twilight' | 'moonlit' | 'crimson';
  musicMode: DastgahMode;
  width: number;
  spawnX: number;
  isStealthZone?: boolean;
  chaseWallSpeed?: number; // px/s advancing fire wall during escape sequence
  questKind?: 'none' | 'collect_scrolls' | 'escape' | 'escort';
  questTarget?: number;
  companion?: CompanionDef;
  hazards?: FireHazardDef[];
  cutscenes?: CutsceneTriggerDef[];
  introDialogue?: DialogueLine[];
  outroDialogue?: DialogueLine[];
  enemies: EnemySpawn[];
  coverSpots: CoverSpot[];
  props: PropItem[];
  platforms?: PlatformDef[];
  hangingBraziers?: HangingBrazierDef[];
  interactives: InteractiveObject[];
  gateX: number;
  gateLabel: string;
}

export interface ChapterDefinition {
  index: number;
  romanNumeral: string;
  title: string;
  location: string;
  summary: string;
  backdrop: BackdropKey;
  zones: ZoneDefinition[];
}

export interface CodexEntry {
  id: string;
  title: string;
  era: string;
  summary: string;
  detail: string;
  icon: 'column' | 'scroll' | 'tile' | 'star' | 'cypress' | 'harp' | 'flame' | 'heart' | 'bridge' | 'sun' | 'book' | 'shield';
}

export interface UpgradeState {
  blade: number; // 0..3
  vitality: number; // 0..3
  parry: number; // 0..3
  agility: number; // 0..3
}

export type UpgradeKey = keyof UpgradeState;

export interface SaveData {
  highestChapter: number;
  currentChapter: number;
  currentZone: number;
  honor: number;
  totalHonorEarned: number;
  unlockedCodex: string[];
  solvedPuzzles: string[];
  upgrades: UpgradeState;
  bestScore: number;
  totalParries: number;
  totalStealthTakedowns: number;
  totalDefeated: number;
  totalPlayTimeSec: number;
  language: Language;
}

export interface HudSnapshot {
  phase: GamePhase;
  chapterIndex: number;
  zoneIndex: number;
  chapterTitle: string;
  zoneTitle: string;
  objective: string;
  hp: number;
  maxHp: number;
  hpGhost: number;
  stamina: number;
  pebbles: number;
  maxPebbles: number;
  honor: number;
  score: number;
  combo: number;
  stealthState: 'clear' | 'hidden' | 'suspicious' | 'alert';
  alertLevel: number; // 0..100
  enemiesAlive: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  parryReady: boolean;
  muted: boolean;
  language: Language;
  sealsLit: number;
  sealsTotal: number;
  questProgress: number;
  questTarget: number;
  questKind: 'none' | 'collect_scrolls' | 'escape' | 'escort';
  isCutscene: boolean;
  isBurning: boolean;
  chaseDanger: number; // 0..1 proximity to advancing fire wall
  nearPrompt: { id: string; label: string; kind: InteractiveObject['kind'] | 'takedown' | 'dropBrazier' } | null;
  bannerMessage: string | null;
  elapsedSec: number;
  parryCount: number;
  stealthCount: number;
  defeatedCount: number;
  damageTaken: number;
  codexFoundCount: number;
}

export interface TouchInputState {
  left: boolean;
  right: boolean;
  crouch: boolean;
}
