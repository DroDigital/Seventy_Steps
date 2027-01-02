# What grows where nothing should: the Beyond and the Outer Dark

Asked 2027-01-02: "yes, add strange flora to the Beyond and Outer Dark too", "you can use tripo for them", "you can go over 50 its ok", "for all only 1 retry". **State: the engine's ways and the seven sculpts are in;
the six plantings (data/plantings/<realm>.ts, render/planting/forms/<realm>.ts) are still to be made.** The Black Wood is planted with the others (docs/FLORA.md).

Each place has one idea out of its tale, and a way of moving that no wind has (data/plantWays.ts, shaders/ways.ts, render/planting/ways.ts):

| Place | The tale's words | What grows | Way | Sculpt (data/stands.ts) |
|---|---|---|---|---|
| The Beyond | "'Carters' of forms both human and non-human... animal and vegetable"; "a vegetable brain of the future on a dark radio-active comet"; "spores of eternal life drifting from world to world" | Plants as tall as a man that look, from far off in the mist, like a crowd standing; low folded crests; pale spores let go upward | `turning`: they turn after one a little late, and bow as he comes near | `leaf_cowl`, `vegetable_brain` |
| The Cloud Summit | "I am falling into the sky!" | High-mountain cushions, snow-lotus, hair, tassels and catkins that stream up; icicles that grow up; rime and petals that fall into the sky (`sheds.up`) | `rising` | `sky_lobelia` |
| The Pale Lattice | The dust that does not fall, the Ring of Hours, "the flame has leaned the other way" (the place's own secrets) | Six-sided leaves, leaves that hang off the bough in the air, one flower in a ring of all its hours (seed, bud, blossom, husk) | `stilled`: bent by one gust that never went, and the other way when one looks again | `prism_foot` |
| The Piping Dark | The Cracked Reed-Bed: "Reeds as tall as a man, cut for flutes, and the cut ends all bleeding the same dark" | Reeds, organ stalks with mouths and finger-holes, horn flowers | `breathed`: they swell as breath goes up them and over the bed | `pipe_reeds` |
| The Gate of Spheres | "Iridescent globes... each a little larger than the one before. Something is being counted" | Strings and heaps of globes, the same from every side; pads on the black water | `counted`: a light goes from globe to globe | none: globes are better in code |
| The Court at the Centre | "the muffled, maddening beating of vile drums"; "shapeless bat-things flopped and fluttered in idiot vortices that ray-streams fanned" | Growth in rings and spirals toward the middle, drum-skins, limp wings; burnt white on the side to the centre; low near the middle, and never before the view of Azathoth's hole | `danced`: it treads to the court's own beat | `bat_flower`, `drum_growth` |

What a form's wind channels mean in each way is told at the top of shaders/ways.ts. No colour near an anomaly's hue (.909, .757, .426). No two realms share a family of plants.

Next: look at the seven sculpts in the studio and in the land; write the six plantings and families and register them (data/plantings.ts, render/planting/family.ts); take the cover that is strewn there now away; three rounds
of pictures each; a critic who did not plant them; tests (plantings, plantForms, the demo's leak check, one for the ways); the numbers of it in DECISIONS.
