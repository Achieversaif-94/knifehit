import { GameAudio } from './audio';
import { getBladeTrailStyle } from './knives';
import { drawApple, drawKnife, drawTargetFace, getTargetPalette } from './renderer';
import {
  computeAppleGain,
  computeStickPoints,
  loadProgress,
  resolveKnifeImpact,
  saveProgress,
  tryUnlockOrEquipKnife,
} from './rules';
import { buildStageConfig, stepTargetRotation } from './stages';
import type {
  AttachedApple,
  AttachedKnife,
  GameMode,
  GameScreen,
  HudSnapshot,
  KnifeId,
  PersistedProgress,
  PlayPhase,
  StageConfig,
  TargetTheme,
} from './types';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'chip' | 'spark' | 'drop' | 'ring' | 'star' | 'ember';
}

interface FlightWake {
  active: boolean;
  x: number;
  startY: number;
  endY: number;
  life: number;
  maxLife: number;
  knifeId: KnifeId;
  phase: number;
  attachedToFlight: boolean;
}

interface FloatingPopup {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  size: number;
}

interface FallingChunk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  a0: number;
  a1: number;
  r: number;
  theme: TargetTheme;
  life: number;
}

interface FallingKnife {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  knifeId: KnifeId;
  scale: number;
  life: number;
}

interface FallingAppleHalf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  side: -1 | 1;
  life: number;
}

interface DustMote {
  x: number;
  y: number;
  vy: number;
  driftPhase: number;
  size: number;
  alpha: number;
}

const PARTICLE_POOL_SIZE = 260;
const POPUP_POOL_SIZE = 16;
const WAKE_POOL_SIZE = 4;
const GRAVITY = 1550;

function drawStarGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  rotation: number,
): void {
  const inner = r * 0.24;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(inner, -inner);
  ctx.lineTo(r, 0);
  ctx.lineTo(inner, inner);
  ctx.lineTo(0, r);
  ctx.lineTo(-inner, inner);
  ctx.lineTo(-r, 0);
  ctx.lineTo(-inner, -inner);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export class KnifeHitEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private audio: GameAudio;
  private resizeObserver: ResizeObserver | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;

  // Viewport layout (computed dynamically via ResizeObserver).
  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;
  private targetX = 640;
  private targetY = 260;
  private targetRadius = 110;
  private launcherY = 580;
  private knifeScale = 1;
  private flySpeed = 2300;

  // State machine.
  private screen: GameScreen = 'title';
  private phase: PlayPhase = 'active';
  private mode: GameMode = 'normal';
  private progress: PersistedProgress;
  private score = 0;
  private runApples = 0;
  private bossesDefeated = 0;
  private isNewBest = false;
  private stageConfig: StageConfig;
  private stageElapsed = 0;
  private targetRotation = 0;
  private targetVelocity = 0;
  private isReversingSoon = false;
  private knivesRemaining = 0;
  private attachedKnives: AttachedKnife[] = [];
  private attachedApples: AttachedApple[] = [];

  // Title-screen live preview props.
  private titleRotation = 0;
  private titleKnives: AttachedKnife[] = [
    { angle: 0.7, knifeId: 'classic', embedPop: 0 },
    { angle: 2.55, knifeId: 'damascus', embedPop: 0 },
    { angle: 4.5, knifeId: 'tanto', embedPop: 0 },
  ];
  private titleApples: AttachedApple[] = [{ angle: 1.6, alive: true }];

  // Active projectile knife & input buffering.
  private flyingKnife: { y: number; active: boolean; knifeId: KnifeId } = {
    y: 0,
    active: false,
    knifeId: 'classic',
  };
  private readyReload = 1; // 0..1 spring slide-in for bottom ready knife
  private throwBufferTimer = 0;
  private spaceHeld = false;
  private gameOverInputLock = 0;

  // Juice & timers.
  private hitstopTimer = 0;
  private trauma = 0;
  private recoilY = 0;
  private targetFlash = 0;
  private stageEntry = 1; // 0..1 drop/scale-in
  private phaseTimer = 0;
  private stageBanner: string | null = null;
  private stageBannerKind: 'normal' | 'boss' | 'clear' = 'normal';
  private stageBannerTimer = 0;
  private ambientTime = 0;

  // Zero-GC pools & debris.
  private particles: Particle[] = [];
  private particleCursor = 0;
  private popups: FloatingPopup[] = [];
  private popupCursor = 0;
  private wakes: FlightWake[] = [];
  private wakeCursor = 0;
  private activeWake: FlightWake | null = null;
  private ambientSparkTimer = 0;
  private fallingChunks: FallingChunk[] = [];
  private fallingKnives: FallingKnife[] = [];
  private fallingAppleHalves: FallingAppleHalf[] = [];
  private dustMotes: DustMote[] = [];

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D rendering context');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;
    this.progress = loadProgress();
    this.mode = this.progress.lastMode;
    this.audio = new GameAudio(this.progress.muted);
    this.stageConfig = buildStageConfig(1, this.mode);

    // Pre-allocate particle and popup pools.
    for (let i = 0; i < PARTICLE_POOL_SIZE; i += 1) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        rot: 0,
        vRot: 0,
        life: 0,
        maxLife: 0.4,
        color: '#ffffff',
        shape: 'chip',
      });
    }
    for (let i = 0; i < POPUP_POOL_SIZE; i += 1) {
      this.popups.push({
        active: false,
        x: 0,
        y: 0,
        vy: -70,
        life: 0,
        maxLife: 0.7,
        text: '',
        color: '#ffffff',
        size: 24,
      });
    }
    for (let i = 0; i < WAKE_POOL_SIZE; i += 1) {
      this.wakes.push({
        active: false,
        x: 0,
        startY: 0,
        endY: 0,
        life: 0,
        maxLife: 0.45,
        knifeId: 'classic',
        phase: 0,
        attachedToFlight: false,
      });
    }
    for (let i = 0; i < 24; i += 1) {
      this.dustMotes.push({
        x: Math.random(),
        y: Math.random(),
        vy: 0.008 + Math.random() * 0.015,
        driftPhase: Math.random() * Math.PI * 2,
        size: 1.2 + Math.random() * 2.2,
        alpha: 0.08 + Math.random() * 0.2,
      });
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }
    this.handleResize();

    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    // Support ?autostart=1 for automated checks.
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';

    if (autostart) {
      this.startNewGame();
    } else {
      this.setScreen('title');
      this.emitHud();
    }

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private handleWindowBlur = (): void => {
    this.spaceHeld = false;
    this.throwBufferTimer = 0;
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.spaceHeld = false;
      this.throwBufferTimer = 0;
    }
  };

  private handleResize(): void {
    const parent = this.canvas.parentElement;
    const width = Math.max(320, parent ? parent.clientWidth : window.innerWidth);
    const height = Math.max(400, parent ? parent.clientHeight : window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = width;
    this.viewH = height;

    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Dynamic responsive geometry.
    const minDim = Math.min(width, height);
    this.targetRadius = Math.max(76, Math.min(116, minDim * 0.175));
    this.knifeScale = Math.max(0.76, Math.min(1.06, this.targetRadius / 104));
    this.targetX = width * 0.5;
    this.targetY = Math.max(this.targetRadius + 108, Math.min(height * 0.36, height * 0.5 - 125));
    this.launcherY = Math.min(
      height - 76 * this.knifeScale,
      Math.max(this.targetY + this.targetRadius * 2.5, height * 0.8),
    );
    this.flySpeed = Math.max(1950, (this.launcherY - this.targetY) * 6.8);
  }

  private setScreen(next: GameScreen): void {
    this.screen = next;
    document.body.dataset.state = next;
  }

  public setMode(mode: GameMode): void {
    if (this.mode === mode) return;
    this.audio.unlock();
    this.audio.playClick();
    this.mode = mode;
    this.progress = { ...this.progress, lastMode: mode };
    saveProgress(this.progress);
    this.stageConfig = buildStageConfig(1, mode);
    this.emitHud();
  }

  private getCurrentBestScore(): number {
    return this.mode === 'hard' ? this.progress.hardBestScore : this.progress.bestScore;
  }

  private getCurrentBestStage(): number {
    return this.mode === 'hard' ? this.progress.hardBestStage : this.progress.bestStage;
  }

  private emitHud(): void {
    this.onHudUpdate({
      screen: this.screen,
      phase: this.phase,
      mode: this.mode,
      score: Math.round(this.score),
      bestScore: Math.round(this.getCurrentBestScore()),
      stage: this.stageConfig.stage,
      bestStage: this.getCurrentBestStage(),
      isBoss: this.stageConfig.isBoss,
      bossName: this.stageConfig.bossName,
      knivesRemaining: this.knivesRemaining,
      knivesTotal: this.stageConfig.knivesToThrow,
      apples: Math.round(this.progress.apples),
      runApples: Math.round(this.runApples),
      bossesDefeated: this.bossesDefeated,
      muted: this.progress.muted,
      equippedKnife: this.progress.equippedKnife,
      unlockedKnives: [...this.progress.unlockedKnives],
      isNewBest: this.isNewBest,
      stageBanner: this.stageBanner,
      stageBannerKind: this.stageBannerKind,
      cycleIndex: (this.stageConfig.stage - 1) % this.stageConfig.cycleLength,
      cycleLength: this.stageConfig.cycleLength,
    });
  }

  public startNewGame(modeOverride?: GameMode): void {
    if (modeOverride && modeOverride !== this.mode) {
      this.mode = modeOverride;
      this.progress = { ...this.progress, lastMode: modeOverride };
      saveProgress(this.progress);
    }
    this.audio.unlock();
    this.audio.playClick();
    this.score = 0;
    this.runApples = 0;
    this.bossesDefeated = 0;
    this.isNewBest = false;
    this.spaceHeld = false;
    this.throwBufferTimer = 0;
    this.gameOverInputLock = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.fallingChunks = [];
    this.fallingKnives = [];
    this.fallingAppleHalves = [];
    this.clearParticles();

    this.loadStage(1);
    this.setScreen('playing');
    this.emitHud();
  }

  private loadStage(stageNum: number): void {
    this.stageConfig = buildStageConfig(stageNum, this.mode);
    this.phase = 'active';
    this.phaseTimer = 0;
    this.stageElapsed = 0;
    this.targetRotation = 0;
    this.targetVelocity = 0;
    this.isReversingSoon = false;
    this.knivesRemaining = this.stageConfig.knivesToThrow;
    this.attachedKnives = this.stageConfig.starterKnives.map((angle) => ({
      angle,
      knifeId: 'classic',
      embedPop: 0,
    }));
    this.attachedApples = this.stageConfig.appleAngles.map((angle) => ({
      angle,
      alive: true,
    }));
    this.flyingKnife.active = false;
    this.readyReload = 0;
    this.recoilY = 0;
    this.targetFlash = 0;
    this.stageEntry = 0;

    if (this.mode === 'hard') {
      if (stageNum > this.progress.hardBestStage) {
        this.progress.hardBestStage = stageNum;
        saveProgress(this.progress);
      }
    } else if (stageNum > this.progress.bestStage) {
      this.progress.bestStage = stageNum;
      saveProgress(this.progress);
    }

    if (this.stageConfig.isBoss && this.stageConfig.bossName) {
      this.stageBanner = `Boss: ${this.stageConfig.bossName}`;
      this.stageBannerKind = 'boss';
      this.stageBannerTimer = 1.8;
    } else if (stageNum > 1) {
      this.stageBanner = `Stage ${stageNum}`;
      this.stageBannerKind = 'normal';
      this.stageBannerTimer = 1.1;
    } else {
      this.stageBanner = null;
      this.stageBannerTimer = 0;
    }
  }

  public pauseGame(): void {
    if (this.screen !== 'playing' || this.phase === 'defeat_beat') return;
    this.spaceHeld = false;
    this.throwBufferTimer = 0;
    this.setScreen('paused');
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.screen !== 'paused') return;
    this.audio.unlock();
    this.audio.playClick();
    this.spaceHeld = false;
    this.throwBufferTimer = 0;
    this.setScreen('playing');
    this.emitHud();
  }

  public returnToTitle(): void {
    this.audio.unlock();
    this.audio.playClick();
    this.spaceHeld = false;
    this.throwBufferTimer = 0;
    this.fallingChunks = [];
    this.fallingKnives = [];
    this.fallingAppleHalves = [];
    this.clearParticles();
    this.setScreen('title');
    this.emitHud();
  }

  public toggleMute(): void {
    const nextMuted = this.audio.toggleMute();
    this.progress = { ...this.progress, muted: nextMuted };
    saveProgress(this.progress);
    this.emitHud();
  }

  public selectOrUnlockKnife(knifeId: KnifeId): 'equipped' | 'unlocked' | 'insufficient' {
    this.audio.unlock();
    const { next, action } = tryUnlockOrEquipKnife(this.progress, knifeId);
    if (action !== 'insufficient') {
      this.progress = next;
      saveProgress(this.progress);
      if (action === 'unlocked') {
        this.audio.playUnlock();
      } else {
        this.audio.playClick();
      }
      this.emitHud();
    }
    return action;
  }

  public triggerThrow(): void {
    if (this.screen === 'title') {
      this.startNewGame();
      return;
    }
    if (this.screen === 'gameover') {
      if (this.gameOverInputLock <= 0) {
        this.startNewGame();
      }
      return;
    }
    if (this.screen !== 'playing' || this.phase !== 'active') return;
    this.audio.unlock();

    if (this.flyingKnife.active || this.knivesRemaining <= 0) {
      // Buffer slightly early taps so rapid chains feel ultra-responsive.
      this.throwBufferTimer = 0.14;
      return;
    }
    this.fireKnife();
  }

  public setSpaceHeld(held: boolean): void {
    if (held && !this.spaceHeld) {
      this.triggerThrow();
    }
    this.spaceHeld = held;
  }

  private fireKnife(): void {
    if (this.flyingKnife.active || this.knivesRemaining <= 0) return;
    this.throwBufferTimer = 0;
    this.flyingKnife.active = true;
    this.flyingKnife.y = this.launcherY;
    this.flyingKnife.knifeId = this.progress.equippedKnife;
    this.readyReload = 0;

    // Launch persistent afterglow wake + muzzle burst for Epic & Legendary blades.
    const trail = getBladeTrailStyle(this.flyingKnife.knifeId);
    if (trail) {
      const wake = this.wakes[this.wakeCursor];
      this.wakeCursor = (this.wakeCursor + 1) % WAKE_POOL_SIZE;
      wake.active = true;
      wake.x = this.targetX;
      wake.startY = this.launcherY + 34 * this.knifeScale;
      wake.endY = this.launcherY - 38 * this.knifeScale;
      wake.life = trail.wakeDuration;
      wake.maxLife = trail.wakeDuration;
      wake.knifeId = this.flyingKnife.knifeId;
      wake.phase = Math.random() * Math.PI * 2;
      wake.attachedToFlight = true;
      this.activeWake = wake;

      // Launch flare burst at bottom dock.
      for (let i = 0; i < (trail.hasDoubleHalo ? 10 : 6); i += 1) {
        const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
        const spd = 110 + Math.random() * 240;
        const color = trail.sparkColors[i % trail.sparkColors.length];
        this.spawnParticle(
          this.targetX + (Math.random() - 0.5) * 18,
          this.launcherY,
          Math.cos(angle) * spd,
          Math.sin(angle) * spd,
          2.6 + Math.random() * 2.8,
          0.25 + Math.random() * 0.24,
          color,
          i % 3 === 0 ? 'star' : 'spark',
        );
      }
      this.spawnParticle(this.targetX, this.launcherY - 6, 0, 0, 14, 0.24, trail.midColor, 'ring');
    } else {
      this.activeWake = null;
    }

    this.audio.playThrow();
  }

  private clearParticles(): void {
    for (const p of this.particles) p.active = false;
    for (const pop of this.popups) pop.active = false;
    for (const w of this.wakes) {
      w.active = false;
      w.attachedToFlight = false;
    }
    this.activeWake = null;
  }

  private spawnFlightTrailSparks(knifeId: KnifeId, x: number, y: number): void {
    const trail = getBladeTrailStyle(knifeId);
    if (!trail) return;
    const spreadX = trail.ribbonWidth * 0.62 * this.knifeScale;
    for (let i = 0; i < trail.sparksPerTick; i += 1) {
      const color = trail.sparkColors[Math.floor(Math.random() * trail.sparkColors.length)];
      const vx = (Math.random() - 0.5) * (trail.hasDoubleHalo ? 220 : 155);
      const vy = 90 + Math.random() * 260;
      const isStar = Math.random() < (trail.hasDoubleHalo ? 0.36 : 0.22);
      const isEmber = !isStar && Math.random() < 0.38;
      this.spawnParticle(
        x + (Math.random() - 0.5) * spreadX * 2,
        y + (Math.random() - 0.5) * 60 * this.knifeScale,
        vx,
        vy,
        isStar ? 6 + Math.random() * 6 : 2.6 + Math.random() * 3.4,
        0.28 + Math.random() * 0.34,
        isStar ? trail.starColors[Math.floor(Math.random() * trail.starColors.length)] : color,
        isStar ? 'star' : isEmber ? 'ember' : 'spark',
      );
    }
  }

  private spawnTrailImpactBurst(knifeId: KnifeId, x: number, y: number): void {
    const trail = getBladeTrailStyle(knifeId);
    if (!trail) return;

    // Expanding luminous halo ring(s).
    this.spawnParticle(x, y, 0, 0, 16, 0.34, trail.midColor, 'ring');
    if (trail.hasDoubleHalo) {
      this.spawnParticle(x, y, 0, 0, 6, 0.44, trail.coreColor, 'ring');
    }

    // Directional glowing spark fan across the target rim.
    for (let i = 0; i < trail.impactSparks; i += 1) {
      const a = Math.PI * (0.08 + Math.random() * 0.84);
      const spd = 170 + Math.random() * (trail.hasDoubleHalo ? 460 : 340);
      const color = trail.sparkColors[i % trail.sparkColors.length];
      this.spawnParticle(
        x + (Math.random() - 0.5) * 18,
        y,
        Math.cos(a) * spd * (Math.random() < 0.5 ? 1 : -1),
        Math.sin(a) * spd * 0.72 - 110,
        2.8 + Math.random() * 3.6,
        0.34 + Math.random() * 0.3,
        color,
        i % 3 === 0 ? 'ember' : 'spark',
      );
    }

    // Twinkling 4-point diamond star flares radiating outward.
    for (let i = 0; i < trail.impactStars; i += 1) {
      const a = -Math.PI * 0.9 + (i / Math.max(1, trail.impactStars - 1)) * Math.PI * 0.8;
      const spd = 120 + Math.random() * 230;
      const color = trail.starColors[i % trail.starColors.length];
      this.spawnParticle(
        x + (Math.random() - 0.5) * 20,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd * 0.7 - 80,
        9 + Math.random() * 8,
        0.4 + Math.random() * 0.25,
        color,
        'star',
      );
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    life: number,
    color: string,
    shape: Particle['shape'],
  ): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.rot = Math.random() * Math.PI * 2;
    p.vRot = (Math.random() - 0.5) * 14;
    p.life = life;
    p.maxLife = life;
    p.color = color;
    p.shape = shape;
  }

  private spawnPopup(x: number, y: number, text: string, color: string, size = 26): void {
    const pop = this.popups[this.popupCursor];
    this.popupCursor = (this.popupCursor + 1) % POPUP_POOL_SIZE;
    pop.active = true;
    pop.x = x;
    pop.y = y;
    pop.vy = -78;
    pop.life = 0.72;
    pop.maxLife = 0.72;
    pop.text = text;
    pop.color = color;
    pop.size = size;
  }

  private spawnStickBurst(x: number, y: number, color: string, count = 10): void {
    for (let i = 0; i < count; i += 1) {
      const a = Math.PI * 0.1 + Math.random() * Math.PI * 0.8;
      const spd = 120 + Math.random() * 260;
      this.spawnParticle(
        x + (Math.random() - 0.5) * 14,
        y,
        Math.cos(a) * spd * (Math.random() < 0.5 ? 1 : -1),
        Math.sin(a) * spd * 0.65 - 60,
        3.5 + Math.random() * 4.5,
        0.35 + Math.random() * 0.25,
        color,
        'chip',
      );
    }
    this.spawnParticle(x, y, 0, 0, 12, 0.22, 'rgba(255, 244, 210, 0.85)', 'ring');
  }

  private spawnSparkBurst(x: number, y: number, count = 22): void {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const spd = 180 + Math.random() * 420;
      this.spawnParticle(
        x,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd - 60,
        2.5 + Math.random() * 3.5,
        0.24 + Math.random() * 0.28,
        i % 2 === 0 ? '#fff5cf' : '#ff9f43',
        'spark',
      );
    }
    this.spawnParticle(x, y, 0, 0, 18, 0.28, '#ffe0a3', 'ring');
  }

  private spawnAppleBurst(x: number, y: number, worldAngle: number): void {
    for (let i = 0; i < 14; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const spd = 100 + Math.random() * 260;
      this.spawnParticle(
        x,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd - 90,
        3 + Math.random() * 4,
        0.35 + Math.random() * 0.28,
        i % 3 === 0 ? '#fff5e6' : '#e63939',
        'drop',
      );
    }
    // Two tumbling apple halves.
    for (const side of [-1, 1] as const) {
      this.fallingAppleHalves.push({
        x,
        y,
        vx: side * (160 + Math.random() * 90),
        vy: -240 - Math.random() * 90,
        rot: worldAngle,
        vRot: side * (5 + Math.random() * 4),
        side,
        life: 1.4,
      });
    }
  }

  private triggerStageClear(): void {
    const isBoss = this.stageConfig.isBoss;
    this.phase = 'stage_clear';
    this.phaseTimer = 0.96;
    this.hitstopTimer = isBoss ? 0.08 : 0.055;
    this.trauma = Math.min(1, this.trauma + (isBoss ? 0.85 : 0.6));
    this.audio.playStageClear(isBoss);

    if (isBoss) {
      this.bossesDefeated += 1;
      const bonus = this.stageConfig.bonusApplesOnClear;
      this.progress.apples += bonus;
      this.runApples += bonus;
      saveProgress(this.progress);
      this.spawnPopup(this.targetX, this.targetY - 12, `+${bonus} APPLES`, '#ffd166', 34);
      this.stageBanner = `${this.stageConfig.bossName ?? 'Boss'} Cleared!`;
      this.stageBannerKind = 'clear';
      this.stageBannerTimer = 1.1;
    }

    // Break target into 3–4 tumbling pie wedges.
    const pieceCount = isBoss ? 4 : 3;
    const baseAngle = this.targetRotation;
    for (let i = 0; i < pieceCount; i += 1) {
      const a0 = baseAngle + (i * Math.PI * 2) / pieceCount;
      const a1 = baseAngle + ((i + 1) * Math.PI * 2) / pieceCount;
      const mid = (a0 + a1) * 0.5;
      const spd = 210 + Math.random() * 140;
      this.fallingChunks.push({
        x: this.targetX,
        y: this.targetY,
        vx: Math.sin(mid) * spd,
        vy: Math.cos(mid) * spd * 0.6 - 260,
        rot: 0,
        vRot: (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 4),
        a0,
        a1,
        r: this.targetRadius,
        theme: this.stageConfig.theme,
        life: 1.5,
      });
    }

    // Burst all attached knives wildly outward.
    for (const k of this.attachedKnives) {
      const wa = this.targetRotation + k.angle;
      const attachR = this.targetRadius + 22 * this.knifeScale;
      const kx = this.targetX + Math.sin(wa) * attachR;
      const ky = this.targetY + Math.cos(wa) * attachR;
      const spd = 260 + Math.random() * 240;
      this.fallingKnives.push({
        x: kx,
        y: ky,
        vx: Math.sin(wa) * spd + (Math.random() - 0.5) * 90,
        vy: Math.cos(wa) * spd * 0.5 - 220 - Math.random() * 140,
        rot: -wa,
        vRot: (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 7),
        knifeId: k.knifeId,
        scale: this.knifeScale,
        life: 1.4,
      });
    }
    this.attachedKnives = [];
    this.attachedApples = [];

    const pal = getTargetPalette(this.stageConfig.theme);
    this.spawnStickBurst(this.targetX, this.targetY, pal.splinter, 24);
    this.emitHud();
  }

  private triggerDefeat(impactX: number, impactY: number): void {
    this.phase = 'defeat_beat';
    this.phaseTimer = 0.58;
    this.hitstopTimer = 0.068;
    this.trauma = 0.9;
    this.targetFlash = 0.7;
    this.audio.playClash();
    this.spawnSparkBurst(impactX, impactY, 28);
    if (this.activeWake) {
      this.activeWake.endY = impactY;
      this.activeWake.attachedToFlight = false;
      this.activeWake = null;
    }

    // Bounce the thrown knife downward spinning wildly.
    this.fallingKnives.push({
      x: impactX,
      y: impactY + 26 * this.knifeScale,
      vx: (Math.random() < 0.5 ? -1 : 1) * (150 + Math.random() * 140),
      vy: 140 + Math.random() * 100,
      rot: 0,
      vRot: (Math.random() < 0.5 ? -1 : 1) * 16,
      knifeId: this.flyingKnife.knifeId,
      scale: this.knifeScale,
      life: 1.5,
    });
    this.flyingKnife.active = false;
    this.emitHud();
  }

  private handleImpact(): void {
    const impactY = this.targetY + this.targetRadius;
    const res = resolveKnifeImpact(
      this.targetRotation,
      this.attachedKnives,
      this.attachedApples,
    );

    if (res.outcome === 'clash') {
      this.triggerDefeat(this.targetX, impactY);
      return;
    }

    // Successful stick!
    this.flyingKnife.active = false;
    this.knivesRemaining = Math.max(0, this.knivesRemaining - 1);
    this.attachedKnives.push({
      angle: res.impactAngle,
      knifeId: this.flyingKnife.knifeId,
      embedPop: 1,
    });

    let slicedCount = 0;
    for (const idx of res.slicedAppleIndices) {
      const apple = this.attachedApples[idx];
      if (!apple.alive) continue;
      apple.alive = false;
      slicedCount += 1;
      const wa = this.targetRotation + apple.angle;
      const ax = this.targetX + Math.sin(wa) * (this.targetRadius + 16 * this.knifeScale);
      const ay = this.targetY + Math.cos(wa) * (this.targetRadius + 16 * this.knifeScale);
      this.spawnAppleBurst(ax, ay, wa);
    }

    const pts = computeStickPoints(slicedCount);
    this.score += pts;
    if (this.mode === 'hard') {
      if (this.score > this.progress.hardBestScore) {
        this.progress.hardBestScore = this.score;
        this.isNewBest = true;
      }
    } else if (this.score > this.progress.bestScore) {
      this.progress.bestScore = this.score;
      this.isNewBest = true;
    }

    if (slicedCount > 0) {
      const gain = computeAppleGain(slicedCount, 0);
      this.progress.apples += gain;
      this.runApples += gain;
      this.audio.playAppleSlice();
      this.spawnPopup(this.targetX + 38, impactY + 24, `+${gain} APPLE`, '#ff8a80', 22);
    }
    saveProgress(this.progress);

    const comboProgress =
      this.stageConfig.knivesToThrow > 0
        ? 1 - this.knivesRemaining / this.stageConfig.knivesToThrow
        : 0;
    this.audio.playStick(comboProgress);

    // Tactile recoil + brief hitstop + splinters.
    this.recoilY = -15 * this.knifeScale;
    this.targetFlash = 0.34;
    this.trauma = Math.min(1, this.trauma + 0.24);
    this.hitstopTimer = 0.028;

    const stuckId = this.flyingKnife.knifeId;
    if (this.activeWake) {
      this.activeWake.endY = impactY;
      this.activeWake.attachedToFlight = false;
      this.activeWake = null;
    }

    const pal = getTargetPalette(this.stageConfig.theme);
    this.spawnStickBurst(this.targetX, impactY, pal.splinter, 11);
    this.spawnTrailImpactBurst(stuckId, this.targetX, impactY);

    if (this.knivesRemaining === 0) {
      this.triggerStageClear();
    } else {
      this.emitHud();
    }
  }

  private loop = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.max(0, Math.min(rawDt, 0.05));

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.ambientTime += dt;

    // Gentle dust motes always drift softly.
    for (const m of this.dustMotes) {
      m.y -= m.vy * dt;
      if (m.y < -0.05) {
        m.y = 1.05;
        m.x = Math.random();
      }
    }

    if (this.screen === 'title') {
      this.titleRotation += 1.05 * dt;
      return;
    }

    if (this.screen === 'paused') {
      return;
    }

    if (this.gameOverInputLock > 0) {
      this.gameOverInputLock = Math.max(0, this.gameOverInputLock - dt);
    }

    // Visual-only timers tick even during hitstop.
    this.trauma = Math.max(0, this.trauma - dt * 2.8);
    this.targetFlash = Math.max(0, this.targetFlash - dt * 3.8);
    this.recoilY += (0 - this.recoilY) * Math.min(1, dt * 20);
    if (this.stageEntry < 1) {
      this.stageEntry = Math.min(1, this.stageEntry + dt * 3.6);
    }
    if (this.stageBannerTimer > 0) {
      this.stageBannerTimer = Math.max(0, this.stageBannerTimer - dt);
      if (this.stageBannerTimer === 0 && this.stageBanner !== null) {
        this.stageBanner = null;
        this.emitHud();
      }
    }

    // Update particles & debris in real dt so sparks stay alive during hitstop.
    this.updateDebrisAndParticles(dt);

    if (this.screen === 'gameover') {
      return;
    }

    // Simulation hitstop freeze.
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (this.phase === 'stage_clear') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.loadStage(this.stageConfig.stage + 1);
        this.emitHud();
      }
      return;
    }

    if (this.phase === 'defeat_beat') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.gameOverInputLock = 0.25;
        this.setScreen('gameover');
        this.emitHud();
      }
      return;
    }

    // Active play step.
    this.stageElapsed += dt;
    const rotStep = stepTargetRotation(
      this.targetRotation,
      this.stageConfig,
      this.stageElapsed,
      dt,
    );
    this.targetRotation = rotStep.angle;
    this.targetVelocity = rotStep.velocity;
    this.isReversingSoon = rotStep.isReversingSoon;

    // Decay embed wobble pops on attached knives.
    for (const k of this.attachedKnives) {
      if (k.embedPop > 0) {
        k.embedPop = Math.max(0, k.embedPop - dt * 9);
      }
    }

    // Reload ready knife cleanly.
    if (!this.flyingKnife.active && this.knivesRemaining > 0 && this.readyReload < 1) {
      this.readyReload = Math.min(1, this.readyReload + dt * 9.5);
    }

    // Ambient idle wisps & glints on ready Epic/Legendary blades.
    if (!this.flyingKnife.active && this.knivesRemaining > 0 && this.phase === 'active') {
      const readyTrail = getBladeTrailStyle(this.progress.equippedKnife);
      if (readyTrail) {
        this.ambientSparkTimer -= dt;
        if (this.ambientSparkTimer <= 0) {
          this.ambientSparkTimer = readyTrail.ambientRate;
          const isStar = Math.random() < (readyTrail.hasDoubleHalo ? 0.48 : 0.25);
          this.spawnParticle(
            this.targetX + (Math.random() - 0.5) * 32 * this.knifeScale,
            this.launcherY + (Math.random() - 0.5) * 62 * this.knifeScale,
            (Math.random() - 0.5) * 28,
            -45 - Math.random() * 55,
            isStar ? 6 + Math.random() * 5 : 2.6 + Math.random() * 2.2,
            0.42 + Math.random() * 0.28,
            isStar
              ? readyTrail.starColors[Math.floor(Math.random() * readyTrail.starColors.length)]
              : readyTrail.sparkColors[Math.floor(Math.random() * readyTrail.sparkColors.length)],
            isStar ? 'star' : 'ember',
          );
        }
      }
    }

    // Buffered throw firing.
    if (this.throwBufferTimer > 0) {
      this.throwBufferTimer = Math.max(0, this.throwBufferTimer - dt);
      if (!this.flyingKnife.active && this.knivesRemaining > 0) {
        this.fireKnife();
      }
    }

    // Flying knife sweep toward rim.
    if (this.flyingKnife.active) {
      const tipOffset = 62 * this.knifeScale;
      const prevY = this.flyingKnife.y;
      this.flyingKnife.y -= this.flySpeed * dt;
      if (this.activeWake) {
        this.activeWake.endY = Math.min(this.activeWake.startY, this.flyingKnife.y - 36 * this.knifeScale);
      }
      // Emit continuous trail sparks across the swept segment for zero gaps even at low FPS.
      this.spawnFlightTrailSparks(this.flyingKnife.knifeId, this.targetX, (prevY + this.flyingKnife.y) * 0.5);

      const tipY = this.flyingKnife.y - tipOffset;
      const impactRimY = this.targetY + this.targetRadius - 8 * this.knifeScale;
      if (tipY <= impactRimY) {
        this.handleImpact();
      }
    }
  }

  private updateDebrisAndParticles(dt: number): void {
    for (const w of this.wakes) {
      if (!w.active || w.attachedToFlight) continue;
      w.life -= dt;
      if (w.life <= 0) {
        w.active = false;
      }
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      if (p.shape === 'ring') {
        p.size += dt * 210;
      } else if (p.shape === 'star') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.rot += p.vRot * dt * 0.35;
      } else if (p.shape === 'ember') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy += 120 * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += (p.shape === 'spark' ? 680 : 1080) * dt;
        p.rot += p.vRot * dt;
      }
    }

    for (const pop of this.popups) {
      if (!pop.active) continue;
      pop.life -= dt;
      if (pop.life <= 0) {
        pop.active = false;
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
    }

    for (let i = this.fallingChunks.length - 1; i >= 0; i -= 1) {
      const c = this.fallingChunks[i];
      c.life -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += GRAVITY * dt;
      c.rot += c.vRot * dt;
      if (c.life <= 0 || c.y > this.viewH + 260) {
        this.fallingChunks.splice(i, 1);
      }
    }

    for (let i = this.fallingKnives.length - 1; i >= 0; i -= 1) {
      const k = this.fallingKnives[i];
      k.life -= dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      k.vy += GRAVITY * dt;
      k.rot += k.vRot * dt;
      if (k.life <= 0 || k.y > this.viewH + 220) {
        this.fallingKnives.splice(i, 1);
      }
    }

    for (let i = this.fallingAppleHalves.length - 1; i >= 0; i -= 1) {
      const a = this.fallingAppleHalves[i];
      a.life -= dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.vy += GRAVITY * 0.92 * dt;
      a.rot += a.vRot * dt;
      if (a.life <= 0 || a.y > this.viewH + 180) {
        this.fallingAppleHalves.splice(i, 1);
      }
    }
  }

  private easeOutBack(t: number): number {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    // Subtle warm spotlight cone overlay.
    const spot = ctx.createRadialGradient(
      this.targetX,
      0,
      this.targetRadius * 0.2,
      this.targetX,
      this.targetY,
      this.viewH * 0.72,
    );
    spot.addColorStop(0, 'rgba(255, 224, 158, 0.14)');
    spot.addColorStop(0.55, 'rgba(255, 210, 140, 0.03)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Ambient floating tungsten dust motes.
    for (const m of this.dustMotes) {
      const mx = m.x * this.viewW + Math.sin(this.ambientTime * 0.8 + m.driftPhase) * 14;
      const my = m.y * this.viewH;
      ctx.fillStyle = `rgba(255, 232, 185, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Apply decaying trauma camera shake.
    ctx.save();
    if (this.trauma > 0) {
      const shake = this.trauma * this.trauma * 15;
      const sx = (Math.random() * 2 - 1) * shake;
      const sy = (Math.random() * 2 - 1) * shake;
      ctx.translate(sx, sy);
    }

    if (this.screen === 'title') {
      // Live animated centerpiece log framed prominently above the title lockup.
      const cx = this.viewW * 0.5;
      const cy = Math.max(this.targetRadius + 86, this.viewH * 0.37);
      this.renderTargetAssembly(
        cx,
        cy,
        this.targetRadius * 1.12,
        this.titleRotation,
        'oak',
        this.titleKnives,
        this.titleApples,
        0,
        this.knifeScale * 1.06,
        false,
      );
      ctx.restore();
      return;
    }

    // Active / Paused / GameOver world rendering.
    const entryScale = this.phase === 'stage_clear' ? 1 : Math.max(0.2, this.easeOutBack(this.stageEntry));
    const squashAmt = Math.min(0.055, Math.abs(this.recoilY) * 0.0032);
    const drawTargetY = this.targetY + this.recoilY;

    if (this.phase !== 'stage_clear') {
      ctx.save();
      ctx.translate(this.targetX, drawTargetY);
      ctx.scale(entryScale * (1 + squashAmt), entryScale * (1 - squashAmt));
      this.renderTargetAssembly(
        0,
        0,
        this.targetRadius,
        this.targetRotation,
        this.stageConfig.theme,
        this.attachedKnives,
        this.attachedApples,
        this.targetFlash,
        this.knifeScale,
        this.isReversingSoon && Math.abs(this.targetVelocity) > 0.2,
      );
      ctx.restore();
    }

    // Falling split target chunks.
    for (const c of this.fallingChunks) {
      const pal = getTargetPalette(c.theme);
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, c.r, c.a0, c.a1);
      ctx.closePath();
      ctx.fillStyle = pal.faceMid;
      ctx.fill();
      ctx.strokeStyle = pal.outerBark;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.restore();
    }

    // Falling apple halves.
    for (const a of this.fallingAppleHalves) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);
      ctx.beginPath();
      if (a.side === -1) {
        ctx.rect(-24, -24, 24, 48);
      } else {
        ctx.rect(0, -24, 24, 48);
      }
      ctx.clip();
      drawApple(ctx, this.knifeScale);
      ctx.restore();
    }

    // Falling knives (clashed or stage-clear burst).
    for (const k of this.fallingKnives) {
      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.rotate(k.rot);
      drawKnife(ctx, k.knifeId, k.scale, { shadow: false });
      ctx.restore();
    }

    // Dazzling additive luminous trail wakes for Epic & Legendary blades (zero shadowBlur).
    this.renderFlightWakes(ctx);

    // Flying active knife.
    if (this.flyingKnife.active) {
      const fTrail = getBladeTrailStyle(this.flyingKnife.knifeId);
      ctx.save();
      ctx.translate(this.targetX, this.flyingKnife.y);
      if (fTrail) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const aura = ctx.createRadialGradient(0, -14, 4, 0, -10, fTrail.ribbonWidth * 1.55 * this.knifeScale);
        aura.addColorStop(0, fTrail.coreColor);
        aura.addColorStop(0.35, fTrail.midColor);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, -10, fTrail.ribbonWidth * 1.55 * this.knifeScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawKnife(ctx, this.flyingKnife.knifeId, this.knifeScale, { shadow: true });
      ctx.restore();
    }

    // Ready-to-throw knife at bottom launcher dock.
    if (
      this.screen !== 'gameover' &&
      this.phase === 'active' &&
      !this.flyingKnife.active &&
      this.knivesRemaining > 0
    ) {
      const slideOffset = (1 - Math.pow(this.readyReload, 0.5)) * 42;
      const idleBob = Math.sin(this.ambientTime * 3.2) * 3;
      const rTrail = getBladeTrailStyle(this.progress.equippedKnife);
      ctx.save();
      ctx.translate(this.targetX, this.launcherY + slideOffset + idleBob);
      ctx.globalAlpha = 0.25 + 0.75 * this.readyReload;
      if (rTrail) {
        // Subtle pulsing energy halo behind ready Epic/Legendary blade.
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const pulse = 0.88 + 0.14 * Math.sin(this.ambientTime * 5.2);
        const haloR = (rTrail.hasDoubleHalo ? 68 : 54) * this.knifeScale * pulse;
        const halo = ctx.createRadialGradient(0, -10, 4, 0, -10, haloR);
        halo.addColorStop(0, rTrail.midColor);
        halo.addColorStop(0.5, rTrail.outerColor);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = (rTrail.hasDoubleHalo ? 0.34 : 0.24) * this.readyReload;
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, -10, haloR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawKnife(ctx, this.progress.equippedKnife, this.knifeScale * 1.04, { shadow: true });
      ctx.restore();
    }

    // Pooled particles.
    for (const p of this.particles) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      if (p.shape === 'ring') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, alpha * 5);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'star') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(1, alpha * 1.25);
        const starR = p.size * (0.4 + 0.75 * Math.sin(alpha * Math.PI));
        drawStarGlint(ctx, p.x, p.y, starR, p.color, p.rot);
      } else if (p.shape === 'ember') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.85;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'spark') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 2.2, -p.size * 0.45, p.size * 4.4, p.size * 0.9);
      } else if (p.shape === 'drop') {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.85, -p.size * 0.35, p.size * 1.7, p.size * 0.7);
      }
      ctx.restore();
    }

    // Floating score / apple popups.
    for (const pop of this.popups) {
      if (!pop.active) continue;
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${pop.size}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(10, 15, 20, 0.8)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  private renderFlightWakes(ctx: CanvasRenderingContext2D): void {
    for (const w of this.wakes) {
      if (!w.active) continue;
      const trail = getBladeTrailStyle(w.knifeId);
      if (!trail) continue;
      const t = w.attachedToFlight ? 1 : Math.max(0, w.life / w.maxLife);
      const ease = Math.pow(t, 0.75);
      const span = Math.max(20, w.startY - w.endY);
      const tailY = Math.min(w.startY, w.endY + Math.min(span, trail.ribbonLength * this.knifeScale));
      const baseW = trail.ribbonWidth * this.knifeScale * ease;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Layer 1: Wide outer luminous aura ribbon.
      const outerGrad = ctx.createLinearGradient(w.x, w.endY, w.x, tailY);
      outerGrad.addColorStop(0, trail.outerColor);
      outerGrad.addColorStop(0.55, trail.outerColor);
      outerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = 0.28 * ease;
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.moveTo(w.x - baseW * 0.7, w.endY);
      ctx.lineTo(w.x + baseW * 0.7, w.endY);
      ctx.lineTo(w.x + baseW * 0.08, tailY);
      ctx.lineTo(w.x - baseW * 0.08, tailY);
      ctx.closePath();
      ctx.fill();

      // Layer 2: Mid saturated blazing comet streak.
      const midGrad = ctx.createLinearGradient(w.x, w.endY, w.x, tailY);
      midGrad.addColorStop(0, trail.midColor);
      midGrad.addColorStop(0.45, trail.midColor);
      midGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = 0.56 * ease;
      ctx.fillStyle = midGrad;
      ctx.beginPath();
      ctx.moveTo(w.x - baseW * 0.38, w.endY);
      ctx.lineTo(w.x + baseW * 0.38, w.endY);
      ctx.lineTo(w.x + baseW * 0.03, tailY);
      ctx.lineTo(w.x - baseW * 0.03, tailY);
      ctx.closePath();
      ctx.fill();

      // Layer 3: Incandescent white-hot center lance.
      const coreGrad = ctx.createLinearGradient(w.x, w.endY, w.x, w.endY + (tailY - w.endY) * 0.85);
      coreGrad.addColorStop(0, trail.coreColor);
      coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.globalAlpha = 0.9 * ease;
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.moveTo(w.x - baseW * 0.14, w.endY);
      ctx.lineTo(w.x + baseW * 0.14, w.endY);
      ctx.lineTo(w.x, w.endY + (tailY - w.endY) * 0.85);
      ctx.closePath();
      ctx.fill();

      // Legendary dual helical shimmer ribbons & pulsing star glints along the wake.
      if (trail.hasDoubleHalo) {
        const steps = 14;
        for (const sign of [-1, 1] as const) {
          ctx.beginPath();
          for (let s = 0; s <= steps; s += 1) {
            const frac = s / steps;
            const py = w.endY + (tailY - w.endY) * frac;
            const amp = baseW * 0.62 * (1 - frac * 0.72);
            const px = w.x + Math.sin(frac * Math.PI * 3 + w.phase + this.ambientTime * 10) * amp * sign;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = sign === 1 ? trail.coreColor : trail.midColor;
          ctx.lineWidth = Math.max(1.2, 3.2 * ease);
          ctx.globalAlpha = 0.58 * ease;
          ctx.stroke();
        }
      }

      // Crisp 4-point star glints twinkling down the wake.
      const glintCount = trail.hasDoubleHalo ? 4 : 2;
      for (let g = 0; g < glintCount; g += 1) {
        const frac = (g + 0.45) / (glintCount + 0.3);
        const gy = w.endY + (tailY - w.endY) * frac;
        const gx = w.x + Math.sin(w.phase + g * 2.1) * baseW * 0.42;
        const starR = (trail.hasDoubleHalo ? 14 : 9) * this.knifeScale * ease * (0.75 + 0.25 * Math.sin(this.ambientTime * 18 + g));
        ctx.globalAlpha = 0.92 * ease;
        drawStarGlint(
          ctx,
          gx,
          gy,
          starR,
          trail.starColors[g % trail.starColors.length],
          this.ambientTime * 2.4 + g,
        );
      }

      ctx.restore();
    }
  }

  private renderTargetAssembly(
    cx: number,
    cy: number,
    radius: number,
    rotation: number,
    theme: TargetTheme,
    knives: AttachedKnife[],
    apples: AttachedApple[],
    hitFlash: number,
    knifeScale: number,
    telegraphReverse: boolean,
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);

    // Subtle reversal telegraph ring shimmer right before a spin direction flip.
    if (telegraphReverse) {
      const pulse = 0.25 + 0.2 * Math.sin(this.ambientTime * 18);
      ctx.strokeStyle = `rgba(245, 185, 81, ${pulse})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw stuck knives BEHIND the target face so blades visibly embed inside the rim.
    for (const k of knives) {
      const worldAngle = rotation + k.angle;
      const popOut = k.embedPop * 6 * knifeScale;
      const anchorDist = radius + 34 * knifeScale - popOut;
      const kx = Math.sin(worldAngle) * anchorDist;
      const ky = Math.cos(worldAngle) * anchorDist;

      ctx.save();
      ctx.translate(kx, ky);
      // Local angle 0 means bottom (pointing UP into log => rotation 0).
      // As worldAngle increases CCW (since x=sin, y=cos), rotate by -worldAngle.
      ctx.rotate(-worldAngle);
      drawKnife(ctx, k.knifeId, knifeScale, { shadow: false });
      ctx.restore();
    }

    // Draw apples seated around the rim.
    for (const a of apples) {
      if (!a.alive) continue;
      const worldAngle = rotation + a.angle;
      const dist = radius + 15 * knifeScale;
      const ax = Math.sin(worldAngle) * dist;
      const ay = Math.cos(worldAngle) * dist;

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(-worldAngle);
      drawApple(ctx, knifeScale * 0.96);
      ctx.restore();
    }

    // Target face rotates smoothly on top of embedded blade tips.
    ctx.save();
    ctx.rotate(-rotation);
    drawTargetFace(ctx, theme, radius, hitFlash);
    ctx.restore();

    // Subtle dark notch right where each embedded blade enters the bark rim.
    ctx.fillStyle = 'rgba(18, 10, 4, 0.55)';
    for (const k of knives) {
      const worldAngle = rotation + k.angle;
      const nx = Math.sin(worldAngle) * (radius - 1);
      const ny = Math.cos(worldAngle) * (radius - 1);
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(-worldAngle);
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5 * knifeScale, 2.4 * knifeScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}
