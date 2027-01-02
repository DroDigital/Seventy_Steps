/**
 * A body played through a row as the game plays it (src/render/models/modelViews.ts `draw`): its player told sixty times a second what it
 * is in and how it went, its loose parts swung, a blow met by the part it lands on. Lengths are the model's own.
 */

const DT = 1 / 60;
const SEED = 0.3; // its own place in its breath and its small stirrings: the same each time
const ROUND = 2.6; // radians off its facing: no one it turns to is further round it than this
const EYES = 1.45; // metres over his feet: what it looks at on who it fights

/** He runs `metres` on round it, to its left; and how far it comes round after him, `most` radians at a time. */
function runsRound(him, place, metres, most) {
  const [x, z] = [him.x - place.x, him.z - place.z];
  const far = Math.hypot(x, z);
  const at = Math.atan2(x, z) + metres / far;
  him.x = place.x + far * Math.sin(at);
  him.z = place.z + far * Math.cos(at);
  const off = Math.atan2(Math.sin(at - place.yaw), Math.cos(at - place.yaw));
  return Math.min(most, Math.max(-most, off));
}

/** He is gone round it, to where it turns: as far off its facing as it has yet to come (`left`, radians), and no further than behind its shoulder. */
function gone(him, place, left) {
  const far = Math.hypot(him.x - place.x, him.z - place.z);
  const at = place.yaw + Math.min(ROUND, Math.max(-ROUND, left));
  him.x = place.x + far * Math.sin(at);
  him.z = place.z + far * Math.cos(at);
}

/** How far it has yet to come round where it stands, radians, `f` ticks into beat `b` of a row. */
function yet(beats, b, f) {
  let left = 0;
  for (let i = b; beats[i] && !beats[i].jumps && !beats[i].go?.left && beats[i].go?.turn; i++) left += beats[i].go.turn * (beats[i].ticks - (i === b ? f : 0));
  return left;
}

/** It is gone from where it stood, and there again on another side of him, facing him: how far that has turned it. */
function putElsewhere(him, place, { round, off }) {
  const at = Math.atan2(place.x - him.x, place.z - him.z) + round;
  [place.x, place.z] = [him.x + off * Math.sin(at), him.z + off * Math.cos(at)];
  const turn = at + Math.PI - place.yaw;
  return Math.atan2(Math.sin(turn), Math.cos(turn));
}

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

/** Plays `row` with the life `motion` (null: its clips alone). `kept`: the ticks whose whole pose is wanted. Answers every tick's joints and turns, and those poses; of the tick a blow lands in, the place on the skin that was `struck`, as the body has it. */
export function played(body, row, motion, kept = new Set()) {
  const { game, model } = body;
  const n = model.bones.length;
  const player = game.createModelPlayer(model, motion ? game.createLife(model, motion, model.height, SEED) : undefined);
  const chains = game.createChains(model, SEED, motion?.lies, motion?.trails, motion?.bends ?? []);
  const scratch = game.createScratch(n);
  const mats = new Float32Array(n * 12);
  const place = { x: 0, y: body.hover, z: 0, yaw: 0, scale: 1 }; // (one that flies is drawn as high as it flies)
  const him = { x: 0, z: body.away };
  const ticks = [];
  const poses = new Map();
  let faced = 0; // the way it was put down where it is
  let time = 1;
  let voice = 0; // how loud it is in the picture: that comes and goes as render/bossPresence.ts has it, and not in one tick
  let stage = row.stage ?? body.stage;
  let k = 0;
  for (const [b, beat] of row.beats.entries()) {
    for (let f = 0; f < beat.ticks; f++) {
      const { left = 0, ahead = 0, turn: asked = 0 } = (typeof beat.go === 'function' ? beat.go(f) : beat.go) ?? {};
      const jumps = beat.jumps?.at === f;
      if (yet(row.beats, b, f)) gone(him, place, yet(row.beats, b, f)); // (it turns where it stands because he is elsewhere: it comes round to him, and not away from him)
      const turn = jumps ? putElsewhere(him, place, beat.jumps) : beat.runs ? runsRound(him, place, beat.runs, beat.follows(f)) : asked;
      const [sin, cos] = [Math.sin(place.yaw), Math.cos(place.yaw)];
      const [dx, dz] = [left * cos + ahead * sin, ahead * cos - left * sin];
      place.x += dx;
      place.z += dz;
      place.yaw += turn;
      if (jumps) faced = place.yaw;
      if (jumps) chains.live = chains.drape.live = false;
      if (typeof beat.go === 'object' && !turn) { // (as it walks at him he backs off as fast, and comes on as it backs off)
        him.x += dx;
        him.z += dz;
      }
      if (beat.stage !== undefined) stage = beat.stage;
      if (f === 0 && beat.act) player.act(beat.act, time, stage);
      if (f === 0 && beat.wound) player.hurt(beat.wound.side, time);
      const [hx, hz] = [him.x - place.x, him.z - place.z];
      const [s, c] = [Math.sin(place.yaw), Math.cos(place.yaw)];
      const loud = beat.voice?.(f) ?? 0;
      voice += (loud - voice) * Math.min(1, DT / game.BOSS_PRESENCE[loud > voice ? 'voiceAttack' : 'voiceRelease']);
      const pose = player.update({
        time, dt: DT, kind: beat.kind ?? 'carried', move: beat.move ?? null, frame: beat.move ? (beat.from ?? 0) + f : 0, frames: beat.move ? beat.frames ?? beat.ticks : 1, window: beat.window, cast: beat.cast ?? null,
        travelled: Math.hypot(dx, dz), moved: jumps ? null : { left, ahead }, turned: turn, seed: SEED, voice, stage,
        quarry: { left: hx * c - hz * s, up: EYES - place.y, ahead: hx * s + hz * c },
      });
      game.boneMatrices(model, pose, place, scratch, mats, 0, chains, DT, time);
      let struck;
      if (f === 0 && beat.wound) {
        const wound = landed(game, model, mats, place, beat.wound);
        struck = wound.at;
        player.wound?.(wound);
        if (player.wound) game.knockLoose(model, chains, place, wound);
      }
      ticks.push({ struck, at: scratch.wp.slice(), turn: scratch.wq.slice(), size: scratch.ws.slice(), place: { ...place }, faced, him: { ...him }, beat, f, clip: player.state.act?.clip ?? player.state.clip });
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
