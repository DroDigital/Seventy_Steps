/**
 * A body played through a row as the game plays it (src/render/models/modelViews.ts `draw`): its player told sixty times a second what it
 * is in and how it went, its loose parts swung, a blow met by the part it lands on. Lengths are the model's own.
 */

const DT = 1 / 60;
const SEED = 0.3; // its own place in its breath and its small stirrings: the same each time
const EYES = 1.45; // metres over his feet: what it looks at on who it fights

/** Which of a part's volumes is struck, and how far along it: `share` of the way along them all, or, where none is said, the middle of the biggest (a breast, and not the collar bone). */
function struckAt(caps, share) {
  if (share !== null) {
    const along = Math.min(0.999, Math.max(0, share)) * caps.length;
    return [caps[Math.floor(along)], caps.length > 1 ? along % 1 : share];
  }
  const size = ([, ax, ay, az, bx, by, bz, r]) => (Math.hypot(bx - ax, by - ay, bz - az) + 1.33 * r) * r * r;
  return [caps.reduce((a, b) => (size(b) > size(a) ? b : a)), 0.5];
}

/** The blow that lands where `w` says (a part, how far along it, from which side), as the game's own reading of it. */
function landed(game, model, mats, place, w) {
  const [cap, t] = struckAt(model.parts[w.part].capsules, w.share);
  const [a, b] = [{}, {}];
  game.pointOn(mats, 0, cap[0], cap.slice(1, 4), a);
  game.pointOn(mats, 0, cap[0], cap.slice(4, 7), b);
  const [ax, az] = [Math.sin(w.from + place.yaw), Math.cos(w.from + place.yaw)]; // from the body to who strikes
  const near = [a.x + (b.x - a.x) * t + ax, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t + az]; // a metre off it, on his side
  const only = { ...model, parts: model.parts.map((p, i) => (i === w.part ? { ...p, capsules: [cap] } : p)) }; // (that volume, and not the collar bone beside it)
  const hit = game.partNear(only, mats, place.scale, ...near, (p) => p === w.part);
  const out = [near[0] - hit.nx, near[1] - hit.ny, near[2] - hit.nz];
  const far = Math.hypot(...out) || 1;
  const skin = out.map((v) => v / far);
  const level = Math.hypot(1, w.down);
  const blow = { kind: w.kind, points: [], dx: (az * w.across) / level, dy: w.down / level, dz: (-ax * w.across) / level, ax, az, heavy: w.heavy, cuts: true, kill: w.kill, weight: w.weight };
  return game.woundOf(model, place, blow, { ...hit, gap: w.whole ? Infinity : 0 }, [hit.nx + skin[0] * hit.r, hit.ny + skin[1] * hit.r, hit.nz + skin[2] * hit.r], skin);
}

/** How far off its bone's joint a wound is, as that bone is at rest. */
function offOf(scratch, place, { bone, at }) {
  const [s, c] = [Math.sin(place.yaw), Math.cos(place.yaw)];
  const j = bone * 3;
  const v = [place.x + at[0] * c + at[2] * s - scratch.wp[j], place.y + at[1] - scratch.wp[j + 1], place.z + at[2] * c - at[0] * s - scratch.wp[j + 2]];
  const [qx, qy, qz, qw] = scratch.wq.subarray(bone * 4, bone * 4 + 4);
  const [x, y, z] = [-qx, -qy, -qz];
  const t = [y * v[2] - z * v[1], z * v[0] - x * v[2], x * v[1] - y * v[0]];
  return [y * t[2] - z * t[1], z * t[0] - x * t[2], x * t[1] - y * t[0]].map((u, i) => v[i] + 2 * (qw * t[i] + u));
}

/** Plays `row` with the life `motion` (null: its clips alone). `kept`: the ticks whose whole pose is wanted. Answers every tick's joints and turns, and those poses. */
export function played(body, row, motion, kept = new Set()) {
  const { game, model } = body;
  const n = model.bones.length;
  const player = game.createModelPlayer(model, motion ? game.createLife(model, motion, model.height, SEED) : undefined);
  const chains = game.createChains(model, SEED, motion?.lies, motion?.trails);
  const scratch = game.createScratch(n);
  const mats = new Float32Array(n * 12);
  const place = { x: 0, y: body.hover, z: 0, yaw: 0, scale: 1 }; // (one that flies is drawn as high as it flies)
  const him = { x: 0, z: body.away };
  const ticks = [];
  const poses = new Map();
  let time = 1;
  let stage = row.stage ?? body.stage;
  let k = 0;
  for (const beat of row.beats) {
    for (let f = 0; f < beat.ticks; f++) {
      const { left = 0, ahead = 0, turn = 0 } = (typeof beat.go === 'function' ? beat.go(f) : beat.go) ?? {};
      const [sin, cos] = [Math.sin(place.yaw), Math.cos(place.yaw)];
      const [dx, dz] = [left * cos + ahead * sin, ahead * cos - left * sin];
      place.x += dx;
      place.z += dz;
      place.yaw += turn;
      if (typeof beat.go === 'object' && !turn) { // (as it walks at him he backs off as fast, and comes on as it backs off)
        him.x += dx;
        him.z += dz;
      }
      if (beat.stage !== undefined) stage = beat.stage;
      if (f === 0 && beat.act) player.act(beat.act, time, stage);
      if (f === 0 && beat.wound) player.hurt(beat.wound.side, time);
      const [hx, hz] = [him.x - place.x, him.z - place.z];
      const [s, c] = [Math.sin(place.yaw), Math.cos(place.yaw)];
      const pose = player.update({
        time, dt: DT, kind: beat.kind ?? 'carried', move: beat.move ?? null, frame: beat.move ? (beat.from ?? 0) + f : 0, frames: beat.move ? beat.frames ?? beat.ticks : 1, window: beat.window, cast: beat.cast ?? null,
        travelled: Math.hypot(dx, dz), moved: { left, ahead }, turned: turn, seed: SEED, voice: beat.voice?.(f) ?? 0, stage,
        quarry: { left: hx * c - hz * s, up: EYES - place.y, ahead: hx * s + hz * c },
      });
      game.boneMatrices(model, pose, place, scratch, mats, 0, chains, DT, time);
      let struck;
      if (f === 0 && beat.wound) {
        const wound = landed(game, model, mats, place, beat.wound);
        struck = { bone: wound.bone, off: offOf(scratch, place, wound) };
        player.wound?.(wound);
        if (player.wound) game.knockLoose(model, chains, place, wound);
      }
      ticks.push({ struck, at: scratch.wp.slice(), turn: scratch.wq.slice(), size: scratch.ws.slice(), place: { ...place }, him: { ...him }, beat, f, clip: player.state.act?.clip ?? player.state.clip });
      if (kept.has(k)) {
        const texels = new Float32Array(n * 16);
        game.skinTexels(model, scratch, place, texels, 0);
        poses.set(k, { texels, morph: pose.morph.slice() });
      }
      time += DT;
      k++;
    }
  }
  return { ticks, poses };
}
