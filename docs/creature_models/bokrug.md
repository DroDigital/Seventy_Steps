# 64. Bokrug

[Phase 16 attack review](../CREATURE_REVIEWS.md#64-bokrug) · `bokrug` · great old one · design for review

[The Doom that Came to Sarnath](https://www.hplovecraft.com/writings/texts/fiction/ds.aspx) never shows Bokrug, only “a
sea-green stone idol chiselled in the likeness of Bokrug, the great water-lizard”. Sarnath takes it; “weird lights were seen
over the lake, and in the morning the people found the idol gone, and the high-priest Taran-Ish lying dead”, having scrawled
“the sign of DOOM”. A thousand years on, at the feast, there are “lights beneath the waters of the lake”, “the grey rock
Akurion was quite submerged”, and where Sarnath stood “now stretched only the marshy shore, and where once had dwelt fifty
millions of men now crawled only the detestable green water-lizard.” The idol is found “half buried in the rushes … an
exceedingly ancient idol coated with seaweed”.

| The tale says | The sprite says | The model does |
|---|---|---|
| A great water-lizard, sea-green like the idol | A dark green water-lizard, crouching. Frames 2266, 2291, 2281, 2291m, 2277, 2278. | Keep the crouching water-lizard, sea-green rather than dark green, the idol’s colour come to life. |
| The idol came up from the lake coated with seaweed | — | Lake-weed hangs from the jaw and the spine’s ridge (from the idol, not said of the god). |
| Lights beneath the water; the doom | — | No glow on the body: the lights are the doom’s effect, under the water. |

## Body, contact and motion

**H / R / aim** 4.950 / 2.700 / 2.970 m, `k` 2.61. 4,550 HP, 1,400 poise, damage 56, speed 3 m/s, aura 5, sanity damage
8. A low lizard rig: a long head on a thick neck, four splayed legs, a long heavy tail with its own chain. It crawls
(“crawled only the detestable green water-lizard”), belly near the ground, and rises on the forelegs to strike. Connect
`jaws`, `head`, `forefootL`, `forefootR`, `tail` and `belly` to the blows in §64. `bokrug_jaws` and `bokrug_thrash` reach
4.17 m, beyond 2.5 m: the head and the tail must cover the segment from the body to the tip. The turn is two leg
placements and the tail swinging round. On a killing blow it severs ichor (`gore.ts`).

## Shots and phases

- `cutscenesDeep.ts` gives 3.2 / 2.8 / 2.4 s. “The lake of Ib has gone perfectly still.” at 0.1 s holds on the still
  water (“a vast still lake”); the 1.9 s splash and croak bring the head up through the weed; “Something very old is coming
  up through the green.” at 3.3 s; named at 5.7 s.
- At 50% the `flood` hook rises (Akurion submerged); the doom joins. No second body.
- No bespoke fall. `bossDeathsDeep.ts` sets him into the sea-green stone of his idol and sinks him 0.8 m, with lake mist
  streaming: the idol in the rushes. Keep it.

## Invented, fitting

Bokrug never acts in the tale; the beings of Ib are his worshippers, the doom is his. Every blow is a great lizard’s or the
lake’s. The weed is the idol’s. The arena, the Shores of Ib, is the tale’s marshy shore.

## Page and paint

Use the 1024 px page for sea-green scales, darker along the back and paler on the throat and belly, with the worn, smoothed
look of the idol on the head; the weed a dark olive-brown; the eyes a dull stone green, unlit.

Draft Tripo prompt for Bokrug

> One enormous crouching water-lizard, sea-green scales, a long heavy head with a closed wide mouth, a thick neck, four
> splayed clawed legs, a long heavy tail lying on the ground, a low ridge along the spine. Strands of dark lake-weed
> hanging from the jaw and the ridge. Crouched low, head level. No base, water or rocks.
