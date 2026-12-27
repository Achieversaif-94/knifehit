import { X } from 'lucide-react';
import { KNIFE_CATALOG } from '../game/knives';
import type { KnifeId } from '../game/types';
import { AppleIcon, KnifePreviewSvg } from './KnifeSvg';

interface ArmoryModalProps {
  apples: number;
  unlockedKnives: KnifeId[];
  equippedKnife: KnifeId;
  onSelect: (id: KnifeId) => void;
  onClose: () => void;
}

export function ArmoryModal({
  apples,
  unlockedKnives,
  equippedKnife,
  onSelect,
  onClose,
}: ArmoryModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070b0f]/75 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="armory-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-[#4f3d28] bg-[#162028] shadow-[0_24px_60px_rgba(0,0,0,0.68)] p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#2b3a45]">
          <div>
            <h2
              id="armory-title"
              className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-wide text-[#f7f1e3] leading-none"
            >
              Blades
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-[#f7f1e3]">
              <AppleIcon className="w-5 h-5" />
              <span className="hud-numeral text-2xl font-bold leading-none">{apples}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close blades armory"
              className="w-10 h-10 flex items-center justify-center rounded-lg border border-[#32434f] bg-[#1e2c36] text-[#d5dee4] hover:bg-[#2a3c49] hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
          {KNIFE_CATALOG.map((knife) => {
            const isUnlocked = unlockedKnives.includes(knife.id);
            const isEquipped = equippedKnife === knife.id;
            const canAfford = apples >= knife.cost;

            return (
              <button
                key={knife.id}
                type="button"
                disabled={!isUnlocked && !canAfford}
                onClick={() => onSelect(knife.id)}
                className={`group relative flex flex-col items-center justify-between rounded-lg border px-3 py-4 transition-all duration-150 ${
                  isEquipped
                    ? 'border-[#f5b951] bg-[#24323c] shadow-[inset_0_0_0_1px_rgba(245,185,81,0.35)] cursor-pointer'
                    : isUnlocked
                      ? 'border-[#334552] bg-[#1c2831] hover:border-[#6f8391] hover:bg-[#22313b] cursor-pointer'
                      : canAfford
                        ? 'border-[#7c5c2d] bg-[#202a31] hover:border-[#f5b951] cursor-pointer'
                        : 'border-[#27343e] bg-[#121a20] opacity-65 cursor-not-allowed'
                }`}
              >
                <div className="relative h-24 flex items-center justify-center">
                  {knife.trail && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-1 top-2 bottom-2 rounded-full opacity-30 pointer-events-none"
                      style={{
                        background: `radial-gradient(circle, ${knife.trail.midColor} 0%, ${knife.trail.outerColor}44 45%, transparent 72%)`,
                      }}
                    />
                  )}
                  <KnifePreviewSvg
                    knifeId={knife.id}
                    className={`relative w-10 h-24 transition-transform duration-150 ${
                      isUnlocked || canAfford ? 'group-hover:-translate-y-1' : 'grayscale opacity-75'
                    }`}
                  />
                </div>

                <div className="mt-2 text-center w-full">
                  <div className="text-xs font-semibold text-[#eef2f5] truncate">
                    {knife.name}
                  </div>
                  <div
                    className={`mt-0.5 text-[10px] font-semibold tracking-wide capitalize ${
                      knife.rarity === 'legendary'
                        ? 'text-[#fcd34d]'
                        : knife.rarity === 'epic'
                          ? knife.id === 'kunai'
                            ? 'text-[#6ee7b7]'
                            : 'text-[#fdba74]'
                          : knife.rarity === 'rare'
                            ? 'text-[#a3bccd]'
                            : 'text-[#7d909e]'
                    }`}
                  >
                    {knife.trail ? `${knife.rarity} · Spark trail` : knife.rarity}
                  </div>
                  <div className="mt-1 flex items-center justify-center gap-1 text-[11px] font-semibold">
                    {isEquipped ? (
                      <span className="text-[#f5b951]">Equipped</span>
                    ) : isUnlocked ? (
                      <span className="text-[#9cb1bf]">Equip</span>
                    ) : (
                      <>
                        <AppleIcon className="w-3.5 h-3.5" />
                        <span className={`tabular-nums ${canAfford ? 'text-[#f5b951]' : 'text-[#899aa6]'}`}>
                          {knife.cost}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
