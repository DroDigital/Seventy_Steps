/**
 * One photograph of the store page's set, as data (tools/page_shots/list.mjs), taken in the running game (2026-12-25).
 *
 * A shot is laid out about its subject, seen from its front: `[a, c]` is `a` metres out along the front and `c` metres to the left of one who
 * looks out from it; a third number is metres over the ground there (or, with `level`, over the subject's own floor).
 *   subject   { monument | sign | arena | boss | at: [x, z, yaw] }, and `front` (radians): the side it is seen from, if not its own front
 *             (the moon stands low in the west, -1.8, as the night begins and at -0.2 as it ends: seen from 1.35 or 2.95 it is behind the subject)
 *   stand     where the investigator is; `face` turns him (radians) off looking at the subject; `walk` seconds he walks before the picture
 *   eye, look the lens and what it looks at; `fov`; `roll`
 *   phase     the place in the night (0 gloaming, 0.3 the deep, 0.86 the false dawn); `weather`, `amount`; `bright` the game's own brightness setting
 *   sanity    the mind (its effects drawn whole); without it the picture is held undistorted
 *   crowd     true: whatever lives about is left there; else it is sent out of the picture
 *   settle    seconds of the game the view is left to ease in
 */
export async function stageShot(page, s) {
  await page.evaluate(async (s) => {
    const { stage } = window;
    const S = s.subject;
    const f = S.monument ? stage.monument(S.monument) : S.arena ? stage.arena(S.arena) : S.sign ? (() => { const p = stage.sign(S.sign); const d = Math.atan2(p.rest.x - p.x, p.rest.z - p.z); return { x: p.x, z: p.z, r: 3, fx: Math.sin(d), fz: Math.cos(d) }; })()
      : S.boss ? (() => { const b = stage.boss(S.boss); return { x: b.x, z: b.z, r: b.r, fx: Math.sin(b.yaw), fz: Math.cos(b.yaw) }; })() : { x: S.at[0], z: S.at[1], r: 0, fx: Math.sin(S.at[2] ?? 0), fz: Math.cos(S.at[2] ?? 0) };
    if (S.front !== undefined) [f.fx, f.fz] = [Math.sin(S.front), Math.cos(S.front)]; // seen from there, not from its own front
    window.settings.resolution = s.res ?? 1.6;
    window.settings.brightness = s.bright ?? 1;
    window.settings.fxCap = s.sanity === undefined ? 0 : 1;
    Object.assign(stage.hold, { phase: s.phase ?? 0.35, weather: s.weather ?? 'clear', amount: s.amount ?? 1, sanity: s.sanity ?? 100 });
    const w = (a, c) => [f.x + f.fx * a - f.fz * c, f.z + f.fz * a + f.fx * c];
    window.__w = w;
    window.__f = f;
    stage.land(f.x, f.z);
    const [mx, mz] = w(...(s.stand ?? [f.r + 6, 0]));
    const yaw = Math.atan2(f.x - mx, f.z - mz) + (s.face ?? 0);
    stage.look(null);
    stage.put(mx, mz, yaw);
    if (!s.crowd) { stage.empty(mx, mz, 110); stage.empty(f.x, f.z, 110); }
    window.game.camera.yaw = window.game.camera.prevYaw = yaw;
    await stage.run(s.settle ?? 3);
    if (s.walk) {
      dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w', bubbles: true }));
      await stage.run(s.walk, 1000 / 60);
    }
    if (!s.crowd) { stage.empty(mx, mz, 110); stage.empty(f.x, f.z, 110); }
  }, s);
}

/** A picture whose lens is known in the world (live.mjs): the investigator put where his feet were in the old frame. */
export async function exactShot(page, s) {
  return page.evaluate(async (s) => {
    const { stage } = window;
    window.settings.resolution = s.res ?? 1.6;
    window.settings.brightness = s.bright ?? 1;
    window.settings.fxCap = s.sanity === undefined ? 0 : 1;
    Object.assign(stage.hold, { phase: s.phase ?? 0.35, weather: s.weather ?? 'clear', amount: s.amount ?? 1, sanity: s.sanity ?? 100, mist: s.mist ?? null });
    stage.look(null);
    stage.land(s.pos[0], s.pos[2]);
    const over = stage.ground(s.pos[0], s.pos[2]);
    const pos = s.at ? [...s.pos] : [s.pos[0], over + s.pos[1], s.pos[2]]; // (without `at`: metres over the ground, and `yaw` and `up`, metres risen in ten ahead)
    const at = s.at ? [...s.at] : [pos[0] + Math.sin(s.yaw) * 10, pos[1] + s.up, pos[2] + Math.cos(s.yaw) * 10];
    const view = { pos, at, fov: s.fov, roll: s.roll ?? 0 };
    const way = Math.atan2(at[0] - pos[0], at[2] - pos[2]);
    for (const id of s.signs ?? []) stage.sign(id); // burning, as one that he has touched
    const [fx, fy, turn] = s.man ?? s.carriage ?? [0.5, 0.9, 0];
    if (s.tall) { // the share of the frame he stood tall gives how far off he was: the lens is raised or lowered until his feet come where they were
      const t = Math.tan((s.fov * Math.PI) / 360), out = 1.8 / (s.tall * 2 * t), side = (fx - 0.5) * 2 * t * (16 / 9) * out;
      const [x, z] = [pos[0] + Math.sin(way) * out - Math.cos(way) * side, pos[2] + Math.cos(way) * out + Math.sin(way) * side];
      const down = Math.atan((fy - 0.5) * 2 * t) - Math.atan2(at[1] - pos[1], Math.hypot(at[0] - pos[0], at[2] - pos[2]));
      const lift = stage.ground(x, z) + Math.tan(down) * out - pos[1];
      pos[1] += lift;
      at[1] += lift;
    }
    const feet = stage.under(view, fx, fy) ?? { x: pos[0] + Math.sin(way) * 5, z: pos[2] + Math.cos(way) * 5, d: 0 };
    stage.put(feet.x, feet.z, way + turn);
    stage.empty(pos[0], pos[2], 120);
    window.game.camera.yaw = window.game.camera.prevYaw = way;
    const barred = s.carriage ? stage.ride() : null;
    await stage.run(s.settle ?? 2.5);
    stage.empty(pos[0], pos[2], 120);
    if (s.man) stage.turn(window.game.player.id, feet.x, feet.z, way + turn);
    if (s.pack) { // the others: [who, metres ahead of him, metres to his right, turned from facing him, its kind], stopped where they come up
      const all = s.pack.map(([who, on, off, face = 0, variant]) => {
        const [x, z] = [feet.x + Math.sin(way) * on - Math.cos(way) * off, feet.z + Math.cos(way) * on + Math.sin(way) * off];
        const e = stage.spawn(who, x, z, Math.atan2(feet.x - x, feet.z - z) + face, variant);
        return { e, x, z, yaw: Math.atan2(feet.x - x, feet.z - z) + face };
      });
      await stage.run(0.4);
      for (const { e } of all) stage.still(e);
      await stage.run(1.2);
      for (const { e, x, z, yaw } of all) stage.turn(e, x, z, yaw);
    }
    stage.look(view);
    await stage.run(0.3);
    for (let i = 0; i < 3; i++) await stage.frame();
    return { feet, over, way, barred };
  }, s);
}

/** The lens laid as the shot says, and the frame drawn; `frames` of them, for the shadows and mirrors to come up to it. */
export async function look(page, s, frames = 4) {
  await page.evaluate(async ({ s, frames }) => {
    const { stage } = window;
    const p = (v) => { const [x, z] = window.__w(v[0], v[1]); return [x, (s.level ? window.__f.y ?? stage.ground(window.__f.x, window.__f.z) : stage.ground(x, z)) + v[2], z]; };
    stage.look({ pos: p(s.eye), at: p(s.look), fov: s.fov ?? 55, roll: s.roll ?? 0 });
    await stage.run(0.4);
    for (let i = 0; i < frames; i++) await stage.frame();
  }, { s, frames });
}

export async function release(page) {
  await page.evaluate(() => dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w', bubbles: true })));
}

/** The picture, spread over 1920 × 1080 with every one of its pixels the same whole size, as the game shows it. */
export async function picture(page, width = 1920) {
  const data = await page.evaluate((width) => {
    const low = window.pipeline.shot();
    if (!width) return low.toDataURL('image/png');
    const big = Object.assign(document.createElement('canvas'), { width, height: Math.round((width * low.height) / low.width) });
    const k = big.getContext('2d');
    k.imageSmoothingEnabled = false;
    k.drawImage(low, 0, 0, big.width, big.height);
    return big.toDataURL('image/png');
  }, width);
  return Buffer.from(data.split(',')[1], 'base64');
}

/**
 * A horror in its own ring, stopped where the picture wants it. Distances are metres about the ring's middle: `[a, c]` is `a` out toward the way in
 * and `c` to the left of one who comes from there.
 *   boss      its id; `at` where it stands, `turn` how far it is turned from facing the way in; `move` the blow it is caught in, `t` seconds into it
 *   eye, aim  the lens [a, c, metres over the floor] and what it looks at (none: laid by the horror's own size, it on the right and he on the left)
 *   far, side how far off the lens is laid, and 1 the horror on the left or -1 on the right; `ahead` how far before the lens he stands, `up` its height
 *   intro     seconds given to its arrival before the lens is laid; `rises` counts them from the moment that it wakes (one caught on its way up)
 *   man       where the investigator stands; `face` turns him off looking at it
 */
export async function bossShot(page, s) {
  return page.evaluate(async (s) => {
    const { stage, game: g } = window;
    const c = g.ecs.c;
    window.settings.resolution = s.res ?? 1.6;
    window.settings.brightness = s.bright ?? 1.25;
    window.settings.fxCap = s.sanity === undefined ? 0 : 1;
    Object.assign(stage.hold, { phase: s.phase ?? 0.3, weather: s.weather ?? 'clear', amount: s.amount ?? 1, sanity: s.sanity ?? 100, mist: s.mist ?? null });
    stage.look(null);
    const ring = stage.arena(s.boss), b = stage.boss(s.boss);
    const [cx, cz, r] = ring ? [ring.x, ring.z, ring.r] : [b.ax, b.az, b.r];
    const [fx, fz] = ring ? [ring.fx, ring.fz] : [Math.sin(b.yaw), Math.cos(b.yaw)];
    const p = (a, k) => [cx + fx * a - fz * k, cz + fz * a + fx * k];
    const out = Math.atan2(fx, fz);
    // what must have come first: the horror before it in the order of the Beyond, and Hastur's own name said three times
    const { priorOf } = await import('/src/systems/sealCount.ts');
    const before = priorOf(s.boss) ?? null;
    if (before) g.overworld.slain.add(`boss:${before}`);
    if (s.boss === 'hastur') { g.overworld.named = 3; g.overworld.called.add('hastur'); }
    stage.put(...p(r * 0.55, 0), out + Math.PI);
    const post = `boss:${s.boss}`, left = g.overworld.alive.get(post);
    if (left !== undefined && !c.fight.has(left)) { g.ecs.despawn(left); g.overworld.alive.delete(post); } // the one that an earlier picture took out of its fight: another comes to its post, asleep
    let e;
    for (let i = 0; (i < 60 || (window.world.pending > 0 && i < 600)) && e === undefined; i++) { await stage.run(0.2); e = [...c.fight].find(([, k]) => k.id === s.boss)?.[0]; }
    e ??= stage.about(cx, cz, r * 1.5).find((n) => n.m === `creature:${s.boss}`)?.id; // (one that has not woken to him yet)
    if (e === undefined) return { none: s.boss, near: stage.about(cx, cz, 40).slice(0, 4), before };
    // Out of its fight and of its mind: a horror that hunts nobody is put back to sleep at every step, and what sleeps is not drawn (systems/bossFight.ts,
    // `isUnroused`). Without its fight it is awake for good, and comes into view, or up out of the ground, from then on.
    const wake = () => { stage.still(e); c.fight.delete(e); };
    if (s.rises) { // (seen asleep first, or he is already up)
      stage.still(e);
      const f = c.fight.get(e);
      if (f) f.engaged = false;
      await stage.run(0.1);
      wake();
      g.events.emit('BodyAct', { entity: e, act: 'arrive' }); // what the scene of its arrival bids it do, and that scene is shown once a save
    }
    await stage.run(s.intro ?? 3.5);
    if (!s.rises) {
      const slept = !c.fight.get(e)?.engaged;
      wake();
      if (slept) await stage.run(6);
    }
    const body = c.body.get(e), t = c.transform.get(e), h = body.height, floor = ring ? stage.ground(cx, cz) : t.pos.y;
    const lift = Math.max(0, t.pos.y - floor);
    const far = s.far ?? Math.min(r * 1.5, Math.max(8.5, h * 1.25 + body.radius * 0.6)), side = s.side ?? 1;
    const [ba, bc] = s.at ?? [Math.max(-r * 0.5, Math.min(0, r * 0.92 - far)), 0];
    const [bx, bz] = p(ba, bc);
    const T = Math.tan(((s.fov ?? 58) * Math.PI) / 360);
    const eye = s.eye ?? [ba + far, bc - side * (s.off ?? 0.13) * 2 * T * (16 / 9) * far, s.up ?? 1.35];
    const [ex, ez] = p(eye[0], eye[1]);
    const pos = [ex, (ring ? stage.ground(ex, ez) : floor) + eye[2], ez];
    const aim = s.aim ?? [eye[0] - 10, eye[1], eye[2] + Math.min(4.2, 0.9 + h * 0.07)];
    const [ax, az] = p(aim[0], aim[1]);
    const at = [ax, (ring && !s.aim ? pos[1] - eye[2] : floor) + aim[2], az];
    const ahead = s.ahead ?? 4.8, man = s.man ?? [eye[0] - ahead, eye[1] - side * 0.28 * ahead];
    const [mx, mz] = p(...man);
    const look = Math.atan2(bx - mx, bz - mz) + (s.face ?? 0);
    const stand = () => { stage.turn(e, bx, bz, out + (s.turn ?? 0), (ring ? stage.ground(bx, bz) : floor) + lift); };
    stand();
    stage.put(mx, mz, look);
    stage.empty(mx, mz, 110, [e]);
    g.camera.yaw = g.camera.prevYaw = Math.atan2(at[0] - pos[0], at[2] - pos[2]);
    await stage.run(s.settle ?? 1.5);
    stand();
    stage.turn(g.player.id, mx, mz, look);
    stage.look({ pos, at, fov: s.fov ?? 58, roll: s.roll ?? 0 });
    if (s.move) { stage.fire(e, s.move); await stage.run(s.t ?? 0.5, 1000 / 60); } else await stage.run(0.3);
    for (let i = 0; i < 3; i++) await stage.frame();
    return { e, h, rad: body.radius, r, roof: !ring, far, at: [ba, bc], eye, aim, man, moves: stage.moves(e) };
  }, s);
}

/**
 * The pictures of a GIF, once its shot is laid: `frames` of them, `ms` of the game's time apart, each given to `take(png, i)` as it is drawn.
 *   sanity    [[second, sanity], ...]: his mind through it, straight from each to the next
 *   push      metres that the lens goes in along its way from the first picture to the last; `pan` radians that it turns (+ to the left), `rise` metres up
 *   moves     [[second, blow], ...]: the blows that the horror `e` strikes (one still in its last is let finish)
 */
export async function film(page, s, take) {
  const [frames, ms] = [s.frames ?? 48, s.ms ?? 80];
  await page.evaluate(({ s, total }) => {
    const { stage } = window;
    const from = stage.view();
    const way = Math.atan2(from.at[0] - from.pos[0], from.at[2] - from.pos[2]);
    const reach = Math.hypot(from.at[0] - from.pos[0], from.at[2] - from.pos[2]);
    const ease = (t) => t * t * (3 - 2 * t);
    stage.look((t) => {
      const k = ease(Math.min(1, t / total));
      const [on, turned, up] = [(s.push ?? 0) * k, way + (s.pan ?? 0) * k, (s.rise ?? 0) * k];
      const pos = [from.pos[0] + Math.sin(way) * on, from.pos[1] + up, from.pos[2] + Math.cos(way) * on];
      return { ...from, pos, at: [pos[0] + Math.sin(turned) * reach, from.at[1] + up, pos[2] + Math.cos(turned) * reach] };
    });
  }, { s, total: (frames * ms) / 1000 });
  for (let i = 0; i < frames; i++) {
    const data = await page.evaluate(async ({ s, t, ms }) => {
      const { stage } = window;
      if (s.sanity?.length) {
        const n = s.sanity.findIndex(([at]) => at > t);
        const [a, b] = n < 0 ? [s.sanity.at(-1), s.sanity.at(-1)] : [s.sanity[Math.max(0, n - 1)], s.sanity[n]];
        stage.hold.sanity = b[0] > a[0] ? a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]) : b[1];
      }
      for (const [at, move] of s.moves ?? []) if (at <= t && at > t - ms / 1000) stage.fire(s.e, move);
      const { pos } = window.game.ecs.c.transform.get(window.game.player.id);
      stage.empty(pos.x, pos.z, 110, s.e === undefined ? [] : [s.e]); // (a mind this far gone calls others up)
      await stage.run((ms - 20) / 1000, 20);
      await stage.frame(20);
      return stage.png();
    }, { s, t: (i * ms) / 1000, ms });
    await take(Buffer.from(data.split(',')[1], 'base64'), i);
  }
}

/**
 * A place, with him small before it: he on one third of the frame and it on the other, the lens low behind him and tilted so that its top is in.
 *   monument | sign | xz   what is looked at: a monument (src/data/monuments.ts), a sign, or a spot [x, z] with `front`, the way it faces
 *   bear      radians round it from its front, `far` metres from it (none: by its height), `side` 1 it on the right, -1 on the left
 *   up        the lens over the ground, `ahead` how far off he stands, `man` false: nobody
 */
export async function placeShot(page, s) {
  const laid = await page.evaluate((s) => {
    const { stage } = window;
    const m = s.monument ? stage.monument(s.monument) : s.sign ? stage.sign(s.sign) : { x: s.xz[0], z: s.xz[1], fx: Math.sin(s.front ?? 0), fz: Math.cos(s.front ?? 0) };
    const [r, top] = [s.r ?? m.r ?? 3, s.top ?? m.top ?? 4];
    const out = Math.atan2(m.fx ?? 0, m.fz ?? 1) + (s.bear ?? 0);
    const far = s.far ?? Math.max(r + 9, top * 1.55 + r * 0.5);
    const T = Math.tan(((s.fov ?? 58) * Math.PI) / 360);
    const side = s.side ?? 1;
    // the lens's way: turned off it, so that it stands on its third
    const turned = Math.atan(side * (s.off ?? 0.15) * 2 * T * (16 / 9));
    const [x, z] = [m.x + Math.sin(out) * far, m.z + Math.cos(out) * far];
    const way = out + Math.PI + turned;
    const y = stage.ground(x, z) + (s.up ?? 1.5);
    const base = stage.ground(m.x, m.z);
    // the frame's upper edge a little over its top
    const over = Math.atan2(base + top * 1.12 - y, far);
    const tilt = s.tilt ?? Math.max(0.03, over - Math.atan(T));
    return { pos: [x, y, z], at: [x + Math.sin(way) * 10, y + Math.tan(tilt) * 10, z + Math.cos(way) * 10], fov: s.fov ?? 58, m, far, top, r, way, tilt };
  }, s);
  const { pos, at, fov, tilt } = laid;
  // where his feet come: as far ahead as asked, on his third, on the level (then seven seconds: a realm's colours come over the last one's in five)
  const T = Math.tan((fov * Math.PI) / 360), ahead = s.ahead ?? 5.2;
  const fy = 0.5 + Math.tan(Math.atan2(s.up ?? 1.5, ahead) + tilt) / (2 * T);
  const stood = s.man === false ? [0.5, 3, 0] : [s.fx ?? 0.5 - (s.side ?? 1) * 0.16, Math.min(0.97, fy), s.turn ?? (s.side ?? 1) * -0.25];
  const got = await exactShot(page, { settle: 7, ...s, pos, at, fov, man: stood });
  return { ...laid, ...got };
}

/** Any shot of the lists, by what it says: a horror's, one whose lens is known, or a place's. */
export const take = (page, s) => (s.boss ? bossShot : s.pos ? exactShot : placeShot)(page, s);
