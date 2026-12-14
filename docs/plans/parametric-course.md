# Feature plan: Parametric course (0.2.0)

## Objective

Replace the 0.1.0 bootstrap scenery with one validated, data-driven Pine Valley course that a deterministic primitive athlete can traverse over real arc length.

## Scope

- Versioned Zod course schema and external Pine Valley course JSON.
- Course loader with field-level validation errors and no race start on invalid data.
- Closed Catmull-Rom ski loop, forward lap interval, range entry/exit and finish branches.
- Arc-length lookup, route frames, terrain-height model and ordered gate detection.
- Procedural groomed trail, terrain, stadium/range markers and deterministic scenery.
- Primitive athlete traversal and route debug overlay.
- Unit, integration and browser tests for distance, mapping, gates and startup.

## Explicitly excluded

- Player skiing controls, effort, fatigue, shooting and AI.
- Final character animation, full venue presentation and official race formats.
- Course editor or multiple validated venues.
- Temporary first-person range interaction.

## Affected modules

- `src/config/courseSchema.ts` — versioned runtime validation.
- `src/config/loadCourse.ts` — fetch, parse and validation entry point.
- `src/course/ArcLengthTable.ts` — cumulative distance lookup.
- `src/course/CourseCompiler.ts` — splines and compiled route segments.
- `src/course/RouteGraph.ts` — branches, gates and transitions.
- `src/course/Terrain.ts` — shared deterministic height model.
- `src/course/WorldMapper.ts` — route state to world transform mapping.
- `src/rendering/createCourseScene.ts` — course and primitive athlete rendering.
- `src/app/main.ts` — course loading and debug lifecycle integration.
- `public/courses/pine-valley.json` — one authoring asset.
- `tests/unit/` and `tests/integration/` — pure and complete course behavior.
- `tests/e2e/` — course startup and debug traversal smoke coverage.

## Implementation status

- Course schema and unit tests are implemented.
- Pine Valley, race format and tuning assets are present.
- Course compiler, skiing, race state, shooting, AI profiles and persistence modules are implemented.
- Browser startup smoke coverage passes.
- Remaining hardening work is tracked in `docs/plans/mvp-roadmap.md`.

## Approach

1. Create `docs/plans/parametric-course.md` on `feature/parametric-course` before source implementation.
2. Restore `.nvmrc` and verify the 0.1.0 baseline with the existing quality gates.
3. Define a versioned Zod schema for the illustrative course shape. Keep semantic validation separate from structural parsing.
4. Add a Pine Valley course JSON asset using authored control points and explicit lap, range and finish branch metadata.
5. Compile a `CatmullRomCurve3` loop and branches into fixed-spacing samples and cumulative arc-length tables.
6. Represent athlete state as `(segmentId, distanceMeters, lateralOffsetMeters)`. Route rendering may read that state but never calculate route, lap or gate progress.
7. Build terrain and groomed trail meshes from one shared height model and deterministic seed.
8. Advance a primitive athlete at 60 Hz using real traveled meters. Process ordered gate crossings and retain overshoot while changing segments.
9. Replace bootstrap ring/flat-ground placeholders only after compiler tests pass.
10. Add a route debug overlay and load-failure UI, then run all quality gates.

## Route and data contract

```text
CourseDefinition
  schemaVersion, id, name, seed, units, terrain,
  skiLoop.controlPoints/width/sampleSpacing/closed,
  stadium lap fractions, range origin/heading, lanes,
  target distance, entry/exit/finish control points

CompiledCourse
  segments[]: { id, kind, lengthMeters, samples[], gates[] }
  lapStartGate, lapEndGate, rangeEntryGate, rangeExitGate, finishGate
  terrainHeight(x, z), worldPosition(routeState), routeLookup(distance)

RouteState
  segmentId, distanceMeters, lateralOffsetMeters
```

The lap uses the forward arc from `lapStartFraction` to `lapEndFraction`, not the complete periodic spline. Connector endpoints snap to declared gates within a documented tolerance or fail validation.

## Validation rules

- Course schema version is supported and IDs are stable and non-empty.
- Ski loop has at least five finite 3D control points and a positive closed-loop length.
- Every branch has at least two finite control points.
- Terrain size, relief, route width and sample spacing are positive.
- Lap start fraction is at least zero, lap end fraction is at most one, and start is before end.
- Connector endpoints match their declared gate positions within the configured tolerance.
- Branches are ordered, reachable and cannot terminate at a disconnected route.
- Range lane spacing, lane count and target distance fit usable range width and clearances.
- Forward lap distance is measured and displayed; it should tune toward 400–500 m but is not a hard MVP rejection for this feature.
- Invalid JSON or fetch failure prevents start and presents the field path or connection error.

## Rendering and fixed-step boundaries

- Internal units are meters, seconds and radians; Three.js Y remains vertical.
- Each route sample contains position, tangent, lateral direction, surface normal, slope, curvature and usable width.
- The athlete is projected onto the groomed surface using the shared height model.
- The existing fixed-step clock advances simulation only. Rendering interpolates visual transforms after fixed ticks.
- Hidden, paused or unfocused states do not advance course state.
- Restart clears the course-movement state and clock accumulator and reuses the seed deterministically.

## Risks

- Three.js spline parameters may be mistaken for real distance; the implementation must always expose and test arc distance.
- Illustrative control points may create inaccessible, narrow or visually unclear sections.
- Fixed-step overshoot across short gates or segment boundaries could duplicate events.
- Terrain approximation could separate athlete, trail and surrounding mesh heights.
- The 400–500 m recommendation may require several geometry iterations.
- Course loading and WebGL failures must not leave an active partial game loop.

## Acceptance criteria

- AC-002: constant simulated speed matches traveled arc length within the documented sampling tolerance.
- AC-015: invalid course or format data prevents start and identifies the invalid field or route connection.
- A primitive athlete traverses the complete configured ski loop and remains on the shared groomed-surface height model.
- The athlete routes through range entry and exit branches and reaches the finish branch without duplicate lap or gate increments.
- Compiled loop and branch distances are shown in meters rather than nominal authored lengths.
- Restart recreates the same deterministic course and athlete state for the same seed.
- Existing menu, startup, lint, typecheck, unit test and production build behavior remain green.

## Planned tests

### Unit tests

- Zod accepted and rejected course fixtures.
- Invalid fractions, negative dimensions, unsupported schema versions and malformed points.
- Disconnected branches, connector mismatch and lane-clearance violations.
- Arc-length lookup and position/tangent round trips.
- Slope, normal and curvature calculations.
- World mapping with positive and negative lateral offsets.
- Deterministic scenery and course compilation from the same seed.
- Lap gate crossings, overspeed jumps and duplicate-gate prevention.

### Integration tests

- Fetch/validate and compile `public/courses/pine-valley.json`.
- Advance a primitive athlete through one complete lap at constant simulated speed.
- Verify lap → range entry → range exit → next lap → finish route handoffs.
- Verify the athlete remains within usable width and on the shared height model.

### Browser tests

- Preserve the existing startup and menu smoke test.
- Start a race and confirm the course scene, primitive athlete and debug route state render.
- Display a clear course-load error for an invalid test fixture.
- Pause or hide the document without silently advancing route state.

### Manual checks

- Inspect uphill, downhill, flat and curved sections for readability.
- Confirm there is no visible shortcut or inaccessible branch.
- Confirm compiled meters and range/start/finish positions are recognizable.

## Quality gates

Before merging, run:

```bash
npm ci
npm run typecheck
npm run lint
npm run test
npm run test:e2e
npm run build
npm run preview
```

The relevant browser flow must work, and no existing core gameplay may regress. A 0.2.0 merge requires a passing browser smoke test because course startup affects the core rendering loop.

## Branch and release workflow

- Base: latest `main`.
- Feature branch: `feature/parametric-course`.
- Commit the plan before course source implementation.
- Commit logical units separately: schema/data, compiler, terrain/rendering and tests.
- Merge only after review-equivalent validation and quality gates.
- Update `package.json`, `package-lock.json`, displayed version and `CHANGELOG.md` from `0.1.0` to `0.2.0`.
- Tag `v0.2.0` after final `main` verification.

## Definition of done

- The plan is present in the repository under `docs/plans/`.
- One validated course is loaded through external JSON.
- A primitive athlete can traverse the complete route using real arc length.
- Invalid data has actionable startup errors.
- Course tests and browser smoke tests pass.
- Architecture documentation is synchronized with the implementation decisions.

## Next implementation increment: course schema boundary

### Objective

Establish the versioned runtime-validation boundary before adding course loading, spline compilation or Three.js course rendering.

### Scope

- Restore `.nvmrc` with Node 24.
- Add `src/config/courseSchema.ts`.
- Add structural Zod validation for course metadata, terrain, ski-loop control points, stadium/range settings and branch control points.
- Add semantic validation for lap fraction ordering, finite coordinates, minimum control-point counts and positive dimensions.
- Infer the course TypeScript type from the Zod schema.
- Add `tests/unit/courseSchema.test.ts` with valid and malformed fixtures.

### Deferred

- External course fetch/loading.
- Pine Valley JSON asset.
- Arc-length lookup and spline compilation.
- Terrain meshes, rendering and primitive athlete traversal.
- Version bump and release metadata.

### Approach

1. Confirm the branch is clean and restore `.nvmrc`.
2. Export one unknown-input parser that rejects unsupported `schemaVersion` values.
3. Use Zod issue paths so invalid fields remain actionable.
4. Keep structural parsing and cross-field semantic checks readable and independently testable.
5. Reuse the inferred course type in later loader/compiler modules instead of duplicating interfaces.

### Risks

- Over-validation could reject geometry needed during later course tuning.
- Under-validation could allow disconnected or unusable routes.
- Semantic checks should be explicit enough to distinguish invalid fractions, dimensions and point arrays.

### Acceptance criteria

- A representative valid course fixture parses successfully.
- Unsupported schema versions are rejected.
- Missing fields, malformed 3D points, negative dimensions and invalid lap fractions are rejected.
- Errors preserve field paths such as `schemaVersion`, `skiLoop.controlPoints`, `stadium.lapStartFraction` and `terrain.reliefMeters`.
- Existing 0.1.0 menu and fixed-step behavior remain unchanged.

### Test plan

```bash
npm ci
npm run typecheck
npm run lint
npm run test -- courseSchema.test.ts
npm run build
```

Browser tests remain deferred until course startup and rendering are integrated.

## Next implementation increment: course loader and authored asset

### Objective

Expose one validated course asset to the application and prove that startup, fetch and parse failures are surfaced without rendering a partial race.

### Scope

- Add `public/courses/pine-valley.json` using the schema already implemented.
- Add `src/config/loadCourse.ts` with fetch, JSON parse and Zod validation.
- Convert Zod issues into concise field-path/error messages.
- Add a course-load result union containing either a `CourseDefinition` or structured error data.
- Add unit tests for valid JSON, invalid JSON, fetch failure and schema mismatch.
- Add an integration test that loads the real Pine Valley fixture through the loader.
- Keep loader use isolated from Three.js and the fixed-step loop.

### Deferred

- Arc-length sampling and Catmull-Rom compilation.
- Terrain and route meshes.
- Primitive athlete traversal.
- Course rendering or menu/start integration.

### Approach

1. Author `pine-valley.json` as a first valid fixture from the specification example.
2. Use `fetch()` with a clear base-relative course URL so static subpath hosting remains viable.
3. Return both a summary and issue paths rather than throwing only generic exceptions.
4. Parse JSON only after confirming an object response, then call `safeParseCourseDefinition`.
5. Unit-test fetch injection or a small fetch abstraction instead of network-dependent test behavior.
6. Integration-test the real public asset after Vite exposes it through its public directory.

### Risks

- Static-host subpaths can break absolute `/courses/...` URLs.
- Invalid JSON, HTTP 404 and Zod validation must remain distinguishable.
- Authoring the first geometry may later reveal schema fields that still need explicit route/gate metadata.
- Loader promises should not mutate menu or scene state; it should only return load results.

### Acceptance criteria

- Pine Valley JSON parses against `courseDefinitionSchema`.
- Successful loading returns the inferred `CourseDefinition` type.
- HTTP failures identify the requested course URL and status when available.
- Invalid JSON identifies parsing failure without exposing implementation internals.
- Schema failures list field paths and messages, including nested fields.
- The real asset can be loaded deterministically in Vitest.
- Existing bootstrap quality gates remain unchanged.

### Test plan

```bash
npm run test -- courseLoader.test.ts courseSchema.test.ts
npm run typecheck
npm run lint
npm run build
```

No browser test is required until loader results are connected to UI startup or rendering.
