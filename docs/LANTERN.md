# The lantern: its body, its flame, its light, and what it burns (2026-12-28)

Asked, over one afternoon:

> "The lantern's combustion is now more dynamic and realistic. Players can acquire various oils to fuel the lantern, providing temporary buffs
> within its radius. These effects include friendly health regeneration, minor damage-over-time burns to enemies, and deterrence of specific foes
> that only approach when the light is extinguished, among other enhancements."
>
> "Make the lantern look as good as possible overall in every way"
>
> "the lantern light as well of course"
>
> "While you're at it dramatically improve the model of the lantern."
>
> "you can websource a fitting one that is is touched up in code perfectly for both implementation, color, shading, lighting, reflections,
> decorations, and subtle lovecraftian accents, etc."

The first line reads like a changelog, but none of it was in the game: it is the request. This is the plan it was built to, and what is there now.

## What was wrong

Photographed on 2026-12-28 with `tools/lantern_shots.mjs`, before anything was changed:

- **The body** was a brown cage of flat rails and crossed wires, made in code in round 81. It had no glass, no burner, no wick and no oil: a flame
  hung in the middle of nothing.
- **The flame** was one drawn teardrop, swayed by a sine. Eight frames of it at rest were nearly the same picture. It stood as upright at a sprint
  as at rest, and in a gale the wind bent it out through the lantern's own roof, for the wind treated it as if it stood in the open.
- **The light** flickered by three other sines, its halo by a fourth, and none of them knew of the flame. It fell from a point beside the
  investigator, not from where the lantern swings. On the ground it was hardly warm: grey-green in Arkham, white and bluish on snow, next to
  nothing on the Dreamlands' cobbles or the Witch House's carpet. A lamp's light is 1900 K; what fell here was nearer to daylight.
- **What it burns** did not matter. Lamp oil was a thing to throw.

## The one idea

*One fire drives everything.* There is a simulation of the gas that burns above the wick (`src/render/lanternFire.ts`). The flame that is drawn is
that gas. The light's strength is how much of it burns, its place is the middle of it, and the halo, the glow on the brass, the smoke, the soot, the
steam of the rain on the hood and the lantern's sounds are all read off it. So when he stops short the flame leans, and the light on the wall
leans with it; when he rolls it ducks, and the room darkens for a breath.

## The body

**From the web, reworked in code.** Poly Haven's *Lantern 01* by Rajil Jose Macatangay (CC0): a tubular hurricane lantern in worn brass, the right
thing for 1928, with real rivets, a filler cap, a globe lift, a bail, and four-thousand-pixel pictures of its own patina. Every free lantern that
could be had was looked at; the others were toys, or of the wrong century, or behind a sign-in.

`tools/lantern/build.py` (bpy) fetches it, checks its hash, takes it apart and puts it together again as the investigator's own:

- **Scale and hang.** Its foot stays where the old one's was (0.347 m under the belt's hook), so the ground, the kneel and the roll still meet it as
  they did. The bail is made lower, so that two links of the chain the author asked for in round 81 still show.
- **A glass fount.** The brass wall of the tank becomes a cradle: a glass bowl in which the oil itself is seen, between eight ribs. The oil's
  colour says at a glance, from behind and in the dark, what is burning; its level says how much is left; and it slops as he moves.
- **A burner that works**: the cone, the flat wick in its tube, its charred edge, the little wheel at the side that turns it up.
- **The accents**, small enough to be found and not announced: the cradle's ribs are not quite straight, and thicken and curl at the foot as a
  tentacle does; the band under the globe is engraved with a scrollwork that is not leaves; a star with an eye in it is scratched by hand on the
  back of the hood, as one scratches a thing to keep something off; and the wheel's face is a shut eye.
- **Its pictures** are the model's own (colour, form, roughness), made smaller. Soot above the chimney, heat's blue and straw on the hood, verdigris
  in the seams and oil about the filler are laid over them where they would come.
- **Its shader is its own** (`src/render/shaders/lanternBody.ts`): brass that is lit from inside by the flame, by what the light throws back off his
  coat and the ground, by the moon, the sky and the lamps, and that mirrors the land about it. The globe is glass: a rim, two highlights that slide
  over it, the flame doubled faintly in its far wall, a breath of soot that thickens as the flame smokes.

If the file cannot be read, the old body, made in code, stands in for it, as the mounts' do.

## The flame

A closed lantern's flame is hot gas in a jar. It does not blow about with the wind; it leans *into* the lantern's own acceleration, because the
cold air about it is the heavier; it breathes in puffs, ten or twelve a second; and it is fed by a draught that comes up through the burner, so a
gust makes it duck and then leap.

- **The simulation** is a chain of parcels let go at the wick. Each has its own place, speed, heat and age; each rises by its buoyancy along the
  gravity *the lantern feels* (the true one, less the swing's acceleration), is dragged by the jar's air, and burns out. Puffing, the draught of
  his running, of a roll, of the gale outside, the rain, a guttering mind and the last of the oil all go in as forces on that air. It is plain
  arithmetic with no picture in it, and is tested so.
- **The picture** is that chain marched through as a volume inside the globe: a blue root where the gas is still cold, the dark cone above the wick,
  the yellow-white body, the orange tip that parts and is gone. The wick is flat, so it is a leaf from the side and a blade from the edge. It is
  drawn by the same three passes as every other fire (`flames.ts`), so it stays a fire's own colours in every realm.
- **What comes of it**: smoke when it is choked or put out, a red wick that goes on glowing for a few seconds, a kindling that jumps, overshoots and
  settles, soot on the glass that a clean flame slowly burns away, steam off the hood in rain.

## The light

- It falls from the flame, wherever the lantern has swung to, and is as strong as the flame is.
- **It is warm, on every ground**: golden near, and ember-red as it gives out, as a small flame's is. Creatures keep their true colours in it (the
  author, rounds 87, 93 and 95): they are lit by a colour of their own, close to white, that no oil changes.
- **A lantern throws its own shadow.** Its two tubes lay two soft dark blades across the pool that turn as it turns; its base keeps a small shade
  about his feet, in which the oil's own colour glows, for the light goes through the fount; its hood shades the ceiling. None of it falls on
  creatures, and none is deep enough to hide a foe.
- The halo, the shaft in the mist and the glints on wet stone share the flame's flicker and the oil's colour.
- The realm's palette holds six steps of lamplight. They are mixed from the light that is burning now, so that an oil's colour has steps to land on.

What stays: darkness is wanted. The pool grows no brighter than the `gloom` test allows; it grows warmer.

## The oils

Plain lamp oil burns always and never runs out: nobody is ever left in the dark for want of buying something. Six others can be poured in, and each
burns for a while with a flame, a light and a power of its own. As with the salts, an oil goes by its look until it has once been burnt.

What each does it does **within the light** (`LANTERN_OILS[id].reach`, about six metres and a clear line to the lantern), and a fine bright line on the ground, such
as a globe throws, shows where that ends.

| Oil | From | Its flame and light | What it does in the light |
|---|---|---|---|
| **Olibanum** | *Through the Gates of the Silver Key* ("the hypnotic fumes of olibanum"); *Cool Air* (Muñoz's "Egyptian incense") | rose-gold, slow, with a white thread of incense; soft wisps drift through the light | mends the investigator, a companion and allies |
| **Expedition petrol** | *At the Mountains of Madness* ("the plain and familiar one of common petrol—every-day gasoline") | fierce and white, roaring, it throws sparks; hard shadows | sears every foe in it, a little at a time; those weak to fire more |
| **Sanctuary oil** | *The Haunter of the Dark*: the crowd round the church on Federal Hill with candles and lamps, "a guard of light to save the city from the nightmare that stalks in darkness" | clear gold, tall and still, the widest pool | what fears the light will not come into it; the mind loses less |
| **Oil from under Kingsport** | *The Festival*: "a wide oily river", and the "sick greenish flame ... casting no shadows as healthy flame should" | low, cold, greenish; a light without shadows | foes see him later and from less far |
| **Oil of Ibn Ghazi** | *The Dunwich Horror*: the powder that makes the unseen "shew up", ground into lamp oil | violet, with grey motes hanging in the light | what is unseen is seen, what lies in wait is flushed out, and what stands bared takes blows harder |
| **Oil of Dothur** | *The Doom That Came to Sarnath*: "when lighted with torches dipt in the oil of Dothur their walls shewed vast paintings of kings and armies, of a splendour at once inspiring and stupefying to the beholder" | deep ruby and gold; a procession of small figures goes round in the light | inspires: mind and breath come back faster; stupefies: foes wait longer between blows |

### What keeps out of the light

Only those of whom the tales say so (`shunsLight` in their entry):

- **Ghasts**, "those repulsive beings which die in the light" (*The Dream-Quest of Unknown Kadath*).
- **Mi-Go**: "Light even hurts and hampers and confuses them" (*The Whisperer in Darkness*).
- **Bholes**: "They cannot be seen because they creep only in the dark" (*The Dream-Quest*).
- **The beast in the cave**, which comes when the torch has burnt out.
- **The Haunter of the Dark**, "something that can't exist in light": a boss, so it is not held off, but the lantern counts for it as one of the lit
  lamps its fight turns on, and it can put the oil out as it puts out a lamp.

While sanctuary oil burns they stop at the edge of the light and go round it, their faces to it, and neither strike nor shoot into it. As he comes
on they give ground. Struck from inside it they draw off farther, so that the light is a shelter and not a hide to shoot from. One that is
cornered in the light, with nowhere to go, fights. As the flame gutters at the end they creep in with it, and when it is out they come.

### The lantern put out

It can be hooded by hand. In the dark, foes see him from less far, and whatever fears the light has no reason left to stay away. An Unmoored mind still
kills the flame, as it has since round 58.

### Pouring one

`X` tapped goes to the next oil he carries, as `C` goes to the next salt; `X` held pours it, or, with none chosen, hoods the lantern and opens it again.
On a pad the D-pad's two buttons for the thrown flask do the same when held: right to choose, up to pour. He goes on walking as he pours: his left
hand takes the flask from his belt and tips it into the filler at his hip. A blow that lands before it is in keeps the flask.

### Where they come from

Shops (Morgan, Dyer, the wayside trader), the foes (docs/LOOT.md), and one sure flask of each where its tale leaves it.

## How it is checked

- `tests/lanternOil*.test.ts`: each effect, the edges of the light, walls, a companion and allies, the light-shy at the edge, cornered, struck, as it gutters, and
  after; saves old and new; new game plus; the four languages.
- `tests/lanternFire.test.ts`: the fire at rest, accelerated, blown on, starved, put out and lit again.
- `node tools/lantern_shots.mjs`: the same views as the "before", in the hub, Arkham's streets, a gale, rain, snow, the Dreamlands and the Witch House.
- `node tools/bands.mjs` for a boss fought with an oil burning.
