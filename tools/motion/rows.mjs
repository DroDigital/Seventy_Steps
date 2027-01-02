/**
 * What a row of a sheet asks of a body (tools/motion_strips.mjs says them all), as the simulation would tell it, sixty times a second: a
 * row is beats one after another, each so many ticks of one thing, and the ticks to photograph.
 */

const BEFORE = 30; // ticks it stands before what is asked of it
const AFTER = 26; // and after a blow
const STRIDES = 90; // ticks it has been going before its walk is photographed: it has come up to speed
const WOUND = [0, 2, 4, 6, 9, 13, 18, 24, 31, 40, 52, 66]; // frames after a blow landed on it, for a man; a great body's are longer
const FROM = { front: 0, left: Math.PI / 2, back: Math.PI, right: -Math.PI / 2 };
const KINDS = ['cut', 'stab', 'crush', 'shot', 'burn'];
const WAYS = ['ahead', 'back', 'aside'];
const RUNS = 3.4 / 60; // metres a tick the investigator runs round it
const ELSEWHERE = [2.2, 5]; // one that is gone and there again stands so far round him (radians), and, where no blow of its own waits on it, so many metres off

const spread = (from, to, n) => Array.from({ length: n }, (_, i) => Math.round(from + (i * (to - from)) / Math.max(1, n - 1)));
const total = (beats) => beats.reduce((sum, b) => sum + b.ticks, 0);

/** Metres (to its left, ahead) and radians a tick, as it goes one way at its own speed, always facing who it fights. */
function gaitOf(body, way) {
  const v = body.speed / 60;
  const round = v * Math.max(body.strafe, 0.5); // (it circles him slower than it comes: systems/tactics.ts)
  return { ahead: { ahead: v }, back: { ahead: -0.6 * v }, aside: { left: round, turn: -round / body.away } }[way];
}

/** How far off him one stands that has just come out of nowhere: within reach of the blow that follows (systems/specials.ts `landing`). */
const reachOf = (next) => (next?.hit ? next.hit.reach + next.hit.radius * 0.5 + (next.motion && next.motion.dir !== 'back' ? next.motion.distance : 0) : ELSEWHERE[1]);

function blowRow(body, name, per) {
  const { game, moves } = body;
  const move = name === 'evade' ? moves.evade ?? game.EVADE : moves[name];
  if (!move) throw new Error(`no blow ${name}; it has ${body.blows.join(' ')}`);
  const carried = (f) => (move.motion ? game.stepAt(move.motion, f) * (move.motion.dir === 'back' ? -1 : 1) : 0);
  const cast = name === 'evade' ? null : game.castOf(move);
  const jumps = move.effect?.kind === 'teleport' ? { at: move.effect.window[0], round: ELSEWHERE[0], off: reachOf(moves[move.then]) } : null;
  const window = move.hit?.window ?? (cast && [cast.from, cast.to]);
  const beats = [
    { ticks: BEFORE },
    { ticks: move.frames, kind: name === 'evade' ? 'evade' : 'attack', move: name, window: move.hit?.window, cast, hot: window, jumps, go: (f) => ({ [move.motion?.dir === 'input' ? 'left' : 'ahead']: carried(f) }) },
    { ticks: AFTER },
  ];
  const at = spread(BEFORE, BEFORE + move.frames + AFTER - 6, per);
  for (const f of window ?? []) { // the strike itself is always among them
    const k = at.findIndex((t) => t >= BEFORE + f);
    if (k > 0) at[k] = BEFORE + f;
  }
  const what = cast ? `${cast.kind} ${cast.from}-${cast.to}` : window ? `strikes ${window.join('-')}` : '';
  return { beats, at, note: `${move.frames} frames, ${what}`, stage: body.stageOf(name) };
}

/** A blow, and the one of its own that it goes over into (`then` in src/data/moves.ts): a breath drawn in, and let go. */
function blowsRow(body, name, per) {
  const [one, two] = [blowRow(body, name, per), blowRow(body, body.moves[name]?.then, per)];
  const beats = [...one.beats.slice(0, 2), ...two.beats.slice(1)];
  return { ...one, first: BEFORE, beats, at: spread(BEFORE, total(beats) - 6, per), note: `${one.note}; then ${body.moves[name].then}, ${two.note}` };
}

/**
 * The same with him running round it all the while, to its left or its right, as he does in most of a fight: it comes round after him as quick as it can, and
 * in a blow of its own no more than that follows him (`track` in src/data/moves.ts; systems/movement.ts).
 */
function hunting(body, row, runs) {
  const follows = (beat) => {
    if (!beat.move) return () => body.turns / 60;
    const track = (body.moves[beat.move] ?? body.game.EVADE).track;
    return (f) => (track && f >= track.window[0] && f < track.window[1] ? track.rate / 60 : 0);
  };
  return { ...row, beats: row.beats.map((beat) => ({ ...beat, runs, follows: follows(beat) })), stays: true };
}

function woundRow(body, text, slow) {
  const [spot, from = 'front', ...said] = text.split(':');
  const [part, share] = spot.split('/');
  const whole = part === 'whole'; // (a blow that goes by over the whole of it, as one does over the rat)
  const k = whole ? 0 : body.model.parts.findIndex((p) => p.name === part);
  if (k < 0) throw new Error(`no row and no part ${part}; its parts are ${body.model.parts.map((p) => p.name).join(' ')}`);
  if (!whole && !body.model.parts[k].capsules.length) throw new Error(`nothing can land on ${part}: it has no volume of its own`);
  if (!(from in FROM)) throw new Error(`struck from ${from}? from front, left, back or right`);
  const heavy = said.includes('heavy');
  const wound = {
    part: k, whole, share: share === undefined ? null : Number(share), side: from, from: FROM[from], heavy, kill: said.includes('kill'), weight: heavy ? 0.75 : 0.37,
    kind: KINDS.find((w) => said.includes(w)) ?? 'cut', across: said.includes('other') ? -1 : 1, down: said.includes('down') ? -0.8 : said.includes('up') ? 0.8 : 0,
  };
  if (said.includes('staggers')) { // (and it is put off its balance by that same blow)
    const { frames } = body.moves.stagger;
    const at = WOUND.map((f) => BEFORE + Math.round(f * slow));
    return { beats: [{ ticks: BEFORE }, { ticks: frames, kind: 'reaction', move: 'stagger', wound }, { ticks: Math.max(AFTER, at.at(-1) + 2 - BEFORE - frames) }], at, first: BEFORE, note: `${frames} frames` };
  }
  const next = said.find((w) => w.startsWith('then='))?.slice(5).split('/');
  if (next) { // (and it sets out on a blow of its own so many ticks after)
    const { beats: [, blow], stage } = blowRow(body, next[0], 2);
    const from = BEFORE + Number(next[1]);
    return { beats: [{ ticks: BEFORE }, { ticks: Number(next[1]), wound }, { ...blow, frames: blow.ticks }, { ticks: AFTER }], at: spread(from - 2, from + blow.ticks, 12), first: from, stage, note: blow.window ? `strikes ${blow.window.join('-')}` : '' };
  }
  const way = WAYS.find((w) => said.includes(w));
  const going = way ? gaitOf(body, way) : said.includes('turning') ? { turn: Math.min(body.turns, Math.PI / 2) / 60 } : undefined;
  const amid = said.find((w) => w.startsWith('in='))?.slice(3).split('/');
  const waits = Number(said.find((w) => w.startsWith('after='))?.slice(6) ?? 0);
  const first = (amid ? BEFORE + Number(amid[1]) : going ? STRIDES : BEFORE) + waits;
  const at = WOUND.map((f) => first + Math.round(f * slow));
  const ends = at.at(-1) + 2;
  if (amid) { // (its own blow goes on under it)
    const { beats: [, blow], stage } = blowRow(body, amid[0], 2);
    const rest = Math.max(1, ends - BEFORE - waits - blow.ticks);
    return { beats: [{ ticks: BEFORE + waits }, { ...blow, frames: blow.ticks, ticks: Number(amid[1]) }, { ...blow, frames: blow.ticks, from: Number(amid[1]), ticks: blow.ticks - Number(amid[1]), wound, go: (f) => blow.go(f + Number(amid[1])) }, { ticks: rest }], at, first, stage };
  }
  return { beats: [{ ticks: first, go: going }, { ticks: ends - first, wound, go: going }], at, first };
}

/** Rows that stand for several, spelled out. */
export function spelled(rows, body) {
  const { model, blows, game, moves } = body;
  const all = {
    walks: () => WAYS,
    blows: () => blows.map((b) => `blow:${b}`),
    casts: () => blows.filter((b) => game.castOf(moves[b])).map((b) => `blow:${b}`),
    hits: () => blows.filter((b) => moves[b].hit).map((b) => `blow:${b}`),
    acts: () => [...model.clips.keys()].filter((c) => /^(arrive|phase|howl)(@\d)?$/.test(c)).map((c) => `act:${c}`),
    reactions: () => ['stagger', 'guardBreak', 'parried', 'burst'].filter((m) => model.clips.has(m)).map((m) => `react:${m}`),
    parts: (from = 'front') => model.parts.filter((p) => p.capsules.length).map((p) => `${p.name}:${from}`),
    round: (part, ...more) => Object.keys(FROM).map((from) => [part, from, ...more].join(':')),
  };
  return rows.flatMap((row) => {
    const [what, ...rest] = row.split(':');
    if (what === 'speak' && !model.clips.has('speak')) return []; // (not every one of them talks)
    return all[what]?.(...rest) ?? [row];
  });
}

/** A row by its words. `per`: how many pictures across. `#40-70` at its end: no more of it than those frames of what it is of. */
export function rowOf(text, body, per) {
  const [whole, only] = text.split('#');
  const row = wholeRow(whole, body, per);
  if (!only) return row;
  const [from, to] = only.split('-').map(Number);
  const its = Math.max(0, row.beats.findLastIndex((b) => b.kind || b.act || b.wound || b.voice || b.go));
  const begins = row.first ?? total(row.beats.slice(0, its));
  const start = row.beats.length > 1 ? begins : 0; // (a row of one beat counts from where that began)
  const at = spread(start + from, Math.min(total(row.beats) - 1, start + to), per);
  return { ...row, at: [...new Set(at)] };
}

function wholeRow(text, body, per) {
  const { model, moves } = body;
  const [what, a, b, c] = text.split(':');
  const slow = Math.sqrt(Math.max(1, model.height / 1.8)); // a great body's own time is longer
  const step = Math.round(5 * slow);
  if (what === 'stand') {
    const ticks = 60 * Number(a ?? 6);
    return { beats: [{ ticks: 60 + ticks }], at: spread(60, 60 + ticks - 1, per), first: 60 };
  }
  if (WAYS.includes(what) && !a) return { beats: [{ ticks: STRIDES + step * per, go: gaitOf(body, what) }], at: spread(STRIDES, STRIDES + step * (per - 1), per), first: STRIDES }; // (`back:front` is a wound in the back of what has a part of that name)
  if (what === 'start' || what === 'stop') {
    const going = gaitOf(body, a ?? 'ahead');
    const long = Math.round(4 * slow) * per;
    const beats = what === 'start' ? [{ ticks: BEFORE }, { ticks: long, go: going }] : [{ ticks: STRIDES, go: going }, { ticks: long }];
    return { beats, at: spread(beats[0].ticks - 4, total(beats) - 1, per) };
  }
  if (what === 'turn') return { beats: [{ ticks: BEFORE }, { ticks: 70, go: { turn: a === 'own' ? body.turns / 60 : ((Number(a ?? 90) / 60) * Math.PI) / 180 } }, { ticks: AFTER }], at: spread(BEFORE - 2, BEFORE + 70 + AFTER - 2, per), stays: true };
  if (what === 'dodge') return blowRow(body, 'evade', per);
  if (what === 'blow') {
    const row = a.endsWith('+') ? blowsRow(body, a.slice(0, -1), per) : blowRow(body, a, per);
    return b === 'round' ? hunting(body, row, c === 'right' ? -RUNS : RUNS) : row;
  }
  if (what === 'act') {
    const [name, stage] = a.split('@');
    const clip = model.clips.get(a) ?? model.clips.get(name);
    if (!clip) throw new Error(`no act ${a}; its clips are ${[...model.clips.keys()].join(' ')}`);
    const ticks = Math.min(clip.frames + 30, Math.round(60 * Number(b ?? 1e3)));
    return { beats: [{ ticks: BEFORE }, { ticks, act: name, stage: stage && Number(stage) }], at: spread(BEFORE, BEFORE + ticks - 1, per), note: `${clip.frames} frames` };
  }
  if (what === 'speak') {
    const ticks = 60 * Number(a ?? 3);
    const loud = (f) => Math.max(0, 0.55 + 0.45 * Math.sin(f * 0.31) * Math.sin(f * 0.083 + 1)); // (as words are)
    return { beats: [{ ticks: BEFORE }, { ticks, voice: loud }], at: spread(BEFORE, BEFORE + ticks - 1, per) };
  }
  if (what === 'react' || what === 'death') {
    const name = what === 'death' ? 'death' : a;
    const frames = moves[name]?.frames;
    if (!frames) throw new Error(`no such reaction ${name}`);
    return { beats: [{ ticks: BEFORE }, { ticks: frames, kind: what === 'death' ? 'death' : 'reaction', move: name }, ...(what === 'death' ? [] : [{ ticks: AFTER }])], at: spread(BEFORE - 1, BEFORE + frames + (what === 'death' ? -1 : AFTER - 2), per), note: `${frames} frames` };
  }
  return woundRow(body, text, slow);
}
