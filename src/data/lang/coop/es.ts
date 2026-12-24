/** Las palabras del juego a dos, en español (coop/en.ts). */

import type { CoopKey } from './en';

export const ES_COOP: Readonly<Record<CoopKey, string>> = {
  'pause.coop': 'Compañero',
  'coop.title': 'COMPAÑERO',
  'coop.note': 'Tu compañero juega en la misma pantalla y comparte tus niveles, armas y Ecos. Tiene su propia arma equipada, revólver, reactivo y fijación de objetivo. Tú manejas la cámara, el mapa, los Signos Arcanos y las conversaciones. Si cae, mantén {interact} a su lado antes de que se desangre.',
  'coop.call': 'Llamar a un compañero',
  'coop.waiting': 'Pulsa {interact} o {pause} en el mando de tu compañero…',
  'coop.noPad': 'Conecta un mando para tu compañero y pulsa uno de sus botones. Cada jugador que use un mando necesita el suyo.',
  'coop.dismiss': 'Despedir al compañero',
  'coop.holds': 'El compañero sostiene {pad}.',
  'coop.lost': 'No se oye el mando del compañero. Vuelve a conectarlo, o despídelo.',
  'coop.controls': 'SU MANDO',
  'coop.controlsLine': '{light} ataque ligero · {heavy} ataque fuerte · {block} bloquear · {parry} parar · {dodge} rodar, mantén para correr · {shoot} disparar · Cruceta ← recargar · {heal} reactivo · {lock} fijar blanco, mueve la palanca derecha para cambiar · Cruceta → siguiente arma · {pause} pausa',
  'coop.harder': 'Con un compañero en pie, cada enemigo y cada horror tiene el doble de vida.',
  'coop.n.joined': 'UN COMPAÑERO SE UNE AL SUEÑO',
  'coop.n.left': 'EL COMPAÑERO DESPIERTA Y SE VA',
  'coop.n.downed': 'COMPAÑERO CAÍDO · ACÉRCATE PARA REANIMARLO',
  'coop.n.raised': 'TU COMPAÑERO SE LEVANTA',
  'coop.n.bledOut': 'TU COMPAÑERO SE HUNDE EN EL SUEÑO',
  'coop.n.returned': 'TU COMPAÑERO REGRESA',
  'coop.n.lost': 'EL MANDO DEL COMPAÑERO SE HA PERDIDO',
  'coop.n.found': 'EL MANDO DEL COMPAÑERO HA VUELTO',
  'coop.raise': 'MANTÉN {key} · REANIMAR AL COMPAÑERO',
  'coop.tag': 'II',
  'coop.bleeding': 'SE DESANGRA · {n}',
  'coop.away': 'REGRESA EN {n}',
  'coop.aboard': 'A BORDO',
};
