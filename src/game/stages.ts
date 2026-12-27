import type { RotationPattern, StageConfig, TargetTheme } from './types';

const NORMAL_THEMES: readonly TargetTheme[] = ['oak', 'birch', 'cedar', 'mahogany'];

const BOSS_ROTATION: readonly { theme: TargetTheme; name: string }[] = [
  { theme: 'lemon', name: 'The Lemon' },
  { theme: 'cheese', name: 'The Cheese' },
  { theme: 'shield', name: 'The Shield' },
  { theme: 'compass', name: 'The Compass' },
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

export function buildStageConfig(stageNumber: number): StageConfig {
  const stage = Math.max(1, Math.floor(stageNumber));
  const isBoss = stage % 5 === 0;
  const rand = seededRandom(stage * 97 + (isBoss ? 131 : 7));

  let theme: TargetTheme;
  let bossName: string | null = null;

  if (isBoss) {
    const bossIndex = Math.floor(stage / 5 - 1) % BOSS_ROTATION.length;
    theme = BOSS_ROTATION[bossIndex].theme;
    bossName = BOSS_ROTATION[bossIndex].name;
  } else {
    const cyclePos = (stage - 1) % 5;
    theme = NORMAL_THEMES[(cyclePos + Math.floor(stage / 5)) % NORMAL_THEMES.length];
  }

  // Smooth multi-knob difficulty ramp (approachable opening stages).
  const tier = Math.floor((stage - 1) / 5);
  const posInCycle = (stage - 1) % 5; // 0..3 normal, 4 boss

  const knivesToThrow = isBoss
    ? Math.min(14, 9 + Math.min(tier, 3) + (tier >= 2 ? 1 : 0))
    : Math.min(12, 7 + Math.min(posInCycle, 2) + Math.min(tier, 3));

  const starterCount = stage === 1
    ? 0
    : stage === 2
      ? 1
      : isBoss
        ? Math.min(4, 2 + Math.floor(tier / 2))
        : Math.min(4, 1 + Math.floor((posInCycle + tier) / 2));

  const appleCount = isBoss ? 3 : stage === 1 ? 1 : Math.min(3, 1 + (stage % 2));

  // Starter knives need generous gaps (~36 deg minimum) so stage is always clearable.
  const starterKnives = pickWellSpacedAngles(starterCount, [], 0.62, rand);
  // Apples avoid starter knives and each other (~28 deg min gap from knives).
  const appleAngles = pickWellSpacedAngles(
    appleCount,
    starterKnives,
    0.44,
    rand,
  );

  // Rotation pattern ramp.
  let pattern: RotationPattern = 'constant';
  let patternFreq = 0.7;
  if (stage === 1) {
    pattern = 'constant';
  } else if (stage === 2) {
    pattern = 'ease_wave';
    patternFreq = 0.65;
  } else if (stage === 3) {
    pattern = 'pulse_stop';
    patternFreq = 0.55;
  } else if (stage === 4) {
    pattern = 'reverse_cycle';
    patternFreq = 0.45;
  } else if (isBoss) {
    const bossPatterns: RotationPattern[] = ['reverse_cycle', 'burst_flip', 'pulse_stop'];
    pattern = bossPatterns[tier % bossPatterns.length];
    patternFreq = 0.5 + Math.min(tier * 0.08, 0.35);
  } else {
    const allPatterns: RotationPattern[] = [
      'ease_wave',
      'pulse_stop',
      'reverse_cycle',
      'burst_flip',
    ];
    pattern = allPatterns[(stage + tier) % allPatterns.length];
    patternFreq = 0.5 + Math.min(tier * 0.07, 0.35);
  }

  const baseSpeed = Math.min(3.35, 1.38 + (stage - 1) * 0.11 + (isBoss ? 0.25 : 0));
  const direction: 1 | -1 = stage % 2 === 0 ? -1 : 1;

  return {
    stage,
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
    bonusApplesOnClear: isBoss ? 10 : 0,
  };
}

/**
 * Computes the instantaneous signed angular velocity (rad/s) for a target at elapsed stage time `t`.
 * All patterns include smooth decelerations before reversing or pulsing so moves are readable.
 */
export function computeAngularVelocity(config: StageConfig, t: number): number {
  const { baseSpeed, direction, pattern, patternFreq } = config;
  const w = patternFreq * Math.PI * 2;

  switch (pattern) {
    case 'constant':
      return direction * baseSpeed;

    case 'ease_wave': {
      // Gently varies between 0.55x and 1.35x base speed.
      const mod = 0.95 + 0.4 * Math.sin(t * w);
      return direction * baseSpeed * mod;
    }

    case 'pulse_stop': {
      // Smoothly slows nearly to a halt every cycle, telegraphs, then surges forward.
      const wave = Math.sin(t * w);
      const shaped = Math.pow((wave + 1) * 0.5, 1.8);
      return direction * baseSpeed * (0.12 + 1.48 * shaped);
    }

    case 'reverse_cycle': {
      // Smooth cosine reversal through zero with high-torque peak speed.
      const rev = Math.sin(t * w);
      return direction * baseSpeed * 1.18 * rev;
    }

    case 'burst_flip': {
      // Asymmetric brisk burst, brief pause, crisp flip back.
      const raw = Math.sin(t * w) + 0.32 * Math.sin(t * w * 2);
      const clamped = Math.max(-1.35, Math.min(1.35, raw));
      return direction * baseSpeed * 1.05 * clamped;
    }
  }
}

/**
 * Returns the next target rotation angle + whether the target is nearly reversing/stopping
 * (used for subtle visual torque telegraph dust/shiver).
 */
export function stepTargetRotation(
  currentAngle: number,
  config: StageConfig,
  elapsed: number,
  dt: number,
): { angle: number; velocity: number; isReversingSoon: boolean } {
  const velocity = computeAngularVelocity(config, elapsed);
  const nextVel = computeAngularVelocity(config, elapsed + 0.18);
  const isReversingSoon =
    Math.abs(velocity) > 0.2 &&
    (Math.sign(velocity) !== Math.sign(nextVel) || Math.abs(nextVel) < 0.22);

  return {
    angle: currentAngle + velocity * dt,
    velocity,
    isReversingSoon,
  };
}
