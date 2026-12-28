/** The words of the screen about what is asked and answered in a talk, the Tall Man's path and the people at the places (2026-12-28; docs/OUTSIDENESS.md, docs/THOSE_WHO_WAIT.md): the tale's own are in story/. */
export const EN_OUTSIDE = {
  'hud.track.answer': 'Answer {name}',
  'hud.track.visit': 'Go to {name}',
  'hud.track.lay': 'Set down: {name}',
  'talk.goodNight': 'Good night.',
  'talk.rather': 'I would rather not say.',
  'talk.forSale': 'What have you for sale?',
  'talk.hold': 'hold',
  // what one is sent to do: the errands of those who wait (systems/laying.ts, lead.ts, guidance.ts)
  'hud.track.seek': "Look for {name}",
  'hud.track.back': "Go back to {name}",
  'hud.track.layAt': "{name}: {place}",
  'hud.track.layAny': "{name}: {place}, or elsewhere",
  'hud.speakTo': "speak to {name}",
  'hud.noTalk': "They are upon you. Speak when it’s safe.",
  'nearer.person': "someone who has something to ask of you",
  'nearer.known': "{name}, who has something to ask of you",
  'mark.layNote': "This can be left here",
  // the list of what can be said, and what is handed over (ui/replies.ts, ui/dialogue.ts, ui/journal.ts)
  'talk.again': 'once more',
  'talk.written': 'It is written down.',
  'journal.handed': 'Handed over',
  'journal.handedHead': 'HANDED OVER · {n}',
} as const;
