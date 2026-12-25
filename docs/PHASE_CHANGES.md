# A boss's change of phase: smooth, visceral, heard and bled

Asked for on 2026-12-19, with Wilbur Whateley's rework: "make sure the transition between phases is looking smooth but visceral", then
"Ensure this standard applies to both past and future boss phase transitions. Additionally, specialized sound design should accompany
these phases to enhance the atmosphere. Lore-appropriate blood and gore are permitted and encouraged." The rule is in
docs/CREATURE_MODELS.md §8; this page is how it is met and which bosses meet it.

## The standard

1. **Shown, never swapped.** The `phase` clip (laid over what the boss does when `BossPhase` fires, `render/models/modelPlayer.ts`) carries
   the change from the first phase's carried pose to the second's. Each thing that changes is its own morph or channel: a garment bursting,
   a limb swelling out, parts spilling or unfolding, an eye opening, a skin splitting, a body rising or sinking.
2. **Smooth.** Each is keyed on its own eased beat, overlapping the next. No two let go on one frame, and no key snaps: a hold before a
   beat is keyed `'linear'` or `'smooth'`, never the default Catmull-Rom, which overshoots. A part put away by a morph swings only once
   it is whole: its chains stay keyed hanging until then. A part may swell past its size and settle (a morph keyed a little below nought).
3. **Visceral.** The body sells it. A strain and a shudder build to the break (a jitter layer through the spine and the head, rising to
   the break and dying away after it). It sags or recoils as it gives, then rises into its new shape. The cry falls on the break.
4. **Heard.** Its sounds are its own, marked where the motion makes them: `snd_<name>` markers, `data/creatureFoley.ts` `CLIP_SOUNDS`
   (recordings made for it: CC0, or the author's ElevenLabs sound effects; `public/audio/CREDITS.md`), played from the body
   (`render/audio/creatureFoley.ts`). The game's own phase sting stays under them. What the change does to
   the ground, the water, the air and the light is a table of cues on these same marks, or on the clip's frames where it has none
   (`data/bossPhaseFx.ts`, docs/FX_FIDELITY.md "The changes of phase"): every horror has its own for every change it acts, in place of the
   one burst of light they all had (2026-12-25). A clip that is timed again takes its marks with it; a cue on a frame is moved by hand.
5. **Bled.** Its blood is the tale's: `gore_<bone>` markers gush and spatter that creature's blood (`data/gore.ts`) from that bone, out from
   the body and ahead (`render/models/modelMarks.ts`). Nothing bleeds that the tale gives no blood (a light, a spectre, a god outside).
   And it bleeds only where the change wounds it (the author, 2026-12-20: "only contain blood when it's logical. Like with the
   whisperer or Wilbur"): a part bursting out through the flesh, a skin splitting, a throat torn open. A body that only rises, unfolds,
   swells or sheds its covering does not bleed. The Gore setting governs it.
6. **Given its time.** Where a phase fights with something its act brings out, or the act would be lost under a blow, the phase
   says how long it `settles` (`data/schema.ts`, 2026-12-22): the frames it stands free before its next blow. The High Priest's
   lamp is lit first (80); Hypnos's hair whitens first (120). A phase with an act of its own names its clip `phase@<k>`
   (`phase@2`: the priest's lamp brought out, Tsathoggua drawn high on its haunches). Where the act needs every limb, the phase also
   `breaksOff` the blow it caught the body in, and the act's clip is marked `whole` with the frames that what plays takes to give way to
   it and to be taken up again after (Ghatanothoa's, 2026-12-22: laid over its lash, its arms stood in two places at once).
7. **Laid on where it says.** A model with clips of its own for the new phase (`idle@1`, `data/modelStages.ts`) marks in that phase's act the
   frame they take over on (`swap`; 2026-12-22). Until then the old phase's clips play under the act, and that phase's body is struck; after
   it the new one's. Left out, they take over on the first frame and the act does the change a second time over a body already changed
   (Hypnos stood white-haired before anything had touched him). Set it where the act stands nearest to the new carriage; what is still
   apart is eased out over 0.15 s.
8. **Held.** `tests/creatureFoley.test.ts`: every marked sound is its creature's and its files are there, every marked blood comes out of
   one of its bones, and an act's markers are heard on its own frames. `tests/modelActs.test.ts`: every such model has its `swap`, and
   nothing jumps on that frame.

9. **Given a scene** (2026-12-25, asked for: "Each boss phase transition should feature a dedicated cutscene, which should be unskippable
   during the initial encounter"). One of its own for each change, in `data/cutscenesPhaseEarth.ts` or `data/cutscenesPhaseDeep.ts`: two to
   four shots cut to the clip's own beats, the world at its own pace, the lens never behind the investigator's back so that he hides it, a
   line of the tale. It lasts the clip and half a second or more: a clip made longer or shorter has its scene cut again. It sounds only
   what the clip does not. Held by `tests/cinemaPhase.test.ts`, looked at with `tools/phase_shots.mjs`.

## A change of body

Where the second phase is another body altogether (the Whisperer, 2026-12-20: the man in the chair becomes the Mi-Go and flies), the
standard is met by two clips of one length on one table of beats, and no model is swapped unseen:

- the fight gives the creature its later body on the frame of the change (`eldritch: true` on the phase; `variantByPhase` keeps a
  failing mind from showing it sooner) and holds it in a move of its own, the phase's `opening` (`data/schema.ts` `PhaseOpening`:
  its length, the frames no blow finds it, and how far it comes forward at its end);
- that move's clip begins as nothing, in the place the first body sits (every bone swollen from nought: `SCALES`), and unfolds out of
  it; it carries the change's `snd_` markers and its own `gore_` ones;
- the first body stays drawn where it sat, or where one that walks stood when it changed (`Fight.stood`) (`model.husk`,
  `render/models/modelHusk.ts`), playing its own `phase` clip on the same frames (torn open, emptied), then held at that clip's
  end, and kept as the fight's remains; its clip carries `gore_` markers only.

The High Priest (2026-12-22) changes so too, and shows how much two bodies may share: one silk is cut into the same pieces for
both, and what the first holds goes over to the second a piece at a time, each on a frame where both have it in the same place
(the mask, the flute and the bared paw in the stillness before the silk goes; the robe in the midst of its slide). The one table
of beats is a module of its own (`tools/creatures/creatures/high_priest_change.py`), and `tests/highPriestBodies.test.ts` holds
both bodies to it.

A change of phase does not hold the self-hit gate (the author, 2026-12-20: "when phase change the self-hit is not a problem"): a
model's `phase` clip is measured and said, as its `death` is, and is not fitted to the gate (`tools/creatures/hitsay.py` `ADVISORY`).
Its look is judged in the running game.

## The bosses

A row is done when its `phase` clip meets all five. Blood is `data/gore.ts`'s; "none" bleeds nothing.

| Boss (its model) | Frames | Blood | Done |
| --- | --- | --- | --- |
| Wilbur Whateley | 150 | yellow ichor | 2026-12-19 (rework 1): the coat strains and bursts, the legs swell out of the trousers as he sags, the feelers gush out of his belly in ichor, the hip eyes open |
| The Ancient Ones | 144 | none | 2026-12-24 (Phase 20c): it goes to sleep: the light round its head gutters twice and is gone, its swaying slows and stops, it draws one long breath and is let down into itself from the crown to the seat until the mitre's point hangs over its knees; the hem jumps, once, round the stone (`snd_cloth`, `snd_breath`, `snd_slump`, `snd_stone`). The eight behind do the same, a quarter of a second after one another (`data/keepingTime.ts`). Nothing is torn: no blood |
| The Black Man | 96 | none | |
| Bokrug | 164 | none | 2026-12-22 (Phase 16d): the idol wakes: all but stone again, he strains and shudders with the throat pumping three times, harder each; at 62 it breaks from the jaws thrown open to the sky, and the living colour runs back over the stone from them to the tail (`TURN`); the forefeet are stamped down before him one after the other, the fin goes up spine by spine from the skull, each a little past where it will stand, the tail lifts and lashes, and the hind feet come up after him, 0.6 m nearer whoever stands there. He keeps the height, the fin and the colour for the rest of the fight. He is stone until then, so no blood |
| Brown Jenkin | 72 | red | |
| Charles le Sorcier | 138 | red | 2026-12-19 (rework 2): the elixir fails in him: he doubles over and retches blood, his flesh withers to the skull as he stares at his hands, then he draws a phial and his bent spine cracks straight on the serpent's hiss, the hair and beard risen |
| The Colossus of the Pyramids | 96 | dark | |
| The Colour out of Space | 96 | none | |
| The thing in Curwen's pit | 120 | dark | |
| Cthulhu | 228 and 198 | none | 2026-12-23 (Phase 17c): at 66% he goes down on his claws and a shudder runs down his back and grows; the folded wings come away from it with a wet peeling, stand up over him, and are let out finger by finger as he rises to his height, the skins filling with a crack; he leans over, and two star-spawn come out from between his feet. At 33% (`phase@2`) the court goes from under him: he drops, catches at the stones, one claw and then the other, and is drawn down through them to his trunk, his claws dragging last; the water shuts over, and he heaves himself up on them again. His second phase keeps the wings open and his third is sunk; both break off the blow he was in, and he strikes nothing until they are done. Nothing has wounded him, so nothing bleeds |
| The Daemon Pipers | 144 | none | 2026-12-24 (Phase 20c): they fall into step: the second, late all the while, stumbles over the first and swallows a note; the two necks wind once about each other, every paw losing its flute and finding it again, the heap drawn round after them; then both flutes come up side by side and it is one note (`snd_swallow`, `snd_wind`, `snd_wet`, `snd_breath`, `snd_pipe`, `snd_pipe2`). Nothing opens: no blood |
| Yog-Sothoth, 60% | 180 | none | 2026-12-24 (Phase 20d): the gate is opened. The globes go dim and draw off from the middle of him until they stand in a ring; in the ring is another place; what was behind it comes through with the dhole, and they close again behind it (`snd_dim`, `snd_open`, `snd_through`, `snd_shut`, `snd_glass`). Nothing of him is wounded: no blood |
| Yog-Sothoth, 25% | 132 | none | 2026-12-24 (Phase 20d): he is not one place any more. A globe that was here is there, with nothing between; from then on each of the great has an after-image where it will be, not where it was. No blood |
| Azathoth, 72% | 150 | none | 2026-12-24 (Phase 20d): the drums stop being muffled. The thirteen lights on the wall go out one after another, he is heard to turn over, and when they are lit again he lies nearer: there is more of him (`snd_drum`, `snd_bubble`, `snd_shudder`). No blood |
| Azathoth, 45% | 180 | none | 2026-12-24 (Phase 20d): every mouth opens at once, all round, and then the whirl comes up from the middle to the top and one sees down it (`snd_scream`, `snd_whirl`, `snd_light`). No blood |
| Azathoth, 20% | 168 | none | 2026-12-24 (Phase 20d): the flute stops for a bar, and everything stops: dancers, drums, bubbles, the whirl. In the silence all his mouths make one word, nearly. Then it is all too fast (`snd_word`, `snd_burst`, `snd_bubble`). No blood |
| Nyarlathotep, 60% | 262 | none | 2026-12-24 (Phase 20e): he shows the pictures. He raises a hand and the lamps of his hall go out (`snd_dark`, `pharaohLights.ts`); he draws his robe open like a curtain, and in it is a lit screen, and on it this hall with somebody standing in it (`snd_screen`: people, behind something). He draws it to, and the lamps are lit again. No wound, no blood |
| Nyarlathotep, 30% | 210 | none | 2026-12-24 (Phase 20e): a change of body. He looks at where you struck him, and at you, lets go of what he holds, and lifts both hands to the crown as one takes off a hat: the face comes away with it, and there is no head behind it. Something fills the robe; grey wet linen goes over the white, hands come out of it one after another, and as the crown goes out the face is in one that is not his. It stands up to five metres, and howls (`snd_face`, `snd_fill`, `snd_light`, `snd_hands`, `snd_howl`). No blood: he only undresses |
| Dr Muñoz | 150 | dark | 2026-12-21: the pump fails: he clutches himself and staggers back, a shudder breaks in a choked cry, he sags, and rises by will into a bowed, laboured carriage as his face sags, his skin slackens and darkens, and his dark blood seeps at the collar and cuffs |
| The Dunwich Horror | 120 | tar | |
| Edward Hutchinson | 120 | red | |
| Ephraim Waite | 110 | red | 2026-12-21 (the rework programme): the exchange made visible: Asenath is struck rigid with a gasp, clutches her temples as a shudder builds up her spine, and on the break flings her hands off her head with a cry that roughens into his; then old Ephraim settles into her bone by bone, stooping from the hips up to the head thrust out to glare, his face (glare, knit brow, set mouth, hollow cheeks) coming up in hers and her hands hooking into his grip. He keeps the stoop, the hooked hands, his face and an old man's walk through his second phase. No blood |
| Father Dagon | 150 | ichor | 2026-12-20 (the rework programme): the rising of the tale: hunched over his flank, the scales split along both sides and the ichor runs; he heaves up out of the flood to his height, the sail's spines snap erect down his back, the gill covers rip open, and he gives three measured calls |
| The Flying Polyp (`flying_polyp_boss`) | 92 | black | 2026-12-20 (rework 4): it shudders and draws the air in, two lower throats tear open one after the other in black blood, the lids above them peel back as the wind rises, and the new throats take up the whistle |
| Ghatanothoa | 214 | none | 2026-12-22 (Phase 17b): it draws itself in with its lids shut and a shudder climbs it and grows; the trunk is torn from about its eye and swung aside; the four arms in front rear before its face and are driven down through the floor one after another, the stones grinding; as they go in the trunk goes up over it on one long breath and roars, and the lids are dragged wide. Its second phase keeps the trunk reared and those arms down, and it strikes nothing until it is done (`settles`). No blood: nothing tears |
| The Great Ones | 164 | none | 2026-12-22 (Phase 16d): "I am falling into the sky!": the dance stops in it and it looks up; all that hangs on it, sash, hair and mantle, lifts from its ends (a wind that rises); its heels go up, and it holds itself down by its own gown in both fists, shuddering harder; at 62 it is torn off the ground with a howl, falls upward and is caught, and hangs there for the rest of the fight, everything it wears streaming up. Its face has grown stern. Nothing tears, so nothing bleeds |
| Hastur, to his second phase | 214 (free for 150) | none | 2026-12-23 (Phase 18c): a face comes up. All of his cloth stops. The dark in the hood, which has never been still, stirs like water with something under it; the cloth about the hood lifts aside, both hands beside it, and something pale rises through the dark brow first, a little crooked; on the break it is drawn straight with one small dry sound, and he looks up from it as the wind fills him again. It has no edge, as a mask would, and it never moves. Nothing has wounded him: no blood |
| Hastur, to his third | 236 (free for 150) | none | 2026-12-23 (Phase 18c): he opens the mantle. Both hands take it at the breast, the clasp left hanging from one of them, and part it, slowly, and it goes on parting: tatters behind the tatters, further in than he is deep, and a light that comes up from a long way down; on the break he rears, his arms go wide, and every strip that trailed on the ground streams out from him on all sides and does not lie down again. No blood |
| The Haunter of the Dark | 110 | none | |
| The High Priest Not to Be Described (and `high_priest_eldritch`) | 190 | none | 2026-12-22 (Phase 16c): a change of body, shown on both at once: the piping stops and a shudder climbs under the silk, which strains three times over something larger; the sleeve draws back from one greyish-white paw and he holds quite still; then the cape and the sleeves slide off behind him, the robe sinks from the shoulders to the haunches, and the bulk heaves up out of it, the mask still on, and comes down on its paws. At 20% it puts the flute away, gropes under the silk and brings out a small clay lamp, lit (`phase@2`, 120 frames). Nothing tears, so nothing bleeds |
| Hypnos | 150 | none | 2026-12-22 (Phase 16c): the breath he has slept through the fight with stops; his eyes come open and his lips part as for a scream; white creeps from the temples through hair and beard, lock by lock, while the cheeks hollow and the wrinkles form; a clock strikes, not theirs, and he is an old man bowed under his poppies for the rest of the fight. No wound, so no blood |
| Joseph Curwen | 120 | dust | |
| Keziah Mason | 96 | red | |
| Lilith | 120 | dark | 2026-12-21 (the rework programme): her unveiling: she hugs herself with the wings drawn shut tight behind her; on the break the wings open over her in overlapping beats (the shoulders, the elbows, the fingers spreading, the membrane snapped taut) as she rises bone by bone to her full height, the arms flung wide and the head thrown back, tittering; her second phase keeps the tall, open carriage. No blood: nothing tears |
| The Martin's Beach horror | 120 | ichor | |
| Medusa | 120 | dark | |
| Mother Hydra | 150 | ichor | 2026-12-20 (rework): she hunches and clutches herself, shuddering harder and harder, her back straining (a wet stretching of hide); four eel-headed necks tear out of her back and flanks one after another, each on its own beat with a tearing and ichor at its root, each throwing her from it and lashing up once it is whole; then she rises taller with the arms flung wide and the crest and the gills stood out, and the necks hiss together under her own cry. Nothing is swapped: the necks lie drawn into her body until each breaks out, and stay out through every clip of her second phase |
| Nug | 130 | black | 2026-12-21 (Phase 15d): a convulsion runs up the mass from the hips to the crown, the folds and the back's knots clenching after it, the side folds splitting in black blood; the maw folds almost shut over the ridge, the throat crushed small, while the feelers and eye stalks draw in; it holds drawn in, shuddering, and lets itself out only part of the way (`snd_clench`, `snd_out`) |
| Rhan-Tegoth | 186 (free for 130) | none | 2026-12-22 (Phase 18b): he has fed. Both front claws close on the flat dry hide beside the central pair, every small mouth of his breast fastens on it as he drinks; it is wrung three times, a claw over and a claw under, tighter each time, and something in it cracks twice; the gills fill till their folds stand apart; on the break it is flung away, his head goes up with the proboscis straight in the air and the trumpet breaks out of him, the coat rising from the head to the haunches and the locks after it; then he heaves himself forward on to all six. The hide falls light, folds, and comes to pieces where it lies: “bloodless”, so nothing bleeds |
| Shub-Niggurath | 156 | none | 2026-12-24 (Phase 20b): her mouths stop bleating one after another as the cloud comes down on its legs, which step out one by one to let it; for a moment nothing in her moves; then all her young turn over at once under the hide and every bank heaves with it; one drops from her in black water, and one goat, near, bleats (`snd_bleats`, `snd_sink`, `snd_turn`, `snd_water`). Nothing is wounded: no blood |
| The Shoggoth (`shoggoth_boss`) | 90 | black | 2026-12-21 (the rework programme): the mass gathers into itself and sags, shuddering from the core up to the crests; on the break it pipes "Tekeli-li!" and rears, its pods flung out; fourteen new eyes erupt across its crest in two waves; three new mouths tear open one after another, each spurting black ichor; and it settles, keeping its new eyes and open mouths through the second phase. Blood only at the tears |
| The Shunned House entity | 96 | pale | |
| Simon Orne | 120 | red | |
| The Terrible Old Man | 120 | red | 2026-12-21 (the rework programme): he bears down on the cane as a shudder climbs his back, the stoop cracks and lets go bone by bone (spine, hips, chest, neck, head), the hands stop shaking, the left closes into a fist at his side, the cane's grip turns and is set down hard, and he stands upright at his full height through the second phase, chuckling |
| The Hound | 96 | dark | |
| The Outsider | 84 | dark | |
| The Unnamable | 96 | black | |
| Tsathoggua | 110 | black | |
| The Whisperer (and `whisperer_eldritch`) | 200 | pale | 2026-12-20 (rework 3): the change is a change of body, shown on both at once (below, "A change of body"): the gown heaves and splits, the Mi-Go's ellipsoid comes up through the hood and the waxen face falls, the great nippers burst out and fling the hands off, the lesser limbs crack out, it rears and its wings snap open over the chair, and it lifts out of the sagging gown and comes forward on the wing with its buzzing cry |
| The Other Gods | 156 | none | 2026-12-24 (Phase 20a): the dance stops on a lifted foot; a rim of light closes round the summit, and others like it are seen to have stopped on the same foot beyond the crags; then all of them step together (`snd_hush`, `snd_together`). Nothing is wounded: no blood |
| Yeb | 130 | black | 2026-12-21 (Phase 15d): a shudder runs up the pod from its root, the supports' claws gripping; both plates fold down and in over the eye, the pincers crossing before the shrinking cleft, the crests bowed, the lashes drawn in; it holds folded, shuddering, then lifts and lets the plates part again only a little (`snd_fold`, `snd_open`). Nothing is wounded: no blood |
| Yig | 120 | red | |
| Zkauba the Wizard (and `zkauba_eldritch`) | 190 (free for 150) | none | 2026-12-23 (Phase 19a): a change of body, shown on both at once: the mask comes loose. He stops dead and the buzz in him rises; the wax slides sideways on the face and he does not look as if he knew; the left mitten drops, and what comes out of the sleeve is too long and goes on coming; the ribs of the coat bulge and part, and two more arms unfold through them; a snout comes out from under the wax and pushes it off. He sinks into his own shape with a long rattle. The coat stands a moment on nothing and falls in a heap that stays, with the mittens and the face looking up. Nothing has wounded him: no blood |
| The Thing Beyond Erich Zann’s Window | 214 | none | 2026-12-24 (Phase 19b): Erich Zann is brought to the sill. The viol comes nearer. Far down in the dark something pale nods, no bigger than a hand, in time; it grows without hurrying, and it is an old man on a chair with his back to us, sawing at a viol held upright between his knees. The chair is set down in the window, and the shutter goes with it. He is turned round, a dead weight: his head is left behind, comes round last and comes up, and his eyes are open. Nothing has wounded it: no blood |
| ’Umr at-Tawil, to his second | 216 | none | 2026-12-24 (Phase 19c): the ritual. The cloth draws in and down about the sphere, and then the folds carry it up and forward, over your head. The metal goes from dull to deep and is lit from within, cold; a moment after it the nimbus comes up behind the shrouded head, tongue by tongue. He settles, swaying to a chant that keeps no time, and the floor is gone. Nothing has wounded him: no blood |
| ’Umr at-Tawil, to his third | 190 | none | 2026-12-24 (Phase 19c): it stops. The light stands still in the middle of a beat, and the nimbus with it. One fold lets go of the sphere, then the other; they fall and swing and hang. The sphere stays where it was, lit, in the air. From then on nothing of him moves but what you would see if you went on looking |

The order: the rework list first, each brought to the standard as it is reworked (Charles le Sorcier, the Whisperer, the Flying Polyp,
Mother Hydra, Father Dagon, the Colossus); then the rest, a few at a time, each read again from its tale for what its change is.

### Polyp Swarm — heard (2026-12-20)

The 92-frame change opens the lower mouths one after the other in black blood. The eyes follow as the wind rises
and stay open from then on. The tale's whistling from both sides of the passage suggested the extra throats.
Its sounds (`CLIP_SOUNDS.flying_polyp`): the air drawn in (frame 2), the first throat split (30), the second torn (38), the
black blood (34 and 51), the lids (50), and the throats whistling together at the wind's height (57); the old cry stays on 34.

### The Colossus Beneath the Pyramids

Across 96 frames the feeding hands catch the ground in succession. The lowered head trembles, then the god
rears and the much larger jaws open. The left paw rises as the sand falls away. The lifted head, open jaw
and longer reach of the feelers carry into the second phase. The hide stays whole, so there is no blood.
The strain starts at 4, the hooks click at 24, 35 and 46, the throat calls at 42 and sand falls at 53.
