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
    "It wrenches a stone from the ground and heaves it high; it falls where you stood. Keep moving when you hear it.": "Sie reißt einen Stein aus dem Boden und wuchtet ihn hoch; er fällt, wo ihr standet. Bleibt in Bewegung, wenn ihr es hört.",
    "The scream of the dead takes the mind, not the body. Put a wall between you, or strike it while it screams.": "Der Schrei der Toten nimmt den Geist, nicht den Körper. Bringt eine Mauer zwischen euch, oder schlagt zu, solange sie schreit.",
  },
  cthulhu_cultist: {
    "The knife in its hand comes across, quick and short. Guard it; there is little weight behind it.": "Das Messer in seiner Hand fährt quer herüber, schnell und kurz. Blockt es; es liegt wenig Gewicht dahinter.",
    "It raises the knife in both hands, as for a sacrifice; it comes down late and straight. Step aside, then strike.": "Er hebt das Messer mit beiden Händen wie zu einem Opfer; es fährt spät und gerade herab. Tretet zur Seite, dann schlagt zu.",
    "Its rite turns from left to right: a cut, a cut back, then a leap and a stab. Guard the cuts, and roll the leap.": "Sein Ritus dreht sich von links nach rechts: ein Schnitt, ein Schnitt zurück, dann ein Sprung und ein Stich. Blockt die Schnitte, und rollt beim Sprung.",
    "The rite ends in a leap and a stab, a breath late. Roll as it leaves the ground, then strike as it lands.": "Der Ritus endet in einem Sprung und einem Stich, einen Atemzug später. Rollt, wenn er vom Boden abhebt, dann schlagt zu, wenn er landet.",
    "It runs at you shoulder first, to jostle you off your feet. Roll aside as it starts its run.": "Er rennt mit der Schulter voran auf euch zu, um euch von den Füßen zu stoßen. Rollt zur Seite, wenn er losrennt.",
    "The chant it cannot pronounce takes the mind. Put a wall between you, or cut it short.": "Der Gesang, den er nicht aussprechen kann, nimmt den Geist. Bringt eine Mauer zwischen euch, oder brecht ihn ab.",
    "It howls in its frenzy, and the mind reels. You hear it bellow first: put stone between you, or strike it as it howls.": "Er heult in seiner Raserei, und der Geist taumelt. Ihr hört ihn zuerst brüllen: Bringt Stein zwischen euch, oder schlagt zu, während er heult.",
  },
  exham_troglodyte: {
    "It gnaws low and quick from all fours, as the drove gnawed the bones of its pens. Guard low, or step back a pace.": "Er nagt tief und schnell auf allen vieren, wie die Herde die Knochen ihrer Pferche benagte. Blockt tief, oder tretet einen Schritt zurück.",
    "It seizes and drags you down to feed, and no guard holds it. Roll away as its arms open.": "Er packt euch und zerrt euch nieder, um zu fressen, und kein Block hält ihn. Rollt weg, wenn sich seine Arme öffnen.",
    "In its frenzy it flails both arms down, then falls on you with its teeth. Guard the arms, and roll the fall.": "In seiner Raserei schlägt er beide Arme herab, dann fällt er mit den Zähnen über euch her. Blockt die Arme, und rollt beim Fall.",
    "It gibbers in the speech its kind has lost, and the mind goes with it. Put stone between you, or strike it quiet.": "Er brabbelt in der Sprache, die seine Art verloren hat, und der Geist geht mit. Bringt Stein zwischen euch, oder schlagt ihn stumm.",
    "It lobs a gnawed skull from the heaps; it comes down where you stood. Keep moving and it falls behind you.": "Er schleudert einen benagten Schädel aus den Haufen; er fällt, wo ihr standet. Bleibt in Bewegung, und er fällt hinter euch.",
  },
  rat_swarm: {
    "A hundred mouths gnaw as the swarm runs over your feet. Roll out of it, and strike while it mills.": "Hundert Mäuler nagen, während der Schwarm über eure Füße läuft. Rollt hinaus, und schlagt zu, während er wimmelt.",
  },
  moon_bog_wraith: {
    "Its flutes pipe and the mind follows them. Put stone between you, or strike it while it pipes.": "Seine Flöten pfeifen, und der Geist folgt ihnen. Bringt Stein zwischen euch, oder schlagt zu, solange es pfeift.",
    "Its arms beckon, and the body follows them to the water. Walk away against it: it cannot hold one who keeps walking.": "Seine Arme winken, und der Körper folgt ihnen zum Wasser hin. Geht dagegen an: Wer weitergeht, den kann es nicht halten.",
    "Come into its arms and they close and draw you under; no guard holds them. Roll back out as they rise.": "Kommt in seine Arme, und sie schließen sich und ziehen euch hinab; kein Block hält sie. Rollt zurück hinaus, wenn sie sich heben.",
  },
  being_from_beyond: {
    "It launches itself and closes over you, as the things beyond devour one another. No guard holds it; roll as it gathers.": "Es wirft sich auf euch und schließt sich über euch, wie die Dinge von jenseits einander verschlingen. Kein Block hält es; rollt, wenn es sich sammelt.",
    "Its filaments quiver out all round it at once. Step back past their reach, or roll through them.": "Seine Fäden zucken auf einmal rings um es hervor. Tretet über ihre Reichweite zurück, oder rollt durch sie hindurch.",
  },
};
