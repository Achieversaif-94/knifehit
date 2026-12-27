import { Play, RotateCcw, Swords, Trophy } from 'lucide-react';
import type { HudSnapshot } from '../game/types';
import { AppleIcon } from './KnifeSvg';

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({ hud, onResume, onRestart, onTitle }: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#070b0f]/72 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-xs rounded-xl border border-[#4f3d28] bg-[#162028] shadow-[0_24px_60px_rgba(0,0,0,0.68)] p-6 text-center">
        <h2
          id="pause-title"
          className="font-[family-name:var(--font-display)] text-4xl font-extrabold tracking-wider text-[#f7f1e3] leading-none"
        >
          Paused
        </h2>
        <div
          className={`mt-1.5 text-xs font-semibold tracking-wide ${
            hud.mode === 'hard' ? 'text-[#ff8a73]' : 'text-[#9cb1bf]'
          }`}
        >
          {hud.mode === 'hard' ? 'Hard Mode · Boss every 3 stages' : 'Normal Mode'}
        </div>

        <div className="mt-4 flex items-center justify-center gap-6 py-3 border-y border-[#2b3a45]">
          <div>
            <div className="hud-label text-[11px] font-bold text-[#a6b4bf]">Score</div>
            <div className="hud-numeral text-3xl font-extrabold text-[#f7f1e3] leading-tight">
              {hud.score}
            </div>
          </div>
          <div>
            <div className="hud-label text-[11px] font-bold text-[#a6b4bf]">Stage</div>
            <div className="hud-numeral text-3xl font-extrabold text-[#f5b951] leading-tight">
              {hud.stage}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full h-11 rounded-lg bg-[#e09f34] hover:bg-[#f0b043] text-[#15110a] font-bold text-sm tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full h-11 rounded-lg border border-[#3a4b58] bg-[#1e2c36] hover:bg-[#283946] text-[#eef2f5] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Restart
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full h-10 rounded-lg text-[#a9bac6] hover:text-white font-medium text-sm transition-colors cursor-pointer"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  hud: HudSnapshot;
  onRetry: () => void;
  onOpenArmory: () => void;
  onTitle: () => void;
}

export function GameOverModal({
  hud,
  onRetry,
  onOpenArmory,
  onTitle,
}: GameOverModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#070b0f]/74 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="w-full max-w-sm rounded-xl border border-[#59382d] bg-[#162028] shadow-[0_24px_60px_rgba(0,0,0,0.72)] p-6 text-center">
        <h2
          id="gameover-title"
          className="font-[family-name:var(--font-display)] text-4xl font-extrabold tracking-wider text-[#f7f1e3] leading-none"
        >
          {hud.isNewBest ? 'New Best' : 'Game Over'}
        </h2>
        <div
          className={`mt-1.5 text-xs font-semibold tracking-wide ${
            hud.mode === 'hard' ? 'text-[#ff8a73]' : 'text-[#9cb1bf]'
          }`}
        >
          {hud.mode === 'hard' ? 'Hard Mode' : 'Normal Mode'}
        </div>

        <div className="mt-4">
          <div className="hud-label text-xs font-bold text-[#a6b4bf]">Score</div>
          <div className="hud-numeral text-6xl font-extrabold text-[#f5b951] leading-none mt-1">
            {hud.score}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 py-3 border-y border-[#2b3a45]">
          <div className="flex flex-col items-center">
            <span className="hud-label text-[10px] font-bold text-[#9aaab5]">Best</span>
            <span className="mt-0.5 flex items-center gap-1 hud-numeral text-2xl font-extrabold text-[#f7f1e3] leading-none">
              <Trophy className="w-3.5 h-3.5 text-[#f5b951]" />
              {hud.bestScore}
            </span>
          </div>
          <div className="flex flex-col items-center border-x border-[#2b3a45]">
            <span className="hud-label text-[10px] font-bold text-[#9aaab5]">Stage</span>
            <span className="mt-0.5 hud-numeral text-2xl font-extrabold text-[#f7f1e3] leading-none">
              {hud.stage}
            </span>
          </div>
          <div className="flex flex-col items-center">
            <span className="hud-label text-[10px] font-bold text-[#9aaab5]">Apples</span>
            <span className="mt-0.5 flex items-center gap-1 hud-numeral text-2xl font-extrabold text-[#f7f1e3] leading-none">
              <AppleIcon className="w-4 h-4" />+{hud.runApples}
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRetry}
            className="w-full h-12 rounded-lg bg-[#e09f34] hover:bg-[#f0b043] text-[#15110a] font-bold text-base tracking-wide flex items-center justify-center gap-2 shadow-[0_4px_0_#946519] active:translate-y-[2px] active:shadow-[0_2px_0_#946519] transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Try Again
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenArmory}
              className="h-10 rounded-lg border border-[#3a4b58] bg-[#1e2c36] hover:bg-[#283946] text-[#eef2f5] font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Swords className="w-4 h-4 text-[#f5b951]" />
              Blades
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="h-10 rounded-lg border border-[#30404c] bg-[#18232b] hover:bg-[#22313c] text-[#c2cfd9] font-semibold text-sm transition-colors cursor-pointer"
            >
              Title
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
