/**
 * How each standard enemy's own blows are met (2026-12-02; data/foeMoves.ts, the lines under UNMADE), by the creature in German.
 * Kept apart from the horrors' (blowsMore.ts) as the tiers are written.
 */

import type { StoryTable } from '..';

export const DE_BLOWSFOES: StoryTable = {
  ghoul: {
    "The jaws come straight and quick, with no swing to warn of them. Guard, or keep a pace further off than it likes.": "Die Kiefer kommen gerade und schnell, ohne Schwung, der sie ankündigt. Blockt, oder haltet einen Schritt mehr Abstand, als ihm lieb ist.",
    "Both arms rake from its right round to its left. Roll into them as they come, not away, and you are through.": "Beide Arme harken von seiner Rechten herum zu seiner Linken. Rollt in sie hinein, wenn sie kommen, nicht von ihnen weg, und ihr seid hindurch.",
    "It worries its prey: a rake, a backhand, then a pounce with the teeth. Guard the two claws, and roll the pounce.": "Er zerrt an seiner Beute: ein Krallenhieb, ein Rückhandschlag, dann ein Sprung mit den Zähnen. Blockt die beiden Krallen, und rollt beim Sprung.",
    "The pounce that ends its worrying is the heavy one, a breath late. Roll it, then strike while it gathers itself.": "Der Sprung, der sein Zerren beendet, ist der schwere, einen Atemzug später. Rollt, dann schlagt zu, während er sich sammelt.",
    "It drops to all fours and bounds, the teeth last. Roll aside as its hands leave the ground, and it lands past you.": "Er lässt sich auf alle viere fallen und springt, die Zähne zuletzt. Rollt zur Seite, wenn seine Hände den Boden verlassen, und er landet an euch vorbei.",
    "It claws a bone from the ground and hurls it. You hear it dig: turn, and step off the line of the throw.": "Er scharrt einen Knochen aus der Erde und schleudert ihn. Ihr hört ihn graben: Dreht euch um, und tretet aus der Wurflinie.",
    "Its meeping and glibbering take the mind, not the body. Put stone between you, or strike it while it cries.": "Sein Fiepen und Schnattern nimmt den Geist, nicht den Körper. Bringt Stein zwischen euch, oder schlagt zu, solange er schreit.",
  },
  reanimated_corpse: {
    "One hand claws down across you, quick and light: so it clawed the watchman. Guard it, or step back a pace.": "Eine Hand krallt quer über euch herab, schnell und leicht: so zerfleischte sie den Wächter. Blockt, oder tretet einen Schritt zurück.",
    "Both arms reach to seize and tear, and no guard holds them. Roll away as its hands open.": "Beide Arme greifen zu, um zu packen und zu zerreißen, und kein Block hält sie. Rollt weg, wenn sich ihre Hände öffnen.",
    "It hammers both fists down as on a door, then beats its head into you. Guard the fists; roll the head.": "Sie hämmert beide Fäuste herab wie gegen eine Tür, dann rammt sie euch den Kopf entgegen. Blockt die Fäuste; rollt beim Kopf.",
    "It wrenches a stone from the wall and heaves it high; it falls where you stood. Keep moving when you hear it.": "Sie reißt einen Stein aus der Mauer und wuchtet ihn hoch; er fällt, wo ihr standet. Bleibt in Bewegung, wenn ihr es hört.",
    "The scream of the dead takes the mind, not the body. Put a wall between you, or strike it while it screams.": "Der Schrei der Toten nimmt den Geist, nicht den Körper. Bringt eine Mauer zwischen euch, oder schlagt zu, solange sie schreit.",
  },
};
