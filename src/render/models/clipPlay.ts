/**
 * One body going from clip to clip (2026-12-31, the small lives: lifeBodies.ts): a loop goes on at its own pace, a move is played through, and the
 * body eases out of the pose it was last drawn in into the first of the next, so that no change is a jump however soon it comes. No Three.js.
 */

import { SIM } from '../../data/tuning';
import type { CreatureModel, ModelClip } from './modelFormat';
import { copyPose, createPose, mixPose, sampleClip, type Pose } from './modelPose';

export class ClipPlay {
  clip: ModelClip | undefined;
  frame = 0;
  private readonly from: Pose; // as it was last drawn...
  private readonly now: Pose;
  private blend = 1; // ...and how far it is out of that (1: all the way)
  private over = 0.2; // seconds
  private was = 0; // the frame it stood at before the last step

  constructor(private readonly model: CreatureModel) {
    [this.from, this.now] = [createPose(model.bones.length), createPose(model.bones.length)];
  }

  get name(): string {
    return this.clip?.name ?? '';
  }

  /** Whether a move has been played to its end. */
  get done(): boolean {
    return !this.clip || (!this.clip.loop && this.frame >= this.clip.frames);
  }

  has(name: string): boolean {
    return this.model.clips.has(name);
  }

  clipOf(name: string): ModelClip | undefined {
    return this.model.clips.get(name);
  }

  /** Begins again, in whatever it plays next: it was out of sight. */
  clear(): void {
    this.clip = undefined;
  }

  /** Goes over to clip `name`, from `frame` of it, in `over` seconds; nothing if it plays that already. */
  play(name: string, over = 0.2, frame = 0): void {
    const clip = this.model.clips.get(name);
    if (!clip || clip === this.clip) return;
    this.blend = this.clip ? 0 : 1;
    this.over = Math.max(1e-3, over);
    copyPose(this.now, this.from);
    [this.clip, this.frame] = [clip, frame % (clip.frames + 1)];
  }

  /** Whether the last step has gone past one of its clip's marks called `mark`. */
  passed(mark: string): boolean {
    const at = this.clip?.markers[mark];
    if (!at) return false;
    return this.was <= this.frame ? at.some((f) => f > this.was && f <= this.frame) : at.some((f) => f > this.was || f <= this.frame); // (round the loop's end)
  }

  /** The pose `dt` seconds on, the clip going at `rate` times its pace, into `out`. */
  step(dt: number, rate: number, out: Pose): void {
    if (!this.clip) return;
    this.was = this.frame;
    this.frame += dt * SIM.hz * rate;
    this.frame = this.clip.loop ? ((this.frame % this.clip.frames) + this.clip.frames) % this.clip.frames : Math.max(0, Math.min(this.clip.frames, this.frame));
    this.blend = Math.min(1, this.blend + dt / this.over);
    sampleClip(this.clip, this.frame, this.now);
    if (this.blend < 1) mixPose(this.from, this.now, this.blend * this.blend * (3 - 2 * this.blend), this.now);
    copyPose(this.now, out);
  }
}
