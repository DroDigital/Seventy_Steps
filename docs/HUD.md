# The HUD (what is on the screen while one plays)

Asked for on 2026-12-29: "Significantly improve the HUD in every and any way." An earlier round (2026-12-23) made the HUD answer (a press that cannot be met
flinches, a dose is called for with its key) and left its look and its corners as they were. This one takes all of it: look, motion, what it tells and when,
how it reads, how it is kept from standing in the way.

## What was wrong (photographed on 2026-12-29 at 1280×720, before a line was changed)

1. **Too small.** LUCID, REAGENT, REVOLVER, OIL, INSIGHT, ECHOES, the hour, a foe's name, a horror's name: 9.5 to 12 px of a 720-line window, wide-spaced
   capitals. The menus hold nothing under 13 px since 2026-12-24. 10.5 px is 15.75 px at 1080 lines, and what is asked of a PC game there is 18
   (Xbox Accessibility Guideline 101).
2. **Three bars alike.** Health, stamina and sanity lay 2 to 3 px apart, one shape, told apart by hue alone, and were as long for a new investigator as for one
   with thirty levels of Vigour. The eye beside them, the one thing on the screen that is only this game's, was 20 px wide and read as a dot.
3. **Rows of words** under the bars (five of them, six with oil) for what are four things carried.
4. **Notices all alike**, over the investigator's legs, in capitals so wide that a line broke with one word left over. A parry, a locked gate, a finished
   quest and a mind that gives way looked the same and queued for the same place.
5. **The horror's bar** had its name at 12 px in a corner, the same red for the Colour and for Dagon, came at once and went at once. Its stance (what heavy blows
   wear down, 2026-12-25) was told nowhere.
6. **The quiet walk** laid everything at 30%: bars and words became dark smudges, neither there nor gone.
7. **The minimap** heaped the Elder Sign's mark, the quest's and the investigator's arrow on its middle. ◈ and ✦ beside the counts could not be seen at all.
8. **Things the game knew and did not say**: how long Laudanum's calm and the Reagent's hold last; that a run has left one winded, and until when; that the stamina is
   overdrawn; that a foe stands open; that a blow is being wound up behind one's back; whether the one locked on is in the revolver's reach.
9. The game's own *Reduced motion* switch did not reach the HUD, only the system's.

## The idea

**The investigator's own instruments.** What is on the screen are things a man of 1928 carries in a coat and a doctor's bag: a dial under a watch glass, a pressure
column, a syringe, a bottle, the cylinder of a revolver, a pocket compass. They are drawn in the menus' hand (`src/ui/menuCss.ts`: Vollkorn, engraved capitals from 26 px,
hairlines that fade, brass and lilac, no box and no frame), slim and muted: thick saturated bars were called "awful" (DECISIONS, round 33).

**One thing is bold: the eye.** The author, the same day, having seen a painted one: "Make the eye, the animations and vitals look much better in every way. the eye should actually be a tripo made
eyeball model with one for each threshold which transitions cleanly and distrubingly between the states, also the vitals should look way better, and animated/stylized creatively and inspired while still never
being distracting or too much." And: "the eyeball should be looking around constantly and more frantically the lower sanity while reaching a lovecraftian state/look at unmoored that looks abyssal". So behind the
dial's glass lies a real eyeball, four of them, one for each band of the mind, and it is never still. What it is there for is what the face in the middle of *Doom*'s bar was there for: one glance at it, out of the corner of an
eye, says how one is. Everything else on the screen stays quiet beside it.

**The rest is glass.** What a body has is kept in three vessels of one glassblower's make, let into the same brass: **blood** (health), a dark liquid that clings, sloshes and runs with the heart; **breath**, a pale mist with a
pith ball riding at its end, as in the flow meter of a gas bottle; **the mind**, the ring about the eye, a Geissler tube: a glass drawn round in a circle in which a thin gas glows, steady while the mind is whole, and
breaking into crawling beads of light as it goes. Three stuffs, three ways of moving, so that none is told by its colour alone; and every one of them moves for a reason.

**It keeps out of the way.** What is whole needs no saying, and what is well hardly moves: at rest nothing in the vessels changes by more than a twentieth of its brightness; need is what makes them quicken. In peace the HUD draws
itself in: the vessels slide back into the case, what is carried goes, and only what wants looking after stays (a cylinder half empty, a mind that is failing). At the first blow it all comes back.

## The parts

Sizes are pixels of a window 720 lines tall (`src/ui/uiScale.ts`); the corners are where the author wants them: the vitals top left, the first steps' hints bottom left.

### The mind (top left): the dial
- 92 px across. From the rim in: a brass case; the tube of the mind, full at a hundred and running out against the clock, with a mark at the floors where the mind falls a band (70, 40, 15); a line of brass; the well, and in it the eyeball,
  64 px wide, with a watch glass over it.
- The gas has the band's colour (clear water, periwinkle, violet, magenta, as before). What is lost stays a moment in magenta and goes out. Lucid it burns evenly; Uneasy it wavers; Fractured it has parted into beads that crawl along the tube; Unmoored it
  gutters.
- The band's word (its colour) and the figure stand beside, under the vessels: 15 px.

#### The four eyes
Made with Tripo Studio from words alone (`tools/eye/sources.json` has every prompt), made true and thinned out by `tools/eye/bake.py`, in the Studio's own pictures. Asked for without painted-in reflections: the wet light on them is laid by the game, so that it stays where the lamp is
while the eye turns under it.
- **Lucid**: a sane person's. Clean ivory, a grey-blue iris with an amber star about the pupil. What is mirrored in it is a window.
- **Uneasy**: the same eye after a month without sleep. Red arteries come round from behind and fork toward the iris; the pupil stands wide.
- **Fractured**: old ivory, crazed like a glaze; black thorns grow over the rim of an iris that has begun to burn; the blood stands under the white at both sides. **Its pupil is dividing**, as a cell does: drawn out, waisted, two, and one again, never the same
  for long. The window mirrored in it is broken.
- **Unmoored**: no eye of ours. Where iris and pupil were, a pit goes down, its lip lit by a cold magenta, and in the pit a gulf turns, far down, with a few stars in it. Small lidless eyes have opened in the blue-black skin and look about, each for itself; one shuts, another opens. A crown of
  short feelers sways past the brass. Nothing holds it any more: at times it rolls right over. And at times it goes dead still and faces the player, and far down in the pit something kindles that is what Robert Blake wrote last of all: *the three-lobed burning eye*. It mirrors nothing.

#### Always looking about
It looks as eyes do, in leaps (a leap takes a tenth of a second and less, and lands a little past or short) and holds between them, with a fine tremor. How often and how far runs on from one end of the mind to the other, not in four steps (`src/data/eyeTuning.ts`): at a hundred it holds a look for one to two seconds and strays
little; at seventy it looks twice at the same place; at forty it holds nothing for much more than half a second; below, it darts, starts, now and then stares, and darts again. A stare is long and a look is not, so stares are rare (four to six in a hundred): with one in five, as it was first set, the Unmoored eye rested more than any other (measured on
2026-12-30: still for half of the time), which is the contrary of what was asked. A whole mind watches what threatens it (a foe locked on, one that winds up out of sight); a broken one looks at what is not there. A blow draws the
eye to where it came from, a loss that jolts throws the pupil wide. By a lamp it is mending: the pupil narrows, the light in it is a flame's, it calms.

#### From one to the next
- **It is always on its way.** Within a band the next eye's skin is already coming round from behind, in fingers, as far as the sanity has fallen toward the floor; it goes back as the mind mends. So the eye reads between the floors too, and at the floor only the front is left to go.
- **Lucid to Uneasy: it rolls over.** The ball turns up and right round behind, white, and what comes up from below is not the eye that went. It overshoots, and stares at the player for half a second.
- **Uneasy to Fractured: it breaks.** The front cracks along jagged lines from the pupil out and comes off, piece by piece, and what looks out from under it has been there for a while. The watch glass cracks with it.
- **Fractured to Unmoored: it opens.** The pupil widens past the iris, past the white, and swallows the ball from within: first black, then the lip of the pit and its light, then the small eyes, then the feelers uncurl over the case. The glass falls out.
- Each takes a second and a quarter. As the mind mends each runs backward, slower. A fall over two floors goes by the way of the worse. With *Reduced motion* one dissolves into the other, and the eye looks straight ahead and holds still.

### The body: two vessels out of the dial
- **Blood**: a glass tube 13 px thick, out of a brass socket in the case, with a brass collar at its far end. Its length is what the body can bear: 212 px at the start's 160, longer with every level of Vigour, with an etched mark at every fifty. Lit like the ball, from the upper left: a thin hard light along the top of the
  glass, and along its foot the soft one that a round glass gathers. The liquid climbs the glass at its end and has a bright lip: that is where one reads it. Slow threads turn in it, and with each beat of the heart a swell runs out from the eye: hardly to be seen in a whole body, plain in one at death's door.
  - **A blow** throws it: it sloshes and settles, and the whole instrument is knocked a little away from where the blow came from. What it took stays on the glass as a film, thins, and runs off.
  - **What a dose would give** is a fine green notch in the glass, while one is hurt and has one; while a dose works, green threads run in with the blood. In the light of olibanum they are rose and gold, for as long as wounds close in it.
  - Under a third the blood is dark and the glass crazed. While the Unmoored mind wears the body away, magenta wisps leave the blood's end.
- **Breath**: a tube of 8 px under it, longer with Endurance, a straw-pale mist in it and at its end the ball: the exact mark. It rushes back with a run and leaves a paleness behind that is gone in a quarter of a second. Winded, the mist is grey and the ball dull, and a notch shows where a run can be taken up again; what is owed grows dark red
  from the foot. Asked for what there is not, it starts and reddens.

#### How it is drawn
One small canvas with a WebGL context of its own (`src/render/instrument/`): the ball into a picture of its own first, then the case about it and the glass over it, so that a crack can shift what lies behind it. It is painted sixty times a second while something happens and thirty while nothing does. Where there is no second context to be had, or while it is lost, the
instrument stands there without its eye, painted as the companion's is (`src/ui/plainInstrument.ts`).

### What is carried: the belt
- Four things, drawn, 30 px high, each with its count at 17 px beside it: **the syringe** (its plunger stands where the doses do), **the bottle of Laudanum**, **the cylinder seen from behind** (six chambers, brass or silver
  or empty; it turns a sixth with each shot and once about when it is filled; beside it what is spare, lead and silver), **the flask of lamp oil** once one is carried, in the colour of the salt that is to go into it.
- The word under a thing, and its key as the menus draw keys, come when it changes, when it is called for (hurt and doses left; the mind Fractured; the cylinder empty; `ui/hudCalls.ts`) or asked for
  in vain, and go again. A thing called for is lit and lifted.
- **A ring round a thing runs out with what it does**: the Reagent's hold on the body (8 s), Laudanum's on the mind (10 s).
- **The lantern is not on it**, and nothing of the lantern stands on the HUD. It was tried there on 2026-12-30, small, with the oil's name and the next one beside it, and the author would not have it: "I don't like that you put it there, it clutters the clean look". What burns, how much of it is left, that it fails and that
  it is hooded are seen in the lantern at the hip and in its light. What cannot be seen there is said once, where the notices are.
- The belt takes further things (`belt.add`).

### The compass (top right)
- A brass pocket compass, 140 px: the ground seen, clearer than it was; N, E, S and W on its rim, turning with the view (or north up, as set). The investigator's arrow is over everything, and what lies under it gives way.
- What the foes left that is rare glints on it in its own hue (`drawLeft` in `ui/minimap.ts`, over the marks and under the companion and the arrow), held at the rim where it lies farther off.
- Below it the night: the moon on its arc with the hours marked, and the hour's name.
### The quest followed
- Under the compass, where it was built (2026-11-14), at the menus' sizes: title in brass over a hairline, what is asked 15 px, the way 14 px. What has been done is crossed out for a second before the next line is written in.
### What is picked up, and the counts (bottom right)
- The list stands as it was made on 2026-12-28; its type comes to 13 px and over. The counts have the menus' purse: the game's own mark, the word, the figure at 20 px. When a level is within reach the count turns
  green and bears the Elder Sign, where it is to be spent.

### The middle: one column, so that nothing falls on anything
From the foot up: the horrors' bars; the prompt, or in its place the sign of a hold; the notice; the gauges of the afflictions; what is overheard. Each moves up for what comes under it.
- **The prompt**: key, words at 16 px, on a dark with no edge.
- **A notice** is a small composition and no longer a line of capitals: its mark (the eye, a quill, the Elder Sign, a horror) in its colour, what it says at 17 px, and under it at 14 px what can be done about it.
- **Nothing is told while it cannot be read.** The clock of the notices and of the list of what was picked up stands behind every screen and under a cutscene, so what a horror leaves is told after the scene of its death (`unseen` in `ui/hud.ts`; `tests/hudAfterScene.test.ts`). What the map or a find's card says of itself is shown after it only if it is put away at once (`createAside`). While that list is up, the quest followed steps back where the two would meet.
- **What answers a press** is a notice that waits for nothing (`stead` in `ui/noticeFade.ts`): the oil chosen for the lantern, with its mark in the oil's colour and how many flasks there are (`ui/lanternWords.ts`). The next press puts the next in its place with no fade between, and a notice it found standing comes up again after it.
  It is gone in two seconds.
- **The gauges of the afflictions** (2027-01-02, asked: "a filling gauge, similar to the system in Elden Ring"; `ui/ailSigns.ts`, docs/AFFLICTIONS.md §2): one row for each that has touched him, its sign in a well of glass and a glass beside it, 190 px for an
  ordinary one and longer as his levels lengthen what it holds. A blow fills it by a piece; between blows it runs off; gone to nothing, its row goes. Full, it takes hold: its name stands by it for two and a half seconds, its sign is lit and the gauge burns down as the
  affliction runs its course. Bleeding's fills anew meanwhile, over what is left of the wound. Several stand one under another. By its sign, its name and its matter as well as its hue, so that none is told by colour alone.
- **Each is filled by its own matter** (2027-01-02, asked: "dramatically improve the overall look of the status effects in every and any way"; docs/AFFLICTION_LOOKS.md §4). The well and the glass are of the make of the vessels of blood and breath, and are drawn on one canvas behind the rows (`ui/phials.ts`,
  `render/instrument/phials.ts`; where there is no second context, the style sheet's plain runs). Blood clots, beats with the heart, hangs in drops under the glass, spurts as the wound opens and dries to a brown crust. Bile leans and blisters. A spill of paper chars along its length, and stands in flames once it has hold; put out, it smokes. Frost
  grows forward in needles and bristles out through the glass, and melts to beads. In the haze of a delirium an eye opens as it fills (the sign itself lies on its shut lids till then), others open along it, and the whole is seen twice. The gaze and the stone have theirs: amber eyes with slit pupils in a violet light, and a crust. What wears off leaves its trace where it stood. Thirty pictures a second at most, sixty while something happens, none while nobody is ill; in a small window the line of what he has to do gives way to more than two of them (`PHIAL.many`); with *Reduced motion* one for each thing that changes.
- **The small signs** beside a foe's line of life, a horror's name and the companion's instruments hold the same in little (`ui/markArt.ts`): the sign fills from its foot, each with its own edge, and once it has hold a drop falls from it, bubbles come loose of it, it burns, it bristles, or there are three of it.
- **The sign of a hold** (2026-12-29; `ui/holdSign.ts`): while something has him, the three buttons that wrench at it, pressed in turn to show how, and a line that is worked loose from its middle outward with each press and jolts as it gives. It takes the prompt's place: there is one thing to do.
- **The weapon oils** are said as the lantern's are and stand nowhere on the HUD (`ui/coatWords.ts`): the one chosen and how many bottles there are, the next one when the last bottle of a kind has gone on, and why a press did nothing. What is on the blade, and how much of it is left, is seen on the blade.
- **What a blow did** (parried, riposte, guard broken, interrupted) is said at the foe, the moment it happens, and waits for nothing.
- **The line a journey leaves standing** (docs/VEIL.md) comes to rest where the notices are, over the prompt. Until it has gone the notices and what is overheard wait for it, and in a narrow picture the first steps' card does (`said` in `ui/hud.ts`). While the world is apart there is no HUD at all: it goes in a fifth of a second.
- **The gaze and the stone** (what a horror lays on one until it breaks) stand here in the middle, where the eyes are, and no longer in the far corner.

### A horror
- Its name in the engraved capitals, 26 px, over the middle of a bar half the picture wide, in the colour of its own blood and not everyone's red (`veinOf` in `ui/bossBar.ts`); one whose blood is black, or that has none, has the colour its blows warn in, for a black bar cannot be read. It comes as the fight begins: the hairline is drawn from the middle out, the bar fills, the name comes up like ink.
- A notch where each later phase begins; passed, it breaks and a light runs down the bar, which is darker from then on.
- **Its stance**: a brass hairline under the bar that grows from the middle as heavy blows wear it down and meets the ends as it breaks; then it burns while the opening lasts. Unworn, it is not there.
- **What afflicts it** stands beside its name: each sign, small and bare, filling from its foot, with a line under it that burns down while the affliction holds.
- Dead, the bar runs dry, frays and is gone in a breath and a half, not between two frames.

### On the world
- **The mark on the foe locked on**: four strokes about a point. They close as it takes hold; stand wide when the foe is past the revolver's good reach; the point is hollow while the cylinder is empty. While the foe stands open they
  join into a gold diamond that shrinks with the time left.
- **A common foe's plate**: name 13 px, bar 5 px, its poise worn under it while it is the one locked on; gold while it stands open. Beside its bar the signs of what afflicts it, 17 px, filling from the foot.
- **A blow from out of sight**: a faint crescent about the middle of the picture, on the side it comes from, from when a foe that is off the picture winds up at the investigator until it falls. Three at most, never for one that can be seen.

- **The corners are kept free** (`CORNERS` in `data/hudTuning.ts`, `underCorners` in `ui/onPicture.ts`): a plate or a word at a foe that would lie over the vitals or the compass is set under them; a plate that would have to go farther than 46 px from its foe is left out, unless that foe is locked on. Words at one foe stand under each other.

### The companion (local co-op)
- The same instruments at four fifths of the size, at the lower right over the counts: a dial with II in the place of the eye, the two vessels, what is in their hand, Reagent and revolver. The ring is whole while they stand; struck down it is the time they have left, and as they are raised it fills in green. Over their head a small II with the
  same ring; at the picture's edge, pointing, when they are out of it.

### First steps, keys
- One key cap everywhere: the menus'. The card keeps its corner; type 14 and 15 px.

## A narrow picture: a phone, a small window, the interface set large (2026-12-30)
The game is not on phones yet; it runs in a browser, where one may open it. A phone's screen on its side is a picture 693 px wide, one held upright 390, and at 150% interface a 1280 window leaves 853. There the corners ran into each other.
- **The HUD has a scale of its own** (`--hud`, `hudScaleFor` in `ui/uiScale.ts`): the interface's, but never so large that its layout has less than `UI.hudAcross` (640) across. So on a phone held upright all of it is there, small, inside the letterboxed picture.
- **Under `UI.hudNarrow` (940) across** the page bears `data-narrow` and the parts are set closer (`NARROW` in `ui/hudCss.ts`): the first steps' card over the prompt's line; the quest tighter, its second entry left to the journal, and out of sight while a notice or the list of what was picked up is on; the companion's instruments under the investigator's. The two vessels are drawn to a shorter scale
  there, so that thirty levels of Vigour do not run into the compass (`room` in `ui/bodyVessels.ts`).
- **The great words** stand between the vitals and the compass where there is room; in a narrow picture under both. What would lie beneath them makes way, and a notice and the list of what was picked up wait until they have gone. They are never wider than the picture, wide or narrow.

## Sound
What the HUD does is mostly silent. Four small sounds, made in code (`data/sounds.ts`): a run or a roll with no breath for it, a dose or a flask there is none of, the glass of the dial cracking (Fractured and Unmoored, in the place of the band's own sting), and a level come within reach (two low notes, far off, once for each level: `LevelReady`).

## What holds for all of it
- Nothing under 13 px. Nothing under 4.5:1 over what it stands on (3:1 from 24 px), over snow and over fog as in the dark: a halo on every word, and behind each cluster a dark that has no edge (`ui/softShade.ts`).
- No box, no plate, no frame about words.
- Nothing told by colour alone: the mind is round, health is thick, breath is thin; an opening is another shape.
- *Reduced motion* (Settings › Accessibility) stills all that moves for its own sake: the eye looks straight on, nothing slides, turns or beats; what changes still changes.
- All words through `t()` and `story()`, in four languages; every key through `glyph()`.
- It writes only what changed. Its cost is measured before and after.
- No new settings (PR #295 took seven away): what is right is right for everyone.

## Kept as it was, and why
The corners (round 52, the author's), the bands' colours, the great words and the realms' cards (`ui/banner.ts`, `inkTitle.ts`), the loot list's look, the heart that swells the health bar, the damage a run of blows adds up to, gates without a key
(round 60), the ◆ on the prompt of an Elder Sign with something to spend, one death word alone on the screen.

## How it is seen and checked
- `node tools/hud_lab.mjs <out dir> [state ...]`: the whole HUD over a still, with a game and no 3D renderer; every state in about a minute; `--check` finds words under 13 px, hard to read, cut off or lying on one another; `--strip` gives rows of frames for what moves.
- `node tools/hud_sizes.mjs <out dir> [--sizes desktop,phone] [--scene sign|foe|boss] [state ...]`: the running game, or a finished build, at a desktop's and a phone's sizes from one view, to lay two versions side by side.
- `node tools/hud_shots.mjs <out dir> [state ...]`: single states in the running game.
- `tests/hudInstrument.test.ts` holds the dial, the gaze, the vessels, the belt and what is said at the foes; `tests/plateLayout.test.ts` the plates; `tests/greatWords.test.ts` the great words.
- Checked so on 2026-12-30, every state: English at 640×360, German at 1280×720, French at 150%, Spanish at 960×540, a pad at 960×540 and 150%, reduced motion with north up at 1920×1080, the third typeface with German at 150%.
