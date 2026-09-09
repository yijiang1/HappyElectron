# Cross Section — Development Plan

Version 0.2 · September 2026 · Companion to GAME_DESIGN.md

## Where we are

A working single-file React prototype exists: live leapfrog integration of attractive Coulomb forces, Bethe-like 1/v² energy loss in a shell-peaked cloud, six levels spanning elastic graze through the elastic/inelastic contrast pair, ghost trails, detector ring, and golf-style attempt counting. It proves the core loop is fun to iterate on and that the physics runs comfortably in real time. Everything below builds outward from that seed.

## Phase 0 — Validate the fun (1–2 weeks)

Before writing more code, playtest the existing prototype with five to ten people from the real audience (students who have not yet taken a scattering course are the gold-standard testers; one or two instructors for the teaching lens). Watch silently, then ask three questions: where did you get stuck, what do you think the energy slider does, and what did the eV number mean? Exit criteria for this phase: at least 70% of testers clear Level 5 unaided, and a majority can articulate "deflection is free, the cloud costs energy" in their own words afterward. If they can't, the problem is feedback design, not content volume — fix readouts and level tuning before adding anything. Deliverables: a one-page playtest report and a tuned constants file (target windows, loss coefficient, par values) checked against every level for solvability margins.

## Phase 1 — Engineering foundation (2–3 weeks)

Restructure the single file into a small real project so content can grow without pain.

The physics engine becomes a pure, UI-free module: `integrate(scene, params) → {trail, exitAngle, loss, outcome}`, deterministic given inputs, with a fixed-substep accumulator so behavior is identical across frame rates and devices (the current per-frame substep count drifts on slow hardware — this is the first bug to kill). Levels become data, not code: a JSON schema describing atoms (position, Z, cloud profile), goal windows (angle, loss), par, and copy. A headless test harness sweeps the full (E, b) parameter grid for every level and asserts each is solvable with a comfortable margin and that par is achievable — this turns level tuning from vibes into CI. Tooling: Vite + React + TypeScript, canvas rendering kept (no engine dependency warranted at this scale), Vitest for the physics tests, deployed as a static site.

Milestone: prototype feature-parity on the new architecture, physics tests green, deployable URL.

## Phase 2 — Content build-out (3–4 weeks)

Implement Worlds 1–4 (twelve levels) per the GDD progression table, plus sandbox mode. Order of work within the phase: World 2 geometry levels first (pure content on existing mechanics — cheap wins), then World 4 materials levels (requires only a Z field per atom, already supported), then World 3 expansion (needs the thick-specimen multi-cloud case and tuned absorption), and sandbox last (free atom placement UI, shareable via URL-encoded scene state — no backend). Alongside content: the shot-log table with CSV export (instructors asked for this in early conversations; it also converts the game into a lab exercise where students plot θ versus b and rediscover Rutherford's formula from their own play data), star thresholds, and the win-note copy pass.

Milestone: 12 levels + sandbox, each passing the solvability harness, full playthrough under 25 minutes for a first-time player.

## Phase 3 — World 5 and the statistics leap (2–3 weeks, highest design risk)

World 5 replaces single shots with bursts: hold fire to stream electrons with small random jitter in b, watch outcomes accumulate on the detector ring as a live histogram, and meet count-based goals under a total-dose budget. This is the bridge from trajectories to cross sections and the most likely place for the design to fail — bursts could feel like slot machines rather than insight. De-risk it with a throwaway spike build in week one of the phase and a dedicated playtest before polishing. Design guardrails: jitter must be visible (a fuzzy beam width indicator on the gun), the histogram must build shot-by-shot with satisfying tick sounds, and at least one level should be solvable only by choosing parameters where the target window is statistically favored — teaching that you aim distributions, not electrons. If the mechanic doesn't land after two iterations, cut World 5 to a single showcase level and ship; the game is complete without it.

Milestone: burst mechanic playtested, World 5 shipped or consciously descoped.

## Phase 4 — Polish, accessibility, release (2–3 weeks)

Audio pass (flight pitch, detector chimes, absorption thud, Geiger clicks), reduced-motion and keyboard support, colorblind-safe verification, touch layout for tablets, performance check on low-end Chromebooks (classroom reality), the in-game "what's real / what's exaggerated" honesty panel, and the instructor one-pager mapping levels to course topics. Soft-launch to two or three classrooms, collect a final round of feedback, then public release with a permalink and versioned level data.

Milestone: 1.0 live, instructor sheet published, feedback channel open.

## Later ideas (unscheduled backlog, in rough priority)

Level editor with shareable links and a community gallery; a "Coherence" expansion prototyping wave mechanics as a separate mode (split-step wavepacket propagation is affordable at this scene scale — but per the GDD it must not be grafted onto the trajectory game); localized copy (the game is nearly text-free, so localization is cheap); a downloadable desktop build for museum kiosks; and mrad-accurate "realism mode" for graduate courses.

## Risks and mitigations

The dominant risk is educational-fun imbalance in both directions: too game-y and instructors won't adopt it, too lesson-y and students won't finish it. Mitigation is the Phase 0 exit criteria and keeping every physics word out of the critical path. Second risk is World 5's statistics mechanic (mitigated by the spike-and-descope rule above). Third is numerical integrity: softened Coulomb plus large substeps can produce energy drift on close passes, which would silently violate the "elastic costs nothing" invariant — the Phase 1 test harness must include an energy-conservation assertion on cloud-free scenes. Fourth is scope creep toward wave physics; the GDD's out-of-scope section is the contract, and any wave feature request routes to the backlog. Finally, solo-developer bandwidth: every phase is sized to be independently shippable, so the project has value even if it stops after any milestone.

## Cadence and definition of done

Work in weekly increments with a playable build at the end of every week, no exceptions — the game must never be more than a week from demonstrable. A feature is done when it passes the solvability harness (if a level), meets the accessibility floor (if UI), and has been watched in the hands of at least one person who didn't build it.
