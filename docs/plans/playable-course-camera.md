# Fix plan: playable course, stable camera and M test shortcut

## Objective
Replace the tube-shaped ski route with a flat groomed trail, stabilize the third-person chase camera, and add an M-key development/testing shortcut to enter the next shooting bout.

## Scope
- Flat ribbon mesh built from left/right sampled trail boundaries.
- Stable horizontal tangent and camera target; no camera roll or spin.
- Robust arc-length end-frame handling.
- M key moves the player to the next shooting bout or finish on lap 5.
- Browser and unit smoke verification.

## Risks
- End-of-loop tangent could become zero or flip.
- Camera target can interpolate between discontinuous course points.
- Shortcut must not duplicate range entry or lap progression.

## Acceptance
- The route is visibly flat and readable, not a round tube.
- Holding steering or skiing around corners does not rotate/spin the camera.
- Pressing M during skiing immediately routes to range approach/shooting.
- Repeated M presses do not duplicate laps, lanes or bouts.
- Existing browser startup and unit/build gates stay green.
