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
    "Its fist comes across, wild and short. Guard it; there is little weight behind it.": "Seine Faust fährt quer herüber, wild und kurz. Blockt sie; es liegt wenig Gewicht dahinter.",
    "It raises both fists over its head and clubs them down, late and straight. Step aside, then strike.": "Er hebt beide Fäuste über den Kopf und schmettert sie herab, spät und gerade. Tretet zur Seite, dann schlagt zu.",
    "Its rite turns left to right: a blow, a blow back, then a leap and a fist driven down. Guard the blows, roll the leap.": "Sein Ritus dreht sich von links nach rechts: ein Schlag, ein Schlag zurück, dann ein Sprung und eine Faust, die herabfährt. Blockt die Schläge, und rollt beim Sprung.",
    "The rite ends in a leap and a fist driven down, a breath late. Roll as it leaves the ground, then strike as it lands.": "Der Ritus endet in einem Sprung und einer Faust, die herabfährt, einen Atemzug später. Rollt, wenn er vom Boden abhebt, dann schlagt zu, wenn er landet.",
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
    "Lean jaws gnaw as the swarm runs over your feet. Roll out of it, and strike while it mills.": "Hagere Kiefer nagen, während der Schwarm über eure Füße läuft. Rollt hinaus, und schlagt zu, während er wimmelt.",
  },
  moon_bog_wraith: {
    "Its flutes pipe and the mind follows them. Put stone between you, or strike it while it pipes.": "Seine Flöten pfeifen, und der Geist folgt ihnen. Bringt Stein zwischen euch, oder schlagt zu, solange es pfeift.",
    "Its arms beckon, and the body follows them to the water. Walk away against it: it cannot hold one who keeps walking.": "Seine Arme winken, und der Körper folgt ihnen zum Wasser hin. Geht dagegen an: Wer weitergeht, den kann es nicht halten.",
    "Come into its arms and they close and draw you under; no guard holds them. Roll back out as they rise.": "Kommt in seine Arme, und sie schließen sich und ziehen euch hinab; kein Block hält sie. Rollt zurück hinaus, wenn sie sich heben.",
  },
  being_from_beyond: {
    "It launches itself and closes over you, as the things beyond devour one another. No guard holds it; roll as it gathers.": "Es wirft sich auf euch und schließt sich über euch, wie die Dinge von jenseits einander verschlingen. Kein Block hält es; rollt, wenn es sich sammelt.",
    "Its whole mass quivers out all round it at once. Step back past its reach, or roll through it.": "Seine ganze Masse zuckt auf einmal rings um es hervor. Tretet über seine Reichweite hinaus zurück, oder rollt hindurch.",
  },
  deep_one: {
    "One long webbed paw rakes across from its crouch, the claws first. Guard it, or step back a pace.": "Eine lange Schwimmhautpfote harkt aus der Hocke herüber, die Krallen voran. Blockt sie, oder tretet einen Schritt zurück.",
    "Both paws seize, and it hops back toward the water with what they hold. No guard holds it: roll as the paws go wide.": "Beide Pfoten packen zu, und er hüpft mit dem, was sie halten, zurück zum Wasser. Kein Block hält ihn: Rollt weg, wenn die Pfoten weit ausholen.",
    "Both arms flail down at you, then it hops in and comes down on all four. Guard the arms, and roll the fall.": "Beide Arme schlagen auf euch herab, dann hüpft er heran und kommt auf allen vieren nieder. Blockt die Arme, und rollt beim Fall.",
    "It drops to all four and hops at you, the paws first. Roll aside as it gathers itself.": "Er lässt sich auf alle viere fallen und hüpft auf euch zu, die Pfoten voran. Rollt zur Seite, wenn er sich sammelt.",
    "Its throat swells and the gills stand out: a gout of sea-water follows. Keep moving and it falls behind you.": "Seine Kehle schwillt und die Kiemen stellen sich auf: Ein Schwall Meerwasser folgt. Bleibt in Bewegung, und er fällt hinter euch.",
    "It throws its head back and bays, and the mind reels. Put stone between you, or strike it as it bays.": "Er wirft den Kopf zurück und bellt, und der Geist taumelt. Bringt Stein zwischen euch, oder schlagt zu, während er bellt.",
  },
  innsmouth_hybrid: {
    "The huge hand swings across, the short fingers curled into the palm. Guard it; it is quick, not heavy.": "Die riesige Hand schwingt herüber, die kurzen Finger in die Handfläche gekrümmt. Blockt sie; sie ist schnell, nicht schwer.",
    "Both large hands close on you, and no guard holds them. Roll away as they rise.": "Beide großen Hände schließen sich um euch, und kein Block hält sie. Rollt weg, wenn sie sich heben.",
    "Two firm knocks of the fist, then its whole weight at the shoulder. Guard the knocks, and roll the battering.": "Zwei feste Schläge mit der Faust, dann sein ganzes Gewicht mit der Schulter. Blockt die Schläge, und rollt beim Rammen.",
    "The knocking turns to a battering: its whole weight comes in at the shoulder, a breath late. Roll it, then strike.": "Das Klopfen wird zum Rammen: Sein ganzes Gewicht kommt mit der Schulter, einen Atemzug später. Rollt, dann schlagt zu.",
    "It swings a lantern back and flings it underhand; it comes down where you stood. Keep moving and it falls behind you.": "Er schwingt eine Laterne zurück und schleudert sie von unten; sie fällt, wo ihr standet. Bleibt in Bewegung, und sie fällt hinter euch.",
    "It croaks and jabbers in its guttural patois, and the mind goes with it. Put stone between you, or strike it quiet.": "Er krächzt und plappert in seinem kehligen Kauderwelsch, und der Geist geht mit. Bringt Stein zwischen euch, oder schlagt ihn stumm.",
  },
  dagon_priest: {
    "A webbed paw sweeps out of the wide sleeve. It is light: guard it, or step back.": "Eine Schwimmhautpfote fegt aus dem weiten Ärmel. Sie ist leicht: Blockt sie, oder tretet zurück.",
    "It crouches and hops onto you, the robes flung out. Step aside as it crouches, then strike.": "Er duckt sich und hüpft auf euch, die Gewänder ausgeworfen. Tretet zur Seite, wenn er sich duckt, dann schlagt zu.",
    "Both robed arms come down over you, then it bows and drives the tiara's peak in. Guard the arms, and roll the bow.": "Beide verhüllten Arme kommen über euch herab, dann verneigt er sich und treibt die Spitze der Tiara hinein. Blockt die Arme, und rollt bei der Verneigung.",
    "Its bow ends its blows: the tiara's peak driven down, a breath late. Roll it, then strike its back.": "Seine Verneigung beendet seine Schläge: die Spitze der Tiara herabgetrieben, einen Atemzug später. Rollt, dann schlagt in seinen Rücken.",
    "It drops its lead charm and prays; a Deep One comes up where it falls. Strike while it prays, or make ready for two.": "Er lässt sein bleiernes Amulett fallen und betet; ein Tiefer steigt auf, wo es fällt. Schlagt zu, während er betet, oder macht euch auf zwei gefasst.",
    "The Order's howling takes the mind. Put a wall between you, or strike the singer quiet.": "Das Heulen des Ordens nimmt den Geist. Bringt eine Mauer zwischen euch, oder schlagt den Sänger stumm.",
    "It points, and the sea rises under your feet a moment later. When the ground darkens, leave it.": "Er zeigt, und das Meer steigt einen Augenblick später unter euren Füßen. Wenn der Boden dunkel wird, verlasst ihn.",
  },
  martense_degenerate: { // (2026-12-08, Phase 11)
    "Its snout drops forward and the yellow fangs snap at your face. Guard it; it is quick, not heavy.": "Seine Schnauze fällt vor, und die gelben Fänge schnappen nach eurem Gesicht. Blockt sie; sie sind schnell, nicht schwer.",
    "It rears and rakes one heavy clawed arm wide across you. Roll in under the arm as it comes.": "Er richtet sich auf und harkt einen schweren Klauenarm weit über euch. Rollt unter den Arm hinein, wenn er kommt.",
    "Its talons tear from the left, then the right, then it comes in with the teeth. Guard the claws; roll the teeth.": "Seine Krallen reißen von links, dann von rechts, dann kommt er mit den Zähnen. Blockt die Klauen; rollt bei den Zähnen.",
    "It ends its tearing teeth first, to worry and chew, a breath late. Roll it, then strike while it chews.": "Er beendet sein Reißen mit den Zähnen voran, um zu zerren und zu kauen, einen Atemzug später. Rollt, dann schlagt zu, während er kaut.",
    "It drops flat on all fours and springs in low, talons first. Roll aside as it flattens, and it lands past you.": "Er wirft sich flach auf alle viere und springt tief heran, die Krallen voran. Rollt zur Seite, wenn er sich duckt, und er landet hinter euch.",
    "It rakes up a clod of its burrow and heaves it high; it falls where you stood. You hear it dig: keep moving.": "Er scharrt einen Klumpen aus seinem Bau und schleudert ihn hoch; er fällt, wo ihr standet. Ihr hört ihn graben: bleibt in Bewegung.",
    "It freezes and stares, one eye blue, one brown, and makes no sound. Break its sight, or strike it where it crouches.": "Er erstarrt und starrt, ein Auge blau, eines braun, und gibt keinen Laut. Brecht seinen Blick, oder schlagt ihn, wo er kauert.",
  },
  mi_go: { // (2026-12-11, Phase 11)
    "It cocks one forelimb aside and its saw-toothed nipper shears across. Guard it; it is quick, not heavy.": "Er winkelt eine Vordergliedmaße seitlich an, und seine sägezahnige Zange schert quer herüber. Blockt sie; sie ist schnell, nicht schwer.",
    "It rears on its hindmost legs and spreads both nippers wide to bear you off alive. No guard holds it; roll.": "Er bäumt sich auf seine hintersten Beine und spreizt beide Zangen weit, um euch lebend fortzutragen. Kein Block hält das; rollt.",
    "Its upper limbs clatter out like horn, then both nippers clap in. Guard the clatter; roll the clap.": "Seine oberen Gliedmaßen klappern hervor wie Horn, dann schlagen beide Zangen zusammen. Blockt das Klappern; rollt vor dem Zuschlagen.",
    "After the clatter both nippers clap in on you, a breath late. Roll it, then strike its soft back.": "Nach dem Klappern schlagen beide Zangen auf euch zusammen, einen Atemzug später. Rollt, dann schlagt auf seinen weichen Rücken.",
    "Its fungoid back heaves with a wet hiss; a nipper plucks a pod of pink spores from it and flings it. Step aside.": "Sein pilziger Rücken hebt sich mit nassem Zischen; eine Schere pflückt eine Kapsel rosa Sporen daraus und schleudert sie. Weicht aus.",
    "Its head flashes colour on colour and it buzzes like some vast insect. Break its line, or strike it quiet.": "Sein Kopf blitzt in Farbe um Farbe, und er summt wie ein riesiges Insekt. Brecht seine Sicht, oder schlagt ihn stumm.",
  },
  thousand_young: { // (2026-12-08, Phase 11)
    "Its blunt front darts at you and the hidden maw snaps shut. Guard it; it is quick, not heavy.": "Seine stumpfe Front schnellt vor, und das verborgene Maul schnappt zu. Blockt es; es ist schnell, nicht schwer.",
    "It braces on all four legs and the tentacles on its back whip wide across its front. Step back, or roll under.": "Es stemmt sich auf alle vier Beine, und die Tentakel seines Rückens peitschen weit über seine Front. Tretet zurück, oder rollt darunter durch.",
    "A cloven forefoot slams down, then it rears and crashes down on both. Guard the first; roll the second.": "Ein gespaltener Vorderhuf kracht nieder, dann bäumt es sich auf und stürzt auf beide herab. Blockt den ersten; rollt beim zweiten.",
    "It rears after the first hoof and comes down on both, a breath late. Roll it, then strike its flank.": "Nach dem ersten Huf bäumt es sich auf und kommt auf beide herab, einen Atemzug später. Rollt, dann schlagt in seine Flanke.",
    "Its brow drops, the tentacles lie back, and it charges on its hooves. Roll aside late, and it thunders past.": "Seine Stirn senkt sich, die Tentakel legen sich zurück, und es stürmt auf seinen Hufen heran. Rollt spät zur Seite, und es donnert vorbei.",
    "It hunkers low and retches black ichor at you, which lies a while where it falls. Keep moving, and keep out of it.": "Es duckt sich tief und würgt euch einen schwarzen Schwall Ichor entgegen, der eine Weile liegt, wo er fällt. Bleibt in Bewegung, und meidet ihn.",
    "It lifts its front, gapes and brays, the call of the Black Goat of the Woods. Get behind stone, or strike it quiet.": "Es hebt seine Front, reißt das Maul auf und blökt, der Ruf der Schwarzen Ziege der Wälder. Bringt Stein zwischen euch, oder schlagt es stumm.",
  },
  winged_hybrid: {
    "The long bare neck darts and the hooked beak tears once. Guard it; it is quick, not heavy.": "Der lange nackte Hals schnellt vor, und der Hakenschnabel reißt einmal. Blockt ihn; er ist schnell, nicht schwer.",
    "It heaves up on both wings and flops its whole weight down on you. Roll out from under as the wings go up.": "Er stemmt sich auf beiden Schwingen hoch und lässt sein ganzes Gewicht auf euch plumpsen. Rollt unter ihm hervor, wenn die Schwingen steigen.",
    "It hops and the webbed feet rake at you, then a wing comes round, the claw at its wrist. Guard the feet; roll the wing.": "Er hüpft, und die Schwimmfüße harken nach euch, dann kommt ein Flügel herum, die Kralle am Gelenk. Blockt die Füße; rollt beim Flügel.",
    "The wing comes round after the feet, the hooked claw at its wrist, a breath late. Roll it, then strike.": "Der Flügel kommt nach den Füßen herum, die Hakenkralle am Gelenk, einen Atemzug später. Rollt, dann schlagt zu.",
    "It beats up heavily and comes down on you feet first. A shot brings it down; else roll as it drops.": "Er schlägt sich schwer empor und kommt mit den Füßen voran auf euch herab. Ein Schuss holt ihn herunter; sonst rollt, wenn er fällt.",
    "Its neck pumps and it throws up a foul mess at you, which lies a while where it falls. Keep moving, and keep out of it.": "Sein Hals pumpt, und er würgt euch einen fauligen Brei entgegen, der eine Weile liegt, wo er fällt. Bleibt in Bewegung, und meidet ihn.",
    "It spreads its wings and shrieks, a sound no sound brain will remember. Put stone between you, or strike it quiet.": "Er breitet die Schwingen und kreischt, ein Laut, den kein gesunder Verstand behält. Bringt Stein zwischen euch, oder schlagt ihn stumm.",
  },
};
