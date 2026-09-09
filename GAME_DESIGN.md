# Cross Section — Game Design Document

Version 0.2 · September 2026 · Living document, revise after every playtest round

## One-line pitch

Angry Birds with electrons: set your beam's energy and aim, fire a single electron through an invisible-forces obstacle course, and watch real scattering physics decide where it lands. Hit the right detector to win.

## Vision and design pillars

The game exists to install physical intuition for elastic and inelastic electron scattering — the two interaction channels at the heart of scanning transmission electron microscopy — without ever lecturing. Three pillars govern every design decision.

**Real simulation, honest outcomes.** The trajectory the player watches is a live numerical integration of the actual force law, never a canned animation. If a level is winnable, it is winnable because the physics permits it. This is the game's core promise and its educational credibility: the player is not learning our opinion of scattering, they are probing scattering itself. Any mechanic that requires faking the physics is cut or redesigned.

**Parameters, then consequences.** Like Angry Birds, the loop is deliberate: think, set knobs, commit, watch. The player never steers mid-flight. All learning happens in the gap between "what I expected" and "what the trajectory did," so the game must make that gap legible — ghost trails of past shots, numeric readouts of angle and energy loss, and visible detector geometry are non-negotiable UI.

**The lesson is the level, not the text.** Physics vocabulary appears only after the player has already felt the phenomenon, as a short "win note" naming what they just did. A player who skips every word of text should still finish the game with correct intuitions: heavy things deflect harder, slow things bend easier, deflection costs no energy but the cloud charges a toll, and speed buys purity.

## Audience and platforms

Primary audience is students meeting scattering for the first time — advanced high school through early graduate microscopy courses — plus instructors using it as a pre-lab demo or lecture prop. Secondary audience is science-museum and outreach settings, which imposes two constraints: a cold start must be playable within thirty seconds with zero reading, and a full session must deliver a satisfying arc in under ten minutes. Target platform is the browser (desktop first, touch-friendly), distributed as a single-page app that runs offline once loaded, because classroom networks are unreliable.

## Core loop

The player selects a level, reads a one-sentence goal, sets beam energy (20–300 keV) and impact parameter (±150 pm) on two sliders, and fires. The game integrates the trajectory in real time (one to three seconds of watchable flight), the electron exits onto a detector ring, and the readout reports exit angle, energy loss in eV, and which detector caught it. The player compares against the ghost trails of their previous shots, adjusts, and fires again. A level is cleared when a shot satisfies the goal window; score is shots-versus-par, golf style. The emotional beat to protect is the moment between pressing fire and the trajectory revealing its curve — every level should make that moment carry information.

## Mechanics

### Elastic deflection (the slingshot)

Every atom carries an attractive Coulomb potential scaled by its atomic number Z. Deflection grows with Z, shrinks with beam energy, and shrinks with impact parameter — the Rutherford relationship θ ∝ Z/(E·b), which the player internalizes as "closer, slower, or heavier all mean a harder turn." Multi-atom levels sum forces, producing channeling down symmetric columns, slalom paths, and compound deflections. Elastic interaction never costs energy; this invariant must hold exactly in the simulation because Level 6's lesson depends on the player noticing it.

### Inelastic toll (the cloud)

Atoms in later levels wear a visible electron cloud, shell-peaked in density to reflect that outer electrons dominate inelastic scattering. While inside the cloud the electron continuously bleeds energy at a Bethe-like rate proportional to local density divided by v² — so faster electrons pay less per picometer. Accumulated loss is displayed in eV and dims the electron's glow. Crossing a loss threshold (60 eV in the prototype) stops the electron dead: "absorbed in the specimen," a failed shot that teaches why microscopists worry about thick samples.

### Detectors (the goals)

A ring of detector bands surrounds the scene, mirroring real STEM geometry in caricature: BF (bright field, small angles), ADF, HAADF (the high-angle annulus), a gap, and BSD (backscatter). The target band for each level glows amber. Later levels add a spectrometer condition: the shot must land in an angular window and arrive with energy loss inside a specified eV window. This two-axis goal — where you land and what you paid — is the game's embodiment of elastic-versus-inelastic and should remain the structural spine of all future level design.

### Feedback systems

Ghost trails (last four shots, fading) are the primary iteration aid. The numeric readout always shows angle and loss together so the two channels stay visibly separate. An exit marker pins each shot's landing point to the detector ring. Planned additions: a per-level shot log (small table of E, b, θ, loss for every attempt, exportable), and an optional predicted-straight-line overlay toggle so young players can see how far reality bent their shot.

## Level progression

The campaign recapitulates the physics in the order the player can absorb it. Each world introduces exactly one new idea; par values assume a player iterating intelligently off ghost trails.

| World | Levels | New idea | Representative goals |
|---|---|---|---|
| 1. Deflection | 1–3 | One knob-pair, one atom: θ ∝ Z/(E·b) | BF graze; HAADF window; Rutherford backscatter |
| 2. Geometry | 4–6 | Multiple atoms, summed forces | Channel a column; slalom two offset atoms; thread a lattice gap |
| 3. The toll | 7–9 | Clouds, energy loss, absorption | Arrive at spectrometer with 15–35 eV; survive a thick target; clean HAADF ricochet under 10 eV |
| 4. Materials | 10–12 | Z-contrast: same geometry, different atoms | Distinguish Au from C blind; find the heavy dopant in a light lattice; carbon-film "invisible" support |
| 5. Statistics | 13–15 | Same knobs, distribution of outcomes | Fire bursts; land N of M in a window; meet a count-rate quota under dose budget |

World 5 is the bridge from single trajectories to the cross-section concept and is the highest-risk design (see risks in the plan). A sandbox mode — free atom placement, all sliders, no goal — unlocks after World 2 and doubles as the instructor's lecture tool.

## Scoring, difficulty, and accessibility

Score is strokes against par with three-star thresholds (par, par+2, any clear); stars gate nothing, so a struggling player always progresses. Difficulty is tuned through window widths, not knob precision — a level should never require single-pm luck, and the ±1 pm nudge buttons exist so fine aiming is deliberate rather than fiddly. Accessibility floor: full keyboard operation, colorblind-safe target highlighting (shape and glow, never hue alone), captions for all audio, reduced-motion mode that jumps to the final trajectory, and touch targets at minimum 44 px.

## Presentation

Art direction is "1980s microscope console": a warm putty instrument panel with engraved controls framing a deep blue-black vacuum chamber, phosphor-green electron trails, gold nuclei, and soft blue electron-cloud haze. The contrast between tactile hardware and glowing chamber is the visual identity; resist adding decoration inside the chamber, where legibility of trajectories is paramount. Audio (future): a rising pitch during flight tied to speed, a distinct chime per detector band, a dull thud for absorption, and a Geiger-style click vocabulary for World 5 bursts. All physics numbers on screen use honest units (keV, pm, eV, degrees) with one acknowledged caricature, disclosed in-game: angles are exaggerated relative to a real STEM's milliradians for visual drama.

## Educational mapping

For instructors: Level 3 is the Geiger–Marsden experiment; Worlds 1–2 build the elastic/Z-contrast intuition behind HAADF imaging; World 3 maps to EELS and beam damage; World 4 is Z-contrast reasoning as used in materials identification; World 5 motivates cross sections and dose-limited imaging. A one-page instructor sheet (separate deliverable) will map each level to standard course topics and suggest discussion questions.

## Out of scope (explicitly)

No wave mechanics — no diffraction, interference, or probe convergence. The game commits to the classical-trajectory regime, which is legitimate for Rutherford deflection and Bethe-style loss, and honest about its limits in the footer text. A wave-based sequel or expansion ("Cross Section: Coherence") is the right home for those ideas; grafting them onto this game would break the "real simulation" pillar or the readable single-trajectory loop. Also out of scope for 1.0: multiplayer, level editor sharing, and mobile-native builds.
