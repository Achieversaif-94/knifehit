export type GameScreen = 'title' | 'playing' | 'paused' | 'gameover';

export type PlayPhase = 'active' | 'stage_clear' | 'defeat_beat';

export type RotationPattern =
  | 'constant'
  | 'ease_wave'
  | 'pulse_stop'
  | 'reverse_cycle'
  | 'burst_flip';

export type TargetTheme =
  | 'oak'
  | 'birch'
  | 'cedar'
  | 'mahogany'
  | 'lemon'
  | 'cheese'
  | 'shield'
  | 'compass';

export type KnifeId =
  | 'classic'
  | 'damascus'
  | 'tanto'
  | 'cleaver'
  | 'kunai'
  | 'royal';

export type KnifeRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface BladeTrailStyle {
  outerColor: string;
  midColor: string;
  coreColor: string;
  sparkColors: readonly string[];
  starColors: readonly string[];
  ribbonWidth: number;
  ribbonLength: number;
  wakeDuration: number;
  sparksPerTick: number;
  impactSparks: number;
  impactStars: number;
  ambientRate: number;
  hasDoubleHalo: boolean;
}

export interface KnifeSpec {
  id: KnifeId;
  name: string;
  rarity: KnifeRarity;
  cost: number;
  bladeColor: string;
  bladeEdge: string;
  bladeShadow: string;
  handleColor: string;
  handleAccent: string;
  guardColor: string;
  style: 'chef' | 'damascus' | 'tanto' | 'cleaver' | 'kunai' | 'royal';
  trail?: BladeTrailStyle;
}

export interface AttachedKnife {
  /** Local angle in radians around the target. 0 = 6 o'clock (bottom impact point) when target.angle === 0. */
  angle: number;
  /** Which blade visual to draw (starter knives default to classic steel). */
  knifeId: KnifeId;
  /** Optional subtle embed wobble offset decayed over time (radians). */
  embedPop: number;
}

export interface AttachedApple {
  angle: number;
  alive: boolean;
}

export interface StageConfig {
  stage: number;
  isBoss: boolean;
  bossName: string | null;
  theme: TargetTheme;
  knivesToThrow: number;
  starterKnives: number[];
  appleAngles: number[];
  baseSpeed: number;
  direction: 1 | -1;
  pattern: RotationPattern;
  patternFreq: number;
  bonusApplesOnClear: number;
}

export interface PersistedProgress {
  bestScore: number;
  bestStage: number;
  apples: number;
  unlockedKnives: KnifeId[];
  equippedKnife: KnifeId;
  muted: boolean;
}

export interface HudSnapshot {
  screen: GameScreen;
  phase: PlayPhase;
  score: number;
  bestScore: number;
  stage: number;
  bestStage: number;
  isBoss: boolean;
  bossName: string | null;
  knivesRemaining: number;
  knivesTotal: number;
  apples: number;
  runApples: number;
  bossesDefeated: number;
  muted: boolean;
  equippedKnife: KnifeId;
  unlockedKnives: KnifeId[];
  isNewBest: boolean;
  stageBanner: string | null;
  stageBannerKind: 'normal' | 'boss' | 'clear';
  /** 0..4 progress pip index inside the current 5-stage boss cycle. */
  cycleIndex: number;
}

export interface RunSummary {
  score: number;
  bestScore: number;
  stage: number;
  bestStage: number;
  runApples: number;
  bossesDefeated: number;
  isNewBest: boolean;
}
