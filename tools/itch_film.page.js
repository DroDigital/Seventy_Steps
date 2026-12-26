/**
 * What tools/itch_film.mjs runs inside the game's page: a clock that moves only when it is told to, a controller, and a small bot that
 * holds it. Each function is sent to the browser as its text, so neither may use anything of this file but itself.
 */

/** Before the game: its clock is the real one until it is taken, nothing is drawn until a shot is set, and an Xbox pad is plugged in. */
export function ownClock() {
  const realNow = performance.now.bind(performance);
  const realFrame = window.requestAnimationFrame.bind(window);
  const waiting = new Map();
  let id = 0;
  let asked = false; // one real frame asked for, however many callbacks wait on it
  const run = (now) => {
    const due = [...waiting.values()];
    waiting.clear();
    for (const callback of due) callback(now);
  };
  const clock = {
    taken: false,
    now: 0,
    take() {
      clock.now = realNow();
      clock.taken = true;
    },
    tick(ms) {
      clock.now += ms;
      run(clock.now);
    },
  };
  window.__clock = clock;
  performance.now = () => (clock.taken ? clock.now : realNow());
  window.requestAnimationFrame = (callback) => {
    waiting.set(++id, callback);
    if (!clock.taken && !asked) {
      asked = true;
      realFrame(() => {
        asked = false;
        if (!clock.taken) run(realNow());
      });
    }
    return id;
  };
  window.cancelAnimationFrame = (n) => void waiting.delete(n);

  let pipeline; // (the first frames, drawn, cost a software renderer minutes)
  Object.defineProperty(window, 'pipeline', {
    configurable: true,
    get: () => pipeline,
    set(made) {
      pipeline = made;
      const paint = made.render;
      window.__drawn = (on) => {
        made.render = on ? paint : () => {};
      };
      window.__drawn(false);
    },
  });

  const names = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'select', 'start', 'l3', 'r3', 'up', 'down', 'left', 'right', 'home'];
  const pad = { id: 'Xbox 360 Controller (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons: [], vibrationActuator: null };
  window.__pad = (held = [], stick = [0, 0]) => {
    pad.buttons = names.map((name) => ({ pressed: held.includes(name), touched: held.includes(name), value: held.includes(name) ? 1 : 0 }));
    pad.axes = [...stick, 0, 0];
    pad.timestamp = performance.now();
  };
  window.__pad();
  navigator.getGamepads = () => [pad, null, null, null];
}

/** Once the game stands: `__film.set(shot)` makes the shot's place and waits for its moment with nothing drawn, `__film.take(...)` plays on and hands back the pictures. */
export async function installStage(fps) {
  const load = (...paths) => Promise.all(paths.map((path) => import(path))).then((modules) => Object.assign({}, ...modules));
  const src = await load('/src/systems/actions.ts', '/src/systems/sanity.ts', '/src/systems/checkpoints.ts', '/src/systems/lockOn.ts', '/src/systems/stance.ts', '/src/systems/coop.ts', '/src/core/input.ts', '/src/world/placements.ts', '/src/data/lifeTuning.ts', '/src/data/fieldGuide.ts');
  const { game, cinema, settings, world } = window;
  const { camera } = game;
  const parts = game.ecs.c;
  const me = game.player.id;
  const drawn = window.__drawn;
  const pad = window.__pad;
  const tick = () => window.__clock.tick(1000 / fps);
  const breathe = () => new Promise((done) => setTimeout(done, 0)); // (what is fetched, or made off the frame, comes in only if the page is let go between two pictures)
  const place = (id) => parts.transform.get(id).pos;
  window.__clock.take();

  const PACE = -0.62; // the stick of a walk
  let shot = null;
  let n = 0; // pictures since the shot was set
  let ring = null; // the fight's: its middle and its radius
  let opened = 0; // the picture the lens opened at...
  let cued = 0; // ...and how many of the shot's cues have been given since
  let still = 0; // how many pictures running a walker has got nowhere...
  let stopped = null; // ...and the picture at which something first stood in the way
  /** What the bot at one controller keeps in mind: the pictures left of a roll and of going in after it, the side it rolls to, when it last struck and fired, and the blows it has dodged. */
  const newHand = () => ({ roll: 0, rush: 0, side: 1, struck: 0, fired: 0, dodged: new Set() });
  let hand = newHand();
  let second = newHand(); // the companion's

  const horror = () => [...parts.fight].find(([, fight]) => fight.id === shot.boss)?.[0];
  const gap = (foe, id = me) => {
    const [a, b] = [place(id), place(foe)];
    return Math.hypot(b.x - a.x, b.z - a.z) - (parts.body.get(foe)?.radius ?? 0.5);
  };
  const skin = (foe, id = me) => Math.min(gap(foe, id), src.strikeAt(game, foe, place(id)).gap); // to the nearest of its parts, as a blade would find it

  /** The next of the foes' blows to land: the frames until it does, and a key of its own; null for none. */
  const due = () => {
    let next = null;
    for (const [id, actor] of parts.actor) {
      if (parts.combatant.get(id)?.faction !== 'enemy' || !actor.move) continue;
      const move = src.moveDef(actor);
      const lands = [move.hit?.window[0], move.sweep?.window[0], move.barrage?.window[0], move.volley?.frame, move.marks?.frame, move.wave?.frame, move.shot?.frame, move.pool?.frame];
      for (const frame of lands) {
        const left = frame - actor.frame;
        if (left >= 6 && !(next?.left <= left)) next = { left, key: `${id}:${actor.move}:${game.frame - actor.frame}` };
      }
    }
    return next;
  };

  /** The one that is to be rolled out of now, or null. */
  const incoming = () => {
    const blow = due();
    return blow && blow.left <= 12 ? blow.key : null;
  };

  /** The stick that leads a body toward a place, as the camera stands. */
  const toward = (id, x, z) => {
    const at = place(id);
    const far = Math.hypot(x - at.x, z - at.z) || 1;
    const [dx, dz] = [(x - at.x) / far, (z - at.z) / far];
    const [sin, cos] = [Math.sin(camera.yaw), Math.cos(camera.yaw)];
    return [dz * sin - dx * cos, -(dx * sin + dz * cos)];
  };

  /** Back toward the middle of the ring, or null while a body is well inside it. */
  const inward = (id) => {
    const at = place(id);
    return Math.hypot(at.x - ring.x, at.z - ring.z) > ring.radius * 0.6 ? toward(id, ring.x, ring.z) : null;
  };

  /** The buttons held and the stick, for one picture of a fight, at the controller of the one whose body is `id`. */
  const play = (own, id, foe) => {
    const stamina = parts.stamina.get(id);
    stamina.value = stamina.max;
    const held = [];
    const far = (shot.companion ? skin : gap)(foe, id);
    let stick = [Math.sin(n / 45) * 0.5, 0]; // it keeps its distance, and goes round
    if (far > shot.keep + 0.6) stick[1] = -1;
    else if (far < shot.keep - 0.8) stick[1] = 0.8;
    const blow = incoming();
    if (blow && !own.dodged.has(blow) && own.roll <= 0) {
      own.dodged.add(blow);
      own.side = shot.companion ? -1 : -own.side; // (with a companion at the right hand, to the left)
      own.roll = 8;
      own.rush = shot.rush;
    }
    if (own.roll > 0) {
      stick = [own.side, -0.15];
      if (own.roll > 5) held.push('b');
      own.roll--;
    } else if (own.rush > 0) {
      stick = [0, far > 1.1 ? -1 : 0];
      if (far < 1.9 && n - own.struck > 9) {
        held.push(own.struck % 3 === 2 ? 'rt' : 'rb');
        own.struck = n;
      }
      own.rush--;
    } else if (n - own.fired > 50 && far > 3 && !shot.companion) { // (the shots are the companion's)
      held.push('x');
      own.fired = n;
    }
    return [held, (own.roll <= 0 && inward(id)) || stick];
  };

  /** The companion's place: at the player's right hand, `companion` metres off, and in a fight a step ahead, so that neither hides the other. */
  const rightHand = () => {
    const { x, z } = place(me);
    const [sin, cos] = [Math.sin(camera.yaw), Math.cos(camera.yaw)];
    const ahead = shot.boss ? 0.8 : 0;
    return { x: x - cos * shot.companion + sin * ahead, z: z + sin * shot.companion + cos * ahead };
  };

  /** Whether both stand free, the companion in its place. */
  const atHand = () => {
    const id = game.coop?.seat.id ?? me;
    const goal = game.coop ? rightHand() : place(me);
    return Math.hypot(goal.x - place(id).x, goal.z - place(id).z) < 0.6 && !parts.actor.get(id).move && !parts.actor.get(me).move;
  };

  /** The companion's: it keeps its place, strikes what is in reach, shoots at what is not, and rolls out and back. */
  const beside = (own, id, foe) => {
    const stamina = parts.stamina.get(id);
    stamina.value = stamina.max;
    const held = [];
    const blow = incoming();
    if (blow && !own.dodged.has(blow) && own.roll <= 0) {
      own.dodged.add(blow);
      own.roll = 8;
    }
    if (own.roll > 0) {
      if (own.roll > 5) held.push('b');
      own.roll--;
      return [held, [0.9, 0]];
    }
    const near = skin(foe, id) < 1.9;
    if (n - own.struck > (near ? 9 : 26) && !due()) {
      held.push(near ? 'rb' : 'x');
      own.struck = n;
    }
    const goal = rightHand();
    const off = Math.hypot(goal.x - place(id).x, goal.z - place(id).z);
    return [held, off > 0.4 ? toward(id, goal.x, goal.z) : [0, 0]];
  };

  /** The companion's controller, as the game would read it off a second pad. */
  const mateButtons = { rb: 'light', rt: 'heavy', b: 'dodge', x: 'shoot' };
  const matePad = (held, [x, y]) => {
    const before = game.coop.input.held;
    const input = src.emptyInput();
    input.moveX = x;
    input.moveY = -y;
    for (const [name, button] of Object.entries(mateButtons)) {
      input.held[button] = held.includes(name);
      input.pressed[button] = input.held[button] && !before[button];
      input.released[button] = !input.held[button] && before[button];
    }
    game.coop.input = input;
  };

  /** A horror with cues holds its ground and strikes nothing of its own: each blow it is told to is begun as its mind begins one (systems/tactics.ts), once its picture has come and it is free. */
  const cue = (foe) => {
    parts.brain.get(foe).cooldown = 600;
    const [at, blow] = (opened && shot.cues[cued]) || [Infinity];
    const actor = parts.actor.get(foe);
    if (n - opened < at || actor.move) return;
    src.startMove(actor, blow);
    cued++;
  };

  const fight = () => {
    const foe = horror();
    if (foe === undefined) return pad([], [0, -1]);
    if (n % 10 === 0) src.setLock(game, foe);
    if (shot.cues) cue(foe);
    pad(...play(hand, me, foe));
    if (!game.coop) return;
    game.coop.lock.target = foe;
    matePad(...beside(second, game.coop.seat.id, foe));
  };

  /** The companion's stick on a walk: the player's own pace, drawn toward its place. */
  const abreast = (id) => {
    const goal = rightHand();
    const off = Math.hypot(goal.x - place(id).x, goal.z - place(id).z) * 0.6;
    const [x, y] = toward(id, goal.x, goal.z);
    return [x * off, PACE + y * off];
  };

  /** And of a walk, `share` of the way through it. */
  const walk = (share) => {
    pad([], [0, PACE]);
    if (game.coop) matePad([], abreast(game.coop.seat.id));
    camera.yaw += (shot.turn ?? 0) / fps;
    if (!shot.mind) return;
    const [from, to] = shot.mind;
    src.setSanity(game, from + (to - from) * Math.min(1, Math.max(0, (share - 0.12) / 0.55)));
  };

  /** One picture's worth of the game, drawn or not. */
  const step = (share = 0) => {
    n++;
    if (cinema.active) {
      cinema.skip();
      pad();
    } else {
      if (!shot.mind) src.setSanity(game, 100);
      if (shot.boss) fight();
      else walk(share);
    }
    tick();
  };

  /** The fight's ring, its horror's arrival passed over, and the first blow it begins with the investigator in reach. */
  const setFight = async () => {
    const layout = src.worldLayout();
    const spawn = layout.spawns.find((s) => s.id === `boss:${shot.boss}`);
    ring = layout.arenas.find((arena) => arena.bosses.includes(shot.boss)) ?? { ...spawn.at, radius: spawn.arena.radius };
    if (shot.boss === 'hastur') { // (he comes only to those who have said his name three times)
      game.overworld.named = 3;
      game.overworld.called.add('hastur');
    }
    const side = shot.side ?? Math.PI;
    const out = ring.radius - 3;
    src.teleport(game, { x: ring.x + Math.sin(side) * out, z: ring.z + Math.cos(side) * out, yaw: side + Math.PI });
    for (let i = 0; i < 400 && (world.pending || horror() === undefined || cinema.active || i < 30); i++) {
      step();
      await breathe();
    }
    if (shot.companion) {
      src.joinCompanion(game);
      parts.health.get(game.coop.seat.id).immortal = true;
    }
    const begins = () => {
      const foe = horror();
      const actor = foe === undefined ? null : parts.actor.get(foe);
      if (shot.cues) return actor && !actor.move && skin(foe) < shot.keep + 1 && atHand();
      return actor?.move && actor.frame < 8 && !hand.roll && !hand.rush && gap(foe) < shot.keep + 3;
    };
    for (let i = 0; i < shot.wait * fps || (i < 25 * fps && !begins()); i++) {
      step();
      if (i % 5 === 0) await breathe();
    }
    opened = n;
  };

  /** The walk's start, its hour and its weather. */
  const setWalk = async () => {
    const sign = src.signPlace(shot.sign);
    src.discover(game, shot.sign);
    const away = Math.atan2(sign.x - sign.rest.x, sign.z - sign.rest.z) + Math.PI;
    const [dx, dz] = shot.from ?? [Math.sin(away) * shot.dist, Math.cos(away) * shot.dist];
    const yaw = shot.way ?? away;
    src.teleport(game, { x: sign.rest.x + dx, z: sign.rest.z + dz, yaw });
    const { start, night } = src.CLOCK;
    game.overworld.hurried = ((((shot.phase - start) * night - game.frame / 60) % night) + night) % night; // the night hurried on to the hour asked
    const kind = shot.weather ?? 'clear';
    Object.assign(game.overworld.weather, { kind, want: kind, amount: kind === 'clear' ? 0 : 1, until: game.frame + 216000 });
    for (let i = 0; i < 400 && (world.pending || i < 45); i++) {
      pad();
      tick();
      await breathe();
    }
    if (shot.companion) {
      src.joinCompanion(game);
      Object.assign(place(game.coop.seat.id), { x: place(me).x - Math.cos(yaw) * shot.companion, z: place(me).z + Math.sin(yaw) * shot.companion });
      for (let i = 0; i < 90; i++) tick(); // the light it steps out of gone
    }
    camera.yaw = camera.prevYaw = yaw + (shot.cam0 ?? 0);
    camera.pitch = camera.prevPitch = 0.14;
    for (let i = 0; i < 20; i++) step();
  };

  window.__film = {
    async set(next) {
      shot = next;
      n = 0;
      opened = 0;
      cued = 0;
      still = 0;
      stopped = null;
      hand = newHand();
      second = newHand();
      if (game.coop) src.leaveCompanion(game);
      drawn(false);
      pad();
      src.setLock(game, null);
      src.setSanity(game, shot.mind?.[0] ?? 100);
      Object.assign(settings, { fxCap: shot.mind ? 1 : 0, camera: shot.lens ?? 0, gore: shot.gore ?? 1 });
      await (shot.boss ? setFight() : setWalk());
      window.scene.traverse(({ geometry, material }) => { // what the game says or leaves beside the picture: the marks over an Elder Sign (signCallViews.ts), the round prints on soft ground (creatureTracks.ts)
        if (material?.uniforms?.uFlow && material.uniforms.uAlpha || geometry?.attributes?.aFan) material.visible = false;
      });
      drawn(true);
      tick(); // the first picture drawn is thrown away: what eases by the picture eases from it
    },
    take(first, count, all) {
      const pictures = [];
      for (let i = 0; i < count; i++) {
        const { x, z } = place(me);
        step((first + i) / all);
        still = !shot.boss && Math.hypot(place(me).x - x, place(me).z - z) < 1 / fps ? still + 1 : 0; // (a walk is twice as fast)
        if (still === 5) stopped ??= first + i - 4;
        pictures.push(window.pipeline.shot().toDataURL('image/png'));
      }
      return pictures;
    },
    stopped: () => stopped,
  };

  for (const id of src.HINT_IDS) game.overworld.told.add(src.HINT_KEPT + id); // no hint over the picture
  settings.rumble = 0;
  parts.health.get(me).immortal = true;
  for (let i = 0; i < 200 && (cinema.active || world.pending || i < 10); i++) { // the waking is passed over, never by a key: a key is a gesture, and a gesture wakes the whole sound engine
    if (cinema.active) cinema.skip();
    tick();
    await breathe();
  }
}
