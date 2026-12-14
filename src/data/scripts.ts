/**
 * The scripts the realms' stones are cut in (2026-12-14, render/inscribe.ts): Aklo's hooked letters in the waking world, the tide-worn
 * signs of the sea's folk, the Elder Things' wedges under the mountains and in the deep places, and the hieratic of the dream. A realm
 * not listed writes in Aklo.
 */

export type Script = 'aklo' | 'wedge' | 'tide' | 'hieratic';

export const REALM_SCRIPTS: Readonly<Record<string, Script>> = {
  innsmouth: 'tide',
  rlyeh: 'tide',
  mountains: 'wedge',
  pnakotus: 'wedge',
  kn_yan: 'wedge',
  yuggoth: 'wedge',
  dreamlands: 'hieratic',
  slumber_stairs: 'hieratic',
  beyond: 'hieratic',
  cloud_summit: 'hieratic',
  black_wood: 'hieratic',
  pale_lattice: 'hieratic',
  piping_dark: 'hieratic',
  spheres: 'hieratic',
  court_centre: 'hieratic',
};
