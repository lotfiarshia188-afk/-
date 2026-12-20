import type { EnemyArchetype, PuzzleType, SaveData, UpgradeKey, UpgradeState } from './types';

export const UPGRADE_MAX_LEVEL = 3;

export const UPGRADE_COSTS = [35, 65, 110] as const;

export function createDefaultSave(): SaveData {
  return {
    highestChapter: 0,
    currentChapter: 0,
    currentZone: 0,
    honor: 0,
    totalHonorEarned: 0,
    unlockedCodex: [],
    solvedPuzzles: [],
    upgrades: {
      blade: 0,
      vitality: 0,
      parry: 0,
      agility: 0,
    },
    bestScore: 0,
    totalParries: 0,
    totalStealthTakedowns: 0,
    totalDefeated: 0,
    totalPlayTimeSec: 0,
    language: 'fa',
  };
}

export function sanitizeSave(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<SaveData>;

  const clampInt = (val: unknown, min: number, max: number, fallback: number): number => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(min, Math.floor(val)));
  };

  const u = src.upgrades ?? base.upgrades;

  return {
    highestChapter: clampInt(src.highestChapter, 0, 4, 0),
    currentChapter: clampInt(src.currentChapter, 0, 4, 0),
    currentZone: clampInt(src.currentZone, 0, 3, 0),
    honor: clampInt(src.honor, 0, 99999, 0),
    totalHonorEarned: clampInt(src.totalHonorEarned, 0, 99999, 0),
    unlockedCodex: Array.isArray(src.unlockedCodex)
      ? Array.from(new Set(src.unlockedCodex.filter((x): x is string => typeof x === 'string')))
      : [],
    solvedPuzzles: Array.isArray(src.solvedPuzzles)
      ? Array.from(new Set(src.solvedPuzzles.filter((x): x is string => typeof x === 'string')))
      : [],
    upgrades: {
      blade: clampInt(u.blade, 0, UPGRADE_MAX_LEVEL, 0),
      vitality: clampInt(u.vitality, 0, UPGRADE_MAX_LEVEL, 0),
      parry: clampInt(u.parry, 0, UPGRADE_MAX_LEVEL, 0),
      agility: clampInt(u.agility, 0, UPGRADE_MAX_LEVEL, 0),
    },
    bestScore: clampInt(src.bestScore, 0, 999999, 0),
    totalParries: clampInt(src.totalParries, 0, 99999, 0),
    totalStealthTakedowns: clampInt(src.totalStealthTakedowns, 0, 99999, 0),
    totalDefeated: clampInt(src.totalDefeated, 0, 99999, 0),
    totalPlayTimeSec:
      typeof src.totalPlayTimeSec === 'number' && Number.isFinite(src.totalPlayTimeSec)
        ? Math.max(0, src.totalPlayTimeSec)
        : 0,
    language: src.language === 'en' ? 'en' : 'fa',
  };
}

export function getUpgradeCost(currentLevel: number): number | null {
  if (currentLevel < 0 || currentLevel >= UPGRADE_MAX_LEVEL) return null;
  return UPGRADE_COSTS[currentLevel];
}

export function purchaseUpgrade(
  save: SaveData,
  key: UpgradeKey
): { ok: boolean; save: SaveData } {
  const current = save.upgrades[key];
  const cost = getUpgradeCost(current);
  if (cost === null || save.honor < cost) {
    return { ok: false, save };
  }
  return {
    ok: true,
    save: {
      ...save,
      honor: save.honor - cost,
      upgrades: {
        ...save.upgrades,
        [key]: current + 1,
      },
    },
  };
}

export function computeMaxHp(upgrades: UpgradeState): number {
  return 6 + upgrades.vitality * 2;
}

export function computeAttackDamage(
  comboStep: 1 | 2 | 3,
  upgrades: UpgradeState,
  isCounterAttack: boolean,
  isStealthTakedown: boolean
): number {
  if (isStealthTakedown) return 999;
  const base = comboStep === 1 ? 20 : comboStep === 2 ? 25 : 40;
  const bladeBonus = upgrades.blade * 8;
  const counterMult = isCounterAttack ? 1.55 : 1;
  return Math.round((base + bladeBonus) * counterMult);
}

export function computeParryWindow(upgrades: UpgradeState): number {
  return 0.24 + upgrades.parry * 0.05;
}

export function computeMoveSpeed(upgrades: UpgradeState, isCrouching: boolean): number {
  const base = 265 + upgrades.agility * 26;
  return isCrouching ? base * 0.56 : base;
}

export function computeDashDistance(upgrades: UpgradeState): number {
  return 185 + upgrades.agility * 28;
}

export function getEnemyStats(archetype: EnemyArchetype, chapterIndex: number): {
  hp: number;
  damage: number;
  speed: number;
  attackRange: number;
  windup: number;
  sightRange: number;
  honorReward: number;
  scoreReward: number;
  hasShield: boolean;
} {
  const scale = 1 + chapterIndex * 0.14;
  switch (archetype) {
    case 'scout':
      return {
        hp: Math.round(52 * scale),
        damage: 1,
        speed: 145 + chapterIndex * 8,
        attackRange: 68,
        windup: 0.48,
        sightRange: 270,
        honorReward: 12,
        scoreReward: 120,
        hasShield: false,
      };
    case 'archer':
      return {
        hp: Math.round(38 * scale),
        damage: 1,
        speed: 112,
        attackRange: 390,
        windup: 0.68,
        sightRange: 440,
        honorReward: 16,
        scoreReward: 160,
        hasShield: false,
      };
    case 'warden':
      return {
        hp: Math.round(92 * scale),
        damage: 2,
        speed: 98 + chapterIndex * 5,
        attackRange: 78,
        windup: 0.62,
        sightRange: 250,
        honorReward: 24,
        scoreReward: 260,
        hasShield: true,
      };
    case 'assassin':
      return {
        hp: Math.round(62 * scale),
        damage: 1,
        speed: 205 + chapterIndex * 10,
        attackRange: 72,
        windup: 0.36,
        sightRange: 310,
        honorReward: 22,
        scoreReward: 240,
        hasShield: false,
      };
    case 'boss':
      return {
        hp: 360,
        damage: 2,
        speed: 168,
        attackRange: 108,
        windup: 0.56,
        sightRange: 560,
        honorReward: 120,
        scoreReward: 1500,
        hasShield: false,
      };
  }
}

export function resolveEnemyHit(params: {
  rawDamage: number;
  enemyHasShield: boolean;
  enemyStaggered: boolean;
  attackerX: number;
  enemyX: number;
  enemyFacing: 1 | -1;
}): { finalDamage: number; blocked: boolean } {
  const { rawDamage, enemyHasShield, enemyStaggered, attackerX, enemyX, enemyFacing } = params;
  if (!enemyHasShield || enemyStaggered) {
    return { finalDamage: rawDamage, blocked: false };
  }
  const attackerInFront =
    (enemyFacing === 1 && attackerX >= enemyX) ||
    (enemyFacing === -1 && attackerX <= enemyX);
  if (attackerInFront) {
    return { finalDamage: Math.max(4, Math.round(rawDamage * 0.22)), blocked: true };
  }
  return { finalDamage: rawDamage, blocked: false };
}

export function checkStealthDetection(params: {
  enemyX: number;
  enemyFacing: 1 | -1;
  sightRange: number;
  playerX: number;
  playerHidden: boolean;
  playerCrouching: boolean;
}): { seesPlayer: boolean; detectionRate: number } {
  const { enemyX, enemyFacing, sightRange, playerX, playerHidden, playerCrouching } = params;
  const dx = playerX - enemyX;
  const dist = Math.abs(dx);
  const inFront = (enemyFacing === 1 && dx >= -18) || (enemyFacing === -1 && dx <= 18);

  if (playerHidden && dist > 48) {
    return { seesPlayer: false, detectionRate: -38 };
  }
  const effectiveRange = playerCrouching ? sightRange * 0.62 : sightRange;
  if (inFront && dist <= effectiveRange) {
    const closeness = 1 - dist / Math.max(1, effectiveRange);
    return { seesPlayer: true, detectionRate: 48 + closeness * 115 };
  }
  if (!playerCrouching && dist < 85) {
    return { seesPlayer: true, detectionRate: 95 };
  }
  return { seesPlayer: false, detectionRate: -28 };
}

export function isPerfectParry(
  parryActiveTimer: number,
  attackIncoming: boolean
): boolean {
  return attackIncoming && parryActiveTimer > 0;
}

export function computeComboScore(baseScore: number, combo: number): number {
  const mult = Math.min(3.0, 1 + Math.floor(Math.max(0, combo - 1) / 2) * 0.25);
  return Math.round(baseScore * mult);
}

export function advancePuzzleState(
  type: PuzzleType,
  state: number[],
  index: number
): number[] {
  const next = [...state];
  if (index < 0 || index >= next.length) return next;
  if (type === 'astrolabe') {
    next[index] = (next[index] + 1) % 8;
    // Slight historical mechanical coupling: outer/inner ring interlock gently
    if (index === 0 && next.length > 2) {
      next[2] = (next[2] + 1) % 8;
    }
  } else if (type === 'mosaic') {
    next[index] = (next[index] + 1) % 4;
  } else if (type === 'relief') {
    next[index] = (next[index] + 1) % 4;
  }
  return next;
}

export function isPuzzleSolved(
  type: PuzzleType,
  state: number[],
  target: number[]
): boolean {
  if (state.length !== target.length || state.length === 0) return false;
  if (type === 'astrolabe') {
    return state.every((v, i) => ((v % 8) + 8) % 8 === ((target[i] % 8) + 8) % 8);
  }
  return state.every((v, i) => ((v % 4) + 4) % 4 === ((target[i] % 4) + 4) % 4);
}

/**
 * Pure one-way platform landing test: player lands when descending past platform top.
 */
export function resolvePlatformLanding(params: {
  playerX: number;
  prevYOffset: number;
  nextYOffset: number;
  vy: number;
  droppingDown: boolean;
  platforms: { x: number; width: number; elevation: number }[];
}): number | null {
  const { playerX, prevYOffset, nextYOffset, vy, droppingDown, platforms } = params;
  if (droppingDown || vy < 0) return null;
  for (const plat of platforms) {
    const platY = -plat.elevation;
    if (Math.abs(playerX - plat.x) <= plat.width * 0.48) {
      if (prevYOffset <= platY + 8 && nextYOffset >= platY) {
        return platY;
      }
    }
  }
  return null;
}

export function isInsideBrazierBlast(brazierX: number, splashRadius: number, targetX: number): boolean {
  return Math.abs(targetX - brazierX) <= splashRadius;
}

export function detectIsMobileDevice(params: {
  hasCoarsePointer: boolean;
  maxTouchPoints: number;
  userAgent: string;
}): boolean {
  const { hasCoarsePointer, maxTouchPoints, userAgent } = params;
  if (/Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(userAgent)) return true;
  if (hasCoarsePointer && maxTouchPoints > 0) return true;
  return false;
}

export type SwipeGesture = 'jump' | 'crouch' | 'dash-left' | 'dash-right' | null;

export function classifySwipeGesture(dx: number, dy: number, durationMs: number): SwipeGesture {
  if (durationMs > 560) return null;
  const dist = Math.hypot(dx, dy);
  if (dist < 38) return null;
  if (Math.abs(dy) >= Math.abs(dx) * 1.1) {
    return dy < 0 ? 'jump' : 'crouch';
  }
  if (Math.abs(dx) >= Math.abs(dy) * 1.1) {
    return dx < 0 ? 'dash-left' : 'dash-right';
  }
  return null;
}

/**
 * Detects a drawn circle stroke and returns which side of the screen it occurred on
 * so drawing a circle on the right throws a pebble right, left throws left.
 */
export function detectCircleGesture(
  points: { x: number; y: number }[],
  screenWidth: number
): 'left' | 'right' | null {
  if (points.length < 8) return null;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const w = maxX - minX;
  const h = maxY - minY;
  const avgDiam = (w + h) * 0.5;
  if (avgDiam < 34 || avgDiam > 320) return null;
  const aspect = w / Math.max(1, h);
  if (aspect < 0.42 || aspect > 2.35) return null;

  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  let totalAngle = 0;
  let totalPath = 0;
  for (let i = 1; i < points.length; i++) {
    const p0 = points[i - 1];
    const p1 = points[i];
    totalPath += Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const a0 = Math.atan2(p0.y - cy, p0.x - cx);
    const a1 = Math.atan2(p1.y - cy, p1.x - cx);
    let da = a1 - a0;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    totalAngle += da;
  }

  // Require >= ~205° continuous circular sweep so quick thumb circles feel effortless
  if (Math.abs(totalAngle) < Math.PI * 1.14) return null;
  if (totalPath < avgDiam * 1.85) return null;
  return cx >= screenWidth * 0.5 ? 'right' : 'left';
}

export function checkFireHazardHit(params: {
  targetX: number;
  targetYOffset: number;
  fires: { x: number; radius: number }[];
}): boolean {
  const { targetX, targetYOffset, fires } = params;
  // Jumping well above the flames avoids burning
  if (targetYOffset < -46) return false;
  for (const f of fires) {
    if (Math.abs(targetX - f.x) <= f.radius) return true;
  }
  return false;
}

export function computeHoldProgress(elapsedMs: number, requiredMs: number): number {
  if (requiredMs <= 0) return 1;
  return Math.max(0, Math.min(1, elapsedMs / requiredMs));
}

export const LOGICAL_VIEW_HEIGHT = 680;

/**
 * Computes uniform canvas scale so the full vertical Persepolis scene fits cleanly
 * on short landscape phone viewports (e.g. 844x390) as well as tablets/desktops.
 */
export function computeViewportScale(viewportHeight: number): number {
  if (!Number.isFinite(viewportHeight) || viewportHeight <= 0) return 1;
  return Math.max(0.38, Math.min(1.35, viewportHeight / LOGICAL_VIEW_HEIGHT));
}

export function computeLogicalWidth(viewportWidth: number, viewportHeight: number): number {
  const scale = computeViewportScale(viewportHeight);
  return Math.max(600, viewportWidth / scale);
}

/**
 * Smart mobile movement analog ramp: light hold walks steadily, sliding finger
 * outward gently boosts to full sprint speed.
 */
export function computeTouchMoveSpeedMultiplier(dragDistPx: number): number {
  if (!Number.isFinite(dragDistPx) || dragDistPx <= 14) return 0.92;
  const t = Math.min(1, (dragDistPx - 14) / 68);
  return Number((0.92 + t * 0.36).toFixed(3));
}

export interface ShardImpulse {
  kind: 'helm' | 'arm' | 'leg' | 'blade' | 'pauldron';
  vx: number;
  vy: number;
  vRot: number;
}

/**
 * Deterministic impulse layout for stylized finishing-blow armor/silhouette pieces.
 */
export function computeSeverShardImpulses(strikeDir: 1 | -1, heavy: boolean): ShardImpulse[] {
  const boost = heavy ? 1.28 : 1;
  return [
    { kind: 'helm', vx: strikeDir * 215 * boost, vy: -490 * boost, vRot: strikeDir * 12.2 },
    { kind: 'arm', vx: strikeDir * 315 * boost, vy: -335 * boost, vRot: -strikeDir * 10.6 },
    { kind: 'leg', vx: -strikeDir * 155 * boost, vy: -265 * boost, vRot: strikeDir * 8.9 },
    { kind: 'blade', vx: strikeDir * 380 * boost, vy: -420 * boost, vRot: strikeDir * 16.0 },
    { kind: 'pauldron', vx: -strikeDir * 110 * boost, vy: -365 * boost, vRot: -strikeDir * 11.2 },
  ];
}

export interface KoHalvesTransform {
  upperX: number;
  upperY: number;
  upperRot: number;
  lowerX: number;
  lowerY: number;
  lowerScaleY: number;
  lowerRot: number;
  seamGlow: number;
  alpha: number;
  dissolve: number;
}

/**
 * Pure two-piece samurai cinema KO motion:
 * - Beat 1 (0.00..0.14s): dramatic freeze-slide split with glowing cut seam
 * - Beat 2 (0.14..0.52s): upper torso slides cleanly diagonally off & arcs back while lower drops to knees
 * - Beat 3 (0.52..duration): both dissolve smoothly into ink/ember ash
 */
export function computeKoHalvesTransform(
  animTime: number,
  strikeDir: 1 | -1,
  isBoss: boolean
): KoHalvesTransform {
  const t = Math.max(0, animTime);
  const duration = isBoss ? 1.55 : 1.05;
  const slideStart = 0.04;
  const slideT = Math.max(0, Math.min(1, (t - slideStart) / (isBoss ? 0.56 : 0.42)));
  const easeOut = 1 - Math.pow(1 - slideT, 2.4);
  const fallT = Math.max(0, Math.min(1, (t - 0.18) / (isBoss ? 0.62 : 0.46)));
  const fallEase = fallT * fallT;

  const upperX = strikeDir * easeOut * (isBoss ? 78 : 56);
  const upperY = -easeOut * (isBoss ? 24 : 18) + fallEase * (isBoss ? 86 : 64);
  const upperRot = strikeDir * (easeOut * 0.42 + fallEase * 0.96);

  const lowerX = -strikeDir * easeOut * 12;
  const lowerY = fallEase * (isBoss ? 22 : 16);
  const lowerScaleY = Math.max(0.42, 1 - fallEase * 0.46);
  const lowerRot = -strikeDir * fallEase * 0.36;

  const seamGlow = t < 0.06 ? 1 : Math.max(0, 1 - (t - 0.06) / (isBoss ? 0.48 : 0.32));
  const fadeStart = duration * 0.46;
  const dissolve = Math.max(0, Math.min(1, (t - fadeStart) / (duration - fadeStart)));
  const alpha = Math.max(0, 1 - dissolve * dissolve);

  return {
    upperX,
    upperY,
    upperRot,
    lowerX,
    lowerY,
    lowerScaleY,
    lowerRot,
    seamGlow,
    alpha,
    dissolve,
  };
}

export function computeKillSlowMo(isBoss: boolean, isHeavy: boolean, isStealth: boolean): number {
  if (isBoss) return 0.55;
  if (isHeavy || isStealth) return 0.24;
  return 0.1;
}

