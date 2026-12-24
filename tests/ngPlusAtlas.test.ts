import { describe, expect, it } from 'vitest';
import { POIS } from '../src/data/pois';
import { REGIONS } from '../src/data/regions';
import { START_SIGN } from '../src/data/sites';
import { PLAYER } from '../src/data/tuning';
import { discover, signPlace, travel } from '../src/systems/checkpoints';
import { carryOf, NG_ATLAS_KEPT, parseCarry } from '../src/systems/cycles';
import { DEMO } from '../src/systems/demo';
import { explore, exploredShare, isExplored } from '../src/systems/exploration';
import { createWorldGame } from '../src/systems/game';
import { grantKeepsake, hasKeepsake, keepsakes, relicSlots } from '../src/systems/keepsakes';
import { poiSite } from '../src/systems/pois';
import { storeCarry, takeCarry } from '../src/systems/records';
import { boon, grant, owned as ownedRelics, slotsOf as relicSlotsOf, wear } from '../src/systems/relics';
import { parseSave, snapshot } from '../src/systems/save';
import { gatherMarks } from '../src/ui/mapMarks';
import { knownRealms, realmAnchor, realmHere } from '../src/ui/mapRealms';
import { litSigns } from '../src/ui/mapTravel';
import { realmOf } from '../src/world/mapData';
import { worldLayout } from '../src/world/placements';
import { regionRect } from '../src/world/worldMap';
import { goTo, run } from './worldHelpers';

const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
};

describe('NG+ Elder Signs, explored maps and fast travel', () => {
  it('carries previously activated Elder Signs and explored maps into NG+ and lets the player fast-travel to them', () => {
    const g = createWorldGame();
    const rlyehSign = signPlace('rlyeh_door')!;
    const arkhamSign = signPlace('arkham_streets')!;
    const beyondSign = signPlace('beyond_threshold')!;
    const yuggothRect = regionRect(REGIONS.find((r) => r.id === 'yuggoth')!);
    const yuggothSpot = { x: yuggothRect.x0 + 120, z: yuggothRect.z0 + 120 };

    discover(g, arkhamSign.id);
    discover(g, rlyehSign.id);
    discover(g, beyondSign.id);
    explore(g.overworld!.explored, arkhamSign);
    explore(g.overworld!.explored, rlyehSign);
    explore(g.overworld!.explored, yuggothSpot); // explored without lighting a sign in Yuggoth

    const store = memory();
    expect(storeCarry(store, carryOf(g))).toBe(true);
    const next = createWorldGame({ carry: takeCarry(store)! });

    expect(next.player.cycle).toBe(1);
    expect(next.overworld!.told.has(NG_ATLAS_KEPT)).toBe(true);
    expect([...next.overworld!.discovered].sort()).toEqual([START_SIGN, arkhamSign.id, beyondSign.id, rlyehSign.id].sort());
    expect(next.overworld!.discovered.has('mountains_camp')).toBe(false);

    expect(isExplored(next.overworld!.explored, arkhamSign.x, arkhamSign.z)).toBe(true);
    expect(isExplored(next.overworld!.explored, rlyehSign.x, rlyehSign.z)).toBe(true);
    expect(isExplored(next.overworld!.explored, yuggothSpot.x, yuggothSpot.z)).toBe(true);
    expect(exploredShare(next.overworld!.explored, REGIONS.find((r) => r.id === 'mountains')!)).toBe(0);

    const realms = knownRealms(next, realmHere(next));
    expect(realms).toContain(realmOf('rlyeh'));
    expect(realms).toContain(realmOf('beyond'));
    expect(realms).toContain(realmOf('yuggoth'));
    expect(realms).not.toContain(realmOf('mountains'));

    const rlyeh = realmOf('rlyeh');
    expect(litSigns(next, rlyeh, realmAnchor(next, rlyeh)).map((s) => s.id)).toEqual([rlyehSign.id]);
    const view = { cx: rlyehSign.x, cz: rlyehSign.z, scale: 1, w: 800, h: 600 };
    const marks = gatherMarks(next, view, rlyeh, true, 10, 1).marks;
    expect(marks.find((m) => m.kind === 'sign' && m.place?.id === rlyehSign.id)?.state.lit).toBe(true);

    expect(travel(next, rlyehSign.id)).toBe(true);
    expect(next.overworld!.sign).toBe(rlyehSign.id);
    expect(next.ecs.c.transform.get(next.player.id)!.pos).toMatchObject({ x: rlyehSign.rest.x, z: rlyehSign.rest.z });
    expect(travel(next, beyondSign.id)).toBe(true);
    expect(next.overworld!.sign).toBe(beyondSign.id);
    expect(travel(next, 'mountains_camp')).toBe(false);

    // Saving and reloading a carried NG+ run keeps its exact carried atlas instead of unlocking unexplored regions.
    const reloaded = createWorldGame({ save: parseSave(JSON.stringify(snapshot(next)))! });
    expect(reloaded.overworld!.discovered.has(rlyehSign.id)).toBe(true);
    expect(reloaded.overworld!.discovered.has('mountains_camp')).toBe(false);
    expect(isExplored(reloaded.overworld!.explored, yuggothSpot.x, yuggothSpot.z)).toBe(true);
    expect(exploredShare(reloaded.overworld!.explored, REGIONS.find((r) => r.id === 'mountains')!)).toBe(0);

    // A further journey (NG+2) accumulates newly discovered signs and ground on top of the previous journey's.
    const mountainSign = signPlace('mountains_camp')!;
    discover(reloaded, mountainSign.id);
    explore(reloaded.overworld!.explored, mountainSign);
    const ng2 = createWorldGame({ carry: parseCarry(JSON.parse(JSON.stringify(carryOf(reloaded))))! });
    expect(ng2.player.cycle).toBe(2);
    expect(ng2.overworld!.discovered.has(rlyehSign.id)).toBe(true);
    expect(ng2.overworld!.discovered.has(mountainSign.id)).toBe(true);
    expect(isExplored(ng2.overworld!.explored, mountainSign.x, mountainSign.z)).toBe(true);
    expect(isExplored(ng2.overworld!.explored, yuggothSpot.x, yuggothSpot.z)).toBe(true);
  });

  it('sanitizes damaged discovered and explored fields in a stored carry', () => {
    const g = createWorldGame();
    const raw = { ...carryOf(g), discovered: ['hub_quad', 'arkham_streets', 'arkham_streets', 'not_a_sign', 7], explored: { hub: 'AAAA', bad: 42 } };
    const parsed = parseCarry(raw)!;
    expect(parsed.discovered).toEqual(['hub_quad', 'arkham_streets']);
    expect(parsed.explored).toEqual({ hub: 'AAAA' });
  });

  it('retrospectively restores all Elder Signs, maps and fast travel for players already in an NG+ run', () => {
    const fresh = createWorldGame();
    const legacyNgSave = {
      ...snapshot(fresh),
      cycle: 1,
      discovered: [START_SIGN],
      explored: {},
      told: ['hints:kept', 'ng:hint'], // no NG_ATLAS_KEPT marker
    };

    const loaded = createWorldGame({ save: parseSave(JSON.stringify(legacyNgSave))! });
    expect(loaded.player.cycle).toBe(1);
    expect(loaded.overworld!.sign).toBe(START_SIGN);
    expect(loaded.overworld!.told.has(NG_ATLAS_KEPT)).toBe(true);

    const playableSigns = worldLayout().signs.filter((s) => !__DEMO__ || DEMO.regions.has(s.region));
    const playableRegions = REGIONS.filter((r) => !__DEMO__ || DEMO.regions.has(r.id));
    for (const s of playableSigns) expect(loaded.overworld!.discovered.has(s.id), s.id).toBe(true);
    for (const r of playableRegions) expect(exploredShare(loaded.overworld!.explored, r), r.id).toBe(1);

    const realms = knownRealms(loaded, realmHere(loaded));
    for (const r of playableRegions) expect(realms, r.id).toContain(realmOf(r.id));

    for (const s of playableSigns) {
      expect(travel(loaded, s.id), s.id).toBe(true);
      expect(loaded.overworld!.sign).toBe(s.id);
    }

    // A pending carry stored by an older build (without discovered/explored) also restores retrospectively.
    const legacyCarry = parseCarry({ cycle: 2 })!;
    const fromLegacyCarry = createWorldGame({ carry: legacyCarry });
    expect(fromLegacyCarry.overworld!.told.has(NG_ATLAS_KEPT)).toBe(true);
    for (const s of playableSigns) expect(fromLegacyCarry.overworld!.discovered.has(s.id), s.id).toBe(true);
    for (const r of playableRegions) expect(exploredShare(fromLegacyCarry.overworld!.explored, r), r.id).toBe(1);
  });

  it('leaves first-journey saves untouched and respects demo boundaries on retrospective restoration', () => {
    const first = createWorldGame();
    const loadedFirst = createWorldGame({ save: parseSave(JSON.stringify(snapshot(first)))! });
    expect(loadedFirst.player.cycle).toBe(0);
    expect(loadedFirst.overworld!.told.has(NG_ATLAS_KEPT)).toBe(false);
    expect([...loadedFirst.overworld!.discovered]).toEqual([START_SIGN]);
    expect(loadedFirst.overworld!.explored.size).toBe(0);

    const legacyDemoNg = { ...snapshot(first), cycle: 1, discovered: [START_SIGN], explored: {}, told: [] };
    const loadedDemo = createWorldGame({ save: parseSave(JSON.stringify(legacyDemoNg))!, demo: true });
    expect(loadedDemo.overworld!.told.has(NG_ATLAS_KEPT)).toBe(true);
    for (const s of worldLayout().signs) {
      expect(loadedDemo.overworld!.discovered.has(s.id), s.id).toBe(DEMO.regions.has(s.region));
    }
    for (const r of REGIONS) {
      expect(exploredShare(loadedDemo.overworld!.explored, r), r.id).toBe(DEMO.regions.has(r.id) ? 1 : 0);
    }
  });

  it('carries found keepsakes, relics and the worn relic loadout into NG+ without respawning owned keepsakes', () => {
    const g = createWorldGame();
    grantKeepsake(g, 'silverChain'); // adds a 3rd relic slot
    grantKeepsake(g, 'sextonBelt');
    grant(g, 'starHook');
    grant(g, 'heartwood');
    grant(g, 'drownedLung');
    grant(g, 'blackCoin');
    // Wear two relics and deliberately leave the middle slot empty, using the 3rd slot from silverChain.
    expect(wear(g, 0, 'heartwood')).toBe(true);
    expect(wear(g, 1, null)).toBe(true);
    expect(wear(g, 2, 'starHook')).toBe(true);

    const store = memory();
    expect(storeCarry(store, carryOf(g))).toBe(true);
    const next = createWorldGame({ carry: takeCarry(store)! });

    expect(keepsakes(next)).toEqual(['sextonBelt', 'silverChain']);
    expect(hasKeepsake(next, 'sextonBelt')).toBe(true);
    expect(hasKeepsake(next, 'silverChain')).toBe(true);
    expect(relicSlots(next)).toBe(3);
    expect(ownedRelics(next).sort()).toEqual(['blackCoin', 'drownedLung', 'heartwood', 'starHook']);
    expect(relicSlotsOf(next)).toEqual(['heartwood', null, 'starHook']);

    // Relic health/stamina boons are applied immediately and the investigator starts full.
    const h = next.ecs.c.health.get(next.player.id)!;
    const st = next.ecs.c.stamina.get(next.player.id)!;
    expect(boon(next, 'health')).toBeCloseTo(1.15, 5);
    expect(boon(next, 'dealt')).toBeCloseTo(1.1, 5);
    expect(h.hp).toBe(h.max);
    expect(st.value).toBe(st.max);
    expect(h.max).toBe(Math.round(PLAYER.hp * 1.15));

    // A keepsake already carried is not spawned again at its POI in NG+.
    const site = poiSite(POIS.find((p) => p.keep === 'sextonBelt')!.id)!;
    goTo(next, site.keep!.x + 15, site.keep!.z);
    run(next, 20);
    expect([...next.ecs.c.tome.values()].filter((x) => x.keep === 'sextonBelt')).toEqual([]);

    // Sanitizes damaged keepsakes/relics/wornRelics in a stored carry.
    const parsed = parseCarry({
      ...carryOf(next),
      keepsakes: ['silverChain', 'silverChain', 'no_such', 5],
      relics: ['starHook', 'starHook', 'fake_relic'],
      wornRelics: ['starHook', 'starHook', 'blackCoin', 'fake_relic', null],
    })!;
    expect(parsed.keepsakes).toEqual(['silverChain']);
    expect(parsed.relics).toEqual(['starHook']);
    expect(parsed.wornRelics).toEqual(['starHook', null, null, null, null]);
  });
});
