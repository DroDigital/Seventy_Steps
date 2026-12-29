/** The things the side quests send one to fetch, in Spanish (data/errands.ts): a name, and what is seen of it as it is taken up, by thing. */

import type { StoryTable } from '..';

export const ES_ERRANDS: StoryTable = {
  ammonia: {
    "The Doctor's Ammonia": "El amoníaco del doctor",
    "Glass, in a basket of straw. Frost has grown on the outside of it.": "Vidrio, en una cesta de paja. Por fuera le ha crecido escarcha.",
  },
  counts_paper: {
    "The Old Count's Paper": "El papel del viejo conde",
    "Folded small and sealed in black. Somebody has broken the seal, read it, and closed it again.": "Doblado muy pequeño y lacrado en negro. Alguien ha roto el sello, lo ha leído y lo ha vuelto a cerrar.",
  },
  field_telephone: {
    "A box with a crank, and a wire that goes off through the grass. The box is warm.": "Una caja con una manivela, y un cable que se pierde entre la hierba. La caja está tibia.",
    ...(__DEMO__
      ? {
          "The Field Telephone": "El teléfono de campaña",
        }
      : {
          "Carter's Field Telephone": "El teléfono de campaña de Carter",
        }),
  },
  merwins_lantern: {
    "Merwin's Lantern": "El farol de Merwin",
    "Iron, and it has run like wax. The grass is grey in the shape of it.": "Hierro, y se ha corrido como la cera. La hierba se ha puesto gris con la forma del farol.",
  },
  jade_amulet: {
    "The Green Jade Amulet": "El amuleto de jade verde",
    "A winged hound, sitting. A long way off, a dog begins to bark.": "Un sabueso alado, sentado. Muy lejos, un perro empieza a ladrar.",
  },
  signed_leaf: {
    "The Leaf from the Black Book": "La hoja del libro negro",
    "One name on it, in a student's hand. It pulls a little, like a kite.": "Un solo nombre, con letra de estudiante. Tira un poco, como una cometa.",
  },
  easter_candle: {
    "The Easter Candle": "El cirio pascual",
    "As long as an arm, and hardly burned. Old Tommaso's hat is beside it.": "Largo como un brazo, y apenas gastado. El sombrero del viejo Tommaso está al lado.",
  },
  vitriol: {
    "The Sixth Carboy": "La sexta garrafa",
    "Oil of vitriol, in green glass. The crate has gone black where it leaked.": "Aceite de vitriolo, en vidrio verde. La madera de la caja se ha puesto negra donde goteó.",
  },
  marshs_canvas: {
    "Marsh's Canvas": "El lienzo de Marsh",
    "Rolled, with the paint inside. It is heavier than a canvas should be, and it is not quite still.": "Enrollado, con la pintura hacia dentro. Pesa más de lo que debería pesar un lienzo, y no está del todo quieto.",
  },
  wilburs_diary: {
    "Wilbur's Diary": "El diario de Wilbur",
    "A ledger, all in cipher, in a hand that was never a child's.": "Un libro de cuentas, todo en cifra, con una letra que nunca fue de niño.",
  },
  marble_head: {
    "The Marble Head": "La cabeza de mármol",
    "A young man with his eyes closed. There are Greek letters round the base.": "Un hombre joven con los ojos cerrados. Alrededor de la base hay letras griegas.",
  },
  green_idol: {
    "The Idol of Ib": "El ídolo de Ib",
    "Sea-green, and no longer than a hand. It was facing the other way a moment ago.": "Verde mar, y no más largo que una mano. Hace un momento miraba hacia el otro lado.",
  },
  zadok_bottle: {
    "Zadok's Bottle": "La botella de Zadok",
    "Brown glass, and full to the stopper. He had been keeping it for when he woke.": "Vidrio marrón, y llena hasta el tapón. La guardaba para cuando despertara.",
  },
};
