import type { CompiledCourse } from '../course/CourseCompiler';
import type { Tuning } from '../config/tuningSchema';

export interface SkiInput { effort: number; brake: boolean; steer: number; boost: boolean }
export interface SkiState {
  segmentId: 'ski-loop'; distanceMeters: number; lateralOffsetMeters: number;
  speed: number; energy: number; fatigue: number;
}

export function createSkiState(tuning: Tuning): SkiState {
  return {
    segmentId: 'ski-loop', distanceMeters: 0, lateralOffsetMeters: 0,
    speed: 0, energy: tuning.startingEnergy, fatigue: tuning.startingFatigue,
  };
}

export function stepSkiState(course: CompiledCourse, tuning: Tuning, state: SkiState, input: SkiInput, dt: number): void {
  const frame = course.worldPosition(state.segmentId, state.distanceMeters, state.lateralOffsetMeters);
  const effort = input.boost && input.effort > 0.1 ? tuning.boostEffort : input.effort;
  const propulsion = effort * tuning.highEffortSpeed * 0.95;
  const slopeGravity = -frame.slope * 9.81;
  const rolling = tuning.rollingResistance;
  const drag = tuning.dragCoefficient * state.speed * state.speed;
  const braking = input.brake ? tuning.brakeAcceleration : 0;
  const curvatureLimit = Math.max(3.5, tuning.maximumDownhillSpeed - frame.curvature * tuning.curvatureSpeedFactor);
  const curvaturePenalty = state.speed > curvatureLimit ? tuning.brakeAcceleration * 0.7 : 0;
  const boundary = Math.abs(state.lateralOffsetMeters) > course.skiLoop.widthMeters * 0.43;
  const boundaryPenalty = boundary ? 3.2 : 0;
  let acceleration = propulsion - rolling - drag - braking - curvaturePenalty - boundaryPenalty - slopeGravity;
  if (frame.slope > 0.02) acceleration -= frame.slope * 8;
  if (frame.slope < -0.02) acceleration += Math.abs(frame.slope) * 7;
  if (effort > 0.75) state.energy = Math.max(0, state.energy - (input.boost ? tuning.energyBoostDrain : tuning.energyNormalDrain) * dt);
  else state.energy = Math.min(1, state.energy + tuning.energyNormalDrain * 0.45 * dt);
  const effortFatigue = effort > 0.7 ? tuning.fatigueBuildRate : -tuning.fatigueRecoveryRate;
  state.fatigue = Math.max(0, Math.min(1, state.fatigue + effortFatigue * dt));
  if (state.energy < 0.25) acceleration -= (0.25 - state.energy) * 8;
  state.speed = Math.max(0, Math.min(tuning.maximumDownhillSpeed, state.speed + acceleration * dt));
  state.distanceMeters += state.speed * dt;
  state.lateralOffsetMeters += input.steer * tuning.maximumLateralSpeed * dt;
  const limit = course.skiLoop.widthMeters / 2 - 0.35;
  state.lateralOffsetMeters = Math.max(-limit, Math.min(limit, state.lateralOffsetMeters));
}
