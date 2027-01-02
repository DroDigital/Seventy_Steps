# The films' people: sources

Ten of the game's own people, as the films have them (docs/DECISIONS.md, 2027-01-02, "The pictures they were made with"). Their bodies and the
pictures they wear were generated with Tripo AI (Tripo Studio, text to model, model version v3.5-20261108) on the author's account from this
repository's own prompts, on 2026-12-15 (`tools/people/sources.json`). Their meshes were then closed, simplified, and given a skeleton and hands in
this repository; no model, part or motion of another's work is in them.

- `<who>.s7m`: the body, the world's own as it was on 2027-01-02: the cloth of the films was cut from it (`public/film/laid`).
- `<who>.tones.bin` and `<who>.jpg`: the picture Tripo Studio made with that body, 2048 × 2048, laid on the page the body has
  (`tools/film/originals.py`): the one is that page, the other what the picture has besides. Healed with the picture's own skin from beside it: single
  faces that read their colour from elsewhere in the picture, and Walter Gilman's cheek, drawn bloody. Of the investigator's own picture only what
  is fine in skin and hair is taken; the rest of him is the page the game has always had, made finer with Real-ESRGAN (BSD 3-Clause, © 2021
  Xintao Wang; `tools/film/people.py`; nothing of it ships).

| files | who | Tripo task | Tripo model |
|---|---|---|---|
| `investigator.*` | the investigator, and the tall man in his likeness | 01a26b45-e255-7d02-88a7-6fa0e26fa957 | 01a26b47-0963-70ab-9435-ed550631508c |
| `peaslee.*` | Wingate Peaslee | 01a26b51-7ee1-7a53-9691-ae44d166f624 | 01a26b52-632a-7d3c-99ba-275bfd4535d9 |
| `willett.*` | Marinus Willett, and Dr. Armitage | 01a26b58-155b-7a03-8366-3c072ae4adf1 | 01a26b59-0b25-71f8-bc4c-5314dbd20136 |
| `gilman.*` | Walter Gilman, and a sleeper | 01a26b4e-77de-797e-ac7a-a9776ad18e07 | 01a26b4f-78f7-7e7f-b4a8-1c64e88a222e |
| `carter.*` | Randolph Carter, and sleepers | 01a26b58-fc7e-78c4-838c-7e209d9401cb | 01a26b59-f478-789f-9b22-12a389542a6e |
| `curtis.*` | Curtis Whateley, and a student | 01a26b55-ba3c-7dc9-8036-4db8fd177af1 | 01a26b56-9996-7a31-9495-341ec87a8ef1 |
| `dyer.*` | William Dyer, and a student | 01a26b57-bbb2-7688-aa62-eeac7387bf69 | 01a26b58-9eab-7ef6-9fff-13a8e6293695 |
| `morgan.*` | Dr. Francis Morgan, and a student | 01a26b52-ac1a-79cf-8792-23f448d89f0f | 01a26b53-93cd-7016-913e-acb574703d6c |
| `wilmarth.*` | Albert Wilmarth, and sleepers | 01a26b56-e8ad-70e7-9403-843bf77a3125 | 01a26b57-ca68-7911-a169-6ceb71906355 |
| `zamacona.*` | Pánfilo de Zamacona, and sleepers | 01a26b56-8a2d-7000-8676-8b1e49c1ce26 | 01a26b57-65c2-7779-9e5a-f7928647a698 |
