# Between two places

What is seen between one place and the next: fast travel, a gate walked into, the descent into dream, a death and the waking from it, a game begun
or continued, the way back to the title. The author, 2026-12-28: "significantly rework/overhaul and dramatically improve the current animated purple
pixel haunt transition."

## What it was, and what was wrong with it

The veil (playtest round 2, `ui/veil.ts`): a canvas of 240 × 135 over the screen. A line moved over a still field of noise from the edges in, with a
flat half-clear purple fringe, and behind it was plain black. Then the Elder Sign and a bar. Then the same backwards. Filmed frame by frame in a fast
travel (3.4 s):

- It lies *over* the world, and has nothing to do with it: the same blot closes over a street, a snow field and a cellar. Its pixels are two and two
  thirds as large as the game's.
- All its motion is one line moving. Nothing is carried, nothing is lit, nothing turns; it is gone in 0.5 s and the rest is black.
- 2.3 of the 3.4 seconds are black with a small sign in it. The author's complaint of round 10 (seconds of black) was answered with a bar.
- It opens as it closed, with none of the place that comes.
- Since the title stands in black water with something in it (docs/TITLE.md), the veil is another artist's work than what stands beside it.

## What it is

**The world comes apart, and behind it is the deep.** Every place is a skin over the same black water. When a journey begins the sky opens first, and
behind the sky the thing hangs that hung behind the title, and looks in: a dark pupil, and at one beat of its heart the light runs out over its iris (2026-12-30). From the horizon inward the land goes: each of the picture's own pixels lets
go of what it was part of, takes fire in violet and is drawn away through the water. Lit windows and lamps hold on a moment after their walls are gone.
It closes on the investigator, then on the lantern in their hand, and the flame is the last light there is.

**The seventy lights are lit from that flame.** They rise from it one by one and show the Elder Sign as the other place is made, with its name under it.

**Then they go back into it, and the new place comes together about the lantern**: first the investigator, then the ground they stand on, then walls and
trees, the horizon, and last of all the sky, which closes over what looks in.

So it is always one thing told: the light one carries is what brings one through. It is made out of the picture itself, so no two are alike; it is in
the game's own pixels; and it goes by how far off things are, so it is seen to go *back*, not across.

### The ways

| Way | What it closes on | How it goes | Between |
|---|---|---|---|
| Fast travel | the lantern's flame | the pixels are drawn up into the eye | the seventy show the sign |
| A gate | the gate's mouth | all of it pours toward the gate, in the light of the realm beyond; the window in it stays, and nothing is laid over what is seen through it: the land beyond, and whoever walks into it | we go on, forward, through the water, behind them |
| A death | the flame, where it fell | nothing is drawn up: the grey world sinks, as snow does, and is long about it | the sign, or the rise menu |
| A fall, over an edge or into the sea (2026-12-30) | whoever falls, then their lantern | while they fall: the edge they went over and all beyond it go by them, upward | the lantern sinks on alone under UNMADE, then climbs to the sign's root |
| The descent into dream | the flame | the ground goes first, and what was the world goes by us, upward: we sink | the seventy are seventy steps, going down |
| Back to the title | the flame | as fast travel | the title's own water, which the page begins with again |
| A game begun or continued | (from the title we have sunk already: docs/TITLE.md) | | the sign; a game begun has the opening's film between the water and it |

All of them open the same way, about the lantern: the player has control from the first moment, so what stands near comes first and is clear at once.

**A gate opens a little otherwise** (2026-12-30): its land has been seen since before the step in, and it is set down where it was seen, out over the ground from whoever has come, with a thread of light at its edge
and nothing flying over it (`OPENS_BEYOND`). The white streaks of the others lay over the land there as the star had lain over it on the walk up. And the player has control when the investigator has arrived, below.

### They walk on in the window

The author, 2026-12-29, of the gates: "the portals should still have the cool lookthrough effect". The window stayed, and whoever had walked into it was gone from it the moment this side was. Since 2026-12-30 they
are seen from the step in to the place where they will stand on the far side, and are never out of the picture:

1. **They step in**, at the pace they came at, and come down to a walk within 0.4 s. They do not stop past the pane: they go on over the ground of the land beyond.
2. **This side goes, and they walk on** in the window as it draws away from us, in the step they were in, the lantern lighting the ground about them. By and by they are in that land's light and not in this one's.
3. **Where the far side is long in the making** they slow and stand, boots together, 1.7 m short of their place, and set out again when it comes. It is seldom seen: most ways are made before they have come so far.
4. **We go through after them**, and they set their foot down at the very place, and in the very step, in which the world has them. 0.74 s after it begins to open they are the world's again, and the player's. Nothing changes in the picture at that moment.

One who rides goes so with all they ride: the horse, its wagon, the motor car. With reduced motion nobody walks: the window hangs there, and the pictures go over into one another.

### A fall, and a game begun (2026-12-30)

Filmed frame by frame, two of the ways still had the old picture in them.

**A fall** went to black before anything else: the shade that `render/hurtFx.ts` draws over the eyes of one who falls was whole long before the foot, so a pit was some four seconds of black with UNMADE in it. Then the pit, which nobody saw any more,
was lit again from behind as violet noise when the death's own transition began. Now the fall *is* the transition. It begins in the air, as many seconds before the foot as the way needs (`fallLeaves` in `systems/falls.ts`), and the shade goes no
further than half. What stands goes by upward, the lantern is the last of it and falls on through streaming water. UNMADE stands over that and nothing else (`LULL` in `data/passage.ts`: 3.1 s in which the seventy hold back). Then the lantern
turns, climbs to where the sign's root will be, and the sign grows from it. In the sea the lamp dims as it goes under and is a glow in the water, where it had made a white disc of the splash.

**A game begun** had one hard cut: the opening's mist was black, and the blue water stood behind it from one frame to the next. The opening is a film now (docs/TITLE.md), and has no cut at either end: `darken(words, true)` keeps the water drawn under it, and `gives()` hands over the seventy's place, so that its first
picture comes up out of them and its last light becomes the flame the sign grows from (`arrive(then, upTo)`). The pages, where there is no film, have their mist, which falls away over the same water, with the sign already coming in it.

**A death on land** and **the descent** were filmed as well, and are as they were.

### The loading screen: what is seen while the other place is made

The author, 2026-12-28: "Also improve and adapt the loading screen to the new high quality standards." It was black with a small sign drawn on a
canvas, a line of 13 px at 60 %, and a bar. It is the same black water as the title's now, drawn in its worker (it moves on while the page is busy),
and each way has its own picture of the same seventy lights:

| Way | The seventy show | Behind them |
|---|---|---|
| Fast travel, a game continued | the Elder Sign: they leave the lantern's flame at its root one by one and run along its strokes | the eye that looked in. The sign is a ward: the more of it stands, the farther the eye draws back. It is gone when the sign is whole |
| A gate | the edge of the very gate that was walked into, lit from its threshold up both sides; in it the window onto the land beyond, as clear as in the world (2026-12-29: `render/deep/pane.ts`), and the investigator walking on ahead into that land with their lantern | snow streaming by: we go forward. As the world opens we go through it |
| The descent into dream | a stair seen from above, seventy steps winding down to a small flame | steps going by us as we sink |
| A death | the sign again, lit by what falls as ash, slower and dimmer | nothing |
| A fall | the sign, after the lantern has sunk under UNMADE and come up again | water going by, upward, slower and slower |
| The first start (before the menu) | the sign, silently (docs/TITLE.md) | the thing coming up, unlit |

- **How far the making has come is told by the picture**, so there is no bar, no number and no word for it: seventy lights is seventy steps, and
  the last one comes when the world stands. On a long wait something always goes on coming (ever more slowly, never all of it before it is true).
- **The words are the page's** and are made to be read: the realm in small capitals where the place has another name; the name about twice as large
  as it was, its letters coming one by one in the violet that cools to bone; the line under it large and light enough to read, over two balanced
  lines at the most where it fits. The water is quiet behind them, and a thread of the light that runs under a chosen line in the menus lives under
  the name. On a long wait another line takes the first one's place.
- **Its end is the next beginning**: whole, the figure flares from its root to its crown, its lights run back into the flame, and the flame goes to
  where the lantern hangs in the picture that comes. The new world begins from it.
- **Nothing to be read is snatched away sooner than it was**: what a realm's epigraph or a journey's own line was held for, it still is. Such a line stands on over the new world, low, and never on what the HUD asks there, however small the window (`restsAt` in `ui/veilWords.ts`); as long as it does, `veil.says` is true and the HUD's notices wait. What the last blow teaches, after a death or a fall, has each of its sentences on a row of its own where one row does not hold them all, and stands for as long as it takes to read in every language, however soon the world is there (`tests/veilWords.test.ts`).

### What is heard

(2026-12-30, asked: "Give the journeys their own sound, using the ElevenLabs tools.") Until then every journey had the same rise of made-up noise at its beginning and at its end, and the land one left went on being heard, its wind and its crickets, while nothing of it was to be seen.

- **The world's sound goes under with the world.** As it comes apart its top closes, from the whole of it down to a murmur, as sound does for one whose head goes under water; over the second half of that it sinks to nothing. When nothing stands, nothing of it is heard. The realm's music gives way
  with it, down to three tenths, and does not stop. The other place's wind and water are there at once behind the dark, and rise with its picture: they no longer creep in over some seconds after one has come.
  What a dungeon, a horror's hall or an arena itself sounds of ([PLACE_SOUND.md](PLACE_SOUND.md)) is left behind and come to in the same way, in the dark (`AtmAudioContext.leap`).
- **The water is heard while there is only water**: one low, even loop, just over nothing.
- **Each journey has its own**, each of three takes or so, never the same one twice running, and a little different each time:

| | The world comes apart | The water closes | The other place comes |
|---|---|---|---|
| Fast travel | it is drawn away into the sky, dry as sand, and gone at once | a dull boom overhead, some slow bubbles | the stone of the sign rings once, and the water runs off |
| A gate | the air through a tall stone arch, on both sides of one | the same, faint | the air again, lower, and going on ahead |
| A death | ash sifting down | the same, lower | the stone, deeper and duller; the water |
| The descent into dream | one long breath let out, far down the stair | the same, lowest | the stone, deepest; hardly any water |
| A fall | the rush of the air, swelling until it is cut off | the water takes them | as after a death |
| Off a pier | the water closes over them: the splash was the world's | nothing: they are in it | as after a death, more water |
| Down out of the title | the water shuts, the thing in it goes by, turning over | the theme goes on over it | the water runs off |

- **What looks in behind the sky is heard too**, turning over far below: with the first journey of a sitting, and after that with about one in three.
- **Whoever walks on in a gate's window has feet**: each boot that comes down there is heard, dull and small, on the ground of the land beyond; so are a horse's hooves. A motor car has none.
- **What is not of the world is heard over the water**: UNMADE and the whispers under it, a line that is spoken, the menus.
- **Low, dark and soft**, all of it, for it is heard a hundred times: it is closed from 5 kHz up at the most, no sound of it is as loud as a blow, and what turns back in the middle takes its sound back with it.

### Times

None is longer than it was, and what one plays by is seen sooner. The one exception is a gate, since 2026-12-30: the player has the investigator back 0.3 s later than before, for they are still walking; nothing can reach them meanwhile, for the world stands still.

| | It was | It is |
|---|---|---|
| Fast travel closes | 0.9 s | 1.0 s |
| ...and is dark at least | 0.9 s | 0.8 s |
| A gate closes (over the walk into it) | 1.02 s | the same |
| A death closes | 1.2 s | the same |
| The descent closes | 1.6 s | the same |
| Over an edge, to the world whole again | 7.9 s, some four of them black | 7.3 s |
| Off a pier, to the world whole again | 9.8 s | 9.1 s |
| It opens: the investigator is seen | after 0.45 s | after 0.25 s |
| ...and all of the picture | after 1.3 s | after 1.15 s |
| Out of a gate: the investigator is seen | after 0.45 s | all the while |
| ...and is the player's | after 0.45 s | after 0.74 s |
| ...and all of the picture | after 1.3 s | after 1.7 s, but the land was in it from the first |

### What must hold

- **Fair**: the player has control as it opens (out of a gate: as they arrive, and till then the world stands still); what is near is there first; nothing is ever drawn over a place that has come.
- **What comes is what was shown** (2026-12-30): after every journey the new land has its own mist, far outlines and hour from the first frame. They had been eased over from the last land's, for some seconds, so no land came as its gate had shown it.
- **No step at either end**: the first and the last frame are the game's own picture, pixel for pixel.
- **A slow frame does not jump it**: its clock goes on by no more than a twelfth of a second to a frame. The first frame of a new place, which can be
  slow, is drawn while there is nothing to be seen of it.
- **It can be turned back** at any moment, also when nothing of the world stands any more (`Veil.back`): a fight that takes hold of whoever walks into a gate draws them back out before it, the way they came, and the world comes back about them as it went, within
  about a second. Nothing of the far side is shown, for they never were there. (Until 2026-12-30 the walk was seen to its end, the far land came, and they stood behind the same gate with the horror before it.)
- **It can become another journey on its way** (2026-12-30): whoever dies on the walk into a gate is dying, and not arriving. The world goes on coming apart as it had begun to, for a leap in it would be seen; in the water the gate's window goes out, with the land and whoever
  walked in it (`GOES_OUT` in `render/deep/between.ts`), UNMADE has the dark to itself, and what comes out of it is the way of a death: the lantern, the Elder Sign, the place they wake at. Whoever asks for another way while the world is covered or going gets that way in everything that follows: its picture, its
  light, its sound and its words.
- **What cannot keep up is let off, and not for good** (2026-12-30, `render/deep/pace.ts`): where the water's frames are slow it is drawn in every other one. It goes on being judged, and has all of them again as soon as they are quick; a display that itself shows thirty a second is taken as it is.
- **Reduced motion** (Settings › Accessibility): nothing flies, turns or trembles: the picture goes and comes in the grain of its own dither.
- **No WebGL 2 in the worker**: the ground alone stands behind the world. It still comes apart.

## How it is made

- `src/data/passage.ts`: the ways, in numbers.
- `src/render/passage.ts`, `shaders/passage.ts`: the picture coming apart. It stands after the game's last pass (the picture as it is shown, in its
  own pixels) and before it is spread over the screen, and reads the world's depth. Two draws into a picture of its own: what still stands, with the
  light of the front on it; and every pixel that has let go, a line of two points, in the depth it had. Where nothing is, the picture is clear, and
  the page shows the deep, whose canvas lies under the game's.
- `src/ui/deep.ts` and `src/render/deep/`: the title's water, kept for as long as the page lives, asleep while the world is whole. It is drawn in its
  worker, so it moves on while the world is made.
- `src/ui/veil.ts`: what the rest of the game asks (`cover`, `lift`, `back`, `darken`, `progress`): the clock, the words, which lies over which.
- `src/ui/journeys.ts`: when, and which way.
- **Whoever walks on in a gate's window** cannot be drawn by the world, which is being made then, nor by the water, which knows no bodies. So the world pictures them on their way in: each frame of the walk they are
  drawn once more, whole, from where they are seen now and from up to four sides on round to where the far eye will be, toned as the game shows them, read back without waiting for the graphics card and handed to the
  water's worker (`src/render/walkSheet.ts`): thirty-two pictures of one stride, one of them standing, and one of them as they stand on the far side. `src/render/deep/walker.ts` is their clock: where they are, in which
  step, and how they come to be at their place in time. `src/render/deep/pane.ts` lays the picture into the land by its depth.
- **Its sound**: `src/data/journeySounds.ts` (which, when, how loud) and `src/render/audio/journeyAudio.ts`, which the veil tells what it does, as it does it (`JourneyEar`). `src/render/audio/deepBus.ts` is where the world goes under: all of its sound runs through one filter and one level there, and the
  journey's own joins past them. The boots in a gate's window come from the water's own clock, in its worker, with the moment each came down; one that is told more than a tenth of a second late is not heard. While the recordings load, the made-up noises that were there before stand in.
- **The recordings** are ElevenLabs sound effects: `tools/journey_sounds.mjs` holds what was asked for, word by word, which takes were kept, and how they are cut (`public/audio/CREDITS.md` has them one by one).
- To hear it: `node tools/journey_hear.mjs <out>` records the game's whole mix through each journey, as a file to listen to and a picture of it, and says what was played and when.
- To see it: `node tools/journey_film.mjs <out> gate --gpu` (or `travel`, `death`, `dream`, `fall`, `fall --sea`, `begin`). `--wait 3` for a long wait, `--fps 60 --skip 4.3 --secs 0.65` for the moment they are handed over, `--pictures` for the stride's pictures.
