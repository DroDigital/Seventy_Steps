# Progress: the mason's, carpenter's and smith's kit (`src/render/chambers/kit/`)

Begun 2026-12-31. Branch `wip/kit`, dev server on 5182. **Paused 2027-01-02, 00:26 UTC; nothing of it runs.** S = the coordinator's scratchpad.

## Done
- [x] References; mesh, profiles, sweep; openings, windows, leaves; vaults and roofs over; piers; stairs; rails; timber; outside; not men's work; ruin; studio and tool.
- [x] Tests: 408 of 408 in `tests/chambersKit.test.ts` and `npx tsc --noEmit` clean; since that run only comments in timber, trusses and vaults have changed.
- [x] Last stretch: the ramp (`rampBody` in `stairs.ts`: kerb, carved beam, ribs beneath; `kerb`, `thick`, `band`, `rampLine`); a `stepped` pier, which `arcade` cuts to its orders; the Great Race's blocks (`cyclopean`, `beds: 'arched'`); `cell` on `band`, for bending; `fallen` (was `holes2`) on `pitched`; unused options out.

## Half done
- Pictures: round r9 (S/kitwork/r9) was looked at: ramp, arches, cave, gateway are right. Round r10 was cut off: `fivehall racehall fitted`. Look whether racehall's arches still read with `voussoir: 0.56` and what it costs now (269,318 triangles before), and whether the sheer joints (0.02 wide) still break into dashes.
- Mended but not seen again: `oldhouse` (clapboards), `nave` (its aisles' ends closed), `squinches`.
- Stray light, by a scratch script (S/kitwork/t/light.ts), not in the tests and not mended: 4 rays at a `broken` head, 5 at the upper corners of a `wrongPortal` in a `cyclopean` gate.

## Next, in this order
1. r10: `npm run dev -- --port 5182`, then `S/bin/ks.sh r10 --bright 0.16 --sheet 3 fivehall racehall fitted`; mend, commit.
2. `npm run check:shell` (never run yet), the tests once more, commit.
3. `docs/CHAMBERS_KIT.md` (not begun): by group each function, its signature, frame, slots, choices, triangles (`kit-costs.txt` beside this); worked examples from the scenes nave, towerstair, towerdoor, garret, cavern, gateway (`tools/kit/scenes*.ts`); the traps below. A line in `docs/MAP.md`; the studio's command (top of `tools/kit_studio.mjs`) in `docs/TOOLS.md`.
4. Six best pictures, named, into S/shots/kit/ (empty): nave, cyclopean front, ruin near, fivehall in, racehall along, gateway front. Then the hand-over (done, notDone, tests, forNext in 600 words, files, pictures). A bay of nave with its aisles is about 87,000 triangles.

## Traps, written nowhere else
- In a wall: x along it, y up, z out, face z = 0. Cut its front with `front`; its back with `back` mirrored in x, laid at z = -thick, yaw pi. Door holes go 0.5 m under the sill, so walls begin at y0 -0.3.
- Under a vault a wall takes `vaultHead`'s y1 and kinks, under a gable `gableHead`'s. `arcade` draws both faces of its wall from `spring` to `top`; what is over that is yours. `pitched` leaves the gables to the walls unless `gables`.
- `askew`, `settled`, `wind` come before the parts are laid, `weather` last and once over the whole room. To `wind`, cells and track points must be as fine as the tower's sides; a bend may not mirror.
- `cave` needs a metre to spare round it, draws no floor, and is open where a passage reaches its box; `onepiece` draws no floor. Battlements end in half merlons. `joint: 0` or `close: false` for what is far.
