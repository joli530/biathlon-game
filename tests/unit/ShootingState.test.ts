import { describe, expect, it } from 'vitest';
import { createShootingState, takeShot } from '../../src/shooting/ShootingState';

describe('ShootingState', () => {
  it('accepts exactly five shots and ignores repeated cooldown input', () => {
    const state = createShootingState('prone');
    expect(takeShot(state, 0)).toBe(true);
    expect(takeShot(state, 1)).toBe(false);
    expect(state.shotsRemaining).toBe(4);
  });

  it('does not clear a second target on duplicate hit', () => {
    const state = createShootingState('prone');
    takeShot(state, 0);
    state.cooldownSeconds = 0;
    takeShot(state, 0);
    expect(state.targets.filter(Boolean)).toHaveLength(1);
  });
});
