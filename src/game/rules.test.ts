import test from 'node:test';
import assert from 'node:assert/strict';
import {
  angularDistance,
  computeAppleGain,
  computeStickPoints,
  getImpactLocalAngle,
  KNIFE_HIT_ANGLE,
  normalizeAngle,
  resolveKnifeImpact,
  sanitizeProgress,
  TAU,
  tryUnlockOrEquipKnife,
} from './rules';
import { buildStageConfig, computeAngularVelocity } from './stages';

test('normalizeAngle wraps negative and multi-turn values into [0, 2pi)', () => {
  assert.equal(normalizeAngle(0), 0);
  assert.ok(Math.abs(normalizeAngle(-Math.PI / 2) - (3 * Math.PI) / 2) < 1e-9);
  assert.ok(Math.abs(normalizeAngle(TAU + 0.5) - 0.5) < 1e-9);
  assert.equal(normalizeAngle(TAU), 0);
});

test('angularDistance returns shortest circular arc', () => {
  assert.ok(Math.abs(angularDistance(0.05, TAU - 0.05) - 0.1) < 1e-9);
  assert.ok(Math.abs(angularDistance(0, Math.PI) - Math.PI) < 1e-9);
  assert.ok(Math.abs(angularDistance(1.2, 1.2)) < 1e-9);
});

test('resolveKnifeImpact detects stick, clash, and priority over apple', () => {
  // No knives: clean stick at 6 o'clock (angle 0 when targetRotation = 0).
  const clean = resolveKnifeImpact(0, [], []);
  assert.equal(clean.outcome, 'stick');
  assert.equal(clean.slicedAppleIndices.length, 0);

  // Target rotated by +0.5 rad => bottom impact maps to local angle 2pi - 0.5.
  const impactAngle = getImpactLocalAngle(0.5);
  const clash = resolveKnifeImpact(
    0.5,
    [{ angle: impactAngle + KNIFE_HIT_ANGLE * 0.5, knifeId: 'classic', embedPop: 0 }],
    [{ angle: impactAngle, alive: true }],
  );
  assert.equal(clash.outcome, 'clash');
  assert.equal(clash.clashedKnifeIndex, 0);
  assert.equal(clash.slicedAppleIndices.length, 0, 'clash must take priority over apple slice');

  // Clean apple slice when no knife interferes.
  const slice = resolveKnifeImpact(
    0.5,
    [{ angle: impactAngle + 1.0, knifeId: 'classic', embedPop: 0 }],
    [
      { angle: impactAngle + 0.1, alive: true },
      { angle: impactAngle + 0.05, alive: false },
    ],
  );
  assert.equal(slice.outcome, 'stick');
  assert.deepEqual(slice.slicedAppleIndices, [0]);
});

test('scoring and apple gain helpers compute exact integer values', () => {
  assert.equal(computeStickPoints(0), 1);
  assert.equal(computeStickPoints(1), 2);
  assert.equal(computeAppleGain(2, 10), 12);
});

test('buildStageConfig produces smooth Normal progression with 6 distinct bosses and tougher Hard mode', () => {
  const s1 = buildStageConfig(1, 'normal');
  assert.equal(s1.isBoss, false);
  assert.equal(s1.starterKnives.length, 0);
  assert.equal(s1.knivesToThrow, 5);
  assert.ok(s1.baseSpeed <= 0.9, 'Normal stage 1 must be slow and approachable');

  const s4 = buildStageConfig(4, 'normal');
  assert.equal(s4.isBoss, false);
  assert.equal(s4.pattern, 'ease_wave', 'Normal stage 4 must stay smooth without jarring reversal');
  assert.ok(s4.baseSpeed <= 1.15, 'Normal stage 4 must stay slow and precise');
  assert.ok(s4.starterKnives.length <= 1, 'Normal stage 4 must have at most 1 starter knife');

  // Normal bosses every 5th stage cycle through all 6 distinct bosses.
  assert.equal(buildStageConfig(5, 'normal').bossName, 'The Lemon');
  assert.equal(buildStageConfig(10, 'normal').bossName, 'The Cheese');
  assert.equal(buildStageConfig(15, 'normal').bossName, 'The Shield');
  assert.equal(buildStageConfig(20, 'normal').bossName, 'The Compass');
  assert.equal(buildStageConfig(25, 'normal').bossName, 'The Donut');
  assert.equal(buildStageConfig(30, 'normal').bossName, 'The Crown');

  // Hard Mode is tougher, has bosses every 3rd stage, and awards bonus apples.
  const h1 = buildStageConfig(1, 'hard');
  const h3 = buildStageConfig(3, 'hard');
  assert.ok(h1.baseSpeed > s4.baseSpeed, 'Hard stage 1 must be faster than Normal stage 4');
  assert.equal(h3.isBoss, true);
  assert.equal(h3.bossName, 'The Lemon');
  assert.equal(h3.cycleLength, 3);
  assert.ok(h3.bonusApplesOnClear > buildStageConfig(5, 'normal').bonusApplesOnClear);

  // Verify starter knives never overlap each other in either mode.
  for (const mode of ['normal', 'hard'] as const) {
    for (let s = 1; s <= 30; s += 1) {
      const cfg = buildStageConfig(s, mode);
      for (let i = 0; i < cfg.starterKnives.length; i += 1) {
        for (let j = i + 1; j < cfg.starterKnives.length; j += 1) {
          assert.ok(
            angularDistance(cfg.starterKnives[i], cfg.starterKnives[j]) > KNIFE_HIT_ANGLE * 2,
            `${mode} stage ${s} starter knives too close`,
          );
        }
      }
    }
  }
});

test('computeAngularVelocity reverses smoothly on reverse_cycle stages', () => {
  const s15 = buildStageConfig(15, 'normal');
  const h3 = buildStageConfig(3, 'hard');
  assert.equal(s15.pattern, 'reverse_cycle');
  assert.equal(h3.pattern, 'reverse_cycle');
  const velocities = [0, 0.25, 0.5, 0.75, 1.0, 1.25].map((t) =>
    computeAngularVelocity(s15, t / s15.patternFreq),
  );
  const hasPositive = velocities.some((v) => v > 0.2);
  const hasNegative = velocities.some((v) => v < -0.2);
  assert.ok(hasPositive && hasNegative, 'reverse_cycle must spin in both directions');
});

test('tryUnlockOrEquipKnife enforces apple costs and persists unlocked state', () => {
  const initial = sanitizeProgress({ apples: 20, unlockedKnives: ['classic'], equippedKnife: 'classic' });

  const tooExpensive = tryUnlockOrEquipKnife(initial, 'tanto');
  assert.equal(tooExpensive.action, 'insufficient');
  assert.equal(tooExpensive.next.apples, 20);

  const unlock = tryUnlockOrEquipKnife(initial, 'damascus');
  assert.equal(unlock.action, 'unlocked');
  assert.equal(unlock.next.apples, 5);
  assert.equal(unlock.next.equippedKnife, 'damascus');
  assert.ok(unlock.next.unlockedKnives.includes('damascus'));

  const reequip = tryUnlockOrEquipKnife(unlock.next, 'classic');
  assert.equal(reequip.action, 'equipped');
  assert.equal(reequip.next.equippedKnife, 'classic');
  assert.equal(reequip.next.apples, 5);
});

test('Epic and Legendary blades expose dazzling trail styles while Common and Rare do not', async () => {
  const { getBladeTrailStyle, hasSpecialTrail } = await import('./knives');
  assert.equal(hasSpecialTrail('classic'), false);
  assert.equal(hasSpecialTrail('damascus'), false);
  assert.equal(hasSpecialTrail('tanto'), false);
  assert.equal(getBladeTrailStyle('classic'), null);

  const cleaver = getBladeTrailStyle('cleaver');
  const kunai = getBladeTrailStyle('kunai');
  const royal = getBladeTrailStyle('royal');

  assert.ok(cleaver, 'Copper Cleaver (Epic) must have a trail style');
  assert.ok(kunai, 'Jade Kunai (Epic) must have a trail style');
  assert.ok(royal, 'Gilded Royal (Legendary) must have a trail style');

  assert.equal(cleaver.hasDoubleHalo, false);
  assert.equal(royal.hasDoubleHalo, true);
  assert.ok(royal.ribbonWidth > cleaver.ribbonWidth);
  assert.ok(royal.impactSparks > cleaver.impactSparks);
  assert.ok(royal.impactStars > kunai.impactStars);
});
