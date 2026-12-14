import type { SkiState } from '../skiing/SkiMovement';

export type RacePhase = 'WAITING_FOR_START' | 'SKIING' | 'RANGE_APPROACH' | 'RANGE_WAIT' | 'SHOOTING' | 'RANGE_EXIT' | 'FINISHED';

export interface BoutResult { position: 'prone' | 'standing'; hits: number; misses: number; penaltySeconds: number }

export interface AthleteRaceState {
  id: string;
  name: string;
  bib: number;
  isPlayer: boolean;
  color: string;
  ski: SkiState;
  phase: RacePhase;
  lap: number;
  elapsedSeconds: number;
  skiingSeconds: number;
  rangeSeconds: number;
  penaltySeconds: number;
  lane: number;
  shotsRemaining: number;
  targets: boolean[];
  bouts: BoutResult[];
  rangeProgress: number;
  exitProgress: number;
  dnf: boolean;
}

export interface RaceFormatInput {
  laps: number;
  shootingBouts: Array<{ afterLap: number; position: 'prone' | 'standing' }>;
  penaltySecondsPerMiss: number;
  athleteCount: number;
  startIntervalSeconds: number;
  maxRaceSecondsPerAthlete: number;
}
