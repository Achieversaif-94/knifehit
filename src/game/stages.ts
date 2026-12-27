import type { GameMode, RotationPattern, StageConfig, TargetTheme } from './types';

const NORMAL_THEMES: readonly TargetTheme[] = ['oak', 'birch', 'cedar', 'mahogany'];

const BOSS_ROTATION: readonly { theme: TargetTheme; name: string }[] = [
  { theme: 'lemon', name: 'The Lemon' },
  { theme: 'cheese', name: 'The Cheese' },
  { theme: 'shield', name: 'The Shield' },
  { theme: 'compass', name: 'The Compass' },
  { theme: 'donut', name: 'The Donut' },
  { theme: 'crown', name: 'The Crown' },
];

const TAU = Math.PI * 2;

/** Simple deterministic hash so every stage spawns fair, repeatable, well-spaced obstacles. */
function seededRandom(seed: number): () => number {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function angularGap(a: number, b: number): number {
  const diff = Math.abs((((a - b) % TAU) + TAU) % TAU);
  return Math.min(diff, TAU - diff);
}

/**
 * Generates well-spaced starter knife angles and apple angles that never collide
 * with each other and give fair gaps for player throws.
 */
function pickWellSpacedAngles(
  count: number,
  existing: number[],
  minGap: number,
  rand: () => number,
): number[] {
  const result: number[] = [];
  let attempts = 0;
  while (result.length < count && attempts < 240) {
    attempts += 1;
    const candidate = rand() * TAU;
    const tooCloseExisting = existing.some((a) => angularGap(candidate, a) < minGap);
    const tooCloseNew = result.some((a) => angularGap(candidate, a) < minGap);
    if (!tooCloseExisting && !tooCloseNew) {
      result.push(candidate);
    }
  }
  return result;
}

export function buildStageConfig(
  stageNumber: number,
  mode: GameMode = 'normal',
): StageConfig {
  const stage = Math.max(1, Math.floor(stageNumber));
  const isHard = mode === 'hard';
  const cycleLength = isHard ? 3 : 5;
  const isBoss = stage % cycleLength === 0;
  const rand = seededRandom(stage * 97 + (isBoss ? 131 : 7) + (isHard ? 997 : 0));

  const bossOrdinal = Math.floor(stage / cycleLength) - 1;
  const tier = Math.floor((stage - 1) / cycleLength);
  const posInCycle = (stage - 1) % cycleLength;

  let theme: TargetTheme;
  let bossName: string | null = null;

  if (isBoss) {
    const bossIndex = Math.max(0, bossOrdinal) % BOSS_ROTATION.length;
    theme = BOSS_ROTATION[bossIndex].theme;
    bossName = BOSS_ROTATION[bossIndex].name;
  } else {
    theme = NORMAL_THEMES[(posInCycle + tier) % NORMAL_THEMES.length];
  }

  let knivesToThrow: number;
  let starterCount: number;
  let appleCount: number;
  let baseSpeed: number;
  let pattern: RotationPattern;
  let patternFreq: number;
  let bonusApplesOnClear: number;
  let minStarterGap: number;

  if (isHard) {
    // Hard Mode: tougher bosses every 3rd stage, brisker rotation, tighter obstacles, richer apple payouts.
    knivesToThrow = isBoss
      ? Math.min(14, 10 + Math.min(tier, 3) + (tier >= 3 ? 1 : 0))
      : Math.min(12, 8 + Math.min(posInCycle, 2) + Math.min(tier, 2));

    starterCount = isBoss
      ? Math.min(4, 2 + Math.floor(tier / 2))
      : stage === 1
        ? 1
        : Math.min(4, 1 + Math.floor((posInCycle + tier) / 2));

    appleCount = isBoss ? 3 : Math.min(3, 1 + (stage % 2));
    minStarterGap = 0.62;
    baseSpeed = Math.min(3.15, 1.56 + (stage - 1) * 0.1 + (isBoss ? 0.24 : 0));
    bonusApplesOnClear = isBoss ? Math.min(25, 15 + tier * 2) : 0;

    if (stage === 1) {
      pattern = 'ease_wave';
      patternFreq = 0.48;
    } else if (stage === 2) {
      pattern = 'pulse_stop';
      patternFreq = 0.46;
    } else if (isBoss) {
      const hardBossPatterns: RotationPattern[] = ['reverse_cycle', 'burst_flip', 'pulse_stop'];
      pattern = hardBossPatterns[tier % hardBossPatterns.length];
      patternFreq = Math.min(0.72, 0.44 + tier * 0.06);
    } else {
      const hardPatterns: RotationPattern[] = ['pulse_stop', 'reverse_cycle', 'burst_flip'];
      pattern = hardPatterns[(stage + tier) % hardPatterns.length];
      patternFreq = Math.min(0.68, 0.42 + tier * 0.05);
    }
  } else {
    // Normal Mode: smooth, slow, precise progression so players climb well past stage 4, 5, 10+.
    knivesToThrow = isBoss
      ? Math.min(11, 8 + Math.min(tier, 3))
      : stage === 1
        ? 5
        : stage <= 3
          ? 6
          : Math.min(10, 7 + Math.min(Math.floor(tier / 2), 3));

    starterCount = isBoss
      ? Math.min(3, 1 + Math.floor(tier / 2))
      : stage <= 2
        ? 0
        : stage <= 4
          ? 1
          : Math.min(3, 1 + Math.floor(tier / 2));

    appleCount = isBoss ? 3 : stage === 1 ? 1 : Math.min(3, 1 + ((stage + 1) % 2));
    minStarterGap = 0.78;
    baseSpeed = Math.min(1.88, 0.85 + (stage - 1) * 0.048 + (isBoss ? 0.08 : 0));
    bonusApplesOnClear = isBoss ? Math.min(20, 10 + tier * 2) : 0;

    if (stage <= 2) {
      pattern = 'constant';
      patternFreq = 0.28;
    } else if (stage <= 4) {
      // Smooth, steady ease wave through Stage 4 — no jarring direction flip yet!
      pattern = 'ease_wave';
      patternFreq = 0.26;
    } else if (isBoss) {
      const normalBossPatterns: RotationPattern[] = ['pulse_stop', 'ease_wave', 'reverse_cycle'];
      pattern = normalBossPatterns[tier % normalBossPatterns.length];
      patternFreq = Math.min(0.42, 0.26 + tier * 0.03);
    } else if (stage <= 8) {
      pattern = stage % 2 === 0 ? 'ease_wave' : 'pulse_stop';
      patternFreq = 0.28;
    } else {
      const lateNormalPatterns: RotationPattern[] = ['ease_wave', 'pulse_stop', 'reverse_cycle'];
      pattern = lateNormalPatterns[(stage + tier) % lateNormalPatterns.length];
      patternFreq = Math.min(0.4, 0.26 + tier * 0.025);
    }
  }

  const starterKnives = pickWellSpacedAngles(starterCount, [], minStarterGap, rand);
  const appleAngles = pickWellSpacedAngles(appleCount, starterKnives, 0.46, rand);
  const direction: 1 | -1 = stage % 2 === 0 ? -1 : 1;

  return {
    stage,
    mode,
    isBoss,
    bossName,
    theme,
    knivesToThrow,
    starterKnives,
    appleAngles,
    baseSpeed,
    direction,
    pattern,
    patternFreq,
    bonusApplesOnClear,
    cycleLength,
  };
}

/**
 * Computes the instantaneous signed angular velocity (rad/s) for a target at elapsed stage time `t`.
 * All patterns include smooth decelerations before reversing or pulsing so moves are readable.
 */
export function computeAngularVelocity(config: StageConfig, t: number): number {
  const { baseSpeed, direction, pattern, patternFreq, mode } = config;
  const w = patternFreq * Math.PI * 2;
  const isHard = mode === 'hard';

  switch (pattern) {
    case 'constant':
      return direction * baseSpeed;

    case 'ease_wave': {
      // Gentle, predictable rhythmic breathing.
      const amp = isHard ? 0.38 : 0.22;
      const mod = 1 + amp * Math.sin(t * w);
      return direction * baseSpeed * mod;
    }

    case 'pulse_stop': {
      // Smoothly slows nearly to a halt every cycle, telegraphs, then glides forward.
      const wave = Math.sin(t * w);
      const shaped = Math.pow((wave + 1) * 0.5, isHard ? 1.8 : 1.35);
      const boost = isHard ? 1.45 : 1.08;
      return direction * baseSpeed * (0.18 + boost * shaped);
    }

    case 'reverse_cycle': {
      // Smooth reversal through zero with readable speed.
      const rev = Math.sin(t * w);
      return direction * baseSpeed * (isHard ? 1.15 : 0.96) * rev;
    }

    case 'burst_flip': {
      // Asymmetric brisk burst, brief pause, crisp flip back (Hard mode signature).
      const raw = Math.sin(t * w) + 0.28 * Math.sin(t * w * 2);
      const clamped = Math.max(-1.25, Math.min(1.25, raw));
      return direction * baseSpeed * 1.02 * clamped;
    }
  }
}

/**
 * Returns the next target rotation angle + whether the target is nearly reversing/stopping
 * (used for subtle visual torque telegraph shimmer).
 */
export function stepTargetRotation(
  currentAngle: number,
  config: StageConfig,
  elapsed: number,
  dt: number,
): { angle: number; velocity: number; isReversingSoon: boolean } {
  const velocity = computeAngularVelocity(config, elapsed);
  const nextVel = computeAngularVelocity(config, elapsed + 0.22);
  const isReversingSoon =
    Math.abs(velocity) > 0.18 &&
    (Math.sign(velocity) !== Math.sign(nextVel) || Math.abs(nextVel) < 0.2);

  return {
    angle: currentAngle + velocity * dt,
    velocity,
    isReversingSoon,
  };
}
