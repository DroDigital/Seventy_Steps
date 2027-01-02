# p_deep: Vermont and Innsmouth (worktree /home/user/w_p_deep, branch wip/p_deep, port 5192)
## Done
- merged main (engine: lampOnLeaf, vee, rolled). Engine mend (own commit to come): measures `hollow` and `creek` in data/plantings.ts + world/plantSheet.ts.
- forms/handful.ts (shared by my two realms), forms/vermont.ts, forms/innsmouth.ts painted once; data/plantings/{vermont,innsmouth}.ts written; docs/FLORA.md plans written.
- NOT yet registered (before pictures are being taken: p_deep/before_v, before_i).
## Views
- views_v.txt, views_i.txt; shot.sh <out.png> args (goes through slot)
## Rounds (faults, mended?)
## 1 January 14:00 (second hand-over)
- Engine newest merged. Both realms registered. Quick viewer ported: `node t/run.mjs $PWD/t/view.mjs vermont|innsmouth out.png alone 0a,0b,1,2 1 <forms>` | `... land name=x,z,yaw[:back:up:down] ...` (10-40 s, no queue). Views in views_v.txt, views_i.txt.
- Quick round 0: composition good in both. Faults: V: juniper_0 needles float; hobblebush fills the lens in the wood; I: salt hay = ribbons with cut feet; reed plumes = corn cobs; statice fine.
- Studio r0_v.png queued 14:00.
- 14:15 mended: juniper (backing cards), hobblebush leaves smaller, litter cells (bigger leaves, ragged rim, warmer), new form coppergrass + place `precipice` (V); reed plume, hay's ragged foot (I). Plan maps: `OUT=$PWD/map_v node t/run.mjs $PWD/t/map.mjs vermont 0 0 8`.
- Studio: `./shot.sh <name> views...` -> <name>.png, <name>.log, each view in <name>/ as it is taken. Takes ~6 min for the first view under load.
- Studio r0_v judged: very good base. Queued 14:15: r1_i, then r1_v.
- 14:40 Innsmouth's hay (new cell `lain`, loose locks), rush, glasswort redrawn and recoloured (redder: the grade turns pale to yellow-green). Judged r1_i, r1_v (p2, wood: gorgeous). Studio may crash for memory: at most 4 views a run. Queued: r2_i, r2_i2, r2_v.
- 15:15 done since: litter narrower/taller (test "set down within what their points can hold": t/low.mjs shows each form's reach), WINE/STRAW toned, bunchberry by plants, drowned cedar with boughs, marram 7 variants, hay with olive in it, town verge/wall mixed. Studio r2_i, r2_i2, r2_v judged good. r3_i running (near 1), then r3_v.
- NEXT: judge r3_i, r3_v; fight + wind frames; running game once a realm (plant_shots); tests (plantings, plantForms; hub/arkham/yuggoth fail in others' files: not mine); FLORA.md final; report.
- 15:35 engine commit: Planting.combed {to, wander} (one wind), used by innsmouth (1.25, 1.1). Low mats' least height raised (moss, berries, litter, glass, wrack): closes the black cracks seen in r3_v h1/hem. r4_i (hw pil ruin coast) and r4_v (he log ruin slope) queued.
- 16:00 r4_i judged (hw, pil, ruin, coast): best yet; faults mended after: wormwood and statice white in the lamp (FELT darker, sprays .46+), glasswort less red, rockweed fuller with an uneven line. Merged engine's newest (courts planted, beds, kn_yan). Tests -t vermont|innsmouth: 64 passed before these colour edits.
- NEXT: judge r4_v (he log ruin slope) [do not edit sources while it draws], then fight+wind rows (2 realms, --frames 8), then plant_shots game check, full tests, docs, report.

## FROM THE LEAD (18:57): a usage limit cut everyone off at 16:20 and the machine was restarted. Nothing of yours is lost.
Your worktree now stands on claude/wonderful-meitner-33uooz at 38a73601f: all seven lanes merged, clashes settled, and with them the horizon session's work (solid far land, ships, a sea that runs to the horizon: docs/HORIZON.md, src/render/skyline.ts, src/render/far/). What you had not committed is committed. Do not redo it: look at `git log --oneline -12` and go on. Servers are up again on your port. Sources of the far land, sky.ts, shaders/sea.ts: not yours to touch.
## 1 January 19:05 (third worker)
- Judged r4_v: fern (hayfern) cream-white in the lamp = to tone; rest good. r5_v (h1 hem wood valley) drawing with the present state. Then: fight rows, plant_shots, tests, docs, report.
- 19:20 V: moss redrawn as pillows with seams, bunchberry green-black with few berries + wine ones by patches (was a salmon carpet), hayfern .88. Running: r6_v (h1 ruin farm dark) then r5_i (hw ruin reed road). `cat.py out w files` joins pictures.
- Seen and not mine: blotches of red/green in Vermont's fog behind trees (r5_v h1, valley): look in the running game, tell the lead.
- 19:45 I: reed leaves long and hanging to one side, its front plume thin, 7 stems; wormwood creeps (rosette of narrow felt leaves, was a cabbage); bindweed heap closed to the ground (stood on stilts). Studio crashes for memory with 25 chunks: use `--near 1`, 3 views. Running: r6_v (h1 log ruin), then r5_i (hw ruin cedar). nurse_log at 128,775; wrack_cedar at 869,857.
- 20:00 r6_v judged: h1 (carpet dark, pale fern on it: good), log (road, verge: very good), ruin: fern still cream -> new tones FERN (warmer, darker). Queue: r5_i, then k_v (glade fight row), k_i (reeds fight row), all --near 1.
- 20:25 r5_i judged: hw, ruin, cedar: done (best yet). Data: more birches in V (pasture, hem, wood), more shrubs on I's islets and dunes, more drowned cedars. Running k_v, k_i (fight rows). Then merge lead's newest, plant_shots once a realm, tests, docs.
- 20:45 k_v, k_i (fight rows) judged: both lie down in half a second, good. Royal fern was brass -> AMBER. Merged lead's newest (3b73f795d). Docs told of the changes. NEXT: tests (t1.log), r7_v (hem2/ruin/glade), plant_shots g_v, g_i, costs, report.
- 21:10 chain.sh runs the last pictures one after another with retries (r7_v, g_v, r6_i, g_i; chain.done when through). Tests t1.log queued since 20:45 (queue is long).
- tests green 20:33 (216 passed)

## FROM THE LEAD (2 January 00:10): the last shift was cut off by the allowance at 20:40 and the machine was restarted. The worktree is level with claude/wonderful-meitner-33uooz, where ALL lanes are merged now. hub/arkham, vermont/innsmouth, yuggoth/kn_yan count as planted (a critic looks at them last). NEXT: the second pair of this lane.

## 2 January (fourth worker; clock says 1 Jan 23:59): RLYEH then BLACK_WOOD
- Read briefs. Files to be made: data/plantings/{rlyeh,black_wood}.ts, forms/{rlyeh,black_wood}.ts.
- R'LYEH DESIGN: three strokes: the strap (kelp, lies the way the water ran off), the bowed stalk with a hand hung from it (lilies, pens, hoops), what shuts (mussel, barnacle, anemone, tube). Palette olive-black/wet brown, bone, dull orange few (the sculpts' own). Engine mend planned: Planting.falls (what bows lies downhill, on the level away from the heart = Cthulhu's house). Forms: kelp mussels barnacles bones anemones | oarweed lilies pens worms | fans vases hoops | climbers tidehang.
- Tools made: t/survey.mjs <realm> <png> (shares of each measure + map sv_r.png, sv_b.png); viewer knows titan/pall grounds. Land: R'lyeh nearly no roads, 2300 stones, no trees, slope median .1; Black Wood 1800 trees, shade .36+ for a quarter.
- 00:30 R1 (s_r0: door,a,b) judged: composition right at once, every slab/weed edge reads. Faults: tubes = an even field of cigar stubs (thinner, more, in thickets, darker); open lilies = white daisies (fewer, toned); weed reads as hay in the lamp (straps too narrow: 3 cm; broader, wetter, fewer bleached); barnacles = gravel (bigger cones); anemones in the quick viewer = pumpkins (darker, drawn in). Cost door 1.64 M, a 2.19 M, b 1.52 M faces of plants, 288-490 draws.
- 00:50 Black Wood's family written (forms/black_wood.ts) and its data, NOT registered (view.mjs takes an unregistered realm); three strokes: hair, horn, teat; all toward her grove. Quick rounds: lids read as grinning mouths -> seam straighter, lashes long, open ones without lashes; horns = lemurs' tails -> thicker at the foot, less ringed, fewer; bags' veins thinner; leaves not maples. chain1.sh: s_r1 crashed for memory (retry), b_r drawing.
- 01:10 R'lyeh R2 (s_r1: stones, high, glade) judged: superb composition; faults: lilies too thick/white about a stone (thick .7->.5), straps' feet cut blunt near the lens, climbers only on half a stone (want: all round -> engine: climbs `about`), costs 2.2/1.77/1.67 M faces.
- 01:25 B R1 (s_b0: sign, open, wood; before b_b) judged: the pelt reads as a pelt at once; horns in a field = grubs -> fewer, bigger, less ringed; avenue fell between the groves' trees -> first in the list. R'lyeh: crust round every stone (engine: climbs about). Running chain3: s_b1 (court shade road), s_r2 (stones a court). NEXT: judge; fight+wind rows (--frames 8 --gap 200); tests (plantings, plantForms) through slot; plant_shots once each; docs final; report.
- 01:45 B R2 (s_b1: court, shade, road) judged: a wood that is a body; faults: sinews = a heap of cut sticks (blunt ends, crossing) -> longer, drawn out thin at both ends, darker; rest good. Cost: court 3.85 M faces (bearers), shade 2.67, road 2.45 M; draws 313-415. Tests t_1.log queued.
- R'lyeh R3 (map from above t/map.mjs + l_r5, l_r6) judged: bands too fine = confetti -> 44 m; lilies everywhere -> rim and hollows; anemones = pumpkins -> wet drops. Waiting: chain4 (s_b2 sign shade lair; s_r3 road slope deck), chain5 (k_b, k_r fight rows). Test 1: bones farthest drawing 8 faces > 4 -> mended, rerun.

## 2 January 10:05 UTC (fifth worker): finisher and critic of all four
- Read all briefs, the docs sections, the last pictures (s_r3, s_b2).
- 10:10 t/depth.mjs <realm>: share of views with something over 2 m near/middle/back. vermont 71/90/95 (three depths: 69%), black_wood 72/92/96 (70%), innsmouth 37/63/83 (28%, none 11%), rlyeh 38/60/74 (32%, NONE 22%). So: R'lyeh and Innsmouth want great things. Plan R: new form `palls` (great kelp, 3-6 m, curtains hung along its cords), great fans 3-5 m; anemones fewer/darker (fields of doughnuts), pens uneven. Plan I: ghost-cedar groves, reed walls off the creeks, higher shrubs. Baseline pictures: base.sh -> c_r c_b c_v c_i (sign hill road each).
- 10:35 committed: engine `tall.gathered` (planting.ts standsAt/kindAt); R'lyeh: form palls, GREAT_FANS, gathered 42, pens/anemones/oarweed redrawn (quick rounds l_r8..l_r10 good). Studio at near 2 dies of memory (c_b after one view): use --near 1. NEXT: Black Wood (sign view 3945,3718,90 is empty; gather talls), Innsmouth (ghost cedars: groves found only 36 trees because apart 5.2 among 'solid' and 'found'), then studio c2_*.
- 10:38 committed: Black Wood (sinews round: `shunned` in handful.ts, great cages in lairs, horns to 3.6, gathered 38), Innsmouth (groves of snags 170/km2 apart 3.3, avenue of dead trees, reed walls in the marsh, gathered). depth innsmouth 50/79/92, none 5%. Studio queue is long (6 workers): chain c2.sh -> d_r, d_b; c3.sh -> d_i. Vermont next: gathered stands in the pasture.
- 11:00 committed: engine `Grown.few` (floors ignored `thick`: tell the lead, six realms set it there without effect), docs told. Studio d_r, d_b judged: R hill/slope good (fans toned black after, pens fewer), B shade/lair superb. Waiting: c3.sh (d_i, e_r), t_2.log (tests). NEXT: judge them; then final chain: f_b (sign 3945,3718,0; road; hill), f_v (sign,pasture,wood), wind rows, costs (--timed, --unplanted at densest), plant_shots once for all four, tests, report.
## FAULTS of the four realms, worst first (critic round of 2 January), and what became of each
1. R'lyeh, Innsmouth: nothing over a man's head in the middle and at the back: a carpet under empty mist (all three depths in 32 and 28 views of a hundred). MENDED: palls, great fans, ghost-cedar woods, avenue, reed walls; gathered stands (44+, 45).
2. Black Wood: sinews lay as a heap of cut sticks (rods along their own axis). MENDED: shunned(), roots rebuilt.
3. Floors ignored `thick`: anemones were a field of red fruit, clutch and sinews closed whole bands. MENDED: Grown.few.
4. R'lyeh: pens were brown lollipops, oarweed a lampshade, fans rust-red. MENDED: lance quills, straps along the stalk, near-black fans.
5. Tall ones strewn evenly over the grid. MENDED: tall.gathered (Vermont's pasture too).
6. Black Wood east of its sign empty. Groves 400 / lone 560, cages in lairs. PART: still open ground with few trees under the mist.
7. Innsmouth: drowned cedar white in the lamp: judged right (bone), LEFT.
8. Vermont hill: dark clumps in the air: not of the planting (absent in t/view.mjs, which draws only land, props and plants).
- 11:10 d_i judged good. Chains: c4.sh (f_r f_b f_i f_v, --timed), c5.sh (w_*, u_*, game/). Tests of the four: 120 passed at 10:58. LEFT: judge, full tests, last commit, report.
- 11:38 f_r judged good (arch=palls superb). R'lyeh stands 36 m apart, share .8/.74: 48/71/84, three 43, none 13. ms a: 3362 with, 1959 without (software), 1.97 M tris. Waiting c6.sh: f_all, u_all, game, w_all; t_3.log full tests.
- 12:28 all 387 tests pass (t_3.log, state 445662d18). f_all, w_all, u_all judged good. Only the running game (c7.sh, game/) is left; then the report.
