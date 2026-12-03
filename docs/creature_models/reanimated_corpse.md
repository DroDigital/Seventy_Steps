# The reanimated corpse

Phase 3 (docs/CREATURE_MODELS.md §15), by §12's method: its sheet, its block-out, its model and rig, its clips, the passes in the
game, its proof. The first of the upright plantigrade bipeds; what it shares with the Exham troglodyte and the cultist is the kit in
`tools/creatures/biped.py`, `biped_gait.py` and `biped_clay.py` ("The biped kit", below). Its own files are
`tools/creatures/creatures/reanimated_corpse*.py`.

## Sheet (§12.1)

**The tale's words** ("Herbert West—Reanimator", 1922; `canonLooks: true`, so the tale and the painted frames together are the
brief; quoted from the text at hplovecraft.com, read 2026-12-02):

> "...a brawny young workman drowned only the morning before in Sumner's Pond, and buried at the town's expense without delay or
> embalming." (I)

> "It had been a sturdy and apparently unimaginative youth of wholesome plebeian type—large-framed, grey-eyed, and brown-haired—a
> sound animal without psychological subtleties..." (I)

> "...the stiff form and vacant face of our first trophy..." (I) "...an attempt had been made to disturb a new grave in the potter's
> field, as if by futile and spadeless clawing at the earth." (I) "...a burning of the old house had prevented us from burying the
> thing." (II)

> "For it had been a man. This much was clear despite the nauseous eyes, the voiceless simianism, and the daemoniac savagery." (II,
> Dr Halsey's body) "...it beat its head against the walls of a padded cell for sixteen years..." (II)

> "There followed a few spasmodic muscular motions, and then an audible breathing and visible motion of the chest." (IV, a fresh
> specimen) "The body on the table had risen with a blind and terrible groping..." (V)

> "The fiends had beaten, trampled, and bitten every attendant who did not flee ... the creatures had acted less like men than like
> unthinkable automata..." (VI) "A larger man guided his steps; a repellent hulk whose bluish face seemed half eaten away by some
> unknown malady." (VI) "Their outlines were human, semi-human, fractionally human, and not human at all..." (VI)

The game's own words, which do not change: its field note ("West's work: a body made to walk by a serum that preferred fresher
stock. It strikes without feeling and rots without minding. Fire ends it."), its weakness (fire), its archetype (`brute`), its
voice (`zombie` calls, a man's growl and death), its blow's line in `data/foeBlows.ts` ("West's work, grab and sweep: a splat of
ichor settling; the reagent's acid lime to teal"), its gore (`sever`, blood `dark`: "old, thick, near black").

**The painted frames** (front, its left, back, its right; the attack's three frames and the hurt's two, from the front):

![the corpse's painted frames](reanimated_corpse_painted.png)

What they say that the tale does not: a burly man in a loose grey smock with short sleeves that hangs to mid-thigh, its front soaked
in a long rust-brown stain from the breastbone to the belly; dark baggy trousers gathered above bare feet; the arms bare and pale,
blotched; close-cropped dark hair over a pale crown; a raw red band round the base of the neck and along the shoulders' tops; the
face grey, the eye sockets dark, the mouth a slack slit that opens in the attack. It stands square and heavy, arms hanging away from
its sides. Its attack brings both hands up before its chest, then thrusts them out at shoulder height, dark-fingered (grave earth),
and lets them fall; its hurt throws its head back to its left, then doubles it forward. It has no eldritch variant (no
`eldritchVariant` in its row and no frames of one), so it has one skin.

**Size and capsule** (data/bodies.ts, unchanged): `humanoid`, scale 2.1: a capsule 1.89 m high, 0.378 m in radius. The painted
body (64 px to 2.1 m, its feet on the brief's ground line): the crown 1.74 m up, 0.59 m across the shoulders, 0.79 m across the
hanging arms at the hips, the hands' tips 0.62 m up, the smock's hem 0.62 m up, each trouser leg 0.23 m across, 0.36 to 0.43 m from
front to back with an arm at the side, the feet 0.3 m long. The model is built to those: 1.75 m to the crown (inside its capsule,
as the ghoul's 1.725 m is in its 1.87 m), 0.6 m across the deltoids.

**Parts** (bones in brackets; 31 bones in all). What performs each blow is filled in from its own moveset (written beside this in
`data/foeMoves*`, "Clips" below).

| part | performs | anchors | severs at |
|---|---|---|---|
| head [neck, head] | | `eyeL`, `eyeR`, `muzzle` (its nose: the face's fore point), `brow` | the neck's root, where West sewed it on |
| jaw [jaw] | | `mouth` | the jaw's hinge |
| chest [spine, chest, both clavicles] | | | the waist |
| hips [hips] | what the rest is cut from | | |
| smock [two tails] | nothing: cloth the thighs push and its chains swing | | never cut |
| arms [arm], forearms [fore] ×2 | | | shoulder, elbow |
| hands [hand, thumb, two fingers] ×2 | | `palmL`, `palmR` | the wrist |
| thighs [thigh], shins [shin] ×2 | | | hip, knee |
| feet [foot, toes] ×2 | | `heelL/R`, `ballL/R`, `footL/R` (its print) | the ankle |

**What moves at rest.** It breathes, because the tale's reanimated do ("an audible breathing and visible motion of the chest"), but
not as a living man does: a long draw that catches, a held beat, a let-out that sags the shoulders, never twice alike. "A few
spasmodic muscular motions" run through it: a hand clenches and opens, a shoulder jerks, a finger twitches. Its slack jaw hangs and
never quite stills (a chain); its head lolls to its right and rights itself, lifting as if it listened; its weight sags from one leg
to the other; its smock's tails hang and swing late after every move. It is an automaton that has stopped, not a man resting.

**Unlike sides** (§3): the head carried tilted to its right; the left shoulder hitched up, the right dropped, its hand hanging lower
and further forward; the left sleeve torn short at the shoulder, the right whole to mid-arm; West's bandage about the left forearm
below the elbow ("he forced a large quantity of his fluid into a vein of the body's arm, immediately binding the incision securely");
the left trouser leg rolled to mid-calf, the right gathered at the ankle; the right foot turned in (it drags it); the stain and the
smock's tear off the middle; the neck's stitched seam lower on the left.

**Palette** (measured from the painted frames, each region its own ramp from its tenth to its ninetieth hundredth of brightness): the
skin `#25221f` `#3c3a36` `#78736c` `#b29787` `#b6a99b` (grey with a pink cast, its mean `#766960`); the hair `#1d1b18` `#23201d`
`#36312c` `#5c463e`; the smock `#2b2824` `#423c38` `#554f48` `#6f655b` `#8b857e`; the trousers `#25211f` `#312f2d` `#373635`
`#403f3c` `#4d4a46`; the stain `#432e22` `#584436` `#675347` `#756252`; the raw red at the collar `#6a4c47` `#92665f` `#9c6f67`. The
frames' mean, the colour its realm tone was measured on (`REVIEWED_MATTER`): `#453e38`. Nothing of it keeps its own light (no
glints are measured for it): its eyes are grey and dull. No anomaly hue.

**Sources**: the author's painted frames (projected on); the CC0 surface scans the ghoul already uses, for the skin's mottle and the
cloth's weave (`public/creatures/models/CREDITS.md`); everything else is code. No model, part or motion of the web is in it.

## Block-out (§12.2)

Grey, in the game, at 400×225, beside the sprite: rows 5 m, 10 m, 25 m; columns front, three-quarter, its left; carried as its idle
holds it (the grey of a block-out sits close to the mist's own, so it reads paler than it will).

![the corpse's block-out beside its sprite](reanimated_corpse_blockout.png)

Judged: at 25 m it is the sprite's creature, a heavy man standing square with his arms hanging away from his sides; at 10 m its stoop
and its head carried forward and over to its right read from the side, its breadth of shoulder from the front; at 5 m the face, the
smock's tails over the baggy trousers and the bare feet do. It began a man in a suit, as the ghoul did: narrow in the shoulder, its
torso three stacked balls with waists between them, a small head on a long neck, its legs short of a stride. Mended before any
detail: the trunk made one sack from the yoke to the hips (three cones end to end), the shoulders and arms bulked to the painted
0.59 m, the trousers as baggy as painted (0.23 m a leg), the legs lengthened to the hips of a 1.75 m man, the head broadened with a
face of its own. It stays a little leaner than the sprite from the front, where the picture's arms merge with its trunk into one
block: kept, as for the ghoul, because a body with depth needs the gap for its arms to swing.

## Model, texture, rig (§12.3)

**The body**: clay of round cones and ellipsoids on a frame of joints read off the painted frames (`creatures/reanimated_corpse.py`):
a sack of a trunk from the yoke to the hips in three cones end to end, a broad yoke with the slope of the shoulders, short sleeves
(the left torn at the shoulder, the right whole to mid-arm), bare arms with their muscle, broad hands, the bandage's ridge on the
left forearm, baggy trousers gathered at the ankles (the left rolled to mid-calf), bare feet that stand flat, a thick neck and a
heavy head with its own jaw. The smock's tails hang from under its gathered hips as cloth made by hand. 3,394 triangles (1,700 and
800 at the lighter levels), 31 bones, 2,455 vertices; the head kept from the collapse at about twice its share (669 triangles with
its neck), taken from the trunk and the trousers, whose broad cloth needs fewest. The head was made larger and the shoulders lower
after the second pass in the game (below).

**The page** (256 px, one skin): the painted frames thrown on from four sides onto the body standing as it was painted, for where
its colours lie; the CC0 weave and mottle under them; in code the seam at the neck, the tear and its stitched cut, the soaking, the
veins, the bandage, the grave earth, the face and the cropped, thinning hair (`reanimated_corpse_paint.py`, `_marks.py`). Brought to
the painted frames' mean colour, so its realm tone turns it as it turned them. 98 texels to the metre (the investigator has 115,
the ghoul 65), no triangle's density past 1.66 of the median, the worst pull 1.26; 55% of the page used, as the ghoul's (the 75%
asked is not reached; Blender's packer filled less than the skyline's 48% of the area here, 39 to 44%).

![its page](reanimated_corpse_page.png)

**The rig** (`biped.py`): the hands carried by the forearms, the fingers and thumb closed about their own hinges, the arms hanging
from where the shoulders are, the smock's tails pushed by whichever thigh presses on them and swung by their chains, the slack jaw
a chain. Posed at its extremes before anything was keyed (arms overhead, out before it, crossed; a deep squat; a knee raised; a leg
thrown back; the trunk bent and twisted; the head turned, the jaw wide; kneeling folded): no joint collapses, no hard edge of
weight at a bend; the front tail is lifted by a raised knee like an apron, not pierced (the tool's own rasteriser, matrices blended;
the game blends dual quaternions).

![the rig at its extremes](reanimated_corpse_extremes.png)

## Clips (§12.4)

Its own, keyed for its weight (a heavy labourer's body, stiff in the joints) and its temperament (an automaton that has stopped:
still, then a twitch; it lurches more than it walks), on the game's frames (`export_data.mjs reanimated_corpse`, with the moveset of
docs/creature_models/movesets_phase3.md merged in). Carried in `reanimated_corpse_clips.py`, its stagger and fall in `_fall.py`, its
blows in `_blows.py`, what it does from afar in `_far.py`.

| clip | frames | what it does |
|---|---|---|
| idle | 360, a loop | it breathes, wrongly (the tale's "audible breathing and visible motion of the chest"): a long draw that catches and is drawn again, a shallow one, a deep one that shudders as it is held; the head sags to its right, jerks up, turns to its left as if it listened and sags again; a twitch of a hand and a shoulder between |
| walk | 70, 1.1 m a stride | a stiff, dragging shamble: its weight lurched over the leg that bears it, the right foot turned out and scuffed through, the left set down hard, the arms swung as dead weight, the head lolling a beat behind |
| run | 44, 2.0 m | thrown forward, the shoulders rolling, the head jutting, open-mouthed, the heavy arms flung forward and back |
| turn | 50 | short steps about itself, looking where it turns |
| hurt, four sides | 22 to 26 | knocked back from before, forward from behind, bent away from a side; laid over whatever plays |
| stagger | 34 | thrown back on its heels, head and arms flung up, then doubled forward (its painted hurt's two frames); `guardBreak` and `parried` play it (`BORROWS`) |
| death | 80 | it stiffens, its knees go from under it, it kneels a moment swaying, pitches onto its face and lies with its head turned to its right; a last spasm closes its left hand; lying, it rests on the ground (`biped.lowest`) |
| `corpse_claw` | 47, strikes 20 to 25 | the right hand drawn back past its ear and raked down and across to its left, a step in on its left foot, the trunk turned into it |
| `corpse_seize` | 84, 34 to 40 | both arms spread wide and closed on the prey together as the trunk turns with the sweep; then it tears and worries what it holds |
| `corpse_batter` | 39, 26 to 31 | both fists raised high and hammered down together, as on a door; it ends doubled over them |
| `corpse_batter_2` | 61, 16 to 21 | from the fists, it rears and drives its brow down into the prey, and stands a moment dazed |
| `corpse_stone` | 95, loosed on 54 | it stoops and grips a stone between its knees, wrenches it loose, heaves it to its chest, gathers and throws: the right palm 10 cm from where the game looses the bolt, on that frame |
| `corpse_scream` | 104, the mind taken 44 to 74 | it fills its dead lungs, throws its head back and its hands out ("threw out its frantic hands"), and screams, the jaw shaking and the hands clawing at nothing; then it sags |

Each blow is keyed where it lands: a hand's target is the game's hit sphere at that frame, brought within the arm's reach of the
shoulder as the pose holds it (`biped.reach`), so every striking point is in its sphere on every active frame (`check.py`, at worst
the claw's palm 1 cm outside the surface, the seize's 16 cm inside, the fists' 8, the brow's 10). The game carries the body through
a blow; the foot it steps in on is set down where the carry ends, and the foot left behind rolls onto its ball and leaves its print
when the leg runs out (`biped_gait.stepped`, `roll`, `leave`), so no planted heel or ball slides 2 cm or sinks 1 cm (`keykit`
checks each while it is down: no clip has a warning).

**Through itself** (`tools/creatures/crossing.py`: every other frame of every clip, each skinned vertex against every other part's
clay, counted where it stood clear at rest): no limb passes through another; what remains is pressed flesh and cloth, not a pass:
the armpit's fold as an arm hangs or sweeps across (the chest under the upper arm, 1.5 to 4.2 cm), the jaw under the chin as the head
drops (1.8 to 3.0 cm), and at the stone's deepest stoop the belly on its thighs (5 cm) and a corner of the smock against the reaching
arm (5 cm, two vertices). The smock's front tail was narrowed and filled out after the first measure, when the thighs pierced its
side corners in a stride (3.6 cm walking, 5.9 running, 10 in the stoop); it is clear walking now, 2.4 cm running. The measure also
found the batter's fists crossed at the top of their raise (the right hand 3.3 cm into the left forearm: both came down from one
point); each comes down from where it was raised now. No bone turns more than 54 degrees in a frame (the fists coming down; the
game's player holds 60).

## The biped kit (for the troglodyte and the cultist next)

What an upright plantigrade biped shares, in three files of `tools/creatures/`; a creature of the family names its joints `J` (the
left side and the middle, metres, ahead +z) and its carried pose `base(sk, mod, hang=True)` in its module, and the kit reads both.
The clips stay each creature's own (§8): the kit keeps the feet honest and the joints sound, nothing more.

| file | what it gives |
|---|---|
| `biped.py` | the skeleton from J (root, hips, spine, chest, neck, head, jaw; each side's clavicle, arm, forearm, hand, thumb and two finger bones, thigh, shin, foot, toes; the creature's cloth bones and its own extras); `Rig`, the solver over `jointed.py`: the hands carried by the forearms and bent at the wrist (`wrist<side>`), the fingers and the thumb closed about their own hinges (`curl<side>`, `thumb<side>`), the toes bent at the ball (`toe<side>`), an arm that hangs placed from where its shoulder is now (`hang<side>`, so it rides the trunk's sway), and cloth the thighs push (a smock's tails, a robe's panels: `pushes`); `reach`, a hand's target brought within the arm's reach of where its shoulder is in a pose; `lowest`, how far a pose's lowest point is above the ground (a body lying down is raised to rest on it); `extremes`, the rig at ten extremes on one sheet before anything is keyed |
| `biped_gait.py` | the feet: a heel strikes and rolls flat, is carried back by the ground, rolls off the ball with the toes bent, and swings through, every planted point fixed in the world (so a clip stepped by the ground covered cannot slide its feet, and `keykit` checks heel and ball while each is down); `Foot` (phase, duty, lift, strike, push, roll, a turned foot, a dragged one), `gait` and `turn` builders that take the creature's own carriage of trunk, arms and head, `Footwork.rolled` (a foot rolled up onto its ball, the ball kept on its print), `flinch` (a wound's flinch from one side, offset from the carried pose), and `stepped` (a blow's step in as the game carries the body: the lead foot set down where the carry ends, the trailing one rolled onto its ball and, with `leave`, drawn up before the carry ends) |
| `biped_clay.py` | anatomy for the clay: a broad hand (palm, its heel, four fingers in two bones, a thumb), `digits` (those bones from the wrist, the knuckles and the palm's facing), a bare foot that stands flat on the ground, a limb's segment with its muscle's belly, a man's head with a jaw that opens |

Beside the kit, two tool changes any creature may use and the ghoul does not (it builds the same bytes): `spare(sk, points, owner)` in
a creature's module names what the collapse keeps more of (`mesh_ops.decimate`: a first pass to twice the budget, then Blender's
collapse with those points in a group it spares, because it keeps a group's points almost whole whatever its weight); and
`paint_pose.posed` with `Kit.project(texels=...)` throws the painted frames onto the body as it stands in them, for a creature whose
rest pose is not its painted one.
