# The people's models and pictures: sources

The investigator's body and the fourteen townspeople's were generated with Tripo AI (Tripo Studio, text to model, model version
v3.5-20261108) on the author's account from this repository's own prompts, on 2026-12-15 (docs/FIGURE_MODELS.md, "Production"; the
prompts, the settings and every try: `tools/people/sources.json`). Their meshes were then closed, simplified, given a skeleton, hands
and clips in this repository. Tripo supplied no skeleton and no clip, and no model, part or motion of another's work is in them. What
they hold and carry is built by the game's own code.

**Their pictures** (`textures/`), since 2026-12-28, are the very ones the Studio made with the bodies, 2048 × 2048, not baked and not
painted over. Eleven are the downloaded bytes; Nathaniel Wingate Peaslee's, Kuranes's, Randolph Carter's and the investigator's are
mended (`tools/people/mend.py`): the weave of Nathaniel's coat, which ran out in pale smears on its back and sides, is
drawn on (10.7 % of the picture); a fold of Kuranes's robe drawn black is closed (0.3 %); Carter's hair, drawn plum, is near-black brown
(the tint alone), a white glare drawn on his temples is his own skin, and his waistcoat, drawn mauve, is grey (the tint alone; 3.1 % in all); the investigator's coat and hat, lit navy from his left and grey elsewhere, are one
grey cloth and one brown felt, as light as the game has always had them (the generator drew the coat a quarter darker) and with their folds drawn harder, and the pale and dark blots of the coat are calmed under its weave and its folds; his boots and belt, brown
in front and grey behind, are one brown leather; his buttons, his buckle and its keeper, drawn as dull as the cloth, are brass; his scarf
is the deeper red he has always worn; and what the picture had lost of him as the game has always had him is back: khaki trousers
(they had come as grey as the coat), pale laces, brown hair (it had come fox-red), a dark band to his hat, a face with its light and shadow drawn
harder and of one colour on both sides, and the mud of the road on hem, trousers and boots (93.6 % in all). `nathaniel_laid.jpg`, `carter_laid.jpg` and `investigator_laid.jpg` hold the same colours once more for the hundredth or two of those
three bodies that wears them wrongly in the generator's own layout. What the generator did not make of the investigator (gloves, linings, strap, satchel, holster, brass and iron) is painted by
`tools/player/body/surface.py`, from the colours of that same picture.

| files | who | Tripo task | Tripo model |
|---|---|---|---|
| `investigator.s7m`, `textures/investigator.jpg`, `textures/investigator_laid.jpg` | the investigator (the companion of a game for two wears the same body, in other colours) | 01a26b45-e255-7d02-88a7-6fa0e26fa957 | 01a26b47-0963-70ab-9435-ed550631508c |
| `peaslee.s7m`, `textures/peaslee.jpg` | Wingate Peaslee | 01a26b51-7ee1-7a53-9691-ae44d166f624 | 01a26b52-632a-7d3c-99ba-275bfd4535d9 |
| `gilman.s7m`, `textures/gilman.jpg` | Walter Gilman | 01a26b4e-77de-797e-ac7a-a9776ad18e07 | 01a26b4f-78f7-7e7f-b4a8-1c64e88a222e |
| `morgan.s7m`, `textures/morgan.jpg` | Dr. Francis Morgan (and the Trader by the Lamps) | 01a26b52-ac1a-79cf-8792-23f448d89f0f | 01a26b53-93cd-7016-913e-acb574703d6c |
| `kuranes.s7m`, `textures/kuranes.jpg` | Kuranes | 01a26b55-2baa-73e1-83be-2397708264ce | 01a26b56-10eb-7e6b-97ac-ab957c870f72 |
| `zadok.s7m`, `textures/zadok.jpg` | Zadok Allen | 01a26b54-fa0c-7ace-9f98-ea45521e50fd | 01a26b56-0e37-71d6-ba81-d07ad8275a13 |
| `wilmarth.s7m`, `textures/wilmarth.jpg` | Albert Wilmarth | 01a26b56-e8ad-70e7-9403-843bf77a3125 | 01a26b57-ca68-7911-a169-6ceb71906355 |
| `willett.s7m`, `textures/willett.jpg` | Marinus Willett | 01a26b58-155b-7a03-8366-3c072ae4adf1 | 01a26b59-0b25-71f8-bc4c-5314dbd20136 |
| `curtis.s7m`, `textures/curtis.jpg` | Curtis Whateley | 01a26b55-ba3c-7dc9-8036-4db8fd177af1 | 01a26b56-9996-7a31-9495-341ec87a8ef1 |
| `dyer.s7m`, `textures/dyer.jpg` | William Dyer | 01a26b57-bbb2-7688-aa62-eeac7387bf69 | 01a26b58-9eab-7ef6-9fff-13a8e6293695 |
| `nathaniel.s7m`, `textures/nathaniel.jpg`, `textures/nathaniel_laid.jpg` | Nathaniel Wingate Peaslee | 01a26b53-e38a-78e4-93d4-e2d893ccc845 | 01a26b54-ce4b-7e21-9498-fbc4fa5abb9a |
| `zamacona.s7m`, `textures/zamacona.jpg` | Pánfilo de Zamacona | 01a26b56-8a2d-7000-8676-8b1e49c1ce26 | 01a26b57-65c2-7779-9e5a-f7928647a698 |
| `johansen.s7m`, `textures/johansen.jpg` | Gustaf Johansen | 01a26b50-d55e-7304-88db-4e066fc15245 | 01a26b51-e3af-77d7-a4e6-6d1900a43576 |
| `akeley.s7m`, `textures/akeley.jpg` | Henry Wentworth Akeley | 01a26b54-3634-7072-8455-df89a6c0bfb4 | 01a26b55-4e7b-7451-abeb-52616d3c9bdc |
| `carter.s7m`, `textures/carter.jpg`, `textures/carter_laid.jpg` | Randolph Carter | 01a26b58-fc7e-78c4-838c-7e209d9401cb | 01a26b59-f478-789f-9b22-12a389542a6e |
