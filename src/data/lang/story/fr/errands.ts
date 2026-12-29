/** The things the side quests send one to fetch, in French (data/errands.ts): a name, and what is seen of it as it is taken up, by thing. */

import type { StoryTable } from '..';

export const FR_ERRANDS: StoryTable = {
  ammonia: {
    "The Doctor's Ammonia": "L'Ammoniac du docteur",
    "Glass, in a basket of straw. Frost has grown on the outside of it.": "Du verre, dans un panier de paille. Le givre s'est formé par-dehors.",
  },
  counts_paper: {
    "The Old Count's Paper": "Le Papier du vieux Comte",
    "Folded small and sealed in black. Somebody has broken the seal, read it, and closed it again.": "Plié tout petit et cacheté de noir. Quelqu'un l'a décacheté, l'a lu, et l'a refermé.",
  },
  field_telephone: {
    "A box with a crank, and a wire that goes off through the grass. The box is warm.": "Une boîte à manivelle, et un fil qui s'en va dans l'herbe. La boîte est chaude.",
    ...(__DEMO__
      ? {
          "The Field Telephone": "Le Téléphone de campagne",
        }
      : {
          "Carter's Field Telephone": "Le Téléphone de campagne de Carter",
        }),
  },
  merwins_lantern: {
    "Merwin's Lantern": "La Lanterne de Merwin",
    "Iron, and it has run like wax. The grass is grey in the shape of it.": "Du fer, et il a coulé comme de la cire. Dessous, l'herbe est grise, et en garde la forme.",
  },
  jade_amulet: {
    "The Green Jade Amulet": "L'Amulette de jade vert",
    "A winged hound, sitting. A long way off, a dog begins to bark.": "Un molosse ailé, assis. Très loin, un chien se met à aboyer.",
  },
  signed_leaf: {
    "The Leaf from the Black Book": "Le Feuillet du livre noir",
    "One name on it, in a student's hand. It pulls a little, like a kite.": "Un seul nom dessus, d'une main d'étudiant. Il tire un peu, comme un cerf-volant.",
  },
  easter_candle: {
    "The Easter Candle": "Le Cierge pascal",
    "As long as an arm, and hardly burned. Old Tommaso's hat is beside it.": "Long comme un bras, et à peine entamé. Le chapeau du vieux Tommaso est à côté.",
  },
  vitriol: {
    "The Sixth Carboy": "La Sixième Bonbonne",
    "Oil of vitriol, in green glass. The crate has gone black where it leaked.": "De l'huile de vitriol, dans du verre vert. La caisse a noirci à l'endroit de la fuite.",
  },
  marshs_canvas: {
    "Marsh's Canvas": "La Toile de Marsh",
    "Rolled, with the paint inside. It is heavier than a canvas should be, and it is not quite still.": "Roulée, la peinture en dedans. Elle est plus lourde qu'une toile ne devrait l'être, et elle n'est pas tout à fait immobile.",
  },
  wilburs_diary: {
    "Wilbur's Diary": "Le Journal de Wilbur",
    "A ledger, all in cipher, in a hand that was never a child's.": "Un registre, tout en chiffre, d'une écriture qui n'a jamais été celle d'un enfant.",
  },
  marble_head: {
    "The Marble Head": "La Tête de marbre",
    "A young man with his eyes closed. There are Greek letters round the base.": "Un jeune homme aux yeux clos. Il y a des lettres grecques autour du socle.",
  },
  green_idol: {
    "The Idol of Ib": "L'Idole d'Ib",
    "Sea-green, and no longer than a hand. It was facing the other way a moment ago.": "Vert de mer, et pas plus longue qu'une main. Il y a un instant, elle regardait de l'autre côté.",
  },
  zadok_bottle: {
    "Zadok's Bottle": "La Bouteille de Zadok",
    "Brown glass, and full to the stopper. He had been keeping it for when he woke.": "Du verre brun, et pleine jusqu'au bouchon. Il la gardait pour son réveil.",
  },
};
