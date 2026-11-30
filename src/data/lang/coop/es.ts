/** Las palabras del juego a dos, en español (coop/en.ts). */

import type { CoopKey } from './en';

export const ES_COOP: Readonly<Record<CoopKey, string>> = {
  'pause.coop': 'Compañero',
  'coop.title': 'COMPAÑERO',
  'coop.note': 'Un segundo soñador ante esta pantalla, con su propio mando. Comparte tus niveles, tus armas y tus Ecos; el arma en su mano, su revólver, su Reactivo y su objetivo son suyos. La cámara, el mapa, los signos y la gente son tuyos. Abatido, se desangra si no te arrodillas a su lado manteniendo {interact}.',
  'coop.call': 'Llamar a un compañero',
  'coop.waiting': 'Pulsa A o Start en el segundo mando…',
  'coop.noPad': 'Aún no se oye un segundo mando: conecta uno y pulsa un botón en él. Si juegas con mando, el compañero necesita otro.',
  'coop.dismiss': 'Despedir al compañero',
  'coop.holds': 'El compañero sostiene {pad}.',
  'coop.lost': 'No se oye el mando del compañero. Vuelve a conectarlo, o despídelo.',
  'coop.controls': 'SU MANDO',
  'coop.controlsLine': 'RB, RT golpear · LB guardia · LT desviar · B rodar, mantener para correr · X revólver · cruceta ← recargar · Y Reactivo · R3 fijar, stick derecho para cambiar · cruceta → arma siguiente · Start pausa',
  'coop.harder': 'Con un compañero en pie, cada enemigo y cada horror tiene el doble de vida.',
  'coop.n.joined': 'UN COMPAÑERO SE UNE AL SUEÑO',
  'coop.n.left': 'EL COMPAÑERO DESPIERTA Y SE VA',
  'coop.n.downed': 'TU COMPAÑERO HA CAÍDO · ARRODÍLLATE A SU LADO',
  'coop.n.raised': 'TU COMPAÑERO SE LEVANTA',
  'coop.n.bledOut': 'TU COMPAÑERO SE HUNDE EN EL SUEÑO',
  'coop.n.returned': 'TU COMPAÑERO REGRESA',
  'coop.n.lost': 'EL MANDO DEL COMPAÑERO SE HA PERDIDO',
  'coop.n.found': 'EL MANDO DEL COMPAÑERO HA VUELTO',
  'coop.raise': '{key} · MANTENER · LEVANTAR A TU COMPAÑERO',
  'coop.tag': 'II',
  'coop.bleeding': 'SE DESANGRA · {n}',
  'coop.away': 'REGRESA EN {n}',
  'coop.aboard': 'A BORDO',
};
