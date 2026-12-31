/**
 * Local co-op (2026-11-30, docs/COOP.md): a second dreamer at the same screen, on a controller of their own. Every number the
 * companion's rules read is here (re-exported by tuning.ts).
 */

export const COOP = {
  /** The companion stands this far beside the host when called, warped, risen or returned (metres). */
  beside: 1.6,
  /** Past this the companion is held back: the share of its step that leads away from the host is taken off (metres). */
  tether: 16,
  /** Past this, or out of reach of where the host has gone (a journey, a gate, a fall, a fight's fog), it is set down beside the host (metres). */
  warp: 32,
  /** The companion's health and stamina are the host's own (their levels are shared): these shares of them. */
  health: 1,
  stamina: 1,
  /** Doses of West's Reagent the companion carries: this share of the host's most, at least one; refilled with the host's at a rest or a rising. */
  reagentShare: 0.5,
  /** The companion's own spare rounds for the revolver (its cylinder is its own too), refilled at a rest or a rising: as many as the investigator carries with no keepsake (`GUN.carry`). */
  rounds: 0,
  /** With a companion standing, a horror takes this share of each blow (its health weighs 1 / this: twice, for two hands), and a lesser foe this share. */
  horrorTakes: 1 / 2,
  foeTakes: 1 / 2,
  /** Struck down, the companion bleeds out over this many seconds; the host kneeling beside it for `revive` seconds raises it at `raised` of its health. */
  bleed: 30,
  revive: 2,
  reviveReach: 2.2,
  raised: 0.4,
  /** Bled out, it comes back beside the host after this many seconds (longer while a horror's fight is held). */
  back: 12,
  backInFight: 40,
  /** The shared camera: how far toward the companion its pivot leans (0 the host, 0.5 midway; `locked` while the host holds a lock, so the foe stays framed), how much longer the boom grows for each metre between them past `from`, and the most. */
  frame: { lean: 0.5, locked: 0.25, from: 3, grow: 0.45, most: 8, ease: 3 },
};
