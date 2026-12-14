import { describe, expect, it } from 'vitest';
import { profileForDifficulty, seededAiHit } from '../../src/ai/AthleteProfiles';

describe('AI profiles', () => {
  it('hard profile is more accurate than easy', () => {
    expect(profileForDifficulty('hard', 2).accuracy).toBeGreaterThan(profileForDifficulty('easy', 2).accuracy);
  });

  it('is deterministic for the same seed', () => {
    const profile = profileForDifficulty('normal', 3);
    expect(seededAiHit(profile, 3, 2, 41027)).toBe(seededAiHit(profile, 3, 2, 41027));
  });
});
