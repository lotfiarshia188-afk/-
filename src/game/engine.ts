import { getBackdropFallbackGradient, getBackdropUrl, type BackdropKey } from './assets';
import { PersianAudioEngine } from './audio';
import {
  CHAPTER_TITLE_EN,
  UI_STRINGS,
  translateObjective,
  translateZoneTitle,
} from './i18n';
import {
  LOGICAL_VIEW_HEIGHT,
  checkFireHazardHit,
  checkStealthDetection,
  computeAttackDamage,
  computeComboScore,
  computeDashDistance,
  computeKillSlowMo,
  computeLogicalWidth,
  computeMaxHp,
  computeMoveSpeed,
  computeParryWindow,
  computeSeverShardImpulses,
  computeViewportScale,
  getEnemyStats,
  isInsideBrazierBlast,
  isPerfectParry,
  resolveEnemyHit,
  resolvePlatformLanding,
} from './rules';
import {
  drawAlly,
  drawChaseFireWall,
  drawCoverSpot,
  drawEnemy,
  drawFirePool,
  drawHangingBrazier,
  drawInteractive,
  drawKenji,
  drawPlatform,
  drawProp,
  drawSeverShard,
  drawZoneGate,
  type ActorAnimState,
  type Afterimage,
} from './spriteRenderer';
import { createEmptySpriteBank, loadSpriteBank, type SpriteBank } from './spriteSheet';
import { CHAPTERS, PUZZLES, getZoneByIndices } from './storyData';
import type {
  DialogueLine,
  EnemyArchetype,
  GamePhase,
  HudSnapshot,
  InteractiveObject,
  SaveData,
  TouchInputState,
  ZoneDefinition,
} from './types';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

interface Projectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  kind: 'arrow' | 'pebble' | 'ember';
  damage: number;
  life: number;
}

interface SeverShard {
  kind: 'helm' | 'arm' | 'leg' | 'blade' | 'pauldron';
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  life: number;
  maxLife: number;
  scale: number;
  isBoss: boolean;
  bounces: number;
}

interface SlashRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
}

interface SlashCutLine {
  x: number;
  y: number;
  angle: number;
  len: number;
  life: number;
  maxLife: number;
  color: string;
}

interface InkSplatter {
  x: number;
  y: number;
  rx: number;
  ry: number;
  life: number;
  maxLife: number;
  color: string;
}

interface EnemyRuntime {
  id: string;
  archetype: EnemyArchetype;
  x: number;
  vx: number;
  patrolMinX: number;
  patrolMaxX: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  attackRange: number;
  windupDuration: number;
  sightRange: number;
  hasShield: boolean;
  honorReward: number;
  scoreReward: number;
  isStealthGuard: boolean;
  anim: 'idle' | 'patrol' | 'chase' | 'windup' | 'attack' | 'recover' | 'stagger' | 'hurt' | 'ko';
  animTime: number;
  stridePhase: number;
  stateTimer: number;
  attackCooldown: number;
  hitFlash: number;
  alertLevel: number; // 0..100
  scaleX: number;
  scaleY: number;
  didHitThisAttack: boolean;
  distractX: number | null;
  distractTimer: number;
  bossPhase: number;
  bossPattern: number;
  koDir?: 1 | -1;
  koCutAngle?: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onStartDialogue: (lines: DialogueLine[], onDone?: () => void) => void;
  onOpenPuzzle: (puzzleId: string) => void;
  onUnlockCodex: (codexId: string) => void;
  onEarnHonor: (amount: number) => void;
  onZoneCleared: (chapterIndex: number, zoneIndex: number, isFinalBoss: boolean, stats: {
    score: number;
    elapsedSec: number;
    parries: number;
    stealth: number;
    defeated: number;
    damageTaken: number;
  }) => void;
  onDefeat: (stats: {
    score: number;
    elapsedSec: number;
    parries: number;
    stealth: number;
    defeated: number;
    bossHpRemaining: number;
  }) => void;
}

const MAX_PARTICLES = 180;
const MAX_PROJECTILES = 28;
const GRAVITY = 1520;
const JUMP_VEL = -590;

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private audio: PersianAudioEngine;
  private resizeObserver: ResizeObserver | null = null;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private rafId: number | null = null;
  private lastTs = 0;

  private phase: GamePhase = 'title';
  private saveData: SaveData;
  private zone: ZoneDefinition = CHAPTERS[0].zones[0];
  private chapterIndex = 0;
  private zoneIndex = 0;

  // Image cache for generated backdrops & sliced hand-painted sprite sheets
  private backdropImages: Partial<Record<BackdropKey, HTMLImageElement>> = {};
  private spriteBank: SpriteBank = createEmptySpriteBank();
  private afterimages: Afterimage[] = [];
  private afterimageTimer = 0;

  // Player physics & animation
  private px = 160;
  private pyOffset = 0; // <= 0 when airborne
  private pvx = 0;
  private pvy = 0;
  private pFacing: 1 | -1 = 1;
  private hp = 6;
  private maxHp = 6;
  private hpGhost = 6;
  private stamina = 100;
  private pebbles = 4;
  private maxPebbles = 4;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private attackBuffer = 0;
  private pAnim: ActorAnimState = 'idle';
  private pAnimTime = 0;
  private pStridePhase = 0;
  private pScaleX = 1;
  private pScaleY = 1;
  private pHitFlash = 0;
  private pInvulnTimer = 0;
  private comboStep: 1 | 2 | 3 = 1;
  private comboResetTimer = 0;
  private attackTimer = 0;
  private attackHitIds = new Set<string>();
  private parryTimer = 0;
  private parryCooldown = 0;
  private counterWindow = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private scarfNodes: { x: number; y: number }[] = [];

  // Camera & feel
  private camX = 0;
  private trauma = 0;
  private hitstop = 0;
  private worldTime = 0;
  private elapsedSec = 0;

  // Stats
  private score = 0;
  private combo = 0;
  private comboDecay = 0;
  private parryCount = 0;
  private stealthCount = 0;
  private defeatedCount = 0;
  private damageTaken = 0;
  private usedInteractives = new Set<string>();
  private brokenBraziers = new Set<string>();
  private bellRingTimers = new Map<string, number>();
  private activeFirePools: { x: number; width: number; life: number; maxLife: number }[] = [];
  private seenCutscenes = new Set<string>();
  private cutsceneTimer = 0;
  private cutscenePanX: number | null = null;
  private pendingCutsceneLines: DialogueLine[] | null = null;
  private chaseWallX = -320;
  private burnTimer = 0;
  private burnCooldown = 0;
  private stealthLungeTimer = 0;
  private companionX = 0;
  private companionFacing: 1 | -1 = 1;
  private companionMoving = false;
  private companionStride = 0;
  private companionAttackCd = 0;
  private bannerMessage: string | null = null;
  private bannerTimer = 0;

  // Ambient dust / petals
  private ambientMotes: { x: number; y: number; r: number; vx: number; vy: number; a: number }[] = [];

  // Pools
  private particles: Particle[] = [];
  private projectiles: Projectile[] = [];
  private enemies: EnemyRuntime[] = [];
  private severShards: SeverShard[] = [];
  private slashRings: SlashRing[] = [];
  private slashLines: SlashCutLine[] = [];
  private inkSplatters: InkSplatter[] = [];
  private slowMoTimer = 0;
  private deathFlash = 0;
  private touchSpeedMult = 1;

  // Input
  private keysHeld = new Set<string>();
  private touch: TouchInputState = { left: false, right: false, crouch: false };
  private lastHudEmit = 0;
  private pendingDefeatTimer = 0;
  private pendingVictoryTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    initialSave: SaveData,
    audio: PersianAudioEngine,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas2D context unavailable');
    this.ctx = context;
    this.saveData = initialSave;
    this.audio = audio;
    this.callbacks = callbacks;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, color: '#fff', gravity: 0 });
    }
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      this.projectiles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, fromPlayer: false, kind: 'arrow', damage: 1, life: 0 });
    }
    for (let i = 0; i < 36; i++) {
      this.ambientMotes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.1 + Math.random() * 2.2,
        vx: -0.012 - Math.random() * 0.016,
        vy: 0.006 + Math.random() * 0.018,
        a: 0.18 + Math.random() * 0.35,
      });
    }

    this.preloadBackdrops();
    void loadSpriteBank().then((bank) => {
      this.spriteBank = bank;
    });
    this.initScarf();
    this.handleResize();
    this.bindEvents();
    this.loadZone(initialSave.currentChapter, initialSave.currentZone, false);
  }

  private preloadBackdrops(): void {
    const keys: BackdropKey[] = ['persepolis', 'courtyard', 'library', 'naqsh'];
    keys.forEach((k) => {
      const img = new Image();
      img.src = getBackdropUrl(k);
      this.backdropImages[k] = img;
    });
  }

  private initScarf(): void {
    this.scarfNodes = [];
    for (let i = 0; i < 6; i++) {
      this.scarfNodes.push({ x: this.px - i * 8, y: 400 });
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }
  }

  dispose(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.resizeObserver?.disconnect();
  }

  private handleResize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect.width));
    this.height = Math.max(240, Math.round(rect.height));
    this.dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  private onWindowBlur = (): void => {
    this.clearInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  clearInputs(): void {
    this.keysHeld.clear();
    this.touch.left = false;
    this.touch.right = false;
    this.touch.crouch = false;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (this.phase !== 'playing') return;

    const isFresh = !this.keysHeld.has(e.code);
    this.keysHeld.add(e.code);
    if (!isFresh) return;

    this.audio.unlock();

    if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
      this.triggerJump();
    } else if (e.code === 'KeyJ' || e.code === 'KeyZ') {
      this.triggerAttack();
    } else if (e.code === 'KeyK' || e.code === 'KeyX') {
      this.triggerParry();
    } else if (e.code === 'KeyL' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.triggerDash();
    } else if (e.code === 'KeyU' || e.code === 'KeyC') {
      this.triggerPebble();
    } else if (e.code === 'KeyE' || e.code === 'Enter') {
      this.triggerInteract();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
    if (
      (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') &&
      this.pvy < -180
    ) {
      this.pvy *= 0.45;
    }
  };

  // External controls (from React HUD / Touch pad)
  setTouchMove(dir: 'left' | 'right', active: boolean): void {
    if (active) this.audio.unlock();
    this.touch[dir] = active;
    if (!active && !this.touch.left && !this.touch.right) {
      this.touchSpeedMult = 1;
    }
  }

  setTouchMoveSpeed(mult: number): void {
    this.touchSpeedMult = Math.max(0.75, Math.min(1.32, mult));
  }

  setTouchCrouch(active: boolean): void {
    this.touch.crouch = active;
  }

  toggleTouchCrouch(): void {
    this.touch.crouch = !this.touch.crouch;
  }

  triggerJump(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.touch.crouch = false;
    this.jumpBuffer = 0.12;
  }

  triggerAttack(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.attackBuffer = 0.14;
  }

  triggerParry(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    if (this.parryCooldown > 0 || this.dashTimer > 0) return;
    this.parryTimer = computeParryWindow(this.saveData.upgrades);
    this.parryCooldown = 0.42;
    this.attackTimer = 0;
    this.pAnim = 'parry';
    this.pAnimTime = 0;
    this.pScaleX = 0.92;
    this.pScaleY = 1.08;
    this.audio.playSlash(1);
  }

  triggerDash(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    if (this.dashCooldown > 0 || this.stamina < 24) return;
    this.stamina -= 24;
    this.dashTimer = 0.19;
    this.dashCooldown = 0.42;
    this.pInvulnTimer = Math.max(this.pInvulnTimer, 0.22);
    this.attackTimer = 0;
    this.pAnim = 'dash';
    this.pAnimTime = 0;
    this.pScaleX = 1.24;
    this.pScaleY = 0.8;
    this.audio.playDash();
    this.spawnBurst(this.px, this.getGroundY() - 12, '#d8c3a0', 8, 120);
  }

  triggerDashDir(dir: -1 | 1): void {
    if (this.phase !== 'playing') return;
    this.pFacing = dir;
    this.triggerDash();
  }

  triggerPebbleDir(dir: -1 | 1): void {
    if (this.phase !== 'playing') return;
    this.pFacing = dir;
    this.triggerPebble();
  }

  /**
   * Tapping directly on an enemy (mobile gesture) faces & lunges/slashes toward them.
   * Returns true if the tap targeted an enemy.
   */
  triggerTapAttackAtClient(clientX: number, clientY: number): boolean {
    if (this.phase !== 'playing') return false;
    const rect = this.canvas.getBoundingClientRect();
    const scale = computeViewportScale(this.height);
    const wx = (clientX - rect.left) / scale + this.camX;
    const wy = (clientY - rect.top) / scale;
    const gy = this.getGroundY();

    for (const e of this.enemies) {
      if (e.anim === 'ko') continue;
      const eh = e.archetype === 'boss' ? 255 : 195;
      if (Math.abs(wx - e.x) <= 95 && wy >= gy - eh - 45 && wy <= gy + 55) {
        this.pFacing = e.x >= this.px ? 1 : -1;
        // Smart forward lunge step toward tapped enemy so mobile combat feels razor snappy
        if (Math.abs(e.x - this.px) > 64 && Math.abs(e.x - this.px) < 260) {
          this.pvx = this.pFacing * 410;
        }
        this.triggerAttack();
        return true;
      }
    }
    return false;
  }

  /**
   * Finds an interactable object under a touch point so holding fills a radial ring on it.
   */
  findInteractableAtClient(clientX: number, clientY: number): {
    id: string;
    label: string;
    kind: string;
    screenX: number;
    screenY: number;
  } | null {
    if (this.phase !== 'playing') return null;
    const rect = this.canvas.getBoundingClientRect();
    const scale = computeViewportScale(this.height);
    const wx = (clientX - rect.left) / scale + this.camX;
    const wy = (clientY - rect.top) / scale;
    const gy = this.getGroundY();
    const s = UI_STRINGS[this.saveData.language];
    const lang = this.saveData.language;

    for (const obj of this.zone.interactives) {
      const done =
        obj.kind !== 'ally' &&
        obj.kind !== 'bell' &&
        obj.kind !== 'puzzle' &&
        this.usedInteractives.has(obj.id);
      if (done) continue;
      const oy = gy + (obj.yOffset ?? 0) - 86;
      if (Math.abs(wx - obj.x) <= 96 && Math.abs(wy - oy) <= 120) {
        return {
          id: obj.id,
          label:
            obj.kind === 'bell'
              ? s.ringBellPrompt
              : obj.kind === 'seal'
              ? s.lightSealPrompt
              : lang === 'en'
              ? s.interactPrompt
              : obj.label,
          kind: obj.kind,
          screenX: (obj.x - this.camX) * scale + rect.left,
          screenY: oy * scale + rect.top,
        };
      }
    }

    for (const hb of this.zone.hangingBraziers ?? []) {
      if (this.brokenBraziers.has(hb.id)) continue;
      const oy = gy - hb.height + 24;
      if (Math.abs(wx - hb.x) <= 84 && Math.abs(wy - oy) <= 110) {
        return {
          id: 'hb_' + hb.id,
          label: s.dropBrazierPrompt,
          kind: 'dropBrazier',
          screenX: (hb.x - this.camX) * scale + rect.left,
          screenY: oy * scale + rect.top,
        };
      }
    }

    if (Math.abs(wx - this.zone.gateX) <= 98 && Math.abs(wy - (gy - 110)) <= 145) {
      return {
        id: 'gate',
        label: lang === 'en' ? s.nextChapterBtn : this.zone.gateLabel,
        kind: 'gate',
        screenX: (this.zone.gateX - this.camX) * scale + rect.left,
        screenY: (gy - 110) * scale + rect.top,
      };
    }

    return null;
  }

  interactWithId(id: string): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    if (id === 'gate') {
      if (Math.abs(this.px - this.zone.gateX) < 160) this.tryAdvanceGate();
      return;
    }
    if (id.startsWith('hb_')) {
      const realId = id.slice(3);
      const hb = (this.zone.hangingBraziers ?? []).find((b) => b.id === realId);
      if (hb) this.dropHangingBrazier(hb.id, hb.x, hb.height, hb.splashRadius);
      return;
    }
    const obj = this.zone.interactives.find((i) => i.id === id);
    if (!obj) {
      this.triggerInteract();
      return;
    }
    this.executeInteractive(obj);
  }

  triggerPebble(): void {
    if (this.phase !== 'playing' || this.pebbles <= 0) return;
    this.audio.unlock();
    this.pebbles -= 1;
    this.spawnProjectile({
      x: this.px + this.pFacing * 20,
      y: this.getGroundY() + this.pyOffset - 56,
      vx: this.pFacing * 520,
      vy: -240,
      fromPlayer: true,
      kind: 'pebble',
      damage: 8,
      life: 1.5,
    });
    this.audio.playPebble();
    this.showBanner(this.saveData.language === 'en' ? 'Stone thrown' : 'سنگریزه پرتاب شد');
  }

  private executeInteractive(nearObj: InteractiveObject): void {
    if (nearObj.kind === 'codex' && nearObj.codexId) {
      this.usedInteractives.add(nearObj.id);
      this.callbacks.onUnlockCodex(nearObj.codexId);
      this.callbacks.onEarnHonor(15);
      this.score += 150;
      this.audio.playChime(true);
      this.spawnBurst(nearObj.x, this.getGroundY() + (nearObj.yOffset ?? 0) - 48, '#ecc06d', 18, 160);
      this.showBanner(this.saveData.language === 'en' ? 'Tablet recorded in journal' : 'کتیبه در سفرنامه ثبت شد');
      this.emitHud(true);
    } else if (nearObj.kind === 'shrine') {
      this.usedInteractives.add(nearObj.id);
      this.hp = this.maxHp;
      this.hpGhost = this.maxHp;
      this.pebbles = this.maxPebbles;
      this.stamina = 100;
      this.audio.playChime(true);
      this.spawnBurst(nearObj.x, this.getGroundY() + (nearObj.yOffset ?? 0) - 56, '#4cb4ac', 22, 150);
      this.showBanner(this.saveData.language === 'en' ? 'Vitality restored' : 'جان و آرامش بازیابی شد');
      this.emitHud(true);
    } else if (nearObj.kind === 'bell') {
      this.ringBell(nearObj.id, nearObj.x);
    } else if (nearObj.kind === 'seal') {
      this.lightSeal(nearObj);
    } else if (nearObj.kind === 'puzzle' && nearObj.puzzleId) {
      this.clearInputs();
      this.callbacks.onOpenPuzzle(nearObj.puzzleId);
    } else if (nearObj.kind === 'ally' && nearObj.dialogue) {
      this.clearInputs();
      this.callbacks.onStartDialogue(nearObj.dialogue);
    }
  }

  triggerInteract(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();

    // 1. Stealth takedown behind unaware enemy
    const takedownTarget = this.findStealthTakedownTarget();
    if (takedownTarget) {
      this.performStealthTakedown(takedownTarget);
      return;
    }

    // 2. Nearby interactive object
    const nearObj = this.findNearInteractive();
    const s = UI_STRINGS[this.saveData.language];
    if (nearObj) {
      this.executeInteractive(nearObj);
      return;
    }

    // 2.5 Shatter nearby hanging fire brazier
    const hb = this.findNearHangingBrazier();
    if (hb) {
      this.dropHangingBrazier(hb.id, hb.x, hb.height, hb.splashRadius);
      return;
    }

    // 3. Zone gate
    if (Math.abs(this.px - this.zone.gateX) < 76) {
      this.tryAdvanceGate();
    }
    void s;
  }

  private ringBell(id: string, x: number): void {
    const s = UI_STRINGS[this.saveData.language];
    this.bellRingTimers.set(id, 1.45);
    this.audio.playChime(true);
    this.spawnBurst(x, this.getGroundY() - 78, '#ecc06d', 16, 150);
    for (const e of this.enemies) {
      if (e.anim !== 'ko' && Math.abs(e.x - x) < 520) {
        e.distractX = x;
        e.distractTimer = 4.5;
      }
    }
    this.showBanner(s.bellRungBanner);
    this.emitHud(true);
  }

  private lightSeal(obj: InteractiveObject): void {
    if (this.usedInteractives.has(obj.id)) return;
    const s = UI_STRINGS[this.saveData.language];
    this.usedInteractives.add(obj.id);
    this.audio.playChime(true);
    this.spawnBurst(obj.x, this.getGroundY() + (obj.yOffset ?? 0) - 24, '#5dd6cc', 26, 210);
    this.callbacks.onEarnHonor(12);
    this.score += 180;
    const seals = this.zone.interactives.filter((i) => i.kind === 'seal');
    const allLit = seals.every((se) => this.usedInteractives.has(se.id));
    this.showBanner(allLit ? s.allSealsBanner : s.sealLitBanner);
    this.emitHud(true);
  }

  private dropHangingBrazier(id: string, x: number, height: number, radius: number): void {
    if (this.brokenBraziers.has(id)) return;
    const s = UI_STRINGS[this.saveData.language];
    const gy = this.getGroundY();
    this.brokenBraziers.add(id);
    this.trauma = Math.min(1, this.trauma + 0.65);
    this.hitstop = 0.08;
    this.audio.playHit(true, false);
    this.spawnBurst(x, gy - height * 0.4, '#ff9838', 24, 240);
    this.spawnBurst(x, gy - 18, '#ff5c28', 36, 310);
    this.spawnBurst(x, gy - 18, '#ffe082', 20, 210);
    // Leaves a blazing burning oil pool on the ground for 7s that burns enemies & player!
    this.activeFirePools.push({ x, width: Math.max(96, radius * 0.72), life: 7, maxLife: 7 });
    for (const e of this.enemies) {
      if (e.anim === 'ko') continue;
      if (isInsideBrazierBlast(x, radius, e.x)) {
        e.hp -= e.archetype === 'boss' ? 85 : 95;
        e.hitFlash = 0.3;
        e.anim = 'stagger';
        e.stateTimer = 1.65;
        e.animTime = 0;
        if (e.hp <= 0) {
          this.killEnemy(e, false);
        }
      }
    }
    this.showBanner(s.brazierDropBanner);
    this.emitHud(true);
  }

  private findNearHangingBrazier() {
    for (const hb of this.zone.hangingBraziers ?? []) {
      if (this.brokenBraziers.has(hb.id)) continue;
      if (Math.abs(this.px - hb.x) < 110) return hb;
    }
    return null;
  }

  private tryAdvanceGate(): void {
    const alive = this.enemies.filter((e) => e.anim !== 'ko').length;
    const puzzlePending = this.zone.interactives.some(
      (i) => i.kind === 'puzzle' && i.puzzleId && !this.saveData.solvedPuzzles.includes(i.puzzleId)
    );
    const sealsPending = this.zone.interactives.some(
      (i) => i.kind === 'seal' && !this.usedInteractives.has(i.id)
    );
    if (sealsPending) {
      this.showBanner(UI_STRINGS[this.saveData.language].gateLockedSealsBanner);
      return;
    }
    if (puzzlePending) {
      this.showBanner(
        this.saveData.language === 'en'
          ? 'Unlock the monument mechanism first'
          : 'ابتدا معمای این بنای تاریخی را حل کنید'
      );
      return;
    }
    if (alive > 0 && !this.zone.isStealthZone) {
      this.showBanner(
        this.saveData.language === 'en'
          ? 'Enemies remain on this terrace'
          : 'مزدوران سپاه خاکستر هنوز در این محوطه‌اند'
      );
      return;
    }
    this.completeCurrentZone();
  }

  private completeCurrentZone(): void {
    const ch = CHAPTERS[this.chapterIndex];
    const isLastZone = this.zoneIndex >= ch.zones.length - 1;
    const isFinalBoss = this.chapterIndex === CHAPTERS.length - 1 && isLastZone;

    const finishZone = () => {
      this.audio.playChime(true);
      if (!isLastZone) {
        this.loadZone(this.chapterIndex, this.zoneIndex + 1, true);
      } else {
        this.callbacks.onZoneCleared(this.chapterIndex, this.zoneIndex, isFinalBoss, {
          score: this.score,
          elapsedSec: Math.round(this.elapsedSec),
          parries: this.parryCount,
          stealth: this.stealthCount,
          defeated: this.defeatedCount,
          damageTaken: this.damageTaken,
        });
      }
    };

    if (this.zone.outroDialogue && this.zone.outroDialogue.length > 0) {
      this.clearInputs();
      this.callbacks.onStartDialogue(this.zone.outroDialogue, finishZone);
    } else {
      finishZone();
    }
  }

  setSaveData(save: SaveData): void {
    this.saveData = save;
    const nextMax = computeMaxHp(save.upgrades);
    if (nextMax > this.maxHp) {
      this.hp += nextMax - this.maxHp;
      this.hpGhost = this.hp;
    }
    this.maxHp = nextMax;
    this.emitHud(true);
  }

  setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase === 'paused') {
      this.audio.pauseMusic();
      this.clearInputs();
    } else if (phase === 'playing') {
      this.audio.resumeMusic();
      this.audio.setMode(this.zone.musicMode);
    } else if (phase === 'title') {
      this.audio.setMode('homayoun');
    } else if (phase === 'victory' || phase === 'chapterClear') {
      this.audio.setMode('mahour');
    }
    this.emitHud(true);
  }

  markPuzzleSolved(puzzleId: string): void {
    const p = PUZZLES[puzzleId];
    if (p) {
      this.score += p.rewardHonor * 10;
      this.spawnBurst(this.px, this.getGroundY() - 60, '#4cb4ac', 26, 200);
      this.showBanner(`معمای «${p.title}» گشوده شد`);
    }
    this.emitHud(true);
  }

  loadZone(chapterIndex: number, zoneIndex: number, playIntro: boolean): void {
    const found = getZoneByIndices(chapterIndex, zoneIndex);
    if (!found) return;
    this.chapterIndex = chapterIndex;
    this.zoneIndex = zoneIndex;
    this.zone = found.zone;

    this.maxHp = computeMaxHp(this.saveData.upgrades);
    this.hp = this.maxHp;
    this.hpGhost = this.maxHp;
    this.stamina = 100;
    this.pebbles = this.maxPebbles;

    this.px = this.zone.spawnX;
    this.pyOffset = 0;
    this.pvx = 0;
    this.pvy = 0;
    this.pFacing = 1;
    this.pAnim = 'idle';
    this.pAnimTime = 0;
    this.pHitFlash = 0;
    this.pInvulnTimer = 0.5;
    this.attackTimer = 0;
    this.attackBuffer = 0;
    this.jumpBuffer = 0;
    this.coyoteTimer = 0;
    this.counterWindow = 0;
    this.parryTimer = 0;
    this.dashTimer = 0;
    this.hitstop = 0;
    this.trauma = 0;
    this.slowMoTimer = 0;
    this.deathFlash = 0;
    this.pScaleX = 1;
    this.pScaleY = 1;
    this.combo = 0;
    this.comboStep = 1;
    this.comboResetTimer = 0;
    this.comboDecay = 0;
    this.score = 0;
    this.elapsedSec = 0;
    this.parryCount = 0;
    this.stealthCount = 0;
    this.defeatedCount = 0;
    this.damageTaken = 0;
    this.camX = 0;
    this.pendingDefeatTimer = 0;
    this.pendingVictoryTimer = 0;
    this.usedInteractives.clear();
    this.brokenBraziers.clear();
    this.bellRingTimers.clear();
    this.activeFirePools = [];
    this.seenCutscenes.clear();
    this.cutsceneTimer = 0;
    this.cutscenePanX = null;
    this.pendingCutsceneLines = null;
    this.chaseWallX = -260;
    this.burnTimer = 0;
    this.burnCooldown = 0;
    this.stealthLungeTimer = 0;
    this.companionX = Math.max(60, this.zone.spawnX + (this.zone.companion?.offsetX ?? -110));
    this.companionFacing = 1;
    this.companionMoving = false;
    this.companionStride = 0;
    this.companionAttackCd = 0.8;
    this.clearInputs();

    // Reset pools
    for (const p of this.particles) p.active = false;
    for (const pr of this.projectiles) pr.active = false;
    this.afterimages = [];
    this.afterimageTimer = 0;
    this.severShards = [];
    this.slashRings = [];
    this.slashLines = [];
    this.inkSplatters = [];
    this.touchSpeedMult = 1;

    // Spawn enemies
    this.enemies = this.zone.enemies.map((sp) => {
      const stats = getEnemyStats(sp.archetype, chapterIndex);
      return {
        id: sp.id,
        archetype: sp.archetype,
        x: sp.x,
        vx: 0,
        patrolMinX: sp.patrolMinX,
        patrolMaxX: sp.patrolMaxX,
        facing: sp.facing ?? -1,
        hp: stats.hp,
        maxHp: stats.hp,
        damage: stats.damage,
        speed: stats.speed,
        attackRange: stats.attackRange,
        windupDuration: stats.windup,
        sightRange: stats.sightRange,
        hasShield: stats.hasShield,
        honorReward: stats.honorReward,
        scoreReward: stats.scoreReward,
        isStealthGuard: Boolean(sp.isStealthGuard),
        anim: 'patrol',
        animTime: 0,
        stridePhase: Math.random() * Math.PI * 2,
        stateTimer: 0,
        attackCooldown: 0.6 + Math.random() * 0.6,
        hitFlash: 0,
        alertLevel: 0,
        scaleX: 1,
        scaleY: 1,
        didHitThisAttack: false,
        distractX: null,
        distractTimer: 0,
        bossPhase: 1,
        bossPattern: 0,
      };
    });

    this.initScarf();
    this.audio.setMode(this.zone.musicMode);

    if (playIntro && this.zone.introDialogue && this.zone.introDialogue.length > 0) {
      this.callbacks.onStartDialogue(this.zone.introDialogue);
    }
    this.emitHud(true);
  }

  restartZone(): void {
    this.loadZone(this.chapterIndex, this.zoneIndex, false);
    this.setPhase('playing');
  }

  startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTs) / 1000;
      this.lastTs = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private getWorldScale(): number {
    return computeViewportScale(this.height);
  }

  private getLogicalWidth(): number {
    return computeLogicalWidth(this.width, this.height);
  }

  private getGroundY(): number {
    return Math.round(LOGICAL_VIEW_HEIGHT * 0.88);
  }

  private showBanner(msg: string): void {
    this.bannerMessage = msg;
    this.bannerTimer = 2.6;
  }

  private update(dt: number): void {
    this.worldTime += dt;
    this.updateAmbientMotes(dt);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerMessage = null;
      }
    }

    // Visual effects always tick cleanly
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.hpGhost += (this.hp - this.hpGhost) * Math.min(1, dt * 4.5);
    this.updateParticles(dt);

    if (this.phase === 'title') {
      // Gentle living scarf & world motion on title background
      this.updateScarf(dt, this.getGroundY());
      return;
    }

    if (this.phase !== 'playing') {
      this.updateScarf(dt, this.getGroundY());
      return;
    }

    if (this.deathFlash > 0) {
      this.deathFlash = Math.max(0, this.deathFlash - dt * 5.2);
    }

    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }

    // Brief cinematic slow-motion time dilation on finishers & boss KOs
    let simDt = dt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      simDt = dt * 0.36;
    }

    this.elapsedSec += dt;
    dt = simDt;

    // Handle defeat delay beat
    if (this.pendingDefeatTimer > 0) {
      this.pendingDefeatTimer -= dt;
      this.pAnimTime += dt;
      if (this.pendingDefeatTimer <= 0) {
        const boss = this.enemies.find((e) => e.archetype === 'boss');
        this.callbacks.onDefeat({
          score: this.score,
          elapsedSec: Math.round(this.elapsedSec),
          parries: this.parryCount,
          stealth: this.stealthCount,
          defeated: this.defeatedCount,
          bossHpRemaining: boss && boss.anim !== 'ko' ? Math.max(0, Math.round(boss.hp)) : 0,
        });
      }
      return;
    }

    if (this.pendingVictoryTimer > 0) {
      this.pendingVictoryTimer -= dt;
      if (this.pendingVictoryTimer <= 0) {
        this.completeCurrentZone();
      }
      return;
    }

    // Cutscene cinematic pan phase
    if (this.cutsceneTimer > 0 && this.cutscenePanX !== null) {
      this.cutsceneTimer -= dt;
      const logicalW = this.getLogicalWidth();
      const panTarget = Math.max(
        0,
        Math.min(Math.max(0, this.zone.width - logicalW), this.cutscenePanX - logicalW * 0.45)
      );
      this.camX += (panTarget - this.camX) * Math.min(1, dt * 4.5);
      if (this.cutsceneTimer <= 0) {
        const lines = this.pendingCutsceneLines;
        this.pendingCutsceneLines = null;
        this.cutscenePanX = null;
        if (lines && lines.length > 0) {
          this.clearInputs();
          this.callbacks.onStartDialogue(lines);
        }
        this.emitHud(true);
      }
      return;
    }

    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updateCompanion(dt);
    this.updateFireHazards(dt);
    this.updateChaseWall(dt);
    this.updateCutsceneTriggers();
    this.updateProjectiles(dt);
    this.updateScarf(dt, this.getGroundY());

    // Tick echoing bell & active burning oil pool timers
    for (const [id, val] of this.bellRingTimers.entries()) {
      if (val - dt <= 0) this.bellRingTimers.delete(id);
      else this.bellRingTimers.set(id, val - dt);
    }
    for (const pool of this.activeFirePools) {
      pool.life -= dt;
    }
    this.activeFirePools = this.activeFirePools.filter((p) => p.life > 0);
    if (this.burnTimer > 0) this.burnTimer -= dt;
    if (this.burnCooldown > 0) this.burnCooldown -= dt;
    if (this.stealthLungeTimer > 0) this.stealthLungeTimer -= dt;

    // Afterimage ghost trail for dramatic dash & 8-frame katana strikes
    for (const a of this.afterimages) {
      a.alpha -= dt * 3.8;
    }
    this.afterimages = this.afterimages.filter((a) => a.alpha > 0.04);
    this.afterimageTimer -= dt;
    const isAction = this.dashTimer > 0 || this.attackTimer > 0 || Math.abs(this.pvx) > 340;
    if (isAction && this.afterimageTimer <= 0) {
      const pose: Afterimage['pose'] =
        this.pAnim === 'attack1'
          ? 'slash1'
          : this.pAnim === 'attack2'
          ? 'slash2'
          : this.pAnim === 'attack3'
          ? 'slashJump'
          : this.parryTimer > 0
          ? 'parry'
          : Math.floor(this.pStridePhase * 2) % 2 === 0
          ? 'runA'
          : 'runB';
      const tint =
        this.pAnim === 'attack3'
          ? 'rgba(232, 184, 75, 0.55)'
          : this.attackTimer > 0
          ? 'rgba(42, 180, 178, 0.45)'
          : 'rgba(130, 195, 225, 0.38)';
      this.afterimages.push({
        x: this.px,
        yOffset: this.pyOffset,
        facing: this.pFacing,
        pose,
        alpha: this.dashTimer > 0 ? 0.52 : 0.38,
        tint,
      });
      if (this.afterimages.length > 10) this.afterimages.shift();
      this.afterimageTimer = 0.025;
    }

    // Update stylized sever shards with gravity & stone bounce physics
    const gy = this.getGroundY();
    for (const sh of this.severShards) {
      sh.life -= dt;
      sh.vy += 1260 * dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.rot += sh.vRot * dt;
      if (sh.y >= gy - 6) {
        sh.y = gy - 6;
        if (sh.bounces < 2 && Math.abs(sh.vy) > 95) {
          sh.vy = -sh.vy * 0.42;
          sh.vx *= 0.68;
          sh.vRot *= 0.62;
          sh.bounces += 1;
          this.spawnBurst(sh.x, gy - 4, '#8f1d1b', 5, 110);
          this.inkSplatters.push({
            x: sh.x,
            y: gy + 2 + (Math.random() - 0.5) * 4,
            rx: 12 + Math.random() * 14,
            ry: 3 + Math.random() * 3,
            life: 4.5,
            maxLife: 4.5,
            color: Math.random() > 0.4 ? '#4d1012' : '#1b1116',
          });
          if (this.inkSplatters.length > 36) this.inkSplatters.shift();
        } else {
          sh.vy = 0;
          sh.vx *= 0.86;
          sh.vRot *= 0.8;
        }
      }
    }
    this.severShards = this.severShards.filter((s) => s.life > 0);

    // Update expanding sword impact shockwave rings
    for (const r of this.slashRings) {
      r.life -= dt;
      const t = 1 - Math.max(0, r.life / r.maxLife);
      r.r = r.maxR * (1 - Math.pow(1 - t, 3));
    }
    this.slashRings = this.slashRings.filter((r) => r.life > 0);

    // Update diagonal blazing samurai cut lines
    for (const sl of this.slashLines) {
      sl.life -= dt;
    }
    this.slashLines = this.slashLines.filter((sl) => sl.life > 0);

    // Fade stone ink splatters cleanly
    for (const sp of this.inkSplatters) {
      sp.life -= dt;
    }
    this.inkSplatters = this.inkSplatters.filter((sp) => sp.life > 0);

    // Smooth camera tracking against logical viewport width
    const logicalW = this.getLogicalWidth();
    const targetCam = Math.max(
      0,
      Math.min(Math.max(0, this.zone.width - logicalW), this.px - logicalW * 0.38)
    );
    this.camX += (targetCam - this.camX) * Math.min(1, dt * 7.2);

    if (this.comboDecay > 0) {
      this.comboDecay -= dt;
      if (this.comboDecay <= 0) this.combo = 0;
    }

    if (this.worldTime - this.lastHudEmit > 0.08) {
      this.emitHud(false);
    }
  }

  private isPlayerHidden(): boolean {
    const crouching = this.isCrouching();
    if (!crouching) return false;
    return this.zone.coverSpots.some((c) => Math.abs(this.px - c.x) <= c.width * 0.56);
  }

  private isCrouching(): boolean {
    return (
      this.pyOffset === 0 &&
      this.dashTimer <= 0 &&
      this.attackTimer <= 0 &&
      (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') || this.touch.crouch)
    );
  }

  private updatePlayer(dt: number): void {
    const moveLeft = this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft') || this.touch.left;
    const moveRight = this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight') || this.touch.right;
    const inputDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    this.stamina = Math.min(100, this.stamina + dt * 28);
    this.pHitFlash = Math.max(0, this.pHitFlash - dt);
    this.pInvulnTimer = Math.max(0, this.pInvulnTimer - dt);
    this.parryTimer = Math.max(0, this.parryTimer - dt);
    this.parryCooldown = Math.max(0, this.parryCooldown - dt);
    this.counterWindow = Math.max(0, this.counterWindow - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    if (this.comboResetTimer <= 0) this.comboStep = 1;

    // Exponential squash/stretch damping
    this.pScaleX += (1 - this.pScaleX) * Math.min(1, dt * 14);
    this.pScaleY += (1 - this.pScaleY) * Math.min(1, dt * 14);

    if (this.pyOffset === 0) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBuffer > 0) {
      this.jumpBuffer -= dt;
      if (this.coyoteTimer > 0 && this.dashTimer <= 0) {
        this.pvy = JUMP_VEL;
        this.pyOffset = -1;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
        this.pScaleX = 0.84;
        this.pScaleY = 1.2;
        this.audio.playJump();
        this.spawnBurst(this.px, this.getGroundY(), '#d8c4a0', 5, 80);
      }
    }

    // Consume buffered attack
    if (this.attackBuffer > 0 && this.attackTimer <= 0 && this.dashTimer <= 0) {
      this.attackBuffer = 0;
      this.startPlayerAttack();
    } else if (this.attackBuffer > 0) {
      this.attackBuffer -= dt;
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const speed = computeDashDistance(this.saveData.upgrades) / 0.19;
      this.pvx = this.pFacing * speed;
      this.pAnim = 'dash';
      this.pAnimTime += dt;
    } else if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      this.pAnimTime += dt;
      this.pvx *= 0.82;
      if (inputDir !== 0 && this.attackTimer > 0.16) {
        this.pFacing = inputDir as 1 | -1;
      }
      this.checkPlayerSlashHits();
    } else if (this.parryTimer > 0) {
      this.pvx *= 0.78;
      this.pAnim = 'parry';
      this.pAnimTime += dt;
    } else {
      const crouching = this.isCrouching();
      const usingTouch = this.touch.left || this.touch.right;
      const targetSpeed =
        computeMoveSpeed(this.saveData.upgrades, crouching) *
        (usingTouch ? this.touchSpeedMult : 1);
      if (inputDir !== 0) {
        this.pFacing = inputDir as 1 | -1;
        this.pvx = inputDir * targetSpeed;
      } else {
        this.pvx *= Math.pow(0.001, dt);
        if (Math.abs(this.pvx) < 4) this.pvx = 0;
      }

      if (this.pyOffset < 0) {
        this.pAnim = this.pvy < 0 ? 'jump' : 'fall';
      } else if (crouching) {
        this.pAnim = 'crouch';
        if (Math.abs(this.pvx) > 12) {
          this.pStridePhase += Math.abs(this.pvx) * dt * 0.055;
        }
      } else if (Math.abs(this.pvx) > 15) {
        this.pAnim = 'run';
        this.pStridePhase += Math.abs(this.pvx) * dt * 0.042;
      } else {
        this.pAnim = 'idle';
      }
      this.pAnimTime += dt;
    }

    // Integrate X
    this.px += this.pvx * dt;
    this.px = Math.max(46, Math.min(this.zone.width - 46, this.px));

    // Integrate Y with one-way elevated stone platforms!
    const prevYOffset = this.pyOffset;
    const droppingDown = this.isCrouching() && this.keysHeld.has('Space');
    const plats = this.zone.platforms ?? [];
    const standingOnPlatform =
      this.pyOffset < 0 &&
      this.pvy === 0 &&
      plats.some((p) => Math.abs(this.px - p.x) <= p.width * 0.48 && Math.abs(this.pyOffset - -p.elevation) < 6);

    if (this.pyOffset < 0 && (!standingOnPlatform || droppingDown)) {
      this.pvy += GRAVITY * dt;
    } else if (this.pvy < 0) {
      this.pvy += GRAVITY * dt;
    }

    if (this.pvy !== 0) {
      this.pyOffset += this.pvy * dt;
      const landY = resolvePlatformLanding({
        playerX: this.px,
        prevYOffset,
        nextYOffset: this.pyOffset,
        vy: this.pvy,
        droppingDown,
        platforms: plats,
      });
      if (landY !== null) {
        this.pyOffset = landY;
        this.pvy = 0;
        this.coyoteTimer = 0.12;
        this.pScaleX = 1.18;
        this.pScaleY = 0.84;
        this.spawnBurst(this.px, this.getGroundY() + landY, '#cbb694', 5, 80);
      } else if (this.pyOffset >= 0) {
        this.pyOffset = 0;
        this.pvy = 0;
        this.pScaleX = 1.2;
        this.pScaleY = 0.8;
        this.spawnBurst(this.px, this.getGroundY(), '#cbb694', 6, 90);
      }
    }

    // Auto-ignite lotus seals on walking across them on the matching terrace
    for (const obj of this.zone.interactives) {
      if (
        obj.kind === 'seal' &&
        !this.usedInteractives.has(obj.id) &&
        Math.abs(this.px - obj.x) < 44 &&
        Math.abs(this.pyOffset - (obj.yOffset ?? 0)) < 48
      ) {
        this.lightSeal(obj);
      }
    }

    // Auto-hint gate completion on walk-through
    if (Math.abs(this.px - this.zone.gateX) < 34) {
      const alive = this.enemies.filter((e) => e.anim !== 'ko').length;
      const bossDead = !this.zone.enemies.some((e) => e.archetype === 'boss') || alive === 0;
      const puzzlePending = this.zone.interactives.some(
        (i) => i.kind === 'puzzle' && i.puzzleId && !this.saveData.solvedPuzzles.includes(i.puzzleId)
      );
      const sealsPending = this.zone.interactives.some(
        (i) => i.kind === 'seal' && !this.usedInteractives.has(i.id)
      );
      if (bossDead && !puzzlePending && !sealsPending && (alive === 0 || this.zone.isStealthZone)) {
        this.tryAdvanceGate();
      }
    }
  }

  private startPlayerAttack(): void {
    const step = this.comboStep;
    this.attackTimer = step === 3 ? 0.34 : 0.23;
    this.pAnim = step === 1 ? 'attack1' : step === 2 ? 'attack2' : 'attack3';
    this.pAnimTime = 0;
    this.attackHitIds.clear();
    // Forward lunge feel
    this.pvx = this.pFacing * (step === 3 ? 220 : 120);
    this.pScaleX = 1.12;
    this.pScaleY = 0.92;
    this.comboStep = step === 1 ? 2 : step === 2 ? 3 : 1;
    this.comboResetTimer = 0.65;
    this.audio.playSlash(step);
  }

  private checkPlayerSlashHits(): void {
    const usedStep: 1 | 2 | 3 =
      this.pAnim === 'attack1' ? 1 : this.pAnim === 'attack2' ? 2 : 3;
    const reach = usedStep === 3 ? 112 : 90;
    const activeWindow = this.pAnimTime >= 0.04 && this.pAnimTime <= 0.2;
    if (!activeWindow) return;

    const gy = this.getGroundY();

    for (const enemy of this.enemies) {
      if (enemy.anim === 'ko' || this.attackHitIds.has(enemy.id)) continue;
      const dx = enemy.x - this.px;
      const inFront = (this.pFacing === 1 && dx >= -18 && dx <= reach) || (this.pFacing === -1 && dx <= 18 && dx >= -reach);
      if (!inFront || Math.abs(this.pyOffset) > 78) continue;

      this.attackHitIds.add(enemy.id);
      const raw = computeAttackDamage(
        usedStep,
        this.saveData.upgrades,
        this.counterWindow > 0,
        false
      );
      const res = resolveEnemyHit({
        rawDamage: raw,
        enemyHasShield: enemy.hasShield,
        enemyStaggered: enemy.anim === 'stagger',
        attackerX: this.px,
        enemyX: enemy.x,
        enemyFacing: enemy.facing,
      });

      enemy.hp -= res.finalDamage;
      enemy.hitFlash = 0.1;
      enemy.alertLevel = 100;
      enemy.scaleX = 0.84;
      enemy.scaleY = 1.18;
      enemy.x += this.pFacing * (res.blocked ? 12 : usedStep === 3 ? 34 : 18);

      if (res.blocked) {
        this.audio.playHit(false, true);
        this.spawnBurst(enemy.x - this.pFacing * 18, gy - 54, '#e6c57a', 10, 170);
        this.showBanner('سپر آهنین! با جاخالی به پشت دشمن بروید');
      } else {
        this.combo += 1;
        this.comboDecay = 3.2;
        this.hitstop = usedStep === 3 ? 0.065 : 0.035;
        this.trauma = Math.min(1, this.trauma + (usedStep === 3 ? 0.36 : 0.18));
        this.audio.playHit(usedStep === 3, false);
        this.spawnBurst(enemy.x, gy - 52, usedStep === 3 ? '#ff9d5c' : '#fff0cf', usedStep === 3 ? 18 : 11, 220);

        if (enemy.hp <= 0) {
          this.killEnemy(enemy, false);
        } else if (enemy.anim !== 'stagger' && enemy.archetype !== 'boss') {
          enemy.anim = 'hurt';
          enemy.animTime = 0;
          enemy.stateTimer = 0.24;
        }
      }
      this.emitHud(true);
    }
  }

  private findStealthTakedownTarget(): EnemyRuntime | null {
    for (const enemy of this.enemies) {
      if (enemy.anim === 'ko' || enemy.archetype === 'boss') continue;
      if (enemy.alertLevel >= 75) continue;
      const dx = enemy.x - this.px;
      const dist = Math.abs(dx);
      const behind = (enemy.facing === 1 && dx >= 0) || (enemy.facing === -1 && dx <= 0);
      if (dist <= 72 && (behind || this.isPlayerHidden())) {
        return enemy;
      }
    }
    return null;
  }

  private performStealthTakedown(enemy: EnemyRuntime): void {
    this.stealthCount += 1;
    this.pFacing = enemy.x >= this.px ? 1 : -1;
    this.pAnim = 'attack3';
    this.stealthLungeTimer = 0.28;
    this.pAnimTime = 0.06;
    this.attackTimer = 0.2;
    this.hitstop = 0.075;
    this.trauma = Math.min(1, this.trauma + 0.32);
    this.audio.playHit(true, false);
    this.spawnBurst(enemy.x, this.getGroundY() - 56, '#4cb4ac', 20, 220);
    this.killEnemy(enemy, true);
    this.showBanner(this.saveData.language === 'en' ? 'Silent takedown' : 'ضربه خاموش');
  }

  private killEnemy(enemy: EnemyRuntime, stealth: boolean): void {
    enemy.hp = 0;
    enemy.anim = 'ko';
    enemy.animTime = 0;
    this.defeatedCount += 1;
    const pts = computeComboScore(enemy.scoreReward + (stealth ? 120 : 0), this.combo + 1);
    this.score += pts;
    this.callbacks.onEarnHonor(enemy.honorReward + (stealth ? 8 : 0));

    const gy = this.getGroundY();
    const isBoss = enemy.archetype === 'boss';
    const isHeavy = isBoss || this.pAnim === 'attack3';
    const strikeDir: 1 | -1 = this.px <= enemy.x ? 1 : -1;
    const cutAngle =
      this.pAnim === 'attack2' ? 0.36 : this.pAnim === 'attack3' ? -0.44 : -0.28;
    enemy.koDir = strikeDir;
    enemy.koCutAngle = cutAngle;

    // Dramatic samurai ink-cinema burst, double shockwave ring & ground splatter!
    this.spawnBurst(enemy.x, gy - 84, '#d92824', 34, 380);
    this.spawnBurst(enemy.x, gy - 76, '#ffbd66', 22, 310);
    this.spawnBurst(enemy.x, gy - 70, '#180f14', 22, 260);
    this.slashRings.push(
      {
        x: enemy.x,
        y: gy - 88,
        r: 14,
        maxR: isBoss ? 260 : 148,
        life: isBoss ? 0.46 : 0.32,
        maxLife: isBoss ? 0.46 : 0.32,
        color: stealth ? '#5dd6cc' : '#ffcf74',
      },
      {
        x: enemy.x,
        y: gy - 88,
        r: 6,
        maxR: isBoss ? 190 : 104,
        life: isBoss ? 0.34 : 0.22,
        maxLife: isBoss ? 0.34 : 0.22,
        color: '#e0392f',
      }
    );

    // Blazing diagonal samurai slash-cut streaks across the enemy!
    this.slashLines.push({
      x: enemy.x,
      y: gy - (isBoss ? 132 : 96),
      angle: strikeDir * cutAngle,
      len: isBoss ? 480 : 320,
      life: isBoss ? 0.42 : 0.28,
      maxLife: isBoss ? 0.42 : 0.28,
      color: stealth ? '#5dd6cc' : '#ffbe5c',
    });

    // Immediate stone terrace ink splatter beneath finishing blow
    for (let i = 0; i < (isBoss ? 6 : 3); i++) {
      this.inkSplatters.push({
        x: enemy.x + strikeDir * (12 + Math.random() * 72) - 18,
        y: gy + 2 + (Math.random() - 0.5) * 8,
        rx: 14 + Math.random() * 20,
        ry: 3.5 + Math.random() * 3.5,
        life: 5.2,
        maxLife: 5.2,
        color: i % 2 === 0 ? '#5c1113' : '#1b1116',
      });
    }

    // Stylized tumbling mask/helm, armored arm/leg silhouettes, pauldron & broken scimitar!
    const impulses = computeSeverShardImpulses(strikeDir, isHeavy);
    for (const imp of impulses) {
      this.severShards.push({
        kind: imp.kind,
        x: enemy.x + (Math.random() - 0.5) * 18,
        y: gy - (imp.kind === 'helm' ? 136 : imp.kind === 'leg' ? 42 : 90),
        vx: imp.vx,
        vy: imp.vy,
        rot: Math.random() * Math.PI,
        vRot: imp.vRot,
        life: isBoss ? 4.5 : 3.2,
        maxLife: isBoss ? 4.5 : 3.2,
        scale: isBoss ? 1.5 : 1.14,
        isBoss,
        bounces: 0,
      });
    }
    if (this.severShards.length > 30) {
      this.severShards.splice(0, this.severShards.length - 30);
    }

    // Punchy hitstop, brief crimson-gold impact flash, slow-mo finisher & camera kick!
    this.hitstop = Math.max(this.hitstop, isBoss ? 0.19 : 0.105);
    this.slowMoTimer = Math.max(this.slowMoTimer, computeKillSlowMo(isBoss, isHeavy, stealth));
    this.deathFlash = isBoss ? 0.72 : isHeavy || stealth ? 0.42 : 0.28;
    this.trauma = Math.min(1, this.trauma + (isBoss ? 0.95 : 0.52));

    // Check if boss defeated
    if (isBoss) {
      this.pendingVictoryTimer = 1.65;
      this.showBanner('تاریک‌پیشه شکست خورد — سپیده‌دم نزدیک است');
    }
    this.emitHud(true);
  }

  private updateEnemies(dt: number): void {
    const gy = this.getGroundY();
    const hidden = this.isPlayerHidden();
    const crouching = this.isCrouching();

    // Attack token pool: max 2 simultaneous melee attackers so crowds remain fair
    let activeAttackers = this.enemies.filter(
      (e) => e.anim === 'windup' || e.anim === 'attack'
    ).length;

    for (const e of this.enemies) {
      e.animTime += dt;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      e.scaleX += (1 - e.scaleX) * Math.min(1, dt * 12);
      e.scaleY += (1 - e.scaleY) * Math.min(1, dt * 12);

      if (e.anim === 'ko') {
        // Rising crimson/ash wisps as split halves dissolve into air
        const maxKo = e.archetype === 'boss' ? 1.55 : 1.05;
        if (e.animTime < maxKo && Math.random() < dt * 22) {
          this.spawnBurst(
            e.x + (Math.random() - 0.5) * 44,
            gy - 40 - Math.random() * 88,
            Math.random() > 0.35 ? '#261419' : '#d64532',
            1,
            95
          );
        }
        continue;
      }

      if (e.archetype === 'boss' && e.bossPhase === 1 && e.hp <= e.maxHp * 0.5) {
        e.bossPhase = 2;
        e.speed *= 1.18;
        e.windupDuration = Math.max(0.42, e.windupDuration - 0.1);
        this.trauma = 0.6;
        this.spawnBurst(e.x, gy - 72, '#ff7838', 30, 260);
        this.showBanner('مرحله دوم نبرد: شعله خاکستر زبانه کشید!');
      }

      if (e.anim === 'stagger' || e.anim === 'hurt' || e.anim === 'recover') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.anim = e.alertLevel >= 70 ? 'chase' : 'patrol';
          e.animTime = 0;
        }
        continue;
      }

      // Distraction pebble investigation
      if (e.distractTimer > 0 && e.distractX !== null && e.alertLevel < 80) {
        e.distractTimer -= dt;
        const dx = e.distractX - e.x;
        e.facing = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > 22) {
          e.x += e.facing * e.speed * 0.62 * dt;
          e.stridePhase += Math.abs(e.speed * 0.62) * dt * 0.04;
          e.anim = 'patrol';
        } else {
          e.anim = 'idle';
        }
        if (e.distractTimer <= 0) e.distractX = null;
        continue;
      }

      // Stealth vision update
      const det = checkStealthDetection({
        enemyX: e.x,
        enemyFacing: e.facing,
        sightRange: e.sightRange,
        playerX: this.px,
        playerHidden: hidden,
        playerCrouching: crouching,
      });

      if (!e.isStealthGuard && Math.abs(this.px - e.x) < 420) {
        e.alertLevel = 100;
      } else {
        e.alertLevel = Math.max(0, Math.min(100, e.alertLevel + det.detectionRate * dt));
      }

      const dx = this.px - e.x;
      const dist = Math.abs(dx);

      if (e.anim === 'windup') {
        e.facing = dx >= 0 ? 1 : -1;
        if (e.animTime >= e.windupDuration) {
          e.anim = 'attack';
          e.animTime = 0;
          e.didHitThisAttack = false;
        }
        continue;
      }

      if (e.anim === 'attack') {
        if (!e.didHitThisAttack && e.animTime >= 0.05 && e.animTime <= 0.16) {
          if (e.archetype === 'archer') {
            e.didHitThisAttack = true;
            this.spawnProjectile({
              x: e.x + e.facing * 24,
              y: gy - 58,
              vx: e.facing * 410,
              vy: -20,
              fromPlayer: false,
              kind: 'arrow',
              damage: e.damage,
              life: 2.2,
            });
            this.audio.playSlash(1);
          } else {
            // Boss phase 2 occasionally launches flame wave
            if (e.archetype === 'boss' && e.bossPhase >= 2 && e.bossPattern % 2 === 1 && dist > 120) {
              e.didHitThisAttack = true;
              this.spawnProjectile({
                x: e.x + e.facing * 36,
                y: gy - 54,
                vx: e.facing * 380,
                vy: 0,
                fromPlayer: false,
                kind: 'ember',
                damage: 1,
                life: 2.0,
              });
            }
            if (dist <= e.attackRange + 26 && Math.abs(this.pyOffset) < 62) {
              e.didHitThisAttack = true;
              this.resolveHitOnPlayer(e);
            }
          }
        }
        if (e.animTime >= 0.28) {
          e.anim = 'recover';
          e.animTime = 0;
          e.stateTimer = e.archetype === 'boss' ? 0.5 : 0.65;
          e.attackCooldown = e.archetype === 'boss' ? 1.05 : 1.35;
          e.bossPattern += 1;
        }
        continue;
      }

      // Patrol when unaware
      if (e.alertLevel < 65) {
        e.anim = 'patrol';
        const patrolSpeed = e.speed * 0.42;
        e.x += e.facing * patrolSpeed * dt;
        e.stridePhase += patrolSpeed * dt * 0.04;
        if (e.x <= e.patrolMinX) {
          e.x = e.patrolMinX;
          e.facing = 1;
        } else if (e.x >= e.patrolMaxX) {
          e.x = e.patrolMaxX;
          e.facing = -1;
        }
        continue;
      }

      // Chase & attack policies by archetype
      e.facing = dx >= 0 ? 1 : -1;
      if (e.archetype === 'archer') {
        if (dist < 190) {
          e.x -= e.facing * e.speed * 0.85 * dt;
          e.stridePhase += e.speed * 0.85 * dt * 0.04;
          e.anim = 'chase';
        } else if (dist > e.attackRange) {
          e.x += e.facing * e.speed * dt;
          e.stridePhase += e.speed * dt * 0.04;
          e.anim = 'chase';
        } else if (e.attackCooldown <= 0 && activeAttackers < 3) {
          e.anim = 'windup';
          e.animTime = 0;
          activeAttackers += 1;
        } else {
          e.anim = 'idle';
        }
      } else {
        if (dist > e.attackRange - 6) {
          e.x += e.facing * e.speed * dt;
          e.stridePhase += e.speed * dt * 0.042;
          e.anim = 'chase';
        } else if (e.attackCooldown <= 0 && activeAttackers < 2) {
          e.anim = 'windup';
          e.animTime = 0;
          activeAttackers += 1;
        } else {
          e.anim = 'idle';
        }
      }

      e.x = Math.max(54, Math.min(this.zone.width - 54, e.x));
    }
  }

  private resolveHitOnPlayer(attacker: EnemyRuntime): void {
    const gy = this.getGroundY();
    if (isPerfectParry(this.parryTimer, true)) {
      this.parryCount += 1;
      this.counterWindow = 1.1;
      this.parryTimer = 0;
      this.parryCooldown = 0.08;
      attacker.anim = 'stagger';
      attacker.animTime = 0;
      attacker.stateTimer = 1.65;
      attacker.hitFlash = 0.14;
      this.hitstop = 0.085;
      this.trauma = Math.min(1, this.trauma + 0.45);
      this.score += 90;
      this.audio.playParryClang();
      this.spawnBurst((this.px + attacker.x) / 2, gy - 58, '#e8f4f8', 22, 260);
      this.showBanner('دفاع دقیق! فرصت ضدحمله');
      this.emitHud(true);
      return;
    }

    this.applyDamageToPlayer(attacker.damage, attacker.x);
  }

  private applyDamageToPlayer(amount: number, sourceX: number): void {
    if (this.pInvulnTimer > 0 || this.pendingDefeatTimer > 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.damageTaken += amount;
    this.pInvulnTimer = 0.72;
    this.pHitFlash = 0.16;
    this.combo = 0;
    this.trauma = Math.min(1, this.trauma + 0.48);
    this.hitstop = 0.048;
    const pushDir = this.px >= sourceX ? 1 : -1;
    this.pvx = pushDir * 240;
    this.pAnim = 'hurt';
    this.pAnimTime = 0;
    this.audio.playHurt();
    this.spawnBurst(this.px, this.getGroundY() - 52, '#d9533f', 16, 200);

    if (this.hp <= 0) {
      this.pAnim = 'ko';
      this.pAnimTime = 0;
      this.pendingDefeatTimer = 0.75;
    }
    this.emitHud(true);
  }

  private updateFireHazards(dt: number): void {
    const fires: { x: number; radius: number }[] = [];
    for (const h of this.zone.hazards ?? []) {
      fires.push({ x: h.x, radius: h.width * 0.42 });
    }
    for (const pool of this.activeFirePools) {
      fires.push({ x: pool.x, radius: pool.width * 0.44 });
    }
    // Grounded flaming braziers also burn if Kenji walks directly into them!
    for (const prop of this.zone.props) {
      if (prop.kind === 'brazier') {
        fires.push({ x: prop.x, radius: 24 });
      }
    }
    if (fires.length === 0) return;

    // Player fire burn check
    if (
      this.burnCooldown <= 0 &&
      checkFireHazardHit({ targetX: this.px, targetYOffset: this.pyOffset, fires })
    ) {
      this.burnTimer = 0.9;
      this.burnCooldown = 1.05;
      const closest = fires.reduce((a, b) => (Math.abs(a.x - this.px) < Math.abs(b.x - this.px) ? a : b));
      this.applyDamageToPlayer(1, closest.x);
      this.spawnBurst(this.px, this.getGroundY() + this.pyOffset - 40, '#ff8e32', 14, 180);
      this.showBanner(this.saveData.language === 'en' ? 'Burned by flames!' : 'در شعله آتش سوختید!');
    }

    // Active dropped oil pools also burn enemies standing inside them
    for (const e of this.enemies) {
      if (e.anim === 'ko') continue;
      for (const pool of this.activeFirePools) {
        if (Math.abs(e.x - pool.x) <= pool.width * 0.48) {
          e.hp -= 18 * dt;
          if (e.hp <= 0) this.killEnemy(e, false);
        }
      }
    }
  }

  private updateCompanion(dt: number): void {
    const comp = this.zone.companion;
    if (!comp) return;
    const targetX = Math.max(60, Math.min(this.zone.width - 140, this.px + comp.offsetX * this.pFacing));
    const dx = targetX - this.companionX;
    if (Math.abs(dx) > 22) {
      const step = Math.sign(dx) * Math.min(Math.abs(dx), 235 * dt);
      this.companionX += step;
      this.companionFacing = dx >= 0 ? 1 : -1;
      this.companionMoving = true;
      this.companionStride += Math.abs(step) * 0.045;
    } else {
      this.companionMoving = false;
      this.companionFacing = this.pFacing;
    }

    if (this.companionAttackCd > 0) this.companionAttackCd -= dt;
    if (comp.canAssistCombat && this.companionAttackCd <= 0) {
      const closeEnemy = this.enemies.find(
        (e) => e.anim !== 'ko' && e.archetype !== 'boss' && Math.abs(e.x - this.companionX) < 95
      );
      if (closeEnemy) {
        this.companionFacing = closeEnemy.x >= this.companionX ? 1 : -1;
        this.companionAttackCd = 2.6;
        closeEnemy.hp -= 14;
        closeEnemy.hitFlash = 0.2;
        closeEnemy.anim = 'stagger';
        closeEnemy.stateTimer = 0.45;
        this.spawnBurst(closeEnemy.x, this.getGroundY() - 78, '#ecc06d', 12, 160);
        if (closeEnemy.hp <= 0) this.killEnemy(closeEnemy, false);
      }
    }
  }

  private updateChaseWall(dt: number): void {
    const speed = this.zone.chaseWallSpeed;
    if (!speed) return;
    this.chaseWallX += speed * dt;
    if (this.px < this.chaseWallX + 24) {
      this.burnTimer = 1.0;
      this.applyDamageToPlayer(1, this.chaseWallX - 60);
      this.pvx = 390; // shove Kenji forward so he has a thrilling chance to keep fleeing!
      this.showBanner(this.saveData.language === 'en' ? 'Run! The fire catches up!' : 'بگریز! دیوار آتش نزدیک می‌شود!');
    }
  }

  private updateCutsceneTriggers(): void {
    for (const cs of this.zone.cutscenes ?? []) {
      if (this.seenCutscenes.has(cs.id)) continue;
      if (this.px >= cs.triggerX) {
        this.seenCutscenes.add(cs.id);
        this.cutsceneTimer = 0.95;
        this.cutscenePanX = cs.panToX;
        this.pendingCutsceneLines = cs.lines;
        this.clearInputs();
        this.emitHud(true);
        return;
      }
    }
  }

  private spawnProjectile(p: Omit<Projectile, 'active'>): void {
    const slot = this.projectiles.find((pr) => !pr.active);
    if (!slot) return;
    Object.assign(slot, p, { active: true });
  }

  private updateProjectiles(dt: number): void {
    const gy = this.getGroundY();
    for (const pr of this.projectiles) {
      if (!pr.active) continue;
      pr.life -= dt;
      if (pr.kind === 'pebble') pr.vy += 880 * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.life <= 0 || pr.x < 0 || pr.x > this.zone.width) {
        pr.active = false;
        continue;
      }

      // Pebble hits hanging brazier or temple bell in midair!
      if (pr.kind === 'pebble') {
        let triggered = false;
        for (const hb of this.zone.hangingBraziers ?? []) {
          if (this.brokenBraziers.has(hb.id)) continue;
          const by = gy - hb.height;
          if (Math.abs(pr.x - hb.x) < 42 && Math.abs(pr.y - by) < 58) {
            pr.active = false;
            this.dropHangingBrazier(hb.id, hb.x, hb.height, hb.splashRadius);
            triggered = true;
            break;
          }
        }
        if (triggered) continue;
        for (const obj of this.zone.interactives) {
          if (obj.kind === 'bell' && Math.abs(pr.x - obj.x) < 38 && Math.abs(pr.y - (gy - 70)) < 56) {
            pr.active = false;
            this.ringBell(obj.id, obj.x);
            triggered = true;
            break;
          }
        }
        if (triggered) continue;
      }

      if (pr.kind === 'pebble' && pr.y >= gy - 4) {
        pr.active = false;
        this.audio.playPebble();
        this.spawnBurst(pr.x, gy - 4, '#e6d3ad', 7, 90);
        // Distract nearest guard
        for (const e of this.enemies) {
          if (e.anim !== 'ko' && Math.abs(e.x - pr.x) < 340) {
            e.distractX = pr.x;
            e.distractTimer = 3.2;
          }
        }
        continue;
      }

      if (!pr.fromPlayer) {
        const hitDist = Math.abs(pr.x - this.px);
        const py = gy + this.pyOffset - 46;
        if (hitDist < 26 && Math.abs(pr.y - py) < 42) {
          pr.active = false;
          if (isPerfectParry(this.parryTimer, true)) {
            this.parryCount += 1;
            this.audio.playParryClang();
            this.spawnBurst(this.px + this.pFacing * 18, py, '#e8f4f8', 16, 220);
            this.showBanner('تیر دشمن منحرف شد!');
          } else {
            this.applyDamageToPlayer(pr.damage, pr.x);
          }
        }
      }
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - 60;
      p.life = 0.25 + Math.random() * 0.35;
      p.maxLife = p.life;
      p.size = 2 + Math.random() * 3.8;
      p.color = color;
      p.gravity = 420;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  private updateAmbientMotes(dt: number): void {
    for (const m of this.ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < -0.05) m.x = 1.05;
      if (m.y > 1.05) m.y = -0.05;
    }
  }

  private updateScarf(dt: number, gy: number): void {
    if (this.scarfNodes.length === 0) return;
    const anchorX = this.px - this.pFacing * 4;
    const anchorY = gy + this.pyOffset - (this.isCrouching() ? 64 : 88);
    this.scarfNodes[0].x = anchorX;
    this.scarfNodes[0].y = anchorY;

    const windX = -this.pFacing * 28 - this.pvx * 0.08;
    for (let i = 1; i < this.scarfNodes.length; i++) {
      const prev = this.scarfNodes[i - 1];
      const curr = this.scarfNodes[i];
      curr.x += (windX + Math.sin(this.worldTime * 5 + i) * 14) * dt;
      curr.y += (Math.cos(this.worldTime * 4 + i * 0.9) * 18 + 12) * dt;
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dist = Math.hypot(dx, dy) || 1;
      const seg = 8.5;
      if (dist > seg) {
        curr.x = prev.x + (dx / dist) * seg;
        curr.y = prev.y + (dy / dist) * seg;
      }
    }
  }

  private findNearInteractive(): InteractiveObject | null {
    for (const obj of this.zone.interactives) {
      if (obj.kind === 'codex' && this.usedInteractives.has(obj.id)) continue;
      if (obj.kind === 'shrine' && this.usedInteractives.has(obj.id)) continue;
      if (obj.kind === 'seal' && this.usedInteractives.has(obj.id)) continue;
      if (obj.kind === 'puzzle' && obj.puzzleId && this.saveData.solvedPuzzles.includes(obj.puzzleId)) {
        continue;
      }
      if (Math.abs(this.px - obj.x) < 76 && Math.abs(this.pyOffset - (obj.yOffset ?? 0)) < 68) {
        return obj;
      }
    }
    return null;
  }

  private emitHud(force: boolean): void {
    if (!force && this.worldTime - this.lastHudEmit < 0.08) return;
    this.lastHudEmit = this.worldTime;

    const lang = this.saveData.language;
    const s = UI_STRINGS[lang];
    const ch = CHAPTERS[this.chapterIndex];
    const boss = this.enemies.find((e) => e.archetype === 'boss');
    const maxAlert = this.enemies.reduce((m, e) => (e.anim === 'ko' ? m : Math.max(m, e.alertLevel)), 0);
    const hidden = this.isPlayerHidden();
    const stealthState: HudSnapshot['stealthState'] =
      maxAlert >= 75 ? 'alert' : maxAlert >= 20 ? 'suspicious' : hidden ? 'hidden' : 'clear';

    let nearPrompt: HudSnapshot['nearPrompt'] = null;
    const td = this.findStealthTakedownTarget();
    if (td) {
      nearPrompt = { id: 'td_' + td.id, label: s.takedownPrompt, kind: 'takedown' };
    } else {
      const obj = this.findNearInteractive();
      if (obj) {
        const promptLabel =
          obj.kind === 'bell'
            ? s.ringBellPrompt
            : obj.kind === 'seal'
            ? s.lightSealPrompt
            : lang === 'en'
            ? s.interactPrompt
            : obj.label;
        nearPrompt = { id: obj.id, label: promptLabel, kind: obj.kind };
      } else {
        const hb = this.findNearHangingBrazier();
        if (hb) {
          nearPrompt = { id: hb.id, label: s.dropBrazierPrompt, kind: 'dropBrazier' };
        } else if (Math.abs(this.px - this.zone.gateX) < 88) {
          nearPrompt = {
            id: 'gate',
            label: lang === 'en' ? s.nextChapterBtn : this.zone.gateLabel,
            kind: 'gate',
          };
        }
      }
    }

    const seals = this.zone.interactives.filter((i) => i.kind === 'seal');
    const sealsLit = seals.filter((se) => this.usedInteractives.has(se.id)).length;

    this.callbacks.onHudUpdate({
      phase: this.phase,
      chapterIndex: this.chapterIndex,
      zoneIndex: this.zoneIndex,
      chapterTitle: lang === 'en' ? CHAPTER_TITLE_EN[this.chapterIndex]?.title ?? ch.title : ch.title,
      zoneTitle: translateZoneTitle(this.zone.id, this.zone.title, lang),
      objective: translateObjective(this.zone.id, this.zone.objective, lang),
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      hpGhost: this.hpGhost,
      stamina: Math.round(this.stamina),
      pebbles: this.pebbles,
      maxPebbles: this.maxPebbles,
      honor: this.saveData.honor,
      score: Math.round(this.score),
      combo: this.combo,
      stealthState,
      alertLevel: Math.round(maxAlert),
      enemiesAlive: this.enemies.filter((e) => e.anim !== 'ko').length,
      bossName:
        boss && boss.anim !== 'ko'
          ? lang === 'en'
            ? 'Ash Sovereign'
            : 'تاریک‌پیشه · فرمانده سپاه خاکستر'
          : null,
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      bossPhase: boss ? boss.bossPhase : 1,
      parryReady: this.parryCooldown <= 0,
      muted: this.audio.isMuted(),
      language: lang,
      sealsLit,
      sealsTotal: seals.length,
      questProgress: this.zone.questKind === 'escape' ? Math.round((this.px / Math.max(1, this.zone.gateX)) * 100) : sealsLit,
      questTarget: this.zone.questKind === 'escape' ? 100 : seals.length,
      questKind: this.zone.questKind ?? 'none',
      isCutscene: this.cutsceneTimer > 0,
      isBurning: this.burnTimer > 0,
      chaseDanger: this.zone.chaseWallSpeed
        ? Math.max(0, Math.min(1, 1 - (this.px - this.chaseWallX) / 480))
        : 0,
      nearPrompt,
      bannerMessage: this.bannerMessage,
      elapsedSec: Math.round(this.elapsedSec),
      parryCount: this.parryCount,
      stealthCount: this.stealthCount,
      defeatedCount: this.defeatedCount,
      damageTaken: this.damageTaken,
      codexFoundCount: this.saveData.unlockedCodex.length,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const w = this.width;
    const h = this.height;
    const scale = this.getWorldScale();
    const lw = this.getLogicalWidth();
    const lh = LOGICAL_VIEW_HEIGHT;
    const gy = this.getGroundY();

    // Screen shake (trauma^2)
    const shake = this.trauma * this.trauma * 14;
    const sx = (Math.random() - 0.5) * 2 * shake;
    const sy = (Math.random() - 0.5) * 2 * shake;

    ctx.fillStyle = '#0e1928';
    ctx.fillRect(0, 0, w, h);

    // Draw parallax painted backdrop covering full viewport cleanly
    const img = this.backdropImages[this.zone.backdrop];
    if (img && img.complete && img.naturalWidth > 0) {
      const aspect = img.naturalWidth / img.naturalHeight;
      const drawH = h;
      const drawW = Math.max(w * 1.18, drawH * aspect);
      const maxPan = Math.max(0, drawW - w);
      const panRatio = Math.max(0, Math.min(1, this.camX / Math.max(1, this.zone.width - lw)));
      ctx.drawImage(img, -panRatio * maxPan + sx * 0.35, sy * 0.35, drawW, drawH);
    } else {
      ctx.fillStyle = getBackdropFallbackGradient(this.zone.backdrop);
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle atmospheric lighting tint per zone
    const tint =
      this.zone.lighting === 'twilight'
        ? 'rgba(13, 25, 48, 0.24)'
        : this.zone.lighting === 'moonlit'
        ? 'rgba(10, 22, 36, 0.22)'
        : this.zone.lighting === 'crimson'
        ? 'rgba(54, 18, 22, 0.2)'
        : 'rgba(28, 20, 10, 0.08)';
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);

    // Responsive logical world space (entire scene fits cleanly on mobile landscape!)
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-this.camX + sx, sy);

    // Subtle carved stone terrace trim letting painted Persian courtyard floor shine through
    const groundGrad = ctx.createLinearGradient(0, gy - 4, 0, lh);
    if (this.zone.lighting === 'twilight') {
      groundGrad.addColorStop(0, 'rgba(28, 38, 52, 0.42)');
      groundGrad.addColorStop(1, 'rgba(10, 16, 26, 0.88)');
    } else if (this.zone.lighting === 'moonlit') {
      groundGrad.addColorStop(0, 'rgba(42, 34, 26, 0.36)');
      groundGrad.addColorStop(1, 'rgba(16, 12, 9, 0.86)');
    } else if (this.zone.lighting === 'crimson') {
      groundGrad.addColorStop(0, 'rgba(64, 38, 28, 0.34)');
      groundGrad.addColorStop(1, 'rgba(22, 12, 9, 0.84)');
    } else {
      groundGrad.addColorStop(0, 'rgba(128, 98, 62, 0.28)');
      groundGrad.addColorStop(1, 'rgba(44, 32, 20, 0.78)');
    }
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, gy, this.zone.width, lh - gy + 40);

    // Subtle sunlit stone seam line
    ctx.fillStyle = 'rgba(238, 212, 164, 0.22)';
    ctx.fillRect(0, gy, this.zone.width, 1.5);

    // Subtle diagonal living sunbeams drifting across the architecture
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const bx = 260 + i * 560 + Math.sin(this.worldTime * 0.25 + i) * 40;
      const beamGrad = ctx.createLinearGradient(bx, 0, bx - 180, gy);
      beamGrad.addColorStop(
        0,
        this.zone.lighting === 'moonlit'
          ? 'rgba(180, 215, 255, 0.08)'
          : 'rgba(255, 224, 152, 0.09)'
      );
      beamGrad.addColorStop(1, 'rgba(255, 224, 152, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 150, 0);
      ctx.lineTo(bx - 120, gy);
      ctx.lineTo(bx - 270, gy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Background props
    for (const prop of this.zone.props) {
      drawProp(ctx, prop, gy, this.worldTime, this.spriteBank);
    }

    // Elevated carved stone platforms
    for (const plat of this.zone.platforms ?? []) {
      drawPlatform(ctx, plat, gy, this.spriteBank);
    }

    // Swinging hanging fire braziers
    for (const hb of this.zone.hangingBraziers ?? []) {
      drawHangingBrazier(
        ctx,
        hb,
        gy,
        this.worldTime,
        this.brokenBraziers.has(hb.id),
        this.spriteBank
      );
    }

    // Zone gate
    const puzzlePending = this.zone.interactives.some(
      (i) => i.kind === 'puzzle' && i.puzzleId && !this.saveData.solvedPuzzles.includes(i.puzzleId)
    );
    const sealsPending = this.zone.interactives.some(
      (i) => i.kind === 'seal' && !this.usedInteractives.has(i.id)
    );
    const gateOpen =
      !puzzlePending &&
      !sealsPending &&
      (this.enemies.every((e) => e.anim === 'ko') || Boolean(this.zone.isStealthZone));
    drawZoneGate(ctx, this.zone.gateX, gy, this.worldTime, gateOpen, this.spriteBank);

    // Ground fire hazards & active burning oil pools
    for (const haz of this.zone.hazards ?? []) {
      drawFirePool(ctx, haz.x, gy, haz.width, this.worldTime, 1);
    }
    for (const pool of this.activeFirePools) {
      drawFirePool(ctx, pool.x, gy, pool.width, this.worldTime, Math.min(1, pool.life / 1.5));
    }

    // Interactives (full-body Persian allies face Kenji automatically!)
    const nearObj = this.findNearInteractive();
    for (const obj of this.zone.interactives) {
      const done =
        this.usedInteractives.has(obj.id) ||
        (obj.kind === 'puzzle' && Boolean(obj.puzzleId && this.saveData.solvedPuzzles.includes(obj.puzzleId)));
      if (obj.kind === 'ally' && obj.allySpeaker) {
        drawAlly(ctx, obj.x, gy + (obj.yOffset ?? 0), obj.allySpeaker, this.worldTime, this.spriteBank, {
          facing: this.px >= obj.x ? 1 : -1,
          highlight: nearObj?.id === obj.id,
        });
      } else {
        drawInteractive(
          ctx,
          obj,
          gy,
          this.worldTime,
          done,
          nearObj?.id === obj.id,
          this.bellRingTimers.get(obj.id) ?? 0,
          this.spriteBank
        );
      }
    }

    // Companion ally marching beside Kenji (e.g., Commander Farhad!)
    if (this.zone.companion) {
      drawAlly(ctx, this.companionX, gy, this.zone.companion.speaker, this.worldTime, this.spriteBank, {
        facing: this.companionFacing,
        isMoving: this.companionMoving,
        stridePhase: this.companionStride,
      });
    }

    // Enemies
    for (const e of this.enemies) {
      drawEnemy(ctx, {
        x: e.x,
        groundY: gy,
        archetype: e.archetype,
        facing: e.facing,
        anim: e.anim,
        animTime: e.animTime,
        stridePhase: e.stridePhase,
        scaleX: e.scaleX,
        scaleY: e.scaleY,
        hitFlash: e.hitFlash,
        hp: e.hp,
        maxHp: e.maxHp,
        windupProgress: e.anim === 'windup' ? Math.min(1, e.animTime / e.windupDuration) : 0,
        alertLevel: e.alertLevel,
        isStealthGuard: e.isStealthGuard,
        bossPhase: e.bossPhase,
        koDir: e.koDir ?? 1,
        koCutAngle: e.koCutAngle ?? -0.32,
        lang: this.saveData.language,
        bank: this.spriteBank,
      });
    }

    // Player (Kenji)
    if (this.phase !== 'title') {
      drawKenji(ctx, {
        x: this.px,
        groundY: gy,
        yOffset: this.pyOffset,
        facing: this.pFacing,
        anim: this.pAnim,
        animTime: this.pAnimTime,
        stridePhase: this.pStridePhase,
        scaleX: this.pScaleX,
        scaleY: this.pScaleY,
        hitFlash: this.pHitFlash,
        parryActive: this.parryTimer > 0,
        hidden: this.isPlayerHidden(),
        isMoving: Math.abs(this.pvx) > 12,
        isBurning: this.burnTimer > 0,
        isStealthLunge: this.stealthLungeTimer > 0,
        scarfNodes: this.scarfNodes,
        bank: this.spriteBank,
        afterimages: this.afterimages,
      });
    }

    // Advancing fire wall during escape sequence
    if (this.zone.chaseWallSpeed) {
      drawChaseFireWall(ctx, this.chaseWallX, gy, lh, this.worldTime);
    }

    // Foreground stealth cover spots (overlap player softly!)
    for (const spot of this.zone.coverSpots) {
      drawCoverSpot(ctx, spot, gy, this.worldTime, this.spriteBank);
    }

    // Ground sumi-crimson ink splatters beneath finishing blows
    for (const sp of this.inkSplatters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(0.76, (sp.life / sp.maxLife) * 0.9));
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, sp.rx, sp.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Stylized tumbling armor / mask / blade finishing-blow shards
    for (const sh of this.severShards) {
      drawSeverShard(ctx, {
        kind: sh.kind,
        x: sh.x,
        y: sh.y,
        rot: sh.rot,
        alpha: Math.min(1, sh.life / 0.8),
        scale: sh.scale,
        isBoss: sh.isBoss,
      });
    }

    // Expanding razor impact shockwave rings
    for (const r of this.slashRings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4.5 * (r.life / r.maxLife);
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Blazing diagonal samurai cut-line streaks across slain enemies
    for (const sl of this.slashLines) {
      const a = Math.max(0, sl.life / sl.maxLife);
      const len = sl.len * (1 + (1 - a) * 0.45);
      ctx.save();
      ctx.translate(sl.x, sl.y);
      ctx.rotate(sl.angle);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#c42724';
      ctx.fillRect(-len / 2, -6 * a, len, 12 * a);
      ctx.fillStyle = sl.color;
      ctx.fillRect(-len / 2, -3 * a, len, 6 * a);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-len / 2, -1.2, len, 2.4);
      ctx.restore();
    }

    // Projectiles
    for (const pr of this.projectiles) {
      if (!pr.active) continue;
      ctx.save();
      if (pr.kind === 'pebble') {
        ctx.fillStyle = '#d8ccb2';
        ctx.strokeStyle = '#181310';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (pr.kind === 'ember') {
        ctx.fillStyle = '#ff7838';
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, 18, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe082';
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, 10, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Ash arrow
        ctx.strokeStyle = '#f28b52';
        ctx.lineWidth = 2.6;
        const dir = pr.vx >= 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(pr.x - dir * 16, pr.y);
        ctx.lineTo(pr.x + dir * 12, pr.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Pooled sparks / particles
    for (const p of this.particles) {
      if (!p.active) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore(); // end world space

    // Ambient floating golden dust / petals across screen
    ctx.save();
    for (const m of this.ambientMotes) {
      ctx.globalAlpha = m.a;
      ctx.fillStyle = this.zone.lighting === 'crimson' ? '#ffaf73' : '#f2d89f';
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Brief crisp crimson-gold samurai impact flash on finishing blow
    if (this.deathFlash > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.45, this.deathFlash * 0.6);
      ctx.fillStyle = '#ffdca0';
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = Math.min(0.28, this.deathFlash * 0.42);
      ctx.fillStyle = '#c4231e';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Critical low HP vignette
    if (this.phase === 'playing' && this.hp <= 2) {
      const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.65);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, `rgba(148, 28, 22, ${0.28 + Math.sin(this.worldTime * 5) * 0.1})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    // Cinematic cutscene letterbox bars
    if (this.cutsceneTimer > 0) {
      const barH = Math.round(h * 0.11);
      ctx.fillStyle = 'rgba(6, 10, 18, 0.92)';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);
    }

    ctx.restore();
  }
}
