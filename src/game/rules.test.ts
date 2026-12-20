import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advancePuzzleState,
  checkFireHazardHit,
  checkStealthDetection,
  classifySwipeGesture,
  computeAttackDamage,
  computeComboScore,
  computeHoldProgress,
  computeKillSlowMo,
  computeKoHalvesTransform,
  computeLogicalWidth,
  computeMaxHp,
  computeSeverShardImpulses,
  computeTouchMoveSpeedMultiplier,
  computeViewportScale,
  createDefaultSave,
  detectCircleGesture,
  detectIsMobileDevice,
  getEnemyStats,
  isInsideBrazierBlast,
  isPerfectParry,
  isPuzzleSolved,
  purchaseUpgrade,
  resolveEnemyHit,
  resolvePlatformLanding,
  sanitizeSave,
} from './rules';

test('default save and sanitization clamp invalid values safely', () => {
  const clean = sanitizeSave({
    highestChapter: 99,
    honor: -50,
    upgrades: { blade: 10, vitality: -2, parry: 2, agility: 1 },
    unlockedCodex: ['persepolis', 'persepolis', 42],
  });
  assert.equal(clean.highestChapter, 4);
  assert.equal(clean.honor, 0);
  assert.equal(clean.upgrades.blade, 3);
  assert.equal(clean.upgrades.vitality, 0);
  assert.equal(clean.upgrades.parry, 2);
  assert.deepEqual(clean.unlockedCodex, ['persepolis']);
});

test('upgrades deduct honor and raise player stats', () => {
  const s0 = { ...createDefaultSave(), honor: 50 };
  const r1 = purchaseUpgrade(s0, 'vitality');
  assert.equal(r1.ok, true);
  assert.equal(r1.save.honor, 15);
  assert.equal(computeMaxHp(r1.save.upgrades), 8);

  const r2 = purchaseUpgrade(r1.save, 'blade');
  assert.equal(r2.ok, false);
  assert.equal(r2.save.upgrades.blade, 0);
});

test('combat damage scales with combo, blade upgrade, counter, and stealth', () => {
  const up = { blade: 2, vitality: 0, parry: 0, agility: 0 };
  assert.equal(computeAttackDamage(1, up, false, false), 36);
  assert.equal(computeAttackDamage(3, up, false, false), 56);
  assert.equal(computeAttackDamage(1, up, true, false), 56);
  assert.equal(computeAttackDamage(1, up, false, true), 999);
});

test('shielded warden blocks frontal hits unless flanked or staggered', () => {
  const front = resolveEnemyHit({
    rawDamage: 30,
    enemyHasShield: true,
    enemyStaggered: false,
    attackerX: 100,
    enemyX: 200,
    enemyFacing: -1,
  });
  assert.equal(front.blocked, true);
  assert.ok(front.finalDamage < 10);

  const flank = resolveEnemyHit({
    rawDamage: 30,
    enemyHasShield: true,
    enemyStaggered: false,
    attackerX: 260,
    enemyX: 200,
    enemyFacing: -1,
  });
  assert.equal(flank.blocked, false);
  assert.equal(flank.finalDamage, 30);
});

test('stealth detection honors cover and crouch distance', () => {
  const hidden = checkStealthDetection({
    enemyX: 300,
    enemyFacing: -1,
    sightRange: 260,
    playerX: 150,
    playerHidden: true,
    playerCrouching: true,
  });
  assert.equal(hidden.seesPlayer, false);
  assert.ok(hidden.detectionRate < 0);

  const spotted = checkStealthDetection({
    enemyX: 300,
    enemyFacing: -1,
    sightRange: 260,
    playerX: 190,
    playerHidden: false,
    playerCrouching: false,
  });
  assert.equal(spotted.seesPlayer, true);
  assert.ok(spotted.detectionRate > 0);
});

test('parry, combo score, and puzzle transitions behave deterministically', () => {
  assert.equal(isPerfectParry(0.12, true), true);
  assert.equal(isPerfectParry(0, true), false);
  assert.ok(computeComboScore(100, 5) > computeComboScore(100, 1));

  assert.equal(getEnemyStats('boss', 4).hp, 360);

  let relief = [3, 3, 0, 0];
  relief = advancePuzzleState('relief', relief, 0);
  relief = advancePuzzleState('relief', relief, 1);
  assert.equal(isPuzzleSolved('relief', relief, [0, 0, 0, 0]), true);

  const astro = advancePuzzleState('astrolabe', [7, 0, 7], 0);
  assert.equal(isPuzzleSolved('astrolabe', astro, [0, 0, 0]), true);
});

test('language preference, one-way platform landing, and brazier blast radius resolve cleanly', () => {
  assert.equal(sanitizeSave({ language: 'en' }).language, 'en');
  assert.equal(sanitizeSave({ language: 'invalid' }).language, 'fa');

  const plats = [{ x: 420, width: 200, elevation: 130 }];
  assert.equal(
    resolvePlatformLanding({
      playerX: 420,
      prevYOffset: -145,
      nextYOffset: -122,
      vy: 260,
      droppingDown: false,
      platforms: plats,
    }),
    -130
  );
  assert.equal(
    resolvePlatformLanding({
      playerX: 420,
      prevYOffset: -145,
      nextYOffset: -122,
      vy: 260,
      droppingDown: true,
      platforms: plats,
    }),
    null
  );
  assert.equal(isInsideBrazierBlast(500, 120, 610), true);
  assert.equal(isInsideBrazierBlast(500, 120, 660), false);
});

test('mobile platform detection, gestures, circle pebble throw, fire hazards, and hold progress', () => {
  assert.equal(
    detectIsMobileDevice({ hasCoarsePointer: true, maxTouchPoints: 5, userAgent: 'Mozilla/5.0' }),
    true
  );
  assert.equal(
    detectIsMobileDevice({ hasCoarsePointer: false, maxTouchPoints: 0, userAgent: 'Linux x86_64' }),
    false
  );
  assert.equal(
    detectIsMobileDevice({ hasCoarsePointer: false, maxTouchPoints: 0, userAgent: 'iPhone OS 18' }),
    true
  );

  assert.equal(classifySwipeGesture(0, -110, 180), 'jump');
  assert.equal(classifySwipeGesture(0, 110, 180), 'crouch');
  assert.equal(classifySwipeGesture(-120, 8, 180), 'dash-left');
  assert.equal(classifySwipeGesture(120, -6, 180), 'dash-right');
  assert.equal(classifySwipeGesture(12, -10, 180), null);

  // Synthetic drawn circles on right & left halves of a 400px screen
  const makeCircle = (cx: number, cy: number, r: number) =>
    Array.from({ length: 18 }, (_, i) => {
      const a = (i / 17) * Math.PI * 1.9;
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
    });
  assert.equal(detectCircleGesture(makeCircle(310, 420, 50), 400), 'right');
  assert.equal(detectCircleGesture(makeCircle(95, 420, 50), 400), 'left');
  assert.equal(detectCircleGesture([{ x: 10, y: 10 }, { x: 90, y: 10 }], 400), null);

  assert.equal(checkFireHazardHit({ targetX: 300, targetYOffset: 0, fires: [{ x: 310, radius: 34 }] }), true);
  assert.equal(checkFireHazardHit({ targetX: 300, targetYOffset: -80, fires: [{ x: 310, radius: 34 }] }), false);
  assert.equal(checkFireHazardHit({ targetX: 400, targetYOffset: 0, fires: [{ x: 310, radius: 34 }] }), false);

  assert.equal(computeHoldProgress(0, 650), 0);
  assert.equal(computeHoldProgress(325, 650), 0.5);
  assert.equal(computeHoldProgress(900, 650), 1);
});

test('landscape viewport scaling, touch sprint ramp, and finisher shard impulses', () => {
  const mobileScale = computeViewportScale(390);
  assert.ok(mobileScale > 0.5 && mobileScale < 0.65);
  assert.ok(computeLogicalWidth(844, 390) > 1400);

  const desktopScale = computeViewportScale(720);
  assert.ok(desktopScale > 1.0 && desktopScale < 1.15);

  assert.equal(computeTouchMoveSpeedMultiplier(0), 0.92);
  assert.ok(computeTouchMoveSpeedMultiplier(48) > 1.05);
  assert.equal(computeTouchMoveSpeedMultiplier(120), 1.28);

  const normalShards = computeSeverShardImpulses(1, false);
  const heavyShards = computeSeverShardImpulses(-1, true);
  assert.equal(normalShards.length, 5);
  assert.ok(normalShards.some((s) => s.kind === 'helm'));
  assert.ok(normalShards.some((s) => s.kind === 'arm'));
  assert.ok(normalShards.some((s) => s.kind === 'leg'));
  assert.ok(Math.abs(heavyShards[0].vy) > Math.abs(normalShards[0].vy));
});

test('samurai split-apart KO transform and kill slow-motion behave deterministically', () => {
  const k0 = computeKoHalvesTransform(0, 1, false);
  const kMid = computeKoHalvesTransform(0.32, 1, false);
  const kEnd = computeKoHalvesTransform(1.2, 1, false);

  assert.equal(k0.seamGlow, 1);
  assert.equal(k0.alpha, 1);
  assert.ok(kMid.upperX > k0.upperX);
  assert.ok(kMid.upperRot > k0.upperRot);
  assert.ok(kMid.lowerScaleY < 1);
  assert.equal(kEnd.alpha, 0);

  const leftDir = computeKoHalvesTransform(0.3, -1, false);
  assert.ok(leftDir.upperX < 0);
  assert.ok(leftDir.upperRot < 0);

  assert.ok(computeKillSlowMo(true, false, false) > computeKillSlowMo(false, true, false));
  assert.ok(computeKillSlowMo(false, true, false) > computeKillSlowMo(false, false, false));
});

