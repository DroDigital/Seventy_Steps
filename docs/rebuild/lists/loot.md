# loot — what is found, bought and carried; the weapons
Read `$S/reports/items.md` first: it has each thing's true size, builder and tale. These are seen close, in the hand, in the shop and turning in the menus: the finest work. Give each the fine detail of a museum's object photographed on black. Page 1024 for all of them.
- axe_a — a hand-forged felling axe, ash haft grey with handling, the edge bright, a nick in it; it stands upright, haft down — length 1.18 — weapon axe
- cutlass_a — a naval cutlass of about 1840: cupped iron guard, ribbed grip, broad slightly curved blade, pitted — length .78 — weapon cutlass
- rapier_a — a seventeenth-century rapier: swept hilt, wire grip, long narrow blade — length 1.13 — weapon rapier
- razor_a — a straight razor half open, horn scales, hollow-ground blade — length .33 (open) — weapon razor — M: the blade
- cane_sword_a — a gentleman's walking cane of black malacca with a plain silver knob and collar, closed — length 1.0 — weapon cane
- cane_blade_a — the blade of the same cane drawn: silver knob, collar, a yard of narrow three-edged steel — length .95 — weapon cane drawn
- revolver_a — a double-action service revolver of about 1900, blued steel worn grey, walnut grip — length .27 — M: the cylinder
- casket_echo_a — a small old casket of dark green bronze and blackened oak, bands, a lock plate with a sign like a branch, claw feet; closed (kept green: the author wants the caskets green) — .67×.5×.5 — cache — M: the lid, the lock
- keepsake_box_a — a travelling writing-box of rosewood bound in brass, closed — .63×.28×.45 — keepsake box — M: the lid
- vial_silver_a — the Silver Vial: a stoppered phial of old silver, chased with fine scale-like engraving, two thin arms holding it — .3×.55×.3 — the Silver Vial (`src/render/lootVial.ts`: read what the author asked) — M: the stopper
- cartridge_box_a — a pasteboard cartridge box of the 1920s, open, its brass cartridges standing in rows, no print to be read — .2×.1×.14 — ammo — M: the lid
- cartridge_a — one brass .38 cartridge with a lead bullet, standing — .011×.04×.011 (made large; it is scaled) — rounds
- cartridge_silver_a — the same, its bullet of dull silver cut with a small cross — rounds of silver
- reagent_a — West's Reagent: a hypodermic syringe of glass and nickel lying in its open leather case with two sealed ampoules — .42×.16×.18 — reagent — M: the syringe
- laudanum_a — a ribbed cobalt-black poison bottle with a cork and a blank stained label — .12×.24×.12 — laudanum — M: the cork
- oil_bottle_a — a square quart bottle of lamp oil, wire bail and china stopper, oil dark in it — .12×.27×.12 — oil — M: the stopper
- oil_olibanum_a — olibanum oil: read `src/data/lanternOils.ts` and `src/render/oilVessels.ts` for what each vessel is and make each from its own words — M: the stopper
- oil_petrol_a — likewise — M: the cap
- oil_sanctuary_a — likewise — M
- oil_river_a — likewise — M
- oil_ghazi_a — likewise — M
- oil_dothur_a — likewise — M
- salts_a — a folded paper of druggist's salts, opened, coarse crystals heaped in it (undyed: the game tints the three kinds) — .3×.12×.3
- star_stone_a — a five-pointed star of greenish-grey soapstone, smooth with great age, groups of dots cut in it — .4×.09×.4 — star_stone
- trapezohedron_shard_a — a splinter of a black, red-striated crystal, irregular flat faces, metallic — .2×.35×.14 — shard
- gold_armlet_a — an Innsmouth armlet of strange pale-lustred gold, high relief of fish-like things and waves, of no known workmanship — .3×.12×.3 — gold
- gold_coins_a — a small spill of eleven old coins of the same pale gold, no legend to be read — .35×.06×.3
- ruby_a — a great rough-cut ruby, dark as wine, in a broken claw of gold — .16×.18×.16 — ruby
- tome_a — a thick quarto of the seventeenth century in cracked black leather, iron clasps, corner bosses, closed, lying flat — .34×.12×.44 — tomes — M: the front board, the clasps
- lectern_iron_a — a stand for a forbidden book: a sloping oak desk on an iron stem with a chain — .62×1.22×.5 — tome's lectern
- sawhorse_a — a carpenter's rough sawhorse — 1.0×.6×.4 — the stand a weapon lies on

## The rows
Seven generations at most. The first four are made together; if nothing in them has failed the last three are as written, else what failed goes into them.
- row_loot_arms: rapier_a cane_blade_a lectern_iron_a sawhorse_a
- row_loot_oils_one: oil_olibanum_a oil_petrol_a oil_sanctuary_a oil_river_a
- row_loot_oils_two: oil_ghazi_a oil_dothur_a laudanum_a oil_bottle_a
- row_loot_shot: revolver_a cartridge_a cartridge_silver_a cartridge_box_a
- row_loot_treasure: vial_silver_a gold_armlet_a ruby_a trapezohedron_shard_a
- row_loot_cases: tome_a keepsake_box_a reagent_a
- row_loot_small: star_stone_a salts_a gold_coins_a
