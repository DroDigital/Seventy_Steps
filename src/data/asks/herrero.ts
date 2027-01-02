/**
 * Señora Herrero, of "Cool Air": the landlady in whose top floor Dr. Muñoz kept himself cold, a practical woman who counts her windows and is
 * fair to a lodger who paid, dead or not. She sits in a neighbour's house now, and would like him not to call. Only she knows what he steps back
 * from, and what a bottle of ammonia costs. Her boy Esteban is well, and nobody here fears for him. Data only.
 */

import { GOOD } from '../outside';
import { CONFIDED, deedKey, replyKey, stoodKey, turnedKey } from '../outsideKeys';
import { seen } from '../speech';
import { ask, at } from '../topics';
import { ASK_AFRAID, TAKE_BACK_NOTHING } from './common';
import type { Asks } from './types';

const [ID, QUEST, DOCTOR, BOTTLE] = ['herrero', 'cold_room', 'dr_munoz', 'cold_doctor'];

export const HERRERO: Asks = {
  inquiries: [
    { id: 'pale_back', say: TAKE_BACK_NOTHING, turn: 'nothing_seen', told: replyKey(ID, 'pale', 'nothing'), keeps: CONFIDED, stood: true, then: ["[dryly] I have kept lodgers for twenty years. [warmly] Sit on the step. You needn't talk."] },
    { id: 'bottle_back', say: 'I should not have taken it up to him.', turn: BOTTLE, alive: DOCTOR, stood: true, then: ["[low voice] Then go up again, while he's pleased with you. He'll offer you a chair. Don't sit down in it."] },
    { id: 'bottle_back_late', say: 'I should not have taken it up to him.', turn: BOTTLE, slain: DOCTOR, stood: true, then: ["[quietly] I know. It was me he thanked for it, and I stood there and told him that he was welcome. [pause] [firmly] Next time you ask me first."] },
    // (data/entities/named.ts: dr_munoz is weak to fire, and a flask of lamp oil is fire. "He must not get excited, or warm": her own words of him in the tale)
    { ...ask('afraid', ASK_AFRAID, "[low voice] Of getting WARM. He told me so, the day he took the rooms. I had lit the parlour fire for him, to be kind, and he went out of the door backwards. [firmly] Take him lamp oil, and light it."), first: true, alive: DOCTOR, when: [at(QUEST, 3)] },
    ask('lodger', 'Did he pay his rent?', "[fairly] On the first, always. And he set the plumber's arm for him, and took nothing for it. [pause] But what he spilled came through my ceiling, in drops. I put a basin under it, and the basin SMOKED."),
  ],

  questions: [
    {
      id: 'pale', claimed: true, again: true, untold: [deedKey('nothing_seen'), CONFIDED],
      asks: ["[wary] Stand where the lamp is, again. [pause] You've only the one shadow. But it came a moment AFTER you. What have you been looking at, out there?"],
      replies: [
        { id: 'nothing', say: 'Nothing that need keep you up.', deed: 'nothing_seen', then: ["[relieved] Good. It's this lamp, then. It wants a new wick."] },
        {
          id: 'told', good: GOOD.silence, say: 'I saw something. I have lost the time since.', keeps: CONFIDED, stood: true,
          then: ["[firmly] Then you'll have some chocolate. I will put it out on the step, and you look the other way while I open.", seen('I look the other way. It is hot, and so thick that the spoon stands up in it.')],
        },
      ],
    },
    {
      id: 'bottle', when: [at(QUEST, 3)], alive: DOCTOR,
      asks: ["[uneasy] And that, on the step? I don't want it in the house, and I don't like to leave it out. What do I do with it?"],
      replies: [
        { id: 'to_him', say: 'I will take it up to him first. He has been kind.', deed: BOTTLE, then: ["[quietly] He has. [pause] Then he'll want to come over himself, and thank me for it. He is always very correct."] },
        { id: 'pour_away', good: GOOD.wrong, say: 'I will pour it away. Stand back from the door.', stood: true, then: ['[wincing] It was four dollars. [pause] [firmly] Pour it.', seen('I pour it into the gutter. It takes my breath, and it goes on for a long time.')] },
        { id: 'windows', asking: true, say: 'What else is it good for?', then: ['[thinking] Windows. [dryly] I have thirty-one, and he never once let me up to do his.'] },
      ],
    },
  ],

  remarks: [
    // (first: it is past as soon as he has fallen, and the bell can wait)
    { id: 'he_came_over', told: deedKey(BOTTLE), untold: turnedKey(BOTTLE), alive: DOCTOR, just: false, lines: ["[hushed] He came over, to thank me. He bowed. I could hear his knees. [pause] There's ice on the door handle. Don't touch it."] },
    { id: 'bell', told: stoodKey(ID), just: false, token: true, lines: ["[warmly] Look on the step. It's a bell. I sewed it in Esteban's coat, to hear him on the stairs, and now it rings by itself if there's somebody behind him. [softly] He has me to look behind him. You take it."] },
  ],

  instead: [ // (his engine runs again: what she says otherwise is that it has stopped)
    { told: deedKey(BOTTLE), when: [at(QUEST, 3)], lines: ["[uneasy] The pipes are singing again. I can hear them from over here. [pause] You will still have to go up, you know. The house past the theatre, the top floor. [dryly] He'll be at his best."] },
  ],
};
