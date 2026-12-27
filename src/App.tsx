import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Swords } from 'lucide-react';
import { ArmoryModal } from './components/ArmoryModal';
import { GameHud } from './components/GameHud';
import { TitleLockupSvg } from './components/KnifeSvg';
import { GameOverModal, PauseModal } from './components/StatusModals';
import { KnifeHitEngine } from './game/engine';
import type { GameMode, HudSnapshot, KnifeId } from './game/types';

const BACKDROP_URL = '/src/assets/images/workshop_backdrop_1798399360883.jpg';

const INITIAL_HUD: HudSnapshot = {
  screen: 'title',
  phase: 'active',
  mode: 'normal',
  score: 0,
  bestScore: 0,
  stage: 1,
  bestStage: 1,
  isBoss: false,
  bossName: null,
  knivesRemaining: 5,
  knivesTotal: 5,
  apples: 0,
  runApples: 0,
  bossesDefeated: 0,
  muted: false,
  equippedKnife: 'classic',
  unlockedKnives: ['classic'],
  isNewBest: false,
  stageBanner: null,
  stageBannerKind: 'normal',
  cycleIndex: 0,
  cycleLength: 5,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<KnifeHitEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);
  const armoryOpenRef = useRef(false);
  armoryOpenRef.current = armoryOpen;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new KnifeHitEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'Escape') {
        if (armoryOpenRef.current) {
          setArmoryOpen(false);
          return;
        }
        if (document.body.dataset.state === 'playing') {
          engine.pauseGame();
        } else if (document.body.dataset.state === 'paused') {
          engine.resumeGame();
        }
        return;
      }

      if (armoryOpenRef.current) return;

      if (e.code === 'KeyM') {
        engine.toggleMute();
        return;
      }
      if (e.code === 'KeyP') {
        if (document.body.dataset.state === 'playing') {
          engine.pauseGame();
        } else if (document.body.dataset.state === 'paused') {
          engine.resumeGame();
        }
        return;
      }
      if (e.code === 'KeyR' && document.body.dataset.state === 'playing') {
        engine.startNewGame();
        return;
      }

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (!e.repeat) {
          const state = document.body.dataset.state;
          if (state === 'paused' && e.code === 'Enter') {
            engine.resumeGame();
          } else {
            engine.setSpaceHeld(true);
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        engineRef.current?.setSpaceHeld(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const handleCanvasPointerDown = useCallback(() => {
    if (armoryOpenRef.current) return;
    if (document.body.dataset.state === 'playing') {
      engineRef.current?.triggerThrow();
    }
  }, []);

  const handleStart = useCallback(() => {
    setArmoryOpen(false);
    (document.activeElement as HTMLElement | null)?.blur?.();
    engineRef.current?.startNewGame();
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pauseGame();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resumeGame();
  }, []);

  const handleTitle = useCallback(() => {
    setArmoryOpen(false);
    engineRef.current?.returnToTitle();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleSelectKnife = useCallback((id: KnifeId) => {
    engineRef.current?.selectOrUnlockKnife(id);
  }, []);

  const handleSelectMode = useCallback((mode: GameMode) => {
    engineRef.current?.setMode(mode);
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0e171e]">
      {/* Atmospheric Workshop Backdrop with Resilient CSS Gradient Fallback */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 60% at 50% 0%, #2a3b47 0%, #15212a 55%, #0c1318 100%)',
        }}
      >
        {!backdropFailed && (
          <img
            src={BACKDROP_URL}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="w-full h-full object-cover object-center opacity-90"
          />
        )}
      </div>

      {/* Isolated 60fps Canvas Container */}
      <div className="absolute inset-0 z-10">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          onPointerDown={handleCanvasPointerDown}
          className="block w-full h-full cursor-pointer"
        />
      </div>

      {/* Perimeter Game HUD (Zero backdrop-filter, pointer-events-none wrapper) */}
      <GameHud
        hud={hud}
        onToggleMute={handleToggleMute}
        onPause={handlePause}
        onRestart={handleStart}
      />

      {/* Title Overlay — Positioned over lower calm negative space beneath the live spinning target */}
      {hud.screen === 'title' && !armoryOpen && (
        <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col items-center pb-7 sm:pb-10 px-4 pointer-events-none">
          <div className="mb-3 sm:mb-4">
            <TitleLockupSvg />
          </div>

          {/* Mode Selector (Normal vs Separate Tough Hard Mode) */}
          <div
            className="mb-4 flex items-center gap-1 p-1 rounded-lg border border-[#3a4a57] bg-[#121b22]/95 pointer-events-auto"
            role="group"
            aria-label="Game difficulty mode"
          >
            <button
              type="button"
              onClick={() => handleSelectMode('normal')}
              aria-pressed={hud.mode === 'normal'}
              className={`h-9 px-5 rounded-md font-[family-name:var(--font-display)] text-lg font-bold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
                hud.mode === 'normal'
                  ? 'bg-[#e09f34] text-[#141009]'
                  : 'text-[#b5c2cc] hover:text-white'
              }`}
            >
              Normal
            </button>
            <button
              type="button"
              onClick={() => handleSelectMode('hard')}
              aria-pressed={hud.mode === 'hard'}
              className={`h-9 px-5 rounded-md font-[family-name:var(--font-display)] text-lg font-bold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
                hud.mode === 'hard'
                  ? 'bg-[#c94a38] text-[#fff5f2]'
                  : 'text-[#b5c2cc] hover:text-white'
              }`}
            >
              Hard
            </button>
          </div>

          <div className="flex items-center gap-3 pointer-events-auto">
            <button
              type="button"
              data-start="true"
              onClick={handleStart}
              className={`h-13 px-9 rounded-lg font-[family-name:var(--font-display)] font-extrabold text-2xl tracking-wider uppercase flex items-center gap-2.5 active:translate-y-[2px] transition-all cursor-pointer whitespace-nowrap ${
                hud.mode === 'hard'
                  ? 'bg-[#c94a38] hover:bg-[#dc5643] text-[#fff7f5] shadow-[0_5px_0_#7d271c,0_14px_28px_rgba(0,0,0,0.45)] active:shadow-[0_3px_0_#7d271c]'
                  : 'bg-[#e09f34] hover:bg-[#f0b043] text-[#141009] shadow-[0_5px_0_#946519,0_14px_28px_rgba(0,0,0,0.45)] active:shadow-[0_3px_0_#946519]'
              }`}
            >
              <Play className="w-5 h-5 fill-current" />
              Play
            </button>

            <button
              type="button"
              onClick={() => setArmoryOpen(true)}
              aria-label="Open blades armory"
              className="h-13 px-5 rounded-lg border border-[#4f606d] bg-[#18242d]/95 hover:bg-[#23333f] text-[#f2ece0] font-[family-name:var(--font-display)] font-bold text-xl tracking-wider uppercase flex items-center gap-2 shadow-[0_5px_0_#0c141a,0_14px_28px_rgba(0,0,0,0.4)] active:translate-y-[2px] active:shadow-[0_3px_0_#0c141a] transition-all cursor-pointer whitespace-nowrap"
            >
              <Swords className="w-4 h-4 text-[#f5b951]" />
              Blades
            </button>
          </div>

          <p className="mt-4 text-xs sm:text-sm font-medium text-[#b5c2cc]/85 tracking-wide">
            {hud.mode === 'hard'
              ? 'Tough bosses every 3 stages · Faster spins · Bonus apples'
              : 'Click or Space Throw · Esc Pause · M Mute'}
          </p>
        </div>
      )}

      {/* Status Modals */}
      {hud.screen === 'paused' && !armoryOpen && (
        <PauseModal
          hud={hud}
          onResume={handleResume}
          onRestart={handleStart}
          onTitle={handleTitle}
        />
      )}

      {hud.screen === 'gameover' && !armoryOpen && (
        <GameOverModal
          hud={hud}
          onRetry={handleStart}
          onOpenArmory={() => setArmoryOpen(true)}
          onTitle={handleTitle}
        />
      )}

      {/* Blades Armory Modal */}
      {armoryOpen && (
        <ArmoryModal
          apples={hud.apples}
          unlockedKnives={hud.unlockedKnives}
          equippedKnife={hud.equippedKnife}
          onSelect={handleSelectKnife}
          onClose={() => setArmoryOpen(false)}
        />
      )}
    </main>
  );
}
