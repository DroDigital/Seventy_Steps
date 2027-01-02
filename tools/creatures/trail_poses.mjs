/**
 * How a great body lies behind itself when it has turned. Its clips are played on the spot, but the lobes it lies on creep round after it (render/models/life/creep.ts), and what it
 * trails over the ground follows a second late (render/models/dragged.ts); and that is what there is of a colossus at the investigator's height. Azathoth's are two metres from where his
 * clip has them for as long. So the fit of its parts to its skin (body_fit.mjs) looks at it so as well, where what its clips made of it does not hold then (2027-01-02: for that second he
 * was stopped a metre and a half short of Azathoth).
 */

const TICK = 1 / 60;
const TURN = 0.3; // radians it turns...
const WITHIN = 20; // ...in so many frames...
const AFTER = [0, 12, 24, 40]; // ...and is looked at so many after
const STOOD = 60; // frames it has stood before
const HIS = 2.2; // metres: what is lower than this is at his height
const TRAILS = 0.8; // metres that its parts there are off its clip, in the mean: what trails less is fitted well enough by its clips
const SEED = 0.3;

/** Its poses after a turn to either side, in its own frame, as body_fit.mjs has them; none for a body that does not trail. `own`: its capsules; `player`, `chains`: its life and what hangs loose of it, each made anew. */
export function trailPoses({ model, own, player, chains, api }) {
  const { createScratch, boneMatrices, layCapsules } = api;
  const bones = model.bones.length;
  const scratch = createScratch(bones);
  const [mats, still] = [new Float32Array(bones * 12), new Float32Array(bones * 12)];
  const [laid, there] = [new Float32Array(own.part.length * 7), new Float32Array(own.part.length * 7)];
  const poses = [];
  let [off, many] = [0, 0];
  for (const side of [1, -1]) {
    const [turns, stands, loose] = [player(), player(), chains()]; // (one that turns, and one that stands by it)
    const last = STOOD + WITHIN + AFTER[AFTER.length - 1];
    let yaw = 0;
    for (let f = 0; f <= last; f++) {
      const turned = f >= STOOD && f < STOOD + WITHIN ? (side * TURN) / WITHIN : 0;
      yaw += turned;
      const told = {
        time: 1 + f * TICK, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, moved: { left: 0, ahead: 0 }, seed: SEED, stage: 0,
        quarry: { left: 0, up: 1.45, ahead: 2 + 0.7 * model.height },
      };
      const pose = turns.update({ ...told, turned });
      boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw, scale: 1 }, scratch, mats, 0, loose, TICK, told.time);
      const rests = stands.update({ ...told, turned: 0 });
      if (!AFTER.includes(f - STOOD - WITHIN)) continue;
      const at = { name: 'turned', frame: f, loop: false, lived: true, mats: turnedBack(mats, yaw), morph: Float32Array.from(pose.morph) };
      poses.push(at);
      boneMatrices(model, rests, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, still, 0);
      layCapsules(own, model, pose, at.mats, 1, laid);
      layCapsules(own, model, rests, still, 1, there);
      for (let o = 0; o < there.length; o += 7) {
        if (Math.min(there[o + 1], there[o + 4]) - there[o + 6] > HIS) continue;
        off += Math.hypot(laid[o] - there[o], laid[o + 2] - there[o + 2]);
        many++;
      }
    }
  }
  return off < TRAILS * many ? [] : poses;
}

/** The bones `mats` of a body that stands turned by `yaw`, as they are in its own frame. */
function turnedBack(mats, yaw) {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const out = Float32Array.from(mats);
  for (let o = 0; o < mats.length; o += 12) for (let k = 0; k < 4; k++) {
    out[o + k] = mats[o + k] * cos - mats[o + 8 + k] * sin;
    out[o + 8 + k] = mats[o + k] * sin + mats[o + 8 + k] * cos;
  }
  return out;
}
