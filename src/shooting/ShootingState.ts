export interface ShootingState {
  position: 'prone' | 'standing';
  targets: boolean[];
  shotsRemaining: number;
  aimX: number;
  aimY: number;
  cooldownSeconds: number;
  elapsedSeconds: number;
}

export function createShootingState(position: 'prone' | 'standing'): ShootingState {
  return { position, targets: [false, false, false, false, false], shotsRemaining: 5, aimX: 0, aimY: 0, cooldownSeconds: 0, elapsedSeconds: 0 };
}

export function updateSway(state: ShootingState, fatigue: number, mouseSensitivity: number, dt: number): void {
  state.elapsedSeconds += dt;
  state.cooldownSeconds = Math.max(0, state.cooldownSeconds - dt);
  const postureAmplitude = state.position === 'standing' ? 0.018 : 0.009;
  const amplitude = postureAmplitude * (0.45 + fatigue);
  state.aimX += Math.sin(state.elapsedSeconds * 1.7) * amplitude * dt;
  state.aimY += Math.cos(state.elapsedSeconds * 1.23) * amplitude * dt;
  state.aimX = Math.max(-0.45, Math.min(0.45, state.aimX));
  state.aimY = Math.max(-0.35, Math.min(0.35, state.aimY));
  void mouseSensitivity;
}

export function applyMouseAim(state: ShootingState, movementX: number, movementY: number, sensitivity: number, invertedY: boolean): void {
  state.aimX += movementX * sensitivity;
  state.aimY += movementY * sensitivity * (invertedY ? -1 : 1);
  state.aimX = Math.max(-0.45, Math.min(0.45, state.aimX));
  state.aimY = Math.max(-0.35, Math.min(0.35, state.aimY));
}

export function takeShot(state: ShootingState, hitIndex: number | null): boolean {
  if (state.shotsRemaining <= 0 || state.cooldownSeconds > 0) return false;
  state.shotsRemaining--;
  state.cooldownSeconds = 0.6;
  if (hitIndex !== null && hitIndex >= 0 && hitIndex < state.targets.length && !state.targets[hitIndex]) {
    state.targets[hitIndex] = true;
  }
  return true;
}
