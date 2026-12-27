import type { BladeTrailStyle, KnifeId, KnifeSpec } from './types';

export const KNIFE_CATALOG: readonly KnifeSpec[] = [
  {
    id: 'classic',
    name: 'Workshop Chef',
    rarity: 'common',
    cost: 0,
    bladeColor: '#d9e2e8',
    bladeEdge: '#f8fafc',
    bladeShadow: '#7b8c98',
    handleColor: '#5c3b24',
    handleAccent: '#d6a456',
    guardColor: '#98a6b0',
    style: 'chef',
  },
  {
    id: 'damascus',
    name: 'Damascus Wave',
    rarity: 'rare',
    cost: 15,
    bladeColor: '#8d9ba4',
    bladeEdge: '#e6edf2',
    bladeShadow: '#495661',
    handleColor: '#2d2420',
    handleAccent: '#d9a44b',
    guardColor: '#c9933b',
    style: 'damascus',
  },
  {
    id: 'tanto',
    name: 'Crimson Tanto',
    rarity: 'rare',
    cost: 30,
    bladeColor: '#3a4650',
    bladeEdge: '#cfd8df',
    bladeShadow: '#1e262c',
    handleColor: '#a62c2b',
    handleAccent: '#231f20',
    guardColor: '#d6a456',
    style: 'tanto',
  },
  {
    id: 'cleaver',
    name: 'Copper Cleaver',
    rarity: 'epic',
    cost: 50,
    bladeColor: '#cbd5db',
    bladeEdge: '#f4f7f9',
    bladeShadow: '#6d7c86',
    handleColor: '#6f3d23',
    handleAccent: '#e2a36b',
    guardColor: '#c47240',
    style: 'cleaver',
    trail: {
      outerColor: '#ea580c',
      midColor: '#fb923c',
      coreColor: '#fff5cc',
      sparkColors: ['#fff7d6', '#fbbf24', '#fb923c', '#f97316'],
      starColors: ['#fff7d6', '#fdba74'],
      ribbonWidth: 32,
      ribbonLength: 230,
      wakeDuration: 0.4,
      sparksPerTick: 4,
      impactSparks: 16,
      impactStars: 3,
      ambientRate: 0.16,
      hasDoubleHalo: false,
    },
  },
  {
    id: 'kunai',
    name: 'Jade Kunai',
    rarity: 'epic',
    cost: 80,
    bladeColor: '#3b8b72',
    bladeEdge: '#b7f0dc',
    bladeShadow: '#1d4f40',
    handleColor: '#1f2930',
    handleAccent: '#56c59f',
    guardColor: '#3a4a54',
    style: 'kunai',
    trail: {
      outerColor: '#059669',
      midColor: '#34d399',
      coreColor: '#e8fff6',
      sparkColors: ['#ecfdf5', '#6ee7b7', '#10b981', '#2dd4bf'],
      starColors: ['#ffffff', '#6ee7b7'],
      ribbonWidth: 28,
      ribbonLength: 245,
      wakeDuration: 0.42,
      sparksPerTick: 4,
      impactSparks: 16,
      impactStars: 4,
      ambientRate: 0.15,
      hasDoubleHalo: false,
    },
  },
  {
    id: 'royal',
    name: 'Gilded Royal',
    rarity: 'legendary',
    cost: 120,
    bladeColor: '#edf2f5',
    bladeEdge: '#ffffff',
    bladeShadow: '#9aa8b2',
    handleColor: '#efe6d5',
    handleAccent: '#d99e2b',
    guardColor: '#e6b143',
    style: 'royal',
    trail: {
      outerColor: '#d97706',
      midColor: '#fcd34d',
      coreColor: '#fffef5',
      sparkColors: ['#ffffff', '#fef08a', '#f5b951', '#fbbf24', '#fde68a'],
      starColors: ['#ffffff', '#fef08a', '#fde68a'],
      ribbonWidth: 42,
      ribbonLength: 310,
      wakeDuration: 0.56,
      sparksPerTick: 6,
      impactSparks: 26,
      impactStars: 7,
      ambientRate: 0.1,
      hasDoubleHalo: true,
    },
  },
] as const;

export const KNIFE_MAP: Record<KnifeId, KnifeSpec> = KNIFE_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<KnifeId, KnifeSpec>,
);

export function getKnifeSpec(id: KnifeId): KnifeSpec {
  return KNIFE_MAP[id] ?? KNIFE_CATALOG[0];
}

export function getBladeTrailStyle(id: KnifeId): BladeTrailStyle | null {
  const spec = getKnifeSpec(id);
  if (spec.rarity !== 'epic' && spec.rarity !== 'legendary') {
    return null;
  }
  return spec.trail ?? null;
}

export function hasSpecialTrail(id: KnifeId): boolean {
  return getBladeTrailStyle(id) !== null;
}
