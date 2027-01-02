/**
 * Photographs the HUD in the states it is read in (2026-12-23): at rest, wounded, spent, each band of the mind, out of rounds, a
 * prompt, a notice, what is followed and what is nearer their strength, a foe locked on to, a horror's fight. The world behind it is drawn once for each scene and then left standing
 * (tools/shot_page.mjs, `blind`), while the HUD goes on being written at sixty frames a second, so a state costs a second or two.
 *
 *   node tools/hud_shots.mjs <out dir> [--url http://localhost:5173] [--size 1280x720] [--clip left|right|bottom] [--lang de] [--quick] [state ...]
 *
 * No states: every one. Needs Playwright with a Chromium, and `npm run dev` running.
 */

import { mkdirSync } from 'node:fs';
import { blind, drawn, openGame, PAGE_FLAGS, pageOptions } from './shot_page.mjs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: hud_shots.mjs <out dir> [--url u] [--size WxH] [--clip c] [state ...]');
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://localhost:5173'); // (as `npm run dev` listens: on a Mac not at 127.0.0.1)
const [width, height] = flag('--size', '1280x720').split('x').map(Number);
const clip = flag('--clip', '');
const taken = new Set(['--url', '--size', '--clip', ...PAGE_FLAGS].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const asked = args.slice(1).filter((a) => !a.startsWith('--') && !taken.has(a));
mkdirSync(out, { recursive: true });

/** Each state: the scene it is seen in, and what holds the investigator so while it is photographed (run in the page every 16 ms; `h` helpers). */
const STATES = {
  rest: { scene: 'sign', hold: { hp: 1, st: 1, san: 100 } },
  quiet: { scene: 'sign', hold: { hp: 1, st: 1, san: 100 }, wait: 14000 },
  wounded: { scene: 'sign', hold: { hp: 0.5, st: 0.35, san: 64, reagent: 2, ammo: 3 } },
  critical: { scene: 'sign', hold: { hp: 0.16, st: 0.08, san: 38, reagent: 2, ammo: 0, laudanum: 2, echoes: 90 } },
  pad: { scene: 'sign', pad: true, hold: { hp: 0.16, st: 0.5, san: 38, reagent: 10, reagentMax: 10, ammo: 0, rounds: 24, oil: 5 } },
  unmoored: { scene: 'sign', hold: { hp: 0.8, st: 0.7, san: 12, laudanum: 0 } },
  rich: { scene: 'sign', hold: { hp: 1, st: 0.9, san: 88, reagent: 10, reagentMax: 10, oil: 5, rounds: 24, echoes: 128450, insight: 27, laudanum: 4 } },
  notice: { scene: 'sign', hold: { hp: 0.9, st: 1, san: 90 }, say: 'The door is sealed. Something on the other side has been waiting for you to try it.', wait: 700 },
  hurt: { scene: 'sign', hold: { hp: 0.9, st: 1, san: 90 }, blow: 34, wait: 260 },
  gain: { scene: 'sign', hold: { hp: 1, st: 1, san: 100, echoes: 212 }, events: [['Echoes', { change: 'earned', amount: 48, total: 212, on: 'foe' }], ['Echoes', { change: 'earned', amount: 64, total: 212, on: 'foe' }]], wait: 200 },
  refused: { scene: 'sign', hold: { hp: 0.6, st: 0, san: 80, reagent: 0, laudanum: 0, oil: 0 }, events: ['stamina', 'reagent', 'laudanum', 'oil'].map((want) => ['Refused', { want }]), wait: 70 },
  buildup: { scene: 'sign', hold: { hp: 0.6, st: 0.6, san: 60, oil: 3, gaze: 0.6, petrify: 0.35 } },
  // the gauges of the afflictions (data/afflictions.ts): filling; several at once, one of them bleeding and being cut again; and one as it takes hold
  ails: { scene: 'sign', hold: { hp: 0.7, st: 0.8, san: 80, ails: { load: { bleed: 0.62, frost: 0.24 }, held: {} } } },
  ailsMany: { scene: 'sign', hold: { hp: 0.4, st: 0.5, san: 45, gaze: 0.5, ails: { load: { bleed: 0.45, delirium: 0.7 }, held: { bleed: 0.8, poison: 0.66, burn: 0.35 } } } },
  ailTakes: { scene: 'sign', hold: { hp: 0.6, st: 0.8, san: 80, ails: { load: { bleed: 0.9 }, held: {} } }, takes: 'bleed', wait: 320 },
  salt: { scene: 'sign', hold: { hp: 1, st: 1, san: 100, oil: 4, salts: { copper: 3, verdigris: 1, potash: 0 }, salt: 'copper' } },
  saltKnown: { scene: 'sign', hold: { hp: 1, st: 1, san: 100, oil: 4, salts: { copper: 0, verdigris: 2, potash: 0 }, salt: 'verdigris', known: ['verdigris'] } },
  loot: { scene: 'sign', hold: { hp: 1, st: 1, san: 100, oil: 5, reagent: 3, rounds: 15, echoes: 1240, insight: 6 }, events: [['LootRefused', { item: 'oil' }], ['Looted', { item: 'reagent', n: 1, worth: 0 }], ['Looted', { item: 'rounds', n: 3, worth: 0 }], ['Looted', { item: 'gold', n: 1, worth: 60 }], ['Echoes', { change: 'earned', amount: 60, total: 1240, on: 'foe' }], ['Looted', { item: 'leaf', n: 1, worth: 0 }]], wait: 500 },
  lootSalts: { scene: 'sign', hold: { hp: 1, st: 1, san: 100, oil: 3, salts: { copper: 3, verdigris: 1, potash: 0 }, salt: 'copper', echoes: 1240, insight: 6 }, events: [['Looted', { item: 'copper', n: 1, worth: 0 }], ['Looted', { item: 'verdigris', n: 1, worth: 0 }], ['Looted', { item: 'ruby', n: 1, worth: 180 }], ['Looted', { item: 'laudanum', n: 1, worth: 0 }], ['Looted', { item: 'star_stone', n: 1, worth: 0 }], ['Notice', { text: 'A STAR-STONE' }]], wait: 500 },
  coopLoot: { scene: 'sign', joined: true, hold: { hp: 1, st: 1, san: 100, oil: 5, reagent: 4, echoes: 1240, insight: 6 }, events: [['Looted', { item: 'reagent', n: 1, worth: 0 }], ['Looted', { item: 'reagent', n: 1, worth: 0, into: 'companion' }], ['Looted', { item: 'rounds', n: 3, worth: 0, into: 'companion' }], ['Looted', { item: 'gold', n: 1, worth: 120 }], ['LootRefused', { item: 'oil' }]], wait: 500 },
  // the companion struck down beside them, and the investigator dead after it: UNMADE alone on the screen (last of all, or what follows is seen under the dark)
  coopDown: { scene: 'sign', joined: true, hold: { hp: 0.7, st: 1, san: 90, bleeds: 29 }, wait: 300 },
  coopUnmade: { scene: 'sign', joined: true, hold: { hp: 0.7, st: 1, san: 90, bleeds: 28 }, events: [['Died', { killer: null, at: { x: 0, y: 0, z: 0 } }]], wait: 1100 },
  lanternBurns: { scene: 'sign', hold: { hp: 0.6, st: 1, san: 100, oil: 3, lantern: { oil: 'olibanum', share: 0.62, flasks: { olibanum: 1, petrol: 1 }, next: 'petrol' }, burnt: ['olibanum'] } },
  // what they follow ends in a horror past them, and what is nearer their strength stands under it: someone behind a lit door, or a favour begun; and the longest notice of a deep land's border
  nearer: { scene: 'sign', hold: { hp: 1, st: 1, san: 100 }, quests: { sleepers: 9, witch_house: 4 }, wait: 600 },
  favour: { scene: 'sign', hold: { hp: 1, st: 1, san: 100 }, quests: { sleepers: 9, witch_house: 4, cold_room: 1 }, wait: 600 },
  border: { scene: 'sign', hold: { hp: 1, st: 1, san: 100 }, quests: { sleepers: 9, witch_house: 4 }, ahead: { land: 'dunwich', nearer: 'hub', wind: 'sw' }, wait: 700 },
  // a star-stone and a shard a foe has left, as the minimap shows them, and a common thing, which it does not
  lootMap: { scene: 'sign', hold: { hp: 1, st: 1, san: 100 }, left: [['star_stone', 14, 9], ['shard', -19, 6], ['gold', 5, -12]], wait: 1500 },
  foe: { scene: 'foe', hold: { hp: 0.7, st: 0.6, san: 80 }, wait: 1200 },
  foeAils: { scene: 'foe', hold: { hp: 0.7, st: 0.6, san: 80, on: 'foe', theirs: { load: { bleed: 0.7 }, held: { poison: 0.55 } } }, wait: 1200 },
  boss: { scene: 'boss', hold: { hp: 0.6, st: 0.5, san: 55, laudanum: 1 }, wait: 1200 },
  bossAils: { scene: 'boss', hold: { hp: 0.6, st: 0.5, san: 55, laudanum: 1, on: 'boss', theirs: { load: { bleed: 0.55, frost: 0.3 }, held: { burn: 0.6 } }, ails: { load: { bleed: 0.5 }, held: {} } }, wait: 1200 },
};
/** What is carried where a state does not say (or a state would show the last one's). */
const USUAL = { reagent: 4, reagentMax: 4, ammo: 6, rounds: 12, laudanum: 2, oil: 0, salts: { copper: 0, verdigris: 0, potash: 0 }, salt: null, lantern: {}, echoes: 0, insight: 0, gaze: 0, petrify: 0 };
const names = asked.length ? asked : Object.keys(STATES);

const { browser, page } = await openGame(base, pageOptions(args));
await page.setViewportSize({ width, height });
await page.evaluate(async () => {
  const { fullOf, clearAilments } = await import('/src/systems/afflictions.ts');
  /** Stands `ails` (shares of a gauge filled, and of what is left of one that holds) on `id`; nothing, and it is well. */
  const ailing = (id, ails) => {
    const g = window.game;
    if (!ails) return clearAilments(g, id);
    const of = (shares, make) => Object.fromEntries(Object.entries(shares).map(([kind, share]) => [kind, make(kind, share)]));
    g.ecs.c.ail.set(id, {
      load: of(ails.load, (kind, share) => share * fullOf(g, id, kind)), touched: of(ails.load, () => g.frame), times: {},
      held: of(ails.held, (_, share) => ({ left: Math.round(share * 1000), total: 1000, by: g.player.id, beat: 30, due: 0, strength: 0 })),
    });
  };
  window.settings.fxCap = 0; // the HUD is what is photographed: no distortion of the picture behind it
  document.querySelectorAll('body > div').forEach((d) => { if (/fx cap|H hides/i.test(d.textContent ?? '')) d.style.display = 'none'; });
  const g = window.game;
  window.__hold = null;
  setInterval(() => {
    const h = window.__hold;
    if (!h) return;
    const [hp, st] = [g.ecs.c.health.get(g.player.id), g.ecs.c.stamina.get(g.player.id)];
    if (!h.free) hp.hp = Math.max(1, Math.round(hp.max * h.hp));
    st.value = st.max * h.st;
    g.mind.sanity = h.san;
    for (const k of ['reagent', 'reagentMax', 'ammo', 'laudanum', 'oil', 'salts', 'salt', 'rounds', 'echoes']) if (h[k] !== undefined) g.player[k] = h[k];
    for (const id of h.known ?? []) g.overworld.told.add(`salt:${id}`);
    for (const id of h.burnt ?? []) g.overworld.told.add(`lantern:${id}`);
    const l = h.lantern;
    if (l && g.player.lantern) Object.assign(g.player.lantern, { oil: l.oil ?? null, left: Math.round((l.share ?? 1) * 75 * 60), hooded: !!l.hooded, next: l.next ?? null, flasks: { olibanum: 0, petrol: 0, sanctuary: 0, river: 0, ghazi: 0, dothur: 0, ...l.flasks } });
    if (h.insight !== undefined) g.mind.insight = h.insight;
    if (h.bleeds && g.coop) g.coop.downed = h.bleeds * 60; // (seconds it has left)
    for (const k of ['gaze', 'petrify']) if (h[k] !== undefined) g.reality[k] = h[k];
    if (!h.taken) ailing(g.player.id, h.ails);
    const whose = h.on === 'foe' ? window.__foe : h.on === 'boss' ? g.ecs.c.fight.keys().next().value : undefined;
    if (whose !== undefined) ailing(whose, h.theirs);
  }, 16);
});

/** Stands the investigator in a scene and draws it once. */
async function scene(name) {
  await blind(page, true);
  await page.evaluate(async (which) => {
    const g = window.game;
    const me = g.ecs.c.transform.get(g.player.id);
    if (which === 'foe') {
      me.yaw += Math.PI; g.camera.yaw += Math.PI; // away from the sign's stone, which would stand between the eye and them
      me.pos.x += Math.sin(me.yaw) * 7; me.pos.z += Math.cos(me.yaw) * 7;
      const { spawnCreature } = await import('/src/systems/creatures.ts');
      const at = { x: me.pos.x + Math.sin(me.yaw) * 5, y: me.pos.y, z: me.pos.z + Math.cos(me.yaw) * 5 };
      for (const [i, id] of ['deep_one', 'ghoul'].entries()) {
        const e = spawnCreature(g, id, { x: at.x + i * 1.6, z: at.z + i * 1.2, yaw: me.yaw + Math.PI });
        if (i === 0) window.__foe = e;
      }
    }
    if (which === 'boss') {
      const { worldLayout } = await import('/src/world/placements.ts');
      const a = worldLayout().arenas.find((p) => p.house) ?? worldLayout().arenas[0];
      window.__arena = a.bosses[0];
      me.pos.x = a.x; me.pos.z = a.z + 6;
      window.__hold = { hp: 1, st: 1, san: 90 };
    }
  }, name);
  for (let i = 0; i < 1200; i++) {
    if (await page.evaluate(() => window.world.pending === 0).catch(() => false)) break;
    await page.waitForTimeout(250);
  }
  for (let i = 0; i < 12; i++) { // a horror's arrival is passed over: the fight is what is photographed
    await page.evaluate(() => window.cinema.active && window.cinema.skip());
    await page.waitForTimeout(250);
  }
  await blind(page, false);
  await drawn(page);
  await blind(page, true);
}

const boxes = { left: { x: 0, y: 0, width: width * 0.32, height: height * 0.4 }, right: { x: width * 0.72, y: 0, width: width * 0.28, height: height * 0.5 }, bottom: { x: 0, y: height * 0.6, width, height: height * 0.4 } };
let standing = '';
for (const name of names) {
  const s = STATES[name];
  if (!s) throw new Error(`no such state: ${name} (${Object.keys(STATES).join(', ')})`);
  if (s.scene !== standing) await scene((standing = s.scene));
  await page.evaluate(async ({ st, usual }) => {
    const coop = await import('/src/systems/coop.ts');
    if (!!st.joined !== !!window.game.coop) (st.joined ? coop.joinCompanion : coop.leaveCompanion)(window.game); // a companion beside them (local co-op), or none
    window.__hold = { ...usual, ...st.hold };
    (await import('/src/core/device.ts')).useDevice(st.pad ? 'pad' : 'keys');
    for (const [id, stage] of Object.entries(st.quests ?? {})) window.game.overworld.quests.set(id, stage);
    if (st.left) {
      const { leaveLoot } = await import('/src/systems/foeLoot.ts');
      const { pos } = window.game.ecs.c.transform.get(window.game.player.id);
      for (const [id, dx, dz] of st.left) leaveLoot(window.game, { id, n: 1, worth: 1 }, { x: pos.x + dx, y: pos.y, z: pos.z + dz });
    }
    if (st.say) window.game.events.emit('Notice', { text: st.say });
    if (st.ahead) { // the longest two notices a border gives, in the language in use (systems/guidance.ts)
      const { story, t } = await import('/src/core/i18n.ts');
      const { getRegion } = await import('/src/data/regions.ts');
      const name = (id) => story(getRegion(id).name);
      const nearer = [t('threat.fit', { realm: name(st.ahead.nearer), wind: t(`wind.${st.ahead.wind}`) }), t('threat.fit.awake')].join(' ');
      for (const text of [t('threat.ahead.beyond', { realm: name(st.ahead.land) }), nearer]) window.game.events.emit('Notice', { text });
    }
    if (window.__foe && st.scene === 'foe') window.game.lock.target = window.__foe;
  }, { st: s, usual: USUAL });
  await page.waitForTimeout(1400);
  if (s.blow) await page.evaluate((n) => {
    const g = window.game;
    window.__hold = { ...window.__hold, hp: (g.ecs.c.health.get(g.player.id).hp - n) / g.ecs.c.health.get(g.player.id).max };
    g.events.emit('Hit', { attacker: -1, target: g.player.id, damage: n, outcome: 'hit' });
  }, s.blow);
  if (s.takes) await page.evaluate(async (kind) => {
    const g = window.game;
    window.__hold = { ...window.__hold, taken: true, free: true };
    (await import('/src/systems/afflictions.ts')).load(g, g.player.id, g.player.id, { kind, load: 1000 });
  }, s.takes);
  if (s.events) await page.evaluate((list) => list.forEach(([name, e]) => window.game.events.emit(name, { entity: window.game.player.id, ...e, ...(e.into === 'companion' && { into: window.game.coop.seat.id }) })), s.events);
  await page.waitForTimeout(s.wait ?? 0);
  await page.screenshot({ path: `${out}/${name}.png`, ...(clip ? { clip: boxes[clip] } : {}) });
  console.log(name);
}
await browser.close();
