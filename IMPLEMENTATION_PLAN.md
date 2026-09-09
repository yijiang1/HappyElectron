# Cross Section — Implementation Plan

Version 0.1 · September 2026 · Companion to GAME_DESIGN.md and DEVELOPMENT_PLAN.md
This document turns the phased plan into concrete architecture, interfaces, schemas, and a ticketed backlog. Where it conflicts with the older plan, this document wins.

## 1. Stack and repository layout

Vite + React 18 + TypeScript (strict), plain canvas rendering, Vitest for tests, Zod for level-data validation, no game engine and no state library — the app is small enough for `useReducer` + context. Deployed as a static site (GitHub Pages or Netlify) via GitHub Actions.

```
cross-section/
├── src/
│   ├── engine/            # pure physics, zero React imports
│   │   ├── types.ts       # Scene, Atom, BeamParams, ShotResult, Goal
│   │   ├── constants.ts   # tuning constants, one place only
│   │   ├── integrate.ts   # simulateShot(): full headless trajectory
│   │   ├── loss.ts        # cloud density + Bethe-like loss model
│   │   ├── rng.ts         # mulberry32 seeded RNG (World 5 jitter)
│   │   └── goals.ts       # evaluateGoal(result, goal)
│   ├── levels/
│   │   ├── schema.ts      # Zod schema + TS types inferred from it
│   │   ├── index.ts       # loader, validates all JSON at build time
│   │   └── data/          # w1-01.json … w5-03.json, sandbox.json
│   ├── game/              # React state machine
│   │   ├── store.tsx      # reducer: progress, attempts, settings
│   │   └── selectors.ts
│   ├── render/
│   │   ├── SceneCanvas.tsx    # static layer: chamber, atoms, detectors
│   │   ├── TrailCanvas.tsx    # dynamic layer: trails, electron, marker
│   │   ├── playback.ts        # trajectory → timed playback (see §3)
│   │   └── draw/              # small pure draw functions
│   ├── ui/                # panel, sliders, readout, level select, shot log
│   ├── audio/             # WebAudio synth, no asset files
│   ├── pages/
│   │   ├── Play.tsx
│   │   ├── Sandbox.tsx
│   │   └── Tune.tsx       # dev-only heatmap tool (see §5)
│   └── main.tsx
├── tests/
│   ├── engine.spec.ts     # conservation, determinism, regression
│   ├── solvability.spec.ts# grid sweep per level (see §5)
│   └── fixtures/
├── scripts/
│   └── sweep.ts           # CLI: emit solution-region heatmaps as PNG/JSON
└── .github/workflows/ci.yml   # typecheck → test → build → deploy
```

## 2. Physics engine (src/engine)

The single most important architectural change from the prototype: **the engine computes the entire trajectory headlessly and instantly; the UI merely plays it back.** The prototype integrated inside `requestAnimationFrame`, which ties physics to frame rate and makes outcomes device-dependent. Decoupling gives determinism (same inputs → bit-identical result everywhere), lets the test harness and the game share one code path, and makes playback speed a free UI choice.

Core interfaces (`types.ts`):

```ts
export interface Atom { x: number; y: number; Z: number; cloud?: CloudProfile }
export interface CloudProfile {
  peakR: number;   // pm, density peak radius (default 70)
  width: number;   // pm, gaussian shell width (default 40)
  maxR: number;    // pm, cutoff (default 160)
  strength: number // multiplier on LOSS_C (default 1)
}
export interface Scene { atoms: Atom[]; bounds: { w: number; h: number } }
export interface BeamParams { energyKeV: number; impactPm: number }

export type Outcome = 'exited' | 'absorbed' | 'trapped'
export interface ShotResult {
  trail: Float32Array        // [x0,y0,x1,y1,…] decimated to ≤ 2000 points
  exitAngleDeg: number | null// signed; null unless outcome === 'exited'
  lossEV: number
  outcome: Outcome
  flightTime: number         // sim seconds, for playback pacing
}

export interface Goal {
  angle: { min: number; max: number }      // degrees, applied to |θ|
  loss?: { min: number; max: number }      // eV window (spectrometer levels)
}
```

`simulateShot(scene, beam): ShotResult` in `integrate.ts`: velocity-Verlet (leapfrog) with fixed `DT = 1/600 s` of sim time, softened attractive Coulomb `a = A·Z·r̂/(r²+SOFT2)` summed over atoms, loss accrued per step as `LOSS_C · strength · ρ(r) · ds / (E/100)` inside any cloud (`ρ` = gaussian shell from `loss.ts`). Termination: position leaves bounds+margin (`exited`), accumulated loss ≥ `ABSORB_EV` (`absorbed`), or step count exceeds `MAX_STEPS` (`trapped` — treat as a failed shot with its own message). All constants live in `constants.ts` with the prototype's tuned values as the starting point; nothing else in the codebase may define a physics number.

Engine invariants, enforced by tests (§5): no `Math.random` anywhere in `engine/` except through the seeded `rng.ts`; cloud-free scenes conserve kinetic energy to within 0.5% on every level's full parameter grid (this protects the "elastic costs nothing" lesson from integrator drift — if the tolerance fails, shrink DT, don't widen the tolerance); `simulateShot` is a pure function.

## 3. Rendering and playback (src/render)

Two stacked canvases sized to a 960×540 world with devicePixelRatio scaling. `SceneCanvas` redraws only when level or slider-guide inputs change (chamber, grid, detector bands with the target arc, atoms, clouds, gun, aim guide). `TrailCanvas` redraws per animation frame during playback only (ghost trails, live trail, glowing electron with loss-dimming, exit marker).

`playback.ts` converts a `ShotResult` into an animation: it walks the precomputed trail at `flightTime` pacing (with a 0.6×–2× user speed setting and a reduced-motion mode that jumps straight to the final frame plus marker). Because physics is already done, playback can also drive audio pitch from stored per-point speed with no recomputation.

Ghost trails: retain the last four `ShotResult.trail` arrays per level in the store, drawn with stepped alpha. Shot log: every attempt appends `{n, energyKeV, impactPm, exitAngleDeg, lossEV, band, hit}` to the store; the UI table renders it and offers CSV download via a Blob URL (no backend).

## 4. Level data (src/levels)

Levels are JSON validated by a Zod schema at build time; adding a level means adding a file, never touching code. Example (`w3-01.json`, the toll-road level):

```json
{
  "id": "w3-01",
  "world": 3,
  "name": "The toll road",
  "brief": "The atom now wears its electron cloud. Skim it: pay some energy, stay on-axis.",
  "goalText": "Exit under 6° and lose 15–35 eV",
  "atoms": [{ "x": 480, "y": 270, "Z": 79, "cloud": { "peakR": 70, "width": 40, "maxR": 160, "strength": 1 } }],
  "goal": { "angle": { "min": 0, "max": 6 }, "loss": { "min": 15, "max": 35 } },
  "par": 4,
  "winNote": "Inelastic scattering: small deflection, real energy cost — the spectrometer reads that cost."
}
```

The schema also permits `beam` overrides (slider ranges per level, needed for World 4's low-Z levels) and, for World 5 only, a `burst` block: `{ jitterPm, shots, quota: { hits, of }, doseBudget }`. `levels/index.ts` imports every file eagerly, validates, sorts by world, and exports typed `LEVELS`; a schema violation fails the build, not the player.

## 5. The solvability harness (tests + scripts)

This is the tool that makes level design safe. `scripts/sweep.ts` runs `simulateShot` over the full grid — energy 20→300 keV step 5, impact −150→150 pm step 1 (57 × 301 ≈ 17k sims per level, a few seconds headless) — and emits per level: the boolean solution region, its area, and a PNG heatmap (angle-hit in amber, loss-window-hit in blue, both in green). The dev-only `/tune` page renders the same heatmap live with sliders for goal windows and loss constants, so tuning a level is: drag windows until the green region looks right, copy numbers into JSON.

`solvability.spec.ts` asserts for every level: the solution region contains ≥ 40 grid cells (comfortable margin, no pixel-hunting); solutions exist at ≥ 3 impact values separated by ≥ 5 pm (multiple approaches, robust to slider steps); and a scripted greedy player (bisect on angle error, then loss error) clears the level within `par + 2` shots. `engine.spec.ts` additionally locks determinism (two runs, deep-equal), energy conservation (per §2), and snapshot-regressions for a handful of golden trajectories so any constant change is a conscious diff.

## 6. Game state (src/game)

One reducer, actions: `FIRE_RESOLVED`, `SELECT_LEVEL`, `SET_ENERGY`, `SET_IMPACT`, `SET_SPEED`, `RESET_LEVEL`, `IMPORT_PROGRESS`. State: current level id, per-level attempts and shot logs, star records, settings (playback speed, reduced motion, audio on/off). Persist progress to `localStorage` behind a tiny storage adapter (keeps tests clean and lets a kiosk build swap in no-op storage). URL scheme: `/play/w3-01` deep-links levels; `/sandbox?s=…` encodes sandbox scenes in the query string for sharing — no server anywhere.

## 7. Audio (src/audio)

Pure WebAudio synthesis, initialized on first user gesture: flight = sine glide mapped from stored per-point speed; detector chime = short triad per band (distinct root per band); absorption = filtered noise thud; World 5 = Geiger click per resolved shot. Total code ~150 lines, zero downloaded assets, master gain in settings.

## 8. Ticket backlog

Estimates are ideal solo-dev days. Order within a phase is dependency order.

| ID | Ticket | Est | Acceptance |
|---|---|---|---|
| P1-01 | Scaffold repo (Vite/TS/Vitest/CI deploy to Pages) | 1 | CI green, hello-world URL live |
| P1-02 | Port engine to `simulateShot` + constants module | 2 | Prototype trajectories reproduced (golden snapshots) |
| P1-03 | Determinism + energy-conservation tests | 1 | §2 invariants enforced in CI |
| P1-04 | Level schema + port 6 prototype levels to JSON | 1 | Build fails on bad JSON |
| P1-05 | Two-canvas renderer + playback module | 2 | 60 fps on a 2019 Chromebook; reduced-motion path works |
| P1-06 | Rebuild control panel UI on new store | 2 | Feature parity with prototype |
| P1-07 | Sweep script + solvability spec for existing levels | 2 | All 6 levels pass margins; heatmaps emitted |
| P1-08 | `/tune` dev page | 1 | Live heatmap + goal-window sliders |
| P2-01 | World 2 levels (3 × geometry) | 2 | Pass harness; par by greedy player |
| P2-02 | World 4 levels (3 × Z-contrast) incl. per-level slider ranges | 2 | Same |
| P2-03 | World 3 expansion (thick specimen, absorption tuning) | 2 | Same |
| P2-04 | Shot log table + CSV export | 1 | Excel/Sheets opens export cleanly |
| P2-05 | Stars, par screen, progress persistence | 1 | Progress survives reload |
| P2-06 | Sandbox mode + URL scene sharing | 3 | Round-trip: build scene → copy link → identical scene |
| P2-07 | Copy pass on all briefs/win notes | 1 | Read-aloud test with one non-physicist |
| P3-01 | Burst-fire spike (throwaway): jitter, histogram, quota | 3 | Playtested with ≥ 5 people; go/no-go decision |
| P3-02 | Seeded RNG + burst support in engine and schema | 1 | Deterministic under fixed seed |
| P3-03 | World 5 levels (3) + dose budget UI + Geiger audio | 3 | Pass a burst-aware harness variant |
| P4-01 | Audio pass (flight, chimes, thud) + settings | 2 | Muted by default until gesture; captions present |
| P4-02 | Accessibility: keyboard, focus, colorblind check, touch targets | 2 | Full run keyboard-only; sim check for CVD palettes |
| P4-03 | Honesty panel ("what's real / what's exaggerated") | 0.5 | Reviewed by one instructor |
| P4-04 | Instructor one-pager (level ↔ topic map, discussion Qs) | 1 | PDF linked from app footer |
| P4-05 | Classroom soft launch + fix round | 3 | Two classrooms, issues triaged |

Total ≈ 40 ideal days; at half-time solo pace that is the ~3 months the phased plan assumed.

## 9. Working agreements

A playable build ships at the end of every week from P1-01 onward. Physics constants change only via `constants.ts` with a regression-snapshot diff in the PR. Every level PR includes its heatmap PNG so the solution region is reviewable at a glance. The prototype file stays in the repo under `/prototype` as the reference implementation until P1 reaches parity, then is deleted in the same PR that closes P1-06.
