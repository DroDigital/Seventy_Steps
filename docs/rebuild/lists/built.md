# built — columns, ruins, statues, lights that stand on the land and in halls
Columns are straight, their top flat and level (something will rest on it), about true to the order they are of.
- column_gothic_a — MADE (first.json): the Gothic pier — .9×5.6×.9 — halls, pillar:round (with New England's ruins no)
- column_doric_a — a fluted Doric column of weathered marble, whole — 1.0×5.2×1.0 — pillar:round — the Dreamlands
- column_doric_broken_a — the same broken off at two thirds, the break ragged — 1.0×3.0×1.0 — set:pd_pillar_broken, tr_pillar*
- column_drums_a — its drums fallen in a line, one still standing — 3.4×1.0×1.2 — pillar:drums, set:pd_pillar_fallen, work_drum
- column_ionic_a — an Ionic column, volutes chipped — .95×5.4×.95 — hs_col_mid; porticoes, the Dreamlands
- column_papyrus_a — an Egyptian papyrus-bundle column of sandstone, bands of worn picture signs without any likeness, faint paint in the hollows — 1.6×6.5×1.6 — page 2048 — the pharaoh's hall, under the pyramids
- column_serpent_a — a squat column of K'n-yan, blue-grey stone, banded with carved serpents biting their tails and a key pattern, worn — 1.2×4.2×1.2 — pillar:square, round — K'n-yan
- column_cyclopean_a — a vast rough round shaft of greenish stone, not quite upright, drums ill-matched, barnacled to a man's height — 1.5×5.0×1.5 — pillar:round, drums — R'lyeh, Y'ha-nthlei
- column_basalt_a — a square pier of dark basalt, chamfered, bands of curved writing-like figures cut in it — 1.2×5.5×1.2 — pillar:square — Pnakotus, beyond
- column_twisted_a — a black stone column twisted like rope, of two strands — 1.0×5.0×1.0 — pillar:twisted — Yuggoth, the piping dark, the court
- column_onyx_a — a round column of black onyx with grey veins, a plain moulded base and cap — 1.1×6.0×1.1 — Kadath, the court of the centre
- ruin_chimney_a — a farmhouse's brick chimney standing alone over its hearth, bake-oven door gone, soot — 2.2×5.0×1.4 — ruin:chimney
- ruin_wall_a — a length of fieldstone house wall with one empty window, broken down at both sides — 3.6×2.8×.6 — ruin:wall, set:rn_wall_broken
- ruin_gable_a — the gable end of a burnt wooden house: charred studs, a few clapboards, the attic window — 4.6×4.8×.8 — ruin:gable
- ruin_arch_gothic_a — a free-standing pointed arch of a ruined church, a piece of tracery left in it — 3.4×4.4×.7 — ruin:arch, set:rn_arch_goth
- ruin_arch_round_a — a free-standing round arch of pale stone, voussoirs slipping — 3.6×3.8×.9 — ruin:arch, work_arch — the Dreamlands, Pnakotus
- ruin_colonnade_a — three columns left standing with one length of entablature on two of them — 4.6×4.2×1.0 — ruin:colonnade
- ruin_slabs_a — three titanic squared slabs of dark stone, one leaning on the others — 4.2×2.8×2.6 — ruin:slabs
- ruin_slabs_rlyeh_a — the same of green sea-rotten stone, angles that do not agree, weed — 4.4×2.8×2.8 — ruin:slabs — R'lyeh
- statue_robed_a — a weathered marble figure in a long robe, headless, hands gone — .9×2.3×.7 — set:tr_statue_*, statue_column
- statue_hooded_a — a mourning figure of a graveyard, hood drawn down so that no face shows, blackened — .9×2.0×.8 — set:tr_statue_*, mausoleums
- sphinx_a — a couchant sphinx of dark stone, its face broken away smooth — 1.2×1.5×2.8 — set:sphinx
- lamppost_gas_a — MADE (first.json) — .45×3.4×.45 — lamp — M: the lantern's glass panes, if they come apart
- lamppost_dream_a — a street lantern of the Dreamlands: a slim bronze post, verdigris dull with age, a lantern of six panes of thick yellowed glass under a small pointed roof — .5×3.3×.5 — lamp (dreamlands), set:lightpost
- brazier_a — an iron fire-basket on three legs, dead coals in it — .7×1.1×.7 — set:px_brazier, wa_cur_brazier
- brazier_stone_a — a shallow bowl of dark stone on a short fluted pillar, ash in it — .9×1.1×.9 — halls, temples
- candelabrum_floor_a — a standing wrought-iron candelabrum, seven sockets, unlit candle stubs, wax run down — .6×1.6×.6 — set:wk_candelabrum — B
- lantern_hand_a — a tin barn lantern, dented, soot in its glass, unlit — .2×.36×.2 — page 512 — set:lantern
- fountain_stone_a — a round basin of worn stone with a broken jet pillar in it, dry — 2.8×1.5×2.8 — set:fountain
- bench_stone_a — a garden bench of stone on two scrolled supports, mossed — 1.6×.5×.5 — new; gardens, churchyards

## The rows
(six rows, one generation kept back for a retry; in a row all are drawn about equally large, `size` brings each to its true metres)
- row_built_columns: column_serpent_a, column_cyclopean_a, column_basalt_a, column_twisted_a, column_onyx_a
- row_built_statues: column_doric_broken_a, statue_robed_a, statue_hooded_a, sphinx_a
- row_built_fires: brazier_a, brazier_stone_a, candelabrum_floor_a (B), lantern_hand_a
- row_built_ruins: ruin_chimney_a, ruin_wall_a, ruin_gable_a, ruin_arch_gothic_a
- row_built_dream: ruin_arch_round_a, ruin_colonnade_a, ruin_slabs_a, lamppost_dream_a
- row_built_low: ruin_slabs_rlyeh_a, column_drums_a, fountain_stone_a, bench_stone_a
