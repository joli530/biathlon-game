import { describe, expect, it } from 'vitest';
import { FixedStepClock, FIXED_STEP_SECONDS } from '../../src/core/FixedStepClock';

describe('FixedStepClock', () => {
  it('runs fixed 60 Hz steps and preserves the remainder', () => {
    const clock = new FixedStepClock();
    let simulated = 0;
    const steps = clock.advance(0.1, (dt) => { simulated += dt; });
    expect(steps).toBe(6);
    expect(simulated).toBeCloseTo(FIXED_STEP_SECONDS * 6, 8);
  });

  it('clamps large frame gaps', () => {
    const clock = new FixedStepClock();
    let steps = 0;
    clock.advance(10, () => { steps++; });
    expect(steps).toBe(15);
  });

  it('reset removes accumulated time', () => {
    const clock = new FixedStepClock();
    clock.advance(0.01, () => undefined);
    clock.reset();
    expect(clock.advance(0.005, () => undefined)).toBe(0);
  });
});
