# Textflow — Physics Text Playground

> An open-source interactive experiment where text behaves like a physical material.

**[Try it live →](https://textflow.vercel.app)**

---

Type or paste any text, then drag, explode, magnetize, and vortex your words. Textflow renders each character as an independent physics particle — connected by Verlet constraints in String mode, scattered by explosions, pulled by magnets, swept by wind.

---

## Features

- **String mode** — Drag the handle to pull text like a rope/chain. Characters peel off the paragraph as tension builds, swing with gravity, and settle realistically.
- **Gravity mode** — Drag through text to free characters. They tumble, bounce off the floor, and scatter.
- **Explode mode** — Click anywhere to blast characters outward with radial force and camera shake.
- **Magnet mode** — Hold the mouse button to attract all characters. Release and they fall away.
- **Vortex mode** — Creates a spinning field — characters orbit in beautiful spirals.
- **Freeze mode** — Click freed characters to pin them mid-air as anchor points.
- **Wind mode** — Perlin-noise-driven organic wind gusts drift characters like leaves.
- **6 Google Fonts** — Playfair Display, Libre Baskerville, Space Grotesk, Space Mono, Abril Fatface, Caveat.
- **Dark mode** — Warm paper light theme / dark ink theme. Persisted in localStorage.
- **Share URLs** — Encode text, font, mode, and font size into a shareable URL.
- **Screenshot** — Capture the canvas as PNG.
- **Keyboard shortcuts** — 1–7 (modes), R (reset), Space (freeze all), D (dark), S (settings), P (screenshot).

---

## Tech Stack

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?logo=tailwindcss)
![Canvas API](https://img.shields.io/badge/Canvas-2D-orange)
![Physics](https://img.shields.io/badge/Physics-Custom%20Verlet-green)

- **Framework**: Next.js 15+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Physics**: Custom 2D engine — Verlet integration for string constraints, Euler for free bodies, spatial hashing for collision detection
- **Rendering**: HTML Canvas 2D
- **Noise**: Custom Perlin noise implementation for wind
- **Package Manager**: pnpm

---

## Local Development

```bash
# Clone
git clone https://github.com/sumitttt4/text.git
cd text

# Install
pnpm install

# Develop
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Architecture

```
lib/
  physics/
    engine.ts      — Main physics update loop (forces, integration, collision)
    verlet.ts      — Verlet integration + distance constraints
    collision.ts   — Spatial hash grid + boundary/character collision
    forces.ts      — Gravity, attraction, vortex, wind, spring, explosion
    types.ts       — PhysicsChar, Constraint, DustParticle interfaces
  layout/
    textLayout.ts  — Canvas measureText-based wrapping + character positioning
    fonts.ts       — Google Fonts definitions
  effects/
    dust.ts        — Landing impact dust particles
    trail.ts       — Motion blur trail rendering
    idle.ts        — Sine-wave idle breathing animation
  utils/
    perlin.ts      — Perlin noise (wind turbulence)
    math.ts        — Vector helpers

hooks/
  usePhysics.ts    — Physics engine React hook (all sim state in refs)
  useCanvas.ts     — Canvas setup + DPR-aware resize
  useKeyboard.ts   — Global keyboard shortcut binding

components/
  Canvas.tsx       — Main canvas + animation loop (stable RAF via refs)
  Toolbar.tsx      — Mode selector pill bar
  TopBar.tsx       — Logo, links, theme toggle
  Settings.tsx     — Slide-up settings drawer
```

The physics engine is completely decoupled from React — all simulation state lives in `useRef` so the 60fps render loop never triggers component re-renders.

---

## Contributing

PRs welcome! Please open an issue first for significant changes.

1. Fork the repo
2. Create your feature branch: `git checkout -b feat/my-feature`
3. Commit your changes: `git commit -m 'feat: add my feature'`
4. Push: `git push origin feat/my-feature`
5. Open a pull request

---

## License

MIT

---

*Inspired by [Shopify's textstring experiment](https://textstring.quick.shopify.io)*
