# The plan kit: a place drawn as data, checked, walked, and written into its book

Use this and no tool of your own: the hands that build read the data it leaves (`$S/plans/<id>.json`), so a plan drawn in it is never copied by hand.

In a folder of your own (`$S/work/<your group>/`) two files for each place:

**`<id>.py`**, the plan. All places are (x, z) in the plan's frame (x east, z south, y up; the entrance's doorway is (0, 0, 0)).
```python
from plan import *
ch = [
 Ch('nave', 'hall', (-20, 0, 0), ('rect', 12, 30), 14, ('groin', 4), turn=270, decks=[
   named(floor(rect(-6, -3, -10, 3), 1.2, 'solid'), 'the dais'),        # floor(polygon or list of corners, y, 'solid' | 'open', holes=[...])
   flight((-12, 0), (-15, 0), 0, 1.2, 3),                              # from, to, y0, y1, broad; ramp=True for a ramp; under='open' for a stair one walks beneath
   ring(2.2, 6), spiral((-30, 4), .3, 1.9, 0, 6, 90, 540),             # gallery (deep, y); spiral about, r0, r1, y0, y1, bearing it begins at (0 north, clockwise), degrees it sweeps
   ladder((-8, 5), 0, 6), lift((-33, 0), 1.6, (0, 6, 14)) ],
   pits=[pit(rect(-24, -2, -27, 2), 'the shaft')]),
 Ch('cave', 'cave', (-60, -8, 5), ('cave', [(-50, 0), ...corners in the plan's frame...]), 6, ('cave', 3)),   # 'poly' and 'cave' take their corners in the plan's frame
]
ways = [Way('nave', None, (0, 0), 0, 3.2, 4, 'pointed', note='the west door'),   # from, to (None: the open air), at, sill, broad, high, head, kind= open shortcut drop window balcony, leaf=, side= the chamber a shortcut is opened from
        ...]
P = Plan('<id>', ch, ways, limits=(x0, z0, x1, z1), keep=[('the road sign', x, z, 8)])
RING = dict(chamber='nave', x=-20, z=0, r=12)                                      # the fight's floor, where there is one
FOES   = [('nave', 'ghoul', -14, 3, 0, 'what it is doing there'), ...]             # chamber, id in roster.ts, x, z, y, words
FINDS  = [('nave', 'an Echo casket', -31, 5, 0, 'where'), ...]
THINGS = [('nave', 'altar_stone_a', -33, 0, 1.2, 'how it lies'), ...]              # every thing of the needs list, at least once, where it stands
if __name__ == '__main__': report(P, targets=('nave', 'cave'))
```
Shapes: `('rect', broad, long[, corners cut])`, `('round', r)`, `('oval', broad, long)`, `('ngon', n, r)`, `('apse', broad, long)`, `('poly', corners)`, `('cave', corners)`; `turn` turns them clockwise. Roofs: `flat beams truss barrel groin dome corbel slabs cave slant night sky`, with their rise.
`python3 -I` is not needed here; run it as `PYTHONPATH=$S/bin/plankit python3 <id>.py`: it says every fault (volumes that meet, slopes, sills that meet no floor, ways through a third chamber, what cannot be reached) and how far each chamber is on foot.

**`<id>.md`**, the book's template. Write the book as the guide says and let the data fill in the numbers: `[[m:nave]]` the measures and decks of a chamber, `[[f:nave]]` its foes, `[[i:nave]]` its finds, `[[t:nave]]` its things, `[[ways]]` the table, `[[draw:-1:7:2]]` a plan of all between two heights at 2 m a letter,
`[[section:nave,cave:x:1.5:1.5]]` a section, `[[key]]`, `[[nch]]`, `[[nfoes]]`, `[[walk:nave]]` metres on foot.

`python3 $S/bin/plankit/book.py <id> <the tales' text files...>` fills it, writes `$S/wt/design/docs/places/<id>.md` and `$S/plans/<id>.json`, and checks: every quotation in section 1 against the tales' own text, every foe and thing on a floor and clear of walls, no more foes than the rule allows, every id in the roster, every needed thing
in the library or in your own list (`$S/assets/needs/<id>.json`), and the length of the prompts. Mend until it says no FAULT that you cannot justify in the book.
