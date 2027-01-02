S='/tmp/claude-0/s/094454384426/scratchpad/'; R='/home/user/Seventy_Steps/'
def fix(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path.split('/')[-1],n,a[:90]); continue
        s=s.replace(a,b)
    open(path,'w').write(s)
fix(S+'decisions_draft.md',[
 ("and wore a page of 256 or 512 made from it: 60 to 100 texels to the metre, in a palette","and wore a page made from it, of 256 (most ordinary enemies) or 1,024 (most horrors; 2,048 for Cthulhu, Azathoth and Shub-Niggurath alone): 60 to 100 texels to the metre on an ordinary enemy of about a man's size, in a palette"),
 ("and the file the game loads is the generator's, to the byte (or, where nobody could ever see all of it, the same picture at a lesser side)","and the picture the game loads is the generator's own at its full size: to the byte where nothing in it had to be mended, else with the mends told below (or, where nobody could ever see all of it, the same picture at a lesser side)"),
 ("170 of the 219 originals the creatures wear are touched so.","159 of the 219 originals the creatures wear are touched so, and eleven second pictures are made out of seven of them."),
 ("**Seven originals had been brought in facing the wrong way**","**Eleven originals had been brought in facing the wrong way**"),
 ("a quarter of the old vivid light in the highlights (`PICTURE_LIGHT`: 1.1 and 0.24), a soft shoulder from .66","a quarter more light in the highlights, where the old pages had 28 % (`PICTURE_LIGHT`: 1.1 and 0.24; before 1.22 and 0.28), a soft shoulder from .66"),
 ("and the few triangles that no cut could put right (a few in a hundred) are laid whole","and the triangles that no cut could put right (a few hundredths of the surface on most bodies, but a fifth of a cat, three tenths of the wamp and a third of the Ancient One; together with the pieces laid many times on one body, more than half of some horrors) are laid whole"),
 ("It had: two generations, of which the shipped body used the second alone.","It had: two generations, and the shipped body was neither: it was modelled in code and borrowed the second one's hide as a pattern."),
 ("Made alike: its two eyes, one of which was milky;","Made alike: its two eyes, one of which was pale and one black (both are the pale one now);"),
 ("Ninety forms were put before judges so (the others I looked at myself): eighty-eight were found better","In the first rounds more than twenty forms came back “mixed”, and one (Bokrug awake) no better than before, and they were mended for it. Ninety forms were put before judges so (the others I looked at myself): at the last judging eighty-eight were found better"),
 ("from ahead, from the side, from behind and at the distance of play","from ahead, from behind at an angle, from straight behind and at the distance of play"),
 ("the gyaa-yothn's feet are hooves in the white of its legs","the gyaa-yothn's feet are wide pads in the white of its legs, where the picture had painted cloven hooves"),
 ("the degenerate Martense has brown eyes","the degenerate Martense has one brown eye beside its blue one, as the tale has it (the brown had come amber)"),
 ("the priest of Dagon's filmed eyes shine where his eyes are and not on his brow","the priest of Dagon's eyes, dark and wet and no longer filmed, shine where they are, and the white fleck the old painter's light had left on his brow is gone"),
 ("each of his hands is of an age of its own","his ten hands are in four shades of the one brown skin, a young one's and an old man's among them, no two side by side alike"),
 ("Keziah's knife and bowl are iron and no longer flesh","Keziah's knife is steel on a wooden haft and her bowl pale metal, and no longer flesh"),
 ("On that same translated build the menu now opens after 133 seconds and the longest stretch in one piece behind it is 95 seconds where it was 406","On that same translated build the menu opens after 133 seconds (139 before), and the longest stretch in one piece behind it is 82 seconds where it was 406 (the longest of all, 95 seconds, now lies before the menu)"),
 ("a picture that needed longer than twenty seconds in all was given up and begun again, for ever: it is given up now","a picture that needed longer than twenty seconds in all was given up and asked for again, six times in all, and then not had: the body kept its small page. It is given up now"),
 ("**Two shadows that tore.**","**Three shadows that tore** (within this work: no game that was played had them)."),
 ("(a baked page took 1.4 and 23)","(a baked page took 5.6 and 23)"),
])
fix(S+'pr_body.md',[
 ("(a blue Cthulhu, a two-eyed horror of Martin's Beach)","(a grey Cthulhu, a two-eyed horror of Martin's Beach)"),
 ("60–100 texels to the metre before, 350–1,100 on most bodies now.","60–100 texels to the metre on an ordinary enemy before (22 to 355 over all of them), 350–1,100 on most bodies now."),
 ("but for three bodies built anew from their own Tripo parts: the Elder Thing (the better parts of its *two* generations), the Gnoph-keh and the thing in Curwen's pit.","but for two bodies built anew from their own Tripo parts, the Elder Thing (the better parts of its *two* generations) and the Gnoph-keh, and the third limb of the thing in Curwen's pit."),
 ("by moon and by lantern, from ahead, aside, behind and at the distance of play","by moon and by lantern, from ahead, from behind at an angle, from straight behind and at the distance of play"),
 ("(a baked page: 1.4 and 23)","(a baked page: 5.6 and 23)"),
])
fix(R+'CHANGELOG.md',[
 ("- **What a creature holds looks like what it is.** The jar of the mummy, the swords of K'n-yan and of Simon Orne, the stone of the crawling reptile and the moon-beasts' flute wore the skin of the hand that held them.\n",""),
 ("- **No more white specks and torn shadows.** A white triangle stood in Rhan-Tegoth's third eye and white specks on Tsathoggua's flanks; the shadows of Cthulhu, Yig and the Elder Thing tore as they moved. All of it is gone.","- **No more white specks.** A white triangle stood in Rhan-Tegoth's third eye and white specks on Tsathoggua's flanks. They are gone."),
 ("- **The menu answers at once on slow machines.** On some Macs the title could stand for minutes without taking a key while the world was made ready behind it.","- **The menu answers much sooner on slow machines.** On some Macs the title could stand for minutes without taking a key while the world was made ready behind it. That is done in smaller pieces now, and your keys are heard between them."),
 ("- **The thing in Curwen's pit has eyes again**, staring and bloodshot over its mouth,","- **The thing in Curwen's pit has its own eyes**, staring and bloodshot over its mouth, where three small painted ones were set about its hide,"),
])
fix(R+'docs/CREATURE_MODELS.md',[
 ("| One body's picture on the graphics card, in the middle and at most | 1.4 and 23 MB |","| One body's picture on the graphics card, in the middle and at most | 5.6 and 23 MB |"),
 ("onto one page of 256 to 1,024 texels, the picture was sampled onto that page, repainted in part by code, and brought to 255 colours.","onto one page of 128 to 2,048 texels (256 or 1,024 for most), the picture was sampled onto that page, repainted in part by code, and brought to 112 to 224 colours."),
 ("| Pictures beside them | none | 299 files, 206 MB |","| Pictures beside them | none | 300 files, 207 MB |"),
 ("| Points in a shadow map with every creature in it once | 1,993,326 | 1,013,859 |","| Points the creatures' shadows are made of, all three levels of every body together | 1,881,951 | 1,014,185 |"),
 ("170 of the 219 originals are touched so; the others are","159 of the 219 originals are touched so, and eleven more pictures are one of them taken once more in another colour (`COPIES`); the others are"),
 ("Painted in are only a few eyes the generator left blank or smeared (`eye`: Simon Orne's, Edward Hutchinson's)","Painted in are only a few eyes the generator left blank, smeared or as dark hollows (with `eye`: Simon Orne's, Edward Hutchinson's, the triton's; by their own mends: the Cthulhu cultist's, the Great One's, the Gnorri's)"),
 ("painted by the creature's own painter at four times the old grain, brought to the colours of what they join","painted by the creature's own painter at up to four times the old grain (on a page of 2,048 at the most: twice for a body whose page was 1,024), brought to the colours of what they join"),
 ("Bokrug's idol and Bokrug awake, Hypnos's hair gone white. Each is a picture","Bokrug's idol and Bokrug awake, Hypnos's hair gone white, 'Umr at-Tawil's gaze. Each is a picture"),
 ("that fails is asked for again, six times, and the body keeps its small page meanwhile","that fails is asked for again, up to six times in all, and the body keeps its small page meanwhile"),
])
fix(R+'docs/FIGURE_MODELS.md',[
 ("bodies total 11.0 MB with 13.1 MB of pictures","bodies total 10.9 MB with 13.3 MB of pictures"),
 ("from 7,196 to about 12,000 or 14,000 triangles near, for the seams","from 7,196 to between 11,500 and 13,900 triangles near (Zadok to 16,142, Peaslee from 5,346 to 9,716), for the seams"),
 ("| Colours | 255 to a body | the photograph’s own |","| Colours | 192 to a townsperson, 256 to the investigator | the photograph’s own |"),
])
