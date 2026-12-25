/**
 * A creature's model files (docs/CREATURE_MODELS.md §13, the rule raised for every creature on 2026-12-14): a creature is drawn as
 * the asset its `model` names, and a variant (`eldritchVariant`, `bossVariant`: their `model.asset`) or a boss phase (`asset`) may name
 * one of its own, a body unlike the base's (the Whisperer's man in the chair and the thing a failing mind sees under the gown). Such a
 * file is named for its creature and its form (`OWN_ASSET`), so the demo's build and the tests know whose it is. A phase's own asset
 * is drawn and struck from that phase on, until a later phase names another; a variant's whenever the variant is. Pure: no Three.js,
 * and nothing imported, so the build's tools read it too.
 */

/** What a form's own file adds to its creature's roster id: `<id>_eldritch`, `<id>_boss`, `<id>_phase<k>` (k its phase, from nought). */
export const OWN_ASSET = /^([a-z0-9_]+?)_(eldritch|boss|phase[1-9][0-9]*)$/;

/** The roster id whose file this is: its own name, or the creature a form's own file is for. */
export const assetOwner = (asset: string): string => OWN_ASSET.exec(asset)?.[1] ?? asset;

/** The name a form's own file must have: `form` is `eldritch`, `boss` or the phase it is for. */
export const ownAssetName = (id: string, form: 'eldritch' | 'boss' | number): string => `${id}_${typeof form === 'number' ? `phase${form}` : form}`;

interface Phased { asset?: string }
interface Modelled {
  model?: { asset: string };
  bossScript?: { phases: readonly Phased[] };
  eldritchVariant?: { model?: { asset?: string }; bossScript?: { phases: readonly Phased[] } };
  bossVariant?: { model?: { asset?: string }; bossScript?: { phases: readonly Phased[] } };
}

/** Every asset a roster entry names, its base's first: its model's, its variants', and each of its (and their) phases' own. None without a model. */
export function assetsOf(def: Modelled): string[] {
  if (!def.model) return [];
  const all = [def.model.asset];
  for (const v of [def.eldritchVariant, def.bossVariant]) if (v?.model?.asset) all.push(v.model.asset);
  for (const script of [def.bossScript, def.eldritchVariant?.bossScript, def.bossVariant?.bossScript]) for (const ph of script?.phases ?? []) if (ph.asset) all.push(ph.asset);
  return [...new Set(all)];
}

/** The asset a body (already in its variant) is drawn and struck as in its fight's phase `stage`: the latest phase at or before it that names one, else its model's. */
export function assetAt(def: Pick<Modelled, 'model' | 'bossScript'>, stage = 0): string | undefined {
  if (!def.model) return undefined;
  const phases = def.bossScript?.phases ?? [];
  for (let k = Math.min(Math.floor(stage), phases.length - 1); k >= 0; k--) if (phases[k].asset) return phases[k].asset;
  return def.model.asset;
}
