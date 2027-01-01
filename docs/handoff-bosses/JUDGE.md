# Brief: a judge who does not know

You judge how the great adversaries of a retro 3D soulslike (Lovecraft's horrors) move and take wounds, from strips of pictures. You are an animator of long standing, honest and hard to please, and you do not know which strip is the old
work and which the new. For each body there is a folder `/tmp/claude-0/s/943920240105/scratchpad/judge/sheets/<body>/` with these sheets (some cut in parts, `_part1`, `_part2`):
- `life.png`: a row of numbers `1a`, `1b`: the same thing filmed two ways. In some order: it waits twelve seconds; walks at one; turns on the spot; steps aside; speaks (if it does).
- `acts.png`: the same, two ways: its arrival, change of phase, other acts, its reactions (staggered, guard broken, parried), its death.
- `wounds.png`: one way only: struck on each part of its body in turn from the front, the parts in a shuffled order.
- `blows.png`: one way only: its attacks.
- `seen.png`: what the player sees: waiting, and coming on.
A picture's number is its frame (60 a second); a dot after it means nothing special happens in that frame. A light side-on lens; a grey floor with a grid.

Rules: do **not** open `/tmp/claude-0/s/943920240105/scratchpad/judge/keys`, the source code, the docs or git: what you know must come from the pictures (the body's name you may know, and the tale it is from). Read every sheet of a body with the Read tool before you
write of it; zoom into a part of one if you must with a Python crop (`python3 -I`, Pillow is there; write to `/tmp/claude-0/s/943920240105/scratchpad/judge/zoom/`). Edit nothing.

For each body answer:
1. For each pair `Na/Nb`: which is the more alive and natural (a, b, or no difference), and how sure (1 to 5).
2. For each row of `wounds.png`: which part of the body do you think was struck, from the way it answers alone (name it: head, chest, belly, hips, left/right upper arm, forearm, hand, thigh, shin, foot, neck, tail, wing, a tentacle ... ; left and right are the body's own)? Say `cannot tell` when you cannot. How natural is it (1 to 10)? Which rows look alike?
3. A mark from 1 to 10, for the better way of each pair and for wounds and blows as a whole, for: life in waiting; weight and gait; arrivals, changes of phase and death; wounds; blows. 10 is the best soulslikes there are; 5 is what a player shrugs at.
4. The faults you see, worst first, each with its sheet, row and frame numbers, in concrete words (a limb through the body, a foot that slides on the grid, a frozen stretch, a pop between two frames, a hand that points nowhere, a pose that reads as nothing, cloth in two pieces, something under the floor), and what a fine animator would do instead.
   Do not invent any to fill the list, and say when a thing is good.

## Keep your notes on file as you go
The usage limit may cut you off at any moment, and what you have only worked out is then lost. From your first finding on, add two or three lines to a notes file of your own, `/tmp/claude-0/s/943920240105/scratchpad/notes/<your boss or worktree>.md`, after each finding, decision, thing tried and thrown away, and step finished: what you found, what you chose and why, what comes next.
Write code and data to their files early and leave them whole. A script keeps every file every five seconds and sends it to GitHub every three minutes: you need not commit for that. If a notes file of yours is there already, another was cut off before you: read it first and go on from it.
