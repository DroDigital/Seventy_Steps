/** Binaural direct sound for the nearest lights. The game still owns attenuation,
 * occlusion, reverb, fades and the ambience bus. Keep the existing stereo mix
 * while the decoder loads and when the frame safety switch drops convolution. */
import type { Source } from 'resonance-audio';
import type { V3 } from '../../core/geom';

export function lightDirection(at: V3, ear: V3, right: V3): V3 {
  const x = at.x - ear.x, y = at.y - ear.y, z = at.z - ear.z;
  const length = Math.hypot(x, y, z);
  if (length < 0.001) return { x: 0, y: 0, z: -1 };
  // The decoder faces -Z. Express the light in the listener's yaw frame.
  return { x: (x * right.x + z * right.z) / length, y: y / length, z: (z * right.x - x * right.z) / length };
}

export interface SpatialVoice {
  level: GainNode;
  spatial?: Source;
}

export function spatialHearth(ctx: AudioContext, bed: AudioNode, voices: SpatialVoice[], stereo: GainNode) {
  let started = false;
  let active = false;
  let mix: GainNode | undefined;
  let disconnectAt = Infinity;
  async function load() {
    try {
      const { ResonanceAudio } = await import('resonance-audio');
      const room = new ResonanceAudio(ctx, { ambisonicOrder: 1 });
      const bus = ctx.createGain();
      bus.gain.value = 0;
      const sources = voices.map(() => room.createSource({ rolloff: 'none' }));
      room.output.connect(bus);
      voices.forEach((v, i) => {
        v.spatial = sources[i];
        v.level.connect(v.spatial.input);
      });
      mix = bus;
    } catch (err) {
      console.warn('Using stereo for nearby lights', err);
    }
  }

  return (enabled: boolean) => {
    if (enabled && !started && typeof window !== 'undefined') {
      started = true;
      void load();
    }
    if (!mix) return;
    if (!enabled && ctx.currentTime >= disconnectAt) {
      // After the fade, disconnect the output so the decoder stops pulling audio.
      mix.disconnect();
      disconnectAt = Infinity;
    }
    if (active === enabled) return;
    if (enabled) {
      if (disconnectAt === Infinity) mix.connect(bed);
      disconnectAt = Infinity;
    } else {
      disconnectAt = ctx.currentTime + 1.2;
    }
    active = enabled;
    // Leave a direct component for speaker playback and the decoder's initial warm-up.
    stereo.gain.setTargetAtTime(active ? 0.35 : 1, ctx.currentTime, 0.18);
    mix.gain.setTargetAtTime(active ? 0.65 : 0, ctx.currentTime, 0.18);
  };
}
