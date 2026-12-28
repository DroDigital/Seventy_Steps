/**
 * What a row's motion comes to in numbers, for holding one way of it against another (tools/motion_strips.mjs `--measure`): shares of the
 * body's height, degrees and frames, off its joints as they were drawn. What hangs loose (chains, cloth) is left out of the snaps.
 */

const BLADE = 311.8; // pixels a metre is high a metre before the game's lens, at its 360 lines (data/cameraModes.ts: 60 degrees)
const NOTHING = 0.06; // of its own size: a bone drawn in to less than this is seen by no one, however it turns
const STILL = 0.0006; // of the height a frame, in its own time: less than this and nothing is seen to move

const pct = (v, of) => (100 * v) / of;

/** Joint `b` of tick `t` from the place its body stands on, by the way that faces. */
function joint(t, b) {
  const [x, y, z] = [t.at[b * 3] - t.place.x, t.at[b * 3 + 1], t.at[b * 3 + 2] - t.place.z];
  const [s, c] = [Math.sin(t.place.yaw), Math.cos(t.place.yaw)];
  return [x * c - z * s, y, x * s + z * c];
}

function reach(ticks, b) {
  const [lo, hi] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (const t of ticks) {
    joint(t, b).forEach((v, i) => {
      lo[i] = Math.min(lo[i], v);
      hi[i] = Math.max(hi[i], v);
    });
  }
  return Math.hypot(...hi.map((v, i) => v - lo[i]));
}

/** How a joint turned from one tick to the next, as a vector of radians in the world. */
function spin(a, b, bone) {
  const o = bone * 4;
  const [ax, ay, az, aw] = [-a.turn[o], -a.turn[o + 1], -a.turn[o + 2], a.turn[o + 3]];
  const [bx, by, bz, bw] = b.turn.subarray(o, o + 4);
  const w = bw * aw - bx * ax - by * ay - bz * az;
  const v = [bw * ax + bx * aw + by * az - bz * ay, bw * ay - bx * az + by * aw + bz * ax, bw * az + bx * ay - by * ax + bz * aw];
  const s = Math.hypot(...v);
  const k = s > 1e-9 ? (2 * Math.atan2(s, Math.abs(w)) * Math.sign(w || 1)) / s : 2;
  return v.map((x) => x * k);
}

/** Whether bone `b`, or what bears it, is drawn in to nothing. */
function shrunk(model, size, b) {
  for (let at = b; at >= 0; at = model.bones[at].parent) if (Math.max(size[at * 3], size[at * 3 + 1], size[at * 3 + 2]) < NOTHING) return true;
  return false;
}

/** The numbers of `ticks`, the part of a row that is photographed. */
export function measured({ game, model, hover = 0 }, rig, ticks) {
  const H = model.height;
  const n = model.bones.length;
  const loose = new Set([...model.chains.flatMap((c) => [...c.bones]), ...model.drapes.flatMap((d) => d.columns.flat())]);
  const all = model.bones.map((_, b) => pct(reach(ticks, b), H));
  const slow = Math.sqrt(Math.max(0.15, H) / 1.8);
  let still = 0;
  let snap = { much: 0, bone: 0, at: 0 };
  let was = null;
  for (let k = 1; k < ticks.length; k++) {
    let gone = 0;
    let held = 0;
    const now = [];
    for (let b = 0; b < n; b++) {
      if (loose.has(b)) continue;
      const [p, q] = [joint(ticks[k - 1], b), joint(ticks[k], b)];
      gone += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      held++;
      now[b] = spin(ticks[k - 1], ticks[k], b);
      if (!was || shrunk(model, ticks[k].size, b)) continue;
      const much = (Math.hypot(...now[b].map((v, i) => v - was[b][i])) * 180) / Math.PI;
      if (much > snap.much) snap = { much, bone: b, at: ticks[k].f };
    }
    was = now;
    if ((gone / held / H) * slow < STILL) still++;
  }
  const cloth = new Set(model.drapes.flatMap((d) => d.columns.flat()));
  const under = { much: 0, bone: 0, at: 0 }; // the joint that goes furthest under the floor (one that rests under it, under where it rests)
  for (const t of ticks) {
    for (let b = 1; b < n; b++) {
      const deep = pct(Math.min(0, model.bones[b].at[1]) - (t.at[b * 3 + 1] - t.place.y + hover), H);
      if (deep > under.much && !cloth.has(b) && !shrunk(model, t.size, b)) Object.assign(under, { much: deep, bone: b, at: t.f });
    }
  }
  let slid = 0;
  for (const leg of rig.legs) { // a foot that is down, and goes over the ground
    const foot = ticks.map((t) => {
      const o = leg.point.bone;
      return [t.at[o * 3], t.at[o * 3 + 1], t.at[o * 3 + 2]];
    });
    const down = Math.min(...foot.map((p) => p[1])) + 0.02 * leg.length;
    for (let k = 1; k < foot.length; k++) if (foot[k][1] < down && foot[k - 1][1] < down) slid += Math.hypot(foot[k][0] - foot[k - 1][0], foot[k][2] - foot[k - 1][2]);
  }
  return {
    goes: all.reduce((a, b) => a + b, 0) / n, dead: pct(all.filter((v) => v < 0.5).length, n), hips: all[rig.hips], chest: all[rig.chest], head: all[rig.head],
    hands: rig.arms.map((a) => all[a.hand]), still: pct(still, ticks.length - 1), snap: { ...snap, bone: model.bones[snap.bone].name }, under: { ...under, bone: model.bones[under.bone].name }, slid: rig.legs.length ? slid / rig.legs.length : 0,
  };
}

/** A place in the world, off where its body stands, by the way that faces. */
function byBody({ place }, [x, y, z]) {
  const [s, c] = [Math.sin(place.yaw), Math.cos(place.yaw)];
  return [x * c - z * s, y, x * s + z * c];
}

/** How many ticks after a blow it is looked for in the place that was struck. */
export const soonOf = (model) => Math.round(12 * Math.sqrt(Math.max(1, model.height / 1.8)));

/**
 * How far a wound moved the body from where it would have been without it, as the investigator sees it (pixels of the game's 360 lines): the
 * very skin that was `struck` (`{ hurt, whole }`: where that is, tick by tick, in the world off its body's place, with the wound and without),
 * and the mean of all of it that is seen: what is drawn in to nothing (the old man who has not come yet) moves nothing.
 */
export function moved({ model, away }, hurt, whole, skin) {
  const scale = BLADE / (away + 3);
  let [struck, mean, late] = [0, 0, 0];
  const soon = soonOf(model);
  const seen = model.bones.map((_, b) => b).filter((b) => ![...hurt, ...whole].every((t) => shrunk(model, t.size, b)));
  hurt.forEach((t, k) => {
    const all = seen.reduce((sum, b) => {
      const [p, q] = [joint(t, b), joint(whole[k], b)];
      return sum + Math.hypot(p[0] - q[0], p[1] - q[1]) * scale; // (across and up: what comes toward him is hardly seen)
    }, 0) / seen.length;
    if (k <= soon) {
      const [p, q] = [byBody(t, skin.hurt[k]), byBody(whole[k], skin.whole[k])];
      struck = Math.max(struck, Math.hypot(p[0] - q[0], p[1] - q[1]) * scale);
      mean = Math.max(mean, all);
    }
    late = Math.max(late, all);
  });
  return { struck, mean, late };
}
