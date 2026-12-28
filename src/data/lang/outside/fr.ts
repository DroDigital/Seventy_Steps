/** Les mots de l'écran : questions et réponses, la voie du grand homme, et ceux qui attendent quelque part. */
import type { EN_OUTSIDE } from './en';

export const FR_OUTSIDE: Record<keyof typeof EN_OUTSIDE, string> = {
  'hud.track.answer': 'Répondez : {name}',
  'hud.track.visit': 'Allez-y : {name}',
  'hud.track.lay': 'Déposez : {name}',
  'talk.goodNight': 'Bonne nuit.',
  'talk.rather': 'Je préfère ne pas répondre.',
  'talk.forSale': "Qu'avez-vous à vendre ?",
  'talk.hold': 'maintenir',
  // les commissions de ceux qui attendent
  'hud.track.seek': "Cherchez : {name}",
  'hud.track.back': "Retournez voir {name}",
  'hud.track.layAt': "{name} : {place}",
  'hud.track.layAny': "{name} : {place}, ou ailleurs",
  'hud.speakTo': "parler : {name}",
  'hud.noTalk': "Ils sont sur vous. Parlez une fois à l’abri.",
  'nearer.person': "quelqu’un qui a quelque chose à vous demander",
  'nearer.known': "{name}, qui a quelque chose à vous demander",
  'mark.layNote': "On peut le laisser ici",
  // the list of what can be said, and what is handed over (ui/replies.ts, ui/dialogue.ts, ui/journal.ts)
  'talk.again': 'encore une fois',
  'talk.written': "C'est consigné.",
  'journal.handed': 'Remis',
  'journal.handedHead': 'REMIS EN MAIN · {n}',
};
