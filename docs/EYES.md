# Eyes that are lit

Asked 2027-01-01: "Implement glowing eyes for appropriate creatures or even bosses, ensuring atmospheric and realistic visibility through fog."

## What was wrong

1. **They were fogged by the wrong distance.** A halo was drawn into the world's picture, and the post pass then laid the mist over it by the depth of what
   stood *behind* that pixel. Eyes before a wall came through; the same eyes before the open sky, or over a hill's edge, were hidden as if they hung at the horizon.
2. **Nothing of their light was scattered.** A light in a mist is a small bright heart in a wide dim glow; a halo was the same disc in clear air and in the thickest bank.
3. **They went out at 22 m** unless the creature had seen the investigator, also those whose tale says they are seen before the body is.
4. **The lights did not match the tales.** A Martense was amber in both eyes ("one eye was blue, the other brown"); a gug, a ghast, a zoog, Hypnos, a shoggoth, the
   Haunter and Tsathoggua had no light about their eyes at all, and the tales give every one of them some.

## Two kinds of light (`src/data/eyeLights.ts`)

- **`burn`**: a light of the eye's own. It is brighter than the picture can show, so a mist that lets a third of it through still shows it, and it is seen from
  46 m (more for the great ones and for those whose tale says so). Ghoul, the Hound, gug, ghast, zoog, shoggoth, the Haunter, Hypnos, Ephraim Waite, Joseph Curwen,
  Tsathoggua, Cthulhu, the horror at Martin's Beach, the thing in the shunned house, Zkauba.
- **`shine`**: an eye that throws the lantern's light back to where it came from, as a cat's does. It flashes as the head turns to the lantern, weakens with the
  lantern's reach, and goes out under the lantern's hood; `own` is the little the night alone shows. The Martenses, the Deep Ones and all their kin, Dagon, Hydra,
  Rhan-Tegoth, the Outsider, Medusa, the Dunwich Horror, shantaks, serpent men, rats, cats.
- **`null`**: dark, by the tale's word, where the frames the sprites were painted from had a light.

Each line carries the sentence it stands on. A creature with no line has no lit eyes: where a tale is silent, so is the game.

**They live.** An eye blinks, each creature at times of its own; those the tales call unwinking never do. A lid that comes down puts the light out (Hypnos asleep,
Tsathoggua half awake, Rhan-Tegoth's three), a shoggoth's eyes light as they form and go as they unform, and what burned in a creature goes out as it dies
(`EYE_LIGHT.dies`). `render/models/modelEyes.ts` reads all of that from the bones and the face's shapes as they stand.

## The light in the mist (`render/eyeLights.ts`, `render/shaders/eyeLight.ts`)

The lights hang in the world's scene, so still water and mirrors show them. The world's own draw leaves them out; they are drawn after it, against its
depth, into the picture the rain has, which the post pass lays over the mist. (Not a picture of their own: the post pass reads sixteen textures already, the
most every card promises.)

- At the corners of each light's square the shader marches from the lens to the eye through the same density the picture's mist has (`fogDensity`: the low
  mist, the banks, the ceiling, the wakes, a room's own mist) and gets `T`, the share let through. So a bank rolling by dims the eyes and gives them back.
- The **eye** is its light × `T`, shown as `1 − e^(−light)`. Far off it is never smaller than a pixel, and pays for that in brightness.
- The **aureole** is what the mist took from it and scattered: it grows with `1 − T` and with the way, is strongest in a middling mist, and is gone in one
  that cannot be seen through.
- A pair too far off to be told apart is drawn a little further apart than it is (at most 2.8 times), so that it reads as two.
- Where an eye is most of a pixel's light the pixel keeps its own colour (`trueStep`), not the nearest of the realm's few.

The pairs of eyes in the dark beyond the lantern (`darkEyes.ts`), the carriage horse's (`draftEyes.ts`), the eyes of the drawn sprites, and the lights a few models carry
(`FAR_READ`) had the same fault and are on the same layer.

## Seeing them

`node tools/eye_shots.mjs <out dir> --dists 5,12,25,40 --region arkham ghoul gug ...` (its head says the rest: `--mist`, `--turn`, `--dark` for the hooded lantern, `--strip`
for what moves). `tests/eyeLightWebGL.test.ts` measures the light in the mist; `tests/eyeLights.test.ts` holds the data to the models.

## Where the work stands (in progress; this section goes when it is done)

Branch `claude/serene-thompson-k127cg`. Saved as it goes, at the author's word, so a commit here may not have passed `npm run check`.

- **The pull requests**: 568, merged on 1 January 2027 before the look was settled; what came after is in a second one from the same branch.
- **Done**: the data, the shader and its pass, the models' eyes, the lids and blinks, the horse's and the dark's pairs moved over, `tools/eye_shots.mjs`, the sheets' stale lines, CHANGELOG, MAP, TOOLS.
- **Looked at so far** (Arkham's mist, 5, 12, 25, 40 m, each against the game as it was): the ghoul three rounds (now two hard points at 5 and 12 m, a dim pair in a small haze at 25, nothing at 40; before: faint at 12, gone at 25), the Martense two
  (one blue, one brown; before: amber). Settled for now: `burn` 4, `spent` 0.62, `mist.gain` 0.42, `least` 0.8, `pair` 3.4 px and at most 2.8 times.
- **Passed**: both typechecks, the 39 test files nearest to the change (1,021 tests), the demo's leak check, `tests/eyeLights.test.ts` and `eyeLightWebGL.test.ts`. Not run: `npm run check`.
- **Next**: look at gug, the_hound, deep_one, zoog, ghast; then the horrors (`node tools/eye_shots.mjs <out> --quick --dists 9,20,38 tsathoggua hypnos shoggoth haunter_of_the_dark cthulhu father_dagon`) and the rest of the table; then `--dark`, `--turn 1.5`,
  `--strip 6`, `--mist 0`, `--sanity 20`, rain, water, the bestiary's portraits, the horse, the pairs in the dark; what it costs (`?perf`); `npm run check`; finish the entry in `docs/DECISIONS.md` (what was measured, what fell short); merge `main`; the pull request's text
  and title; take this section out.
