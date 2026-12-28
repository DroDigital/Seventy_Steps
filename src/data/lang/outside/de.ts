/** Die Worte des Bildschirms zu Frage und Antwort im Gespräch, zum Weg des hochgewachsenen Mannes und zu den Menschen an den Orten. */
import type { EN_OUTSIDE } from './en';

export const DE_OUTSIDE: Record<keyof typeof EN_OUTSIDE, string> = {
  'hud.track.answer': 'Antwortet: {name}',
  'hud.track.visit': 'Geht dorthin: {name}',
  'hud.track.lay': 'Legt ab: {name}',
  'talk.goodNight': 'Gute Nacht.',
  'talk.rather': 'Das möchte ich lieber nicht sagen.',
  'talk.forSale': 'Was habt Ihr zu verkaufen?',
  'talk.hold': 'halten',
  // die Aufträge derer, die warten
  'hud.track.seek': "Sucht: {name}",
  'hud.track.back': "Kehrt zurück: {name}",
  'hud.track.layAt': "{name}: {place}",
  'hud.track.layAny': "{name}: {place}, oder anderswo",
  'hud.speakTo': "ansprechen: {name}",
  'hud.noTalk': "Sie sind euch auf den Fersen. Sprecht, sobald es sicher ist.",
  'nearer.person': "jemand, der eine Bitte an euch hat",
  'nearer.known': "{name}, mit einer Bitte an euch",
  'mark.layNote': "Das kann hier abgegeben werden",
  // the list of what can be said, and what is handed over (ui/replies.ts, ui/dialogue.ts, ui/journal.ts)
  'talk.again': 'noch einmal',
  'talk.written': 'Es ist aufgeschrieben.',
  'journal.handed': 'Überreicht',
  'journal.handedHead': 'ÜBERREICHT · {n}',
};
