/**
 * The store page's fights (2026-12-25): the game as it is played, its own camera over the investigator's shoulder and the HUD over it, a horror
 * alive before him. Each is struck afresh `takes` times, a little nearer and a little further into the fight each time, for the best to be
 * chosen by eye: what the horror does in them is its own.
 *   boss      its id; `far` metres it stands from him at first; `off` radians that the camera is turned past it, so that he does not hide it
 *   phase, bright, mist   as the other shots' (shoot.mjs)
 */
export const FIGHTS = [
  { name: 'fight_rhan_tegoth', boss: 'rhan_tegoth', far: 7, phase: 0.3, bright: 1.4 },
  { name: 'fight_yig', boss: 'yig', far: 6, phase: 0.3, bright: 1.4 },
  { name: 'fight_nug', boss: 'nug', far: 8, phase: 0.3, bright: 1.5 },
  { name: 'fight_martins_beach_horror', boss: 'martins_beach_horror', far: 8.5, phase: 0.1, bright: 1.4 },
];

/** Lays the fight and gives each of its pictures (a PNG, the HUD in it) to `take(png, i)`. */
export async function fight(page, s, take) {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.addStyleTag({ content: '[role=status]{display:none!important}' }); // no lesson over the picture
  const e = await page.evaluate(async (s) => {
    const { stage, game: g } = window;
    const c = g.ecs.c;
    const { priorOf } = await import('/src/systems/sealCount.ts');
    const { HINT_IDS, HINT_KEPT } = await import('/src/data/fieldGuide.ts');
    for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
    const panel = [...document.querySelectorAll('div')].find((d) => d.style.zIndex && d.textContent.includes('relief view'));
    if (panel) panel.style.display = 'none'; // the sliders that ?debug lays over the game
    window.settings.resolution = s.res ?? 2.4;
    window.settings.brightness = s.bright ?? 1.4;
    window.settings.fxCap = 0;
    Object.assign(stage.hold, { phase: s.phase ?? 0.3, weather: s.weather ?? 'clear', amount: 1, sanity: 100, mist: s.mist ?? { low: 0.6, bank: 0.3 } });
    stage.look(null);
    const before = priorOf(s.boss);
    if (before) g.overworld.slain.add(`boss:${before}`);
    g.overworld.watched?.add(s.boss); // its scene has been seen: straight into the fight
    c.health.get(g.player.id).immortal = true;
    const a = stage.arena(s.boss) ?? stage.boss(s.boss);
    const [x, z, fx, fz] = [a.ax ?? a.x, a.az ?? a.z, a.fx ?? Math.sin(a.yaw), a.fz ?? Math.cos(a.yaw)];
    stage.put(x + fx * a.r * 0.6, z + fz * a.r * 0.6, Math.atan2(-fx, -fz));
    await stage.run(7);
    return [...c.fight].find(([, f]) => f.id === s.boss)?.[0];
  }, s);
  if (e === undefined) return false;
  const takes = s.takes ?? 6;
  for (let i = 0; i < takes; i++) {
    await page.evaluate(async ({ e, s, i, takes }) => {
      const { stage, game: g } = window;
      const c = g.ecs.c;
      const way = () => { const [p, q] = [c.transform.get(g.player.id).pos, c.transform.get(e).pos]; return { p, q, to: Math.atan2(q.x - p.x, q.z - p.z) }; };
      const aim = () => { g.camera.yaw = g.camera.prevYaw = way().to + (s.off ?? 0.35); };
      const { p, q, to } = way();
      const far = s.far - (i % 3) * 1.2;
      stage.empty(p.x, p.z, 90, [e]);
      stage.put(q.x - Math.sin(to) * far, q.z - Math.cos(to) * far, to);
      const [mine, its] = [c.health.get(g.player.id), c.health.get(e)];
      mine.hp = Math.round(mine.max * (0.85 - (0.5 * i) / takes));
      its.hp = Math.round(its.max * (0.92 - (0.15 * i) / takes)); // (never so low that its phase changes: that has a scene of its own)
      aim();
      await stage.run(0.6, 1000 / 60);
      aim();
      for (let k = 0; k < 2; k++) await stage.frame();
    }, { e, s, i, takes });
    await take(await page.screenshot({ timeout: 90000 }), i);
  }
  return true;
}
