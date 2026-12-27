# Knife Hit

A crisp 2D arcade knife-throwing game built with React, TypeScript, Tailwind CSS, and Canvas2D.

## Features

- **Normal Mode**: Smooth, precise pacing with slower rotation ramps and generous starter-knife gaps so you can climb well past Stage 4, 5, 10, and beyond.
- **Hard Mode**: Separate tough challenge mode with bosses every 3rd stage, faster directional reversals, tighter gaps, bigger apple payouts, and independent Best Score / Stage tracking.
- **6 Distinct Boss Wheels**: *The Lemon*, *The Cheese*, *The Shield*, *The Compass*, *The Donut*, and *The Crown*.
- **6 Unlockable Blades**: Save apples to unlock forged knives including **Epic** (*Copper Cleaver*, *Jade Kunai*) and **Legendary** (*Gilded Royal*) blades featuring luminous additive flight trails, helical shimmer ribbons, star glints, and shockwave impact bursts.
- **Procedural Audio**: Synthesized Web Audio API sound effects for throws, wood impacts, apple slices, metallic clashes, and boss shatters.

## Controls

- **Throw Knife**: Click / Tap or press `Space` / `Enter`
- **Pause / Resume**: `Esc` or `P`
- **Restart**: `R`
- **Mute / Unmute**: `M`

## Local Development

```bash
npm ci
npm run dev
```

## Production Build & Tests

```bash
npx tsx --test src/game/rules.test.ts
npm run build
```

Outputs a static SPA bundle to `dist/` ready for Vercel (`vercel.json` included).
