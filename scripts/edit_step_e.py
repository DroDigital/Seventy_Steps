import sys
ROOT='/home/user/Seventy_Steps/'
def edit(path, pairs):
    p=ROOT+path; s=open(p).read()
    for old,new in pairs:
        n=s.count(old)
        if n!=1: sys.exit(f'{path}: {n} times: {old[:90]!r}')
        s=s.replace(old,new)
    open(p,'w').write(s)
edit('src/main.ts',[
("""        step.update(camera.position, views.flame, lantern);
        portals.update(""","""        portals.update("""),
("""        pharaoh?.update(alpha);
        lights.update(""","""        step.update(camera.position, views.flame, lantern);
        pharaoh?.update(alpha);
        lights.update("""),
])
edit('tools/gates/studio.ts',[
("""import { lightNight } from '../../src/render/lantern';
""","""import { fovOf, placeCamera } from '../../src/render/followCamera';
import { lightNight, placeLantern } from '../../src/render/lantern';
"""),
("""  const at = g.ecs.c.transform.get(g.player.id)!.pos;
  mist.snap();
""","""  const at = g.ecs.c.transform.get(g.player.id)!.pos;
  for (const o of actors.walkers()) o.visible = walks;
  mist.snap();
"""),
("""  worldUniforms.uLanternPos.value.set(at.x, floorY + 0.9, at.z);
  portals.update(clock, camera.position, false);
  lights.update(camera.position, clock, null, { x: at.x, y: floorY + 1.25, z: at.z }, 0);
""","""  if (walks) {
    placeLantern(g, 1);
    if (g.player.mount.active && actors.flame) worldUniforms.uLanternPos.value.copy(actors.flame);
    worldUniforms.uFlamePos.value = actors.flame ?? worldUniforms.uLanternPos.value;
    step.update(camera.position, actors.flame, lanternGain(g, 1));
  } else worldUniforms.uLanternPos.value.set(at.x, floorY + 0.9, at.z);
  portals.update(clock, camera.position, false);
  lights.update(camera.position, clock, walks ? actors.flame : null, { x: at.x, y: floorY + 1.25, z: at.z }, walks ? actors.flameCover(camera.position) : 0);
"""),
("""export interface Shot { gate: string; view: number[]; me?: number[]; flare?: string; frames?: number; dt?: number; gain?: number; warm?: number; scale?: number }

/** One picture: `view` a:c:h:ta:tc:th as tools/gate_shots.mjs has it; `me`, where the investigator stands (a, c); `warm` how many seconds go by first. */
async function shoot(s: Shot): Promise<string> {
  const t = stand(s.gate);
""","""export interface Shot { gate: string; view: number[] | null; me?: number[]; flare?: string; walk?: string; frames?: number; dt?: number; gain?: number; warm?: number; scale?: number }

/**
 * The investigator walks up to the gate and in, as in the game, on the game's own steps: `how` is seconds since the step into it (below 0: before it), then, after a colon each, what they ride, `back` for from behind it,
 * and how far across its opening they go.
 */
function walkIn(id: string, how: string): void {
  const [seconds, ...rest] = how.split(':');
  const rides = rest.find((r) => ['grey', 'automobile', 'chariot'].includes(r));
  const [side, across] = [rest.includes('back') ? -1 : 1, Number(rest.find((r) => /^-?[.\\d]+$/.test(r)) ?? 0)];
  const gate = gatePlace(id)!;
  const yaw = yawOfDir(gate.face);
  const pace = rides ? 7 : 4.2;
  const far = 0.6 + pace * Math.max(1.2, 0.6 - Number(seconds)); // so much of a run-up that their stride is what it is there
  const [fx, fz] = [Math.sin(yaw) * side, Math.cos(yaw) * side];
  g.player.gatePass = null;
  if (g.player.mount.active) toggleMount(g);
  for (const s of worldLayout().gates) g.overworld!.told.add(`deep:${realmAt(s.x, s.z)?.id}`); // (none of them holds a newcomer at its veil)
  teleport(g, { x: gate.x + fx * far + Math.cos(yaw) * across, z: gate.z + fz * far - Math.sin(yaw) * across, yaw: Math.atan2(-fx, -fz) });
  g.camera.yaw = g.camera.prevYaw = Math.atan2(-fx, -fz);
  for (let k = 0; k < 40; k++) stepGame(g, emptyInput());
  if (rides) {
    g.player.mount.selected = rides as never;
    g.overworld!.quests.done.add('borrowed_reins');
    toggleMount(g);
  }
  let [since, left] = [NaN, 900];
  while (left-- > 0) {
    const input = emptyInput();
    input.moveY = 1;
    const to = (gate.x + Math.cos(yaw) * across - g.ecs.c.transform.get(g.player.id)!.pos.x) * -fx + (gate.z - Math.sin(yaw) * across - g.ecs.c.transform.get(g.player.id)!.pos.z) * -fz; // metres to the pane
    if (Number.isNaN(since) && Number(seconds) < 0 && to <= 0.6 - pace * Number(seconds)) break;
    stepGame(g, input);
    clock += 1 / 60;
    actors.update(1, g.frame / 60, false);
    step.update(camera.position, actors.flame, lanternGain(g, 1));
    portals.update(clock, camera.position, false);
    particles.update(clock, camera);
    if (g.player.gatePass) since = Number.isNaN(since) ? 0 : since + 1 / 60;
    if (since >= Number(seconds) - 1e-6) break;
  }
}

/** One picture: `view` a:c:h:ta:tc:th as tools/gate_shots.mjs has it (none: the game's own camera, behind the investigator); `me`, where the investigator stands (a, c); `warm` how many seconds go by first; `walk`: `walkIn`. */
async function shoot(s: Shot): Promise<string> {
  const t = stand(s.gate);
  walks = !!s.walk;
  if (s.walk) {
    for (let k = 0; k < 40 && !portalWindow(t.id); k++) await new Promise((r) => setTimeout(r, 50));
    camera.position.set(t.x, t.y + 2, t.z);
    walkIn(t.id, s.walk);
    s = { ...s, me: undefined, warm: 0 };
    if (!s.view) {
      placeCamera(camera, g, 1);
      camera.fov = fovOf(g, 1);
      camera.updateProjectionMatrix();
      return picture(s, t);
    }
  }
  s = { ...s, view: s.view ?? [4.6, -0.9, 1.75, 0, 0, 2.15] };
"""),
("""  const [a, c, h, ta, tc, th] = s.view;
""","""  const [a, c, h, ta, tc, th] = s.view as [number, number, number, number, number, number];
"""),
("""  const [mx, mz] = at(...((s.me ?? [a + Math.sign(a || 1) * 1.2, c + 1]) as [number, number]));
  const tr = g.ecs.c.transform.get(g.player.id)!;
  Object.assign(tr.pos, { x: mx, y: t.y, z: mz });
  pipeline.resize(true, s.scale ?? 1.6);
  (window as { __region?: string }).__region = t.region;
  for (let k = 0; k < 40 && !portalWindow(t.id); k++) await new Promise((r) => setTimeout(r, 50)); // the land beyond, if it has its picture
""","""  camera.fov = 62;
  camera.updateProjectionMatrix();
  if (!s.walk) {
    const [mx, mz] = at(...((s.me ?? [a + Math.sign(a || 1) * 1.2, c + 1]) as [number, number]));
    const tr = g.ecs.c.transform.get(g.player.id)!;
    Object.assign(tr.pos, { x: mx, y: t.y, z: mz });
  }
  for (let k = 0; k < 40 && !portalWindow(t.id); k++) await new Promise((r) => setTimeout(r, 50)); // the land beyond, if it has its picture
  return picture(s, t);
}

function picture(s: Shot, t: (typeof gates)[number]): string {
  pipeline.resize(true, s.scale ?? 1.6);
  (window as { __region?: string }).__region = t.region;
"""),
])
p=ROOT+'tools/gate_studio.mjs'; s=open(p).read()
for old,new in [
("[--flare in|out[:seconds into it]] [--me a:c]","[--flare in|out[:seconds into it]] [--walk seconds[:grey|automobile][:back][:across],...] [--me a:c]"),
(""" * veil and to the right), as `--me 30:0` for a gate asleep.
""",""" * veil and to the right), as `--me 30:0` for a gate asleep. `--walk 0.3,0.6,0.9` has them walk in on the game's own steps, a picture at each of those seconds after the step
 * into it (below 0: before it), riding or not, from the gate's back, or so many metres off the middle; the view `eye` is the game's own camera behind them.
"""),
("""const FLAGS = ['--views', '--cols', '--scale', '--width', '--gain', '--warm', '--flare', '--me', '--url'];""",
 """const FLAGS = ['--views', '--cols', '--scale', '--width', '--gain', '--warm', '--flare', '--walk', '--me', '--url'];"""),
("""for (const g of list) for (const view of views) {""","""for (const g of list) for (const view of views) for (const walk of flag('--walk', '').split(',')) {"""),
("""  shots.push({ name: g.theme, url: await page.evaluate((s) => window.studio.shoot(s), { gate: g.id, view, flare:""","""  shots.push({ name: `${g.theme} ${walk}`, url: await page.evaluate((s) => window.studio.shoot(s), { gate: g.id, view: view ?? null, walk: walk || undefined, flare:"""),
]:
    n=s.count(old)
    if n!=1: sys.exit(f'gate_studio: {n} times {old[:80]!r}')
    s=s.replace(old,new)
s=s.replace("const VIEWS = { far:","const VIEWS = { eye: null, far:")
open(p,'w').write(s)
