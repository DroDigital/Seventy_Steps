# 50. Ghast

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `ghast` · lesser · `pack_hunter` · design for review

In [The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) “something about the size of
a small horse hopped out into the grey twilight”: “that scabrous and unwholesome beast, whose face is so curiously human despite
the absence of a nose, a forehead, and other important particulars”. Ghasts “die in the light”, “leap on long hind legs like
kangaroos”, and fight the gug “nipping and tearing with their muzzles, and mauling murderously with their hard pointed hooves”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Small-horse size, scabrous, a face curiously human with no nose or forehead, two yellowish-red eyes | Pale bone-white quadruped on long legs, large flaps at the haunches, hooves, a rounded noseless face. Frames 263, 288, 278, 288m, 274, 275. | Keep the pale scabrous hide and the hooves. A low brow straight into the scalp, no nose, a wide lipped muzzle and two small yellowish-red eyes, unlit. |
| Long hind legs, hops like a kangaroo, hard pointed hooves | Stands on four legs; the attack frames rear | Long digitigrade hind legs carry the weight; short forelegs with pointed hooves reach and maul. The body rides forward of the hips. |
| Coughing gutturals; they die in the light | — | The throat pumps on each cough. Light is the existing weakness; no added glow. |

## Body and motion

**H / R / aim** 1.210 / 0.660 / 0.726 m. 250 HP, 46 poise, damage 28, speed 4.6 m/s, aura 0.4, sanity damage 2, weak to light.
Use a hopping quadruped rig: a long hind-leg chain with a long foot, a short foreleg pair, a forward neck and a jaw. The
walk is a forelimb shuffle; past a jog it hops on the hind legs with the forelegs tucked, as the tale has it. At rest the
head jerks between sounds and the forehooves paw. The turn is one hop and a pivot. Cap the neck, shoulders and hips for a
killing cut (`gore.ts`: sever, dark). On death it folds onto its forelegs, then the hind legs kick once. The current note
(“it barks when it laughs”) has no source: the tale’s ghasts cough. Proposed note: *A ghast leaps on its hind legs like a
kangaroo and dies in the light. It coughs as it comes. They eat one another.*

## Proposed §10 attacks

Far bracket 2.4–10 m. Total power **5.30**. Muzzle and hooves are the tale’s two weapons; the leap is its gait.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `ghast_nip` · bite | 18/4/20 | 0.65 | `muzzle` darts in low, a short pale snap and a wet click. Guard, or stand a pace off. |
| `ghast_hooves` · slam | 34/5/32 | 1.25 | It rears on the hind legs and drives both `forehooves` down: a hoof-shaped double dent and a dull crack. Roll aside as it rises. |
| `ghast_leap` · lunge | 30/10/34 | 1.15 | The hind legs coil, then it clears 4.8 m muzzle first. Roll aside as the feet leave the ground; it lands past you. |
| `ghast_maul` · combo | 22/6/6 | 0.50 | `muzzle` tears from its right… |
| `ghast_maul_2` · combo_2 | 16/6/8 | 0.50 | …back from its left… |
| `ghast_maul_3` · combo_3 | 36/5/36 | 0.85 | …then a short hop and both `hindhooves` stamp. Guard the two tears, roll the stamp, strike as it lands. |
| `ghast_cough` · roar | 40/40/30 | 0 | `throat` heaves a run of coughing gutturals from the `mouth` (mind 0.40). Put stone between you or strike it while it coughs. |
| `ghast_fling` · projectile | 46/1/40 | 0.40 | It turns its rump and the right hind hoof scrapes, then kicks back one shard of bone or stone (10 m/s, radius 0.22) from `hoofR`. Turn to the scrape and step off the line. |

### First contact targets

For the grey body, before size scaling. Distances are metres, height is a fraction of attack height and angles
are degrees, positive to the attacker’s right. A link has no independent selection bracket.

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `ghast_nip` | 0–1.8 | 1.00 | 0.40 | 0.55 | 12° to −6° | 0.50 |
| `ghast_hooves` | 0–2.3 | 1.20 | 0.70 | 0.35 | 0° to 0° | 0.40 |
| `ghast_leap` | 2.2–6 | 1.00 | 0.50 | 0.50 | 0° to 0° | 4.80 |
| `ghast_maul` | 0–2.6 | 1.15 | 0.45 | 0.60 | 60° to −40° | 0.60 |
| `ghast_maul_2` | link | 1.15 | 0.45 | 0.55 | −50° to 60° | 0.50 |
| `ghast_maul_3` | link | 1.30 | 0.70 | 0.35 | 0° to 0° | 1.20 |

## Invented, fitting

The kicked shard is the game’s: the tale gives the hooves, the Vaults of Zin their stones and bones, and the ghasts no
missile. The rearing double stamp and the hop that ends the maul put the tale’s “hard pointed hooves” into reach. The
cough as a cry on the mind follows the tale’s “coughing gutturals” and the creature’s existing voice. No glow in the eyes.

## Page and paint

On the 256 px page give the face its own strip so the missing nose and brow read as smooth skin, not shadow. Paint the hide
scabrous in two near greys, warmer on the hind legs. The hooves are darker horn, the inside of the muzzle dull red.

Draft Tripo prompt for the ghast

> One pale scabrous beast the size of a small horse, standing on long powerful hind legs like a kangaroo, short forelegs
> ending in hard pointed hooves. A face curiously human but with no nose and no forehead, a wide lipped muzzle, two small
> yellowish-red eyes. Rough grey-white skin, lean ribs. Neutral crouch, forelegs slightly raised, mouth closed.
