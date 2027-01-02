/**
 * A second exposure of the place (2027-01-02; docs/AFFLICTION_LOOKS.md): what delirium does to the investigator's picture. *From Beyond* has the unseen world "superimposed upon the usual terrestrial scene much
 * as a cinema view"; *The Shunned House* "disordered pictures superimposed one upon another; an arrangement in which the essentials of time as well as of space seemed dissolved and mixed"; and the double
 * exposures of 1921 stood their ghosts behind what was near. So it is no blur of the picture: it is the place as it was a third of a second ago, a little aside and leaning the other way, hidden by what stands
 * before it. The pictures it is made of are kept only while it is seen. Render only.
 */

import * as THREE from 'three';
import { SECOND_SIGHT as S } from '../data/ailPicture';
import type { FxParams } from './fx';
import type { PostPass } from './postPass';
import { fullScreen } from './fullScreen';
import { KEEP_FRAG, SECOND_FRAG } from './shaders/secondSight';

const KEPT = Math.ceil(S.ago / S.every) + 2;

/** How far aside it stands `time` seconds on: it parts and closes, never to the same beat, and flies off as delirium takes hold. */
export function asideAt(time: number, surge: number): [x: number, y: number] {
  const wave = 0.5 + 0.5 * Math.sin(time * S.hz * Math.PI * 2);
  const other = Math.sin(time * S.hz * 3.9 + 1.3);
  return [S.aside[0] + (S.aside[1] - S.aside[0]) * wave + S.flies * surge, 0.004 * other + 0.012 * surge];
}

export interface SecondSight {
  readonly scenes: readonly THREE.Scene[];
  /** Whether there is any of it this frame. */
  readonly shown: boolean;
  update(fx: Pick<FxParams, 'second' | 'apart'>, time: number): void;
  /** After the post pass has drawn `picture`, which it is laid on; the picture's alpha stays. */
  draw(renderer: THREE.WebGLRenderer, picture: THREE.WebGLRenderTarget): void;
  setSize(w: number, h: number): void;
}

export function createSecondSight(post: PostPass, depth: THREE.DepthTexture | null, width: number, height: number): SecondSight {
  const u = post.uniforms;
  const keep = fullScreen(KEEP_FRAG, { tPicture: { value: null }, tDepth: { value: depth }, uProjInv: u.uProjInv, uRes: u.uRes });
  const aside = { value: new THREE.Vector4() };
  const between = { value: 0 };
  const [then, since] = [{ value: null as THREE.Texture | null }, { value: null as THREE.Texture | null }];
  const second = fullScreen(SECOND_FRAG, { tThen: then, tSince: since, uBetween: between, tDepth: { value: depth }, uProjInv: u.uProjInv, uRes: u.uRes, uAside: aside, uDark: u.uFade }, {
    transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  let kept: { target: THREE.WebGLRenderTarget; at: number }[] = [];
  let [w, h, now, amount, newest] = [width, height, 0, 0, 0];
  const make = (): void => {
    kept = Array.from({ length: KEPT }, () => ({ target: new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false }), at: -Infinity }));
  };
  const camera = new THREE.Camera();
  return {
    scenes: [keep, second],
    get shown() {
      return amount > 0.004;
    },
    update(fx, time) {
      if (Math.abs(time - now) > 1) for (const k of kept) k.at = -Infinity; // (of somewhere else)
      now = time;
      amount = fx.second;
      const [x, y] = asideAt(time, fx.apart);
      aside.value.set(x, y, -S.leans * amount, amount);
    },
    draw(renderer, picture) {
      if (amount <= 0.004) return;
      if (!kept.length) make();
      const age = now - kept[newest]!.at;
      if (age >= S.every || age < 0) {
        const first = age > 1;
        newest = (newest + 1) % KEPT;
        for (const [i, k] of kept.entries()) { // (at the first, all of them: nothing of before is known)
          if (i !== newest && !first) continue;
          (keep.userData.uniforms as { tPicture: THREE.IUniform }).tPicture.value = picture.texture;
          renderer.setRenderTarget(k.target);
          renderer.render(keep, camera);
          k.at = i === newest ? now : now - 9;
        }
      }
      const want = now - S.ago;
      let [before, after] = [kept[newest]!, kept[newest]!];
      for (const k of kept) {
        if (k.at <= want && (before.at > want || k.at > before.at)) before = k;
        if (k.at >= want && k.at < after.at) after = k;
      }
      then.value = before.target.texture;
      since.value = after.target.texture;
      between.value = after.at > before.at ? Math.min(1, Math.max(0, (want - before.at) / (after.at - before.at))) : 0;
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(picture);
      renderer.render(second, camera);
      renderer.autoClear = clear;
    },
    setSize(a, b) {
      [w, h] = [a, b];
      for (const k of kept) (k.target.setSize(a, b), (k.at = -Infinity));
    },
  };
}
