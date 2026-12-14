# Biathlon: Browser-Based 3D Racing Game

**Specification version:** 1.0.0  
**Initial application version:** 0.1.0  
**Status:** Proposed implementation baseline  
**Target platform:** Desktop web browsers  
**Audience:** Software developers and coding agents

## 1. Product vision

Create a single-player 3D biathlon game inspired by the atmosphere of the Biathlon World Cup. The player competes against computer-controlled athletes on a snow-covered, hilly cross-country skiing course. Between skiing laps, the player enters a shooting range and switches seamlessly from an elevated third-person skiing camera to a first-person aperture-sight view.

The central gameplay challenge is balancing skiing speed, energy expenditure and shooting accuracy. Skiing aggressively saves time but increases fatigue and sight movement at the next shooting bout. Slowing down or spending additional time at the range may improve accuracy, but costs race time.

The game shall be easy to learn, rewarding to master and playable directly in a browser without installation. Prioritize a convincing, responsive gameplay loop over full physical realism or photorealistic graphics.

### 1.1 Design pillars

- **Fast and readable skiing:** an elevated, top-down 3D view makes the course, terrain and nearby competitors easy to understand.
- **Meaningful pacing:** uphill effort, downhill speed, cornering and fatigue create tactical decisions.
- **Skill-based shooting:** the player aims with the mouse through a virtual diopter sight; standing is less stable than prone.
- **Authentic sporting structure:** multiple laps, five targets per shooting bout, alternating shooting positions and time penalties.
- **Data-driven courses:** new courses and race formats can be created through configuration rather than changes to game logic.
- **Incremental development:** every completed feature leaves a playable, tested application.

## 2. Scope and design decisions

### 2.1 MVP

- One configurable winter venue with a complete course, hills, stadium and shooting range.
- One human-controlled athlete and seven AI competitors by default (configurable).
- A shortened Individual-style race with five skiing laps and four shooting bouts: prone, standing, prone, standing.
- Elevated 3D skiing camera, freestyle skating animation, steering, effort, braking and fatigue.
- First-person shooting with a virtual diopter sight, mouse aiming, procedural sway and five reactive targets.
- Configurable time penalties, live timing, race standings and final results.
- Start menu, settings, pause/resume, restart and a version indicator.
- Local execution and static web deployment; no backend required.

### 2.2 Explicit gameplay adaptations

The International Biathlon Union (IBU) Individual format uses five ski loops, four alternating shooting bouts and a one-minute penalty for every target left unhit. Standard Individual distances are 15 km and 20 km, with interval starts. Sprint and Mass Start normally use penalty loops rather than added time [1, 2].

The default game uses shorter laps, a simultaneous start and a 20-second penalty to create a compact, engaging race against visible opponents. It is an **Individual-inspired arcade format**, not an official IBU competition format. An optional rules preset retains the official 60-second penalty and 30-second start intervals; full-length courses may be added later. The default race should take approximately 5–8 minutes for a typical player, subject to playtesting.

### 2.3 Out of scope for MVP

Online multiplayer, licensed athletes or official venue replicas, accounts, server-side rankings, mobile controls, real-world firearm simulation, detailed snow deformation, dynamic weather, equipment upgrades, replay playback and a graphical course editor. Keep architecture extensible, but do not implement these speculatively.

## 3. Development rules (mandatory)

| ID | Requirement |
|---|---|
| DEV-001 | Plan every feature before implementation. Write the objective, scope, affected modules, approach, risks, acceptance criteria and planned tests in a feature plan. |
| DEV-002 | Create a separate Git branch for every feature, starting from an up-to-date `main`. Use `feature/<short-name>`, `fix/<short-name>` or `chore/<short-name>` as appropriate. Never develop features directly on `main`. |
| DEV-003 | Commit small, logical, coherent blocks of work. Each commit should have a descriptive message and should build successfully whenever practical. Do not mix unrelated refactoring with gameplay features. |
| DEV-004 | `main` must always build and run. Merge only after automated quality gates pass and relevant acceptance criteria have been checked. Incomplete functionality must remain isolated or disabled by default. |
| DEV-005 | Use Semantic Versioning (`MAJOR.MINOR.PATCH`). Keep `package.json`, the lockfile where applicable, the application version display and `CHANGELOG.md` consistent. Tag release milestones as `v0.1.0`, `v0.2.0`, etc. |
| DEV-006 | Keep the specification and architecture documentation synchronized with approved implementation decisions. Do not silently change a mandatory requirement. |
| DEV-007 | Run linting, type checking, unit tests and the production build before merging. Run browser smoke tests for changes affecting startup or the core game loop. |
| DEV-008 | Use deterministic test fixtures, lock dependencies, and do not commit generated build files, local secrets or unlicensed assets. |
| DEV-009 | If a task is too large, split it into smaller independently testable features. Do not leave placeholders that break the existing game. |

### 3.1 Feature workflow

1. Read this specification and inspect the current repository and outstanding work.
2. Define a feature plan in `docs/plans/<feature-name>.md` before coding.
3. Create the feature branch from the latest `main` (the plan is committed on that branch).
4. Implement in logical increments; test and commit each increment.
5. Update documentation and verify acceptance criteria.
6. Run quality gates and perform a browser smoke test where relevant.
7. Open a pull request, or use an equivalent reviewed merge workflow. If review is unavailable, do not claim approval; leave the feature ready for review.
8. Merge when eligible, verify `main`, and update the release version when appropriate.

Conventional commit examples: `feat(course): generate a closed ski trail`, `test(race): verify final-lap routing`, `fix(input): pause when pointer lock is lost`.

## 4. Technical architecture

### 4.1 Selected technology

Use **TypeScript + Three.js + Vite** rather than a full game engine for the first version. This game has a constrained course, custom racing mechanics and two camera modes; a general-purpose rigid-body simulation and a large engine runtime are not necessary. Three.js supplies the renderer, cameras, meshes, animation and scene graph. The game implements its own small simulation layer.

| Concern | Technology |
|---|---|
| Language | TypeScript with strict mode and ES modules |
| Rendering | Three.js, `WebGLRenderer` (WebGL 2) |
| Build and development server | Vite, npm, a supported Node.js LTS release |
| UI | HTML/CSS and lightweight TypeScript DOM components |
| Course data | JSON, validated with Zod or an equivalent runtime schema validator |
| Audio | Web Audio API or Three.js audio wrappers |
| 3D assets | glTF/GLB via `GLTFLoader`; procedural meshes for initial development |
| Input | Browser Keyboard, Mouse and Pointer Lock APIs |
| Automated tests | Vitest and Playwright |
| Quality checks | ESLint, Prettier, TypeScript compiler |
| Persistence | `localStorage` for settings and local best times |
| CI/CD | GitHub Actions or equivalent; static deployment of `dist/` |

Use mutually compatible stable dependency versions at project initialization and commit the exact resolved lockfile. Record the supported Node version. Do not introduce React, a physics engine or an entity-component framework without a documented need. Reassess Babylon.js or Rapier only if later requirements justify the additional complexity.

### 4.2 Logical structure

```text
src/
  app/                 # Bootstrap, game lifecycle and composition
  core/                # Fixed-step clock, seeded random, events, shared types
  config/              # Schemas, courses, race formats and balancing settings
  course/              # Splines, arc-length lookup, terrain, route graph
  race/                # Race state, splits, penalties, lane allocation, results
  skiing/              # Athlete movement, effort, fatigue, steering
  shooting/            # Virtual aiming, target state, shooting bout logic
  ai/                  # Opponent pacing, passing and simulated shooting
  input/               # Keyboard, mouse, pointer lock and input contexts
  rendering/           # Scene, cameras, meshes, animation, lighting
  audio/               # Game sound events and volume controls
  ui/                  # Menus, HUD, leaderboard and results
  persistence/         # Versioned local storage
public/
  assets/
  courses/
  race-formats/
  tuning/
tests/
  unit/
  integration/
  e2e/
docs/
  plans/
  architecture/
```

### 4.3 Simulation and rendering

- Use meters, seconds and radians internally; Three.js uses Y as the vertical axis.
- Run gameplay at a fixed 60 Hz simulation step. Render using `requestAnimationFrame` and interpolate visual transforms between simulation states.
- Keep gameplay state separate from Three.js objects. Rendering reads simulation state; it does not determine race progress, target hits or penalties.
- Input is translated into semantic actions (effort, steer, brake, aim, fire). Only the active input context can consume its actions.
- Use a seeded pseudo-random generator for procedural scenery, AI and virtual sway phases. The same seed and tick-indexed inputs should reproduce the same results within the same game build and numerical tolerance.
- Clamp large frame deltas and pause when the document becomes hidden or focus is lost. Never silently advance the race while it is paused.
- Prefer simple path-constrained movement over rigid-body physics. The player has genuine lateral steering within the trail, not unrestricted off-course exploration.

### 4.4 State model

```text
BOOT -> MENU -> COUNTDOWN -> RACING -> RESULTS
          ^                    |          |
          +--------------------+----------+

During RACING, each athlete independently follows:
WAITING_FOR_START -> SKIING -> RANGE_APPROACH -> RANGE_WAIT (if needed)
  -> SHOOTING -> RANGE_EXIT -> SKIING ... -> FINISHED

PAUSED is an overlay on COUNTDOWN or RACING, suspending all simulation.
```

The human athlete's state controls the input context, camera and HUD. AI athletes continue skiing and shooting while the player is at the range. An athlete skips the range on the final lap and proceeds to the finish. State transitions and penalties must be applied once only.

## 5. Race format and timing

| ID | Requirement |
|---|---|
| RACE-001 | Support a configurable number of athletes, ski laps, shooting bouts, start intervals and penalties. |
| RACE-002 | Default sequence: ski 1, prone, ski 2, standing, ski 3, prone, ski 4, standing, ski 5, finish. |
| RACE-003 | A shooting bout contains five targets and exactly five shot attempts. No spare shots. |
| RACE-004 | Apply one time penalty per target remaining unhit after a completed bout. Penalties do not teleport or hold back the athlete. |
| RACE-005 | Track raw elapsed time, skiing time, range approach/wait/shoot/exit time, shooting totals and cumulative penalty time separately. |
| RACE-006 | Rank finished athletes by elapsed time from their individual start plus total penalty time, not by physical finish order. |
| RACE-007 | Display provisional on-course rank separately from penalty-adjusted timing. For interval starts, label incomplete rankings as provisional. |
| RACE-008 | The simulation continues after the player finishes until all athletes finish, or the player chooses to simulate the remainder at accelerated fixed steps. Clearly distinguish provisional and final results. |
| RACE-009 | Restart creates a new clean race state and resets lanes, penalties, timers, inputs, fatigue and all targets. Allow reuse of the seed. |

### 5.1 Example race configuration

```json
{
  "schemaVersion": 1,
  "id": "arcade-individual",
  "name": "Arcade Individual",
  "laps": 5,
  "shootingBouts": [
    { "afterLap": 1, "position": "prone" },
    { "afterLap": 2, "position": "standing" },
    { "afterLap": 3, "position": "prone" },
    { "afterLap": 4, "position": "standing" }
  ],
  "targetsPerBout": 5,
  "shotsPerBout": 5,
  "penaltySecondsPerMiss": 20,
  "athleteCount": 8,
  "startIntervalSeconds": 0,
  "maxRaceSecondsPerAthlete": 1800
}
```

If a started athlete exceeds the race time limit, mark them DNF (did not finish); list DNFs after finishers. Exact adjusted-time ties share a rank, with stable display ordering. Use integer simulation ticks for timing and display times to one decimal place. Example: 310.0 seconds elapsed and three missed targets at 20 seconds each produces 370.0 seconds adjusted time.

## 6. Parametric course and environment

### 6.1 Course representation

The course is a configurable, closed 3D spline. Use a centripetal `CatmullRomCurve3` or equivalent interpolation through authored control points, with terrain elevation included in the vertical coordinates. Convert the curve into an arc-length lookup table so athlete speed is measured in real distance, not spline parameter units.

Represent route connectivity explicitly. The normal ski loop is interrupted at its lap-completion gate; the race controller routes the athlete through a configured shooting-range branch when required, or to the finish branch on the final lap. A range visit reconnects at the next lap's start gate without incrementing the lap again. The initial start enters at that same start gate. Branches have their own lengths and gates and do not count as another full ski loop.

| ID | Requirement |
|---|---|
| COURSE-001 | Define the trail centerline, elevation, width, terrain seed, stadium, range, start/finish and route connections through versioned data files. |
| COURSE-002 | Generate the groomed trail surface and surrounding snow terrain from course data. Athletes and trail surfaces must follow the same height model. |
| COURSE-003 | Calculate local tangent, slope, curvature, surface normal and usable width along the trail. |
| COURSE-004 | Provide recognizable uphill, downhill, flat and curved sections. Avoid unintended self-intersections or inaccessible route branches. |
| COURSE-005 | Represent athlete movement as `(segmentId, distanceMeters, lateralOffsetMeters)` and map it to world coordinates for rendering. |
| COURSE-006 | Detect ordered route gates by crossed distance intervals, including at high speed. Prevent duplicate lap increments and skipped shooting bouts. |
| COURSE-007 | Reject invalid course data with actionable validation errors before starting a race. |
| COURSE-008 | Support deterministic scenery placement, excluding the ski trail, range, spectator lanes and route connectors. |
| COURSE-009 | Provide a minimap generated from the same route data, including athlete positions and shooting range. |

### 6.2 Illustrative course configuration

The following is an authoring example, not a fully validated venue asset. Exact control points, connector geometry and terrain blending must be refined and verified during the course feature.

```json
{
  "schemaVersion": 1,
  "id": "pine-valley",
  "name": "Pine Valley Biathlon Arena",
  "seed": 41027,
  "units": "meters",
  "terrain": { "sizeMeters": 480, "baseHeightMeters": 0, "reliefMeters": 18 },
  "skiLoop": {
    "closed": true,
    "widthMeters": 7,
    "sampleSpacingMeters": 0.5,
    "controlPoints": [
      [0, 0, 0], [45, 1, 0], [85, 7, 25], [100, 18, 60],
      [75, 24, 95], [30, 12, 110], [-15, 5, 85],
      [-45, 13, 45], [-40, 4, 10], [-20, 0, 0]
    ]
  },
  "stadium": {
    "lapStartFraction": 0.12,
    "lapEndFraction": 0.98,
    "rangeOrigin": [0, 0, -30],
    "rangeHeadingDegrees": 180,
    "laneCount": 8,
    "laneSpacingMeters": 3,
    "targetDistanceMeters": 50,
    "rangeEntryControlPoints": [[-5, 0, 0], [-10, 0, -12], [0, 0, -22]],
    "rangeExitControlPoints": [[0, 0, -22], [28, 0, -15], [45, 1, 0]],
    "finishControlPoints": [[-5, 0, 0], [-5, 0, 12], [8, 0, 20]]
  }
}
```

The authoring/compiler layer shall snap connector endpoints to their declared gate positions (or reject mismatches beyond a defined tolerance) and build lane-specific approach/exit paths from the stadium connectors. The ski lap is the forward arc from `lapStartFraction` to `lapEndFraction`, not the complete periodic spline. The unused arc is for spline continuity and must not be a shortcut. Derive and display actual ski and connector distances rather than assuming a nominal lap length. Target approximately 400–500 m of skiing per lap, adjusting the final geometry to the intended race duration. Validate usable width, maximum slope, branch connectivity, lane clearances and start-grid capacity.

### 6.3 Visual environment

The venue should look like a Scandinavian or alpine winter stadium: groomed white snow, banks of snow, conifer forests, course fencing, banners, kilometer signs, flags, spectators and a clearly identifiable shooting range. Use original fictional branding. Include terrain contours and soft shadows so gradients are visible in a top-down view. Use instancing for trees, fences and spectators, and fog or distance culling where useful.

## 7. Skiing gameplay

### 7.1 Player controls

| Input | Action |
|---|---|
| W / Up arrow | Increase propulsion effort while held |
| A / Left arrow | Steer toward the left side of the trail |
| D / Right arrow | Steer toward the right side of the trail |
| S / Down arrow | Brake or snowplough |
| Shift | Boost effort while W is held, consuming additional energy |
| Escape | Pause |

The default forward direction follows the course tangent automatically. Steering controls lateral position relative to the athlete's heading, allowing tactical overtaking and better cornering. Releasing W allows coasting; releasing steering stops lateral movement smoothly, rather than snapping to the middle. Movement must not feel like a train on rails even though progress is constrained to the course.

### 7.2 Movement model

| ID | Requirement |
|---|---|
| SKI-001 | Speed responds smoothly to player effort, gravity along the slope, drag, braking and corner curvature. |
| SKI-002 | Uphill sections require more effort to maintain speed; downhill sections enable coasting and higher speeds. |
| SKI-003 | Excess speed or steering into a trail boundary causes a controlled slowdown; do not allow off-course shortcuts. |
| SKI-004 | Provide lateral passing and simple local avoidance/soft collisions. Athletes cannot permanently block one another. |
| SKI-005 | High effort drains energy and increases fatigue. Coasting and reduced effort support recovery. |
| SKI-006 | Carry fatigue into the shooting simulation and back into skiing. No full reset between laps. |
| SKI-007 | Display a visible freestyle skating motion. Animate alternating lateral pushes, poles, skis and appropriate uphill/downhill poses. |
| SKI-008 | Animate deceleration and entry into the range; do not require precision navigation of shooting lanes in MVP. |

Use a bounded arcade movement model, for example:

```text
acceleration = propulsion(effort, energy, slope)
             - gravityAlongUphillSlope
             - rollingResistance
             - aerodynamicDrag(speed)
             - braking

speed = clamp(speed + acceleration * dt, 0, maxSpeed)
progress = progress + speed * dt
```

For an uphill-positive slope, gravity contributes a negative acceleration; downhill slopes contribute positive acceleration. Define friction at zero speed so athletes never roll backward in the MVP. Limit curve speed smoothly using curvature and tuning values. Integrate with the fixed time step and process all crossed route gates in order.

Maintain two distinct normalized values: `energy` (available effort reserve) and `fatigue` (short-term exertion affecting aim). Energy is slower to recover than fatigue. Avoid a system where sprinting continuously is always optimal or where the player becomes unable to finish after an early mistake.

### 7.3 Initial balancing values

| Parameter | Proposed initial value |
|---|---:|
| Normal flat cruising speed | 6.5 m/s |
| High-effort flat speed | 8.0 m/s |
| Maximum downhill speed | 13.0 m/s |
| Maximum lateral speed | 2.0 m/s |
| Normalized energy and fatigue range | 0–1 |
| Starting energy / fatigue | 1.0 / 0.0 |
| Normal effort / boost effort | 0.65 / 1.0 |

These are gameplay tuning targets, not claims about actual athletes. Keep all coefficients outside the simulation source code in a validated tuning configuration. Validate through playtests and automated scenario comparisons.

### 7.4 Skiing camera

Use a perspective camera in an elevated top-down chase position, looking down at approximately 55 degrees below horizontal. Initial configuration: 12 m above the athlete, 8 m behind, 10 m of forward look-ahead and approximately 60 degrees vertical field of view. Tune these jointly for readable framing. Smooth camera tracking and heading changes; do not abruptly rotate when the athlete steers laterally. The player should remain near the lower-middle part of the view so upcoming terrain and competitors are visible. Provide a reduced-motion setting that removes camera shake and minimizes transitions.

## 8. Shooting gameplay

### 8.1 Entering the range

On a scheduled range visit, the game automatically slows the athlete, reserves an available lane and guides the athlete onto its mat. If all lanes are occupied, the athlete waits in a visible queue and the waiting time counts toward the race. Once in position, transition to first person and select prone or standing according to the race format. Present the current position and the five target indicators.

The transition should take approximately 0.5–1.0 seconds and count toward elapsed time. The player must see the range from an appropriate virtual eye height in each posture. The same 3D world and renderer are used for both skiing and shooting; only cameras, input contexts and presentation layers change.

### 8.2 First-person view and interaction

| Input | Action |
|---|---|
| Mouse movement | Move the virtual aim horizontally and vertically |
| Left mouse button | Take one virtual shot when ready |
| Escape | Pause and release pointer lock |

Use a circular rear aperture and front ring sight as an on-screen visual, not a sniper scope or floating crosshair. The player sees five black targets against a light background through the sight. The aiming movement is continuous and responsive. Support adjustable mouse sensitivity and optional inverted Y. In the MVP the virtual rifle is a sporting visual prop; no real-world equipment handling, ammunition or ballistic modeling is required.

Acquire pointer lock following an explicit user gesture, such as clicking **Begin shooting**. The first click that captures the mouse must not consume a shot. The race clock continues during the normal ready interaction, but unexpected pointer-lock loss or browser focus loss pauses the game. Provide a clearly labeled resume action to reacquire the pointer. Do not allow the same click to resume and fire.

### 8.3 Targets and virtual shot evaluation

IBU biathlon uses five targets at 50 m. The standard visible aiming disc is 115 mm, with a scoring diameter of 45 mm in prone and 115 mm in standing [3]. Represent these dimensions in the virtual range as the reference geometry, but use configurable game assistance and field of view to ensure targets are readable on ordinary displays.

| ID | Requirement |
|---|---|
| SHOOT-001 | Each bout creates five independent target states: unhit or hit. |
| SHOOT-002 | Use a centered, virtual aim ray derived from the exact rendered aim orientation at the simulation tick of the shot. Evaluate the ray against the virtual target's scoring area. |
| SHOOT-003 | Hitting an unhit target changes it from black to white and emits visual/audio feedback. A repeated hit on an already cleared target does not clear another target. |
| SHOOT-004 | Every accepted shot consumes one of five attempts. A shot outside all valid scoring areas is a miss. |
| SHOOT-005 | Apply an adjustable 0.6-second virtual shot cooldown and clear readiness feedback. Inputs during cooldown are ignored, not queued. |
| SHOOT-006 | Standing aim has greater procedural instability than prone under equivalent fatigue. Use continuous motion rather than teleporting random jitter. |
| SHOOT-007 | Higher fatigue on range entry increases sight movement. Sway decreases as the athlete recovers while aiming, toward a nonzero posture-dependent baseline. |
| SHOOT-008 | After five accepted shots, compute the penalty from the number of unhit targets, record the bout exactly once and automatically exit the range. |
| SHOOT-009 | On range exit, return to the elevated skiing camera, release the pointer lock and restore skiing controls. The athlete resumes with the current energy and fatigue. |
| SHOOT-010 | Provide a configurable virtual aim-assist multiplier for difficulty/accessibility; normal difficulty uses the standard scoring dimensions. |

### 8.4 Game-only sway model

Use a sum of smooth periodic signals or seeded continuous noise for each aim axis. The result is a virtual camera/aim offset, not a real-world shooting model. Its amplitude depends on posture, current fatigue and the selected difficulty. Establish baseline sway in normalized screen/target coordinates during playtesting; standing should show a visibly larger amplitude than prone. Ensure mouse movement can compensate for the disturbance. Use the same aim state for visual presentation and scoring; no invisible random shot dispersion in the MVP.

The initial design goal is to create a trade-off: a rushed, fatigued attempt is harder than waiting briefly for the view to stabilize. Standing targets have a larger scoring area, but their greater movement should make the gameplay distinctly challenging. Do not assume greater sway automatically produces a harder bout; verify both postures empirically.

## 9. AI competitors

| ID | Requirement |
|---|---|
| AI-001 | Use the same route, movement, energy, fatigue, timing and penalty rules for AI athletes as for the player. |
| AI-002 | Give each AI a configurable pacing profile, skiing ability, shooting accuracy, shot cadence and willingness to recover before shooting. |
| AI-003 | AI selects effort based on terrain, remaining energy, race progress and upcoming range visits. |
| AI-004 | AI steers within trail boundaries, avoids nearby athletes and attempts to overtake slower competitors when space is available. |
| AI-005 | AI occupies real range lanes for simulated durations and uses five shot attempts with seeded, fatigue- and posture-dependent outcomes. |
| AI-006 | Never teleport AI to an improved ranking, ignore a shooting visit or apply hidden rubber-banding. |
| AI-007 | Provide Easy, Normal and Hard difficulty through transparent AI profiles and optional player aim assistance. |

AI does not need to render a first-person sight or perform mouse input. Its shooting outcomes are probabilistic simulations; its timing and target state changes must still go through the shared race/bout logic. Assign distinct but fictional names, bib numbers, outfit colors and performance characteristics. Allow athlete counts above eight if course and performance limits permit; test up to sixteen as a stretch target.

## 10. User experience and presentation

### 10.1 Main menu

Play, course selection, race format, difficulty, settings, controls and version. Only show implemented and validated courses/formats. Start the game after assets and configuration are ready. Display a meaningful error if WebGL 2 is unavailable or loading fails.

### 10.2 Skiing HUD

- Race clock, current lap and provisional rank.
- Current speed, energy and fatigue indicators.
- Minimap and nearby opponents.
- Cumulative shooting result and time penalty.
- Distance to next shooting visit or finish, derived from the active route.
- Compact live split/leaderboard panel without obstructing the ski trail.

### 10.3 Shooting HUD

Five target status indicators, shots remaining, prone/standing label, race time, accumulated penalties and a subtle stability/fatigue indication. Keep the central aperture view clear. After the fifth shot, show the bout result and added penalty during the exit transition.

### 10.4 Results

Show rank, athlete, skiing time, range time, elapsed time, each bout's hit count, total hits (out of 20 for the default format), time penalties and adjusted final time. Highlight the player. Provide restart, return to menu and local best-time comparison for the same course revision, race format and difficulty. Provisional results must be explicitly identified until the field is complete.

### 10.5 Sound and accessibility

Provide skiing glide and pole sounds, stadium ambience, virtual shot and target-hit feedback. Audio is optional and cannot be the only feedback. Use readable typography, high-contrast target state indicators, configurable volumes, mouse sensitivity, reduced-motion mode and rebindable skiing controls if feasible before MVP release. Menu actions must be keyboard accessible. Clearly describe the controls before the first race.

## 11. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-001 | Run without plugins in current desktop versions of Chrome, Edge, Firefox and Safari supporting WebGL 2; verify Pointer Lock behavior separately for each browser. |
| NFR-002 | Target 60 FPS at 1920×1080 with eight athletes on a representative integrated-GPU laptop; maintain playable performance at 30 FPS with reduced graphics quality. Record actual test hardware and results. |
| NFR-003 | Provide graphics quality presets controlling pixel ratio, shadow quality and scenery density; quality changes must not affect simulation outcomes. |
| NFR-004 | Handle window resize, device pixel ratio changes, lost focus, hidden tabs and WebGL context loss without silently corrupting a race. If recovery is unavailable, show a clear restart message. |
| NFR-005 | No backend, account, telemetry or network dependency during a race after assets are loaded. Persist only local settings and best times. Handle denied/corrupt storage gracefully. |
| NFR-006 | Validate all external configuration and show actionable errors instead of crashing. Include schema version and stable IDs. |
| NFR-007 | Dispose of replaced Three.js resources, event listeners and audio resources during restart or scene changes. No duplicate game loops. |
| NFR-008 | Load the first playable venue within a target of 5 seconds on a representative desktop with a warm cache; measure separately from first network download. |
| NFR-009 | Use legally reusable or original models, textures, fonts and sounds; record attribution and license obligations in `ASSETS.md`. |
| NFR-010 | Provide a debug overlay in development builds with FPS, simulation tick, current route, lap, speed, slope, energy, fatigue and seed. Disable by default in production. |

## 12. Test strategy and acceptance criteria

Unit tests shall exercise pure simulation functions, course validation, arc-length mapping, progress/gate transitions, timing, penalties, virtual target state, fatigue and seeded AI. Integration tests shall execute complete races without rendering. Playwright tests shall cover browser startup, menu interaction, skiing-to-shooting transitions, pause/resume, results and restart. Use a development/test-only deterministic input harness for full-race automation and a real-browser manual test for pointer lock and mouse feel where automation is restricted.

| ID | Acceptance scenario | Expected result |
|---|---|---|
| AC-001 | Run the application from a fresh clone using the documented commands. | Menu loads, version is displayed and a race can start. |
| AC-002 | Ski the configured trail at constant simulated speed. | Progress matches traveled arc length within the documented sampling tolerance; the athlete remains on the surface. |
| AC-003 | Compare equal-effort uphill, flat and downhill movement. | Uphill is slower than flat; downhill allows acceleration/coasting. |
| AC-004 | Hold maximum effort, then reduce effort. | Energy depletes, fatigue rises, and recovery occurs under configured conditions. |
| AC-005 | Complete the first four laps. | Shooting order is prone, standing, prone, standing; exactly four bouts occur. |
| AC-006 | Complete the fifth lap. | Athlete bypasses shooting and finishes; no fifth bout. |
| AC-007 | Enter an occupied range with no available lane. | Athlete queues, waits on the race clock and receives a lane once free. |
| AC-008 | Shoot five times with three unique targets cleared, including a duplicate hit. | Exactly five attempts; two unhit targets; 40 seconds added under the arcade rules. |
| AC-009 | Compare aim traces using identical difficulty and fatigue. | Standing sway is greater than prone; increased fatigue increases movement; recovery reduces it. |
| AC-010 | Enter and leave shooting mode. | Correct camera/input contexts; no capture click fires a shot; skiing resumes after the bout. |
| AC-011 | Pause while skiing or shooting; resume after 10 real-world seconds. | Race clock, fatigue, AI, cooldowns and position do not advance during pause. |
| AC-012 | Athlete A finishes in 300 s with 40 s penalty; B finishes in 320 s with no penalty. | B ranks ahead of A in final results. |
| AC-013 | Repeat the same seed and tick-indexed scripted inputs. | Race results and key simulation states match within the defined tolerance at different render frame rates. |
| AC-014 | Restart several races from skiing, shooting and results. | Clean timers, targets, lanes, inputs and one active simulation loop. |
| AC-015 | Load an invalid course or format. | Validation prevents race start and identifies invalid fields or route connections. |
| AC-016 | Play a complete default race against seven AI athletes. | All required gameplay is available; finished/DNF status and final rankings are correct. |
| AC-017 | Change graphics quality during a scripted race. | Visual load changes; timing and simulation outcomes do not. |
| AC-018 | Run the supported desktop browser smoke suite. | Game starts, renders, accepts inputs and completes transitions; limitations are documented. |

Manual playtesting must also assess skiing responsiveness, course readability, believable skating animation, overtaking, target visibility, standing/prone balance and default race duration. A technically correct game that feels frustrating or visually unclear is not ready for MVP release.

## 13. Implementation roadmap

Each row is a separately planned feature or feature group. Split groups into smaller branches where appropriate. Release numbers below are proposed milestone versions, not a substitute for feature branches. Every milestone must retain a working runnable application.

| Milestone | Feature / branch example | Deliverable and exit criterion |
|---|---|---|
| 0.1.0 | `feature/project-bootstrap` | TypeScript/Vite/Three.js scaffold, simple snow scene, game clock, menu, version, tests and CI. |
| 0.2.0 | `feature/parametric-course` | Validated JSON course, spline, arc-length movement, terrain and debug view. An athlete traverses the full course. |
| 0.3.0 | `feature/ski-controls` | Ski camera, player steering/effort, slope-dependent motion, braking and fatigue. One enjoyable ski lap. |
| 0.4.0 | `feature/race-state-machine` | Laps, gates, timing, range routing and temporary functional range interaction. A complete race flow works. |
| 0.5.0 | `feature/shooting-gameplay` | First-person view, mouse capture, targets, virtual sway, prone/standing, cooldown and penalties. A complete human race is playable. |
| 0.6.0 | `feature/ai-competitors` | Opponent movement, passing, pacing, lane allocation and shooting. Race against seven opponents. |
| 0.7.0 | `feature/race-presentation` | HUD, minimap, animation, winter venue, audio and final leaderboard. |
| 0.8.0 | `feature/settings-and-formats` | Difficulty, configuration presets, local best times, graphics/accessibility settings. |
| 0.9.0 | `feature/mvp-hardening` | Browser compatibility, performance optimization, tuning and acceptance tests. |
| 1.0.0 | Release | All mandatory MVP requirements accepted; clean deployment, documentation and known-issues list. |

The initial temporary range interaction must be explicit and playable (for example, a deterministic placeholder bout in development), and replaced by actual shooting before the first complete-game milestone. It must not be presented as the final shooting feature.

### 13.1 Recommended first vertical slice

Build the course and skier as primitive geometry first. Then complete a short ski lap, automatically transition to a first-person range, accept five virtual shots, apply the penalty and return to skiing. This vertical slice validates the most important design risk: whether the change between skiing and shooting feels natural and whether pacing influences both mechanics. Do not spend substantial effort on character models, crowds or scenery before validating the core loop.

## 14. Definition of done and developer commands

A feature is done when its plan is written, scope implemented, acceptance criteria satisfied, tests added or updated, documentation current, commits logical and all quality gates green. The relevant browser flow must work, and no existing core gameplay may regress.

The repository shall provide these commands (to be implemented during bootstrap):

```bash
npm ci                 # Install locked dependencies
npm run dev            # Start the local development server
npm run typecheck      # TypeScript checks
npm run lint           # Lint source
npm run test           # Unit/integration tests in non-watch mode
npm run test:e2e       # Playwright browser tests
npm run build          # Build static production assets
npm run preview        # Serve the production build locally
```

Document the Node version, browser support, asset setup and deployment procedure in `README.md`. CI shall install from the lockfile, run quality checks, build the production bundle and execute browser smoke tests. Configure deployment paths so the game works both at a domain root and under a configured static-hosting subpath.

## 15. Assumptions and future options

The specification selects an arcade-simulation balance, desktop controls, AI opposition, a shared 3D world, shortened race distance and added-time penalties. All numeric gameplay values are initial hypotheses until a prototype has been tested. The sample course is not validated geometry; a course compiler and a real venue asset are part of development. No engine prototype, performance benchmark or playable build has been produced as part of this specification.

Potential later extensions: official-length Individual racing, Sprint/Pursuit/Mass Start with physical penalty loops, more venues, weather and snow conditions, controller support, a course editor, asynchronous ghosts, online competition and richer athlete animation. Implement only after the MVP is stable.

## 16. References

Sporting references inform the competition structure; arcade decisions in this document take precedence for the default game format.

1. International Biathlon Union, [Rules Overview](https://www.biathlonworld.com/discover-biathlon/how-it-works/rules-overview).
2. International Biathlon Union, [Individual competition](https://www.biathlonworld.com/inside-ibu/sports-and-event/biathlon-individual).
3. Swedish Biathlon Federation, [World Cup editorial and biathlon facts](https://www.skidskytte.se/varldscup-i-ostersund/english/media/editorial).
4. Three.js, [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) and [PointerLockControls](https://threejs.org/docs/pages/PointerLockControls.html).
5. Three.js, [documentation](https://threejs.org/docs/).
6. [Vite](https://vite.dev/guide/), [Vitest](https://vitest.dev/), [Playwright](https://playwright.dev/).
7. [Semantic Versioning 2.0.0](https://semver.org/).
