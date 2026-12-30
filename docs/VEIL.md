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
behind the sky the thing hangs that hung behind the title, and looks in. From the horizon inward the land goes: each of the picture's own pixels lets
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
| A gate | the gate's mouth | all of it pours toward the gate, in the light of the realm beyond; the window in it stays, and nothing is laid over what is seen through it | we go on, forward, through the water |
| A death | the flame, where it fell | nothing is drawn up: the grey world sinks, as snow does, and is long about it | the sign, or the rise menu |
| The descent into dream | the flame | the ground goes first, and what was the world goes by us, upward: we sink | the seventy are seventy steps, going down |
| Back to the title | the flame | as fast travel | the title's own water, which the page begins with again |
| A game begun or continued | (from the title we have sunk already: docs/TITLE.md) | | the sign |

All of them open the same way, about the lantern: the player has control from the first moment, so what stands near comes first and is clear at once.

### The loading screen: what is seen while the other place is made

The author, 2026-12-28: "Also improve and adapt the loading screen to the new high quality standards." It was black with a small sign drawn on a
canvas, a line of 13 px at 60 %, and a bar. It is the same black water as the title's now, drawn in its worker (it moves on while the page is busy),
and each way has its own picture of the same seventy lights:

| Way | The seventy show | Behind them |
|---|---|---|
| Fast travel, a game continued | the Elder Sign: they leave the lantern's flame at its root one by one and run along its strokes | the eye that looked in. The sign is a ward: the more of it stands, the farther the eye draws back. It is gone when the sign is whole |
| A gate | the edge of the very gate that was walked into, lit from its threshold up both sides; in it the window onto the land beyond, as clear as in the world (2026-12-29: `render/deep/pane.ts`), and the lantern going on ahead into that land | snow streaming by: we go forward. As the world opens we go through it |
| The descent into dream | a stair seen from above, seventy steps winding down to a small flame | steps going by us as we sink |
| A death | the sign again, lit by what falls as ash, slower and dimmer | nothing |
| The first start (before the menu) | the sign, silently (docs/TITLE.md) | the thing coming up, unlit |

- **How far the making has come is told by the picture**, so there is no bar, no number and no word for it: seventy lights is seventy steps, and
  the last one comes when the world stands. On a long wait something always goes on coming (ever more slowly, never all of it before it is true).
- **The words are the page's** and are made to be read: the realm in small capitals where the place has another name; the name about twice as large
  as it was, its letters coming one by one in the violet that cools to bone; the line under it large and light enough to read, over two balanced
  lines at the most where it fits. The water is quiet behind them, and a thread of the light that runs under a chosen line in the menus lives under
  the name. On a long wait another line takes the first one's place.
- **Its end is the next beginning**: whole, the figure flares from its root to its crown, its lights run back into the flame, and the flame goes to
  where the lantern hangs in the picture that comes. The new world begins from it.
- **Nothing to be read is snatched away sooner than it was**: what a realm's epigraph or a journey's own line was held for, it still is.

### Times

None is longer than it was, and what one plays by is seen sooner.

| | It was | It is |
|---|---|---|
| Fast travel closes | 0.9 s | 1.0 s |
| ...and is dark at least | 0.9 s | 0.8 s |
| A gate closes (over the walk into it) | 1.02 s | the same |
| A death closes | 1.2 s | the same |
| The descent closes | 1.6 s | the same |
| It opens: the investigator is seen | after 0.45 s | after 0.25 s |
| ...and all of the picture | after 1.3 s | after 1.15 s |

### What must hold

- **Fair**: the player has control as it opens; what is near is there first; nothing is ever drawn over a place that has come.
- **No step at either end**: the first and the last frame are the game's own picture, pixel for pixel.
- **A slow frame does not jump it**: its clock goes on by no more than a twelfth of a second to a frame. The first frame of a new place, which can be
  slow, is drawn while there is nothing to be seen of it.
- **It can be turned back** at any moment: a gate's walk that a fight cuts short gives the world back from where it was.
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
- `src/ui/veil.ts`: what the rest of the game asks (`cover`, `lift`, `darken`, `progress`): the clock, the words, which lies over which.
- `src/ui/journeys.ts`: when, and which way.
