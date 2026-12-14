export type AiDifficulty = 'easy' | 'normal' | 'hard';

export interface AiProfile { skiingAbility: number; accuracy: number; shotCadence: number; recovery: number }

export function profileForDifficulty(difficulty: AiDifficulty, seedIndex: number): AiProfile {
  const easy = { skiingAbility: 0.82, accuracy: 0.68, shotCadence: 1.35, recovery: 0.6 };
  const normal = { skiingAbility: 0.92, accuracy: 0.78, shotCadence: 1.05, recovery: 0.75 };
  const hard = { skiingAbility: 1.0, accuracy: 0.88, shotCadence: 0.78, recovery: 0.9 };
  const base = difficulty === 'easy' ? easy : difficulty === 'hard' ? hard : normal;
  const variance = ((seedIndex * 37) % 11 - 5) * 0.008;
  return {
    skiingAbility: base.skiingAbility + variance,
    accuracy: base.accuracy + variance,
    shotCadence: base.shotCadence,
    recovery: base.recovery,
  };
}

export function seededAiHit(profile: AiProfile, athleteIndex: number, shotIndex: number, tickSeed: number): boolean {
  const noise = ((athleteIndex * 73856093 ^ shotIndex * 19349663 ^ tickSeed * 83492791) >>> 0) % 1000 / 1000;
  return noise < profile.accuracy;
}
