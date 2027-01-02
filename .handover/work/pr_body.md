**Work in progress: please don't merge yet.** Pushed early so nothing is lost; the models themselves follow in the next commits.

The author asked (2026-12-27): "Please apply the original Tripo textures to all in-game enemies without baking them. Instead, apply minor optimizations only where necessary, as the in-game retro filter will handle the remaining stylistic processing. Also improve the player characters' and NPC textures as well."

**In this branch so far**
- `tools/creatures/wear.py` lays a creature's shipped model on its original's own unwrap. Its shape, bones, clips and hurt shapes stay as they are; only where its triangles lie on the picture changes, so the generator's own picture is worn texel for texel.
- `src/render/models/modelSheet.ts` puts a model's pictures together as it is first seen, with a small stand-in page until they are in.
- The Elder Thing's body, laid anew from the best parts of its two originals.

**Still to come**
- The enemies' models and their pictures.
- The investigator, the companion and the townspeople.
- Measurements of load, memory and frame cost.
- Docs, credits and tests.

**Checked so far**: both typechecks, and the tests nearest to the change (669 of them) after merging `main`. No model wears its picture in this branch yet, so the game looks as it did.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01CEft6Wh2sZMJs8cN9nrvoX
