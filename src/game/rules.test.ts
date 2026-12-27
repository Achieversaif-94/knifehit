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

test('buildStageConfig produces approachable stage 1 and boss stages every 5th stage', () => {
  const s1 = buildStageConfig(1);
  assert.equal(s1.isBoss, false);
  assert.equal(s1.starterKnives.length, 0);
  assert.equal(s1.theme, 'oak');
  assert.ok(s1.knivesToThrow >= 6 && s1.knivesToThrow <= 10);

  const s5 = buildStageConfig(5);
  assert.equal(s5.isBoss, true);
  assert.equal(s5.bossName, 'The Lemon');
  assert.equal(s5.theme, 'lemon');
  assert.equal(s5.bonusApplesOnClear, 10);

  const s10 = buildStageConfig(10);
  assert.equal(s10.isBoss, true);
  assert.equal(s10.bossName, 'The Cheese');
  assert.equal(s10.theme, 'cheese');

  // Verify starter knives never overlap each other.
  for (let s = 1; s <= 20; s += 1) {
    const cfg = buildStageConfig(s);
    for (let i = 0; i < cfg.starterKnives.length; i += 1) {
      for (let j = i + 1; j < cfg.starterKnives.length; j += 1) {
        assert.ok(
          angularDistance(cfg.starterKnives[i], cfg.starterKnives[j]) > KNIFE_HIT_ANGLE * 2,
          `Stage ${s} starter knives too close`,
        );
      }
    }
  }
});

test('computeAngularVelocity reverses smoothly for reverse_cycle stages', () => {
  const s4 = buildStageConfig(4);
  assert.equal(s4.pattern, 'reverse_cycle');
  const velocities = [0, 0.25, 0.5, 0.75, 1.0, 1.25].map((t) =>
    computeAngularVelocity(s4, t / s4.patternFreq),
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
