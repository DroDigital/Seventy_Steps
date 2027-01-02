State tested: /home/user/ss_e1 at c478ce959. No tracked file was edited and my dev server is stopped.
**Verdict:** man-shaped bosses hold very well. Several others still have big drawn parts with no shape, and the fight is not the same at every picture rate.

How to run the scripts: from `/tmp/claude-0/s/943920240105/scratchpad/col`, `node run.mjs /home/user/ss_e1 truth_code/<script> <args>`. Below, T = `/tmp/claude-0/s/943920240105/scratchpad/col/truth_code`.

- "Share of skin" is the DRAWN skin 0.2–1.6 m up where he could stand outside every capsule (`T/mesh.ts`, results `T/mesh.jsonl`, show with `python3 truth_code/show.py truth_code/mesh.jsonl <id>`). 54 bodies were measured idle, walking, in their blows and staggered.
- "In a fight" is `T/fightIn.ts`: a simple bot, 40 s, sampled every 6 or 10 frames. It counts drawn skin within 15 cm of his own middle line. Dodges and time lying dead are in those numbers unless I say otherwise.

## Findings, worst first

**1. The Great Ones: he walks inside her gown and disappears (severe).**
- `hem` (840 vertices), `mantle`, `sash`, `hair` and `halo` have no capsule. He is stopped only by the shin inside the skirt.
- 48 % of her skin at his height is unshaped idle, 50 % walking, 46 % in blows.
- In a fight, 62.8 % of the time and up to 2.4 s on end.
- `T/probe2.ts great_ones 0 1.57 3.14 -2.4` prints the hem 2–3 cm from his axis from every side.
- Picture `T/pics/greatones_gown.png`: he is wholly hidden, only his cane sticks out.
- `docs/BOSS_SOLID.md` line 5 promises "hems" and "wings" are solid.
- Do: give hem and mantle capsules that follow their cloth bones (a ring of uprights).

**2. The fight depends on the picture rate (severe for the code; the player sees it as unfairness that cannot be repeated).**
- `node truth_code/run2.mjs /home/user/ss_e1 truth_code/fps.ts <frames> all <ids>` uses the real `createModelViews`, the same inputs and the same seed. Log: `T/fps2.log`.
- 60/s run twice is identical. Against 60/s:

| Boss | At 30/s | At 144/s |
|---|---|---|
| Rhan-Tegoth | he is up to 1.2 m elsewhere | 11.5 m elsewhere; ends boss 6244 v 6348 hp, him 107 v 132 |
| Cthulhu | 24.4 m elsewhere; ends him 35 v 80 hp, boss 6589 v 6644 | 24.4 m elsewhere |
| Father Dagon | 26 m elsewhere | 2.8 m elsewhere |
| Yig | 0.72 m elsewhere | 0.42 m elsewhere |

- With wounds not told, 30/s is the same as 60/s. So the cause is `src/render/models/modelViews.ts:474-477`: the drawing calls `wound(told)` and `knockLoose` on the living body the simulation collides with, at whichever picture comes next.
- `docs/BOSS_SOLID.md` lines 74–75 say there is nothing between the two at 30, 60 and 144. The header of `life/hurt.ts` says "All of it is a picture". Both are untrue now.
- `tests/bossSolidPose.test.ts` cannot see this: `tests/drawnBody.ts` tells no wound.
- Do: tell wounds in the step, from the hit event inside `livingBodies`, and let the drawing only read. Add a test with wounds at 30/60/144.
- Smaller second leak: a body the picture played while he was still far off also enters the simulation. `T/fps3.ts` with START=40: the Outsider first differs at frame 345, up to 5 cm at 144/s. Cthulhu did not differ.

**3. Lilith's wings have no capsule (high).**
- They belong to mesh part `chest` but hang on bones `wing*`, `wingfore*` and `wingtip*`: about 7,000 of 13,209 vertices, up to 1.2 m outside any shape (`T/bonesOut.ts lilith`).
- 21.5 % of her skin idle, 24 % walking. On 25–28 % of directions the wing enters him, by up to about 1 m.
- Picture `T/pics/lilith_side.png`, right panel: the wing goes through his shoulder and head.
- In a fight 3.3 %, 0.3 s at a time.
- Do: add wing capsules. A check by part name misses this one, because `chest` does have capsules.

**4. The Unnamable: horns and mass go through him in every `unnamable_engulf` (medium–high).**
- It is exempt by policy ("never seen whole") and gets one upright round, yet all 7,745 vertices of its model are posed in that blow.
- In a fight 13.3 %, 0.5 s on end. Away from the horns the round stops him about 0.3 m short of anything drawn.
- Do: use its model's parts while it shows itself, and the round otherwise.

**5. Shoggoth (boss): its mass is modelled too coarsely, wrong both ways (medium–high).**
- 3.5–6.6 % of its skin is unshaped. On 16–25 % of directions the mass enters him by more than 0.3 m (to 1.3 m).
- On about half the directions he stops more than 0.3 m short, over 1 m on a tenth.
- In a fight 12.1 %, up to 0.8 s. Leaving dodges out, 23 of 240 samples had the mass in him with no capsule there.
- Do: fit more, smaller capsules to the skin.

**6. Cthulhu's feet (medium).**
- 14 % of skin at his height is unshaped idle and walking, 9 % in blows. Toes stand 0.8–1.2 m past the capsules.
- On about 20 % of directions the foot enters him by more than 0.6 m. `T/probe2.ts cthulhu 1.57` prints the toe 12 cm from his axis.
- The bot rarely went there (1.3 %), but the feet are what a player fights.
- Do: toe capsules.

**7. Other drawn parts with no capsule (medium to low).** `T/parts.ts` lists them for the ids you give it.
- **Haunter of the Dark:** both wings. 14 % of skin in blows, 28 % staggered, wing up to 2.4 m out in `haunter_talon`; its mass also passes what its capsules cover there.
- **Whisperer:** `table`, which enters him 0.44 m; 3.8 % of a fight, 0.6 s.
- **Zkauba (both forms):** `clock`, 11–15 % of skin in blows.
- **Colossus of the Pyramids:** `feelers`, up to 1.4 m.
- **Mother Hydra:** `skirt` and `roots` have capsules but outrun them by 0.4–0.6 m walking and in `hydra_paws` (12.1 % of a fight).
- **Ghatanothoa:** `body`, 0.9 m out in `ghatan_crush`.
- I would leave Zann's flying paper and Yog-Sothoth's echoes.

**8. He is stopped at thin air (medium).** `T/mesh2.ts` and `T/mesh2.jsonl`; exact against the drawn faces in `T/probe3.ts`.
- **Azathoth:** on about 85 % of directions, median 1.7 m. `probe3.ts azathoth 2.4` gives the nearest drawn face 3.15 m from his axis at any height, so 2.75 m of air; the rim capsule there has a radius of 4.79 m. I have no clear picture of this.
- **Martin's Beach horror from behind:** 1.4 m (trunk, radius 2.82).
- **Father Dagon:** about 1 m on a tenth of directions, walking and in blows.
- **Shub-Niggurath's `cloud`:** 1.2–1.7 m on a tenth.
- **Tsathoggua:** 0.3–0.5 m, perhaps his fur. **Nug:** up to 0.5 m.
- Do: split the big rim and trunk capsules.

**9. Co-op: each player's aim upsets the other's (low–medium).**
- `strikeAt` keeps which part was last aimed at per boss, not per player (`turned`, `src/systems/stance.ts:119,136,139`), and both seats call it each step.
- `T/coop.ts mother_hydra yig 'shoggoth#boss'`: aim jumps over 0.3 m in 60 s of walking round, alone against with a second player: 9 > 50, 14 > 98, 17 > 117.
- Do: key it by player and boss, and do not write it for candidates that are only being compared.

**10. The dead let him through too early (low).**
- `isSolid` (`src/systems/solid.ts:33`) uses the sprite's dissolve, so he may pass at 0.525 of the death. The drawn model is then about 5 % gone and half gone only at 0.75.
- That is 0.3 s of walking through a whole body, up to 0.5 s for the Other Gods (`T/death.ts`). The doc says "until half of them has gone".
- Do: use `modelGone`.

**11. The tests cannot see 1, 3, 5, 6, 7 or 8.**
- `tests/solidMeasure.ts` and `tests/bossSolidPose.test.ts` compare capsules with capsules from the same living body, never with the skin. That is why the builder's table looks nearly perfect.
- Do: a slow audit from `T/mesh.ts`. Fail on any bone or part with skin at his height more than about 0.25 m from every capsule, with named exceptions.

**12. Loose ends.**
- `docs/BALANCE.md` was last written (ac9e5f3bf) before `solid.ts` last changed. I did not test whether its numbers move. Run `node tools/bands.mjs --write` before this lands.
- Most page loads in dev warn "creature model: a pose that is not a number" (`modelViews.ts:359`, time 0). It recovers. I did not trace which creature it is, nor whether it is new.

## Tried, and it held
- **Man-shaped bodies:** the Outsider, Curwen, Orne, Hutchinson, Ephraim Waite, Muñoz, Charles, Medusa, Hypnos, the Old Man, the Black Man, Keziah, Nyarlathotep, Wilbur, the pipers, the Ancient Ones. Also the Hound, Rhan-Tegoth, Yeb, 'Umr at-Tawil and the Dunwich Horror. No unshaped skin; he stops within about 0.2 m of what is drawn.
- **Nobody trapped, no spikes:** 24 places among the parts of six big bosses, pressing out of each (`T/spike.ts`). Worst single step 63 ms, in the first steps only; median 0.3–1.4 ms on a loaded machine.
- **Deep overlaps** in the Hound, Dunwich Horror and Nug fights were mostly dodges, striking limbs or him lying dead. The doc allows the first two.
- **Pause and repeat:** a picture drawn while paused plays no extra step; the same run twice at 60/s is identical.
- **Read, not run:** the 15 motion commits. I found no fault in them and no `Math.random` in `life/`.

Not tested: stale hold state between two fights, and very fast shoves through thin limbs.

Notes: `/tmp/claude-0/s/943920240105/scratchpad/notes/col_truth_code.md`.