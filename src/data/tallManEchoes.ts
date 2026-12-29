/**
 * What comes back of what the tall man was told (2026-12-28; docs/OUTSIDENESS.md 5.4, docs/THE_TALL_MAN.md): for each land one thing that somebody there,
 * or somebody at home, mutters some evenings later (as in data/overheard.ts: read, not heard), about something small that has begun. No threat stands
 * in it, nobody is to blame for it, and nothing follows. Whoever remembers what he told will feel it, and nobody else will notice. One is
 * heard once, in place of what that person would have muttered, at the first passing after the next rest and not before: `courtesyKey(land)` kept, and
 * another meeting since. Data only.
 */

export interface Echo {
  who: string; // the person who mutters it (data/npcs.ts, shutIns.ts)
  line: string;
  or?: Echo; // and where they are past muttering (asleep at the board, gone from behind the door), somebody else
}

const NEAR: Readonly<Record<string, Echo>> = {
  // (who sent for me)
  hub: { who: 'peaslee', line: 'Somebody asked me where Armitage sleeps. It seemed a kind thing to ask.' },
  // (that there is a lamp by the Witch House. He said that he would not knock)
  arkham: { who: 'elwood', line: 'He was out there the whole night. He never knocked. I kept waiting for him to knock.', or: { who: 'operator', line: 'Somebody stood outside again last night. He did not knock.' } },
};

const FAR: Readonly<Record<string, Echo>> = {
  // (which farms keep dogs)
  dunwich: { who: 'mamie', line: "Somebody's made friends with that dog. It walked him to the gate." },
  // (which of the houses have somebody in)
  innsmouth: { who: 'widow', line: 'A man goes down the street of a night. He stops at my door, and at one other.', or: { who: 'derby', line: 'Two, somebody said, out in the road. He sounded pleased. I had only got to two myself.' } },
  // (how many candles)
  providence: { who: 'merluzzo', line: 'A gentleman was very sorry to hear about my candles. I had told nobody.' },
  // (nothing was told him there: he was only thanked)
  vermont: { who: 'wilmarth', line: 'Somebody has mended the road up to the farm. It was never so good when Akeley lived there.' },
  // (that one stood beside him)
  mountains: { who: 'dyer', line: 'We laid for one too many at supper. Nobody cared to say so.' },
  // (where they sleep)
  pnakotus: { who: 'nathaniel', line: 'The men say that somebody goes round at night and tries the tent ropes. He ties them very well.' },
  // (that there is one who wants to go home)
  kn_yan: { who: 'zamacona', line: 'They asked me whether I was homesick. In all these years they had never asked it.' },
  // (a street in Boston, with elms)
  dreamlands: { who: 'kuranes', line: 'There is a street in Celephaïs that I did not put there. It has elms in it.' },
  // (that one of the crew got home)
  rlyeh: { who: 'johansen', line: 'Somebody has written to my wife, to say when I shall be home. I never asked him to.' },
  // (that I shall not wake)
  yuggoth: { who: 'akeley', line: 'They go down the row now, and ask, quite softly, whether one of us is awake.' },
  // (that he was tired)
  beyond: { who: 'carter', line: 'He has sent to ask how I am. He always does send.' },
  // (that I would not mention him)
  cloud_summit: { who: 'atal', line: 'They come down from there and tell me that they met nobody. I never ask. They say it.' },
  // (whom I would like to see again)
  black_wood: { who: 'peaslee', line: 'A lady was here, looking for somebody with a lamp. She had brought a scarf, in case it was cold.' },
  // (that the soup had not been hot)
  pale_lattice: { who: 'morgan', line: 'There is a bowl of soup on the reading-room table. It is still hot, and nobody will say whom it is for.' },
  // (the hymn)
  piping_dark: { who: 'carter', line: 'The flutes have got hold of a hymn. They have it very nearly right.' },
  // (the third of November)
  spheres: { who: 'gilman', line: 'The third of November is ringed on my calendar. I did not ring it.' },
};

/** By the land he was told it in: one for each of data/tallMan.ts `COURTESIES`. */
export const TALL_MAN_ECHOES: Readonly<Record<string, Echo>> = __DEMO__ ? NEAR : { ...NEAR, ...FAR };
