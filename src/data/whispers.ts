/**
 * What the voice says (2026-12-28; docs/OUTSIDENESS.md 6.1, docs/THE_VOICE.md): somebody has been speaking to the investigator since the night of
 * the thing in the sky, seldom, a line at a time, low on the screen where he mutters or in the margin of his notebook. Nobody is ever told of it.
 * The tell is the pronoun. At the first stage of the path it says "I", and passes for his own thought; then "one" and "you"; then "you" and "I",
 * like two people with manners; then "we"; and at the last "I" again, and it is no longer he.
 *
 * Its rules, which every line keeps (tests/whispers.test.ts holds what a test can): it is so when it is said; it never threatens, pleads, hurries,
 * laughs or raises its voice; it asks for a thing once, and leaves the matter to him; it praises skill and blames nobody; it is short, and about a
 * door, a coat, a dog, the rain; it has no contractions, as his notebook has none; it names neither itself nor a god; and it does not turn a phrase.
 * It is dull on purpose. Never a word that touches self-harm, or a child.
 *
 * Each is heard once in a journey, and only when its moment stands: `MOMENTS`, a closed table, each a plain sentence for one small function that says
 * yes or no (systems/moments.ts), asked once a second for the few lines that could be said. A line with a thing in it that must be so has a
 * condition as well. It is silent, whatever stands here, in a fight, at an Elder Sign, with less than half of his life, for two minutes after a
 * death, and while a talk, a page or the map is open: no sentence below says that again.
 *
 * Which are leaned on what, and why each is so when it is said: docs/THE_VOICE.md. Data only.
 */

import type { Cond } from './asks/types';
import { keepKey } from './keepsakes';
import { poiKey } from './pois';
import { askedKey, CONFIDED, deedKey, LOOKED_AWAY, replyKey, stepStruck, stepTaken, turnedKey, whisperKey } from './outsideKeys';
import { GLASS } from './questsTallMan';
import { at } from './topics';

/** What a moment is about, where it has to be about something. */
export type About = 'person' | 'door' | 'speaker' | 'place' | 'land' | 'house' | 'horror' | 'thing';

export interface MomentDef {
  about?: About; // `Whisper.of` says which: somebody met in the open; somebody behind a lit door; either of the two; a place of interest or a monument; a region; a dungeon; a horror; a thing one is sent for (data/errands.ts)
  any?: true; // and it may be left out: then any will do
  reads: 'clock' | 'ground' | 'people' | 'event'; // what the function looks at: the night, the weather and how long; where he stands and what is near; whom he walks up to; or something that has happened in the last minute
  is: string; // when it stands
}

export const MOMENTS = {
  // --- how long, what hour, what weather
  long_unrested: { reads: 'clock', is: 'He is walking, and it is twenty minutes or more since he last rested at an Elder Sign.' },
  set_out: { reads: 'clock', is: 'He has rested, and is on his way: past the light of that sign, and not two minutes from it.' },
  night_turned: { reads: 'event', is: 'The night has come round to its beginning again without a dawn, within the last minute.' },
  rain_coming: { reads: 'clock', is: 'He is out of doors, the weather has already chosen rain or a storm, and no drop of it has fallen yet.' },
  rain_falls: { reads: 'clock', is: 'He is out of doors, and it has been raining for half a minute.' },
  sky_open: { reads: 'clock', is: 'It is the last part of the night under a clear sky in the waking world, and he has not looked up at the thing this night.' },
  // --- how he stands or goes
  standing_still: { reads: 'ground', is: 'He has stood still for twenty seconds under the open sky, and his mind is at four fifths or more.' },
  turned_southeast: { reads: 'ground', is: 'He has stood still for twenty seconds and been turned to where the thing is, and it is the third time at least.' },
  in_the_seat: { reads: 'ground', is: 'He sits in the driver\'s seat, and has not driven on for twenty seconds.' },
  north_uphill: { reads: 'ground', is: 'He has walked north for fifteen seconds, and the ground has risen by two metres under him.' },
  under_the_pole: { reads: 'ground', is: 'He walks on a road at night under a clear sky with his face to the north, and has not rested for half an hour.' },
  at_the_ring: { reads: 'ground', is: 'He stands within eight metres of the ring in the grass where he saw the thing in the sky, ten minutes afterwards or later.' },
  // --- what is near
  hidden_near: { reads: 'ground', is: 'Something hidden that he has not found lies within fourteen metres, with nothing standing between.' },
  hidden_wall: { reads: 'ground', is: 'He faces a wall within five metres that has a room or a way behind it which he has not seen.' },
  corner_near: { reads: 'ground', is: "The tall man's corner in that town is within twelve metres, he can be stepped to there, and he has something to say or to hear." },
  at_place: { reads: 'ground', about: 'place', is: 'He has been on the ground of that place for five seconds.' },
  in_land: { reads: 'clock', about: 'land', is: 'He has been in that land, out of doors, for ten minutes without leaving it.' },
  in_house: { reads: 'ground', about: 'house', any: true, is: 'He is in that house or vault, two rooms or more from the nearest Elder Sign.' },
  // --- what he has done, or carries
  kill_quicker: { reads: 'event', is: 'A lesser foe has just died in less time than the last of its kind took him, he was not hit, and nothing else hunts him.' },
  horror_fell: { reads: 'event', about: 'horror', any: true, is: 'That horror fell a minute ago, its scene and its relic are over, and he has half his life and two thirds of his mind.' },
  carrying: { reads: 'clock', about: 'thing', is: 'That thing has been in his bag for five minutes, and whoever sent him for it has not had it.' },
  page_closed: { reads: 'event', is: 'He has just closed a paper he had not read before, and has now read more than half of all that lie about in the lands he has been to.' },
  note_written: { reads: 'event', is: 'Something new stands in his notebook, and he has not opened it since: the line is in the margin when he does.' },
  // --- whom he walks up to, and has left
  person_ahead: { reads: 'people', about: 'person', any: true, is: 'He walks up to that person, eight to twenty metres off and before him.' },
  question_ahead: { reads: 'people', is: 'He walks up to somebody who has a question for him that he has not answered, eight to twenty metres off and before him.' },
  question_left: { reads: 'event', is: 'He has just left somebody by the row that says he would rather not say.' },
  after_talk: { reads: 'event', about: 'speaker', is: 'He has turned his back on that person, or on their door, after a talk, a quarter of a minute ago.' },
  after_asked: { reads: 'event', is: 'He has just been asked for a favour through a lit door, and has gone ten metres from it.' },
  door_ahead: { reads: 'people', about: 'door', is: "He walks up to that person's door, eight to twenty metres off, and the lamp by it is lit." },
  dark_door: { reads: 'people', about: 'door', is: "He passes that person's door within fifteen metres, and the lamp by it is out, because he wiped the sign from it." },
  chalk_run: { reads: 'people', is: 'He walks up to a door whose favour is done and whose sign can be wiped off, and it has rained within the last ten minutes.' },
  he_waits: { reads: 'people', is: 'The tall man stands twenty to sixty metres before him, and has asked him a question that he has not answered: never where he asks none.' },
  stood_by_three: { reads: 'event', is: 'He has stood by a third person, or a fourth, some minutes ago.' },
  // --- beasts and lesser foes
  dog_barks: { reads: 'event', is: 'A dog has just barked at him.' },
  horse_shies: { reads: 'event', is: 'The horse has just shied from him, or would not be mounted; never the motor car.' },
  cat_leaves: { reads: 'event', is: 'A cat has just got down and gone because he came near.' },
  foe_lets_be: { reads: 'event', is: 'A beast that would have attacked him has seen him from within fifteen metres and has not.' },
  foes_in_line: { reads: 'event', is: 'A band of lesser foes has just fallen into a line and begun to walk.' },
  // --- what has become of his body
  shadow_shown: { reads: 'ground', is: 'His shadow has limbs, and lies before him in the light of a lamp for the first time since it has.' },
  arm_steadied: { reads: 'event', is: 'The first blow of a fight did not stagger him, as it would have, and that fight is over.' },
  by_a_lamp: { reads: 'ground', is: 'He has stood in the light of a lamp, and of no fire, for fifteen seconds, and his mind is not whole.' },
  // --- whom he has in his care (data/careFolk/)
  led_behind: { reads: 'people', is: 'Somebody whom he leads by his own light, between the first lamp and the second, has fallen four metres behind, and nothing is the matter with him.' },
  after_loss: { reads: 'event', is: 'Somebody in his care has been lost: whoever came for them is gone, nothing hunts him, and he has stood or walked in quiet for half a minute.' },
  wound_closes: { reads: 'event', is: 'His wounds have just closed by themselves, as far as they do.' },
} as const satisfies Readonly<Record<string, MomentDef>>;

export type Moment = keyof typeof MOMENTS;

export interface Whisper {
  id: string; // kept as `whisperKey(id)` once it is heard
  stage: 1 | 2 | 3 | 4 | 5; // the stage of the path it belongs to: said there, or one stage later
  say: string;
  band: 'low' | 'margin'; // low on the screen, where he mutters; or in the margin of the newest page of his notebook, where it stays
  when: Moment;
  of?: string | readonly string[]; // whom or what the moment is about; or one of several
  cond?: Cond; // and what must be so besides
  first?: true; // it goes before all others while its moment stands
  ever?: true; // at whatever stage, from its own on: it has no pronoun in it, so nobody can tell from it how far along he is
  must?: true; // one after each of the three steps: what is left of him with the setting "Only when he must"
}

/**
 * The first three anybody hears: until two of these have been heard, or forty minutes have gone by since the thing in the sky, he says nothing else.
 * Nobody may be able to tell them from a thought of his own, and all three turn out to be so.
 */
export const OPENING: readonly string[] = ['tired', 'rain', 'corner'];

/** The houses that go down into the ground and have no room above their door (data/dungeons.ts), for the one line that says "down here". */
const BELOW: readonly string[] = ['alchemist_cellars', 'hound_churchyard', 'swamp_tomb', ...(__DEMO__ ? [] : ['red_hook_vaults', 'curwen_catacombs', 'yhanthlei', 'tsath'])];

// Those of the free demo: the university and Arkham, and wherever one happens to be, as far as the second stage.
const NEAR: readonly Whisper[] = [
  // --- I, the Claim: "I"
  { id: 'tired', stage: 1, say: 'I ought to be tired.', band: 'low', when: 'long_unrested', first: true },
  { id: 'rain', stage: 1, say: 'It looks like rain.', band: 'low', when: 'rain_coming', first: true }, // (and then it does rain. See `did_rain`)
  { id: 'corner', stage: 1, say: 'I seem to know this corner. I do not remember learning it.', band: 'low', when: 'hidden_near', first: true },
  { id: 'eleven', stage: 1, say: 'It is still a little after eleven.', band: 'low', when: 'night_turned' }, // (the clock struck as he lay down)
  { id: 'a_light', stage: 1, say: 'It was a light, and I looked at it. People always have.', band: 'low', when: 'set_out', cond: { untold: LOOKED_AWAY } },
  { id: 'looked_away', stage: 1, say: 'I did look away. I am almost sure of it.', band: 'low', when: 'set_out', cond: { told: LOOKED_AWAY } },
  { id: 'look_again', stage: 1, say: 'I could look again. It is a clear night, and it is still there.', band: 'low', when: 'sky_open' },
  { id: 'better', stage: 1, say: 'I am better at this than I was.', band: 'low', when: 'kill_quicker' },
  { id: 'steady', stage: 1, say: 'My hands are quite steady.', band: 'low', when: 'horror_fell' },
  { id: 'the_sky', stage: 1, say: 'Armitage asked about the sleepers. He did not ask about the sky.', band: 'margin', when: 'note_written', cond: { untold: CONFIDED } },
  { id: 'unopened', stage: 1, say: 'I did not see who was asking.', band: 'low', when: 'after_asked' },
  { id: 'even_that', stage: 1, say: 'I need not have said even that.', band: 'low', when: 'question_left' },
  { id: 'happy', stage: 1, say: 'It is odd that I should be happy here. I shall not mention it.', band: 'low', when: 'standing_still' },
  { id: 'down_here', stage: 1, say: 'Nobody else would have come down here.', band: 'low', when: 'in_house', of: BELOW }, // (never in a garret or a steeple)
  { id: 'the_ring', stage: 1, say: 'The grass has not got up again.', band: 'low', when: 'at_the_ring' },
  { id: 'by_rights', stage: 1, say: "It is the doctor's, by rights.", band: 'low', when: 'carrying', of: 'ammonia', cond: { alive: 'dr_munoz' } },
  { id: 'a_knife', stage: 1, say: 'She was an old woman with a knife, and I did what there was to do.', band: 'low', when: 'horror_fell', of: 'keziah_mason' },
  { id: 'a_colour', stage: 1, say: 'It is only a colour.', band: 'low', when: 'at_place', of: 'arkham_blasted_well', cond: { alive: 'colour_out_of_space' } },
  { id: 'quieter', stage: 1, say: 'It is quieter now.', band: 'low', when: 'after_loss', first: true, ever: true }, // (once in the whole game, after the first who is lost. It is so)

  // --- II, the Shadow: "one", "you"
  { id: 'shadow', stage: 2, say: 'It is your shadow. It goes where you go.', band: 'low', when: 'shadow_shown', first: true },
  { id: 'behind_wall', stage: 2, say: 'There is something behind that wall. You knew it before I said so.', band: 'low', when: 'hidden_wall', first: true }, // (the one time that he slips and says "I" before the Oath)
  { id: 'on_your_feet', stage: 2, say: 'You have been on your feet for a long while. One may sit down.', band: 'low', when: 'long_unrested' },
  { id: 'everything', stage: 2, say: 'They have not told you everything.', band: 'low', when: 'question_ahead' },
  { id: 'that_way', stage: 2, say: 'You always turn that way when you stop. Had you noticed?', band: 'low', when: 'turned_southeast' },
  { id: 'a_dog', stage: 2, say: 'It is a dog. It will stop when you have gone by.', band: 'low', when: 'dog_barks' },
  { id: 'the_horse', stage: 2, say: 'Give it a moment. It used to know you.', band: 'low', when: 'horse_shies' },
  { id: 'civil', stage: 2, say: 'He asked a civil question. You know the answer.', band: 'low', when: 'he_waits' },
  { id: 'the_chalk', stage: 2, say: 'The chalk has run. It would look better wiped off altogether.', band: 'low', when: 'chalk_run' },
  { id: 'signature', stage: 2, say: 'It was only a signature. One has given a good many.', band: 'low', when: 'set_out', cond: { told: stepStruck(1) } }, // (to whoever had signed, and has not any more: docs/OUTSIDENESS.md 3.3)
  { id: 'the_lamp', stage: 2, say: 'Armitage gave you a lamp. You did not ask what it was for.', band: 'margin', when: 'note_written' }, // (his own words: the notebook, October 6th)
  { id: 'still_asleep', stage: 2, say: 'You have done more for them than anyone, and they are still asleep.', band: 'margin', when: 'note_written' },
  { id: 'burn_it', stage: 2, say: 'He will only burn it, you know.', band: 'low', when: 'carrying', of: 'signed_leaf' },
  { id: 'used_to_it', stage: 2, say: 'You have got used to the dog.', band: 'low', when: 'carrying', of: 'jade_amulet' },
  { id: 'the_bag', stage: 2, say: 'He did not ask to look in your bag.', band: 'low', when: 'after_talk', of: 'robber', cond: { told: deedKey('amulet_kept'), untold: turnedKey('amulet_kept') } },
];

// What names somebody or somewhere that the demo has not, and all from the third stage on.
const FAR: readonly Whisper[] = __DEMO__ ? [] : [
  // --- I
  { id: 'the_smell', stage: 1, say: 'I have stopped noticing the smell.', band: 'low', when: 'in_land', of: 'innsmouth' },
  { id: 'the_peaks', stage: 1, say: 'I could whistle that.', band: 'low', when: 'at_place', of: 'mountains_piping_peaks' },
  { id: 'is_slow', stage: 1, say: 'He is slow.', band: 'low', when: 'led_behind', ever: true }, // (a man of sixty in the dark: docs/IN_YOUR_CARE.md 4.2)

  // --- II
  { id: 'no_use', stage: 2, say: 'He cannot spend it now.', band: 'low', when: 'at_place', of: 'dunwich_old_plot', cond: { untold: keepKey('oldGold') } },
  { id: 'how_clean', stage: 2, say: 'Nothing grows here. How clean it is.', band: 'low', when: 'at_place', of: 'dunwich_hop_yard' },
  { id: 'just_now', stage: 2, say: 'It is quiet enough, just now.', band: 'low', when: 'person_ahead', of: 'curtis', cond: { alive: 'dunwich_horror', untold: deedKey('quiet_now') } },
  { id: 'the_church', stage: 2, say: 'It is pointed at the church. One could go and see why.', band: 'low', when: 'at_place', of: 'providence_observatory', cond: { untold: poiKey('providence_chapel') } },
  { id: 'lying_there', stage: 2, say: 'It was lying there. Nobody had come back for it.', band: 'low', when: 'carrying', of: 'easter_candle' },
  { id: 'his_sleep', stage: 2, say: 'He is a very old man. He ought to have his sleep.', band: 'low', when: 'person_ahead', of: 'zadok', cond: { again: true, when: [at('zadok', 'done')], untold: [deedKey('rest_zadok'), replyKey('zadok', 'rest', 'watch'), replyKey('zadok', 'rest', 'come_away')] } },
  { id: 'took_two', stage: 2, say: 'Zadok took two, and he has lived to be ninety-six.', band: 'low', when: 'after_talk', of: 'zadok', cond: { told: askedKey('zadok', 'like') } },
  { id: 'letters', stage: 2, say: 'They are only letters. He knows them by heart.', band: 'low', when: 'person_ahead', of: 'wilmarth', cond: { again: true, alive: 'whisperer', when: [at('akeley', 0)], untold: [deedKey('proofs_returned'), replyKey('wilmarth', 'proofs', 'leave_them')] } },
  { id: 'the_cats', stage: 2, say: 'Cats go where they like.', band: 'low', when: 'cat_leaves' },

  // --- III, the Mark: "you" and "I"
  { id: 'good_evening', stage: 3, say: 'Good evening. No, do not get up.', band: 'low', when: 'in_the_seat', first: true },
  { id: 'did_rain', stage: 3, say: 'I said that it would rain.', band: 'low', when: 'rain_falls', cond: { told: whisperKey('rain') }, first: true },
  { id: 'the_cuff', stage: 3, say: 'It is a small mark. Your cuff will cover it.', band: 'low', when: 'person_ahead', cond: { told: stepTaken(1) }, first: true, must: true },
  { id: 'both_names', stage: 3, say: 'You have the old name again. I can remember both.', band: 'low', when: 'set_out', cond: { told: stepStruck(2) } }, // (as `signature`, of the second)
  { id: 'steadying', stage: 3, say: 'It was only steadying you.', band: 'low', when: 'arm_steadied' },
  { id: 'little_good', stage: 3, say: 'That lamp does you less good than it did.', band: 'low', when: 'by_a_lamp' },
  { id: 'not_looked_up', stage: 3, say: 'You have not looked up for some time.', band: 'low', when: 'sky_open' },
  { id: 'the_corner', stage: 3, say: 'It is quicker by the corner.', band: 'low', when: 'corner_near' },
  { id: 'say_no', stage: 3, say: 'You may always say no. Mr. Carter said it very well.', band: 'low', when: 'he_waits', cond: { met: 'carter' } },
  { id: 'closed', stage: 3, say: 'There is no light there now. He may have gone to sleep.', band: 'low', when: 'dark_door', of: ['comte', 'assistant', 'robber', 'elwood', 'czanek', 'derussy', 'munroe', 'sculptor', 'ilarnek'] },
  { id: 'papers', stage: 3, say: 'You read what you are given. Very few do. I was glad to see it.', band: 'low', when: 'page_closed' },
  { id: 'the_others', stage: 3, say: 'She said yes, too. This was her house.', band: 'low', when: 'in_house', of: 'witch_house', cond: { slain: 'keziah_mason', told: stepTaken(1) } },
  { id: 'speak_well', stage: 3, say: 'They speak well of you. I had wondered whether they would.', band: 'low', when: 'stood_by_three' },
  { id: 'the_glass', stage: 3, say: 'Mind the glass.', band: 'low', when: 'carrying', of: GLASS },
  { id: 'audience', stage: 3, say: 'They were a very good audience.', band: 'low', when: 'at_place', of: 'hub_theatre' },
  { id: 'the_pillars', stage: 3, say: 'I make it ninety-seven.', band: 'low', when: 'at_place', of: 'rlyeh_hundred_pillars' },
  { id: 'that_one', stage: 3, say: 'You need not answer that one.', band: 'low', when: 'at_place', of: 'wood_mother_tree' },
  { id: 'count_them', stage: 3, say: 'I have not said one thing that was untrue.', band: 'margin', when: 'note_written', cond: { untold: deedKey('at_rest'), told: whisperKey('rain') } },
  { id: 'at_the_beginning', stage: 3, say: 'You wrote in here that you had looked away. I did not mind.', band: 'margin', when: 'note_written', cond: { told: LOOKED_AWAY } },
  { id: 'the_door', stage: 3, say: "Kadath's door is open now. That was sooner than I had thought.", band: 'margin', when: 'note_written', cond: { when: [at('kadath', 1)] } },

  // --- IV, the Secret Name: "we"
  { id: 'then_ours', stage: 4, say: 'It does not hurt. It did, and then it was ours.', band: 'low', when: 'wound_closes', first: true },
  { id: 'done_up', stage: 4, say: 'Leave it done up. They would only ask.', band: 'low', when: 'person_ahead', first: true, must: true },
  { id: 'by_our_name', stage: 4, say: 'Nobody has called us by our name in some time.', band: 'low', when: 'set_out' },
  { id: 'we_might_walk', stage: 4, say: 'We might walk.', band: 'low', when: 'horse_shies' },
  { id: 'nothing_against', stage: 4, say: 'It has seen us. It has nothing against us.', band: 'low', when: 'foe_lets_be' },
  { id: 'uphill', stage: 4, say: 'North is uphill.', band: 'low', when: 'north_uphill' },
  { id: 'go_back', stage: 4, say: 'Of course we may go back. Which way was it?', band: 'low', when: 'in_house' },
  { id: 'the_rhyme', stage: 4, say: 'Stars that soothe and stars that bless\nWith a sweet forgetfulness.', band: 'low', when: 'under_the_pole' },
  { id: 'knock', stage: 4, say: 'He will not open, and he is right. Knock all the same.', band: 'low', when: 'door_ahead', of: ['comte', 'assistant', 'mazurewicz', 'ammi', 'robber', 'manton', 'merluzzo', 'czanek', 'nephew', 'malone', 'derby', 'derussy', 'munroe', 'atal', 'sculptor', 'ilarnek'] },
  { id: 'so_fond', stage: 4, say: 'We were never so very fond of him.', band: 'low', when: 'door_ahead', of: 'elwood', cond: { told: deedKey('kept_leaf'), untold: turnedKey('kept_leaf') } },
  { id: 'the_tweed', stage: 4, say: 'That is the one in the tweed. He has been very good to us.', band: 'low', when: 'person_ahead', of: 'peaslee' },
  { id: 'his_prices', stage: 4, say: 'He has put his prices up. We need not mention it.', band: 'low', when: 'after_talk', of: 'morgan' },
  { id: 'the_tune', stage: 4, say: 'We know this tune.', band: 'low', when: 'in_land', of: 'piping_dark' },
  { id: 'in_the_glass', stage: 4, say: 'There is somebody in the glass. There is no hurry.', band: 'low', when: 'at_place', of: 'spheres_mirror_court' },
  { id: 'ahead_of_us', stage: 4, say: 'It is a little ahead of us.', band: 'low', when: 'at_place', of: 'lattice_nave_of_prisms' },
  { id: 'a_line', stage: 4, say: 'We might send them a line, to say that we are well. We are very well.', band: 'margin', when: 'note_written' },

  // --- V, the Transfiguration: "I", and no longer he
  { id: 'small_things', stage: 5, say: 'I need not point things out to you any more. You see them yourself.', band: 'low', when: 'set_out', first: true, must: true },
  { id: 'in_front', stage: 5, say: 'Walk in front. They know you.', band: 'low', when: 'foes_in_line' },
  { id: 'who_was_speaking', stage: 5, say: 'I never told you who was speaking.', band: 'margin', when: 'note_written' },
  { id: 'not_tired', stage: 5, say: 'You have not been tired for some time.', band: 'low', when: 'long_unrested' }, // (the first thing he ever said was that one ought to be)
  { id: 'still_happy', stage: 5, say: 'I said that I was happy here. I still am.', band: 'low', when: 'standing_still', cond: { told: whisperKey('happy') } }, // (it was not the investigator who said so, at the first stage)
  { id: 'the_chair', stage: 5, say: 'There is a chair, and a noise. What sits there has never once looked up. I have tried.', band: 'low', when: 'in_land', of: 'court_centre', first: true },
  { id: 'a_dance', stage: 5, say: 'It is very like a dance.', band: 'low', when: 'at_place', of: 'court_dancers_road' },
  { id: 'open_your_hand', stage: 5, say: 'You may still open your hand.', band: 'low', when: 'he_waits', first: true },
  { id: 'you_looked_up', stage: 5, say: 'This is where you looked up. I had not been sure that you would.', band: 'low', when: 'at_the_ring', first: true },
];

export const WHISPERS: readonly Whisper[] = [...NEAR, ...FAR];
