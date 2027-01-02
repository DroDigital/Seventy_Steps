/**
 * Round 80, atmosphere: a room for every place, and the hearth of fires and lamps. One of the atmosphere audio hub's parts
 * (render/audio/atmosphereAudio.ts): made once with the game's audio and updated each frame, read-only on the simulation. A few
 * times a second it reads where the investigator stands (the dungeon room's kit and shape, the region's air, a fight engaged)
 * and tells the engine's reverb (audio/space.ts) the room; every frame it hands the lights in earshot to the hearth
 * (audio/hearth.ts). 2026-12-28: a dungeon's room, a horror's hall and an open arena within its ring answer with a voice of their own
 * (audio/hallPlan.ts), drawn a little each frame, the next rooms' ahead; until it is drawn the shared ones answer. Walls between the investigator and a sound live in audio/occlusion.ts, which gameAudio's `place` asks.
 */

import { SPACE, SPACES } from '../../../data/acoustics';
import { HALL } from '../../../data/hallVoices';
import { darkOf, phaseOf } from '../../../systems/clock';
import { engagedFights } from '../../../systems/bossFight';
import { kitIdOfRoom } from '../../../world/dungeonKit';
import { dungeonRoomAt } from '../../../world/terrain';
import type { AtmAudioContext, AtmAudioPart } from '../atmosphereAudio';
import { createHallVoices, ringVoice, roomVoice, type PlaceVoice } from '../hallPlan';
import { createHearth } from '../hearth';
import { HEARD_LIGHTS, type HeardLight } from '../heardLights';
import { createOcclusion } from '../occlusion';
import { arenaSites, dungeonSites, type StageSite } from '../placeSites';
import { spaceOf, type SpaceInput } from '../spacePlan';
import { createSpaceSafety } from '../spaceSafety';

const NONE: readonly HeardLight[] = [];
const RING = 1.25; // times its ring: within this an open arena answers with its own voice

export function createSpace(ctx: AtmAudioContext): AtmAudioPart {
  const { e, g } = ctx;
  const hearth = createHearth(e);
  const ears = createOcclusion(g); // (this part's own looks: a lamp or a Sign is asked of a ray, a torch or a fire of the eye's)
  const safety = createSpaceSafety();
  const voices = createHallVoices();
  const rings = new Map<string, PlaceVoice>();
  /** An open arena's voice: from the ring to what stands about it is a stride or two past the gate (a wall of stones, or a town's). */
  const voiceOf = (s: StageSite): PlaceVoice => {
    let v = rings.get(s.id);
    if (!v) rings.set(s.id, (v = ringVoice(s, s.radius + 15, 7)));
    return v;
  };
  const input: SpaceInput = { kit: null, kind: null, wide: false, region: null, fighting: false };
  let [asked, last] = [-Infinity, performance.now() / 1000];
  const open = (h: HeardLight): number => (h.kind === 'torch' || h.kind === 'fire' ? h.v : 1 - ears.occludedAt(h));
  return {
    update(_fx, seconds, _camera, paused) {
      const now = performance.now() / 1000;
      const on = safety.frame((now - last) * 1000, now);
      last = now;
      const bus = e.space;
      if (bus && on && e.ctx) voices.draw(e.ctx, () => performance.now());
      if (bus) {
        if (bus.state.on !== on) bus.enable(on);
        const wet = paused ? SPACE.paused : 1; // a menu's sounds do not carry a vault's tail
        if (on && (now - asked >= SPACE.every || wet !== bus.state.wet)) {
          asked = now;
          const me = g.ecs.c.transform.get(g.player.id)?.pos;
          const d = g.overworld && me ? dungeonRoomAt(me.x, me.z, me.y) : null;
          input.kit = d ? kitIdOfRoom(d.layout, d.room) : null;
          input.kind = d?.room.def.kind ?? null;
          input.wide = !!d?.room.def.wide;
          input.region = g.overworld ? g.overworld.region : null;
          input.fighting = engagedFights(g).length > 0;
          const ring = me && g.overworld && !d ? arenaSites().find((s) => Math.hypot(s.x - me.x, s.z - me.z) < s.radius * RING) : undefined;
          const row = spaceOf(input);
          bus.set(ring ? { ...row, ...HALL.open, hall: Math.max(HALL.open.hall, input.fighting ? SPACES.fight.hall : 0) } : row, wet);
          if (e.ctx) {
            const sites = d && dungeonSites(d.layout);
            const mine = d ? roomVoice(d.layout, d.room, sites?.stageOf(d.room)?.id ?? null) : ring ? voiceOf(ring) : null;
            const impulse = mine && voices.of(e.ctx, mine);
            if (!mine || impulse) bus.voice(impulse); // (the last place's answers on until this one's is drawn)
            if (d && sites) for (const door of sites.doorsOf(d.room)) for (const r of [door.a, door.b]) if (r && r !== d.room) voices.ahead(roomVoice(d.layout, r, sites.stageOf(r)?.id ?? null));
            if (me && !d && !ring) for (const s of arenaSites()) if (Math.hypot(s.x - me.x, s.z - me.z) < s.radius + 60) voices.ahead(voiceOf(s));
          }
        }
      }
      hearth.update(g.overworld ? HEARD_LIGHTS : NONE, ctx.listener, ctx.right, open, paused, g.overworld ? Math.min(1, darkOf(phaseOf(seconds)) * 2) : 0, on); // (the street lamps hiss as the dusk shows them)
    },
  };
}
