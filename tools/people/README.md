# A person's body, from the generator's file to the game

The fifteen of the towns are made by `bake.py` and `dress.py` (docs/FIGURE_MODELS.md). Whoever came after them is made by `body.py`: the same rig, the same file, the
generator's own picture on it, and a place for what those two have none for (a coat like a bell, a body of two files, a veil, no head, no legs).

## The commands

```bash
node tools/people/export_bind.mjs                                  # the joints of everybody's figure at rest; again after any change to a figure or to src/data/bodyJoints.ts
python3 -I tools/people/body.py <id> --raw <dir of the downloads>  # the body and its pictures into public/people: half a minute, and the same every time
python3 -I tools/people/body.py <id> --out <dir>                   # ...a try elsewhere (--bare: the shape alone)
python3 -I tools/people/beside.py <id> peaslee --out a.png         # beside another, turned, --bend for the joints, --close x,y,z,span for a seam
node tools/act_sheet.mjs <id> --from 0 --to 20 --out a.png         # in what they do; --measure 60: hands, feet and weight in numbers; --talk 2 --voice <mp3>: as they speak
npx vitest run tests/placeBodies.test.ts tests/figureModels.test.ts
```

## Somebody new, step by step

1. **`sources.json`**, under `cast`: `selected` (the take), `sha256` (of the file), `attempts` (its ids and settings), `more` (`{"<other take>": "<sha256>"}`, for a body of
   several files). Only when the body is made: a name there without a file in `public/people` stops the build.
2. **`src/render/npcFigures.ts` `WHO`**: `build` is the size. Give it the same number twice (or a sleeve grows longer as it is raised): a head taller is `[1.12, 1.12]`. The
   breadth is the body's own. `items: []`, unless something of the old costume is to be drawn beside it.
3. **`src/data/bodyJoints.ts`**, if they need joints of their own (see below). Then `export_bind.mjs`.
4. **`body.py <id>`**. With no recipe they are laid out as the fifteen are, which is right for whoever wears a coat to the knee or trousers and holds the T pose with two fists.
   What is theirs alone goes into `bodies/<id>.py`; what a recipe may say stands at the head of `body.py`, its tools in `bodykit.py`.
5. **`public/people/CREDITS_PLACES.md`**: a line with the ids. The demo takes whoever stands in it by itself (`tools/demo/assets.ts`).

## Where each odd one has their place

| | |
|---|---|
| a coat or skirt to the ground | `cloth` in `bodyJoints.ts`: rings of points from the hips to the hem (each with its height, half its width and depth), and how firmly each is held; `kit.cloth_shares` in the recipe hangs the points on them. `src/render/gown.ts` moves them: late, over the knees, down on the ground. Never on a leg: a knee comes through. `open`: from which ring the front parts. A skirt that is closed all round has no `open`. Whoever sits or leans against something says so in their act each frame (`against(f, place, way out)`, `gown.ts`): the cloth stops there and lies along its foot |
| a hat, a veil, a muffler that moves | `joints` in `bodyJoints.ts` (`veil: { on: 'head', at: [...] }`), the points put on it in the recipe's `laid` (`shares.put('veil', ...)`), and the act turns it: `f.skin.bones[f.skin.names.indexOf('veil')]` |
| two files for one body | `takes` returns two `Take`s, cut with `only` and set with `moved`; each is wrapped by itself and keeps its own picture, so one may stand in the other's collar. `bodies/clapham_lee.py` is the proof |
| a head or a hand cut away | `take.only(mask)`; what is cut is closed by itself, dark and sunk in (`closed(ink=...)` for another place on the picture). They are laid out by the take as it was before the cut (`Take.whole`). Tried on T'la-yub's download: her collar stands empty |
| one who ends at the hips | `take.only(take.mid[:, 1] > 0.4 * kit.TALL)`; what is cut is closed, the test asks no soles of them, and the act sets the height in the water. Tried on Pth'thya-l'yi's download |
| one who sits in a long coat | the same `cloth`, with a ring at the lap, at the knees and at each hem; the act says each frame what is sat on, `seated(f, seat)` (`src/render/gown.ts`, `lapCloth.ts`). Cut it shorter than for one who stands: the front of a hem comes down to the ground. What closes the skirt from below goes with the shins, or it comes up through the lap (`bodies/alice.py`) |
| a face, or an eye, that a seam of the picture runs through | `EYED = (...)` in the recipe: places about which the seams are kept away; and `PIXEL = (...)`: how finely the picture is laid anew at three distances (`bodies/alice.py`) |
| hollow sleeves, open hems, thin brims | `SHELL = 'own'`: the generator's surface itself. `'closed'` would fill the sleeve |
| nobody's hands seen | `HANDS = None` |
| another body from some moment on | make it under its own id, and name it in `data/placePeople/<who>.ts`: `later: [[<standing>, '<id>']]`. It changes when they go over to that standing, so do it while they are out of sight or under a scene |

## Traps

- A closed wrap of 6 mm fills whatever is hollow and joins what nearly touches: fingers of an open hand, a sleeve against the hip. Hence the T pose and the fists.
- `body.py` prints the open edges of each level. A closed body has none. With `'own'` there are a few at the hems: look at them with `beside.py --close`.
- The lining of a coat that hangs on cloth swings out under the hem and shows as a tongue between the feet: lift it and weigh it to the hips (`bodies/ed.py`).
- A long coat is hung before it is swung (`ringCloth.ts`: `hangColumn` lays each column of points clear of the legs, `stepRing` lets it get there late). Cloth that finds its way out of the legs
  by pushes alone folds through itself in a crouch and throws shards. Look at a crouch from the front, the side and quarter-back.
- An arm that reaches farther than it is long snaps as it comes back: `soft: 0.05` in the act's `armTo` eases the last of its stretch.
- The light table counts a wide coat as body: "a hand in the body" of thirty centimetres is a sleeve before the cloth. Look, then judge.
- The fists are baked. A hand can be opened to a loose cup (`hand.curl` about -1.8), not laid flat.
- Pictures of the running game are read late: the first one after a load may lack the person. Take a second.
- A page that a server serves is loaded anew when a file changes: no edit while pictures are being taken.

- Two takes for one body are told apart by which is nearer, so they must stand in each other's place already in `takes()`: a head that still lay in the other's chest gave spikes, and skin on a scarf. Cut along an edge that is not level by angle (`RIM` in `bodies/clapham_lee.py`), and close it shallow (`closed(sunk=0.012)`): a deep hollow comes out of the wrap with ragged walls.
- A head let into a collar needs its neck slimmed and cut short, or the neck stands where the scarf ought to be seen.
- `HANDS` is the hollow of the fist beside the thumb, in millimetres from the wrist, with the hand hanging down. Guessed, the fingers bend at the wrong place or not at all. Draw the fist from in front and from outside, with a scale about the wrist, and read it off; a hand of 1.2 times the size has it higher than one thinks (-44, not -66).
- A new name in `sources.json` needs its files in `public/people` before anything that starts Vite (`export_bind.mjs` too) will run: put a first draft there.
- A thing that is carried is hung from the hand as it is after `reach`, and not from where the hand was told to go: an arm at the end of its length is two centimetres short.
- Somebody seated whose hips never move is counted dead, and looks it: a few millimetres of `life.w` in the hips and the lean are enough.

## The ten things every new body is looked at for

Written on 2 January 2027, after the first three (`ed`, `iwanicki`, `alice`) had been looked at in the running game by somebody who did not believe in them. Each of these was wrong with one of them, or
was nearly. The light table shows the first six in half a minute; the last four are seen in the game alone, at 640 x 360, by night.

1. **Forty seconds in ten pictures** (`--from 3 --to 43 --frames 10`), in every standing and not only the first. If eight of the ten are one picture, they are a statue that has a trick. The standings after the
   end are the ones forgotten: what the act did with the thing that is gone leaves a hole of ten seconds.
2. **Somebody who only stands by.** The table sends a visitor at second 20, and a player stands there reading. Nobody looks at one for a quarter of a minute without a blink: they look, and then elsewhere.
3. **Two hands that are one the mirror of the other**: at the belt, on the knees, at the sides. One hand has something to do and the other lets it; where both set out for one place, the second a quarter of a second later.
4. **Hands that should meet, near by** (`--size 400`). Fists are baked and a palm is four centimetres from its wrist: what reads as a ring being turned at 180 lines is two hands a hand's breadth apart at 400.
   And what is done in a lap is hidden once something lies on it.
5. **What is broken off.** They are spoken to, left, and given something in the midst of it, and the next round begins with the hand where the last one had it. `personActs.test.ts` speaks with them at twenty moments; do not
   widen its limits before you know which two lines fight over the hand.
6. **The cloth in a crouch and in the getting up**, from the side and quarter-back, a tenth of a second apart: a knee through it, a hem that stands out like a board, its lining between the feet. Then hem, neck and soles from half a metre.
7. **Their own lantern.** It stands an arm's length from them, which no street lamp does. Black must be black beside it, a face have its features at 640 x 360, linen not be paler than the flame. Never mend it on the picture, which is
   Tripo's: `PEOPLE_LIGHT` in `src/data/fxTuning.ts`, and the power in the act.
8. **Four metres off in the rain, and eleven on a dry night.** Whoever sits, kneels or lies is in the mist to the eyes (`src/render/mistWakes.ts` thins it about them). Is there somebody? Is it this one, and no other?
9. **In the talk, over his shoulder and from the front, a row of six.** Head, chest and hands all have a part, they get up or turn for him, and the camera of the talk shows it: a gesture below a wall or behind the investigator is none.
10. **Beside Gilman, Morgan, Peaslee and Zadok** (`beside.py`, and in the journal, where they are pictured by the same light): one height of head, one grain of cloth, one depth of colour. Who does not belong? (In the row: `node tools/player_shots.mjs <out> npcs --npcs iwanicki,alice,ed,gilman,peaslee,morgan,zadok`.) Then the tale's own words
    beside the picture, one by one.

## Whoever speaks

`src/render/speakingNow.ts` moves everybody with a recording: head, chest and, where one is free, a hand, by how loud the voice is. Nothing is to be done for a new person who has no
act of their own. With an act of their own (`src/render/personActs/`) the head and chest are moved over it and the hands are left to the act. Which hand is free in each of the common acts,
and which goes out though it holds something: `FREE`, `HOLDS` and `PEN` in `speakingNow.ts`; a new common act gets its line there. How much of it is theirs, and who has none
of it: `SPEAKING.of` and `SPEAKING.never` in `src/data/fxTuning.ts`.
