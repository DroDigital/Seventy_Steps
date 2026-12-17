# 42. Gyaa-yothn

[Phase 15 review](../CREATURE_REVIEWS.md#phase-15-decisions) · `gyaa_yothn` · lesser · `brute` · design for review

[The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx) gives “great floundering white things, with black
fur on their backs, a rudimentary horn in the centre of their foreheads”. The gait is “surprisingly even and regular”.
The loaded beast that bolts back to Tsath gives the rush its timing. These are riderless foes. Leave the player’s mounts alone.

| The tale says | The sprite says | The model does |
|---|---|---|
| Black dorsal fur on white bodies | The back reads as a single black dome, tapering down behind. Frames 580, 605, 595, 605m, 591, 592. | Break the contour into coarse tufts across the shoulders. Follow the spine with the nap. No shell seam. |
| One small central horn, flat nose and heavy lips, four pads | Pale compact face, blunt snout, broad feet and open mouth | One short dull boss on the brow, a soft lower lip and wide pads. Let the cheeks give at impact. |

## Body and motion

**H / R / aim** 1.650 / 0.900 / 0.990 m. 460 HP, 48 poise, damage 36, speed 3.8 m/s, aura 0.5, sanity damage 3.
Fit a low four-foot rig. Keep the weight over the forefeet, shoulder blades sliding under the dark patch. The pads
land evenly while the barrel moves sideways. At rest the nostrils work and the lower lip hangs. Turn on the inside
front pad. Validate the idle breadth in the pit and turn in red Yoth. The horn belongs to `brow`. The mouth, four
feet and both shoulders need separate anchors. Neck and upper legs sever on death, red blood.

## Proposed §10 attacks

Far bracket 2–10 m. Total power **2.40**. `gyaa_bolt` closes ground and counts only as melee. Limit the two far effects
to different responses to a startled animal. The old charge and bite remain available.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `gyaa_nip` · bite | 20/4/24 | 0.35 | The lip curls at a small rose crescent. A short bark precedes the `jaw`. Guard it. |
| `gyaa_brow` · slam | 38/6/37 | 0.60 | Both front pads brace with a grunt. A wide downward mark follows the `brow`. Get off centre. |
| `gyaa_bolt` · charge | 39/15/42 | 0.55 | `chest` dips between the pads. A rolling footfall and two tracks warn of the straight run. Step across it. |
| `gyaa_lean` · combo | 26/6/9 | 0.30 | `shoulderL` heaves out with a low scrape and a curved streak. Expect the other end. |
| `gyaa_lean_2` · sweep | 21/7/36 | 0.35 | `hipR` swings across with a heavy shuffle and a fan of dust. Roll past the flank. |
| `gyaa_stamp` · quake | 48/1/43 | 0.25 | Both forepads lift. A double thump starts a slow wave (5 m/s, 0.9 m wide, 10 m reach) from `chest` as they land. Roll across it. |
| `gyaa_alarm` · roar | 57/21/39 | mind 0.35 | The jaw drops and the black ridge rises. A broken bellow from `mouth` opens a broad ring. Give it room. |

### First contact targets

For the grey body, before size scaling. Distances are metres, height is a fraction of attack height and angles
are degrees, positive to the attacker’s right. A link has no independent selection bracket. Check the entire path
against the posed part before fixing the final reach.

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `gyaa_nip` | 0–2 | 1.18 | 0.34 | 0.48 | 18° to -6° | 0.25 |
| `gyaa_brow` | 0–2.3 | 1.25 | 0.65 | 0.60 | -8° to 8° | 0.32 |
| `gyaa_bolt` | 3–8 | 1.30 | 0.71 | 0.46 | 0° to 0° | 5.75 |
| `gyaa_lean` | 0–2.15 | 1.07 | 0.54 | 0.56 | -80° to 5° | 0.22 |
| `gyaa_lean_2` | link | 1.04 | 0.59 | 0.48 | 108° to 32° | 0.16 |

## Invented, fitting

The escorts call the beasts harmless. The game supplies their hostility. Derive blows from panic under a burden,
the bite from feeding and the alarm from the terror of seeing the creature. The stamp’s travelling shock is a game
effect. The field note calls them blind. The tale gives them a signalling role but makes no claim of blindness.
Suggest “White beasts of burden with black fur down the back. One went home with the gold still on it, and gave the
alarm.” Review the four texts together. No new horns, rider or harness.

## Page and paint

Reserve the broadest strip of the 256 px page for the change from coarse black fur to white flank.
Vary the bottom edge of the fur in the silhouette. Use softer greys under the jaw and pads so the leading
foot stays distinct from the chin. Fit the small horn and the shoulder tufts after the gait works.

Draft Tripo prompt for the animal

> One low, broad, white four-footed beast of burden. A thick black pelt follows the spine over its shoulders.
> Blunt pale face, flat nose, heavy lips and a single stub of horn midway across the forehead. Massive barrel,
> short legs, four broad soft pads planted apart. Relaxed stance, mouth slightly parted. No shell, saddle or rider.
