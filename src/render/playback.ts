import { ShotResult } from '../engine/types';

export interface PlaybackOptions {
  speedMultiplier: number; // 0.6x to 2.0x
  reducedMotion: boolean;
  onFrame: (pointCount: number, currentLoss: number, currentSpeed: number) => void;
  onComplete: () => void;
}

export class TrajectoryPlayback {
  private rafId: number | null = null;
  private startTime: number = 0;
  private isCancelled: boolean = false;

  constructor(
    private readonly result: ShotResult,
    private readonly options: PlaybackOptions
  ) {}

  start(): void {
    const totalPoints = this.result.trail.length / 2;
    if (totalPoints <= 1 || this.options.reducedMotion) {
      // Instant complete for reduced motion
      const finalSpeed =
        this.result.speeds.length > 0
          ? this.result.speeds[this.result.speeds.length - 1]
          : this.result.finalSpeed;
      const finalLoss = this.result.losses.length > 0
        ? this.result.losses[this.result.losses.length - 1]
        : this.result.lossEV;
      this.options.onFrame(totalPoints, finalLoss, finalSpeed);
      this.options.onComplete();
      return;
    }

    // Pacing: target duration in milliseconds
    const baseDurationMs = Math.max(250, Math.min(1800, this.result.flightTime * 1000 * 0.9));
    const targetDurationMs = baseDurationMs / Math.max(0.2, this.options.speedMultiplier);

    this.startTime = performance.now();
    this.isCancelled = false;

    const step = (now: number) => {
      if (this.isCancelled) return;

      const elapsed = now - this.startTime;
      const progress = Math.min(1, elapsed / targetDurationMs);

      // Point index based on progress
      const pointIndex = Math.max(
        1,
        Math.min(totalPoints, Math.floor(progress * totalPoints))
      );

      const currentLoss =
        this.result.losses && pointIndex - 1 < this.result.losses.length
          ? this.result.losses[pointIndex - 1]
          : this.result.lossEV;
      const currentSpeed =
        this.result.speeds && pointIndex - 1 < this.result.speeds.length
          ? this.result.speeds[pointIndex - 1]
          : this.result.finalSpeed;

      this.options.onFrame(pointIndex, currentLoss, currentSpeed);

      if (progress < 1) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.options.onComplete();
      }
    };

    this.rafId = requestAnimationFrame(step);
  }

  cancel(): void {
    this.isCancelled = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
