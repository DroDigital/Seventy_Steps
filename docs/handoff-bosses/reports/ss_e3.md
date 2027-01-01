# e3: cloth and ropes (branch work/e3)

## 1. Nyarlathotep's other form, the hem hands: done (78401ce8)
Cause: 12 small hands on no arm, one bone each under the root: they went over the floor with him, and the blend of his loops put them under it.
Mend: life/scuttle.ts (each lies where it was laid and goes on in quick steps of its own), tests/bossScuttle.test.ts. Slid 57 %/s ahead, 70 aside, 72 turning, 317 in the dodge: now 0. Under the floor 1.7 %: now 0.
LINE WANTED in nyarlathotep_eldritch.ts, after `trails`:   scuttles: /^creep_\d+$/, // (the small hands along that hem)
Films: nyar_hem_hands_before/after.png. Left: the walking hands' fingertips skim (mi2_4) as they swing; hand_0 2.3 % under at ahead@88, 5.1 % in dodge@24 (e1's `upheld` could take it).

## 2. Zkauba: done
Knee through the coat / the dark hole (the trouser knee): cause: the coat's 8 columns were never told to be cloth. `coat` in his data, skinCoat.ts. Worst now 1.8 % of the legs' points at legL:left 6-12.
The mitten (13.9 % under), the coat's skirts (19.5 %): cause: a fallen thing hangs from the limb that bore it, and cloth was let as low as its clip lays it. `falls` (life/fallen.ts); cloth goes under only as far as its wearer does (modelDrape.ts). Now mitten 0, skirts 6 (the thickness of cloth between its joints).
Other bodies: whisperer's gloves 10.3 -> 1.4, mask 4.2 -> 0; the High Priest's other form, mask 10 -> 1.8, flute 3.2 -> 0; zkauba_eldritch's key 19 -> 0.
LINE WANTED in zkauba_eldritch.ts, before `hurt:`:   falls: /^key$/, // (as he dies: the silver key)
Films: zkauba_coat_*, zkauba_mitten_*, whisperer_hands_*. Test: tests/bossCloth.test.ts (17 robed bodies, all pass).

## 3. The High Priest's other form: done
- Silk plank in the dodge: cause: the lobes of a mass stood till the body was past and were put out where it would stop, 3 m apart at once, whatever size the foot is (life/creep.ts). Mend: none is drawn further from its place than half the foot's radius (POURS.draws). Width of the foot at the worst, against standing: priest 3.75 -> 1.60; daemon_pipers 3.77 -> 1.62; tsathoggua 3.45 -> 1.67; unnamable 2.68 -> 2.03; shoggoth 2.41 -> 2.01. Test in bossSole.test.ts.
- Flute's tip 10.1 % under (robe:back:heavy), 5.1 % (flute:front:heavy): `wields` (life/wielded.ts): turned up in the grip. Now 0. Others, in their deaths: keziah_mason's knife 16.2 -> 0, simon_orne's sword 7.5 -> 0, terrible_old_man's cane 7.7 -> 0.
  LINES WANTED, before `hurt:` : keziah_mason.ts   wields: /^(knife|bowl)$/,     simon_orne.ts   wields: /^sword$/,     terrible_old_man.ts   wields: /^cane$/,
- Skull through the silk: cause: the crown of the head hung 14 % on the neck, the mask wholly on the head. `skin: [{ of: /^head$/, not: /^neck$/ }]`. Gone.
- Paws in turn:own: no longer so (0 % slid, in the copy before as well).
Films: priest_silk_dodge_*, priest_flute_*, priest_skull_*, wields_deaths_*.
