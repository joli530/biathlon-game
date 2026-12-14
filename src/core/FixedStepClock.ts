export const FIXED_STEP_SECONDS = 1 / 60;

export class FixedStepClock {
  private accumulator = 0;

  advance(frameSeconds: number, callback: (stepSeconds: number) => void): number {
    const safeFrameSeconds = Math.max(0, Math.min(frameSeconds, 0.25));
    this.accumulator += safeFrameSeconds;
    let steps = 0;
    while (this.accumulator >= FIXED_STEP_SECONDS) {
      callback(FIXED_STEP_SECONDS);
      this.accumulator -= FIXED_STEP_SECONDS;
      steps++;
    }
    return steps;
  }

  reset(): void {
    this.accumulator = 0;
  }
}
