import { GAME_ASSETS } from './assets';
import type { AllySpeakerId, EnemyArchetype, SpeakerId } from './types';

export interface SlicedSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  nativeFacing: 1 | -1;
}

export interface EnemyAnimSet {
  idle: SlicedSprite | null;
  walkA: SlicedSprite | null;
  walkB: SlicedSprite | null;
  windup: SlicedSprite | null;
  attack: SlicedSprite | null;
  stagger: SlicedSprite | null;
}

export interface SpriteBank {
  ready: boolean;
  kenji: {
    idle: SlicedSprite | null;
    runA: SlicedSprite | null;
    runB: SlicedSprite | null;
    slash1: SlicedSprite | null;
    slash2: SlicedSprite | null;
    slashJump: SlicedSprite | null;
    parry: SlicedSprite | null;
    crouch: SlicedSprite | null;
    crouchWalkA: SlicedSprite | null;
    crouchWalkB: SlicedSprite | null;
    stealthLunge: SlicedSprite | null;
    hurtRecoil: SlicedSprite | null;
  };
  allies: Partial<Record<AllySpeakerId, SlicedSprite>>;
  enemies: Record<EnemyArchetype, SlicedSprite | null>;
  enemyAnims: Record<EnemyArchetype, EnemyAnimSet>;
  props: {
    lantern: SlicedSprite | null;
    cypress: SlicedSprite | null;
    brazier: SlicedSprite | null;
    column: SlicedSprite | null;
    shrub: SlicedSprite | null;
  };
  items: {
    scroll: SlicedSprite | null;
    shrine: SlicedSprite | null;
    astrolabe: SlicedSprite | null;
    gate: SlicedSprite | null;
  };
  extras: {
    platform: SlicedSprite | null;
    hangingBrazier: SlicedSprite | null;
    bell: SlicedSprite | null;
    seal: SlicedSprite | null;
  };
  portraits: Partial<Record<SpeakerId, HTMLCanvasElement>>;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function isNearWhite(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return min >= 232 || (min >= 216 && max - min <= 14);
}

function isPureWhiteBg(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return min >= 244 && max - min <= 8;
}

/**
 * Erases the razor-thin horizontal ground line running across enemy_sprite_sheet
 * ONLY where the pixel is flanked above and below by near-white background.
 */
function stripEnemyBaseline(img: HTMLImageElement): HTMLCanvasElement {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return c;
  ctx.drawImage(img, 0, 0);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const yStart = Math.floor(h * 0.65);
  const yEnd = Math.floor(h * 0.88);
  const lineRows = new Set<number>();

  for (let y = yStart; y < yEnd; y++) {
    let darkCount = 0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i] < 110 && data[i + 1] < 110 && data[i + 2] < 110) darkCount++;
    }
    if (darkCount > w * 0.45) {
      lineRows.add(y);
      lineRows.add(y - 1);
      lineRows.add(y + 1);
    }
  }

  for (const y of lineRows) {
    if (y < 4 || y >= h - 4) continue;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (isNearWhite(data[i], data[i + 1], data[i + 2])) continue;
      const aboveIdx = ((y - 4) * w + x) * 4;
      const belowIdx = ((y + 4) * w + x) * 4;
      const whiteAbove = isNearWhite(data[aboveIdx], data[aboveIdx + 1], data[aboveIdx + 2]);
      const whiteBelow = isNearWhite(data[belowIdx], data[belowIdx + 1], data[belowIdx + 2]);
      if (whiteAbove && whiteBelow) {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
        data[i + 3] = 255;
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return c;
}

function extractCleanSprite(
  source: HTMLImageElement | HTMLCanvasElement,
  sxFrac: number,
  syFrac: number,
  swFrac: number,
  shFrac: number,
  nativeFacing: 1 | -1,
  opts?: { punchPureWhite?: boolean; keepMainComponent?: boolean }
): SlicedSprite | null {
  const srcW = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcH = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  const sx = Math.max(0, Math.floor(srcW * sxFrac));
  const sy = Math.max(0, Math.floor(srcH * syFrac));
  const sw = Math.min(srcW - sx, Math.floor(srcW * swFrac));
  const sh = Math.min(srcH - sy, Math.floor(srcH * shFrac));
  if (sw <= 4 || sh <= 4) return null;

  const work = document.createElement('canvas');
  work.width = sw;
  work.height = sh;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);

  const imageData = ctx.getImageData(0, 0, sw, sh);
  const data = imageData.data;

  const visited = new Uint8Array(sw * sh);
  const queue = new Int32Array(sw * sh);
  let head = 0;
  let tail = 0;

  const pushIfBg = (x: number, y: number, strictOnly = false) => {
    const p = y * sw + x;
    if (visited[p]) return;
    const i = p * 4;
    const match = strictOnly
      ? isPureWhiteBg(data[i], data[i + 1], data[i + 2])
      : isNearWhite(data[i], data[i + 1], data[i + 2]);
    if (data[i + 3] === 0 || match) {
      visited[p] = 1;
      data[i + 3] = 0;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < sw; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, sh - 1);
  }
  for (let y = 0; y < sh; y++) {
    pushIfBg(0, y);
    pushIfBg(sw - 1, y);
  }

  if (opts?.punchPureWhite) {
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        pushIfBg(x, y, true);
      }
    }
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % sw;
    const y = (p - x) / sw;
    if (x > 0) pushIfBg(x - 1, y);
    if (x < sw - 1) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y < sh - 1) pushIfBg(x, y + 1);
  }

  if (opts?.keepMainComponent) {
    const labels = new Int32Array(sw * sh);
    const compSizes: number[] = [0];
    const bfs = new Int32Array(sw * sh);
    let maxLabel = 0;
    let maxSize = 0;

    for (let p = 0; p < sw * sh; p++) {
      if (labels[p] !== 0 || data[p * 4 + 3] <= 24) continue;
      const lbl = compSizes.length;
      let count = 0;
      let qh = 0;
      let qt = 0;
      labels[p] = lbl;
      bfs[qt++] = p;
      while (qh < qt) {
        const cur = bfs[qh++];
        count++;
        const cx = cur % sw;
        const cy = (cur - cx) / sw;
        if (cx > 0) {
          const n = cur - 1;
          if (labels[n] === 0 && data[n * 4 + 3] > 24) { labels[n] = lbl; bfs[qt++] = n; }
        }
        if (cx < sw - 1) {
          const n = cur + 1;
          if (labels[n] === 0 && data[n * 4 + 3] > 24) { labels[n] = lbl; bfs[qt++] = n; }
        }
        if (cy > 0) {
          const n = cur - sw;
          if (labels[n] === 0 && data[n * 4 + 3] > 24) { labels[n] = lbl; bfs[qt++] = n; }
        }
        if (cy < sh - 1) {
          const n = cur + sw;
          if (labels[n] === 0 && data[n * 4 + 3] > 24) { labels[n] = lbl; bfs[qt++] = n; }
        }
      }
      compSizes.push(count);
      if (count > maxSize) {
        maxSize = count;
        maxLabel = lbl;
      }
    }

    const minKeep = Math.max(180, maxSize * 0.04);
    for (let p = 0; p < sw * sh; p++) {
      const lbl = labels[p];
      if (lbl > 0 && lbl !== maxLabel && compSizes[lbl] < minKeep) {
        data[p * 4 + 3] = 0;
      }
    }
  }

  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      const p = y * sw + x;
      const i = p * 4;
      if (data[i + 3] === 0) continue;
      const adjTransparent =
        data[((y - 1) * sw + x) * 4 + 3] === 0 ||
        data[((y + 1) * sw + x) * 4 + 3] === 0 ||
        data[(y * sw + (x - 1)) * 4 + 3] === 0 ||
        data[(y * sw + (x + 1)) * 4 + 3] === 0;
      if (adjTransparent) {
        const min = Math.min(data[i], data[i + 1], data[i + 2]);
        if (min >= 196) {
          data[i + 3] = Math.round(data[i + 3] * ((255 - min) / 59));
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  let minX = sw;
  let maxX = 0;
  let minY = sh;
  let maxY = 0;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (data[(y * sw + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return null;
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const trimmed = document.createElement('canvas');
  trimmed.width = cw;
  trimmed.height = ch;
  const tctx = trimmed.getContext('2d');
  if (!tctx) return null;
  tctx.drawImage(work, minX, minY, cw, ch, 0, 0, cw, ch);

  return { canvas: trimmed, width: cw, height: ch, nativeFacing };
}

function tintSprite(sp: SlicedSprite | null, rgba: string): SlicedSprite | null {
  if (!sp) return null;
  const c = document.createElement('canvas');
  c.width = sp.width;
  c.height = sp.height;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(sp.canvas, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = rgba;
  ctx.fillRect(0, 0, c.width, c.height);
  return { canvas: c, width: sp.width, height: sp.height, nativeFacing: sp.nativeFacing };
}

function cropRawCanvas(
  img: HTMLImageElement,
  sxFrac: number,
  syFrac: number,
  swFrac: number,
  shFrac: number
): HTMLCanvasElement {
  const sx = Math.floor(img.naturalWidth * sxFrac);
  const sy = Math.floor(img.naturalHeight * syFrac);
  const sw = Math.floor(img.naturalWidth * swFrac);
  const sh = Math.floor(img.naturalHeight * shFrac);
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext('2d');
  if (ctx) ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  return c;
}

function emptyAnimSet(): EnemyAnimSet {
  return { idle: null, walkA: null, walkB: null, windup: null, attack: null, stagger: null };
}

export function createEmptySpriteBank(): SpriteBank {
  return {
    ready: false,
    kenji: {
      idle: null,
      runA: null,
      runB: null,
      slash1: null,
      slash2: null,
      slashJump: null,
      parry: null,
      crouch: null,
      crouchWalkA: null,
      crouchWalkB: null,
      stealthLunge: null,
      hurtRecoil: null,
    },
    allies: {},
    enemies: { scout: null, archer: null, warden: null, assassin: null, boss: null },
    enemyAnims: {
      scout: emptyAnimSet(),
      archer: emptyAnimSet(),
      warden: emptyAnimSet(),
      assassin: emptyAnimSet(),
      boss: emptyAnimSet(),
    },
    props: { lantern: null, cypress: null, brazier: null, column: null, shrub: null },
    items: { scroll: null, shrine: null, astrolabe: null, gate: null },
    extras: { platform: null, hangingBrazier: null, bell: null, seal: null },
    portraits: {},
  };
}

let cachedBankPromise: Promise<SpriteBank> | null = null;

export function loadSpriteBank(): Promise<SpriteBank> {
  if (cachedBankPromise) return cachedBankPromise;

  cachedBankPromise = (async () => {
    const bank = createEmptySpriteBank();
    try {
      const [
        kenjiImg,
        kenjiImg2,
        kenjiStealthImg,
        alliesImg,
        enemyImg,
        scoutAnimImg,
        wardenArcherAnimImg,
        bossAnimImg,
        propsImg,
        itemsImg,
        extrasImg,
        portraitImg,
      ] = await Promise.all([
        loadImage(GAME_ASSETS.kenjiSpriteSheet),
        loadImage(GAME_ASSETS.kenjiActionSheet2),
        loadImage(GAME_ASSETS.kenjiStealthAnimSheet),
        loadImage(GAME_ASSETS.persianAlliesSheet),
        loadImage(GAME_ASSETS.enemySpriteSheet),
        loadImage(GAME_ASSETS.enemyScoutAnimSheet),
        loadImage(GAME_ASSETS.enemyWardenArcherAnim),
        loadImage(GAME_ASSETS.enemyBossAnimSheet),
        loadImage(GAME_ASSETS.propsPersianSheet),
        loadImage(GAME_ASSETS.itemsPersianSheet),
        loadImage(GAME_ASSETS.persianStageExtrasSheet),
        loadImage(GAME_ASSETS.portraitPersianSheet),
      ]);

      // Clean global baseline on enemy sheet 1
      const cleanEnemySheet = stripEnemyBaseline(enemyImg);

      // Mask out Pose 4's bent left leg protruding into bottom-right of Kenji Sheet 1 Pose 3
      const cleanKenjiSlashSheet = document.createElement('canvas');
      cleanKenjiSlashSheet.width = kenjiImg.naturalWidth;
      cleanKenjiSlashSheet.height = kenjiImg.naturalHeight;
      const ksCtx = cleanKenjiSlashSheet.getContext('2d');
      if (ksCtx) {
        ksCtx.drawImage(kenjiImg, 0, 0);
        ksCtx.fillStyle = '#FFFFFF';
        ksCtx.fillRect(
          Math.floor(kenjiImg.naturalWidth * 0.745),
          Math.floor(kenjiImg.naturalHeight * 0.48),
          Math.ceil(kenjiImg.naturalWidth * 0.08),
          Math.ceil(kenjiImg.naturalHeight * 0.32)
        );
      }

      // Kenji Sheet 1 (4 poses, facing RIGHT)
      bank.kenji.idle = extractCleanSprite(kenjiImg, 0.02, 0.14, 0.22, 0.64, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.kenji.runA = extractCleanSprite(kenjiImg, 0.25, 0.14, 0.238, 0.64, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.kenji.slash1 = extractCleanSprite(cleanKenjiSlashSheet, 0.492, 0.14, 0.305, 0.64, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.kenji.parry = extractCleanSprite(kenjiImg, 0.748, 0.12, 0.24, 0.66, 1, { punchPureWhite: true, keepMainComponent: true });

      // Kenji Sheet 2 (4 MORE poses, facing RIGHT)
      bank.kenji.slash2 = extractCleanSprite(kenjiImg2, 0.01, 0.26, 0.32, 0.62, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.kenji.slashJump = extractCleanSprite(kenjiImg2, 0.31, 0.08, 0.23, 0.70, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.kenji.runB = extractCleanSprite(kenjiImg2, 0.515, 0.22, 0.245, 0.66, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.kenji.crouch = extractCleanSprite(kenjiImg2, 0.76, 0.32, 0.225, 0.56, 1, { punchPureWhite: true, keepMainComponent: true });

      // Kenji Stealth & Crouch-Walk Sheet (4 MORE poses -> 12 distinct poses!)
      bank.kenji.crouchWalkA = extractCleanSprite(kenjiStealthImg, 0.02, 0.29, 0.21, 0.43, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.kenji.crouchWalkB = extractCleanSprite(kenjiStealthImg, 0.255, 0.29, 0.23, 0.43, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.kenji.stealthLunge = extractCleanSprite(kenjiStealthImg, 0.50, 0.29, 0.315, 0.43, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.kenji.hurtRecoil = extractCleanSprite(kenjiStealthImg, 0.818, 0.25, 0.165, 0.48, 1, { punchPureWhite: true, keepMainComponent: true });

      // Full-body Persian Allies Sheet (Mehrafarin, Farhad, Khosrow, Bahram)
      const meh = extractCleanSprite(alliesImg, 0.02, 0.12, 0.20, 0.86, 1, { punchPureWhite: true, keepMainComponent: true });
      const far = extractCleanSprite(alliesImg, 0.25, 0.01, 0.25, 0.97, 1, { punchPureWhite: true, keepMainComponent: true });
      const kho = extractCleanSprite(alliesImg, 0.525, 0.05, 0.24, 0.92, 1, { punchPureWhite: true, keepMainComponent: true });
      const bah = extractCleanSprite(alliesImg, 0.775, 0.07, 0.21, 0.90, 1, { punchPureWhite: true, keepMainComponent: true });
      if (meh) bank.allies.mehrafarin = meh;
      if (far) bank.allies.farhad = far;
      if (kho) bank.allies.khosrow = kho;
      if (bah) bank.allies.bahram = bah;

      // Enemy Base Sheet 1 (visually facing RIGHT = +1, matching all Turn 3 anim sheets)
      bank.enemies.scout = extractCleanSprite(cleanEnemySheet, 0.02, 0.18, 0.235, 0.62, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.enemies.archer = extractCleanSprite(cleanEnemySheet, 0.26, 0.18, 0.232, 0.62, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.enemies.warden = extractCleanSprite(cleanEnemySheet, 0.485, 0.18, 0.23, 0.62, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.enemies.boss = extractCleanSprite(cleanEnemySheet, 0.70, 0.14, 0.285, 0.66, 1, { punchPureWhite: true, keepMainComponent: true });

      // Enemy Multi-Frame Animations: Scout (new 4 poses ALL face RIGHT = +1!)
      const scoutWalkA = extractCleanSprite(scoutAnimImg, 0.01, 0.22, 0.25, 0.60, 1, { punchPureWhite: true, keepMainComponent: true });
      const scoutWalkB = extractCleanSprite(scoutAnimImg, 0.26, 0.22, 0.245, 0.60, 1, { punchPureWhite: true, keepMainComponent: true });
      const scoutWindup = extractCleanSprite(scoutAnimImg, 0.51, 0.16, 0.22, 0.66, 1, { punchPureWhite: true, keepMainComponent: true });
      const scoutAttack = extractCleanSprite(scoutAnimImg, 0.725, 0.22, 0.265, 0.60, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.enemyAnims.scout = {
        idle: bank.enemies.scout,
        walkA: scoutWalkA,
        walkB: scoutWalkB,
        windup: scoutWindup,
        attack: scoutAttack,
        stagger: bank.enemies.scout,
      };

      // Assassin derives tinted multi-frame anims from Scout!
      const tintColor = 'rgba(46, 20, 74, 0.40)';
      bank.enemies.assassin = tintSprite(bank.enemies.scout, tintColor);
      bank.enemyAnims.assassin = {
        idle: bank.enemies.assassin,
        walkA: tintSprite(scoutWalkA, tintColor),
        walkB: tintSprite(scoutWalkB, tintColor),
        windup: tintSprite(scoutWindup, tintColor),
        attack: tintSprite(scoutAttack, tintColor),
        stagger: bank.enemies.assassin,
      };

      // Archer & Warden Multi-Frame Animations (new 4 poses ALL face RIGHT = +1!)
      const archerWalk = extractCleanSprite(wardenArcherAnimImg, 0.01, 0.24, 0.265, 0.60, 1, { punchPureWhite: true, keepMainComponent: true });
      const archerDraw = extractCleanSprite(wardenArcherAnimImg, 0.28, 0.12, 0.255, 0.72, 1, { punchPureWhite: true, keepMainComponent: true });
      const wardenWalk = extractCleanSprite(wardenArcherAnimImg, 0.525, 0.18, 0.215, 0.66, 1, { punchPureWhite: true, keepMainComponent: true });
      const wardenAttack = extractCleanSprite(wardenArcherAnimImg, 0.735, 0.18, 0.255, 0.66, 1, { punchPureWhite: true, keepMainComponent: true });

      bank.enemyAnims.archer = {
        idle: bank.enemies.archer,
        walkA: archerWalk,
        walkB: bank.enemies.archer,
        windup: archerDraw,
        attack: archerDraw,
        stagger: bank.enemies.archer,
      };

      bank.enemyAnims.warden = {
        idle: bank.enemies.warden,
        walkA: wardenWalk,
        walkB: bank.enemies.warden,
        windup: wardenWalk,
        attack: wardenAttack,
        stagger: bank.enemies.warden,
      };

      // Ash Sovereign Boss Multi-Frame Animations (new 4 poses ALL face RIGHT = +1!)
      const bossWalk = extractCleanSprite(bossAnimImg, 0.005, 0.22, 0.275, 0.62, 1, { punchPureWhite: true, keepMainComponent: true });
      const bossWindup = extractCleanSprite(bossAnimImg, 0.24, 0.06, 0.26, 0.76, 1, { punchPureWhite: true, keepMainComponent: true });
      const bossAttack = extractCleanSprite(bossAnimImg, 0.495, 0.22, 0.305, 0.62, 1, { punchPureWhite: true, keepMainComponent: true });
      const bossStagger = extractCleanSprite(bossAnimImg, 0.77, 0.24, 0.225, 0.58, 1, { punchPureWhite: true, keepMainComponent: true });

      bank.enemyAnims.boss = {
        idle: bank.enemies.boss,
        walkA: bossWalk,
        walkB: bank.enemies.boss,
        windup: bossWindup,
        attack: bossAttack,
        stagger: bossStagger,
      };

      // Persian architectural & garden props (5 clean slots)
      bank.props.lantern = extractCleanSprite(propsImg, 0.02, 0.12, 0.18, 0.76, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.props.cypress = extractCleanSprite(propsImg, 0.20, 0.04, 0.175, 0.84, 1, { keepMainComponent: true });
      bank.props.brazier = extractCleanSprite(propsImg, 0.375, 0.28, 0.17, 0.60, 1, { punchPureWhite: true, keepMainComponent: false });
      bank.props.column = extractCleanSprite(propsImg, 0.545, 0.18, 0.19, 0.70, 1, { keepMainComponent: true });
      bank.props.shrub = extractCleanSprite(propsImg, 0.735, 0.38, 0.25, 0.50, 1, { punchPureWhite: true, keepMainComponent: true });

      // Persian interactive landmarks (4 clean slots)
      bank.items.scroll = extractCleanSprite(itemsImg, 0.02, 0.18, 0.225, 0.66, 1, { keepMainComponent: true });
      bank.items.shrine = extractCleanSprite(itemsImg, 0.245, 0.14, 0.255, 0.72, 1, { keepMainComponent: true });
      bank.items.astrolabe = extractCleanSprite(itemsImg, 0.495, 0.10, 0.215, 0.76, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.items.gate = extractCleanSprite(itemsImg, 0.71, 0.14, 0.27, 0.72, 1, { keepMainComponent: true });

      // Stage Extras (platform ledge, hanging oil brazier, temple bell, lotus floor seal)
      bank.extras.platform = extractCleanSprite(extrasImg, 0.015, 0.35, 0.365, 0.32, 1, { keepMainComponent: true });
      bank.extras.hangingBrazier = extractCleanSprite(extrasImg, 0.385, 0.16, 0.13, 0.62, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.extras.bell = extractCleanSprite(extrasImg, 0.53, 0.22, 0.20, 0.56, 1, { punchPureWhite: true, keepMainComponent: true });
      bank.extras.seal = extractCleanSprite(extrasImg, 0.74, 0.38, 0.245, 0.36, 1, { keepMainComponent: true });

      // Bust portraits from 2x2 sheet
      bank.portraits.mehrafarin = cropRawCanvas(portraitImg, 0.032, 0.04, 0.448, 0.435);
      bank.portraits.farhad = cropRawCanvas(portraitImg, 0.52, 0.04, 0.448, 0.435);
      bank.portraits.khosrow = cropRawCanvas(portraitImg, 0.032, 0.52, 0.448, 0.438);
      bank.portraits.bahram = cropRawCanvas(portraitImg, 0.52, 0.52, 0.448, 0.438);

      if (bank.enemies.boss) {
        const bc = document.createElement('canvas');
        bc.width = 160;
        bc.height = 160;
        const bctx = bc.getContext('2d');
        if (bctx) {
          const grad = bctx.createLinearGradient(0, 0, 0, 160);
          grad.addColorStop(0, '#18101c');
          grad.addColorStop(1, '#5a211b');
          bctx.fillStyle = grad;
          bctx.fillRect(0, 0, 160, 160);
          const bs = bank.enemies.boss;
          bctx.drawImage(
            bs.canvas,
            bs.width * 0.18,
            bs.height * 0.0,
            bs.width * 0.62,
            bs.height * 0.48,
            4,
            8,
            152,
            152
          );
          bank.portraits.sovereign = bc;
        }
      }

      bank.ready = true;
    } catch {
      // Keep graceful state
    }
    return bank;
  })();

  return cachedBankPromise;
}
