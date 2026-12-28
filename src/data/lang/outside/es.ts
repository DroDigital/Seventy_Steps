/** Las palabras de la pantalla: preguntas y respuestas, el camino del hombre alto y quienes esperan en los lugares. */
import type { EN_OUTSIDE } from './en';

export const ES_OUTSIDE: Record<keyof typeof EN_OUTSIDE, string> = {
  'hud.track.answer': 'Responde: {name}',
  'hud.track.visit': 'Ve allí: {name}',
  'hud.track.lay': 'Deposita: {name}',
  'talk.goodNight': 'Buenas noches.',
  'talk.rather': 'Prefiero no decirlo.',
  'talk.forSale': '¿Qué tiene a la venta?',
  'talk.hold': 'mantener',
  // los encargos de quienes esperan
  'hud.track.seek': "Busca: {name}",
  'hud.track.back': "Vuelve a ver a {name}",
  'hud.track.layAt': "{name}: {place}",
  'hud.track.layAny': "{name}: {place}, o en otro lugar",
  'hud.speakTo': "hablar: {name}",
  'hud.noTalk': "Los tienes encima. Habla cuando estés a salvo.",
  'nearer.person': "alguien que tiene algo que pedirte",
  'nearer.known': "{name}, que tiene algo que pedirte",
  'mark.layNote': "Esto se puede dejar aquí",
  // the list of what can be said, and what is handed over (ui/replies.ts, ui/dialogue.ts, ui/journal.ts)
  'talk.again': 'otra vez',
  'talk.written': 'Queda escrito.',
  'journal.handed': 'Entregados',
  'journal.handedHead': 'ENTREGADO EN MANO · {n}',
};
