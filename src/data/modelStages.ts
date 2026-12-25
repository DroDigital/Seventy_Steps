/**
 * A creature model's clips for a later phase of its fight (2026-12-12, Wilbur Whateley: his coat buttoned in his first phase, burst
 * open in his second with the feelers free). A clip named `<name>@<k>` is what the body plays for `<name>` from its fight's phase `k`
 * on (systems/bossFight.ts `Fight.phase`, counted from nought); a model with none plays its clips in every phase, as before. The
 * picture (render/models/modelPlayer.ts), the hurt shape the simulation strikes (systems/hurtParts.ts) and its bake
 * (tools/creatures/hurt_bake.mjs) read the same rule. Pure: no Three.js.
 */

/** What parts a clip's name from the phase it is for. */
export const STAGE_MARK = '@';

/** A clip's own name, without the phase it is for (`idle@1` is `idle`'s). */
export const clipBase = (name: string): string => {
  const at = name.indexOf(STAGE_MARK);
  return at < 0 ? name : name.slice(0, at);
};

/** The phase a clip is for (nought for a clip of every phase). */
export const clipStage = (name: string): number => {
  const at = name.indexOf(STAGE_MARK);
  return at < 0 ? 0 : Number(name.slice(at + 1)) || 0;
};

/** What plays for `name` in phase `stage`: the latest phase's own clip at or before it, else the clip itself; undefined for none. */
export function staged<T>(find: (name: string) => T | undefined, name: string, stage: number): T | undefined {
  for (let k = Math.floor(stage); k > 0; k--) {
    const own = find(`${name}${STAGE_MARK}${k}`);
    if (own !== undefined) return own;
  }
  return find(name);
}
