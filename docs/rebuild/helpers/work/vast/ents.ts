import { getEntity } from '$S/wt/design/src/data/registry';
import { bodyOf, creatureModel } from '$S/wt/design/src/systems/creatures';
import { createGame } from '$S/wt/design/src/systems/game';
for (const id of ['albino_penguin','elder_thing','gnoph_keh','nameless_city_reptile','yithian','hybrid_mummy','flying_polyp','deep_one','innsmouth_hybrid','star_spawn','cthulhu_cultist','moon_bog_wraith','yithian_archivist','ghatanothoa','shoggoth','cthulhu','colossus_pyramids','rat_swarm','ghoul']) {
  const e: any = getEntity(id); const b = bodyOf(e);
  console.log(id, 'r', b.radius.toFixed(2), 'h', b.height.toFixed(2), 'speed', JSON.stringify(e.speed ?? e.stats?.speed ?? e.move ?? ''));
}
for (const [c, v] of [['shoggoth','boss'],['flying_polyp','boss'],['ghatanothoa',undefined],['colossus_pyramids',undefined],['cthulhu',undefined]] as any) {
  const g: any = createGame({ creature: c, variant: v });
  const ent = [...g.ecs.c.model].find(([, m]: any) => m === creatureModel(c, v))![0];
  const e: any = getEntity(c);
  console.log('\n', c, v, 'body', JSON.stringify(bodyOf(e, v)));
  console.log(g.ecs.c.brain.get(ent)!.def.attacks.map((a: any) => `${a.move}[${a.range.map((q: number) => Math.round(q*10)/10)}]`).join(' '));
}
