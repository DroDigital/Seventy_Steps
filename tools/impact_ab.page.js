// Dev only (tools/impact_ab.mjs): a scripted fight rendered offline through the game's own sound: a real game stepped at 60 Hz, its real
// audio (render/audio/gameAudio.ts) on the engine's real graph (engine.ts), over an OfflineAudioContext stopped for every step. The game's
// modules are loaded from `base`, so another checkout served on another port is heard through the same script: the "before".
const SR = 48000;
const PRE = 1.6; // seconds for the room's reverb to glide to where he stands

/** The game's modules from the server at `base`. */
async function load(base) {
  const at = (p) => import(/* @vite-ignore */ `${base}/src/${p}`);
  const [game, creatures, actions, audio, engine, tuning, frame, arms] = await Promise.all([
    at('systems/game.ts'), at('systems/creatures.ts'), at('systems/actions.ts'), at('render/audio/gameAudio.ts'), at('render/audio/engine.ts'), at('data/tuning.ts'), at('core/input.ts'), at('data/weapons.ts')]);
  const after = { struck: await at('render/struckHim.ts').catch(() => null), knocks: await at('render/physics/knocks.ts').catch(() => null) };
  return { ...game, ...creatures, ...actions, ...audio, ...engine, tuning, ...frame, ...arms, ...after };
}

const realFetch = window.fetch.bind(window);
const RealContext = window.AudioContext;

/** One scenario: `step(t, api)` is called before each sixtieth of a second, t from 0 as it begins. */
export async function renderImpact({ base, scenario, args = {}, seconds, seed = 11, voices = false }) {
  let state = seed;
  Math.random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296); // (the same takes every run)
  const failed = [];
  let coming = 0; // recordings on their way
  window.fetch = (url, o) => {
    const path = String(url);
    if (!path.startsWith('audio/')) return realFetch(url, o);
    if (!/^audio\/(sfx|made)\//.test(path) && !(voices && path.startsWith('audio/foes/'))) return Promise.resolve(new Response('', { status: 404 })); // (the places' beds, the music and, unless asked for, the creatures' throats are left out)
    coming++;
    return realFetch(`${base}/${path}`, o).then((r) => { if (!r.ok) failed.push(path); return r; }).finally(() => coming--);
  };
  const M = await load(base);
  const voice = M.tuning.CREATURE_VOICE;
  if (!voices && voice) { voice.hurt.chance = 0; voice.effort.chance = 0; voice.loop.most = 0; }
  const total = PRE + seconds;
  const ctx = new OfflineAudioContext(2, Math.ceil(total * SR), SR);
  const decode = ctx.decodeAudioData.bind(ctx);
  ctx.decodeAudioData = (bytes) => { coming++; return decode(bytes).finally(() => coming--); };
  const holds = [];
  const make = ctx.createDynamicsCompressor.bind(ctx);
  ctx.createDynamicsCompressor = () => { const n = make(); holds.push(n); return n; };
  window.AudioContext = function () { return ctx; };
  const e = M.createAudioEngine(1);
  e.start();
  window.AudioContext = RealContext;
  const last = holds.find((h) => Math.abs(h.threshold.value + 10) < 0.01); // the master's (the blows' own is at another threshold)
  const world = args.place !== undefined;
  const g = world ? M.createWorldGame() : M.createGame();
  const c = g.ecs.c;
  for (const id of [...c.combatant.keys()]) if (id !== g.player.id) g.ecs.despawn(id);
  const stand = args.place ?? [0, 0];
  const put = (id, x, z, yaw) => {
    const tr = c.transform.get(id);
    const y = g.world.ground(x, z);
    tr.pos = { x, y, z };
    tr.prev = { ...tr.pos };
    tr.yaw = tr.prevYaw = yaw;
  };
  put(g.player.id, stand[0], stand[1], 0);
  const things = new Set();
  const audio = M.createGameAudio(e, { set() {}, update() {} }, g, () => ({ things }));
  const eye = args.eye ?? [0.5, 2.3, -4.4]; // the camera, from him
  const camera = { position: { x: stand[0] + eye[0], y: c.transform.get(g.player.id).pos.y + eye[1], z: stand[1] + eye[2] }, matrixWorld: { elements: [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1] }, updateMatrixWorld() {}, getWorldDirection: (v) => Object.assign(v, { x: 0, y: 0, z: 1 }), getWorldPosition: (v) => Object.assign(v, camera.position) };
  const fx = { detune: 0, wobble: 0, distortion: 0, heard: 0, stress: 0, felt: 0 };
  for (let still = 0; still < 12;) { // the recordings, all fetched and decoded before the clock runs
    await new Promise((r) => setTimeout(r, 25));
    still = coming === 0 ? still + 1 : 0;
  }
  const api = {
    g, c, M, put, stand, things, e, args,
    arm(id) {
      g.player.weapon = id;
      c.actor.get(g.player.id).moves = M.armedMoves(id);
    },
    foe(id, x, z, hp = 1e6) {
      const f = M.spawnCreature(g, id, { x: stand[0] + x, z: stand[1] + z, yaw: Math.PI });
      if (f === undefined) throw new Error(`no creature ${id}`);
      c.brain.delete(f);
      const h = c.health.get(f);
      h.hp = h.max = hp;
      put(f, stand[0] + x, stand[1] + z, Math.PI);
      return f;
    },
    swing(move) {
      const a = c.actor.get(g.player.id);
      const st = c.stamina.get(g.player.id);
      if (st) st.value = st.max;
      M.startMove(a, move);
    },
    struck: (z) => M.struck?.layStruckHim(z),
    knock: (k) => M.knocks?.knock(k),
    now: 0,
  };
  const run = SCENARIOS[scenario](api);
  const pulled = [];
  const marks = [];
  let clock = 0;
  const frames = Math.floor(total * 60) - 2;
  for (let i = 1; i <= frames; i++) {
    const at = Math.round((i / 60) * SR / 128) * 128 / SR;
    void ctx.suspend(at).then(() => {
      try {
        clock = i / 60;
        api.now = clock;
        const t = clock - PRE;
        const f0 = g.frame;
        if (t >= 0) run(t, (name) => marks.push([name, +t.toFixed(3)]));
        M.stepGame(g, M.emptyInput());
        c.health.get(g.player.id).hp = c.health.get(g.player.id).max;
        put(g.player.id, stand[0], stand[1], 0);
        audio.update(fx, clock, camera, false);
        const own = holds.find((h) => h !== last); // (the blows' bus, where there is one)
        pulled.push([+(at - PRE).toFixed(3), +(last?.reduction ?? 0).toFixed(2), +(own?.reduction ?? 0).toFixed(2)]);
        if (g.frame === f0) marks.push(['stopped', +t.toFixed(3)]);
      } catch (err) {
        if (failed.length < 5) failed.push(String(err?.stack ?? err).slice(0, 400));
      }
      void ctx.resume();
    });
  }
  const buf = await ctx.startRendering();
  window.fetch = realFetch;
  const from = Math.round(PRE * SR);
  const [l, r] = [buf.getChannelData(0).slice(from), buf.getChannelData(1).slice(from)];
  return { pcm: b64(l, r), marks, pulled, failed: [...new Set(failed)].slice(0, 6), holds: holds.length };
}

const HIT = (attacker, target, outcome, damage) => ({ attacker, target, outcome, damage });

const SCENARIOS = {
  /** One arm on one creature: four of the same swing in a row, 1.6 s apart. */
  blow(a) {
    a.arm(a.args.weapon);
    const id = a.foe(a.args.foe, 0, a.args.at ?? 1.7, a.args.hp);
    let next = 0;
    let n = 0;
    a.g.events.on('Hit', (e) => (a.args.hits ??= []).push(e.outcome));
    return (t, mark) => {
      a.put(id, a.stand[0], a.stand[1] + (a.args.at ?? 1.7), Math.PI);
      const act = a.c.actor.get(id);
      if (act) act.move = null;
      if (t < next || n >= (a.args.times ?? 4)) return;
      n++;
      next += 1.6;
      mark('swing');
      a.swing(a.args.move);
    };
  },
  /** The outcome said outright: `outcome`, `damage`, from a distance (a: `eye`), four times. */
  hit(a) {
    a.arm(a.args.weapon ?? 'cane');
    const id = a.foe(a.args.foe, 0, a.args.at ?? 1.7);
    let n = 0;
    return (t, mark) => {
      if (t < n * 1.6 || n >= (a.args.times ?? 4)) return;
      n++;
      mark('hit');
      const act = a.c.actor.get(a.g.player.id);
      a.M.startMove(act, a.args.move ?? 'light1');
      const def = act.moves[act.move];
      act.frame = def.hit ? def.hit.window[0] : def.shot.frame;
      a.g.events.emit('Hit', HIT(a.g.player.id, id, a.args.outcome ?? 'hit', a.args.damage ?? 25));
      act.move = null;
    };
  },
  /** He is struck, by a foe, at a zone: four times. */
  struck(a) {
    const id = a.foe(a.args.foe ?? 'ghoul', 0, 1.6);
    let n = 0;
    return (t, mark) => {
      if (t < n * 1.8 || n >= 4) return;
      n++;
      mark('struck');
      a.g.events.emit('Hit', HIT(id, a.g.player.id, a.args.outcome ?? 'hit', a.args.damage ?? 25));
      const p = a.c.transform.get(a.g.player.id).pos;
      if (a.args.zone) a.struck({ time: a.now, zone: a.args.zone, at: { x: p.x, y: p.y + 1.3, z: p.z }, dir: { x: 0, y: 0, z: -1 }, weight: a.args.weight ?? 0.6, edged: a.args.edged ?? true, guarded: a.args.outcome === 'blocked' });
    };
  },
  /** Five struck in one swing, and a sixth's warning as they are. */
  five(a) {
    a.arm(a.args.weapon ?? 'axe');
    const ids = [-1.2, -0.6, 0, 0.6, 1.2].map((x) => a.foe(a.args.foe ?? 'ghoul', x, 1.6));
    const sixth = a.args.warn ? a.foe(a.args.warn, 4, 7) : 0;
    let n = 0;
    return (t, mark) => {
      if (t < n * 1.8 || n >= 3) return;
      n++;
      mark('five');
      const act = a.c.actor.get(a.g.player.id);
      if (!a.args.hush) {
        a.M.startMove(act, a.args.move ?? 'heavy1');
        act.frame = act.moves[act.move].hit.window[0];
        for (const id of ids) a.g.events.emit('Hit', HIT(a.g.player.id, id, a.args.outcome ?? 'hit', a.args.damage ?? 60));
        act.move = null;
      }
      if (sixth) { a.M.startMove(a.c.actor.get(sixth), a.args.tell); }
    };
  },
  /** A foe slain: the last blow, and (where there is a physics) its body coming down on the stones. */
  fall(a) {
    a.arm('cane');
    let n = 0;
    const due = [];
    return (t, mark) => {
      for (const k of due.splice(0)) if (k.t <= t) { const p = a.c.transform.get(a.g.player.id).pos; a.knock({ time: a.now, at: { x: p.x + k.x, y: p.y + 0.2, z: p.z + 1.9 }, speed: k.speed, mass: k.mass, matter: a.args.matter ?? 'flesh', whole: !!k.whole }); } else due.push(k);
      if (t < n * 2.4 || n >= 2) return;
      const id = a.foe(a.args.foe ?? 'ghoul', 0, 1.7);
      n++;
      mark('kill');
      const act = a.c.actor.get(a.g.player.id);
      a.M.startMove(act, 'light1');
      act.frame = act.moves[act.move].hit.window[0];
      a.g.events.emit('Hit', HIT(a.g.player.id, id, 'kill', 40));
      act.move = null;
      const at = { ...a.c.transform.get(id).pos };
      a.things.clear();
      a.things.add({ trunk: 0, bodies: [{ isValid: () => true, translation: () => at }] });
      a.g.ecs.despawn(id);
      due.push({ t: t + 0.36, x: 0, speed: 2.4, mass: 7 }, { t: t + 0.46, x: 0.1, speed: 3.9, mass: 34, whole: true }, { t: t + 0.5, x: 0.4, speed: 3.1, mass: 5 }, { t: t + 0.55, x: -0.3, speed: 2.8, mass: 5 }, { t: t + 0.62, x: 0.5, speed: 1.8, mass: 3 });
    };
  },
  /** A crate: cracked, then broken, and its boards coming down. */
  crate(a) {
    let n = 0;
    const due = [];
    const p = a.c.transform.get(a.g.player.id).pos;
    const at = { x: p.x, y: p.y + 0.5, z: p.z + 1.5 };
    const form = a.args.matter === 'wood' ? 'crate' : 'jar';
    return (t, mark) => {
      for (const k of due.splice(0)) if (k.t <= t) a.knock({ time: a.now, at: { ...at, x: at.x + k.x, y: at.y - 0.45 }, speed: k.speed, mass: k.mass, matter: a.args.matter, whole: false }); else due.push(k);
      if (n < 2 && t >= n * 0.9) {
        n++;
        mark('crack');
        a.g.events.emit('Cracked', { prop: 'x', form, matter: a.args.matter, at, dir: { x: 0, y: 0, z: 1 }, force: 0.4 + 0.3 * n });
      } else if (n === 2 && t >= 1.8) {
        n++;
        mark('broke');
        a.g.events.emit('Broke', { prop: 'x', form, matter: a.args.matter, at, dir: { x: 0, y: 0, z: 1 }, force: 0.9, loot: true });
        const kg = a.args.matter === 'wood' ? 2 : 0.4;
        for (let i = 0; i < 9; i++) due.push({ t: t + 0.22 + 0.05 * i, x: 0.2 * i - 0.8, speed: 3.4 - 0.18 * i, mass: kg * (0.5 + 0.2 * (i % 4)) });
      }
    };
  },
  /** The revolver, fired twice where he stands. */
  gun(a) {
    a.g.player.ammo = 6;
    const id = a.args.foe ? a.foe(a.args.foe, 0, a.args.at ?? 8) : null;
    let n = 0;
    return (t, mark) => {
      if (id !== null) a.put(id, a.stand[0], a.stand[1] + (a.args.at ?? 8), Math.PI);
      if (t < n * 3 || n >= 2) return;
      n++;
      mark('shoot');
      a.swing('shoot');
    };
  },
  /** A whole reload of six, then an empty trigger. */
  reload(a) {
    a.g.player.ammo = 0;
    a.g.player.rounds = 6;
    let [begun, clicked] = [false, false];
    return (t, mark) => {
      if (!begun) {
        begun = true;
        mark('reload');
        a.swing('reload');
        a.g.events.emit('Reloading', { entity: a.g.player.id });
      } else if (!clicked && t > 2) {
        clicked = true;
        mark('dry');
        a.g.events.emit('DryFire', { entity: a.g.player.id });
      }
    };
  },
  /** A swing that meets nothing. */
  whiff(a) {
    a.arm(a.args.weapon);
    let n = 0;
    return (t, mark) => {
      if (t < n * 1.6 || n >= 3) return;
      n++;
      mark('swing');
      a.swing(a.args.move ?? 'light1');
    };
  },
};

/** Somewhere in the world each of the revolver's places is (its x and z), and a ghoul's blow that is told by a sound. */
export async function impactPlaces(base) {
  const at = (p) => import(/* @vite-ignore */ `${base}/src/${p}`);
  const [{ gunPlace }, { createWorldGame }, { worldLayout }, foley, moves] = await Promise.all([at('render/audio/gunAudio.ts'), at('systems/game.ts'), at('world/placements.ts'), at('render/audio/foley.ts'), at('data/creatureSounds.ts')]);
  const g = createWorldGame();
  const world = worldLayout();
  const places = {};
  const look = (x, z) => { const p = gunPlace(g, { x, y: g.world.ground(x, z), z }); places[p] ??= [+x.toFixed(2), +z.toFixed(2)]; };
  for (const d of world.dungeons) for (const r of d.layout.rooms) look(r.x, r.z);
  for (const s of world.signs) for (const [dx, dz] of [[0, 0], [30, 0], [0, 45], [-60, 10], [10, -80], [90, 60]]) look(s.x + dx, s.z + dz);
  const tell = Object.keys(moves.soundOf('ghoul')?.tells ?? {})[0];
  return { places, tell, has: !!foley.tellSound('ghoul', tell) };
}

/** What WebAudio adds to a compressor of the blows' numbers: a note well under its threshold, in and out. */
export async function busMakeUp(base) {
  const { BLOW_BUS } = await import(/* @vite-ignore */ `${base}/src/data/impactMix.ts`);
  const ctx = new OfflineAudioContext(1, SR, SR);
  const o = ctx.createOscillator();
  o.frequency.value = 440;
  const [quiet, hold] = [ctx.createGain(), ctx.createDynamicsCompressor()];
  quiet.gain.value = 0.01;
  Object.assign(hold.threshold, { value: BLOW_BUS.threshold });
  Object.assign(hold.knee, { value: BLOW_BUS.knee });
  Object.assign(hold.ratio, { value: BLOW_BUS.ratio });
  Object.assign(hold.attack, { value: BLOW_BUS.attack });
  Object.assign(hold.release, { value: BLOW_BUS.release });
  o.connect(quiet).connect(hold).connect(ctx.destination);
  o.start();
  const y = (await ctx.startRendering()).getChannelData(0).subarray(SR / 2);
  return +(20 * Math.log10(Math.max(...y) / 0.01)).toFixed(2);
}

const b64 = (l, r) => {
  const pcm = new Int16Array(l.length * 2);
  for (let i = 0; i < l.length; i++) [pcm[2 * i], pcm[2 * i + 1]] = [Math.max(-1, Math.min(1, l[i])) * 32767, Math.max(-1, Math.min(1, r[i])) * 32767];
  let s = '';
  const u = new Uint8Array(pcm.buffer);
  for (let j = 0; j < u.length; j += 8192) s += String.fromCharCode(...u.subarray(j, j + 8192));
  return btoa(s);
};
