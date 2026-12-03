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
    "The knife in its hand comes across, quick and short. Guard it; there is little weight behind it.": "El cuchillo que empuña cruza, rápido y corto. Bloquéalo; lleva poco peso detrás.",
    "It raises the knife in both hands, as for a sacrifice; it comes down late and straight. Step aside, then strike.": "Alza el cuchillo con las dos manos, como para un sacrificio; baja tarde y recto. Hazte a un lado, y luego golpea.",
    "Its rite turns from left to right: a cut, a cut back, then a leap and a stab. Guard the cuts, and roll the leap.": "Su rito gira de izquierda a derecha: un tajo, un tajo de vuelta, y luego un salto y una puñalada. Bloquea los tajos, y rueda el salto.",
    "The rite ends in a leap and a stab, a breath late. Roll as it leaves the ground, then strike as it lands.": "El rito acaba en un salto y una puñalada, un suspiro después. Rueda cuando deje el suelo, y golpea cuando caiga.",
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
    "A hundred mouths gnaw as the swarm runs over your feet. Roll out of it, and strike while it mills.": "Cien bocas roen mientras el enjambre te corre por los pies. Rueda fuera de él, y golpea mientras se arremolina.",
  },
  moon_bog_wraith: {
    "Its flutes pipe and the mind follows them. Put stone between you, or strike it while it pipes.": "Sus flautas suenan y la mente las sigue. Pon piedra entre los dos, o golpéalo mientras toca.",
    "Its arms beckon, and the body follows them to the water. Walk away against it: it cannot hold one who keeps walking.": "Sus brazos llaman, y el cuerpo los sigue hacia el agua. Aléjate andando: no puede retener a quien sigue caminando.",
    "Come into its arms and they close and draw you under; no guard holds them. Roll back out as they rise.": "Entra en sus brazos y se cierran y te arrastran al fondo; ningún bloqueo los detiene. Rueda fuera cuando se alcen.",
  },
  being_from_beyond: {
    "It launches itself and closes over you, as the things beyond devour one another. No guard holds it; roll as it gathers.": "Se lanza sobre ti y se cierra encima, como las cosas del más allá se devoran entre sí. Ningún bloqueo lo detiene; rueda cuando se recoja.",
    "Its filaments quiver out all round it at once. Step back past their reach, or roll through them.": "Sus filamentos tiemblan hacia fuera a su alrededor, todos a la vez. Retrocede más allá de su alcance, o rueda a través de ellos.",
  },
};
