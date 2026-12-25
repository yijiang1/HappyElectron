import { ShotResult } from '../engine/types';

export interface PlaybackOptions {
  speedMultiplier: number; // 0.6x to 2.0x
  reducedMotion: boolean;
  onFrame: (pointCount: number, currentSpeed: number) => void;
  onComplete: () => void;
}

/** Reveals a finished simulation at its own pace: samples are evenly spaced in time, so real speed changes show. */
export class TrajectoryPlayback {
  private rafId = 0;
  private done = false;

  constructor(
    private readonly result: ShotResult,
    private readonly options: PlaybackOptions
  ) {}

  start(): void {
    if (this.options.reducedMotion) {
      this.finish();
      return;
    }
    const { trail, speeds, flightTime } = this.result;
    const total = trail.length / 2;
    const durationMs = Math.max(500, Math.min(3400, flightTime * 800)) / this.options.speedMultiplier;
    let startTime: number | null = null;

    const step = (now: number) => {
      startTime ??= now;
      const progress = (now - startTime) / durationMs;
      if (progress >= 1) {
        this.finish();
        return;
      }
      const count = Math.max(1, Math.floor(progress * total));
      this.options.onFrame(count, speeds[count - 1]);
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  /** Jumps to the landing. Also how reduced motion shows the final trajectory straight away. */
  finish(): void {
    if (this.done) return;
    this.cancel();
    this.options.onFrame(this.result.trail.length / 2, this.result.finalSpeed);
    this.options.onComplete();
  }

  cancel(): void {
    this.done = true;
    cancelAnimationFrame(this.rafId);
  }
}
