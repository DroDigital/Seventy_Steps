/** The things the side quests send one to fetch, in German (data/errands.ts): a name, and what is seen of it as it is taken up, by thing. */

import type { StoryTable } from '..';

export const DE_ERRANDS: StoryTable = {
  ammonia: {
    "The Doctor's Ammonia": "Das Ammoniak des Doktors",
    "Glass, in a basket of straw. Frost has grown on the outside of it.": "Glas, in einem Strohkorb. Außen ist Reif daran gewachsen.",
  },
  counts_paper: {
    "The Old Count's Paper": "Das Papier des alten Comte",
    "Folded small and sealed in black. Somebody has broken the seal, read it, and closed it again.": "Klein gefaltet und schwarz gesiegelt. Jemand hat das Siegel erbrochen, das Papier gelesen und es wieder verschlossen.",
  },
  field_telephone: {
    "A box with a crank, and a wire that goes off through the grass. The box is warm.": "Ein Kasten mit einer Kurbel, und ein Draht, der sich im Gras verliert. Der Kasten ist warm.",
    ...(__DEMO__
      ? {
          "The Field Telephone": "Das Feldtelefon",
        }
      : {
          "Carter's Field Telephone": "Carters Feldtelefon",
        }),
  },
  merwins_lantern: {
    "Merwin's Lantern": "Merwins Laterne",
    "Iron, and it has run like wax. The grass is grey in the shape of it.": "Eisen, und es ist zerlaufen wie Wachs. Das Gras ist grau, in ihren Umrissen.",
  },
  jade_amulet: {
    "The Green Jade Amulet": "Das grüne Jadeamulett",
    "A winged hound, sitting. A long way off, a dog begins to bark.": "Ein geflügelter Hund, sitzend. Weit entfernt beginnt ein Hund zu bellen.",
  },
  signed_leaf: {
    "The Leaf from the Black Book": "Das Blatt aus dem schwarzen Buch",
    "One name on it, in a student's hand. It pulls a little, like a kite.": "Ein einziger Name steht darauf, in der Handschrift eines Studenten. Es zieht ein wenig, wie ein Drachen an der Schnur.",
  },
  easter_candle: {
    "The Easter Candle": "Die Osterkerze",
    "As long as an arm, and hardly burned. Old Tommaso's hat is beside it.": "So lang wie ein Arm und kaum heruntergebrannt. Daneben liegt der Hut des alten Tommaso.",
  },
  vitriol: {
    "The Sixth Carboy": "Die sechste Ballonflasche",
    "Oil of vitriol, in green glass. The crate has gone black where it leaked.": "Vitriolöl, in grünem Glas. Wo es ausgelaufen ist, hat sich die Kiste schwarz verfärbt.",
  },
  marshs_canvas: {
    "Marsh's Canvas": "Marshs Leinwand",
    "Rolled, with the paint inside. It is heavier than a canvas should be, and it is not quite still.": "Gerollt, die Farbe nach innen. Sie ist schwerer, als eine Leinwand sein sollte, und sie hält nicht ganz still.",
  },
  wilburs_diary: {
    "Wilbur's Diary": "Wilburs Tagebuch",
    "A ledger, all in cipher, in a hand that was never a child's.": "Ein Kontobuch, ganz in Geheimschrift, in einer Hand, die nie die eines Kindes war.",
  },
  marble_head: {
    "The Marble Head": "Der Marmorkopf",
    "A young man with his eyes closed. There are Greek letters round the base.": "Ein junger Mann mit geschlossenen Augen. Um den Sockel laufen griechische Buchstaben.",
  },
  green_idol: {
    "The Idol of Ib": "Das Götzenbild von Ib",
    "Sea-green, and no longer than a hand. It was facing the other way a moment ago.": "Meergrün und nicht länger als eine Hand. Eben noch blickte es in die andere Richtung.",
  },
  zadok_bottle: {
    "Zadok's Bottle": "Zadoks Flasche",
    "Brown glass, and full to the stopper. He had been keeping it for when he woke.": "Braunes Glas, und voll bis zum Stöpsel. Er hatte sie sich fürs Aufwachen aufgehoben.",
  },
};
