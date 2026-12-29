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

## Whoever speaks

`src/render/speakingNow.ts` moves everybody with a recording: head, chest and, where one is free, a hand, by how loud the voice is. Nothing is to be done for a new person who has no
act of their own. With an act of their own (`src/render/personActs/`) the head and chest are moved over it and the hands are left to the act. Which hand is free in each of the common acts,
and which goes out though it holds something: `FREE`, `HOLDS` and `PEN` in `speakingNow.ts`; a new common act gets its line there. How much of it is theirs, and who has none
of it: `SPEAKING.of` and `SPEAKING.never` in `src/data/fxTuning.ts`.
