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
  'coop.n.joined': "Un compañero se une al sueño",
  'coop.n.left': "El compañero despierta y se va",
  'coop.n.downed': "Compañero caído · Acércate para reanimarlo",
  'coop.n.raised': "Tu compañero se levanta",
  'coop.n.bledOut': "Tu compañero se hunde en el sueño",
  'coop.n.returned': "Tu compañero regresa",
  'coop.n.lost': "El mando del compañero se ha perdido",
  'coop.n.found': "El mando del compañero ha vuelto",
  'coop.raise': "Mantén {interact} para reanimar al compañero",
  'coop.tag': 'II',
  'coop.bleeding': "Se desangra · {n}",
  'coop.away': "Regresa en {n}",
  'coop.aboard': "A bordo",
};
