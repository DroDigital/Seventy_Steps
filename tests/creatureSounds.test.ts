import { describe, expect, it } from 'vitest';
import { ATTACK_SOUNDS, CREATURE_SOUNDS, soundOf, type SoundPick } from '../src/data/creatureSounds';
import { CLIP_SOUNDS } from '../src/data/creatureFoley';
import { CREATURE_SETS } from '../src/data/creatureSets';
import { ENTITIES, getEntity } from '../src/data/registry';
import { SAMPLE_SETS, setOf, VOICE_SAMPLES } from '../src/data/samples';
import { ATTACK_IDS, type AttackId } from '../src/data/schema';
import { voiceIdOf } from '../src/data/voices';
import { attackSound, strikeFrame } from '../src/render/audio/foley';
import { CRITTERS } from '../src/data/fauna';
import { ATTACKS, compileAttack } from '../src/data/attacks';
import { baseOf } from '../src/data/bossMoves';

const voiced = ENTITIES.filter((d) => voiceIdOf(d) !== null);
const enemies = voiced.filter((d) => d.tier !== 'ally');

/** The sounds a pick may draw. */
const idsOf = (p: SoundPick | undefined): readonly string[] => (p === undefined ? [] : typeof p === 'string' ? [p] : p);
const keyOf = (p: SoundPick | undefined): string => idsOf(p).join('+');
const real = (id: string): boolean => (id.includes('.') ? !!(CREATURE_SETS as Record<string, Record<string, unknown>>)[id.split('.')[0]]?.[id.split('.')[1]] : id in SAMPLE_SETS);

/** Every attack a creature may use: its own, each phase of its script, and the links their chains run on into. */
const attacksOf = (id: string): Set<string> => {
  const d = getEntity(id)!;
  const scripts = [d.bossScript, d.eldritchVariant?.bossScript, d.bossVariant?.bossScript]; // (a second body fights by its own: 2026-12-22, the High Priest's)
  const ids = new Set<string>([...d.behavior.attacks, ...scripts.flatMap((s) => s?.phases.flatMap((p) => p.attacks.map((a) => a.id)) ?? []), ...(d.bossVariant?.behavior?.attacks ?? [])]);
  for (const a of [...ids]) for (let f = ATTACKS[a as AttackId]?.follow; f && !ids.has(f); f = ATTACKS[f].follow) ids.add(f);
  return ids;
};

describe('every creature its own sound (round 20: data/creatureSounds.ts)', () => {
  it('every voiced creature has its sounds, and a silent one no cry (its blows alone may sound: 2026-12-21, the night-gaunt); every set they name is recorded', () => {
    for (const d of voiced) expect(soundOf(d.id), d.id).toBeDefined();
    for (const [id, c] of Object.entries(CREATURE_SOUNDS)) {
      if (voiced.some((d) => d.id === id)) continue;
      expect(getEntity(id), `${id} is unknown`).toBeDefined();
      expect([c.call, c.alert, c.hurt, c.die].filter(Boolean), `${id} is silent and cries`).toEqual([]);
      expect(Object.keys(c.attacks ?? {}).length, `${id} is silent and has nothing to sound`).toBeGreaterThan(0);
    }
    for (const [id, c] of Object.entries(CREATURE_SOUNDS)) {
      for (const set of [c.call, c.alert, c.hurt, c.die, c.effort, c.loop, ...Object.values(c.attacks ?? {}), ...Object.values(c.tells ?? {})].flatMap(idsOf)) expect(real(set), `${id}: ${set}`).toBe(true);
      if (voiced.some((d) => d.id === id)) expect([c.hurt, c.die].every(Boolean), `${id} cries when struck and dying`).toBe(true);
      expect(c.pitch[0], id).toBeGreaterThanOrEqual(0.4);
      expect(c.pitch[0], id).toBeLessThanOrEqual(c.pitch[1]);
      expect(c.pitch[1], id).toBeLessThanOrEqual(1.6);
    }
  });

  it('no two enemies share their call, their alert, their cry when struck and their dying', () => {
    const seen = new Map<string, string>();
    for (const d of enemies) {
      const c = soundOf(d.id)!;
      const key = [keyOf(c.call) || `voice:${voiceIdOf(d)}`, keyOf(c.alert ?? c.call) || `voice:${voiceIdOf(d)}`, keyOf(c.hurt), keyOf(c.die)].join('|');
      expect(seen.get(key), `${d.id} sounds as ${seen.get(key)}`).toBeUndefined();
      seen.set(key, d.id);
    }
    expect(seen.size).toBe(enemies.length);
  });

  it('the recorded families are spread: dozens of calls, many cries at a blow and in dying', () => {
    const calls = new Set(enemies.flatMap((d) => idsOf(soundOf(d.id)!.call)));
    const hurts = new Set(enemies.flatMap((d) => idsOf(soundOf(d.id)!.hurt)));
    const deaths = new Set(enemies.flatMap((d) => idsOf(soundOf(d.id)!.die)));
    expect(calls.size).toBeGreaterThanOrEqual(24);
    expect(hurts.size).toBeGreaterThanOrEqual(10);
    expect(deaths.size).toBeGreaterThanOrEqual(5);
    for (const share of [calls, hurts, deaths]) for (const set of share) expect(real(set), set).toBe(true);
  });

  it('the bigger and the older sound lower: the great old ones and the outer gods below the lesser', () => {
    const mean = (tier: string): number => {
      const xs = enemies.filter((d) => d.tier === tier).map((d) => (soundOf(d.id)!.pitch[0] + soundOf(d.id)!.pitch[1]) / 2);
      return xs.reduce((a, b) => a + b, 0) / xs.length;
    };
    expect(mean('great_old_one')).toBeLessThan(mean('greater'));
    expect(mean('greater')).toBeLessThan(mean('lesser'));
    expect(mean('outer_god')).toBeLessThan(mean('lesser'));
    expect(mean('great_old_one')).toBeLessThan(0.7);
  });

  it('a creature’s own sound for a blow is for an attack it has', () => {
    for (const [id, c] of Object.entries(CREATURE_SOUNDS)) {
      for (const attack of Object.keys({ ...c.attacks, ...c.tells })) expect([...attacksOf(id)].some((x) => x === attack || baseOf(x) === attack), `${id} has no ${attack}`).toBe(true); // or a blow of its own built on it (2026-11-24)
    }
    for (const id of Object.keys(ATTACK_SOUNDS)) expect(ATTACK_IDS, id).toContain(id);
    for (const a of Object.values(ATTACK_SOUNDS)) for (const set of idsOf(a!.set)) expect(real(set), set).toBe(true);
  });

  it('a blow sounds as its creature would have it, else as the library does; its frame is where it lands', () => {
    expect(attackSound('deep_one', 'deep_hop')).toMatchObject({ set: 'deep_one.land' }); // its own (2026-12-07: its own hop; 2026-12-25: its own recording)
    expect(attackSound('ghoul', 'lunge')).toMatchObject({ set: 'rip' }); // the library's
    expect(attackSound('shoggoth', 'tentacle_burst')).toMatchObject({ set: 'slime' });
    expect(attackSound('ghoul', 'sweep')).toBeUndefined(); // the whoosh alone
    expect(attackSound(undefined, 'bite')).toMatchObject({ set: 'snap' });
    const stats = getEntity('ghoul')!.stats;
    const bite = compileAttack('bite', stats, 2);
    expect(strikeFrame(bite)).toBe(bite.hit!.window[0]);
    const spit = compileAttack('spit', stats, 2);
    expect(strikeFrame(spit)).toBe(spit.volley!.frame);
    expect(strikeFrame(compileAttack('teleport', stats, 2))).toBeUndefined();
  });

  it('the old voice mapping still covers what a profile leaves out (the pipers and the viol keep their recipes)', () => {
    for (const id of ['zann_window_thing', 'azathoth', 'daemon_pipers']) { // (2026-12-25: the polyps' whistle is recorded, theirs alone)
      const c = soundOf(id)!;
      expect(c.call, id).toBeUndefined();
      expect(VOICE_SAMPLES[voiceIdOf(getEntity(id)!)!], id).toBeUndefined(); // no recording of the recipe: it plays
    }
  });

  it('every standard creature and ally is heard in recordings of its own (2026-12-25): its cries if it has a voice, most of its blows, and more than one take of nearly all', () => {
    const bosses = ENTITIES.filter((d) => ['named', 'great_old_one', 'outer_god'].includes(d.tier));
    const standard = ENTITIES.filter((d) => !bosses.includes(d) && soundOf(d.id));
    expect(standard.length).toBeGreaterThanOrEqual(48);
    for (const d of standard) {
      const c = soundOf(d.id)!;
      const own = (p: SoundPick | undefined): boolean => idsOf(p).some((x) => x.startsWith(`${d.id}.`));
      if (voiceIdOf(d)) expect([c.call, c.alert, c.hurt, c.die].filter(own).length, `${d.id} cries in its own voice`).toBeGreaterThanOrEqual(3);
      const blows = Object.values(c.attacks ?? {});
      if (blows.length) expect(blows.filter(own).length / blows.length, `${d.id}'s blows`).toBeGreaterThanOrEqual(0.4);
    }
    for (const d of bosses) expect(JSON.stringify(soundOf(d.id) ?? {}), d.id).not.toMatch(/"[a-z_]+\.[a-z_]+"/); // (the horrors keep what they had)
    const one = Object.entries(CREATURE_SETS).flatMap(([who, sets]) => Object.entries(sets).filter(([what, s]) => what !== 'loop' && s.takes < 2).map(([what]) => `${who}.${what}`));
    const all = Object.values(CREATURE_SETS).flatMap((sets) => Object.keys(sets).filter((what) => what !== 'loop'));
    expect(one.length / all.length).toBeLessThan(0.2);
  });

  it('every recording of a creature is used: by its cries, its body, its blows, its clips or, for a small life, its cry', () => {
    const used = new Set(Object.values(CREATURE_SOUNDS).flatMap((c) => [c.call, c.alert, c.hurt, c.die, c.effort, c.loop, ...Object.values(c.attacks ?? {}), ...Object.values(c.tells ?? {})].flatMap(idsOf)));
    for (const marked of Object.values(CLIP_SOUNDS)) for (const { set } of Object.values(marked)) used.add(set); // (what its clips mark: a wing's beat)
    for (const [who, sets] of Object.entries(CREATURE_SETS)) {
      for (const what of Object.keys(sets)) expect(used.has(`${who}.${what}`) || (who in CRITTERS && ['call', 'go'].includes(what)), `${who}.${what}`).toBe(true);
    }
  });

  it('a silent creature of the tales is not heard to cry, whatever else of it is', () => {
    for (const id of ['night_gaunt', 'gug', 'being_of_ib', 'venusian_man_lizard', 'star_spawn']) {
      const c = soundOf(id)!;
      expect([c.call, c.alert, c.hurt, c.die, c.effort].filter(Boolean), id).toEqual([]);
    }
    expect(soundOf('night_gaunt')!.loop).toBeUndefined(); // "utterly silent": not even the air about it
    expect(soundOf('martense_degenerate')!.mute).toBe(true); // "so hideously silent"
  });

  it('its own recordings lie where the sampler fetches them, and at a level to be heard', () => {
    const set = setOf('deep_one.call');
    expect(set.files[0]).toBe('foes/deep_one/call1');
    expect(setOf('deep_one.call')).toBe(set); // (the same set each time: the sampler remembers its last take)
    for (const [who, sets] of Object.entries(CREATURE_SETS)) for (const [what, s] of Object.entries(sets)) expect(s.gain > 0.1 && s.gain <= 1, `${who}.${what}`).toBe(true);
  });
});
