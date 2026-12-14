import type { CompiledCourse } from '../course/CourseCompiler';
import type { Tuning } from '../config/tuningSchema';
import { createSkiState } from '../skiing/SkiMovement';
import type { AthleteRaceState, RaceFormatInput } from './RaceTypes';

const names = ['Erik Lind', 'Nora Berg', 'Luca Steiner', 'Mia Kovacs', 'Oscar Dahl', 'Aya Sato', 'Felix Moreau', 'Liv Holm'];
const colors = ['#e74c3c', '#3498db', '#f1c40f', '#9b59b6', '#2ecc71', '#e67e22', '#1abc9c', '#ecf0f1'];

export function createAthletes(format: RaceFormatInput, tuning: Tuning): AthleteRaceState[] {
  return Array.from({ length: format.athleteCount }, (_, i) => ({
    id: i === 0 ? 'player' : `ai-${i}`,
    name: i === 0 ? 'Player' : names[i % names.length],
    bib: i + 1,
    isPlayer: i === 0,
    color: colors[i % colors.length],
    ski: createSkiState(tuning),
    phase: 'WAITING_FOR_START',
    lap: 1,
    elapsedSeconds: 0,
    skiingSeconds: 0,
    rangeSeconds: 0,
    penaltySeconds: 0,
    lane: i,
    shotsRemaining: 5,
    targets: [false, false, false, false, false],
    bouts: [],
    rangeProgress: 0,
    exitProgress: 0,
    dnf: false,
  }));
}

export function startRace(athletes: AthleteRaceState[]): void {
  athletes.forEach((athlete) => { athlete.phase = 'SKIING'; athlete.elapsedSeconds = 0; });
}

export function resetAthleteRange(athlete: AthleteRaceState): void {
  athlete.shotsRemaining = 5;
  athlete.targets = [false, false, false, false, false];
  athlete.rangeProgress = 0;
  athlete.exitProgress = 0;
}

export function enterRange(athlete: AthleteRaceState, lane: number): void {
  athlete.lane = lane;
  athlete.phase = 'RANGE_APPROACH';
  athlete.rangeProgress = 0;
  resetAthleteRange(athlete);
}

export function completeBout(athlete: AthleteRaceState, format: RaceFormatInput, position: 'prone' | 'standing'): void {
  const hits = athlete.targets.filter(Boolean).length;
  const misses = athlete.targets.length - hits;
  const penaltySeconds = misses * format.penaltySecondsPerMiss;
  athlete.bouts.push({ position, hits, misses, penaltySeconds });
  athlete.penaltySeconds += penaltySeconds;
  athlete.phase = 'RANGE_EXIT';
  athlete.exitProgress = 0;
}

export function rankAthletes(athletes: AthleteRaceState[]): AthleteRaceState[] {
  return [...athletes].sort((a, b) => {
    if (a.dnf !== b.dnf) return a.dnf ? 1 : -1;
    if (a.dnf) return a.id.localeCompare(b.id);
    if (a.phase !== 'FINISHED' && b.phase === 'FINISHED') return 1;
    if (b.phase !== 'FINISHED' && a.phase === 'FINISHED') return -1;
    const aTime = a.elapsedSeconds + a.penaltySeconds;
    const bTime = b.elapsedSeconds + b.penaltySeconds;
    return aTime - bTime;
  });
}

export function activeLapProgress(course: CompiledCourse, athlete: AthleteRaceState): number {
  return course.skiLoop.table.length > 0 ? athlete.ski.distanceMeters / course.skiLoop.table.length : 0;
}
