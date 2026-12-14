# MVP implementation roadmap

## Objective

Take the repository from the validated 0.1.0 bootstrap to a complete 1.0.0 MVP: a configurable data-driven 3D Individual-style biathlon race with skiing, four shooting bouts, seven AI opponents, presentation, settings and final results.

## Milestone sequence

1. `0.2.0` parametric course
2. `0.3.0` skiing controls
3. `0.4.0` race state machine and range routing
4. `0.5.0` shooting gameplay
5. `0.6.0` AI competitors
6. `0.7.0` race presentation
7. `0.8.0` settings and formats
8. `0.9.0` hardening
9. `1.0.0` release

Every milestone remains runnable and is isolated on a conventional feature branch before merge to `main`.

## Release 0.2.0 — Parametric course

### Scope

- Versioned Zod course schema and external course JSON.
- Pine Valley loop and range/finish branches.
- Fixed-distance Catmull-Rom sampling and arc-length lookup.
- Terrain/slope/normal/curvature and lateral world mapping.
- Ordered gate detection and primitive athlete traversal.
- Groomed trail, surrounding terrain and deterministic scenery.
- Debug route and course-load errors.

### Acceptance

- AC-002 and AC-015 pass.
- Real traveled distance matches arc length.
- A primitive athlete completes a loop and remains on the shared surface.

## Release 0.3.0 — Skiing controls

### Scope

- External tuning JSON with movement and camera coefficients.
- Effort, boost, brake, coasting, steering and lateral limits.
- Uphill gravity, downhill acceleration, drag and curvature slowdown.
- Energy/fatigue state and recovery.
- Chase camera and visible skating motion.
- Speed, energy and fatigue HUD.

### Acceptance

- AC-003 and AC-004 pass.
- One complete controlled lap feels responsive and remains on the trail.

## Release 0.4.0 — Race state machine

### Scope

- RACE state machine: boot/menu/countdown/racing/paused/results.
- Athlete route state and lap/bout sequencing.
- Prohibitive gate deduplication and range lane reservation.
- Raw elapsed, skiing, range and penalty timing.
- Temporary range bout explicitly isolated until shooting replaces it.
- Restart reset for timers, fatigue, targets and lane state.

### Acceptance

- AC-005, AC-006, AC-007 and AC-011 pass for the scripted player flow.
- Five laps produce exactly four shooting bouts and no fifth bout.

## Release 0.5.0 — Shooting gameplay

### Scope

- Prone/standing first-person cameras and pointer lock.
- Aim ray, mouse sensitivity, inverted Y and shot cooldown.
- Five independent targets and exactly five accepted attempts.
- Procedural sway, fatigue recovery and aim assistance.
- Bout penalties, once-only result recording and range exit.
- Pointer-lock loss/focus pause behavior.

### Acceptance

- AC-008, AC-009 and AC-010 pass.
- A human completes all four bouts and resumes skiing correctly.

## Release 0.6.0 — AI competitors

### Scope

- Shared athlete movement/skiing/race/range rules.
- Seven default AI competitors with fictional names, bibs and profiles.
- Terrain-aware effort and seeded pacing.
- Lateral avoidance, overtaking and range lane occupancy.
- Seeded probabilistic shooting through the shared bout logic.
- Easy, Normal and Hard profiles.

### Acceptance

- AC-016 passes against seven opponents.
- AI never teleports or bypasses shooting/race rules.

## Release 0.7.0 — Race presentation

### Scope

- Full skiing and shooting HUD.
- Minimap and live leaderboard.
- Athlete/marking/skating animation and winter venue dressing.
- Web Audio feedback for skiing, shots and targets.
- Results table, player highlight and provisional/final labeling.
- Restart and menu actions.

### Acceptance

- AC-012 and AC-014 pass.
- Complete race presentation is readable and does not obscure gameplay.

## Release 0.8.0 — Settings and formats

### Scope

- Difficulty, aim assistance, mouse sensitivity and inverted Y.
- Graphics presets and reduced-motion settings.
- Race format schema with configurable laps, bouts, penalties and start intervals.
- Official-penalty preset as an option.
- Versioned local settings and best-time persistence.
- Controls and course selection menus.

### Acceptance

- Invalid/local corrupt settings fail gracefully.
- Quality changes do not alter deterministic race outcomes.

## Release 0.9.0 — Hardening

### Scope

- WebGL context/focus/resize and Pointer Lock recovery.
- Production and development debug overlay split.
- Resource cleanup and one active loop enforcement.
- Deterministic full-race fixture and frame-rate comparison.
- Performance review and 30/60 FPS validation notes.
- Browser smoke coverage and CI.

### Acceptance

- AC-001 and AC-013 through AC-018 pass or have documented browser limitations.
- Full race can restart repeatedly without stale state or duplicate loops.

## Release 1.0.0 — Release

### Scope

- Clean static deployment and subpath support.
- README, architecture, asset-attribution and known-issues documentation.
- Consistent version metadata and `v1.0.0` tag.
- Final release build, browser smoke suite and manual playtest record.

## Shared architecture rules

- Simulation state is plain TypeScript and independent from Three.js objects.
- Fixed gameplay updates occur at 60 Hz; frame gaps are clamped.
- Meters, seconds and radians are internal units.
- Input becomes semantic actions and is consumed only by the active input context.
- Route progress uses segment and arc distance, never rendering parameters.
- The seeded random source and tick-indexed inputs produce deterministic races.
- External course, format and tuning JSON is runtime-validated.
- Three.js resources and event listeners are disposed during restart and scene changes.

## Branch workflow

- Implement each milestone through one or more `feature/<short-name>` branches from current `main`.
- Commit schema/logic, tests and rendering in logical blocks.
- Merge only after lint, typecheck, unit/integration tests, production build and relevant smoke tests pass.
- Keep every merge on `main` buildable and runnable.

## Test strategy

- Vitest for pure movement, course, route, timing, shooting, sway and AI rules.
- Integration tests for complete scripted races and gate/range transitions.
- Playwright for startup, menu, skiing/shooting/pause/results/restart flows.
- Deterministic harness for full-race input and seed reproducibility.
- Manual browser testing for Pointer Lock, pointer feel and course readability.

## Major files planned

- `public/courses/pine-valley.json`
- `public/race-formats/arcade-individual.json`
- `public/tuning/default.json`
- `src/course/*`
- `src/skiing/*`
- `src/race/*`
- `src/shooting/*`
- `src/ai/*`
- `src/input/*`
- `src/rendering/*`
- `src/ui/*`
- `src/persistence/*`
- `tests/unit/*`, `tests/integration/*`, `tests/e2e/*`
- `docs/architecture/*`, `ASSETS.md`
