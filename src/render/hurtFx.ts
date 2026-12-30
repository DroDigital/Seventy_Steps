/**
 * How a blow taken reads, without making the investigator blink (render only): the screen's edge
 * darkens toward red on the side the blow came from (the post pass's uHurt), and the camera jolts (a blow with a place on
 * him pushes it as well, by that place: struckView.ts).
 * Near death (round 14; round 23) the edge stays a dark red that swells with each stroke of the heart the
 * audio plays, and the picture loses some of its colour (the post pass's uFaint): felt, not flashed.
 * The health bar's draining chip is the HUD's half (hud.ts). A petrifying gaze is its own (render/stoneGaze.ts). Round 80 (render/tide.ts):
 * struck down, the colour runs out of the picture and its corners close in; rising from an Elder Sign the corners open and the light
 * swells for a breath.
 */

import * as THREE from 'three';
import { STRUCK_VIEW } from '../data/struckTuning';
import { FALL, HURT } from '../data/tuning';
import { LIGHTING } from '../data/fxTuning';
import { TIDE } from '../data/uiMood';
import type { Game } from '../systems/components';
import { fallDark } from '../systems/falls';
import type { PostPass } from './postPass';
import { FEEL, HEART } from './feel';
import { createTide } from './tide';

export interface HurtFx {
  /** Sets the post pass's wound and jolts the camera; `time` is render seconds. */
  update(post: PostPass, camera: THREE.Camera, time: number): void;
}

export function createHurtFx(g: Game): HurtFx {
  let strength = 0;
  let at = -Infinity;
  const dir = new THREE.Vector2(0, -1);
  let pending = false;
  const tide = createTide(g);
  let breathing = false;
  let jolt: number = 1; // what of the jolt is shaken: a blow that has a place on him pushes the lens instead
  g.events.on('Hit', (e) => {
    if (e.target !== g.player.id || e.damage <= 0 || e.outcome === 'blocked' || e.outcome === 'dodged') return;
    const max = g.ecs.c.health.get(g.player.id)?.max ?? 100;
    const k = Math.min(1, e.damage / (max / 3));
    strength = Math.max(strength * 0.5, (HURT.strength[0] + (HURT.strength[1] - HURT.strength[0]) * k) * (e.lingering ? 0.5 : 1));
    const me = g.ecs.c.transform.get(g.player.id)?.pos;
    const from = g.ecs.c.transform.get(e.attacker)?.pos;
    if (me && from) {
      const [dx, dz] = [from.x - me.x, from.z - me.z];
      const yaw = g.camera.yaw;
      const x = dx * -Math.cos(yaw) + dz * Math.sin(yaw); // along the camera's right
      const y = dx * Math.sin(yaw) + dz * Math.cos(yaw); // along its forward: the top of the screen
      if (Math.hypot(x, y) > 1e-3) dir.set(x, y).normalize();
    }
    jolt = e.lingering ? 1 : STRUCK_VIEW.jitter;
    pending = true;
  });
  return {
    update(post, camera, time) {
      if (pending) [at, pending] = [time, false];
      const fade = Math.max(0, 1 - (time - at) / HURT.seconds);
      const k = strength * fade * fade;
      post.uniforms.uHurt.value.set(k, dir.x, dir.y, 0);
      const need = HEART.need; // near death, the heart (feel.ts): red about the edge, and the colour draining
      post.uniforms.uFaint.value.set(need * HURT.lowBase + HEART.swell * HURT.lowPulse * (0.35 + 0.65 * need), need * HURT.lowDrain);
      post.uniforms.uFade.value = FALL.shade * fallDark(g.player.falling); // over an edge: the picture closes in, but not to black: it comes apart meanwhile (systems/falls.ts, ui/journeys.ts)
      const { drain, breath } = tide.update(); // round 80: struck down, the colour drains and the corners close; risen from the stone, a breath out
      if (drain > 0) {
        const faint = post.uniforms.uFaint.value as THREE.Vector2;
        faint.y = Math.max(faint.y, TIDE.grey * drain);
        post.uniforms.uFade.value = Math.max(post.uniforms.uFade.value as number, TIDE.close * drain);
      }
      if (breath > 0 || breathing) { // written from the constants, never read back, so it cannot compound
        post.uniforms.uVig.value = LIGHTING.vignette * (1 - TIDE.breath.vig * breath);
        (post.uniforms.uBloom.value as THREE.Vector4).x = LIGHTING.bloom.strength * (1 + TIDE.breath.bloom * breath);
        breathing = breath > 0;
      }
      if (k > 0.01) {
        const j = HURT.shake * k * jolt * FEEL.shake;
        camera.position.x += (Math.random() - 0.5) * j;
        camera.position.y += (Math.random() - 0.5) * j;
        camera.position.z += (Math.random() - 0.5) * j;
      }
    },
  };
}
