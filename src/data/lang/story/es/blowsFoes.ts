/**
 * How each standard enemy's own blows are met (2026-12-02; data/foeMoves.ts, the lines under UNMADE), by the creature in Spanish.
 * Kept apart from the horrors' (blowsMore.ts) as the tiers are written.
 */

import type { StoryTable } from '..';

export const ES_BLOWSFOES: StoryTable = {
  ghoul: {
    "The jaws come straight and quick, with no swing to warn of them. Guard, or keep a pace further off than it likes.": "Las fauces llegan rectas y rápidas, sin vuelo que las anuncie. Bloquea, o quédate un paso más lejos de lo que le gusta.",
    "Both arms rake from its right round to its left. Roll into them as they come, not away, and you are through.": "Los dos brazos rastrillan desde su derecha hasta su izquierda. Rueda hacia ellos cuando vengan, no al contrario, y los habrás pasado.",
    "It worries its prey: a rake, a backhand, then a pounce with the teeth. Guard the two claws, and roll the pounce.": "Zarandea a su presa: un zarpazo, un revés y luego un salto con los dientes. Bloquea las dos garras, y rueda el salto.",
    "The pounce that ends its worrying is the heavy one, a breath late. Roll it, then strike while it gathers itself.": "El salto que acaba su zarandeo es el golpe pesado, un suspiro después. Ruédalo, y golpea mientras se rehace.",
    "It drops to all fours and bounds, the teeth last. Roll aside as its hands leave the ground, and it lands past you.": "Se deja caer a cuatro patas y salta, los dientes al final. Rueda a un lado cuando sus manos dejen el suelo, y caerá más allá de ti.",
    "It claws a bone from the ground and hurls it. You hear it dig: turn, and step off the line of the throw.": "Arranca un hueso de la tierra y lo arroja. Lo oyes escarbar: vuélvete, y sal de la línea del tiro.",
    "Its meeping and glibbering take the mind, not the body. Put stone between you, or strike it while it cries.": "Sus gañidos y su farfulla toman la mente, no el cuerpo. Pon piedra entre los dos, o golpéalo mientras grita.",
  },
  reanimated_corpse: {
    "One hand claws down across you, quick and light: so it clawed the watchman. Guard it, or step back a pace.": "Una mano te araña de arriba abajo, rápida y ligera: así desgarró al vigilante. Bloquea, o retrocede un paso.",
    "Both arms reach to seize and tear, and no guard holds them. Roll away as its hands open.": "Los dos brazos se tienden para agarrar y desgarrar, y ningún bloqueo los detiene. Rueda lejos cuando sus manos se abran.",
    "It hammers both fists down as on a door, then beats its head into you. Guard the fists; roll the head.": "Descarga los dos puños como contra una puerta, y luego te embiste con la cabeza. Bloquea los puños; rueda la cabeza.",
    "It wrenches a stone from the ground and heaves it high; it falls where you stood. Keep moving when you hear it.": "Arranca una piedra del suelo y la alza en alto; cae donde estabas. Sigue moviéndote cuando lo oigas.",
    "The scream of the dead takes the mind, not the body. Put a wall between you, or strike it while it screams.": "El grito de los muertos toma la mente, no el cuerpo. Pon un muro entre los dos, o golpéalo mientras grita.",
  },
  cthulhu_cultist: {
    "Its fist comes across, wild and short. Guard it; there is little weight behind it.": "Su puño cruza, salvaje y corto. Bloquéalo; lleva poco peso detrás.",
    "It raises both fists over its head and clubs them down, late and straight. Step aside, then strike.": "Alza los dos puños sobre la cabeza y los descarga, tarde y recto. Hazte a un lado, y luego golpea.",
    "Its rite turns left to right: a blow, a blow back, then a leap and a fist driven down. Guard the blows, roll the leap.": "Su rito gira de izquierda a derecha: un golpe, un golpe de vuelta, y luego un salto y un puño que cae. Bloquea los golpes, y rueda el salto.",
    "The rite ends in a leap and a fist driven down, a breath late. Roll as it leaves the ground, then strike as it lands.": "El rito acaba en un salto y un puño que cae, un suspiro después. Rueda cuando deje el suelo, y golpea cuando caiga.",
    "It runs at you shoulder first, to jostle you off your feet. Roll aside as it starts its run.": "Corre hacia ti con el hombro por delante, para tirarte al suelo. Rueda a un lado cuando arranque.",
    "The chant it cannot pronounce takes the mind. Put a wall between you, or cut it short.": "El cántico que no sabe pronunciar toma la mente. Pon un muro entre los dos, o córtalo.",
    "It howls in its frenzy, and the mind reels. You hear it bellow first: put stone between you, or strike it as it howls.": "Aúlla en su frenesí, y la mente se tambalea. Lo oyes bramar primero: pon piedra entre los dos, o golpéalo mientras aúlla.",
  },
  exham_troglodyte: {
    "It gnaws low and quick from all fours, as the drove gnawed the bones of its pens. Guard low, or step back a pace.": "Roe bajo y rápido a cuatro patas, como la manada roía los huesos de sus corrales. Bloquea bajo, o retrocede un paso.",
    "It seizes and drags you down to feed, and no guard holds it. Roll away as its arms open.": "Te agarra y te arrastra al suelo para comer, y ningún bloqueo lo detiene. Rueda lejos cuando abra los brazos.",
    "In its frenzy it flails both arms down, then falls on you with its teeth. Guard the arms, and roll the fall.": "En su frenesí descarga los dos brazos, y luego cae sobre ti con los dientes. Bloquea los brazos, y rueda la caída.",
    "It gibbers in the speech its kind has lost, and the mind goes with it. Put stone between you, or strike it quiet.": "Farfulla en la lengua que su especie perdió, y la mente se va con ella. Pon piedra entre los dos, o golpéalo hasta callarlo.",
    "It lobs a gnawed skull from the heaps; it comes down where you stood. Keep moving and it falls behind you.": "Lanza un cráneo roído de los montones; cae donde estabas. Sigue moviéndote, y caerá detrás de ti.",
  },
  rat_swarm: {
    "Lean jaws gnaw as the swarm runs over your feet. Roll out of it, and strike while it mills.": "Fauces flacas roen mientras el enjambre te corre por los pies. Rueda fuera de él, y golpea mientras se arremolina.",
  },
  moon_bog_wraith: {
    "Its flutes pipe and the mind follows them. Put stone between you, or strike it while it pipes.": "Sus flautas suenan y la mente las sigue. Pon piedra entre los dos, o golpéalo mientras toca.",
    "Its arms beckon, and the body follows them to the water. Walk away against it: it cannot hold one who keeps walking.": "Sus brazos llaman, y el cuerpo los sigue hacia el agua. Aléjate andando: no puede retener a quien sigue caminando.",
    "Come into its arms and they close and draw you under; no guard holds them. Roll back out as they rise.": "Entra en sus brazos y se cierran y te arrastran al fondo; ningún bloqueo los detiene. Rueda fuera cuando se alcen.",
  },
  being_from_beyond: {
    "It launches itself and closes over you, as the things beyond devour one another. No guard holds it; roll as it gathers.": "Se lanza sobre ti y se cierra encima, como las cosas del más allá se devoran entre sí. Ningún bloqueo lo detiene; rueda cuando se recoja.",
    "Its whole mass quivers out all round it at once. Step back past its reach, or roll through it.": "Toda su masa tiembla de golpe a su alrededor. Retrocede fuera de su alcance, o rueda a través.",
  },
  deep_one: {
    "One long webbed paw rakes across from its crouch, the claws first. Guard it, or step back a pace.": "Una larga zarpa palmeada barre de lado desde su agazapamiento, las garras por delante. Bloquéala, o retrocede un paso.",
    "Both paws seize, and it hops back toward the water with what they hold. No guard holds it: roll as the paws go wide.": "Las dos zarpas agarran, y salta hacia atrás, hacia el agua, con lo que sujetan. Ningún bloqueo lo detiene: rueda lejos cuando abra las zarpas.",
    "Both arms flail down at you, then it hops in and comes down on all four. Guard the arms, and roll the fall.": "Los dos brazos se agitan sobre ti, y luego salta y cae a cuatro patas. Bloquea los brazos, y rueda la caída.",
    "It drops to all four and hops at you, the paws first. Roll aside as it gathers itself.": "Se deja caer a cuatro patas y salta hacia ti, las zarpas por delante. Rueda a un lado cuando se recoja.",
    "Its throat swells and the gills stand out: a gout of sea-water follows. Keep moving and it falls behind you.": "Se le hincha la garganta y se le erizan las branquias: sigue un chorro de agua de mar. No te detengas y caerá detrás de ti.",
    "It throws its head back and bays, and the mind reels. Put stone between you, or strike it as it bays.": "Echa la cabeza atrás y aúlla, y la mente se tambalea. Pon piedra entre los dos, o golpéalo mientras aúlla.",
  },
  innsmouth_hybrid: {
    "The huge hand swings across, the short fingers curled into the palm. Guard it; it is quick, not heavy.": "La enorme mano barre de lado, los dedos cortos curvados en la palma. Bloquéala; es rápida, no pesada.",
    "Both large hands close on you, and no guard holds them. Roll away as they rise.": "Las dos grandes manos se cierran sobre ti, y ningún bloqueo las detiene. Rueda lejos cuando se alcen.",
    "Two firm knocks of the fist, then its whole weight at the shoulder. Guard the knocks, and roll the battering.": "Dos golpes firmes con el puño, y luego todo su peso con el hombro. Bloquea los golpes, y rueda la embestida.",
    "The knocking turns to a battering: its whole weight comes in at the shoulder, a breath late. Roll it, then strike.": "Los golpes se vuelven embestida: todo su peso llega con el hombro, un suspiro después. Ruédala, y golpea.",
    "It swings a lantern back and flings it underhand; it comes down where you stood. Keep moving and it falls behind you.": "Echa atrás un farol y lo lanza por lo bajo; cae donde estabas. No te detengas y caerá detrás de ti.",
    "It croaks and jabbers in its guttural patois, and the mind goes with it. Put stone between you, or strike it quiet.": "Croa y farfulla en su jerga gutural, y la mente se va con ella. Pon piedra entre los dos, o golpéalo hasta callarlo.",
  },
  dagon_priest: {
    "A webbed paw sweeps out of the wide sleeve. It is light: guard it, or step back.": "Una zarpa palmeada barre desde la ancha manga. Es ligera: bloquéala, o retrocede.",
    "It crouches and hops onto you, the robes flung out. Step aside as it crouches, then strike.": "Se agacha y salta sobre ti, las vestiduras al aire. Apártate cuando se agache, y golpea.",
    "Both robed arms come down over you, then it bows and drives the tiara's peak in. Guard the arms, and roll the bow.": "Los dos brazos envueltos caen sobre ti, y luego se inclina y clava la punta de la tiara. Bloquea los brazos, y rueda la reverencia.",
    "Its bow ends its blows: the tiara's peak driven down, a breath late. Roll it, then strike its back.": "Su reverencia acaba sus golpes: la punta de la tiara clavada, un suspiro después. Ruédala, y golpea su espalda.",
    "It drops its lead charm and prays; a Deep One comes up where it falls. Strike while it prays, or make ready for two.": "Deja caer su amuleto de plomo y reza; un Profundo surge donde cae. Golpéalo mientras reza, o prepárate para dos.",
    "The Order's howling takes the mind. Put a wall between you, or strike the singer quiet.": "El aullido de la Orden toma la mente. Pon un muro entre los dos, o haz callar al cantor.",
    "It points, and the sea rises under your feet a moment later. When the ground darkens, leave it.": "Señala, y el mar sube bajo tus pies un instante después. Cuando el suelo se oscurezca, sal de él.",
  },
  martense_degenerate: { // (2026-12-08, Phase 11)
    "Its snout drops forward and the yellow fangs snap at your face. Guard it; it is quick, not heavy.": "Su hocico cae hacia delante y los colmillos amarillos chasquean contra vuestra cara. Bloquead; es rápido, no pesado.",
    "It rears and rakes one heavy clawed arm wide across you. Roll in under the arm as it comes.": "Se alza y rastrilla un pesado brazo con garras de lado a lado. Rodad bajo el brazo cuando llegue.",
    "Its talons tear from the left, then the right, then it comes in with the teeth. Guard the claws; roll the teeth.": "Sus garras desgarran por la izquierda, luego por la derecha, y luego entra con los dientes. Bloquead las garras; rodad ante los dientes.",
    "It ends its tearing teeth first, to worry and chew, a breath late. Roll it, then strike while it chews.": "Acaba su desgarro con los dientes por delante, para morder y masticar, un aliento más tarde. Rodad, y golpead mientras mastica.",
    "It drops flat on all fours and springs in low, talons first. Roll aside as it flattens, and it lands past you.": "Se tira a cuatro patas y salta bajo, con las garras por delante. Rodad a un lado cuando se aplaste, y caerá más allá de vosotros.",
    "It rakes up a clod of its burrow and heaves it high; it falls where you stood. You hear it dig: keep moving.": "Arranca un terrón de su madriguera y lo lanza alto; cae donde estabais. Lo oís escarbar: seguid moviéndoos.",
    "It freezes and stares, one eye blue, one brown, and makes no sound. Break its sight, or strike it where it crouches.": "Se queda inmóvil y mira, un ojo azul y otro castaño, sin hacer ruido. Romped su mirada, o golpeadlo donde se agazapa.",
  },
  mi_go: { // (2026-12-11, Phase 11)
    "It cocks one forelimb aside and its saw-toothed nipper shears across. Guard it; it is quick, not heavy.": "Dobla un miembro delantero a un lado y su pinza de dientes de sierra corta de través. Bloquead; es rápida, no pesada.",
    "It rears on its hindmost legs and spreads both nippers wide to bear you off alive. No guard holds it; roll.": "Se alza sobre sus patas traseras y abre ambas pinzas para llevaros vivos. Ningún bloqueo lo para; rodad.",
    "Its upper limbs clatter out like horn, then both nippers clap in. Guard the clatter; roll the clap.": "Sus miembros superiores repiquetean como cuerno y luego ambas pinzas se cierran. Bloquead el repiqueteo; rodad ante las pinzas.",
    "After the clatter both nippers clap in on you, a breath late. Roll it, then strike its soft back.": "Tras el repiqueteo ambas pinzas se cierran sobre vosotros, un instante después. Rodad, luego golpead su blanda espalda.",
    "Its fungoid back heaves with a wet hiss; a nipper plucks a pod of pink spores from it and flings it. Step aside.": "Su espalda fungosa se hincha con un siseo húmedo; una pinza arranca de ella una vaina de esporas rosadas y la arroja. Apartaos.",
    "Its head flashes colour on colour and it buzzes like some vast insect. Break its line, or strike it quiet.": "Su cabeza destella color tras color y zumba como un insecto enorme. Romped su línea, o golpeadlo hasta acallarlo.",
  },
  thousand_young: { // (2026-12-08, Phase 11)
    "Its blunt front darts at you and the hidden maw snaps shut. Guard it; it is quick, not heavy.": "Su frente roma se lanza contra vosotros y la boca oculta se cierra de golpe. Bloquead; es rápido, no pesado.",
    "It braces on all four legs and the tentacles on its back whip wide across its front. Step back, or roll under.": "Se afianza sobre sus cuatro patas y los tentáculos de su lomo azotan de lado a lado ante él. Retroceded, o rodad por debajo.",
    "A cloven forefoot slams down, then it rears and crashes down on both. Guard the first; roll the second.": "Una pezuña hendida delantera golpea el suelo, luego se encabrita y cae sobre ambas. Bloquead la primera; rodad ante la segunda.",
    "It rears after the first hoof and comes down on both, a breath late. Roll it, then strike its flank.": "Tras la primera pezuña se encabrita y cae sobre ambas, un instante después. Rodad, luego golpead su flanco.",
    "Its brow drops, the tentacles lie back, and it charges on its hooves. Roll aside late, and it thunders past.": "Baja la frente, los tentáculos se tienden hacia atrás y carga sobre sus pezuñas. Rodad a un lado en el último momento, y pasará de largo atronando.",
    "It hunkers low and retches black ichor at you, which lies a while where it falls. Keep moving, and keep out of it.": "Se agazapa y os vomita un chorro negro de icor, que queda un rato donde cae. Seguid moviéndoos, y no lo piséis.",
    "It lifts its front, gapes and brays, the call of the Black Goat of the Woods. Get behind stone, or strike it quiet.": "Alza la frente, abre la boca y bala, la llamada de la Cabra Negra de los Bosques. Poned piedra entre vosotros, o golpeadlo hasta silenciarlo.",
  },
  winged_hybrid: {
    "The long bare neck darts and the hooked beak tears once. Guard it; it is quick, not heavy.": "El largo cuello pelado se dispara y el pico ganchudo desgarra una vez. Bloquéalo; es rápido, no pesado.",
    "It heaves up on both wings and flops its whole weight down on you. Roll out from under as the wings go up.": "Se alza sobre ambas alas y deja caer todo su peso sobre ti. Rueda para salir de debajo cuando suban las alas.",
    "It hops and the webbed feet rake at you, then a wing comes round, the claw at its wrist. Guard the feet; roll the wing.": "Salta y las patas palmeadas te rastrillan, luego un ala da la vuelta, con la garra en la muñeca. Bloquea las patas; rueda el ala.",
    "The wing comes round after the feet, the hooked claw at its wrist, a breath late. Roll it, then strike.": "El ala da la vuelta tras las patas, la garra ganchuda en la muñeca, un respiro tarde. Ruédala, y luego golpea.",
    "It beats up heavily and comes down on you feet first. A shot brings it down; else roll as it drops.": "Se eleva con pesados aletazos y cae sobre ti con las patas por delante. Un disparo lo derriba; si no, rueda cuando baje.",
    "Its neck pumps and it throws up a foul mess at you, which lies a while where it falls. Keep moving, and keep out of it.": "Su cuello bombea y te vomita una masa inmunda, que queda un rato donde cae. Sigue moviéndote, y no la pises.",
    "It spreads its wings and shrieks, a sound no sound brain will remember. Put stone between you, or strike it quiet.": "Abre las alas y chilla, un sonido que ningún cerebro sano recordará. Pon piedra entre vosotros, o hazlo callar a golpes.",
  },
};
