/**
 * Films how the great adversaries move and take a wound, as rows of pictures on a sheet, in a few seconds and without a browser
 * (2026-12-28; docs/BOSS_MOTION.md): the game's own player, life, chains and blows, a small renderer in place of the game's. What only the
 * running game has (its light, its effects, the lens as it moves) is tools/boss_life_shots.mjs's.
 *
 *   node tools/motion_strips.mjs <out.png> <body>[@<phase>] <row> ... [-- <body> <row> ...] [--pair] [--was <file or folder>] [--measure]
 *                                [--view near[,side ...]] [--size 150] [--per 12] [--fit <bones>] [--trail handR,head]
 *
 * A body goes by its model's name (`wilbur_whateley`, `zkauba_eldritch`), `@2` in the third phase of its fight. A row is one of
 *   stand[:seconds]           it waits
 *   ahead | back | aside      it goes so at its own speed; `walks`: all three. start:<way>, stop:<way>: from standing, and to it
 *   turn[:degrees a second]   it comes round on the spot (`turn:own`: as quick as it does in a fight)
 *   dodge                     its step aside
 *   blow:<move>               a blow of its own; `blows` all it has, `casts` those that strike at nothing of themselves, `hits` the others
 *   blow:<move>+              it and the one it goes over into (`then`): a breath drawn in, and let go
 *   blow:<move>:round[:right] it, while the investigator runs round it, to its left (or its right): it turns after him as that blow does in a fight
 *   act:<clip>[:seconds]      an act laid over it (`act:arrive`, `act:phase@1`); `acts`: all it has
 *   speak[:seconds]           it talks
 *   react:stagger             it is staggered, its guard broken, a blow of its parried; `reactions`: all of them
 *   death
 *   <part>[/share]:<from>[:heavy][:stab|crush|shot|burn][:other|:down|:up][:aside|:ahead|:back|:turning][:in=<move>/<frame>][:staggers][:then=<move>/<ticks>][:after=<ticks>]
 *                             it is struck there, `share` of the way along the part (0 to 1), from its front, left, back or right; the last words: the
 *                             blade goes the other way, or down, or up; it is walking so, or coming round; or it is that far into a blow of its own (`in=evade/14`: into its step aside); or that blow staggers it as well; or it sets out on a blow of its own (`then`) so many ticks after it, which is filmed; and
 *                             so many ticks later than it would be (each wound else meets its idle, or its walk, at the same tick: see it at another too). `round:<part>`: from
 *                             all four; `parts`: every part, from the front; `whole:front`: the blow goes by over all of it
 *   <any of these>#40-70      no more of it than from its frame 40 to its frame 70
 * `--pair`: each row twice, first its clips alone (as it was before it had a life). `--was <file>`: a row between them, by an older file of its
 * motion (`git show HEAD:src/data/motion/bosses/x.ts > /tmp/x.ts`; of the first body named, or a folder with a file for each). `--view`: near (from ahead and to its left), front, side, back, top, or player:
 * what the investigator sees at the game's own 640 by 360, cut to the body; several of them with commas, each a row of its own. `--fit`: the picture holds the bones whose names
 * begin so (`tail`; `foreL,handL`) and not the whole of it. `--trail`: the ways these bones go, a dot every other frame, on a last picture. `--as-made`: its skin as its maker hung it, none of it let go (render/models/skinStray.ts). `--measure`: the numbers too (with `-` for the sheet, the numbers alone). A frame in red: the blow strikes, or the cast goes off.
 * `--blind <word>`: for one who is to judge without knowing (2026-12-31): the rows out of their order, by the word, and called by numbers alone, the
 * ways of one row `a` and `b` as the word has it, nothing in red; what each of them was is written beside the sheet, in `<out.png>.key.txt`.
 */

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gameOf, ROOT } from './motion/game.mjs';
import { measured, moved, soonOf } from './motion/measure.mjs';
import { enlarged, halved, lensOf, paint } from './motion/paint.mjs';
import { played } from './motion/play.mjs';
import { rowOf, spelled } from './motion/rows.mjs';
import { sheetOf } from './motion/sheet.mjs';
import { createSkin } from './motion/skin.mjs';

const VIEWS = { near: [0.72, 0.28, 0.85], front: [0, 0.14, 1], side: [1, 0.12, 0], back: [0, 0.2, -1], top: [0, 1, 0.02] };
const NAMES = /^(.+?)(?:_(eldritch|boss))?$/;
const COLOURS = [[255, 123, 107], [107, 209, 255], [255, 227, 107], [157, 255, 138], [224, 155, 255], [255, 179, 107]];

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = args.indexOf(name);
  return at < 0 ? fallback : args.splice(at, 2)[1];
};
const has = (name) => {
  const at = args.indexOf(name);
  return at >= 0 && !!args.splice(at, 1);
};
const [pair, measure, was, views] = [has('--pair'), has('--measure'), flag('--was', ''), flag('--view', 'near').split(',')];
const [size, per, trail] = [Number(flag('--size', 150)), Number(flag('--per', 12)), flag('--trail', '').split(',').filter(Boolean)];
const [fit, asMade] = [flag('--fit', '').split(/\W+/).filter(Boolean), has('--as-made')]; // (no pattern is made of what is typed)
const blind = flag('--blind', '');
const out = args.shift();
const asked = args.join(' ').split(' -- ').map((s) => s.split(' ').filter(Boolean)).filter((s) => s.length > 1);
if (!out || !asked.length || !views.every((v) => v in VIEWS || v === 'player')) throw new Error('usage: motion_strips.mjs <out.png> <body>[@<phase>] <row> ... [-- <body> <row> ...] (the head of the file says the rows)');

const ids = [...new Set(asked.map(([who]) => who.split('@')[0]))];
const older = !was ? [] : statSync(was).isDirectory() ? ids.map((id) => [id, join(resolve(was), `${id}.ts`)]).filter(([, file]) => existsSync(file)) : [[ids[0], resolve(was)]];
const game = await gameOf(ids, Object.fromEntries(older));

/** A body and what the simulation knows of it. */
function bodyOf(who) {
  const [id, phase = '0'] = who.split('@');
  const file = readFileSync(`${ROOT}/public/creatures/models/${id}.s7m`);
  const read = game.parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
  const model = asMade ? read : game.tidied(read);
  const [, base, form] = NAMES.exec(id);
  const def = game.resolveCreature(base, form);
  const { moves, speed, brain } = game.toCombatant(def);
  const blows = game.attacksOf(def).filter((name) => moves[name] && (moves[name].hit || game.castOf(moves[name])));
  const phases = def.bossScript?.phases ?? [];
  const stageOf = (name) => { // the first phase it strikes it in, from the one asked for on
    const from = phases.findIndex((p, k) => k >= Number(phase) && p.attacks.some((a) => a.id === name));
    return from < 0 ? Number(phase) : from;
  };
  return { id, game, model, moves, speed, blows, stageOf, strafe: brain.params.strafe, turns: brain.params.turnRate, stage: Number(phase), hover: brain.params.hover ?? 0, away: 2 + 0.7 * model.height };
}

const turned = ([x, y, z], yaw) => [x * Math.cos(yaw) + z * Math.sin(yaw), y, z * Math.cos(yaw) - x * Math.sin(yaw)];

/** The box about what is drawn over the ground, each point by the way its body faces: all of it, or the joints of the bones asked for (`--fit`) and as much about them as a hand is about its wrist. */
function boxOf(body, shots) {
  const [lo, hi] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  const only = body.model.bones.flatMap((b, i) => (fit.some((name) => b.name.startsWith(name)) ? [i] : []));
  if (fit.length && !only.length) throw new Error(`no bone ${fit}: ${body.model.bones.map((b) => b.name).join(' ')}`);
  const about = 0.06 * body.model.height;
  const near = ({ at, place }) => only.flatMap((b) => [-about, about].map((o) => [at[b * 3] - place.x + o, at[b * 3 + 1] + o, at[b * 3 + 2] - place.z + o]));
  for (const shot of shots) {
    const { points, yaw } = shot;
    for (const p of only.length ? near(shot) : points) {
      for (let v = 0; v < p.length; v += 3) {
        turned([p[v], p[v + 1], p[v + 2]], -yaw).forEach((q, i) => {
          lo[i] = Math.min(lo[i], q);
          hi[i] = Math.max(hi[i], q);
        });
      }
    }
  }
  lo[1] = Math.max(lo[1], -0.05);
  return { lo, hi };
}

/** The lens fitted to a body in `box`, or the investigator's own, over his shoulder. */
function lensTo(body, box, shot, view) {
  const { height: H } = body.model;
  if (view !== 'player') {
    const mid = box.lo.map((v, i) => (v + box.hi[i]) / 2);
    const span = 1.05 * Math.max(...box.hi.map((v, i) => v - box.lo[i]));
    const way = turned(VIEWS[view], shot.yaw);
    const at = turned(mid, shot.yaw);
    return lensOf(at.map((v, i) => v + (way[i] * span * 4) / Math.hypot(...way)), at, { span });
  }
  const { distance, shoulder, pivotHeight, lockLift, lockPitchMax, fov } = game.CAMERA_MODES.shoulder;
  const [hx, hz] = [shot.him.x - shot.place.x, shot.him.z - shot.place.z];
  const far = Math.hypot(hx, hz) || 1;
  const [ax, az] = [hx / far, hz / far]; // from the body to him
  const eye = [hx + ax * distance - az * shoulder, pivotHeight + lockLift + 0.35, hz + az * distance + ax * shoulder];
  const up = Math.min(Math.tan(lockPitchMax), (0.55 * H - eye[1]) / (far + distance));
  return lensOf(eye, [eye[0] - ax, eye[1] + up, eye[2] - az], { fov });
}

/** The part of the game's own picture a body is in, square, in its pixels: `[left, top, side]`. */
function cutOf(shots) {
  const [lo, hi] = [[360, 360], [0, 0]];
  for (const { lens, points } of shots) {
    for (const p of points) {
      for (let v = 0; v < p.length; v += 3) {
        const r = [p[v] - lens.eye[0], p[v + 1] - lens.eye[1], p[v + 2] - lens.eye[2]];
        const dot = (a) => r[0] * a[0] + r[1] * a[1] + r[2] * a[2];
        const d = dot(lens.ahead);
        if (d < 0.1) continue;
        [180 + (dot(lens.right) * 180) / lens.half / d, 180 - (dot(lens.up) * 180) / lens.half / d].forEach((q, i) => {
          lo[i] = Math.max(0, Math.min(lo[i], q));
          hi[i] = Math.min(360, Math.max(hi[i], q));
        });
      }
    }
  }
  const side = Math.min(360, Math.ceil(Math.max(hi[0] - lo[0], hi[1] - lo[1])) + 8);
  return [...[0, 1].map((i) => Math.max(0, Math.min(360 - side, Math.round((lo[i] + hi[i] - side) / 2)))), side];
}

function cropped({ w, rgb }, [left, top, side]) {
  const picture = { w: side, h: side, rgb: new Uint8Array(side * side * 3) };
  for (let y = 0; y < side; y++) picture.rgb.set(rgb.subarray(((top + y) * w + left) * 3, ((top + y) * w + left + side) * 3), y * side * 3);
  return picture;
}

/** The ways some bones go, over a picture of its own. */
function drawTrail(body, picture, lens, ticks, last) {
  const { w, h, rgb } = picture;
  const drawn = { w, h, rgb: rgb.map((v) => v >> 1) };
  trail.forEach((name, i) => {
    const bone = body.model.bones.findIndex((b) => b.name === name);
    if (bone < 0) throw new Error(`no bone ${name}: ${body.model.bones.map((b) => b.name).join(' ')}`);
    let from = null;
    ticks.forEach((t, k) => {
      const off = turned([t.at[bone * 3] - t.place.x, t.at[bone * 3 + 1], t.at[bone * 3 + 2] - t.place.z], last.yaw - t.place.yaw).map((v, c) => v - lens.eye[c]);
      const dot = (a) => off[0] * a[0] + off[1] * a[1] + off[2] * a[2];
      const s = h / 2 / lens.half / (lens.flat ? 1 : dot(lens.ahead));
      const to = [w / 2 + dot(lens.right) * s, h / 2 - dot(lens.up) * s];
      const steps = from ? Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1])) : 0;
      const dots = Array.from({ length: steps }, (_, j) => [0, 1].map((c) => from[c] + ((to[c] - from[c]) * j) / steps));
      if (k % 2 === 0) dots.push(to, [to[0] + 1, to[1]], [to[0], to[1] + 1], [to[0] + 1, to[1] + 1]);
      for (const [x, y] of dots) if (x >= 0 && y >= 0 && x < w && y < h) drawn.rgb.set(COLOURS[i % COLOURS.length], ((y | 0) * w + (x | 0)) * 3);
      from = to;
    });
  });
  return drawn;
}

const f1 = (v) => (Number.isFinite(v) ? v.toFixed(1) : '-');
/** A row's numbers, one way of it a line. */
function say(body, row, takes) {
  const rig = game.rigOf(body.model, game.motionOf(body.id));
  for (const { name, ticks } of takes) {
    const m = measured(body, rig, ticks.slice(row.at[0], row.at.at(-1) + 1));
    console.log(`  ${name.padEnd(7)} goes ${f1(m.goes)}% (dead bones ${m.dead.toFixed(0)}%) hips ${f1(m.hips)} chest ${f1(m.chest)} head ${f1(m.head)} hands ${m.hands.map(f1).join('/') || '-'} | still ${m.still.toFixed(0)}% of it | snap ${m.snap.much.toFixed(0)} ${m.snap.bone}@${m.snap.at} | feet slid ${m.slid.toFixed(2)} m${m.under.much > 1 ? ` | under the floor ${f1(m.under.much)}% ${m.under.bone}@${m.under.at}` : ''}`);
  }
}

const sheet = [];
/** A row as one view has it, one way of it under another. */
function film(who, body, skin, text, row, takes, view) {
  const box = view === 'player' ? null : boxOf(body, takes.flatMap((t) => t.shots));
  const every = takes.flatMap((t) => t.shots);
  if (row.stays && box) for (const s of every) s.yaw = s.faced; // (the lens stays where it is, and the body comes round)
  for (const s of every) s.lens = lensTo(body, box, s, view);
  const cut = view === 'player' ? cutOf(every) : null;
  for (const { name, ticks, shots } of takes) {
    const painted = shots.map((s) => {
      const picture = cut
        ? enlarged(cropped(paint(360, 360, s.lens, skin.layers, s.points, s.place), cut), Math.max(1, Math.round(size / cut[2])))
        : halved(paint(size * 2, size * 2, s.lens, skin.layers, s.points, s.place));
      const { beat } = s;
      return { picture, label: `${s.f}${beat.kind || beat.act || beat.wound || beat.voice ? '' : '.'}`, hot: !!beat.hot && s.f >= beat.hot[0] && s.f <= beat.hot[1] };
    });
    const last = shots.at(-1);
    if (trail.length && !cut) painted.push({ picture: drawTrail(body, painted.at(-1).picture, last.lens, ticks.slice(row.at[0], row.at.at(-1) + 1), last), label: trail.join(' '), hot: false });
    sheet.push({ of: `${who} ${text} ${view}`, title: `${who}  ${text}  ${row.note ? `(${row.note})  ` : ''}${views.length > 1 ? `${view}  ` : ''}${name}`, faint: name === 'before' || name === 'was', shots: painted });
  }
}

/** Its skin from the ground under it, and not from where it hangs: one that flies was drawn sunk in the floor by as much as it flies high (the Haunter, up to its eye). */
const overGround = (layers, high) => (high ? layers.map((p) => p.map((v, i) => (i % 3 === 1 ? v + high : v))) : layers);

for (const [who, ...texts] of asked) {
  const body = bodyOf(who);
  const skin = createSkin(game, body.model, views.every((v) => v === 'player') ? 0 : size);
  const lives = [...(pair ? [['before', null]] : []), ...(game.WAS[body.id] ? [['was', game.WAS[body.id]]] : []), [pair || was ? 'now' : '', game.motionOf(body.id)]];
  for (const text of spelled(texts, body)) {
    let row;
    try {
      row = rowOf(text, body, per);
    } catch (wrong) { // (a row that cannot be is told of, and the others are filmed)
      console.error(`${who} ${text}: ${wrong.message}`);
      process.exitCode = 1;
      continue;
    }
    const takes = lives.map(([name, motion]) => {
      const { ticks, poses } = played(body, row, motion, new Set(row.at));
      const shots = row.at.map((k) => ({ ...ticks[k], yaw: ticks[k].place.yaw, points: out === '-' ? [] : overGround(skin.at(poses.get(k).texels, poses.get(k).morph), ticks[k].place.y) }));
      return { name, motion, ticks, shots };
    });
    if (measure) {
      console.log(`${who} ${text}${row.note ? ` (${row.note})` : ''}`);
      say(body, row, takes);
      if (row.beats.some((b) => b.wound)) {
        const from = row.first; // (the tick it lands in, whatever stretch of it is photographed)
        const soon = new Set(Array.from({ length: soonOf(body.model) + 1 }, (_, k) => from + k));
        for (const { name, motion } of takes) {
          const [hurt, well] = [row, { ...row, beats: row.beats.map((b) => ({ ...b, wound: undefined })) }].map((r) => played(body, r, motion, soon));
          const at = hurt.poses.get(from);
          const struck = turned(hurt.ticks[from].struck, hurt.ticks[from].place.yaw);
          const spot = skin.about(struck, at.texels, at.morph);
          const [stricken, whole] = [hurt, well].map(({ poses }) => [...soon].filter((k) => poses.has(k)).map((k) => spot(poses.get(k).texels, poses.get(k).morph)));
          const seen = moved(body, hurt.ticks.slice(from), well.ticks.slice(from), { hurt: stricken, whole });
          console.log(`  ${name.padEnd(7)} by the wound, in the game's pixels: the struck place ${f1(seen.struck)} soon, the whole body ${f1(seen.mean)} soon and ${f1(seen.late)} at most`);
        }
      }
    }
    if (out !== '-') for (const view of views) film(who, body, skin, text, row, takes, view);
  }
}

/** The rows for one who judges blind: shuffled, and called by a number and a letter. */
function hidden(rows) {
  const lot = (text) => createHash('sha256').update(`${blind} ${text}`).digest('hex');
  const by = (key) => (a, b) => (key(a) < key(b) ? -1 : 1);
  const asked = [...new Set(rows.map((r) => r.of))].sort(by(lot));
  const key = [];
  const out = asked.flatMap((of, i) => rows.filter((r) => r.of === of).sort(by((r) => lot(r.title))).map((r, k, all) => {
    const name = `${i + 1}${all.length > 1 ? 'abc'[k] : ''}`;
    key.push(`${name}  ${r.title}`);
    return { title: name, shots: r.shots.map((s) => ({ ...s, hot: false })) };
  }));
  return { out, key };
}

if (out !== '-') {
  if (blind) {
    const { out: rows, key } = hidden(sheet);
    writeFileSync(`${out}.key.txt`, `${key.join('\n')}\n`);
    sheet.splice(0, sheet.length, ...rows);
  }
  writeFileSync(out, sheetOf(sheet, per + (trail.length ? 1 : 0)));
  console.log(`${out}: ${sheet.length} rows`);
}
