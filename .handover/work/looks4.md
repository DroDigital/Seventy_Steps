# w_a
## cthulhu better: mixed
The must is mended: the weed hangs again, the wings have their brown back, and the claws are the best thing on him. From behind, from the side and at the distance of play he is at least as good as the old one, and he is the tale's green. From ahead he is still quieter than the old one, because one flat green lies over face, belly, arms and hands.
- [none/gone] The weed curtains on his shoulders, flanks and back wore his hide
   EVIDENCE: Unlit from the left and behind, the long olive-brown strips hang from shoulder blades to hips again, as on the old one, and the wings are plum-brown, not green: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/cth_body_s.png. In the game the dark curtains are back in the q34b and back pictures by moon and lantern: /tmp/claude-0/s/094454384426/scratchpad/packs/cthulhu_game.png.
   MEND: 
- [should/less] The front has lost highlights and contrast; shoulders, forearms and hands are one even green
   EVIDENCE: The barnacles on his shoulders and left forearm are pale and clear now, and the claws are bright horn. His head and raised hand are still an even mid green where the old ones had broken pale lights: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/cth_front.png (left old, right new). Measured in the front pictures: head, brightest 2 per cent 125 to 101 and spread 22 to 16, the same by moon and by lantern; raised hand, spread 22 to 17 by moon; whole body, local contrast 6.6 to 5.7 and brightest 2 per cent 108 to 101. The helper's 'old and new are level' holds only when the three views are taken together; from the front it does not. At play distance he is level or better (98 to 106 by moon).
   MEND: See the next fault: the same change brings the light back to brow and belly.
- [should/still there] The green is a flat dye that swallows the generator's own two tones: the bone-pale belly and face and the olive moss
   EVIDENCE: The generator's body has a pale belly and face, a darker hide and ochre-olive moss on shoulders and forearms. Dressed, face, belly, arms and legs are one green, and only brown flecks are left round the barnacles: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/cth_orig.png. So the claim 'olive moss stays olive' does not hold: the moss mask in mends/cthulhu.py takes only about 3 per cent of the picture. The green itself is right ('gelatinous green immensity').
   MEND: In mends/cthulhu.py dye face and belly (`_soft`) at about 0.43 to 0.5 instead of 0.72, and raise the contrast from 1.42 to about 1.6. I tried this unlit in my own folder, not in the game: he stays green and the pale brow and belly come back (/tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/cth_try2.png, upper row as now, lower row the trial). A wider moss mask (strength 0.016 to 0.028) hardly showed; the moss needs its own small lift in light and strength.
- [nit/new] The bed of the eyes is still grey-brown flesh with a torn black rim, set into a green face
   EVIDENCE: Unlit close up, grey stubs and jagged black scraps stand round all six eyes, with a cut edge against the green: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/cth_eye2.png and cth_eye.png beside it. On the old one lid and hide were the same grey. In the pictures from the game I cannot make it out; the head hangs more than 20 m up.
   MEND: Run `greened` over the flesh between the balls too, and soften the edge of the `slits` mask so that no black scraps are left.
## hastur better: yes
Near, he is the King in Yellow again, with real folds and tatters and a far better cracked mask, and at the distance of play he is found at once by his yellow. The dye did not kill the cloth: its lights and folds are all there. Only from behind is he flatter than the old one, whose black strip ends drew the tiers.
- [none/gone] The mantle had lost its yellow
   EVIDENCE: Yellow from hood to hem by moon and lantern, front and back: /tmp/claude-0/s/094454384426/scratchpad/packs/hastur_game.png and hastur_play.png in the same folder. The lead of red and green over blue is now above the old one's everywhere: moon front 30 to 33, lantern front 57 to 61, moon back 5 to 12, lantern back 13 to 18. The stains lie in the folds and are seen only from near.
   MEND: 
- [none/gone] The lower half of the sleeves was grey-violet and nearly black
   EVIDENCE: Both sleeves are yellow down to a brown scorched edge, one cloth with hood and robe: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/ha_g.png (top right) and ha_body.png in the same folder.
   MEND: 
- [nit/less] Slate low in the middle of the robe's front
   EVIDENCE: A small blue-grey patch is left at the foot of the middle fold by moon: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/ha_g.png, top right. By lantern it hardly shows.
   MEND: 
- [should/new] The torn tiers down his back run together into one olive-yellow field
   EVIDENCE: The old back shows dark, nearly black strip ends that tell tier from tier. The new one has two or three faint brown ends and is even from collar to hem: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/ha_g.png, lower row, and the back view in ha_body.png in the same folder. Local contrast from behind falls from 10.6 to 9.5 by moon and 12.4 to 11.0 by lantern. His sheet asks for 'three tiers of long torn strips' and 'brown toward the hem and black at its edge'.
   MEND: In mends/hastur.py, `_strip`: let the lowest tenth go to near black, for example p.light(0.45, ramp(0.14, 0.03, up)) after the brown dye, and let the brown reach up to about 0.32. Not tried.
- [nit/new] The hands are blue by moon
   EVIDENCE: His hands measure (43, 52, 77) by moon where the old were (51, 57, 70), and they look blue against the yellow: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/ha_g.png, top row. His sheet says 'the hands grey-black'.
   MEND: Take most of the blue out of the hand's picture (its colour times about 0.4).
## ghatanothoa better: yes
Near, the hole is gone, and folds, scales, suckers and the toothed mouth have far more in them than the old one (local contrast 7.6 to 12.4 from ahead by moon). At the distance of play it stands out clearly, and eyes and mouth are found at once. What is left is a matter of tone: too pale, most of all low in front, and without its plum.
- [none/gone] A black jagged plate like a hole between the two front roots
   EVIDENCE: Whole pale folded hide runs from root to root down to the ground, with no cut edge and no pink shards: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/gh_play.png, against the earlier /tmp/claude-0/s/094454384426/scratchpad/agents/n_b/gh_g.png.
   MEND: 
- [nit/less] Ragged hard rims where the scaled roots leave the heap
   EVIDENCE: In the game the scales of the front roots now run out into the hide: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/gh_play.png. Unlit and close, the passage looks like frayed wool, and one or two straight cuts stand beside the root ends: gh_foot.png in the same folder.
   MEND: 
- [none/gone] Pure white specks by the roots at its right front
   EVIDENCE: None left in /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/gh_left.png (right view) or in the game's front pictures.
   MEND: 
- [none/gone] Lilac facets and black triangles on its left flank above the roots
   EVIDENCE: The left flank is whole grey hide down to the roots: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/gh_left.png (left view and the one at 60 degrees).
   MEND: 
- [should/new] The new hide low in front is the palest thing on it by lantern, right behind the investigator, with a few dark slivers in it
   EVIDENCE: By lantern the web between the front roots measures 129 in light, the scaled root beside it 113 and the brow 89; on the old one it was 68, darker than the root. It reads as a sheet of pale crumpled cloth in the middle of the view: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/gh_play.png (lower half) and /tmp/claude-0/s/094454384426/scratchpad/packs/ghatanothoa_play.png.
   MEND: In mends/ghatanothoa.py, `_heap`: lay the foot's hide at about 0.75 of its light (p.over(0.75 * light, ...) for `foot`), so that it lies in the shade under the trunk, but not black again. Not tried.
- [should/still there] The heap is pale as plaster and its plum is gone
   EVIDENCE: Not brought by this mend, which the helper says too. By moon and lantern the whole heap is a pale blue-white where the old one was slate and violet: /tmp/claude-0/s/094454384426/scratchpad/packs/ghatanothoa_game.png. Unlit it is a light even grey: gh_low.png in /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/. The tale gives no colour, so this contradicts no word of it. But his sheet says 'slate grey and dark plum, mauve at the tentacles' ends' and 'keep the footless mound and its plum', and the header of the mend itself says 'plum below'.
   MEND: In `_heap`, dye the folds and the lower third toward PLUM at about 0.35 to 0.45, and bring the heap's light down by about a tenth. No more: its relief and bright ridges are what makes it better than the old one. Not tried.
- [nit/still there] A few violet and blue flecks of the old lids round the eyes
   EVIDENCE: Unlit, at the upper rims of all three eyes: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/gh_low.png. In the game there is at most a breath of violet over the middle eye.
   MEND: 
## mother_hydra better: yes
Near, she is better than the old one: real fish's eyes, bone belly plates, sharp scales and teeth. At the distance of play, arms, red fins and tendrils read as well as before (the measures are level), and the eyes are now found faster. The lift of the hide that the helper added on his own did no harm, but it lifted her blue with it.
- [none/gone] Both eyeballs dim, her right one lost by moon
   EVIDENCE: Two round pale balls, both alike and in their sockets, are the first thing one sees in her face by moon and by lantern: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/mh_g.png (right column) and /tmp/claude-0/s/094454384426/scratchpad/packs/mother_hydra_game.png. The old one's right eye was dark and her left a cut-out blot.
   MEND: 
- [nit/new] The balls are nearly blown out to white, and the glass is gone from them
   EVIDENCE: Unlit the ball is close to white all over (about 226, spread 12) where the generator's was grey glass with its own shading (about 107, spread 31). The 'small wet glint' the helper speaks of cannot be told from the ball, and one edge is slightly jagged: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/mh_eye.png. In the game the balls still show some shading, and nothing there is neon.
   MEND: In mends/mother_hydra.py lift the balls by about 1.25 instead of 1.45 and keep the glint at 0.96, so that it is seen on them; the glow in `_wet` can stay.
- [should/still there] In the game her head, arms and hands read blue-grey rather than greyish-green
   EVIDENCE: By moon the head measures (58, 94, 121) and the hands (59, 85, 112); before this mend the head was (45, 72, 95), so it is lighter now and no greener. By lantern it is as blue. See /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/mh_g.png and hd.png in the same folder. Unlit the hide is a sea green (hue about 166), so most of the blue is the night's light. The tale, quoted in her sheet: 'their predominant colour was a greyish-green'. The old one was plainly green, though too emerald.
   MEND: Move SEA a little toward green and away from blue, about (72, 102, 78), and dye the torso's hide at 0.85 instead of 0.72. No emerald. Not tried.
- [nit/still there] Fewer bright lights on her from behind
   EVIDENCE: The bright tenth from behind falls from 126 to 87 by moon and to 109 by lantern: the old green glitter on back and tendrils is gone. The brightest hundredth is level or higher (132 to 146 by moon). In /tmp/claude-0/s/094454384426/scratchpad/packs/mother_hydra_game.png both old and new are near silhouettes from there, and the outline is as clear as before.
   MEND: 
## father_dagon better: yes
Near, he is plainly better: every scale, plate, lip and fin is drawn, and both eyes are the same pale glass. At the distance of play the belly marks him sooner than before, and arms and claws read the same. Highlights are up (moon front, brightest 2 per cent 152 to 160), and I found no new fault.
- [none/gone] A butter-yellow belly on a slate body
   EVIDENCE: Belly, throat and lips are a pale, sickly grey with a breath of yellow, and all their own spots and folds are kept: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/fd_body.png (top row new, bottom row the generator's) and /tmp/claude-0/s/094454384426/scratchpad/packs/father_dagon_play.png. No smear, no flat dye.
   MEND: 
- [nit/still there] His hide is slate blue-grey, not the greyish-green of the pair
   EVIDENCE: Unlit slate, in the game a violet-blue grey on arms and brow: /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/fd_head.png and hd.png in the same folder. His sheet: 'one hide, one wetness, one palette family', the trunk 'greyish-green'. The tale says the colour of the Deep Ones, not of him, so it is no contradiction, and in the game the old one was grey too. The helper left it on purpose.
   MEND: If anything, a dye of the grey hide toward her sea-green at 0.25 to 0.3. He is good as he is.
{"notes": "All five packs are newer than the models in worn and than the textures, so I photographed nothing anew. Cthulhu (dressed 20:50) and Hastur (21:10) are older than wear.py, wear_paint.py and wear_skins.py (22:11), wear_lit.py (22:12) and wear_laid.py (22:18): both need dressing again whatever is decided here, and should be looked at once more afterwards.\n\nNo must is left on any of the five. In order of worth, what remains is: (1) Cthulhu's one flat green from ahead; (2) Ghatanothoa's pale foot in front and the missing plum; (3) Mother Hydra's hide leaning blue; (4) Hastur's tiers from behind.\n\nTwo of the helper's claims do not hold: that Cthulhu's 'olive moss stays olive' (it is green on shoulders and forearms), and that his light is level with the old one's (true only over three views together, not from the front).\n\nOnly the Cthulhu mend was tried, and only unlit: script /tmp/claude-0/s/094454384426/scratchpad/agents/w_a_look/cth_try.py, picture cth_try2.png in the same folder. The other mends are proposals I did not try. I measured colours and contrast on the 640x360 photographs. Poses differ a little between old and new, so read small differences loosely. I changed nothing in the repository or in worn, bare, packs and gal."}
# w_b
## rhan_tegoth better: yes
Near, he is plainly better: three living eyes, banded locks, wet black limbs with form on them, and the punctured pale hide. At the distance of play the eyes, the hide and the locks find him sooner than the old brown lump, and the limbs stand clear on the paving. The mend has made nothing worse.
- [nit/less] The limbs sink to black (was must)
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/rt_leg.png (his left foreleg: moon old | new, lantern old | new) and /tmp/claude-0/s/094454384426/scratchpad/packs/rhan_tegoth_game.png. The leg is now wet black with blue-white gleams on its folds, readable from ahead and from behind. In one box on that leg by moon, the share of nearly black pixels (light under 16) is 94 % before the mend, about 60 to 63 % now, and 41 % in the old game. The median light is 2, 13 and 21. By lantern the share is 27 % against the old 9 %. The lower half of that one leg is still darker than the old. The outline stands clear on the paving at play distance.
   MEND: Only if he looks too dark in his own hall: raise the floor in `_limb` a little (the `+ 0.07 * ramp(0.26, 0.06, p.L)` to about 0.10). I saw his hall's colours only in the helper's one picture laid on the arena, and there the limbs read.
- [none/gone] The spiral stripes of the locks are lost (was must)
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/rt_f.png: straw and black bands along the whole length of every lock by moon and by lantern, the ones beside the trunk too, more even than the old bands. Unlit: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/rt_uh_s.png.
   MEND: 
- [nit/less] Pale blue-grey claws on black limbs (was should)
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/rt_lc.png (unlit) and rt_leg.png in the same folder. The claws are dark slate and no longer look like mittens. They are still smoother and greyer than the blue-gleaming limb, with a clean edge at the wrist, which helps one find them in a fight.
   MEND: 
- [nit/less] The bare skin near white on his left side, blue on his right (was should)
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/rt_uh_s.png, second and third views: both sides are one dull grey. Between the gills on his left the neck is still a shade lighter, with a few white gleams. In the game's pictures no pale patch shows.
   MEND: 
- [nit/new] The limb's folds look like a marbled net rather than rings
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/rt_lc.png and rt_leg.png in the same folder: black with swirling blue-grey veins. It reads as wet wrinkled skin, belongs with the head, and is the generator's own relief, not a smear.
   MEND: 
- [nit/still there] A flat white triangle on the pupil of the top eye
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/rt_eye.png, lower row, old | new: the same hard white triangle in both, about 50 pixels from ahead and 2 to 6 at play. It is not lit of itself, so I take it for the sheen on one flat face of the eyeball. It is no fault of this work and was not in the faults file.
   MEND: If the shape is touched again: smooth normals on that eyeball, or a sheen that is not taken per face.
## bokrug::1 better: mixed
The body is mended and better than the old one from the side and from behind: green, sharper in its folds and warts, with bright yellow-green eyes and a finer fin. At the distance of play he stands out as well as before. But the face lost its bite, because the mend dyed the ivory teeth the colour of the hide over a black mouth, where the old one had white teeth in red gum. Put the teeth right and he is better without reserve.
- [none/gone] The woken god is blue-grey, not green (was must)
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/packs/bokrug--1_game.png and bokrug--1_play.png in the same folder. He is sea-green by lantern. By moon he is the old one's teal: on the hind leg from behind, hue 203 in both, and lighter than the old (66 against 42 in the green channel). Unlit, /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/bo_u_s.png, the hide keeps its folds, warts and darker back, so the dye did not flatten it. The tail alone is rather plain without the old painted blotches.
   MEND: 
- [none/gone] The black oval under the chin and the one pale strand of weed (was should)
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/bo_f.png against the state before, /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/bo_before.png: whole pale throat skin, and all the weed one dark olive.
   MEND: 
- [should/new] The teeth have been dyed green with the hide
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/bo_t_s.png: in the generator's picture (third row) the teeth are bone-cream, about (83,78,58); after the mend (fourth row, and worn in the first) they are mint green, about (60,95,72), the hide's own colour. In the game, /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/bo_teeth.png: by moon the old teeth stand white, while the new ones are teal lumps that melt into the lip, near and at play. By lantern they are mint where the old were ivory. Before this mend they were ivory in the game too (bo_before.png in the same folder). Both the judge and the sceptic had asked that the teeth be left alone, and the mend's own comment says they are.
   MEND: In mends/bokrug.py `_hide`, widen the `tooth` mask, whose limits (L above 0.55 to 0.65, strength above 0.022 to 0.034) miss the shaded upper teeth: about L from 0.40, strength from 0.010, held to the mouth by place (z above about 0.60, just under the upper lip). Then lighten the teeth about 1.3 with a breath of ivory.
- [nit/new] The open mouth is a plain black hole; the old one's red gum over the teeth is gone
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/bo_teeth.png, all four rows: old, a red band above and below the teeth; new, black, with a red speck at the corner of the jaw. The generator's picture has no such gum, so this comes from wearing the original, not from the mend. With the green teeth it leaves the face with less to see than the old one, and the jaws are what he strikes with.
   MEND: When the teeth are done, a narrow raw red along the root of the upper teeth and inside the lip, taken from the mouth's own red (134,58,52), would bring the mouth back at play distance.
- [nit/new] Throat, belly and toes look mauve-grey by moon
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/bo_f.png, upper right, and bo_b.png in the same folder (toes and flank): taupe to lilac where the old throat was a cold yellow-green. By lantern it is a good pale cream.
   MEND: PALE a little greener, for instance (142,152,112), and the same for the feet's undersides.
## bokrug better: yes
The idol is the same sea-green stone as the old one, a little finer in its grain, level in brightness by moon and by lantern, with blank eyes (/tmp/claude-0/s/094454384426/scratchpad/packs/bokrug_game.png, photographed after the last dressing). Nothing of the god's mend shows on it.
## yeb better: yes
Near, she is far better than the old electric-blue one: black wet plates with silver lights round a real wound with an eye in it. At the distance of play the cleft is again the first thing one sees, and the limbs end in light points. The mend has brought no new fault.
- [none/gone] The red cleft nearly lost (was must)
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/yb_f.png (moon above, lantern below, old | new) and /tmp/claude-0/s/094454384426/scratchpad/packs/yeb_play.png. An ember-red opening with veins, a wet eye and a thin warm rim on both plates is found at once at play distance. It is narrower than the old painted stripe but no darker. Unlit, /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/yb_all.png: the flesh keeps its folds and gleams and the rim is soft. I see no smear and no neon.
   MEND: 
- [none/gone] The tips of the limbs black instead of horn (was should)
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/packs/yeb_play.png: pale points at the ends of the limbs on the floor in both lights, as in the old game. Unlit, the lowest rows of /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/yb_all.png: horn talons with a soft passage into the black limb.
   MEND: 
## yig better: yes
Near, he is much better: burning eyes, olive and rust scales, and one unbroken ladder of ivory and gold plates down the front. At the distance of play the pale belly, the arms and the outline are found as easily as before. He is slightly darker than the old by moon (from ahead the bright tenth is 101 against 108), which nobody would miss.
- [none/gone] The waist: torn edge, gold streaks and a dark notch where the torso meets the coil (was should)
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/yg_f.png: by moon and by lantern whole chevron plates run from the throat into the coil with scaled dark flanks. The old model's crumpled waist beside it is plainly worse. Unlit: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/yg_w_s.png.
   MEND: 
- [nit/new] A thin level line with a few dark splinters across the belly at about 2.2 m
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/yg_w_s.png, first and second views, and the same line seen from his left in yg_s_s.png in the same folder. In the game (yg_f.png) it is a speck or two on one plate that one must look for.
   MEND: The helper lays it to the shared wear.py (`CodeMade` tells the painter the corners of the whole triangle, not of the cut piece). I did not check that cause. If wear.py is mended, dress him again.
- [nit/still there] Straight ruled streaks low on both flanks, just above the coil, and one small cream shard on his left side
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/yg_s_s.png: dark comb-like lines between trunk and coil at 90, 120 and -90 degrees. Similar smears stand there in the old model. They are dark, behind the hands, and not seen in any picture of the game.
   MEND: 
## nug better: yes
Near, he is better than the old chalky one: flesh pink, rose feelers, bone horns, and a real gullet. At play the maw reads as a dark red throat between pale lips and the striking arms are as clear as before. The mend touched only the lining and brought no new fault.
- [nit/less] The inside of the maw nearly black instead of red (judge: should; sceptic: nit)
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/ng_all.png: the lining is now a deep blood red with its folds, teeth and wet tongue kept, no flat dye. In /tmp/claude-0/s/094454384426/scratchpad/packs/nug_play.png the red tongue and throat are seen in both lights. From straight ahead by moon the two slits are still darker than the old flat red sheet, which spilled over the lip.
   MEND: 
- [nit/still there] The two eyestalks end in flat black discs from ahead
   EVIDENCE: /tmp/claude-0/s/094454384426/scratchpad/packs/nug_game.png, from ahead: the same in the old and the new model. It lies in the shape, not in this work.
   MEND: 
{"notes": "All packs in packs/ are newer than the models in worn/ and the pictures in public/creatures/textures, so I photographed nothing anew.\n\nOf the faults that a sceptic held as must or should, none is left at that weight. The most that remains of any is a nit.\n\nOne new fault is worth a round: mends/bokrug.py dyes Bokrug's teeth green (should). The helper's account does not mention it, and the mend's own comment says the teeth stay as they are. It names only the lost red gum. It is the reason I put bokrug::1 at \"mixed\" instead of \"yes\".\n\nWhat I could not judge:\n- Rhan-Tegoth in his real hall. I saw only the helper's single picture with the hall's colours laid on the arena, /tmp/claude-0/s/094454384426/scratchpad/agents/w_b_look/rt_hall.png, a smaller copy of the helper's /tmp/claude-0/s/094454384426/scratchpad/agents/w_b/rhan_hall_and_before.png. There the limbs read, but their median light is 21 against the old 32, and the hall's own `dark: 0.88` is missing from it. One photograph in the true hall before release would settle it.\n- Motion. I looked at stills only.\n\nThe numbers I give for his leg come from one small box on the picture (640x360), so take them as a measure of direction, not as exact values. The figure for the state before the mend comes from the helper's picture, scaled down."}
# w_d
{}
