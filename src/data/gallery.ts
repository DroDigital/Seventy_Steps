/**
 * The walls and the vault about the Stairs of Slumber, and how they are taken away (2027-01-02, asked: "a progressive dissolution of the walls and roof to reveal a dreamlike cosmos, ultimately leaving only the
 * staircase suspended in space"; docs/SLUMBER.md). Each of the two stairs begins roofed, as a stair in a house does. One sleeps, and the house goes: a stone here and there is missing from the vault, then the
 * vault opens before one's feet and its stones drift off without a sound, then the walls, then the ribs that held them, and there is the stair, and nothing. Going back up, one wakes a little, and they come
 * back. Which stone goes when is told by where one stands, not by the clock. Data only.
 */

export interface GalleryDef {
  /** The flights it is over. */
  from: string;
  to: string;
  /** So many metres of it stay for good, by the rock it comes out of. */
  whole: number;
  /** From this share of its length on, its stones have begun to go before one comes to them, the sooner the farther: how much of it, in metres a share. */
  open: readonly [from: number, by: number];
}

export const GALLERY = {
  halls: [
    { from: 'light_1', to: 'light_1', whole: 2.4, open: [0.25, 22] }, // out of the priests' temple, and it is gone before the seventy steps are half gone
    { from: 'deep_1', to: 'deep_4', whole: 4.5, open: [0.3, 64] }, // out of the cavern's rock, and two hundred steps later there is nothing left of it
  ] as readonly GalleryDef[],
  inner: 3.58, // metres from the middle of the stair to its walls' faces
  thick: 0.74, // ...and the stones' depth
  spring: 3.35, // how high over the steps the vault begins
  under: 0.9, // how far its walls go down beside the steps
  course: 0.58, // how high a stone is, and a stone is as long as the stair takes to fall by that: the courses lie level, and the vault goes down in rings
  ring: 15, // stones from one side of the vault to the other
  rib: { every: 5, proud: 0.3, long: 0.62 }, // a rib of dressed stone each so many rings, standing out from the wall
  /** Metres before one comes to it (or, below nothing, after one has gone by) that a stone goes: of the vault, of the top and the foot of the wall, and of a rib; and by how much that varies from stone to stone. */
  goes: { vault: 9, top: 5, foot: -7, rib: -5, own: 9 },
  takes: [7, 15] as const, // metres of the way over which it goes
  reach: [4, 46] as const, // metres from its place it comes to rest, if that is rest
  ease: 1.5, // a second: how soon what one does has its effect
  grit: 900, // and what runs out of the joints when they open
} as const;
