# Ed: the Thing on the Doorstep

`ed` · Arkham, the Crowninshield Door (`arkham_doorstep`) · sent by the Night Operator (`operator`), once `light_on_the_board` is done · quest `three_and_two`, "Three and Two" · data: `src/data/placePeople/ed.ts`

## 1. Who it is

*The Thing on the Doorstep* (text `td`). Edward Derby's wife was her own father, old Ephraim Waite, in her body, and he wanted Edward's. Edward killed that body and hid it in the cellar of the house. “A soul like hers—or Ephraim’s—is half detached, and keeps right on after death as long as the body lasts.” [td] In January Edward wakes “choked in the dark” [td] in what lies in the cellar, while the other walks about in *him*. He claws his way out, puts his own clothes on it, tries the telephone, writes a letter, and rings
his friend's bell in the way they always had.
It is Edward Derby's mind in a body that will not last the night, and the bravest deed in the tale is done by its weakest man.

**The time.** The game is in October 1928, and none of it has happened. It comes from a winter not yet here, as Dyer's notebook and Nathaniel Peaslee do, and says so on its fourth sheet. The Edward who is alive in this winter sits behind a lit door in Innsmouth (`derby`), and it was always this one who wrote what he mutters about: *That is my handwriting, and I did not write it.*

## 2. How it looks

| The tale | |
|---|---|
| “the dwarfed, humped figure on the steps” [td] | five feet at the most, and broad low down |
| “The caller had on one of Edward’s overcoats—its bottom almost touching the ground, and its sleeves rolled back yet still covering the hands.” [td] | a good dark overcoat, far too big, standing on the grass like a bell; the cuffs turned back twice and still empty at the end |
| “On the head was a slouch hat pulled low, while a black silk muffler concealed the face.” [td] | a wide soft hat sunk to where the shoulders begin; between hat and collar black silk, which shines where the coat does not |
| “a large, closely written paper impaled on the end of a long pencil” [td] | **the one pale thing in the figure**, held out, a little too high |

**One would draw:** a hat, a bell, a white flag. The lamp of the place stands beside its foot, so that it is lit from below.
**Never seen, and never said:** what is under it. No hand, no chin, no skin, no eye, in any view, in any move, in no light.
A man's shoes, the toes a little wrong.

## 3. What it does

It moves “clumping mechanically” [td]: the will starts, the coat follows, a moment late. An act of its own, about twenty seconds, never twice the same length:

1. It lifts the whole arm from the shoulder and knocks on the door that stands in no wall: “three-and-two strokes” [td]. After the three it rests, with the hat against the wood; then the two.
2. It listens at the wood.
3. It takes the pencil to the sheet, writes, loses the pencil, finds it.
4. Now and then the coat settles by an inch by itself, and it pulls the front together quickly, as a man does who is ashamed.

**Spoken with:** it comes round by stages, feet, then coat, then hat, and holds the sheet out. It lowers the pencil, writes, and lifts it again for each new sheet.
**After the letter has gone to Dan:** it sits on the step by the lamp, its back against the door, and moves only as cloth moves.

**What is heard:** “a sort of half-liquid bubbling noise” [td], “which had an odd suggestion of inarticulate, unintelligible word and syllable divisions” [td]. Cut into as many syllables as the sheet it holds up has, one for each. Quiet, close, and never comic. The knock on real wood.

## 4. How it talks

It does not. Its lines are sheets of paper (`sheet`), in a hand “awkward, coarse, and shaky” [td]; what else happens is told in the investigator's words (`seen`). Edward's own way with words: well-read, spoilt, tender, quick to say that he is sorry. He never names what he is in: *this thing*, *the coat*. Never a smell joke, and nobody pities him aloud.
Short: a sheet is read at arm's length, by a lamp. Nothing over a hundred and ten letters.

## 5. What there is to do, and to decide

**To do:** knock back, read, and carry a letter to a door.

**To decide:** whose door.

| The letter goes | What happens | Afterwards |
|---|---|---|
| to **Dan Upton**, to whom it is written | somebody comes down too fast, reads it, and sits down on the stairs. He will know, next winter, on the first day, what he would have known too late | it says goodbye, and does not knock again. It stays. The light in Dan's window stays |
| to **the Edward of this winter**, behind his door | he knows his own E's. He knows that it is not enough to kill it. If Ephraim is down already, he goes out by himself with lamp oil and a match | that winter never comes. There is a door open in the grass, and nobody there; the Operator has ruled a line for a call and cannot say for what |
| to **Ephraim**, whom it is against (a deed: `her_mail`; only while he is up) | an old man's laugh behind the door, and a woman's step | it asks whether there was a light. It knocks for ever |

The page in the journal holds the letter nearly whole, as the tale has it.

## 6. What we filled in

- That it is here now, and stays. In the tale it falls apart on the threshold it knocks at.
- That it was the exchange which answered it. The tale says only that the call “was traced afterward” [td]. What the Operator tells of Mr. Upton (*hang up and try Information*) is the tale's.
- That the letter can go to Edward himself, or to Ephraim.
- The house of the letter: Arkham's plan has no Saltonstall Street, so it is the last house at the foot of the town.
- Of the girl whose body it was, one sentence, and it asks not to be asked again.

## The body (made 2026-12-29)

`public/people/ed.s7m`, by `tools/people/bodies/ed.py` from the take `ed_c`, in the generator's own picture. A head smaller than a grown person (one scale both ways), humped, broad as a bell. The generator's hat was a cowboy's: its brim is let down and its crown
lowered until it lies over the silk at the collar, and from no side is there a face. The sleeves are hollow and end a hand's length past where a hand would be; nothing is in them but the dark, and the pencil. The coat hangs from the hips on cloth of its own
(`src/data/bodyJoints.ts`, `src/render/gown.ts`), never on a leg: it follows a moment late, parts at the front as it goes down for the pencil, and heaps on the step.

What the body changed in the act (`src/render/personActs/ed.ts`): it knocks with the cuff and not with knuckles; the pencil comes straight out of the sleeve; the sheet stands above the hat, so that one who comes up behind it sees something white held up; the
arm lies under the sheet and not through it. When the letter has been taken in it sits on the step with its back to the door (a second standing, `src/data/placePeople/ed.ts`), and only the breeze is in the coat; and now and then, at no regular time, the heap sinks together by an inch: the hips, the shoulders a moment after, the hat and the cuffs last, as
something settles that nobody holds up any more (2027-01-02: for two minutes together nothing in it had moved).

## 7. What must not go wrong

- It is the body of a murdered woman. Whole under the coat, always.
- Nobody may take it for a foe: no foe within fourteen metres, a lamp at its foot, a white sheet, its back to whoever comes.
- Two Edwards: it says its name on its third sheet; the Operator must not say it first.
- The demo has neither Innsmouth nor who did it: there the letter goes to Dan, and no line names the others (`__DEMO__` in the data).
