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
    "It wrenches a stone from the wall and heaves it high; it falls where you stood. Keep moving when you hear it.": "Arranca una piedra del muro y la alza en alto; cae donde estabas. Sigue moviéndote cuando lo oigas.",
    "The scream of the dead takes the mind, not the body. Put a wall between you, or strike it while it screams.": "El grito de los muertos toma la mente, no el cuerpo. Pon un muro entre los dos, o golpéalo mientras grita.",
  },
};
