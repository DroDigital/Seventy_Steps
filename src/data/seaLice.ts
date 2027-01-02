/**
 * The sea-lice on the slabs of R'lyeh (2027-01-01; render/wonders/seaLice.ts, docs/FAUNA_REALMS.md; that there are any is invented, as what comes up with a sea floor): many, small, pale,
 * and none of them where a light falls. Metres, seconds. Data only.
 */

export const SEA_LICE = {
  region: 'rlyeh',
  square: 8, // one company is looked for in each square of so many metres...
  often: 0.62, // ...and there is one in this share of them
  count: [44, 96] as const,
  spread: 1.9, // how far from its middle the company reaches...
  heaps: 3, // ...in so many heaps
  slope: 0.4, // the steepest they are on: metres up to a metre along
  near: 24, // they are drawn within this
  most: 1100, // at once
  size: [0.046, 0.082] as const, // how long one is
  // the light: as far as the lantern carries now, this share of it is what they cannot bear; with it out, they feel a foot this near
  bears: 0.56,
  foot: 0.85,
  waits: 0.34, // it takes one so long, at the most, to feel it
  runs: [0.5, 1.7] as const, // it runs so long, in starts...
  starts: [0.09, 0.34] as const,
  stops: [0.02, 0.09] as const,
  speed: [0.8, 1.7] as const,
  aside: 0.95, // ...each so far off the straight way from the light (radians)
  cracks: 0.72, // this share of them are down a crack at the end of it; the others sit where the dark begins
  back: [3, 15] as const, // after the light has gone it is so long before one comes up again
  strolls: [2, 14] as const, // undisturbed, so long between the little ways it goes...
  ambles: 0.11, // ...m/s
  skin: [0.66, 0.68, 0.61] as const,
  seam: [0.19, 0.21, 0.22] as const, // between its plates
  glint: 2.6, // how brightly the lantern stands in its back
} as const;
