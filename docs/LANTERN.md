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

The first line reads like a changelog, but none of it was in the game: it is the request. This is the plan it was built to, corrected to what is there.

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

*One fire drives everything.* `src/render/lanternFire.ts` works the gas that burns above the wick. The flame that is drawn is that gas. How strong the
light is, where it falls from, the halo, the glow on the brass, the smoke, the sparks, the steam of the rain on the hood and half of what is heard are
read off it. So when he stops short the flame leans, and the light on the wall leans with it; when he rolls it ducks, and the room darkens for a breath.
`src/render/lanternView.ts` is the one driver: it tells the fire how the lantern is hurried and blown on, and the body, the light and the sound what came of it.

What lies on the world leaves out the quickest of the flicker (`LanternFire.cast`, beside `light`, the flame's own): a room never blinks, for comfort and
for those whom blinking light harms.

## The body

**From the web, reworked in code.** Poly Haven's *Lantern 01* by Rajil Jose Macatangay (CC0): a tubular hurricane lantern in worn brass, the right
thing for 1928, with real rivets, a filler cap, a globe lift, a bail, and four-thousand-pixel pictures of its own patina. Every free lantern that
could be had was looked at; the others were toys, or of the wrong century, or behind a sign-in.

`tools/lantern/build.py` (bpy) fetches it, checks its hash, takes it apart and puts it together again as the investigator's own, 1.2 times as large, its foot
0.348 m under his belt's ring where the old one's was, so that the ground, the kneel and the roll still meet it as they did. `public/lantern/lantern.s7m` holds
the metal, the chain, the shutter, the two glasses, and three pages: colours and roughness; the way each texel looks and how much of it is metal; the light it gets.

- **A tank of glass.** The brass wall of the tank is a bowl of glass in which the oil itself is seen, held by four slim flat stays of brass, a rivet at each end (`shapes.py` `stay`). The oil's
  colour says at a glance, from behind and in the dark, what burns; its level says how much is left; it slops as he moves and hangs in the glass when he stops.
- **A burner that works**: the neck, the flat wick in its tube, its charred edge, the little wheel at the side that turns it up.
- **A shutter** in the chimney, a brass drum pierced with stars, that comes down over the flame when he hoods the lantern. A little light still finds the stars.
- **The accents**, small enough to be found and not announced, are engraved, not stuck on (2026-12-30; `tools/lantern/engrave.py` draws them, `skin.py` cuts them into the brass):
  - *the sky on the cap*, a blackened plate with the pole under its knob, the stars and the lines that join them cut through to the bright metal, a ring of degrees on the brim about it. It is the true northern sky. One star in it no engraver
    put there: by Algol, right behind him, somebody has pricked in the new star of February 1901 ("Beyond the Wall of Sleep") and gone round it twice with a point;
  - *the sea about the foot*, the running wave that borders have had since the Greeks, and a few barnacles by the stays' feet;
  - *characters down the four stays*, seven to each, that nobody can read ("not the least notion of even their remotest linguistic kinship"): curls, horns, eyes and points, none of them like a letter or a rune somebody knows;
  - the shoulder is scaled like a fish; a frieze of arms, six and six, goes round the hood and parts at its back about a plate into which someone has scratched the branch of the Elder Sign, as one scratches a thing to keep something off; and the wheel's face is a shut eye.
- **Both glasses are blank** (the author, 2026-12-30: "the glass itself should stay clear", "leave it blank"): only the brass is engraved.
- **No octopus** (the author, 2026-12-30). Until then eight arms with suckers held the tank and eight more lay on the cap. That lantern is kept whole in `tools/lantern/kept/octopus`, with the one command that puts it back.
- **Its wear is worked over the source's own brass**, highlights left in: gilt on the edges a hand wears, verdigris in the hollows, soot over the flame, the blue of
  heat on the hood.
- **Its programs are its own.** `shaders/lanternMetal.ts`: brass lit from within by its own flame, as each texel sees it past the rest of the lantern (rays, baked
  by `tools/lantern/light.py`), by what the lit metal throws back, by the moon, the mist, the lamps and the rain; it mirrors the land, and the dark coat it hangs
  beside. `shaders/lanternGlass.ts`: a globe with a bright rim, highlights that slide over it, the flame doubled small in its far wall, a breath of soot that thickens
  as the flame smokes and burns off again, and rain on it in drops. `shaders/lanternFont.ts`: the oil, followed along the eye's ray through the bowl, so the more of
  it lies behind a place the deeper its colour. From afar, where the page would run together, each point carries what stands for it.
- **It hangs.** The pendulum is round 116's (`render/lanternSwing.ts`); it also turns on its chain now, late and past where it should stop, and the oil slops
  (`render/lanternHang.ts`: two springs).

If the file cannot be read, the old body, baked with his kit, stands in for it, as the mounts' do. The companion wears the same lantern, the tall man of the ending
too, and the figures of the menus theirs, each with a flame of its own.

**In the menus** it is seen larger than anywhere else, so he stands there turned by the other shoulder, with his left hip and the lantern to the reader (`render/showpieces.ts` `standing`). On the page he opens from the
game it burns as it does at his belt (`asItBurns` in `render/lanternLife.ts`): the oil that is in it, as much of it as is left, hooded if it is hooded, low if his mind is. He is lit by it (`uLampHue` in `render/showcase.ts`), and as a
page has no bloom, a card of its own draws the haze about the flame (`LANTERN_HAZE_FRAG` in `shaders/lanternFlame.ts`).

The field guide's two pages on it show the lantern by itself, hung from its chain and to be turned with the mouse (`lanternAlone` in `render/showpieces.ts`, `LANTERN_PAGE` in `data/lanternLook.ts`): one burns each oil
that this investigator has come to know, one after another, its tank running down before the next is poured; the other lets its hood down over the flame and up again. There its own flame is what lights it, with
only so much of the page's light that its dark side can be read. Every page shows it from its first picture on as it has come to burn (`settleLantern` in `render/lanternView.ts`), and goes by its own time (`clock` in
`render/lanternBody.ts`); one that keeps still (Reduced motion) shows only that picture, and the hood's page then has the hood down.

### In the films

Dr. Armitage lights it in the opening and hands it over; it burns beside the bench and the vigil's table. It is this lantern, from this file, by these programs (`render/film/ownLantern.ts`), each of them given what a film's set has in the land's place: the set's lamps and its soft
shadows, and for what the brass and the glass mirror the picture that the set has of itself from all sides. Its own flame is not among the lamps that light it from without (`others`): the page it has for that is better. The fire is worked from eight seconds before a scene, so a moment of a film
looks the same however it is come to. The bail is drawn up by 4.5 cm there, so that a hand can go under it, and it, the wheel and the wick move. `tests/filmLantern.test.ts` holds the measures the sets go by to what this file has: whoever builds the lantern anew runs it.

### On his coat

The author, 2026-12-31: "Please ensure the lantern does not clip through the character's coat, potentially by implementing cloth collision detection. However, the lantern must remain stable and avoid erratic
movement or glitches during walking, sprinting, or other actions, while still maintaining realistic swinging physics. Ensure it's also seen in the pause menu."

It hung in his coat, not on it: 5 to 7 cm of its brass stood in the skirt in nearly every picture, one guard tube and half its handle out of sight. All that stopped the pendulum was an angle, and the cloth had never heard of it.

- **One way, so that nothing trembles.** Two things that push each other shake. Here each gives way only to what comes before it: his pose, then the lantern, then the cloth, then the cloth as it is drawn. The coat never moves the lantern.
- **The lantern** (`render/lanternSwing.ts`) is a weight on a chain that may hang any way at all, in a frame that turns with his hips. It leans on his left leg with the wool over it (`render/legBulk.ts`, `legsNow.ts`; the numbers are
  `LANTERN_LEANS`) as on something thick: a firm spring that takes all its haste, so it neither knocks nor bounces. In a roll it is swept aside before the ground is there, where it used to be thrown over in one picture.
- **The coat** (`render/coatCloth.ts` `layUnder`) keeps its nodes out from under the hollow that the lantern presses (`render/lanternBulk.ts`): its own outline, widened to a curve, because wool does not close about a thing.
  Between its nodes the wool stands up to 2 cm out from them, so every point of the skirt is put out of the same hollow once more as it is drawn (`hollowed` in `shaders/looseCoat.ts`), its lining a little further, his breeches under it further still.
  How the lantern hangs is in the first three texels of his joints' texture (`figureBones.ts`).
- **His coat stays shut in front** (`COAT.shut`): the hollow takes the width of its cloth from the left front's edge, and a gust then opened him. As he stands the two edges lie at least 14 mm one over the other; as he goes, strikes or sits they are free.
- **On the pages** (`render/showpieces.ts` `hung`) he has the same pendulum, cloth and press, worked after the page has turned him: the lantern swings as the reader turns him about, and lies on his coat from the first picture on.

## The flame

A closed lantern's flame is hot gas in a jar. The glass keeps the wind itself off it. It leans *into* the lantern's own hurry, because the
cold air about it is the heavier; it breathes in puffs, ten or eleven a second; and it is fed by a draught that comes down the tubes and up through the
burner, so a gust outside makes it duck, then leap, and lie over a little to the lee.

- **The simulation** knows the column of gas at ten heights and steps 240 times a second. What a jolt or a gust does to it at its foot is carried up it at the
  speed it climbs, so it whips and trails. It burns by a balance of oil and air that a jolt upsets: robbed, it ducks, and flares up past where it stood before it
  settles. The draught of his running, a roll, the gale outside, the rain, a guttering mind and the last of the oil all go in as forces on that. It is plain
  arithmetic with no picture in it, and is tested so.
- **The picture** (`shaders/lanternFlame.ts`) is that column as a body inside the globe: each pixel gathers what burns along the eye's ray. The wick is flat, so it is a
  leaf from the side and a blade from the edge; over the wick stands a dark heart of gas that has found no air yet, its foot burns blue, its hull yellow, its tip
  orange, and stirred it is ragged. Its heat takes its colours from the same rows as every other fire (`flameRamp.ts`), so it stays a fire's own in every realm.
- **What comes of it** (`render/lanternSmoke.ts`): a thread of smoke when it is choked or put out, a red wick that goes on glowing for a few seconds, a kindling that jumps,
  overshoots and settles, soot on the glass that a clean flame slowly burns away, sparks when a petrol flame spits or a plain one is shaken hard, steam off the hood in rain.

## The light

- **It falls from the flame**, wherever the lantern has swung to, and is as strong as the flame is.
- **It is warm, on every ground**: gold by the flame and an ember's red at the rim of the pool, as bright in one as in the other (`shaders/lanternPool.ts`). Where it outshines the moon and the sky their cold light
  gives way to it: added together the two came to grey from two metres on. In the shadows within the pool the night stays as cold as it was. Creatures keep their true
  colours in it (the author, rounds 87, 93 and 95): of an oil's hue they take a fifth, as they took of the old light's.
- **What stands in it is shown in its own colours**, in steps of brightness, as people are; everything beyond it in the realm's few (`shaders/post.ts` `trueStep`). The rings and patches of wrong colour in
  the old pool were the palette's, not the light's: sixty-four colours chosen for a realm's night hold two or three for lamplight on stone.
- **A lantern throws its own shadow** (`shaders/lanternCast.ts`): two soft dark bars to either side, where its tubes stand, that turn as it turns; the font's shade right under it, and in
  that a tinge of the oil the light has come down through; the hood's on what is over it; and the shadows of his own legs, that walk with him and are gone within four metres. A body in one of the bars takes a third
  of it, so no foe is ever lost in one.
- **It stands in other lights too.** In the moon's maps and the street lamps' it is an outline of its own (`render/lanternShape.ts`: a few turned shapes and tubes, the globe left open), so its shadow hangs and swings beside
  his on the ground, most plainly when it is hooded; its own fifty thousand triangles would be drawn again for every one of those maps, whose points are centimetres wide.
- **In mist** its glow is no ball: the brass stands in it as well (`shaders/fogLantern.ts`), so it goes out to the sides in a broad band, dark over the hood and under the tank, and swings and turns as the lantern does.
- The halo, the glow in the mist, the glints on wet stone and the motes in the air share the flame's flicker and the oil's colour.
- **A special oil's light goes as far as the oil works, and no farther** (`LANTERN_POOL.past`): there it is down to a twentieth of what it is beside him or less, which is where the eye takes it to end, and a fifth of the way
  farther on the last of it is gone. So olibanum's is closer about him than plain oil's and sanctuary oil's goes a little farther; it comes to that within the second as the oil takes, draws in on him as the oil fails, goes farther with
  the starry lens and less far in a horror's darkness, and what the oil does goes with it in all of that (`reachOf` and `carriedBy` in `systems/lanternLight.ts`). It only ever grows darker outward, and the farther out
  the more gently: **nothing marks its end, no line, no ring, no edge of a disc** (the author, 2026-12-29: "there shouldn't be a ring"; for a day there had been one, threads of light on the ground).
- Under a roof the pool is smaller and less amber than in the open, as it was, but not a special oil's, which reaches in a room as far as what it does there.

What stays: darkness is wanted. The pool is no brighter than it was; it is warmer.

**Dothur's procession** (`shaders/lanternMarch.ts`). The tale has it on walls, and there it is a show: a king in his cloak and tall crown, his beard in rows of curls, under a ribbed and fringed sunshade that another carries;
spearmen in greaves and crested helmets behind studded shields; standards with an eye on them, whose cloth flies; riders on plumed horses. They go slowly round him, upright, in profile, as tall as men and taller the farther
the wall. They are painted as old vessels are, black figures with red laid on, each part drawn over the last with a fine line about it; and the lines are light, gold that gleams here and there as leaf does when the flame before
it moves. So they are as plain on black boards as on pale plaster (shadows alone, dark on dark, could not be told from the wall's own stains). A line is never thinner than a pixel. On open ground there is nothing to
paint on, and only one long faint shadow to each place in the line lies there with its feet to him. (Pairs of them, or a light at their edges, made a wheel of dark spokes in the middle of a fight.)

And in the oil's last eleven seconds the line changes, one place after another, as it did on the last night of Sarnath, when in the king's hall "were seen no longer the forms of Nargis-Hei and his nobles and slaves, but a horde
of indescribable green voiceless things with bulging eyes, pouting, flabby lips, and curious ears; things which danced horribly, bearing in their paws golden platters set with rubies and diamonds containing uncouth flames".
The lines that draw those are a sicklier gold, short of the green of an anomaly. It says, too, that the oil is about to go out.

## The oils

Plain lamp oil burns always and never runs out: nobody is ever left in the dark for want of buying something. Six others can be poured in, and each
burns for a while with a flame, a light and a power of its own. As with the salts, an oil goes by its look until it has once been burnt.

What each does it does **within the light** (`LANTERN_OILS[id].reach`, six to seven and a half metres and a clear line to the lantern). The numbers are `src/data/lanternOils.ts`'s; how each looks, `src/data/lanternLook.ts`'s; how each burns, `src/data/lanternFire.ts`'s.

| Oil | From | Its flame and light | What it does in the light |
|---|---|---|---|
| **Olibanum** (45 s) | *Through the Gates of the Silver Key* ("the hypnotic fumes of olibanum"); *Cool Air* (Muñoz's "Egyptian incense") | rose-gold, slow, with pale wisps of incense that hang; motes that lift | mends the investigator, a companion and allies |
| **Expedition petrol** (40 s) | *At the Mountains of Madness* ("the plain and familiar one of common petrol—every-day gasoline") | fierce and white, sooty at the tip, it throws sparks; hard shadows | sears every foe in it, a little at a time, those weak to fire more; and fills its gauge of fire, so that what stays in the light takes fire |
| **Sanctuary oil** (75 s) | *The Haunter of the Dark*: the crowd round the church on Federal Hill with candles and lamps, "a guard of light to save the city from the nightmare that stalks in darkness" | clear gold, tall and still, the widest pool, an altar's dust in it | what fears the light will not come into it; the mind loses less |
| **Oil from under Kingsport** (75 s) | *The Festival*: "a wide oily river", and the "sick greenish flame ... casting no shadows as healthy flame should" | low, cold, greenish; a light without shadows, in which no mote stirs | foes see him later and from less far |
| **Oil of Ibn Ghazi** (75 s) | *The Dunwich Horror*: the powder that makes the unseen "shew up", ground into lamp oil | violet, over a light like silver, with grey motes hanging in it | what is unseen is seen, what lies in wait is flushed out, and what stands bared takes blows harder |
| **Oil of Dothur** (50 s) | *The Doom That Came to Sarnath*: "when lighted with torches dipt in the oil of Dothur their walls shewed vast paintings of kings and armies, of a splendour at once inspiring and stupefying to the beholder" | deep ruby and gold; the procession | inspires: mind and breath come back faster; stupefies: foes wait longer between blows |

An oil's *light* is a tint, never a hue an anomaly has (CLAUDE.md, "A new realm"); its *flame* may burn as strangely as its tale says.

### What petrol's light does to a foe

It bites twice a second, and it is seen to (`src/render/searFx.ts`, `SEARED` in `src/data/lanternSmoke.ts`). Where the skin faces the lantern it takes, and burns in places: a ragged patch of
fire that lies on the skin, and a lick climbing out of the skin a little to one side; a couple of sparks fly as a place catches, and a thread of black smoke goes up as it dies. A man has two such places at a time, the greatest bodies up to eight, and each springs up and dies down in its own time,
so that what stands in the light is never quite out, and is never hidden. They are the world's own fires (`render/looseFires.ts`, the forms `mantle` and `lick`), they lie on the model's own mesh and stay on the limb they burn as its bones move (`render/models/modelPlaces.ts`; laid on the capsules a blow is measured against, they stood a hand's breadth off a Gug's shoulder), and a
sizzle is heard now and then. (A single tongue to a place looked like a candle stuck on him.) A body that is seared so neither flinches nor flashes white, as one does that a blow has struck (`light` on a `Hit`): it would have blinked twice a second.
Nor does it bear down on anyone: a horror's stance and a foe's balance are whole again in it as soon as without it.

Since 2027-01-02 it also fills the foe's gauge of fire, 6 at every bite (docs/AFFLICTIONS.md, "Your own fire"): an ordinary foe is alight after eight or nine seconds in it, and a horror about once in a flask. In rain it sears and fills nothing. And its heat is felt: by petrol's light the cold of the mountains fills his own gauge of frost a third as fast.

### What Ibn Ghazi's light lays bare

"Those without the telescope saw only an instant's flash of grey cloud" (*The Dunwich Horror*). As the light finds a thing that was not to be seen, or that lay in wait, the powder flashes over the whole of it in a grey cloud, and grains sift down off
it for as long as it stands bared (`src/render/baredDust.ts`, `BARED_DUST` in `src/data/lanternMotes.ts`); the powder thrown at the Dunwich Horror flashes the same. In 0.4 s the thing is there to be seen, and it takes 1.5 s to fade when it is out of the light
(`baredShown` in `src/render/unseenFade.ts`):

- the **Dunwich Horror** is seen whole, as when it is dusted;
- a **stalker** that is a shimmer in the air until it strikes stands plain: the Flying Polyps, which are only half of this world's matter, are all but solid (`UNSEEN.bared` in `src/data/creatureFx.ts`). The Being from Beyond never meets this light: it is there only for a mind come unmoored, and for that one the lantern is out;
- the **Unnamable** is plain enough to be followed, and still never seen whole (docs/CREATURE_REVIEWS.md, decided 2026-12-06): the parts it hides stay hidden until it strikes with them.

### What keeps out of the light

Only those of whom the tales say so (`shunsLight` in their entry; `src/systems/lightShy.ts`):

- **Ghasts**, "those repulsive beings which die in the light" (*The Dream-Quest of Unknown Kadath*).
- **Mi-Go**: "Light even hurts and hampers and confuses them" (*The Whisperer in Darkness*).
- **Bholes**: "They cannot be seen because they creep only in the dark" (*The Dream-Quest*).
- **The beast in the cave**, which comes when the torch has burnt out.
- **The Haunter of the Dark**, "something that can't exist in light": a boss, so it is not held off, but close by the lantern counts for it as one of the lit
  lamps its fight turns on, half as strong, and its darkness drinks twenty seconds of the oil as it puts out a lamp.

While sanctuary oil burns they stop at the edge of the light and go round it, their faces to it, stopping now and then to stare, and neither strike nor shoot into it. Several stand about it and
not in one another, four metres apart where there is room. As he comes on they give ground. Struck from inside it they draw off farther, so that the light is a shelter and not a hide to shoot from (measured: his whole pocket of 24 rounds, fired from inside it in the 75 s
that a flask burns, takes 15 in a hundred of a ghast's health, 10 of a Mi-Go's, 7 of a bhole's and 30 of the beast's: the revolver bites up close, and they keep 11 to 15 m off). One that
has got no farther from him in 75 ticks, with nowhere to go, turns and fights for 150. In the last eight seconds the light draws in and they creep in with it, and when it is out they come.

### The lantern put out

It can be hooded by hand. In the dark, foes see him from less far, and whatever fears the light has no reason left to stay away. The oil does not burn away under the hood. An Unmoored mind still
kills the flame, as it has since round 58, and the oil waits. When he lies dead the flame burns on beside him, but his light does nothing to anyone and uses no oil: no foe dies of it, no Echoes come of
it, and what was in the tank is there when he rises.

### Pouring one

`Z` goes to the next oil he carries (and past the last to none), as `C` goes to the next salt; `X` pours the one chosen or, with none chosen, hoods the lantern and opens it again.
What is chosen as he begins to pour is what goes in, whatever is chosen on the way (`pouring` in his `LanternState`). Where the oil chosen is in the tank already, and more than eight tenths of it, `X` opens a hood that is down,
and else is refused. The first flask of any that comes to hand is chosen for him; not while the lantern is hooded, or the press that is to open it would pour that flask over what he has saved up under there.
On a pad the D-pad's two buttons for the thrown flask do the same when held (`src/core/tapHold.ts`): right to choose, up to pour. So a pad's throw and salt go off as the button is let go, about a tenth of a second later than they did.

He goes on walking as he pours (`pour` in `tools/player/clips/items.py`, 78 ticks): his left hand takes the flask from his belt, his thumb has the stopper off, he bows over his hip and holds its lip high over the lantern, and the
oil falls in a thread past the lit glass into the filler; he shakes the last drops after it, and as the flame dips, takes the new colour and leaps his hand is away. The flask in his hand is the oil's own (`render/oilVessels.ts`), the thread
is a rod of clear oil with the flame in it (`shaders/lanternPour.ts`), the tank fills and turns its colour as it lands, and the lantern hangs still under his hand. A blow that lands before it is in (tick 46) keeps the flask.
`hood` (30 ticks): finger and thumb take the lantern by the rim of its hood and give it a turn.

### What they come in

Each oil has a vessel of its own, and he who has not burnt it yet knows it by that alone: in his hand as he pours, on the ground where a foe left it, in a trader's list (`render/oilVessels.ts`; the forms they are made of,
`render/vesselKit.ts`). They are made in code, 3,000 to 25,000 triangles each, once, as the investigator is built, and copied from there.

- **Olibanum**: a physician's square bottle, sealed in red wax that ran, a measure a line down its label. The resin has not all gone into the oil and lies in tears along its foot.
- **Petrol**: a flat tin of the expedition's, a cross pressed into it to stiffen it, M.U. stencilled on a red band. Its enamel is off at every edge and rust has its foot. The searchers at Lake's camp found the "tin cans pried open in the most unlikely ways", and near them
  "five-pointed mounds punched over with groups of dots" (At the Mountains of Madness): something has pricked a five-pointed star of dots into this one as well, with great care.
- **Sanctuary**: a cruet from an altar, gilt at foot and neck, small gilt lamps hung about its belly, its lid sealed down with tallow.
- **Kingsport's**: an onion bottle two hundred years in the river, glass as good as black, coming away in skins that have every colour as old glass does (the colours go by how thick the skin lies there), limed and barnacled up the side it lay on, weed still wound about its neck, the seal
  of whoever had it blown on its shoulder. In the neck, where the oil ends, lies a line of the light it will burn with.
- **Ibn Ghazi's**: a chemist's round flask, its cork wired down. The powder has neither dissolved nor settled: it goes about in the oil in veils. A horned moon is drawn on its tag.
- **Dothur's**: a ribbed jar of the old glass of Sarnath trailed with gold, in the little stand it kept, sealed with the head of a king.

### Where they come from

- Three of each can be carried. New Game Plus keeps what is known of them, not the flasks. A companion carries none: there is one lantern that lights.
- **Traders**: Morgan (petrol, olibanum, Ibn Ghazi's), Dyer (petrol), the wayside trader (petrol, olibanum, Kingsport's, sanctuary). Dothur's is sold by nobody.
- **The foes** (docs/LOOT.md): every ordinary foe may leave at least one kind, by whose purse it is. Men: petrol, sanctuary, olibanum. The dead: olibanum, Kingsport's, sanctuary. The sea's: Kingsport's. Beasts: petrol, olibanum. The dream's and the black galleys': Dothur's, olibanum. Those that know:
  Ibn Ghazi's. What came from outside: Ibn Ghazi's, petrol. If each foe of the land falls once, that is about fifteen of olibanum, eighteen of petrol, twenty-three of Ibn Ghazi's and seven or eight of each of the others (`node tools/foe_loot.mjs`).
- **One sure flask of each**, where its tale leaves it: olibanum in the burned laboratory of the hub, petrol at the wrecked camp in the mountains, sanctuary in Starry Wisdom's chapel, the river's in the festival's crypt,
  Ibn Ghazi's on Whateley's old plot, Dothur's on the shore of Ib.

Nothing of it stands on the HUD (the author, 2026-12-30: it "clutters the clean look"; docs/HUD.md). The oil is chosen with a word among the notices, its mark in the oil's colour, gone in two seconds: its name as he knows it and how many flasks there are, or, after the last of them, the hood, which the hand works then (`src/ui/lanternWords.ts`). When the last flask of an oil has been poured and the hand turns to another, that is said once too. All the rest is seen in the lantern: the flame's colour, the oil in its tank, its shutter, and in the last seconds how it gutters and its light closes in. While olibanum closes his wounds, rose-gold threads run in the glass of his blood.
Where he leaves a place it goes with him (`tests/lanternAway.test.ts`): the pane of a gate cuts every part of it, glass and flame too, and it is seen beyond it and lights that land; in a fall into the sea its flame sinks with its light, and is out under the water.
How it sounds: docs/SOUND.md, "The lantern and its oils".

## How it is checked

- `tests/lanternOil.test.ts`, `lanternLight`, `lightShy`, `lanternFinds`, `tapHold`, `lanternWords`: each effect, the edges of the light, walls, a companion and allies, the light-shy at the edge, cornered, struck, as it gutters, and
  after; the Haunter's law; saves old and new; new game plus; the four languages.
- `tests/lanternFire.test.ts`: the fire at rest, hurried, blown on, starved, put out and lit again.
- `tests/lanternBody.test.ts`, `lanternDrive`: the file whole; its programs given all they ask for; the driver from picture to picture; the shutter; the pour; what rises out of it.
- `tests/lanternCoat.test.ts`: the lantern on his coat, in the running simulation and on a page: never in the cloth, never a jerk, still when he is, the same at any rate of pictures, his front closed in any wind (`lanternOnCoat.ts` is its gauge).
- `tests/lanternGlow.test.ts`, `lanternLightWebGL` (the world's shader itself, measured as a graphics card draws it): the light of each oil; how each runs out, with no line or edge to it; the shadows of the brass and the legs; the procession.
- `tests/lanternSounds.test.ts`: each sound on the frame of its picture.
- `tests/searFx.test.ts`: what petrol's light does to a foe's skin.
- `tests/baredDust.test.ts`, `modelShows`, `unseenFade`: what Ibn Ghazi's light makes of the unseen.
- `tests/demo/lantern.test.ts` (`npm run check:demo`): the demo's five, and nothing of the sixth.
- `node tools/lantern_shots.mjs`: the running game, from the same views as the "before". `node tools/lantern_studio.mjs`: the lantern alone, close.
