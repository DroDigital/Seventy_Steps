/** Mount appearances: `grey` (included), `automobile` (optional DLC), and dormant `chariot` kept in `MOUNT_IDS` so legacy saves still load cleanly. */
export const MOUNT_IDS = ['grey', 'chariot', 'automobile'] as const;
export type MountId = (typeof MOUNT_IDS)[number];
/** Mount appearances currently offered in menus and the coach-house exhibit (the spectral chariot is shelved for now). */
export const OFFERED_MOUNT_IDS = ['grey', 'automobile'] as const;
export const isMount = (id: unknown): id is MountId => MOUNT_IDS.includes(id as MountId);
export const MOUNT_QUEST = 'borrowed_reins';
/** The plain chariot the quest gives. The motor car is an optional cosmetic appearance. The id stays `grey` so older saves still load. */
export const FREE_MOUNT: MountId = 'grey';

/** Metres and seconds; every mount shares this exact frozen object. */
export const MOUNT_TRAVERSAL = Object.freeze({
  cruise: 7, // round 55: it was 11 and 18, which read as a speed hack (a walk is 4.2 and an on-foot sprint 6.4): a ride is still a good way across the land, and no longer a different game
  gallop: 10.5,
  acceleration: 8.2, // the same second and a bit to come up to a gallop, and the same to stop
  braking: 15,
  turnRate: 2.4,
  gallopTurnRate: 1.7,
  radius: 1,
  height: 2.6,
  offsets: Object.freeze([-1.2, 0, 1.2, 2.4, 3.6]),
  substep: 0.18,
  maxSlope: 0.65,
  maxStep: 0.22,
  stride: 4.2,
  damageCooldown: 120,
});

/**
 * What each mount takes up of the ground, as circles along its length (metres ahead of the seat, radius): the wagon as wide as its wheels and the horse
 * before it as wide as a horse; the car as long as a car (2026-12-23: both were a slab 2 m wide and 6.8 m long, and caught on what they plainly cleared).
 */
export type MountShape = readonly (readonly [ahead: number, radius: number])[];
const RIG: MountShape = Object.freeze([[-1, 0.95], [0, 0.95], [0.85, 0.7], [1.7, 0.45], [2.45, 0.45], [3.2, 0.45], [3.8, 0.35]] as const);
const COACH: MountShape = Object.freeze([[-1.2, 1], [0, 1], [1.2, 0.95], [2.2, 0.85], [3, 0.85], [3.75, 0.8]] as const); // two abreast
export const MOUNT_SHAPES: Readonly<Record<MountId, MountShape>> = Object.freeze({ grey: RIG, chariot: COACH, automobile: Object.freeze([[-1.05, 0.85], [0, 0.85], [1.05, 0.8]] as const) });
export const noseOf = (id: MountId): number => Math.max(...MOUNT_SHAPES[id].map(([ahead, r]) => ahead + r));

/** Its axles: metres ahead of the seat, and from the middle to a wheel. */
export const MOUNT_AXLES: Readonly<Record<MountId, readonly (readonly [ahead: number, half: number])[]>> = Object.freeze({ grey: [[0.52, 0.91], [-1.16, 0.96]], chariot: [[0.52, 0.86], [-1.16, 0.95]], automobile: [[1.25, 0.71], [-1.15, 0.71]] });

/** How a mount goes by what stands in its way: round it of itself, off it with a shoulder, or over it. */
export const MOUNT_SENSE = Object.freeze({
  ahead: [2.5, 0.85] as const, // metres past its nose, and seconds of its pace, it looks
  veer: 0.5, // radians off the way asked it will go, at the most, to pass something narrow
  narrow: 1.7, // metres from the middle of a thing to its side, at the most, for it to be gone round: a tree, a stone, a post, not a house
  room: 0.14, // metres it likes to leave
  drag: 34, // m/s² lost against what it rubs along, by how much of its way that takes
  over: 0.1, // the share of its pace a knee-high thing takes as it is gone over
  steep: 1.05, // the steepest ground it goes over, a metre up for each along or across...
  laboured: 0.5, // ...slower from this on
});

/** How a rig comes round (round 52). The horse-drawn ones follow a circle: the tighter, the slower, and a horse can step round almost on the spot; the car keeps its old arcade steering. */
export interface MountTurning {
  arcade: boolean; // steers at a fixed rate, braking while it points the wrong way (never to a standstill)
  radius: readonly [walk: number, gallop: number]; // metres: the tightest circle it can follow, at a walk and at a full gallop
  pivot: number; // rad/s: how fast it steps round from a standstill (fades out by 4 m/s)
  accel: number; // rad/s²: how quickly a turn takes hold and lets go
  creep: number; // m/s: the pace kept while coming round to a heading far from its own, so it never stops to turn
  lead: number; // rad of horse turned ahead of the carriage per rad/s of turn
}
const HORSE: MountTurning = Object.freeze({ arcade: false, radius: Object.freeze([2.2, 9.5] as const), pivot: 1.3, accel: 4.5, creep: 2.4, lead: 0.3 });
const CAR: MountTurning = Object.freeze({ arcade: true, radius: Object.freeze([3, 7.5] as const), pivot: 0, accel: 6, creep: 2, lead: 0 });
export const MOUNT_TURNING: Readonly<Record<MountId, MountTurning>> = Object.freeze({ grey: HORSE, chariot: HORSE, automobile: CAR });

export const MOUNTS = Object.freeze({
  grey: Object.freeze({ id: 'grey', name: 'Chariot', description: 'A wooden chariot drawn by one horse, with a tufted bench and brass lanterns.', dlc: false, price: 0, traversal: MOUNT_TRAVERSAL }),
  chariot: Object.freeze({ id: 'chariot', name: 'The Spectral Chariot', description: 'A mourning carriage drawn by two spectral skeleton horses.', dlc: true, price: 0.99, traversal: MOUNT_TRAVERSAL }),
  automobile: Object.freeze({ id: 'automobile', name: 'The Brassbound Motor Car', description: 'A circa-1914 touring motorcar in black enamel and aged brass, with acetylene headlamps, wooden artillery wheels and a folding canvas canopy.', dlc: true, price: 0.99, traversal: MOUNT_TRAVERSAL }),
});
