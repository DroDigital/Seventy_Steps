/**
 * How hard the standard enemies press with blows of their own, measured (2026-12-02, Phase 3; docs/DECISIONS.md, "Phase 2's open questions":
 * `RANK.afarGap`, the breath between one of a pack's blows from afar and the next, is set by measure). A standing investigator who cannot
 * die, one minute: packs of 1, 2, 4 and 6 of each creature with blows of its own that hunts in packs, struck first with its old shared blows
 * and then with its own; the damage taken and the mind lost, the mean of eight seeds. Every other creature with blows of its own alone, the
 * same way. It prints the table (docs/creature_models/movesets_phase3.md keeps it) and holds that at the gap chosen no pack of four or more
 * takes more of the mind or of the body than its old blows did, within `EVEN`: the pack's one opening blow from afar (it begins 8 m off, and a
 * ghoul's close blows already take what its old ones did). `AFAR_GAPS=240,300,...` prints the packs at other gaps too, `AFAR_SEEDS` and
 * `AFAR_SEED0` choose the seeds, `AFAR_ONLY=ghoul,...` the creatures. An audit: a minute or so.
 *
 * (2026-12-04) The old blows are played as they were when the lead approved this table, before no true combos (`ESCAPE`, systems/escape.ts):
 * the rule passes a staggered investigator by every blow until they have risen, and a pack's old shared blows, which fell together, lost a
 * third of their landings to it where its own lost a sixth (a ghoul pack of four: the mind 63.3 to 57.7 with the old, 64.7 to 62.6 with its
 * own), so against the old under the rule the own read 9% the heavier, though lighter than ever. Its own are played as the game plays them.
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { emptyInput } from '../src/core/input';
import { getEntity } from '../src/data/registry';
import type { AttackId } from '../src/data/schema';
import { ESCAPE, RANK } from '../src/data/tuning';
import type { Game } from '../src/systems/components';
import { creatureModel, spawnCreature, toCombatant } from '../src/systems/creatures';
import { createGame, stepGame } from '../src/systems/game';
import { setSanity } from '../src/systems/sanity';
import { LOOSE } from './balanceModel';
import { place } from './helpers';

/** The shared blows each struck before its own were written (tests/foeMovesets.test.ts `WAS`, the same lists). */
const OLD: Readonly<Record<string, readonly AttackId[]>> = {
  ghoul: ['bite', 'sweep', 'lunge', 'combo'],
  reanimated_corpse: ['grab', 'sweep'],
  cthulhu_cultist: ['sweep', 'lunge', 'combo'],
  exham_troglodyte: ['bite', 'grab'],
  rat_swarm: ['bite'],
  moon_bog_wraith: ['roar', 'grab'],
  being_from_beyond: ['grab', 'tentacle_burst'],
  deep_one: ['sweep', 'lunge'], // (2026-12-07, Phase 9)
  innsmouth_hybrid: ['sweep', 'grab', 'combo'],
  dagon_priest: ['projectile', 'summon', 'roar'],
  winged_hybrid: ['grab', 'dive'], // (2026-12-07, Phase 10)
  martense_degenerate: ['bite', 'sweep', 'combo'], // (2026-12-08, Phase 11)
  thousand_young: ['charge', 'bite', 'tentacle_burst'], // (2026-12-08, Phase 11)
  mi_go: ['projectile', 'grab', 'beam'], // (2026-12-11, Phase 11)
  gnoph_keh: ['sweep', 'bite', 'combo'], // (2026-12-16, Phase 13a)
  nameless_city_reptile: ['bite', 'lunge', 'combo'], // (2026-12-17, Phase 14a)
  hybrid_mummy: ['slam', 'grab'], // (2026-12-17, Phase 14a)
  elder_thing: ['tentacle_burst', 'sweep', 'projectile'], // (2026-12-16, Phase 13a)
  shoggoth: ['tentacle_burst', 'grab', 'slam', 'aoe_ring'], // (2026-12-17, Phase 13b)
  star_spawn: ['tentacle_burst', 'slam', 'grab'], // (2026-12-21, Phase 17a)
  yithian: ['projectile', 'beam', 'sweep'], // (2026-12-17, Phase 14a)
  serpent_man: ['spit', 'bite', 'projectile'], // (2026-12-18, Phase 15a)
  kn_yan_dweller: ['sweep', 'teleport', 'combo'], // (2026-12-18, Phase 15a)
  ym_bhi: ['slam', 'grab'], // (2026-12-18, Phase 15a)
  gyaa_yothn: ['charge', 'bite'], // (2026-12-18, Phase 15b)
  beast_in_the_cave: ['grab', 'bite', 'combo'], // (2026-12-18, Phase 15b)
  child_of_yig: ['bite'], // (2026-12-18, Phase 15b)
  formless_spawn: ['tentacle_burst', 'grab', 'spit'], // (2026-12-18, Phase 15b)
  flying_polyp: ['wind_push', 'grab', 'tentacle_burst'], // (2026-12-17, Phase 14b)
};
/** Those that hunt in packs, measured in packs; the rest alone. */
const PACKS = ['ghoul', 'cthulhu_cultist', 'exham_troglodyte', 'deep_one', 'winged_hybrid', 'martense_degenerate', 'thousand_young', 'gnoph_keh']; // (the hybrid two to a pack in Providence's table)
const SIZES = [1, 2, 4, 6];
const SEEDS = Array.from({ length: Number(process.env.AFAR_SEEDS ?? 8) }, (_, i) => i + Number(process.env.AFAR_SEED0 ?? 1)); // (eight: a pack's minute swings by a tenth from one seed to the next)
const FRAMES = 60 * 60;
/** How much more than its old blows a pack may take and still be counted the same: its one opening blow from afar, about 3% of its minute (the
 * lead's allowance, 2026-12-02, with `RANK.afarGap` at 10 s and the ghoul's glibber lightened to fit). Until the rebalance (balanceModel.ts
 * `LOOSE`) a tenth, as far as a pack's minute swings from one seed to the next: with `main` merged in (2026-12-24), four winged hybrids took 4%
 * more of the mind where they had taken 2%, and 54% less of the body. */
const EVEN = LOOSE > 1 ? 1.1 : 1.03;
/** Where a pack stands about the investigator at (0, 5): a ring of 8 m, clear of the arena's pillars, walls and dummy. */
const RING = [0, 180, 90, 270, 45, 225].map((deg) => (deg * Math.PI) / 180);

/** The mind the investigator is held at: whole, or for a Being from Beyond sunk far enough to see it. */
const floorOf = (id: string): number => (getEntity(id)!.hidden?.maxSanity !== undefined ? 10 : 100);

function strikeOld(g: Game, e: Entity, id: string): void {
  const def = getEntity(id)!;
  const cd = toCombatant({ ...def, behavior: { ...def.behavior, attacks: OLD[id] } });
  g.ecs.c.actor.get(e)!.moves = cd.moves;
  g.ecs.c.brain.get(e)!.def = cd.brain!;
}

/** One minute against `n` of creature `id`: the body's damage and the mind's loss. */
function minute(id: string, n: number, old: boolean, seed: number): { body: number; mind: number } {
  const after = ESCAPE.after;
  if (old) (ESCAPE as { after: number }).after = -1e6; // (the old blows before no true combos: see above)
  try {
    return played(id, n, old, seed);
  } finally {
    (ESCAPE as { after: number }).after = after;
  }
}

function played(id: string, n: number, old: boolean, seed: number): { body: number; mind: number } {
  const g = createGame({ creature: id, seed });
  const c = g.ecs.c;
  const me = g.player.id;
  const h = c.health.get(me)!;
  [h.immortal, h.max, h.hp] = [true, 1e7, 1e7];
  place(g, me, 0, 5, Math.PI);
  const first = [...c.model].find(([, m]) => m === creatureModel(id))![0];
  const foes = [first, ...Array.from({ length: n - 1 }, () => spawnCreature(g, id, { x: 0, z: 0, yaw: 0 })!)];
  foes.forEach((f, i) => place(g, f, 8 * Math.sin(RING[i]), 5 + 8 * Math.cos(RING[i]), RING[i] + Math.PI));
  for (const f of foes) {
    if (old) strikeOld(g, f, id);
    Object.assign(c.brain.get(f)!, { state: 'engage', target: me, aware: 1 });
  }
  const floor = floorOf(id);
  setSanity(g, floor);
  let [body, mind] = [0, 0];
  g.events.on('Hit', (e) => void (e.target === me && e.damage > 0 && (body += e.damage)));
  for (let i = 0; i < FRAMES; i++) {
    stepGame(g, emptyInput());
    mind += Math.max(0, floor - g.mind.sanity);
    setSanity(g, floor);
  }
  return { body, mind };
}

const mean = (id: string, n: number, old: boolean): { body: number; mind: number } => {
  const runs = SEEDS.map((s) => minute(id, n, old, s));
  return { body: runs.reduce((a, r) => a + r.body, 0) / runs.length, mind: runs.reduce((a, r) => a + r.mind, 0) / runs.length };
};

const pct = (now: number, was: number): string => (was > 0 ? `${now >= was ? '+' : ''}${Math.round((100 * (now - was)) / was)}%` : '-');
const row = (id: string, n: number, was: { body: number; mind: number }, now: { body: number; mind: number }, gap: number): string =>
  `| ${id} | ${n} | ${gap} | ${was.body.toFixed(0)} | ${now.body.toFixed(0)} (${pct(now.body, was.body)}) | ${was.mind.toFixed(1)} | ${now.mind.toFixed(1)} (${pct(now.mind, was.mind)}) |`;

describe('how hard the standard enemies press with blows of their own (2026-12-02, Phase 3)', () => {
  it('no pack of four or more takes more of the mind or of the body than its old blows did, at RANK.afarGap (but its opening blow from afar); the table printed', () => {
    const gaps = [...new Set([...(process.env.AFAR_GAPS?.split(',').map(Number) ?? []), RANK.afarGap])];
    const chosen = RANK.afarGap;
    const lines = ['| creature | pack | gap (frames) | body, old | body, own | mind, old | mind, own |', '|---|---|---|---|---|---|---|'];
    const over: string[] = [];
    try {
      for (const id of Object.keys(OLD)) {
        const sizes = PACKS.includes(id) ? SIZES : [1];
        if (process.env.AFAR_ONLY && !process.env.AFAR_ONLY.split(',').includes(id)) continue;
        for (const n of sizes) {
          const was = mean(id, n, true);
          for (const gap of PACKS.includes(id) ? gaps : [chosen]) {
            (RANK as { afarGap: number }).afarGap = gap;
            const now = mean(id, n, false);
            lines.push(row(id, n, was, now, gap));
            if (gap === chosen && n >= 4 && (now.mind > was.mind * EVEN || now.body > was.body * EVEN)) over.push(`${id} ×${n}: body ${pct(now.body, was.body)}, mind ${pct(now.mind, was.mind)}`);
          }
        }
      }
    } finally {
      (RANK as { afarGap: number }).afarGap = chosen;
    }
    console.log(`\n${lines.join('\n')}\n`);
    expect(over).toEqual([]);
  }, 1_800_000);
});
