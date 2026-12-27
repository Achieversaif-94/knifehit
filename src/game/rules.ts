import { KNIFE_CATALOG } from './knives';
import type { AttachedApple, AttachedKnife, KnifeId, PersistedProgress } from './types';

export const TAU = Math.PI * 2;

/**
 * Minimum safe angular separation between two stuck knives (radians).
 * Matches visual blade + handle width at target radius ~110px (~10.5 deg).
 */
export const KNIFE_HIT_ANGLE = 0.165;

/** Generous slice hit arc for apples on the rim (~16 deg). */
export const APPLE_HIT_ANGLE = 0.28;

export const STORAGE_KEY = 'knife_hit_progress_v1';

export const DEFAULT_PROGRESS: PersistedProgress = {
  bestScore: 0,
  bestStage: 1,
  hardBestScore: 0,
  hardBestStage: 1,
  lastMode: 'normal',
  apples: 0,
  unlockedKnives: ['classic'],
  equippedKnife: 'classic',
  muted: false,
};

/** Normalizes any radian angle into [0, 2π). */
export function normalizeAngle(angle: number): number {
  const mod = angle % TAU;
  return mod < 0 ? mod + TAU : mod;
}

/** Shortest unsigned distance between two angles on the circle, in [0, π]. */
export function angularDistance(a: number, b: number): number {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return diff > Math.PI ? TAU - diff : diff;
}

/**
 * Given the target's current world rotation angle `targetRotation`,
 * returns the local target angle corresponding to the 6 o'clock impact point.
 */
export function getImpactLocalAngle(targetRotation: number): number {
  return normalizeAngle(-targetRotation);
}

export interface ImpactResult {
  outcome: 'stick' | 'clash';
  impactAngle: number;
  clashedKnifeIndex: number;
  slicedAppleIndices: number[];
}

/**
 * Pure collision resolver when a thrown knife reaches the bottom rim of the target.
 * Knife-to-knife deflection always takes priority over apple slicing for fairness.
 */
export function resolveKnifeImpact(
  targetRotation: number,
  stuckKnives: readonly AttachedKnife[],
  apples: readonly AttachedApple[],
  knifeHitAngle = KNIFE_HIT_ANGLE,
  appleHitAngle = APPLE_HIT_ANGLE,
): ImpactResult {
  const impactAngle = getImpactLocalAngle(targetRotation);

  for (let i = 0; i < stuckKnives.length; i += 1) {
    if (angularDistance(impactAngle, stuckKnives[i].angle) < knifeHitAngle) {
      return {
        outcome: 'clash',
        impactAngle,
        clashedKnifeIndex: i,
        slicedAppleIndices: [],
      };
    }
  }

  const slicedAppleIndices: number[] = [];
  for (let i = 0; i < apples.length; i += 1) {
    if (apples[i].alive && angularDistance(impactAngle, apples[i].angle) < appleHitAngle) {
      slicedAppleIndices.push(i);
    }
  }

  return {
    outcome: 'stick',
    impactAngle,
    clashedKnifeIndex: -1,
    slicedAppleIndices,
  };
}

/** Calculates points awarded for a successful stick (+1 base, +1 bonus for apple slice). */
export function computeStickPoints(slicedApples: number): number {
  return 1 + Math.max(0, slicedApples);
}

/** Computes apples gained on slicing apples (+1 per apple) plus stage bonus. */
export function computeAppleGain(slicedApples: number, stageBonus = 0): number {
  return Math.max(0, slicedApples) + Math.max(0, stageBonus);
}

export function sanitizeProgress(raw: unknown): PersistedProgress {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PROGRESS, unlockedKnives: [...DEFAULT_PROGRESS.unlockedKnives] };
  }
  const obj = raw as Record<string, unknown>;
  const validIds = new Set<KnifeId>(KNIFE_CATALOG.map((k) => k.id));

  const unlockedSet = new Set<KnifeId>(['classic']);
  if (Array.isArray(obj.unlockedKnives)) {
    for (const id of obj.unlockedKnives) {
      if (typeof id === 'string' && validIds.has(id as KnifeId)) {
        unlockedSet.add(id as KnifeId);
      }
    }
  }

  const equippedCandidate =
    typeof obj.equippedKnife === 'string' && validIds.has(obj.equippedKnife as KnifeId)
      ? (obj.equippedKnife as KnifeId)
      : 'classic';
  const equippedKnife = unlockedSet.has(equippedCandidate) ? equippedCandidate : 'classic';

  return {
    bestScore:
      typeof obj.bestScore === 'number' && Number.isFinite(obj.bestScore)
        ? Math.max(0, Math.floor(obj.bestScore))
        : 0,
    bestStage:
      typeof obj.bestStage === 'number' && Number.isFinite(obj.bestStage)
        ? Math.max(1, Math.floor(obj.bestStage))
        : 1,
    hardBestScore:
      typeof obj.hardBestScore === 'number' && Number.isFinite(obj.hardBestScore)
        ? Math.max(0, Math.floor(obj.hardBestScore))
        : 0,
    hardBestStage:
      typeof obj.hardBestStage === 'number' && Number.isFinite(obj.hardBestStage)
        ? Math.max(1, Math.floor(obj.hardBestStage))
        : 1,
    lastMode: obj.lastMode === 'hard' ? 'hard' : 'normal',
    apples:
      typeof obj.apples === 'number' && Number.isFinite(obj.apples)
        ? Math.max(0, Math.floor(obj.apples))
        : 0,
    unlockedKnives: Array.from(unlockedSet),
    equippedKnife,
    muted: Boolean(obj.muted),
  };
}

export function loadProgress(): PersistedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return sanitizeProgress(null);
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return sanitizeProgress(null);
  }
}

export function saveProgress(progress: PersistedProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or sandbox restrictions.
  }
}

/**
 * Pure unlock-or-equip helper for the Blades Armory.
 * Returns updated progress if valid, or null if insufficient apples.
 */
export function tryUnlockOrEquipKnife(
  progress: PersistedProgress,
  knifeId: KnifeId,
): { next: PersistedProgress; action: 'equipped' | 'unlocked' | 'insufficient' } {
  const spec = KNIFE_CATALOG.find((k) => k.id === knifeId);
  if (!spec) {
    return { next: progress, action: 'insufficient' };
  }

  if (progress.unlockedKnives.includes(knifeId)) {
    return {
      next: { ...progress, equippedKnife: knifeId },
      action: 'equipped',
    };
  }

  if (progress.apples < spec.cost) {
    return { next: progress, action: 'insufficient' };
  }

  return {
    next: {
      ...progress,
      apples: progress.apples - spec.cost,
      unlockedKnives: [...progress.unlockedKnives, knifeId],
      equippedKnife: knifeId,
    },
    action: 'unlocked',
  };
}
