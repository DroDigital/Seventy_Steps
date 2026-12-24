/**
 * The frame of each gate between realms (round 104, asked: "make all the frames of the portals in the game look way better and more
 * themed into the environment/region they are leading"): every gate stood in the one grey frame of two boxes and a lintel. Each now
 * wears the look of where it leads (render/gateFrames*.ts build them): the expedition's sledge-gate is crusted with the ice of the
 * Mountains of Madness, the Alert's opens through R'lyeh's leaning cyclopean stone, the gate out of the Stairs of Slumber is the
 * gnarled wood it opens on. Keyed by the gate's id; the model a gate is put with is `gate:<frame>`. Data only.
 */

export const GATE_FRAMES = [
  'miskatonic', 'antarctic', 'pnakotic', 'serpent', 'dolmen', 'fungoid', 'farmstead', 'cyclopean', 'reef',
  'wood', 'ivory', 'onyx', 'void', 'storm', 'goat', 'crystal', 'pipes', 'spheres', 'chaos',
] as const;
export type GateFrame = (typeof GATE_FRAMES)[number];

/** Each gate's frame: the look of the realm it opens onto. */
export const GATE_FRAME: Readonly<Record<string, GateFrame>> = {
  hub_antarctic: 'antarctic', // to the Mountains of Madness
  hub_australia: 'pnakotic', // to Pnakotus
  mountains_gate: 'miskatonic', // home to the university
  pnakotus_gate: 'miskatonic',
  dunwich_mound: 'serpent', // down into blue-litten K'n-yan
  knyan_gate: 'dolmen', // up into the Round Hills
  vermont_cylinder: 'fungoid', // to Yuggoth
  yuggoth_gate: 'farmstead', // home to Akeley's hills
  innsmouth_alert: 'cyclopean', // to R'lyeh
  rlyeh_gate: 'reef', // home to Devil Reef
  dream_deeper: 'wood', // out of the stairs into the Enchanted Wood
  dream_wood_gate: 'ivory', // back up the Stairs of Slumber: the gate of horn and ivory
  beyond_gate: 'onyx', // to Kadath's onyx castle
  dream_ultimate: 'void', // through to the Ultimate Void
  cloud_in: 'void',
  beyond_cloud: 'storm', // to the Cloud Summit
  wood_in: 'storm',
  cloud_out: 'goat', // to the Black Wood
  lattice_in: 'goat',
  wood_out: 'crystal', // to the Pale Lattice
  flute_in: 'crystal',
  lattice_out: 'pipes', // to the Piping Dark
  spheres_in: 'pipes',
  flute_out: 'spheres', // to the Gate of Spheres
  court_in: 'spheres',
  spheres_out: 'chaos', // to the Court at the Centre
};

/**
 * What of each frame stops a body (2026-12-24: until then every gate was solid where two posts stood, 50 cm of it, and its new sides were walked
 * through): blocks to one side of the opening, the same mirrored to the other, each [from, to] across from the middle, [from, to] out in front, metres.
 * None comes nearer the middle than `GATE_CLEAR`: the walk is the veil's.
 */
export const GATE_CLEAR = 1.65;
export const GATE_SOLID: Readonly<Record<GateFrame, readonly (readonly [number, number, number, number])[]>> = {
  miskatonic: [[1.65, 3.3, -0.7, 0.7]],
  antarctic: [[1.65, 3.5, -0.65, 0.7]],
  pnakotic: [[1.65, 3.3, -0.75, 0.85], [3.3, 4.6, -0.8, 1]],
  serpent: [[1.65, 3.6, -1.3, 1.3]],
  dolmen: [[1.65, 2.6, -0.65, 0.75], [2.6, 4.8, 0.1, 0.6], [2.6, 4, 0.9, 1.6], [2.1, 3.9, -1.35, -0.6]], // the stones, the field wall, and what stands before and behind
  fungoid: [[1.65, 3, -0.55, 1.2], [3, 4.1, -0.1, 0.6]],
  farmstead: [[1.65, 4.5, -0.5, 0.55]],
  cyclopean: [[1.65, 3.1, -1.1, 1.1], [3.1, 4.3, -0.75, 0.35]],
  reef: [[1.65, 2.5, -0.9, 1], [2.5, 3.9, -0.6, 1.2]],
  wood: [[1.65, 3, -0.7, 0.8]],
  ivory: [[1.65, 3.4, -0.6, 0.6]],
  onyx: [[1.65, 3.4, -0.6, 0.6]],
  void: [[2.05, 4.3, -0.55, 0.55]],
  storm: [[1.65, 3.4, -1.1, 1.1], [3.4, 4.7, -0.75, 0.6]],
  goat: [[1.65, 2.9, -0.65, 0.65]],
  crystal: [[1.65, 2.9, -0.55, 0.55], [2.9, 4.1, -0.3, 0.3]],
  pipes: [[1.65, 3.8, -0.75, 0.85], [2.9, 3.8, 0.85, 1.6]],
  spheres: [[1.95, 3.5, -0.7, 0.7]],
  chaos: [[1.65, 3.5, -0.7, 0.65]],
};

export const isGateFrame = (s: string): s is GateFrame => (GATE_FRAMES as readonly string[]).includes(s);

/** The model a gate is put with: its frame's. */
export const gateModel = (id: string): string => `gate:${GATE_FRAME[id] ?? 'miskatonic'}`;
