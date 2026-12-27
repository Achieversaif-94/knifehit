import { Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '../game/types';
import { AppleIcon, BossCrownIcon, KnifeQueueIcon } from './KnifeSvg';

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
}

export function GameHud({ hud, onToggleMute, onPause, onRestart }: GameHudProps) {
  const showActiveHud = hud.screen === 'playing' || hud.screen === 'paused';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* Top Perimeter Bar */}
      <div className="flex items-start justify-between px-4 pt-3 sm:px-7 sm:pt-5">
        {/* Top-Left: Score (or Best on Title) */}
        <div className="min-w-[88px]">
          {showActiveHud ? (
            <div className="flex flex-col leading-none">
              <span
                className="hud-numeral text-5xl sm:text-6xl font-extrabold text-[#f7f1e3] leading-[0.88]"
                data-testid="hud-score"
              >
                {hud.score}
              </span>
              <span className="hud-label mt-1.5 text-xs font-bold text-[#c9b99c]">
                Best {hud.bestScore}
              </span>
            </div>
          ) : (
            hud.screen === 'title' &&
            hud.bestScore > 0 && (
              <div className="flex flex-col leading-none">
                <span className="hud-label text-[11px] font-bold text-[#c9b99c]">Best</span>
                <span className="hud-numeral text-3xl font-extrabold text-[#f7f1e3] leading-none mt-0.5">
                  {hud.bestScore}
                </span>
              </div>
            )
          )}
        </div>

        {/* Top-Center: Stage & Dynamic Boss Cycle Pips (Playing only) */}
        {showActiveHud && (
          <div className="flex flex-col items-center pt-0.5">
            <div className="flex items-center gap-1.5">
              {hud.isBoss && <BossCrownIcon className="w-4 h-4" />}
              <span
                className={`hud-label text-sm sm:text-base font-extrabold leading-none ${
                  hud.isBoss
                    ? 'text-[#f5b951]'
                    : hud.mode === 'hard'
                      ? 'text-[#ff9b85]'
                      : 'text-[#f2ebdc]'
                }`}
                data-testid="hud-stage"
              >
                {hud.isBoss && hud.bossName ? hud.bossName : `Stage ${hud.stage}`}
              </span>
              {hud.mode === 'hard' && (
                <span className="hud-label text-[10px] font-bold text-[#ff7b61] leading-none">
                  · Hard
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-2" aria-label={`Stage ${hud.stage}`}>
              {Array.from({ length: hud.cycleLength }).map((_, idx) => {
                const isBossPip = idx === hud.cycleLength - 1;
                const isCompleted = idx < hud.cycleIndex;
                const isCurrent = idx === hud.cycleIndex;
                if (isBossPip) {
                  return (
                    <span
                      key={idx}
                      className={`block w-3 h-3 rotate-45 border transition-colors ${
                        isCurrent
                          ? 'bg-[#f5b951] border-[#fff0c2]'
                          : hud.mode === 'hard'
                            ? 'bg-[#2a1715]/85 border-[#cf644c]'
                            : 'bg-[#1a252e]/80 border-[#a68344]'
                      }`}
                    />
                  );
                }
                return (
                  <span
                    key={idx}
                    className={`block w-2.5 h-2.5 rounded-full border transition-colors ${
                      isCompleted
                        ? hud.mode === 'hard'
                          ? 'bg-[#ff7b61] border-[#ff7b61]'
                          : 'bg-[#f5b951] border-[#f5b951]'
                        : isCurrent
                          ? 'bg-[#f7f1e3] border-[#f7f1e3]'
                          : 'bg-[#1a252e]/80 border-[#738491]'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Top-Right: Apple Balance & Utility Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 pointer-events-auto">
          <div
            className="flex items-center gap-1.5 pr-1 sm:pr-2"
            aria-label={`${hud.apples} apples`}
            data-testid="hud-apples"
          >
            <AppleIcon className="w-5 h-5" />
            <span className="hud-numeral text-2xl sm:text-3xl font-extrabold text-[#f7f1e3] leading-none">
              {hud.apples}
            </span>
          </div>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
            title={hud.muted ? 'Unmute (M)' : 'Mute (M)'}
            className="w-10 h-10 flex items-center justify-center rounded-lg border border-[#3e4f5c] bg-[#162129]/90 text-[#ebe6da] hover:bg-[#22323e] hover:text-white transition-colors cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {showActiveHud && (
            <>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                aria-label="Pause game"
                title="Pause (P)"
                className="w-10 h-10 flex items-center justify-center rounded-lg border border-[#3e4f5c] bg-[#162129]/90 text-[#ebe6da] hover:bg-[#22323e] hover:text-white transition-colors cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                aria-label="Restart game"
                title="Restart (R)"
                className="w-10 h-10 flex items-center justify-center rounded-lg border border-[#3e4f5c] bg-[#162129]/90 text-[#ebe6da] hover:bg-[#22323e] hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Left-Margin Remaining Knife Rack (Active Play) */}
      {showActiveHud && (
        <div
          className="fixed left-3 sm:left-6 bottom-6 sm:bottom-10 flex flex-col gap-1.5"
          aria-label={`${hud.knivesRemaining} knives remaining`}
          data-testid="hud-knives"
        >
          {Array.from({ length: hud.knivesTotal }).map((_, idx) => {
            const isRemaining = idx < hud.knivesRemaining;
            return <KnifeQueueIcon key={idx} active={isRemaining} />;
          })}
        </div>
      )}

      {/* Brief Stage / Boss Banner (High, never blocking target) */}
      {showActiveHud && hud.stageBanner && (
        <div className="fixed inset-x-0 top-[14%] flex justify-center pointer-events-none">
          <span
            className={`hud-numeral text-3xl sm:text-4xl font-extrabold tracking-wider ${
              hud.stageBannerKind === 'boss' || hud.stageBannerKind === 'clear'
                ? 'text-[#f5b951]'
                : 'text-[#f7f1e3]'
            }`}
          >
            {hud.stageBanner}
          </span>
        </div>
      )}
    </div>
  );
}
