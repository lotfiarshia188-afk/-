import { computeKoHalvesTransform } from './rules';
import type { SlicedSprite, SpriteBank } from './spriteSheet';
import type {
  CoverSpot,
  EnemyArchetype,
  HangingBrazierDef,
  InteractiveObject,
  Language,
  PlatformDef,
  PropItem,
  SpeakerId,
} from './types';

export type ActorAnimState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'crouch'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'parry'
  | 'dash'
  | 'hurt'
  | 'ko';

export interface Afterimage {
  x: number;
  yOffset: number;
  facing: 1 | -1;
  pose: 'runA' | 'runB' | 'slash1' | 'slash2' | 'slashJump' | 'parry' | 'idle';
  alpha: number;
  tint: string;
}

export interface PlayerDrawParams {
  x: number;
  groundY: number;
  yOffset: number;
  facing: 1 | -1;
  anim: ActorAnimState;
  animTime: number;
  stridePhase: number;
  scaleX: number;
  scaleY: number;
  hitFlash: number;
  parryActive: boolean;
  hidden: boolean;
  isMoving?: boolean;
  isBurning?: boolean;
  isStealthLunge?: boolean;
  scarfNodes: { x: number; y: number }[];
  bank: SpriteBank;
  afterimages: Afterimage[];
}

export interface EnemyDrawParams {
  x: number;
  groundY: number;
  yOffset?: number;
  archetype: EnemyArchetype;
  facing: 1 | -1;
  anim: 'idle' | 'patrol' | 'chase' | 'windup' | 'attack' | 'recover' | 'stagger' | 'hurt' | 'ko';
  animTime: number;
  stridePhase: number;
  scaleX: number;
  scaleY: number;
  hitFlash: number;
  hp: number;
  maxHp: number;
  windupProgress: number;
  alertLevel: number;
  isStealthGuard: boolean;
  bossPhase: number;
  koDir?: 1 | -1;
  koCutAngle?: number;
  lang: Language;
  bank: SpriteBank;
}

const glowCache = new Map<string, HTMLCanvasElement>();

export function drawSoftGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  innerColor: string,
  outerColor: string
): void {
  const key = `${innerColor}|${outerColor}`;
  let stamp = glowCache.get(key);
  if (!stamp && typeof document !== 'undefined') {
    stamp = document.createElement('canvas');
    stamp.width = 128;
    stamp.height = 128;
    const gctx = stamp.getContext('2d');
    if (gctx) {
      const grad = gctx.createRadialGradient(64, 64, 4, 64, 64, 64);
      grad.addColorStop(0, innerColor);
      grad.addColorStop(1, outerColor);
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 128, 128);
    }
    glowCache.set(key, stamp);
  }
  if (stamp) {
    ctx.drawImage(stamp, x - radius, y - radius, radius * 2, radius * 2);
  }
}

function drawSpriteGrounded(
  ctx: CanvasRenderingContext2D,
  sprite: SlicedSprite,
  x: number,
  groundY: number,
  targetHeight: number,
  facing: 1 | -1,
  opts?: {
    yOffset?: number;
    scaleX?: number;
    scaleY?: number;
    rotation?: number;
    alpha?: number;
    flash?: number;
    pivotTop?: boolean;
  }
): void {
  const aspect = sprite.width / sprite.height;
  const h = targetHeight;
  const w = h * aspect;
  const flipX = facing * sprite.nativeFacing;

  ctx.save();
  ctx.translate(x, groundY + (opts?.yOffset ?? 0));
  if (opts?.rotation) ctx.rotate(opts.rotation);
  ctx.scale(flipX * (opts?.scaleX ?? 1), opts?.scaleY ?? 1);
  if (opts?.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const drawY = opts?.pivotTop ? 0 : -h;
  ctx.drawImage(sprite.canvas, -w / 2, drawY, w, h);
  if (opts?.flash && opts.flash > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(0.68, opts.flash * 4.2);
    ctx.drawImage(sprite.canvas, -w / 2, drawY, w, h);
  }
  ctx.restore();
}

export function drawKenji(ctx: CanvasRenderingContext2D, p: PlayerDrawParams): void {
  const {
    x,
    groundY,
    yOffset,
    facing,
    anim,
    animTime,
    stridePhase,
    scaleX,
    scaleY,
    hitFlash,
    parryActive,
    hidden,
    isMoving = false,
    isBurning = false,
    isStealthLunge = false,
    scarfNodes,
    bank,
    afterimages,
  } = p;

  const targetH = 174;

  // Flowing multi-segment silk scarf behind Kenji (continuous 60fps cloth wave!)
  if (scarfNodes && scarfNodes.length >= 3) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < scarfNodes.length - 1; i++) {
      const a = scarfNodes[i];
      const b = scarfNodes[i + 1];
      const t = i / (scarfNodes.length - 1);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(176, 48, 42, 0.88)' : 'rgba(140, 32, 30, 0.84)';
      ctx.lineWidth = (11 - t * 6.5) * (hidden ? 0.65 : 1);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Dynamic glowing dash & combo afterimage ghosts
  for (const ghost of afterimages) {
    const sp = bank.kenji[ghost.pose] ?? bank.kenji.idle;
    if (!sp) continue;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = ghost.alpha * 0.5;
    drawSpriteGrounded(ctx, sp, ghost.x, groundY, targetH, ghost.facing, {
      yOffset: ghost.yOffset,
    });
    ctx.restore();
  }

  // Ground contact shadow
  const shadowScale = Math.max(0.35, 1 + yOffset / 240);
  ctx.save();
  ctx.fillStyle = 'rgba(18, 12, 8, 0.46)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 4, 42 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Pick from 8 REAL hand-painted poses!
  const isRun = anim === 'run';
  const isAttack = anim === 'attack1' || anim === 'attack2' || anim === 'attack3';
  let spriteKey: keyof SpriteBank['kenji'] = 'idle';
  let bobY = 0;
  let rot = 0;
  let dynSX = scaleX;
  let dynSY = scaleY;

  if (anim === 'idle') {
    spriteKey = 'idle';
    const breathe = Math.sin(animTime * 2.8);
    dynSY *= 1 + breathe * 0.022;
    dynSX *= 1 - breathe * 0.012;
  } else if (isRun) {
    // True 4-beat stride cycle alternating left-forward & right-forward painted frames!
    const beat = Math.floor(stridePhase * 1.9) % 4;
    spriteKey = beat === 0 ? 'runA' : beat === 1 ? 'idle' : beat === 2 ? 'runB' : 'runA';
    bobY = -Math.abs(Math.sin(stridePhase * 2.9)) * 12;
    rot = facing * (0.045 + Math.sin(stridePhase * 2.9) * 0.025);
  } else if (anim === 'dash') {
    spriteKey = Math.floor(animTime * 24) % 2 === 0 ? 'runB' : 'runA';
    bobY = -8;
    rot = facing * 0.16;
    dynSX *= 1.1;
    dynSY *= 0.9;
  } else if (anim === 'jump') {
    spriteKey = 'slashJump';
    rot = facing * -0.05;
  } else if (anim === 'fall') {
    spriteKey = 'crouch';
    rot = facing * 0.06;
  } else if (anim === 'crouch') {
    if (isMoving) {
      // Real 2-frame stealth crouch-walk cycle so Kenji actually steps instead of sliding!
      const cwBeat = Math.floor(stridePhase * 2.2) % 2;
      spriteKey = cwBeat === 0 ? 'crouchWalkA' : 'crouchWalkB';
      bobY = -Math.abs(Math.sin(stridePhase * 2.2)) * 5.5;
      rot = facing * (0.045 + Math.sin(stridePhase * 2.2) * 0.025);
    } else {
      spriteKey = 'crouch';
      const crouchBreathe = Math.sin(animTime * 2.2) * 0.015;
      dynSY *= 0.96 + crouchBreathe;
    }
  } else if (anim === 'parry') {
    spriteKey = 'parry';
    dynSX *= 1.04;
  } else if (isStealthLunge) {
    spriteKey = 'stealthLunge';
    rot = facing * 0.08;
    dynSX *= 1.06;
  } else if (anim === 'attack1') {
    spriteKey = 'slash1';
    const t = Math.min(1, animTime / 0.23);
    rot = facing * (0.04 + t * 0.08);
    dynSX *= 1 + Math.sin(t * Math.PI) * 0.08;
  } else if (anim === 'attack2') {
    spriteKey = 'slash2';
    const t = Math.min(1, animTime / 0.23);
    rot = facing * (-0.06 + t * 0.14);
    dynSX *= 1 + Math.sin(t * Math.PI) * 0.1;
  } else if (anim === 'attack3') {
    spriteKey = 'slashJump';
    const t = Math.min(1, animTime / 0.34);
    bobY = -Math.sin(t * Math.PI) * 32;
    rot = facing * (-0.08 + t * 0.24);
    dynSX *= 1.08;
  } else if (anim === 'hurt') {
    spriteKey = bank.kenji.hurtRecoil ? 'hurtRecoil' : 'idle';
    rot = facing * -0.09;
  } else if (anim === 'ko') {
    spriteKey = bank.kenji.hurtRecoil ? 'hurtRecoil' : 'idle';
    rot = -facing * Math.min(1.42, animTime * 3.8);
  }

  const sp = bank.kenji[spriteKey] ?? bank.kenji.idle;
  if (sp) {
    const frameScaleH =
      spriteKey === 'crouch' || spriteKey === 'crouchWalkA' || spriteKey === 'crouchWalkB'
        ? 142
        : spriteKey === 'stealthLunge'
        ? 148
        : spriteKey === 'slash2'
        ? 156
        : spriteKey === 'slashJump'
        ? 186
        : spriteKey === 'hurtRecoil'
        ? 162
        : targetH;
    drawSpriteGrounded(ctx, sp, x, groundY, frameScaleH, facing, {
      yOffset: yOffset + bobY,
      scaleX: dynSX,
      scaleY: dynSY,
      rotation: rot,
      alpha: hidden ? 0.54 : 1,
      flash: hitFlash,
    });
  }

  // Ultra-sharp tapered calligraphic katana slash ribbons!
  if (isAttack && animTime < (anim === 'attack3' ? 0.34 : 0.25)) {
    const dur = anim === 'attack3' ? 0.34 : 0.25;
    const prog = animTime / dur;
    const easeOut = 1 - Math.pow(1 - prog, 2.4);
    const alpha = Math.max(0, 1 - prog * 0.92);
    ctx.save();
    ctx.translate(x + facing * 28, groundY + yOffset + bobY - 94);
    ctx.scale(facing, 1);
    ctx.globalAlpha = alpha;

    const rOuter = anim === 'attack3' ? 126 : anim === 'attack2' ? 106 : 98;
    const sweepStart = anim === 'attack3' ? -1.7 : anim === 'attack2' ? 1.15 : -1.42;
    const sweepEnd = anim === 'attack3' ? 1.18 : anim === 'attack2' ? -0.95 : 0.88;
    const sweepMid = sweepStart + (sweepEnd - sweepStart) * (0.35 + easeOut * 0.65);

    const drawCrescent = (
      rad: number,
      thickness: number,
      startA: number,
      endA: number,
      fill: string
    ) => {
      const steps = 16;
      const ptsOut: { x: number; y: number }[] = [];
      const ptsIn: { x: number; y: number }[] = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const a = startA + (endA - startA) * u;
        const taper = Math.sin(u * Math.PI) * (0.35 + u * 0.85);
        const w = thickness * taper;
        ptsOut.push({ x: Math.cos(a) * (rad + w * 0.42), y: Math.sin(a) * (rad + w * 0.42) });
        ptsIn.push({ x: Math.cos(a) * (rad - w * 0.85), y: Math.sin(a) * (rad - w * 0.85) });
      }
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(ptsOut[0].x, ptsOut[0].y);
      for (let i = 1; i < ptsOut.length; i++) ctx.lineTo(ptsOut[i].x, ptsOut[i].y);
      for (let i = ptsIn.length - 1; i >= 0; i--) ctx.lineTo(ptsIn[i].x, ptsIn[i].y);
      ctx.closePath();
      ctx.fill();
    };

    const glowCol =
      anim === 'attack3'
        ? 'rgba(255, 168, 72, 0.62)'
        : anim === 'attack2'
        ? 'rgba(92, 230, 218, 0.56)'
        : 'rgba(255, 224, 152, 0.5)';
    drawSoftGlow(ctx, rOuter * 0.62, 0, rOuter * 0.92, glowCol, 'rgba(0,0,0,0)');

    // Wide heat/ink outer trail
    drawCrescent(
      rOuter - 8,
      (anim === 'attack3' ? 44 : 28) * (1 - prog * 0.48),
      sweepStart,
      sweepMid,
      anim === 'attack3'
        ? 'rgba(196, 48, 34, 0.86)'
        : anim === 'attack2'
        ? 'rgba(34, 158, 152, 0.78)'
        : 'rgba(202, 134, 48, 0.74)'
    );

    // Mid blazing steel core
    drawCrescent(
      rOuter + 2,
      (anim === 'attack3' ? 22 : 14) * (1 - prog * 0.5),
      sweepStart + (sweepMid - sweepStart) * 0.2,
      sweepMid,
      anim === 'attack3' ? 'rgba(255, 216, 124, 0.96)' : 'rgba(218, 248, 255, 0.94)'
    );

    // Razor-thin hot white leading edge
    drawCrescent(
      rOuter + 8,
      (anim === 'attack3' ? 8 : 5.5) * (1 - prog * 0.35),
      sweepStart + (sweepMid - sweepStart) * 0.38,
      sweepMid + (sweepMid >= sweepStart ? 0.08 : -0.08),
      '#ffffff'
    );

    // Crisp leading spark needle right at blade tip
    const tipX = Math.cos(sweepMid) * (rOuter + 8);
    const tipY = Math.sin(sweepMid) * (rOuter + 8);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(tipX - 18, tipY);
    ctx.lineTo(tipX + 18, tipY);
    ctx.moveTo(tipX, tipY - 11);
    ctx.lineTo(tipX, tipY + 11);
    ctx.stroke();

    ctx.restore();
  }

  // Parry moonlight deflection crescent ring with subtle ripple
  if (parryActive) {
    ctx.save();
    ctx.translate(x + facing * 34, groundY + yOffset - 92);
    ctx.scale(facing, 1);
    drawSoftGlow(ctx, 0, 0, 68, 'rgba(220, 245, 255, 0.6)', 'rgba(76, 180, 172, 0)');
    ctx.strokeStyle = '#eefaff';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, 44, -1.2, 1.2);
    ctx.stroke();
    ctx.strokeStyle = '#ecc06d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(2, 0, 54, -0.95, 0.95);
    ctx.stroke();
    ctx.restore();
  }

  // Visible fire tongues when burning from a brazier or oil hazard
  if (isBurning && anim !== 'ko') {
    drawSoftGlow(ctx, x, groundY + yOffset - 68, 72 + Math.sin(animTime * 22) * 10, 'rgba(255, 140, 38, 0.56)', 'rgba(255, 68, 22, 0)');
    for (let i = 0; i < 4; i++) {
      const fx = x - 20 + i * 13 + Math.sin(animTime * 18 + i * 2) * 5;
      const fh = 24 + Math.abs(Math.sin(animTime * 20 + i * 1.4)) * 22;
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = i % 2 === 0 ? '#ff7c24' : '#ffd166';
      ctx.beginPath();
      ctx.moveTo(fx - 7, groundY + yOffset - 22);
      ctx.quadraticCurveTo(fx + Math.sin(animTime * 24 + i) * 6, groundY + yOffset - 22 - fh * 0.65, fx, groundY + yOffset - 22 - fh);
      ctx.quadraticCurveTo(fx - 4, groundY + yOffset - 22 - fh * 0.5, fx + 7, groundY + yOffset - 22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

export function drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyDrawParams): void {
  const {
    x,
    groundY,
    yOffset = 0,
    archetype,
    facing,
    anim,
    animTime,
    stridePhase,
    scaleX,
    scaleY,
    hitFlash,
    hp,
    maxHp,
    windupProgress,
    alertLevel,
    isStealthGuard,
    bossPhase,
    koDir = 1,
    koCutAngle = -0.34,
    lang,
    bank,
  } = e;

  const isBoss = archetype === 'boss';
  const baseH = isBoss ? 248 : archetype === 'warden' ? 192 : archetype === 'assassin' ? 172 : 178;
  const set = bank.enemyAnims[archetype];

  // Stealth lantern vision cone
  if (isStealthGuard && anim !== 'ko' && anim !== 'chase' && anim !== 'attack' && anim !== 'windup') {
    const coneLen = archetype === 'archer' ? 300 : 225;
    ctx.save();
    const sway = Math.sin(animTime * 2.2) * 14;
    const grad = ctx.createLinearGradient(x, groundY + yOffset - 60, x + facing * coneLen, groundY + yOffset - 12);
    const isSuspicious = alertLevel > 15;
    grad.addColorStop(0, isSuspicious ? 'rgba(235, 102, 54, 0.36)' : 'rgba(238, 196, 102, 0.25)');
    grad.addColorStop(1, 'rgba(238, 196, 102, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x + facing * 14, groundY + yOffset - baseH * 0.56);
    ctx.lineTo(x + facing * coneLen, groundY + yOffset - 140 + sway);
    ctx.lineTo(x + facing * coneLen, groundY + yOffset + 6);
    ctx.lineTo(x + facing * 14, groundY + yOffset + 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Fiery dread aura beneath Boss
  if (isBoss && anim !== 'ko') {
    const pulse = 1 + Math.sin(animTime * 6) * 0.1;
    drawSoftGlow(
      ctx,
      x,
      groundY + yOffset - baseH * 0.45,
      (bossPhase >= 2 ? 168 : 118) * pulse,
      bossPhase >= 2 ? 'rgba(255, 102, 42, 0.48)' : 'rgba(220, 74, 42, 0.28)',
      'rgba(220, 74, 42, 0)'
    );
  }

  // Ground contact shadow
  ctx.save();
  ctx.fillStyle = 'rgba(14, 8, 10, 0.46)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + yOffset + 4, isBoss ? 60 : 40, isBoss ? 12 : 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Select TRUE MULTI-FRAME hand-painted enemy sprite!
  let sp: SlicedSprite | null = set.idle ?? bank.enemies[archetype];
  let bobY = 0;
  let rot = 0;
  let alpha = 1;
  let dynSX = scaleX;
  let dynSY = scaleY;
  let targetH = baseH;

  const moving = anim === 'patrol' || anim === 'chase';
  if (anim === 'idle') {
    const b = Math.sin(animTime * 2.6 + x * 0.03);
    dynSY *= 1 + b * 0.024;
    dynSX *= 1 - b * 0.012;
  } else if (moving) {
    const cycle = Math.floor(stridePhase * 1.9) % 3;
    if (archetype === 'scout' || archetype === 'assassin') {
      sp = cycle === 0 ? set.walkA ?? set.idle : cycle === 1 ? set.walkB ?? set.idle : set.idle;
    } else {
      sp = cycle === 0 ? set.walkA ?? set.idle : set.idle;
    }
    bobY = -Math.abs(Math.sin(stridePhase * 2.8)) * (isBoss ? 8 : 10);
    rot = facing * Math.sin(stridePhase * 2.8) * 0.04;
  } else if (anim === 'windup') {
    sp = set.windup ?? set.idle;
    targetH = isBoss ? baseH * 1.24 : archetype === 'archer' ? baseH * 1.18 : baseH * 1.12;
    rot = -facing * 0.08 * windupProgress;
    dynSY *= 1 + windupProgress * 0.04;
  } else if (anim === 'attack') {
    sp = set.attack ?? set.idle;
    targetH = archetype === 'archer' ? baseH * 1.18 : archetype === 'warden' ? baseH * 1.06 : baseH;
    rot = facing * 0.08;
    dynSX *= 1.08;
  } else if (anim === 'stagger' || anim === 'hurt') {
    sp = set.stagger ?? set.idle;
    rot = -facing * (anim === 'stagger' ? 0.14 : 0.18);
  } else if (anim === 'ko') {
    const koSprite = set.stagger ?? set.idle;
    const koT = computeKoHalvesTransform(animTime, koDir, isBoss);
    if (koSprite && koT.alpha > 0.01) {
      const aspect = koSprite.width / koSprite.height;
      const h = baseH;
      const w = h * aspect;
      const flipX = facing * koSprite.nativeFacing;
      const cutY = -h * 0.56;
      const slope = Math.tan(koCutAngle) * koDir;
      const halfW = w * 0.85;
      const yLeft = cutY - slope * halfW;
      const yRight = cutY + slope * halfW;
      const seamAlpha = koT.seamGlow;
      const flashWhite = animTime < 0.08 ? 1 - animTime / 0.08 : 0;

      // Ground shock-glow during collapse
      if (seamAlpha > 0.05) {
        drawSoftGlow(
          ctx,
          x,
          groundY + yOffset - h * 0.52,
          (isBoss ? 148 : 96) * (0.7 + (1 - seamAlpha) * 0.5),
          `rgba(255, 88, 52, ${(seamAlpha * 0.62).toFixed(3)})`,
          'rgba(180, 24, 24, 0)'
        );
      }

      // Lower legs half: trembles then drops to knees
      ctx.save();
      ctx.translate(x + koT.lowerX, groundY + yOffset + koT.lowerY);
      ctx.rotate(koT.lowerRot);
      ctx.scale(1, koT.lowerScaleY);
      ctx.globalAlpha = koT.alpha;
      ctx.beginPath();
      ctx.moveTo(-halfW, yLeft);
      ctx.lineTo(halfW, yRight);
      ctx.lineTo(halfW, 24);
      ctx.lineTo(-halfW, 24);
      ctx.closePath();
      ctx.clip();
      ctx.save();
      ctx.scale(flipX * dynSX, dynSY);
      ctx.drawImage(koSprite.canvas, -w / 2, -h, w, h);
      if (flashWhite > 0.02) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = flashWhite * 0.82;
        ctx.drawImage(koSprite.canvas, -w / 2, -h, w, h);
      }
      ctx.restore();
      ctx.restore();

      // Upper torso & head half: violently slides diagonally along the katana cut & arcs back
      ctx.save();
      ctx.translate(x + koT.upperX, groundY + yOffset + koT.upperY);
      ctx.translate(0, cutY);
      ctx.rotate(koT.upperRot);
      ctx.translate(0, -cutY);
      ctx.globalAlpha = koT.alpha;
      ctx.beginPath();
      ctx.moveTo(-halfW, -h - 48);
      ctx.lineTo(halfW, -h - 48);
      ctx.lineTo(halfW, yRight);
      ctx.lineTo(-halfW, yLeft);
      ctx.closePath();
      ctx.clip();
      ctx.save();
      ctx.scale(flipX * dynSX, dynSY);
      ctx.drawImage(koSprite.canvas, -w / 2, -h, w, h);
      if (flashWhite > 0.02) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = flashWhite * 0.85;
        ctx.drawImage(koSprite.canvas, -w / 2, -h, w, h);
      }
      ctx.restore();
      ctx.restore();

      // Blazing razor cut seam flash right between splitting halves!
      if (seamAlpha > 0.04) {
        const stretch = 1 + (1 - seamAlpha) * 1.4;
        ctx.save();
        ctx.translate(x, groundY + yOffset + cutY);
        ctx.rotate(Math.atan(slope));
        ctx.globalAlpha = seamAlpha;
        ctx.fillStyle = '#d92f29';
        ctx.fillRect(-w * 0.7 * stretch, -5 * seamAlpha, w * 1.4 * stretch, 10 * seamAlpha);
        ctx.fillStyle = '#ffcf74';
        ctx.fillRect(-w * 0.85 * stretch, -2.5 * seamAlpha, w * 1.7 * stretch, 5 * seamAlpha);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-w * 0.95 * stretch, -1.2, w * 1.9 * stretch, 2.4);
        ctx.restore();
      }
    }
    sp = null;
  }

  if (sp) {
    drawSpriteGrounded(ctx, sp, x, groundY, targetH, facing, {
      yOffset: yOffset + bobY,
      scaleX: dynSX,
      scaleY: dynSY,
      rotation: rot,
      alpha,
      flash: hitFlash,
    });
  }

  // Dynamic Enemy Slash / Flame Arc during Attack!
  if (anim === 'attack' && archetype !== 'archer' && animTime < 0.24) {
    const prog = animTime / 0.24;
    ctx.save();
    ctx.translate(x + facing * (isBoss ? 52 : 34), groundY + yOffset - baseH * 0.48);
    ctx.scale(facing, 1);
    ctx.globalAlpha = Math.max(0, 1 - prog);
    ctx.lineCap = 'round';
    ctx.strokeStyle = isBoss ? '#ff7c34' : '#f45b42';
    ctx.lineWidth = (isBoss ? 34 : 18) * (1 - prog * 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, isBoss ? 112 : 68, -1.25, 0.88);
    ctx.stroke();
    ctx.strokeStyle = isBoss ? '#ffe794' : '#fff0db';
    ctx.lineWidth = (isBoss ? 14 : 7) * (1 - prog * 0.5);
    ctx.beginPath();
    ctx.arc(4, 0, isBoss ? 118 : 72, -1.1, 0.72);
    ctx.stroke();
    ctx.restore();
  }

  // Enemy weapon telegraph spark glint (clear parry cue)
  if (anim === 'windup' && windupProgress > 0.25) {
    const gx = x + facing * (isBoss ? 56 : 36);
    const gy = groundY + yOffset - baseH * 0.72;
    const r = 16 + Math.sin(windupProgress * Math.PI) * 20;
    ctx.save();
    drawSoftGlow(
      ctx,
      gx,
      gy,
      r * 2.4,
      windupProgress > 0.58 ? 'rgba(255, 76, 46, 0.78)' : 'rgba(255, 214, 102, 0.65)',
      'rgba(255, 82, 52, 0)'
    );
    ctx.strokeStyle = windupProgress > 0.58 ? '#ff4a32' : '#ffe07a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(gx - r, gy);
    ctx.lineTo(gx + r, gy);
    ctx.moveTo(gx, gy - r);
    ctx.lineTo(gx, gy + r);
    ctx.stroke();
    ctx.restore();
  }

  // Micro HP & status cues
  if (!isBoss && anim !== 'ko') {
    const topY = groundY + yOffset - baseH - 14;
    if (hp < maxHp) {
      const bw = 54;
      ctx.fillStyle = 'rgba(12, 10, 14, 0.8)';
      ctx.fillRect(x - bw / 2 - 1, topY - 1, bw + 2, 7);
      ctx.fillStyle = '#c44435';
      ctx.fillRect(x - bw / 2, topY, bw * Math.max(0, hp / maxHp), 5);
    }
    if (alertLevel > 12 && alertLevel < 100) {
      ctx.fillStyle = '#f2c15f';
      ctx.font = 'bold 18px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lang === 'en' ? '?' : '؟', x, topY - 8);
    } else if (anim === 'stagger') {
      ctx.fillStyle = '#eefaff';
      ctx.font = 'bold 13px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lang === 'en' ? 'OPEN' : 'بی‌دفاع', x, topY - 8);
    }
  }
}

export function drawPlatform(
  ctx: CanvasRenderingContext2D,
  plat: PlatformDef,
  groundY: number,
  bank: SpriteBank
): void {
  const topY = groundY - plat.elevation;
  ctx.save();
  // Soft shadow underneath stone balcony
  ctx.fillStyle = 'rgba(8, 12, 18, 0.34)';
  ctx.beginPath();
  ctx.ellipse(plat.x, topY + 34, plat.width * 0.44, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  const sp = bank.extras.platform;
  if (sp) {
    const aspect = sp.width / sp.height;
    const h = Math.max(46, plat.width / aspect);
    ctx.drawImage(sp.canvas, plat.x - plat.width / 2, topY - 6, plat.width, h);
  }
  ctx.restore();
}

export function drawHangingBrazier(
  ctx: CanvasRenderingContext2D,
  hb: HangingBrazierDef,
  groundY: number,
  time: number,
  broken: boolean,
  bank: SpriteBank
): void {
  if (broken) return;
  const anchorY = 0;
  const hangY = groundY - hb.height;
  const swing = Math.sin(time * 1.65 + hb.x * 0.013) * 0.055;
  ctx.save();
  // Hanging chain stretching to an iron ceiling bracket collar
  const bobX = hb.x + Math.sin(swing) * 28;
  ctx.fillStyle = '#2c221b';
  ctx.fillRect(hb.x - 16, anchorY, 32, 8);
  ctx.fillStyle = '#b9893d';
  ctx.beginPath();
  ctx.arc(hb.x, anchorY + 10, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(42, 34, 28, 0.92)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hb.x, anchorY + 10);
  ctx.lineTo(bobX, hangY - 46);
  ctx.stroke();

  drawSoftGlow(ctx, bobX, hangY - 10, 74 + Math.sin(time * 7) * 8, 'rgba(255, 178, 72, 0.56)', 'rgba(255, 120, 32, 0)');
  const sp = bank.extras.hangingBrazier;
  if (sp) {
    drawSpriteGrounded(ctx, sp, bobX, hangY - 76, 108, 1, {
      pivotTop: true,
      rotation: swing,
    });
  }
  ctx.restore();
}

export function drawAlly(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  speaker: SpeakerId,
  time: number,
  bank: SpriteBank,
  opts?: { facing?: 1 | -1; isMoving?: boolean; highlight?: boolean; stridePhase?: number }
): void {
  const fullSprite =
    speaker === 'mehrafarin' ||
    speaker === 'farhad' ||
    speaker === 'khosrow' ||
    speaker === 'bahram'
      ? bank.allies[speaker]
      : undefined;

  const facing: 1 | -1 = opts?.facing ?? 1;
  const moving = opts?.isMoving ?? false;
  const stride = opts?.stridePhase ?? time * 5;
  const breathe = Math.sin(time * 2.4 + x * 0.02);
  const bobY = moving ? -Math.abs(Math.sin(stride * 2.3)) * 8 : 0;
  const sway = moving ? facing * Math.sin(stride * 2.3) * 0.045 : Math.sin(time * 1.4) * 0.014;

  ctx.save();
  // Grounded contact shadow + subtle golden Persian hospitality ring when nearby
  ctx.fillStyle = 'rgba(18, 12, 8, 0.42)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 4, 34, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts?.highlight) {
    ctx.strokeStyle = 'rgba(236, 192, 109, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, groundY + 4, 42 + Math.sin(time * 4) * 4, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawSoftGlow(ctx, x, groundY - 98, 92, 'rgba(236, 192, 109, 0.28)', 'rgba(76, 180, 172, 0)');
  } else {
    drawSoftGlow(ctx, x, groundY - 96, 68, 'rgba(236, 192, 109, 0.16)', 'rgba(76, 180, 172, 0)');
  }

  if (fullSprite) {
    const allyHeight = speaker === 'farhad' ? 190 : speaker === 'mehrafarin' ? 174 : 182;
    drawSpriteGrounded(ctx, fullSprite, x, groundY + 2, allyHeight, facing, {
      yOffset: bobY,
      scaleX: 1 - breathe * 0.01,
      scaleY: 1 + breathe * 0.02,
      rotation: sway,
    });
    ctx.restore();
    return;
  }

  // Fallback portrait medallion if sprite sheet not ready
  const portrait = bank.portraits[speaker];
  const r = 38;
  const cy = groundY - 96 + Math.sin(time * 2.2) * 4;
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#152538';
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (portrait) ctx.drawImage(portrait, x - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = '#ecc06d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawCoverSpot(
  ctx: CanvasRenderingContext2D,
  spot: CoverSpot,
  groundY: number,
  time: number,
  bank: SpriteBank
): void {
  const { x, width, kind } = spot;
  ctx.save();
  if (kind === 'reeds' && bank.props.shrub) {
    const sway = Math.sin(time * 1.9 + x * 0.02) * 0.036;
    drawSpriteGrounded(ctx, bank.props.shrub, x, groundY + 6, 120, 1, {
      rotation: sway,
      scaleX: width / 118,
    });
  } else if (kind === 'pillar' && bank.props.column) {
    drawSpriteGrounded(ctx, bank.props.column, x, groundY + 4, 182, 1);
  } else if (kind === 'curtain' && bank.props.shrub) {
    const sway = Math.cos(time * 1.7 + x * 0.02) * 0.03;
    drawSpriteGrounded(ctx, bank.props.shrub, x, groundY + 6, 128, -1, {
      alpha: 0.94,
      rotation: sway,
      scaleX: width / 118,
    });
  }
  ctx.restore();
}

export function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: PropItem,
  groundY: number,
  time: number,
  bank: SpriteBank
): void {
  const { x, kind } = prop;
  ctx.save();
  if (kind === 'lantern' && bank.props.lantern) {
    const glowPulse = 1 + Math.sin(time * 4.2 + x) * 0.14;
    ctx.fillStyle = 'rgba(18, 12, 8, 0.34)';
    ctx.beginPath();
    ctx.ellipse(x - 12, groundY + 4, 24, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawSoftGlow(ctx, x + 22, groundY - 128, 98 * glowPulse, 'rgba(255, 198, 96, 0.56)', 'rgba(255, 160, 60, 0)');
    const sway = Math.sin(time * 1.45 + x * 0.02) * 0.016;
    drawSpriteGrounded(ctx, bank.props.lantern, x, groundY + 4, 192, 1, { rotation: sway });
  } else if (kind === 'cypress' && bank.props.cypress) {
    ctx.fillStyle = 'rgba(18, 12, 8, 0.38)';
    ctx.beginPath();
    ctx.ellipse(x, groundY + 5, 36, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const sway = Math.sin(time * 1.1 + x * 0.01) * 0.032 + Math.sin(time * 2.3) * 0.008;
    drawSpriteGrounded(ctx, bank.props.cypress, x, groundY + 6, 265, 1, { rotation: sway });
  } else if (kind === 'brazier' && bank.props.brazier) {
    ctx.fillStyle = 'rgba(18, 12, 8, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x, groundY + 5, 34, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const flick = 1 + Math.sin(time * 11 + x) * 0.065;
    drawSoftGlow(ctx, x, groundY - 102, 122 + Math.sin(time * 9) * 14, 'rgba(255, 152, 54, 0.58)', 'rgba(255, 92, 30, 0)');
    drawSpriteGrounded(ctx, bank.props.brazier, x, groundY + 4, 138, 1, { scaleY: flick });
    // Live rising flame embers!
    for (let i = 0; i < 4; i++) {
      const cycle = ((time * 1.4 + i * 0.27 + x * 0.01) % 1);
      const ex = x + Math.sin(time * 6 + i * 2) * 12;
      const ey = groundY - 92 - cycle * 66;
      ctx.fillStyle = `rgba(255, ${180 + Math.floor((1 - cycle) * 60)}, 80, ${(1 - cycle) * 0.85})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 2.5 * (1 - cycle * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'column' && bank.props.column) {
    ctx.fillStyle = 'rgba(18, 12, 8, 0.4)';
    ctx.beginPath();
    ctx.ellipse(x, groundY + 5, 42, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    drawSpriteGrounded(ctx, bank.props.column, x, groundY + 4, 218, 1, { alpha: 0.96 });
  } else if (kind === 'banner' && bank.props.lantern) {
    drawSoftGlow(ctx, x + 16, groundY - 122, 68, 'rgba(255, 192, 88, 0.36)', 'rgba(255, 148, 48, 0)');
    drawSpriteGrounded(ctx, bank.props.lantern, x, groundY + 4, 180, -1);
  } else if (kind === 'carpet') {
    ctx.fillStyle = 'rgba(138, 36, 30, 0.78)';
    ctx.fillRect(x - 115, groundY - 2, 230, 7);
    ctx.fillStyle = 'rgba(216, 164, 73, 0.72)';
    ctx.fillRect(x - 106, groundY, 212, 2.2);
  }
  ctx.restore();
}

export function drawInteractive(
  ctx: CanvasRenderingContext2D,
  obj: InteractiveObject,
  groundY: number,
  time: number,
  completed: boolean,
  isNear: boolean,
  bellRingTimer: number,
  bank: SpriteBank
): void {
  const { x, kind } = obj;
  const baseY = groundY + (obj.yOffset ?? 0);
  ctx.save();
  const pulse = Math.sin(time * 3.1) * 4;

  if (kind === 'codex' && !completed && bank.items.scroll) {
    drawSoftGlow(ctx, x, baseY - 62 + pulse, 62, 'rgba(236, 192, 109, 0.68)', 'rgba(236, 192, 109, 0)');
    // Rotating golden star halo around floating scroll
    ctx.save();
    ctx.translate(x, baseY - 58 + pulse);
    ctx.rotate(time * 1.1);
    ctx.strokeStyle = 'rgba(236, 192, 109, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawSpriteGrounded(ctx, bank.items.scroll, x, baseY - 18 + pulse, 84, 1, {
      rotation: Math.sin(time * 2.1) * 0.1,
    });
  } else if (kind === 'puzzle' && bank.items.astrolabe) {
    // Rotating star halo behind astrolabe
    ctx.save();
    ctx.translate(x, baseY - 114);
    ctx.rotate(time * (completed ? 0.8 : 0.35));
    ctx.strokeStyle = completed ? 'rgba(93, 214, 204, 0.65)' : 'rgba(236, 192, 109, 0.48)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawSoftGlow(
      ctx,
      x,
      baseY - 118,
      completed ? 84 : 76,
      completed ? 'rgba(76, 180, 172, 0.56)' : 'rgba(236, 192, 109, 0.4)',
      'rgba(76, 180, 172, 0)'
    );
    drawSpriteGrounded(ctx, bank.items.astrolabe, x, baseY + 4, 172, 1);
  } else if (kind === 'shrine' && bank.items.shrine) {
    drawSoftGlow(ctx, x, baseY - 82, 86, 'rgba(76, 180, 172, 0.55)', 'rgba(76, 180, 172, 0)');
    drawSpriteGrounded(ctx, bank.items.shrine, x, baseY + 4, 162, 1, {
      alpha: completed ? 0.72 : 1,
    });
    // Animated rising turquoise water droplets
    for (let i = 0; i < 3; i++) {
      const cyc = (time * 0.9 + i * 0.33) % 1;
      ctx.fillStyle = `rgba(128, 240, 232, ${(1 - cyc) * 0.7})`;
      ctx.beginPath();
      ctx.arc(x + Math.sin(time * 3 + i) * 14, baseY - 58 - cyc * 42, 3 * (1 - cyc * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'bell' && bank.extras.bell) {
    const ringSwing = bellRingTimer > 0 ? Math.sin(time * 28) * Math.min(0.14, bellRingTimer * 0.08) : 0;
    if (bellRingTimer > 0) {
      // Expanding golden echo soundwave rings!
      const prog = 1 - Math.min(1, bellRingTimer / 1.4);
      ctx.strokeStyle = `rgba(236, 192, 109, ${(1 - prog) * 0.8})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, baseY - 72, 24 + prog * 180, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawSpriteGrounded(ctx, bank.extras.bell, x, baseY + 4, 134, 1, { rotation: ringSwing });
  } else if (kind === 'seal' && bank.extras.seal) {
    if (completed) {
      drawSoftGlow(ctx, x, baseY - 26, 94 + Math.sin(time * 4) * 10, 'rgba(76, 214, 204, 0.65)', 'rgba(236, 192, 109, 0)');
      // Rising vertical beam of turquoise-gold light!
      const beam = ctx.createLinearGradient(x, baseY, x, baseY - 210);
      beam.addColorStop(0, 'rgba(93, 214, 204, 0.36)');
      beam.addColorStop(1, 'rgba(93, 214, 204, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(x - 28, baseY - 210, 56, 210);
    } else {
      drawSoftGlow(ctx, x, baseY - 18, 48 + Math.sin(time * 3) * 8, 'rgba(236, 192, 109, 0.4)', 'rgba(236, 192, 109, 0)');
    }
    drawSpriteGrounded(ctx, bank.extras.seal, x, baseY + 4, 58, 1);
  } else if (kind === 'ally' && obj.allySpeaker) {
    drawAlly(ctx, x, baseY, obj.allySpeaker, time, bank);
  }

  // Contextual floating E badge
  if (isNear && (!completed || kind === 'bell')) {
    const promptY = kind === 'codex' ? baseY - 124 : kind === 'seal' ? baseY - 82 : baseY - 160;
    ctx.strokeStyle = 'rgba(236, 192, 109, 0.94)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, promptY + pulse * 0.6, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0e1928';
    ctx.beginPath();
    ctx.arc(x, promptY + pulse * 0.6, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4ead6';
    ctx.font = 'bold 13px IBM Plex Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', x, promptY + pulse * 0.6);
  }

  ctx.restore();
}

export function drawZoneGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  time: number,
  unlocked: boolean,
  bank: SpriteBank
): void {
  ctx.save();
  if (unlocked) {
    drawSoftGlow(
      ctx,
      x,
      groundY - 110,
      132 + Math.sin(time * 3.4) * 14,
      'rgba(76, 180, 172, 0.56)',
      'rgba(236, 192, 109, 0)'
    );
    // Sweeping golden archway rays
    for (let i = 0; i < 3; i++) {
      const a = Math.sin(time * 2 + i * 2.1) * 0.28;
      ctx.save();
      ctx.translate(x, groundY - 108);
      ctx.rotate(a);
      ctx.fillStyle = 'rgba(255, 224, 148, 0.14)';
      ctx.beginPath();
      ctx.moveTo(-14, 108);
      ctx.lineTo(14, 108);
      ctx.lineTo(36, -96);
      ctx.lineTo(-36, -96);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  if (bank.items.gate) {
    drawSpriteGrounded(ctx, bank.items.gate, x, groundY + 6, 232, 1);
  }
  ctx.restore();
}

export function drawFirePool(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  width: number,
  time: number,
  intensity = 1
): void {
  ctx.save();
  const half = width * 0.5;
  // Warm radiating light pool across stone floor
  drawSoftGlow(
    ctx,
    x,
    groundY - 14,
    half * 1.45,
    `rgba(255, 118, 28, ${0.42 * intensity})`,
    'rgba(210, 42, 12, 0)'
  );

  // Carved dark scorched rim & charred charcoal bed
  ctx.fillStyle = `rgba(34, 18, 12, ${0.88 * intensity})`;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 4, half + 5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(116, 68, 42, ${0.72 * intensity})`;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glowing ember bed coals inside
  const coalGrad = ctx.createRadialGradient(x, groundY + 3, 2, x, groundY + 3, half);
  coalGrad.addColorStop(0, `rgba(255, 206, 98, ${0.95 * intensity})`);
  coalGrad.addColorStop(0.55, `rgba(224, 68, 18, ${0.88 * intensity})`);
  coalGrad.addColorStop(1, `rgba(54, 16, 10, ${0.9 * intensity})`);
  ctx.fillStyle = coalGrad;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 3, half - 2, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back soft orange smoke-lit flame veil
  const backCount = Math.max(5, Math.floor(width / 15));
  for (let i = 0; i < backCount; i++) {
    const t = i / Math.max(1, backCount - 1);
    const edge = Math.sin(t * Math.PI);
    const fx = x - half + 8 + t * (width - 16);
    const sway = Math.sin(time * 9.5 + i * 1.9) * 8;
    const fh = (20 + edge * 32 + Math.sin(time * 12 + i * 2.7) * 9) * intensity;
    const fw = (11 + edge * 7) * intensity;
    ctx.fillStyle = `rgba(218, 62, 16, ${(0.55 + edge * 0.25) * intensity})`;
    ctx.beginPath();
    ctx.moveTo(fx - fw, groundY + 4);
    ctx.bezierCurveTo(
      fx - fw * 1.05,
      groundY - fh * 0.35,
      fx + sway - fw * 0.3,
      groundY - fh * 0.72,
      fx + sway,
      groundY - fh
    );
    ctx.bezierCurveTo(
      fx + sway + fw * 0.35,
      groundY - fh * 0.65,
      fx + fw * 1.05,
      groundY - fh * 0.3,
      fx + fw,
      groundY + 4
    );
    ctx.closePath();
    ctx.fill();
  }

  // Mid amber flame tongues
  const midCount = Math.max(4, Math.floor(width / 18));
  for (let i = 0; i < midCount; i++) {
    const t = i / Math.max(1, midCount - 1);
    const edge = Math.sin(t * Math.PI);
    const fx = x - half + 12 + t * (width - 24);
    const sway = Math.cos(time * 12.2 + i * 2.3) * 6;
    const fh = (14 + edge * 24 + Math.cos(time * 15 + i * 1.7) * 7) * intensity;
    const fw = (7 + edge * 5) * intensity;
    ctx.fillStyle = `rgba(255, 162, 38, ${(0.72 + edge * 0.2) * intensity})`;
    ctx.beginPath();
    ctx.moveTo(fx - fw, groundY + 3);
    ctx.bezierCurveTo(
      fx - fw * 0.9,
      groundY - fh * 0.4,
      fx + sway - fw * 0.25,
      groundY - fh * 0.75,
      fx + sway,
      groundY - fh
    );
    ctx.bezierCurveTo(
      fx + sway + fw * 0.3,
      groundY - fh * 0.68,
      fx + fw * 0.9,
      groundY - fh * 0.35,
      fx + fw,
      groundY + 3
    );
    ctx.closePath();
    ctx.fill();
  }

  // Bright gold-cream inner hot core tongues
  const coreCount = Math.max(3, Math.floor(width / 26));
  for (let i = 0; i < coreCount; i++) {
    const t = (i + 0.5) / coreCount;
    const fx = x - half + 14 + t * (width - 28);
    const sway = Math.sin(time * 16 + i * 3.1) * 3.5;
    const fh = (12 + Math.sin(time * 18 + i * 2.2) * 5) * intensity;
    ctx.fillStyle = `rgba(255, 240, 168, ${0.86 * intensity})`;
    ctx.beginPath();
    ctx.moveTo(fx - 5, groundY + 2);
    ctx.quadraticCurveTo(fx + sway, groundY - fh, fx + 5, groundY + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Floating ember sparks
  for (let i = 0; i < 6; i++) {
    const life = ((time * 0.9 + i * 0.17) % 1);
    const sx = x + Math.sin(i * 4.3 + time * 2.8) * (half * 0.72);
    const sy = groundY - 8 - life * 58 * intensity;
    ctx.fillStyle = `rgba(255, 214, 112, ${(1 - life) * 0.85 * intensity})`;
    ctx.beginPath();
    ctx.arc(sx, sy, (1.8 + (1 - life) * 1.4) * intensity, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawChaseFireWall(
  ctx: CanvasRenderingContext2D,
  wallX: number,
  groundY: number,
  viewHeight: number,
  time: number
): void {
  ctx.save();
  // Blazing advancing curtain of smoke & fire from far left up to wallX
  const grad = ctx.createLinearGradient(wallX - 420, 0, wallX + 90, 0);
  grad.addColorStop(0, 'rgba(30, 8, 6, 0.96)');
  grad.addColorStop(0.55, 'rgba(182, 42, 18, 0.88)');
  grad.addColorStop(0.84, 'rgba(255, 134, 34, 0.72)');
  grad.addColorStop(1, 'rgba(255, 200, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(wallX - 480, 0, 570, viewHeight);

  // Flickering vertical flame pillars along the advancing edge
  for (let i = 0; i < 14; i++) {
    const fy = groundY - i * 44;
    const reach = 38 + Math.sin(time * 14 + i * 1.7) * 24;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 128, 30, 0.75)' : 'rgba(255, 212, 86, 0.62)';
    ctx.beginPath();
    ctx.ellipse(wallX - 18 + reach * 0.35, fy, reach, 26, Math.sin(time * 8 + i) * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export interface SeverShardRender {
  kind: 'helm' | 'arm' | 'leg' | 'blade' | 'pauldron';
  x: number;
  y: number;
  rot: number;
  alpha: number;
  scale: number;
  isBoss: boolean;
}

/**
 * Renders stylized hand-inked samurai cinema finishing-blow debris:
 * tumbling cracked mask/helm, armored arm/leg silhouettes, pauldron, and broken scimitar.
 */
export function drawSeverShard(ctx: CanvasRenderingContext2D, sh: SeverShardRender): void {
  ctx.save();
  ctx.translate(sh.x, sh.y);
  ctx.rotate(sh.rot);
  ctx.scale(sh.scale, sh.scale);
  ctx.globalAlpha = Math.max(0, Math.min(1, sh.alpha));

  ctx.strokeStyle = '#120d10';
  ctx.lineWidth = 1.8;

  if (sh.kind === 'helm') {
    // Cracked Ash Legion horned mask / helmet spinning with crimson ribbon
    ctx.fillStyle = sh.isBoss ? '#3b1820' : '#2a2c34';
    ctx.beginPath();
    ctx.moveTo(-12, -14);
    ctx.quadraticCurveTo(0, -22, 13, -12);
    ctx.lineTo(14, 8);
    ctx.lineTo(4, 15);
    ctx.lineTo(-10, 12);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cracked eye slits glowing ember orange
    ctx.fillStyle = '#ff6b35';
    ctx.fillRect(-7, -3, 5, 2.5);
    ctx.fillRect(2, -3, 5, 2.5);
    // Tattered crimson crest ribbon
    ctx.fillStyle = '#9e231e';
    ctx.beginPath();
    ctx.moveTo(-2, -18);
    ctx.quadraticCurveTo(-14, -28, -22, -22);
    ctx.lineTo(-10, -14);
    ctx.closePath();
    ctx.fill();
  } else if (sh.kind === 'arm') {
    // Stylized armored forearm & bracer silhouette
    ctx.fillStyle = '#25262e';
    ctx.beginPath();
    ctx.roundRect(-16, -6, 32, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5a2320';
    ctx.fillRect(-16, -5, 6, 10);
    ctx.fillStyle = '#b9893d';
    ctx.fillRect(2, -6, 4, 12);
  } else if (sh.kind === 'leg') {
    // Stylized greave / shin armor piece
    ctx.fillStyle = '#20222a';
    ctx.beginPath();
    ctx.moveTo(-18, -5);
    ctx.lineTo(14, -7);
    ctx.lineTo(18, 6);
    ctx.lineTo(-14, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8b2620';
    ctx.fillRect(-18, -5, 5, 11);
  } else if (sh.kind === 'blade') {
    // Broken curved scimitar shard glinting steel
    ctx.fillStyle = '#c8d2dc';
    ctx.beginPath();
    ctx.moveTo(-20, 4);
    ctx.quadraticCurveTo(0, -6, 22, -2);
    ctx.lineTo(14, 5);
    ctx.quadraticCurveTo(-4, 4, -18, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d8a449';
    ctx.fillRect(-14, 1, 4, 7);
  } else {
    // Pauldron armor plate
    ctx.fillStyle = sh.isBoss ? '#6c2420' : '#323640';
    ctx.beginPath();
    ctx.arc(0, 0, 12, Math.PI, 0);
    ctx.lineTo(10, 8);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
