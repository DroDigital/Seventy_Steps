# The effects rework: blows, warnings and changes of phase as fine as the bodies

The phase that follows the enemy models (docs/CREATURE_MODELS.md) and their weight pass (docs/BOSS_WEIGHT.md), and comes before the
rebalance (docs/REBALANCE.md). The author's brief (2026-12-20): "Following the completion of all enemy modeling, please initiate a
subsequent phase dedicated to substantially improving/reworking the visual fidelity of attack effect visualizers and indicators for
enemies and bosses, as well as supplementary effects such as phase transition visual effects."

**Where it stands (2026-12-25).** The plan was reviewed against the finished game and rewritten (asked for: "review the next phase, make
it better, and then start it"), the foundation was built, and the pilot, Father Dagon, was done end to end. The same day the author widened
it: "make the rework apply to all enemies instead not only bosses", so every ordinary enemy was brought over, all at once ("The
ordinary enemies", below). The author then approved the pilot: "dagon is approved go on with all other bosses", and asked for the
projectiles of ordinary enemies and bosses both. So every horror is brought over ("Every horror"), and everything that is thrown
("The projectiles"), and the moments that are no blow ("The other moments"). The author approved all of it ("Approved the looks"), and the old
drawings are out of the code. **The phase is done**; the rebalance (docs/REBALANCE.md) follows.

**Why here in the order.** The effects follow the bodies and the frames of their blows, so they are drawn once both are final. The
rebalance comes after, because a fight is only as fair as its tells are legible, and this phase moves most of them from the ground to
the body. The warnings that stay are timed back from the blow, so the rebalance's delays and feints need no change to any effect.

## What the games and their artists say (the research, 2026-12-21)

No studio publishes its rules for enemy warnings. The principles below come from published VFX guides and design analyses, and
from accessibility guidelines. The sources are listed at the end.

1. **Clarity first, then the theme.** Riot's VFX style guide sets four goals: visual clarity for gameplay comes first, then little
   clutter, the champion's theme, and surprise. When Riot remade old effects, it ranked readability above the theme. Each effect
   is built round one focal point, with its secondary parts kept down. Its loudness follows its weight in play, so a plain blow
   is never as loud as the greatest one.
2. **The shape says what, which way and how far.** Antonio Gil Herrera (God of War Ragnarök, Halo Infinite): "Shape and profile can
   be clear identifiers", and shapes can "underscore direction, area, or any other information". The size of a particle can mark
   the area a blow reaches. Effects that carry a core mechanic "should often be unambiguous in all settings".
3. **Fast, then it lingers.** A burst that grows quickly and then slows lets the player see its final size: "the slower, lingering
   motion after the rapid expansion offers players enough time to register the final size" (Gil Herrera). The anatomy of our blows
   is in docs/REBALANCE.md, 2: the signal and the attack take at least 20 frames, and the live hit 2 to 4.
4. **The body warns; a sign is the exception.** In the soulslikes a blow is read from the body: its pose's silhouette, its sound
   and sometimes a light (docs/REBALANCE.md, 2). Sekiro adds one sign, its 危 and a sound, for the blows that need their own
   answer. Players read the sound more surely than the sign, and some say the sign hides the body's motion.
5. **One sign, one meaning, and never colour alone.** Kubodera (Death's Gambit): "if they glow red, the expected outcome should
   always be the same". The game accessibility guidelines and Xbox's guideline 103 agree: no essential information is carried by
   a fixed colour alone. Colour backs up a shape, a pattern or a symbol.
6. **A change of phase is a cue.** New patterns are "usually triggered through phase changes after the player has chunked a portion
   of a boss fight" (Kubodera). Each change is announced clearly; Morgott's line "signifies a phase change". FromSoftware hid a
   change of body under a cutscene when it had to (the Nameless King). Our rule is stricter: shown, never swapped
   (docs/PHASE_CHANGES.md).
7. **The retro picture.** The people who rebuild the PS1's look use a low internal resolution, few colours with dithering,
   additive light and camera-facing sprites. The game already has each of these: a low-resolution picture (400 × 225 times the
   resolution setting, 600 × 338 by default), dithered particles and decals, and the post pass's 4×4 Bayer dither and palette.
   The new effects keep to them and do not reach for smooth modern blends.

## What the review found (2026-12-25)

The first plan was written before the last bodies, the weight pass and the new water, fire and snow. Held against the game as it is:

1. **Most of the data it asked for is there.** Nearly every blow already names the part that strikes (`by`) and the point its cast
   leaves by (`from`: `Performer`, `data/bossMoveKit.ts`), and a test holds that each is on its model. No effect read them.
2. **The exact point needs no table either: the clip has it.** `by: 'arms'` does not say which finger of which hand. The clip does:
   the points of that part which travel furthest and pass through the game's own hit sphere are what strikes
   (`render/models/modelStrikers.ts`). Found so for all 840 blows of all bodies, it agrees with the limb the sculptors' own files
   name in all but nine. So a new creature, a re-timed clip and the rebalance need nothing kept in step by hand.
3. **The pictures say where the fault is.** Shot at their moments with `tools/fx_shots.mjs`, Dagon's windups already read on the body
   alone. What fails is the blow: his slam flashed white in the empty air *between* his hands; flat outlined discs three metres wide
   hid him for more than half a second after it; his great sweep, the hands going eighteen metres, left nothing in the air.
4. **A warning on the ground is hardly seen** in play under a flood or in deep moor. Taking most away costs little, and the few kept
   have to be drawn better than they are.
5. **Matter wants a form, not more specks.** A burst was 190 round particles thrown from one point. Water has a sheet that stands up,
   tears along its top and falls; dust has a wall that rolls. That is a mesh with a shader of its own, not another particle.
6. **The changes of phase already carry their beats.** Every horror's `phase` clip marks its sounds, its blood and its landings
   (`snd_`, `gore_`, `land`). Cues hung on those need no clip rebuilt and no marker of their own.
7. **The weight pass has the landing.** Its dust, spray, shake, thump and grass front come where the body comes down
   (`render/landings.ts`). A blow's effect is laid over that, and does not throw the same dust twice.
8. **Two rules of the old plan broke the project's own.** A budget per blow and a test to hold it went against "no budgets"
   (2026-12-12); they are gone, and what an effect costs is measured and said. "No texture or sprite files" went against the assets
   rule; a thing may be made in code or brought in, whichever is best.

## The rules the rework holds

1. **Clarity before the theme.** No effect hides a body's windup, which is now the only warning most blows give, and none stands in
   front of the body for longer than the blow. The hottest, brightest point is the part to avoid; matter and signature come second and
   stay smaller.
2. **From the body.** An effect leaves from the part that strikes and follows its real path, read from the body as it is drawn this
   frame (`render/models/bodyPoints.ts`). A swing's track is the sheet its hand draws. A slam's crown stands where each hand meets the
   ground or the water, on the frame it meets it. A cast gathers at its mouth or its hand, and leaves by it. A body drawn as its
   picture (`?models=off`) has no such points, and draws little more than its casts and its wounds.
3. **A warning only where the body cannot give one.** The author, 2026-12-21: "Not every attack will be preceded by a warning;
   notifications will be reserved exclusively for events that players cannot anticipate or time, such as tentacles emerging from the
   ground or sanity-based attacks, etc." The table is below ("The warnings").
4. **A kept warning's clock is the blow's.** Its whole shape is there from the first frame. Its last 20 frames before the first live
   frame are the same for every warning of every creature: the edge closes in and brightens. A longer windup is a longer hold before
   those frames, never a slower close.
5. **One sign, one meaning, never colour alone.** Each kind of kept warning (the ground opening, the mind struck, an unseen reach) has
   one look for every creature, backed by its shape and pattern.
6. **Loud by weight.** An effect's size, light and hold follow what strikes: how big, how fast, how hard. Fast, then lingering: it is
   at its full size within a few frames and then slows, so that size is seen.
7. **Quiet where there are many.** Round 90 holds: the rework is every creature's, but one that is not a horror is drawn at higher
   fidelity rather than in greater number: the track of what strikes, one mark, a few specks; and a crowd is thinned (`foeCrowd.ts`).
8. **Drawn as the game draws.** Dithered, never sorted; display sRGB; `ShaderMaterial`s on `worldUniforms`; matter lit by the moon, the
   lantern and the lamps, light lit by itself; the lifted floors kept (`tests/attackLook.test.ts`).
9. **Matter is the place's as well as the horror's.** What a hand throws up is what it struck: the flood's water, sand, snow, the
   hall's stone (`world/groundKind.ts`, `wading.ts`). What a horror adds is its own element over that. No scar is burnt into water.

## The warnings

| Before the rework | In it | Why |
|---|---|---|
| a swing's arc, a slam's disc, a ring's, a charge's lane | gone | the body shows them |
| a bolt's or a straight volley's line, a beam's line, a sweeping beam's arc | gone | cast by a body in view: a bolt is seen in flight, a sweep as it sweeps |
| the lane a wall of water will take, a quake's ring as it gathers | gone | the wall and the ring are seen as they come, from the body that threw them |
| a grab's crimson flare and its `danger` alert, a heavy blow's glint | gone | the body's reach shows it; the creature's own sound stays |
| an eruption's mark (tentacles, roots, spikes, what falls from the sky) | kept | nothing of the body shows where or when |
| a lob's landing, and the circle a pool spreads in | kept | where it lands and how far it spreads cannot be read from the throw |
| a beam or a pull whose heart is not the body (the Colour's well) | kept | it does not come from the body at all |
| a vortex's reach and the blast at its heart | kept | a reach the body does not show |
| a gaze, a sanity attack | kept | the mind is struck with nothing to see. A pulse of dread had no warning before it at all: it gets one |

What is kept is told from the blow's own data (`data/warnings.ts` `warningsOf`), so no list is kept by hand and a new blow is sorted as
it is written. An ordinary creature, which had none at all, now keeps the same ones, but for a stone or a bone it throws: that is seen in
its hand and in the air (`foeWarningsOf`). A blow that loses its warning is photographed first (`tools/fx_shots.mjs`): one whose windup does not read goes back to its
model's clip (docs/CREATURE_MODELS.md §10), never to a warning.

## The foundation (built)

- **`render/models/modelStrikers.ts`**: what strikes in a blow, and where a cast leaves, from the clip.
- **`render/models/bodyPoints.ts`**: those points in the world, from the body as last drawn; any anchor by its name.
- **`render/bodyTrails.ts`**: the sheet a striking limb draws, behind it through the air: it carries on the way it was thrown, falls
  under its own weight and tears as it thins. A hand that goes low over water also draws the water up after it in a curtain.
- **`render/fxSheets.ts`**: matter that stands: a crown or a wall thrown up round a point, or along an arc of it, and the foam or dust that
  runs out flat from it. One instanced mesh; its top is torn by noise, it rises fast, hangs and falls.
- **`render/matterForms.ts`**: what matter does where a body meets it or lets it go (a crown, a ring, a front, a breath, a burst, a gathering, the
  pieces), for blows, casts, shots and changes of phase alike; `render/fxChips.ts`, the pieces with a body of their own. How every form stands and moves
  is in **`data/fxMatter.ts`**, the light and the dither they share in `render/shaders/fxMatter.ts`. All of it thins near the lens, so that a wall of
  water passing over the eye does not white the picture out.
- **`render/bodyFx.ts`**: a horror's blows from its body: contact found as the hand meets the ground or the water, its crown, its drops
  and its light; the breach's ring, the charge's bow wave, the voice from the mouth. 
- **`data/warnings.ts`** and **`render/keptWarnings.ts`**: which warnings a blow keeps, and how they are drawn: on the water where there is any,
  and in a pale line, for a horror's own hue went dark on it.
- **`render/fromBody.ts`**: whose line of `data/horrorFx.ts` a body goes by, and whether it is drawn as its model (with `?models=off` only
  the few effects that need no body are drawn).
- **`data/bossPhaseFx.ts`** and **`render/bossPhaseFx.ts`**: a change of phase's cues, each on a mark its clip already has, or on a frame of it.
- **`tools/fx_shots.mjs`**: every blow at six moments (its tell begun; its last 20 frames begun; 6 frames before it lands; it lands; it
  ends; half a second after), from the investigator's shoulder and from the side, with what each costs; and the change of phase.

## The ordinary enemies (built, 2026-12-25)

Their marks were laid where a blow's numbers put them, turned about the body's middle, and hung in the air a metre from the claw. Now:

- **The limb draws its own track** (`render/foeBody.ts`), in the grain of what its line in `data/foeBlows.ts` says it is (`data/foeTrails.ts`):
  three lines for claws, two for teeth, one clean smear for a blade or a fist, a thread for a tail or a feeler, stitches for a needle, torn
  matter that falls for ooze, a glow for a spell's hand. The tempo stretches it, the matter lights it, the creature's three hues colour it.
  So no table was added: a new creature's line gives it its track.
- **Its mark** is laid at the limb as the blow closes, along the way it goes; a stroke is the track itself. The wound's mark lies along the blow.
- **What comes down throws up the ground it meets**: a low roll of that ground's dust, or a small crown of water. A bite in the air lays no ring
  on the floor any more.
- **A cast** gathers at the hand or the mouth that gives it, and its mark stands there as it leaves; a gaze leaves by the eyes; a voice's
  breath is seen at the mouth.
- **The glint before a heavy blow and the crimson flare and alert of a grab are gone**, by the same rule as the horrors'. A dread, a look, ground that opens and
  what spills are warned of, on the same clock.
- **A swarm** (the rats, Yig's children) bites with its three foremost, and each of their jaws draws its own (`Posed.pack`, `render/models/bodyPoints.ts`).
- **One of a horror's kind met on the road** (the common shoggoth and flying polyp) and a horror called up as a servant have no fight of their
  own: they strike and cast as horrors, and are warned of as ordinary creatures are (`render/telegraphs.ts`).
- **A crowd**: the three nearest draw every limb; the next five one limb, fainter; the rest as `foeCrowd.ts` lets them.

A blow that lands on the investigator marks the wound (`render/foeWound.ts`).

## The matters (built, 2026-12-25)

Water was Dagon's. Fourteen matters now have forms of their own (`data/matterKinds.ts`): water, dust, earth, flame, frost, venom, ichor, spore, ash,
glyph, star, gaze, shadow and sound. Each is told by its shape before its colour:

- **How it stands** (`render/shaders/matterKinds.ts` `matterWall`): water tears into fingers; dust rolls; earth is clods; flame burns in tongues; frost
  stands in spikes; ichor is a thick black sheet with a wet rim; signs hang in rows; eyes open and shut in it; shadow reaches up in arms, black
  through, its rim lit; sound is ribs of air.
- **How it lies** (`matterFlat`) where it runs out over the ground, and **how it is drawn** (`matterStrip`) behind a limb or a shot.
- **What breaks off it** (`render/fxChips.ts`): lumps, slivers, flakes and drops that are solid, tumble, bounce and come to rest, or specks where it has
  no body (sparks, bubbles, puffs).
- **How it behaves**: what falls and what rises, how long it hangs, how much light it gives.

What is thick is never seen through: it wears away at its edges as it goes. A half-dense dither over a dark thing reads as a mesh.
Water is as the author approved it on Dagon, and no other matter's numbers touch it.

## Every horror (built, 2026-12-25)

Each of the 49 has a line in `data/horrorFx.ts`: two matters out of its tale, and how its limbs draw them (a torn sheet, three lines of claws, a blade's
clean smear, a lash's one thread). No two have the same pair in the same order, so that with the colours taken out they are told apart. Cthulhu throws the sea
and his own ichor; Hastur the Sign and the tatters; Curwen his furnace and the "essential Saltes"; Lilith the Black Moon's dark over Red Hook's fire.

- **Blows** (`render/bodyFx.ts`), as Dagon's: the track of what strikes, the crown where it lands, what flies off whoever is struck.
- **Casts and what they open** (`render/castFx.ts`): it gathers at the mouth or the hand that gives it, and bursts there as it leaves; marked ground stirs
  and then opens in it; what falls from above falls as lumps of it; a pull drags it in along the ground.
- **What a level sweep draws** opens upward as it goes: a level sheet is seen edge on, as a line.
- **A lash** draws only the first of its matters: feelers strike by the dozen.
- **Lumps are capped** at about a forearm's length: a thing forty metres tall throws more of them, not boulders with faces.

### The changes of phase

`data/bossPhaseFx.ts` has a table for every horror and every change that it acts, 53 in all, written from what its act shows (docs/PHASE_CHANGES.md): Medusa's
hair goes up and spits; the hide that Rhan-Tegoth wrung out crumbles; the bottles answer the Terrible Old Man's cane; Curwen's furnace stands up round him at
the words, and later the blue-grey salts come off him. A cue comes on the sound its clip marks there, or on its frame where the clip marks none. The scenes of
the changes (`data/cutscenesPhase*.ts`) say where all this is looked at from.

- What stands up round a body stays under half its height: a change of phase is the body's, and nothing hides it.
- What bursts up in the air is pieces only. A crown standing on nothing looked like one, worn by nobody.

## The projectiles (built, 2026-12-25)

Asked: "did you also make the projectiles of the ordinary enemies look way better and less crude ? and will the projectiles of bosses be reworked as well ? if
not do both." Every one of the 64 forms of `data/shotForms.ts`, an ordinary enemy's or a horror's, was a handful of flat faces in one to three flat tones, with
round specks behind it. Now:

- **Its body is sculpted** (`render/sculpt.ts`, `render/shotKit.ts`, `render/shotShapes*.ts`): solids blended and carved into one another as clay is, then
  meshed, with some thousands of faces. Each part of it is painted and says what it is made of (stone, bone, glass, iron, flesh, slime, paper, fire). They are made
  on other threads before the menu opens (`render/madeAhead.ts`, `madeWorker.ts`, kept by `shotBodies.ts`); one thrown before its body is ready is made there and then.
- **Its matter is lit** (`render/shaders/shotMatter.ts`): grain, veins, rime or rot by what it is, the moon, the lantern and its caster's light on it; wet things
  shine, glass is seen into, what is light is white at its heart. A shot shows a little of itself in the dark, so that a thing which can kill is never lost in it.
- **It leaves something** (`render/shotFx.ts`, `data/shotTuning.ts`): a wake of its own matter that is round at the thing itself and tears behind it, and pieces shed in
  flight; the hand that threw it bursts a little; it breaks where it lands in what it was made of (a phial in glass and venom, a skull in flakes of bone).
- **Quiet and loud**: an ordinary enemy's has a thinner, shorter wake and a third of the landing.

What it strikes with, how fast it flies and how it turns are unchanged.

## The other moments

What a horror does that is neither a blow nor a change of phase. The old plan was one line ("an arrival, a summoning, a stance broken").
Photographed (`tools/moment_shots.mjs`), each was found worse than the line said, and one was not in it at all:

| Moment | What stood there | What it becomes |
| --- | --- | --- |
| **An arrival** | The model has an act of its own for it, with its sounds marked, and the scene threw 14 to 50 round dots about it (`cinemaBursts.ts`) | A table of cues for each horror (`data/bossArrivalFx.ts`) on the marks of its own `arrive` clip, as its change of phase has. Without the scene, or without a clip: what it is made of drawn in from round about as it comes into view |
| **A summoning** | The servant stood there, whole, on the frame it was called, and a ring burst round its feet | Something runs from the caller's hand to the place, the ground opens there, and the servant comes up out of it; one that flies or is no flesh is put together out of the air |
| **A stance broken** | The flare and the sparks of any wound | The pieces of a broken guard fly from where it was struck: one sign, the same for every creature and for the investigator |
| **An opening to a riposte** (missing from the plan) | Nothing: a parry or a shot in the wind-up opened 64 to 96 frames that nobody could see | The same pieces hang in a ring where the blow is to go and drop one by one as the time runs out: the last to fall is the end of it |
| **A fall** (missing from the plan) | 51 deaths written from the tales, drawn in round dots, rings of light and stains in a screen-door dither | The same tables, their matters drawn as the blows' are, let go from the body's own bones; stains that lie whole |

- **One player of cues** (`render/bodyCues.ts`), out of `bossPhaseFx.ts`: a cue is let go by an act of the body, whichever act it is.
- **An arrival's clock** is the picture's and not the simulation's: its scene holds the world still.
- **One sign, one meaning**: pieces that fly mean a stance has broken, pieces that hang mean strike now. They have a shape and a count, so
  nobody needs their colour. A colossus' hang where a blade reaches it, not at its breast ten metres up.
- **Quiet where many**: an ordinary creature's broken stance is seven small pieces, a horror's thirteen with its own matter behind them.

Built (2026-12-25), and what each stands on:

- **Arrivals** (`data/bossArrivalFx.ts`, `render/bossArrivalFx.ts`): 46 tables on the marks and frames of the `arrive` clips. The Hound,
  Brown Jenkin and the Dunwich Horror have no such clip: theirs (`COMING_FX`) run by the clock of the scene, or from the frame the unseen
  one is woken. What any of them has when it is met again and no scene is played is `comes`.
- **Summonings** (`data/calledTuning.ts`, `render/callFx.ts`, `render/servantRise.ts`): the ground breaks in a line from the caller to the
  place in 0.22 seconds, and the servant comes up out of it with the caller's matter running off it; the Mi-Go and the night-gaunts come
  down out of the air, and people, who were never under the ground, step out of a dark that stands up and falls away. The simulation has
  the servant on its feet from the first: only its picture is late, by a second at most.
- **A stance broken, an opening** (`data/stanceTuning.ts`, `render/stanceFx.ts`): the opening is eight slivers of bone about the spot to
  strike, each an eighth of the time there is; the last drops a little before the end, so a blow begun while any hangs is in time.
- **Falls** (`data/bossFallFx.ts`, `render/bossFallFx.ts`, `data/fallMatter.ts`, `render/bossDeathFx.ts`): a table for each of the 51 deaths, on the
  marks of the last body's `death` clip. The deaths' own cues stay (their sounds, their lights, what is written), and what they threw as round
  dots is thrown as pieces, water or signs from the bones; the rings of light are gone. A body that bursts goes in under half its death (`by`)
  and does not stand there after its own blast; Hastur's robe goes in torn strips from the hem up (`strips`), not in level bands.
- **An ordinary creature's fall** (`render/foeFallFx.ts`): the ground stands up low about it as its body meets it, read from its joints, and
  not at the blow that killed it; on its knees and again as the rest follows, for one that goes down so. What crawls, swarms or fades raises none.
- **A fall's clock is the body's** (`render/deathClock.ts`): a horror's scene slows its fall to a fifth, and what streams off it goes on for as long as it falls.
- **Light no longer in dots**: the rays of the `star` matter are whole and go to a point (a ray thinner than a texel of the picture was a line of dots), and `ash`
  thins out at its edges and is not sieved.

## The order of the work

1. **The pilot: Father Dagon** (tide). Done, and approved by the author (2026-12-25). What it taught the rest:
   - A wall seen from its own front is edge on: a bow wave needs the water shoved up ahead of him as well as the two sheets peeled off.
   - A voice that carries eighty metres is not seen at its edge. Its ring closes from just behind who hears it, and its fronts run
     thirty-odd metres and no more.
   - Drops are told by the body's height: fifteen centimetres is a pixel off a thing eleven metres tall.
   - What is laid along the limb at one moment falls as a curtain; what is laid behind it as it goes is a blade's track.
2. **The ordinary enemies**: done (above).
3. **Every other horror and every projectile**: done together (above), since a matter once drawn serves blows, casts, shots and changes alike.
   Approved.
4. **The other moments** (the plan read again against the code and rewritten, 2026-12-25; "The other moments" above). Done, and approved.
5. **The old paths out**: done (2026-12-25). `?fx=old`, the blows drawn by their numbers (`attackFx.ts`, `meleeFx.ts`), the arcs, discs and lanes no
   blow asks for, the guard's sparks and the grab's flare and alert, the round particles of bolts, summonings, arrivals and falls, and the
   marks and kit moves only they used. docs/ATTACK_FX.md was rewritten to what stands. The test that fired every creature's moves with
   stand-ins now runs the game's own effects beside each creature's posed model (`tests/bossFxHelpers.ts`), and holds that no blow is drawn with nothing.

## Done when

- Every horror's blows, every ordinary enemy's and every change of phase meet the nine rules, photographed again.
- Tests show that no blow the body shows draws a warning; that the last 20 frames of every kept warning are the same; that every blow
  finds what strikes and every cast a point on its body; that every cue of a change of phase is a mark of its horror's own clip and a
  point on its model; and that the floors and the signatures are still distinct.
- What the busiest fights cost (the colossi, a summoner's room, a crowd) is measured before and after (`?bench`, F3) and said.
- The author watches a set of fights (one of each band, a crowd of foes and three changes of phase) and judges them.

## Sources

- Clarity first, the focal point, loudness by weight: [League of Legends VFX style guide (PDF), Riot Games, 2017](https://nexus.leagueoflegends.com/wp-content/uploads/2017/10/VFX_Styleguide_final_public_hidpjqwx7lqyx0pjj3ss.pdf);
  [Behind the scenes of VFX updates, Riot Games](https://www.leagueoflegends.com/en-gb/news/dev/dev-behind-the-scenes-of-vfx-updates/);
  [Clarity in League, Riot Games](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/).
- Shape, colour, contrast and timing: [Antonio Gil Herrera, VFX as game design tools: the ludology of VFX in God of War: Ragnarök and Halo Infinite, Game Developer, 2024](https://www.gamedeveloper.com/design/vfx-as-game-design-tools-the-ludology-of-vfx-in-god-of-war-ragnarok-and-halo-infinite).
- Readability, one sign for one meaning, Sekiro's sign, cues at a change of phase: [Alex Kubodera, Designing for Difficulty: Readability in ARPGs, Game Developer, 2022](https://www.gamedeveloper.com/blogs/designing-for-difficulty-readability-in-arpgs).
- Players on Sekiro's sign and its sound: [Steam discussion](https://steamcommunity.com/app/814380/discussions/0/1771511442689734855);
  [Nexus Mods forum](https://forums.nexusmods.com/topic/7510946-mod-request-coloured-kanji-for-sweepthrust-attacks).
- A change of body hidden under a cutscene: [PC Gamer on the Nameless King in Nightreign](https://www.pcgamer.com/games/action/one-of-elden-ring-nightreigns-returning-dark-souls-bosses-launches-into-the-stratosphere-halfway-through-the-fight-to-hide-that-he-gets-replaced-by-a-second-smaller-guy).
- Colour never alone: [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/);
  [Xbox Accessibility Guideline 103](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/103).
- The PS1's look rebuilt: [Godot PSX style demo](https://github.com/MenacingMecha/godot-psx-style-demo).
- The anatomy of a blow: [Anatomy of an Enemy Attack in Dark Souls 3, Game Developer](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3).
