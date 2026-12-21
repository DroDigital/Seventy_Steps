# 56. Wamp

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `wamp` · lesser · `pack_hunter` · design for review

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) gives the wamps one clause: the
ghouls of the waking world “do no business in the graveyards of upper dreamland (leaving that to the web-footed wamps that are
spawned in dead cities)”. Web feet, birth in dead cities and the graveyards’ business are all the tale has.

| The tale says | The sprite says | The model does |
|---|---|---|
| Web-footed | A brown spider-frog body on eight legs, orange webbed feet, yellow eyes. Frames 438, 463, 453, 463m, 449, 450. | Keep the sprite’s low brown body and its eight webbed legs (the tale does not count them). The webs are wide and orange-brown. |
| Spawned in dead cities; the graveyards’ business | — | Grave-earth caked on the belly and the webs. It digs and eats as a carrion thing; nothing else is claimed. |

## Body and motion

**H / R / aim** 0.715 / 0.390 / 0.429 m. 100 HP, 12 poise, damage 12, speed 4 m/s, aura 0.2, sanity damage 1.
A low body slung between eight legs, each ending in a spread web. It moves in short frog-hops and scuttles between them,
the webs slapping. At rest the throat pulses and two legs at a time lift and settle. The turn is a ripple of the legs.
Cap the legs and neck for a killing cut (`gore.ts`: sever, red). On death the legs fold under it. Current note: “No one
who describes a wamp agrees on its shape” — fair, the tale gives none; “hunts the lanes beyond the Enchanted Wood” has no
source. Proposed: *Web-footed, spawned in dead cities. The ghouls of the waking world leave the graveyards of upper
dreamland to the wamps. No one who describes one agrees on its shape.*

## Proposed §10 attacks

Far bracket 2.4–10 m. Total power **0.90**. A small carrion-biter’s blows, light, made to come in a pack.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `wamp_snap` · bite | 18/5/18 | 0.15 | The `jaws` snap low and to the side. Guard. |
| `wamp_slap` · slam | 30/5/28 | 0.20 | It rears and slaps a wide `webR` flat on you, a wet print. Step back as it rears. |
| `wamp_hop` · lunge | 26/10/32 | 0.17 | A long frog-hop of 3.6 m, all `webs` out. Roll aside as it crouches. |
| `wamp_gnaw` · combo | 20/6/6 | 0.08 | The `jaws` worry one way… |
| `wamp_gnaw_2` · combo_2 | 14/6/10 | 0.08 | …the other… |
| `wamp_gnaw_3` · combo_3 | 26/8/32 | 0.12 | …and tear forward. Guard twice and roll the tear. |
| `wamp_muck` · spit | 44/1/38 | 0.10 | `webL` scoops and flings grave-muck (8 m/s), which lies where it lands (radius 1.2, 3.5 s). Leave the muck. |
| `wamp_croak` · roar | 40/20/34 | 0 | The `throat` swells in a croak from the `mouth` (mind 0.30). Close in. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `wamp_snap` | 0–1.7 | 0.95 | 0.35 | 0.50 | 30° to −10° | 0.50 |
| `wamp_slap` | 0–1.9 | 1.05 | 0.55 | 0.25 | 0° to 0° | 0.60 |
| `wamp_hop` | 1.8–5 | 0.80 | 0.50 | 0.45 | 0° to 0° | 3.60 |
| `wamp_gnaw` | 0–2.5 | 0.95 | 0.40 | 0.50 | 40° to −40° | 0.50 |
| `wamp_gnaw_2` | link | 0.95 | 0.40 | 0.50 | −40° to 40° | 0.30 |
| `wamp_gnaw_3` | link | 1.00 | 0.45 | 0.40 | 0° to 0° | 1.00 |

## Invented, fitting

Everything but the webs and the graveyards: the tale names the wamps and does not describe them. The eight legs and the
yellow eyes are the sprite’s; the grave-muck, the hop and the croak follow from web feet and graveyards. The croak needs a
`croak` cry in place of the current yelp (`creatureSounds.ts`).

## Page and paint

On the 256 px page paint the body a dull earth-brown, the webs a thin orange-brown that the light passes through, the eyes
a flat yellow, and the belly and webs crusted with darker grave-earth.

Draft Tripo prompt for the wamp

> One low brown carrion creature with a squat frog-like body and eight thin legs, each ending in a wide webbed foot,
> yellow eyes, a wide closed mouth, a pale throat sac. Damp skin crusted with dark earth on the belly. Standing on all
> eight legs, head level. No clothing or base.
