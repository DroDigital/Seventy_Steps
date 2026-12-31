# Local co-op (2026-11-30)

A second dreamer at the same screen, on a controller of their own. One picture, one camera, one world, one save: the
companion joins the host's dream and leaves it as it was.

## Calling and sending home

- **Pause › Companion › Call a companion**, then press **A** or **Start** on the second controller. The page says when no
  second controller is heard yet, and redraws as one is plugged in.
- The host may play on the keyboard and mouse (any pad may then be the companion's) or on a controller (the companion
  needs another; the host's own pad, even listed twice by the desktop shell, is never claimed).
- Once claimed, the companion's controller is never read as the host's (`core/pads.ts` `reservePad`), and the menus are the
  host's to work. The companion's **Start** pauses the game.
- **Pause › Companion › Send the companion home** ends it. The companion is not saved: a game continued starts alone.
- A controller unplugged leaves the companion standing still and says so; plugged in again, it goes on.

## What the companion is

A body of the investigator's side (`systems/coop.ts`) with a hand of its own: a `Pilot` (`Coop.seat`) that the investigator's
own systems run as their seat (`systems/seats.ts` `asSeat`), so it walks, sprints, rolls, backsteps, strikes in combos,
guards, parries, ripostes, backstabs, shoots, reloads and heals exactly as the investigator does.

| Shared with the host | Its own |
| --- | --- |
| Levels (its health and stamina are the host's, as levels or a horror's measure change them) | The weapon in hand (d-pad → turns to the next the host owns) |
| The weapons owned and their reinforcement, the revolver's levels, relics' and Might's weight on its blows | The revolver's cylinder, full again at every rest, and what cartridges it finds, of lead alone: silver is the investigator's |
| The purse: its kills pay the host's Echoes (`Died`'s killer is credited to the host), and count for the hunts of the side quests (`systems/hunts.ts`, 2026-12-27) | West's Reagent: half the host's doses, at least one |
| The mind: one dream, one sanity (its blows are weighed by it; nothing it suffers touches it) | Its lock-on (right stick flick to switch), which turns no camera |

It touches no sign, door, person, page or chest; it carries no Laudanum and no oil. So the lit doors are the host's to knock at, and the things
to fetch the host's to take up ([SIDE_QUESTS.md](SIDE_QUESTS.md)). What a slain foe leaves on the ground it can take up for both
(2026-12-28, `docs/LOOT.md`): a dose or cartridges into its own pockets while they have room, everything else into the host's. With both
over a thing, whoever has room takes it. Its blows and shots may be critical strikes as the host's are, each by the weapon in its own hand
(`systems/keen.ts`).

## Its controller

RB/RT strike · LB guard · LT parry · B roll (hold to run) · X revolver · d-pad ← reload · Y Reagent · R3 lock (flick the
right stick to switch) · d-pad → next weapon · Start pause. The A/B swap setting applies to it too. It rumbles for its own
blows and wounds (`render/rumbleFx.ts` with a `who`).

## Its life (`systems/coopLife.ts`)

- **Struck down** it lies where it fell and bleeds out over 30 s. The host kneeling beside it, holding the interact button for
  2 s, raises it at 40% of its health (the button is spent on it: no sign or person behind takes it).
- **Bled out** it is gone for 12 s (40 s while a horror's fight is held) and comes back beside the host, whole.
- **A rest at an Elder Sign, or the host's rising after UNMADE**, brings it back at once, whole, its Reagent and cylinder filled.
- The host's death is the game's death as ever: the companion's never is.

## Where it stands

- **Tethered**: past 16 m from the host, the part of its step that leads further away is held back.
- **Never left behind**: past 32 m (a journey, a gate, a fall, a drop), or outside a horror's fight the host is in, it is set
  down beside the host.
- **Aboard**: while the host rides a rig the companion rides with them, seen in a place of their own (sideways on the bench along the wagon's bed, or beside the driver of the car: `render/mountSeats.ts`) and out of the world's reach, and gets down beside it.
- **Out of reach** while the host is in a cutscene, a talk, a trade or a sign's menu, and while the host is at peace on arriving;
  its own setting out (or blow) counts as the host's for ending that peace, so the peace cannot be held to shelter it.
- Foes hunt it as they hunt the host, taking turns on each of them (`systems/tactics.ts` tokens per pilot); a struck-down
  companion is no one's quarry.

## The balance

With a companion standing (not away), every foe, horror or lesser, takes half of each blow (`seats.ts` `coopTakes`, `COOP`
in `data/coopTuning.ts`): two hands do twice what one does, so every foe's health weighs twice as much. No blow on either body
takes more than `BOSS.blowMost` of its health, and a foe's blow that staggers either lets nothing more land on that one until they have risen and drawn a breath
(`escape.ts`, 2026-12-04).

## The screen

- **One camera** (`coop.ts` `shareCamera`): its pivot leans halfway toward a standing companion (a quarter while the host
  holds a lock, so the foe stays framed) and the boom runs longer as they part (up to 8 m more). The host's stick turns it;
  the companion's stick walks relative to it.
- **The companion's figure** is the investigator's, every clip of it, in a sea-grey coat lifted toward bone
  (`render/companionFigure.ts`): no colour is added, and what has one of its own, the face, the leather, the scarf, keeps it.
- **HUD** (`ui/coopHud.ts`): its vitals, weapon, Reagent and rounds at the lower right; a small "II" over its head, held at the
  screen's edge with a pointer when it is out of the picture; its lock as a small brass lozenge; struck down, its time left
  draining and the host's prompt to kneel; a brass lozenge on the minimap.

## Why not split screen

The picture is one low-resolution pipeline with shadow maps, mirrors, volumetric mist, a lantern and a hundred
player-centred effects; drawing it twice would halve the frame on the integrated GPUs the game is budgeted for. One shared
camera with a tether keeps the look and the budget whole.
