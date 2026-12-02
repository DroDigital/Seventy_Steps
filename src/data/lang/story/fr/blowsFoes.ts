/**
 * How each standard enemy's own blows are met (2026-12-02; data/foeMoves.ts, the lines under UNMADE), by the creature in French.
 * Kept apart from the horrors' (blowsMore.ts) as the tiers are written.
 */

import type { StoryTable } from '..';

export const FR_BLOWSFOES: StoryTable = {
  ghoul: {
    "The jaws come straight and quick, with no swing to warn of them. Guard, or keep a pace further off than it likes.": "Les mâchoires viennent droit et vite, sans élan pour les annoncer. Parez, ou tenez-vous un pas plus loin qu'elle ne le voudrait.",
    "Both arms rake from its right round to its left. Roll into them as they come, not away, and you are through.": "Les deux bras ratissent de sa droite jusqu'à sa gauche. Roulez vers eux quand ils viennent, non à l'opposé, et vous êtes passé.",
    "It worries its prey: a rake, a backhand, then a pounce with the teeth. Guard the two claws, and roll the pounce.": "Elle harcèle sa proie : un coup de griffes, un revers, puis un bond, les dents en avant. Parez les deux griffes, et roulez sous le bond.",
    "The pounce that ends its worrying is the heavy one, a breath late. Roll it, then strike while it gathers itself.": "Le bond qui achève son harcèlement est le coup lourd, un souffle plus tard. Roulez, puis frappez pendant qu'elle se ramasse.",
    "It drops to all fours and bounds, the teeth last. Roll aside as its hands leave the ground, and it lands past you.": "Elle se laisse tomber à quatre pattes et bondit, les dents en dernier. Roulez de côté quand ses mains quittent le sol, et elle retombe au-delà de vous.",
    "It claws a bone from the ground and hurls it. You hear it dig: turn, and step off the line of the throw.": "Elle arrache un os à la terre et le lance. Vous l'entendez creuser : retournez-vous, et sortez de la ligne du jet.",
    "Its meeping and glibbering take the mind, not the body. Put stone between you, or strike it while it cries.": "Ses piaulements et ses baragouins prennent l'esprit, non le corps. Mettez de la pierre entre vous, ou frappez-la pendant qu'elle crie.",
  },
  reanimated_corpse: {
    "One hand claws down across you, quick and light: so it clawed the watchman. Guard it, or step back a pace.": "Une main vous griffe en travers, rapide et légère : c'est ainsi qu'il déchira le veilleur. Parez, ou reculez d'un pas.",
    "Both arms reach to seize and tear, and no guard holds them. Roll away as its hands open.": "Ses deux bras se tendent pour saisir et déchirer, et aucune garde ne les arrête. Roulez au loin quand ses mains s'ouvrent.",
    "It hammers both fists down as on a door, then beats its head into you. Guard the fists; roll the head.": "Il abat ses deux poings comme sur une porte, puis vous frappe de la tête. Parez les poings ; roulez sous la tête.",
    "It wrenches a stone from the wall and heaves it high; it falls where you stood. Keep moving when you hear it.": "Il arrache une pierre au mur et la soulève bien haut ; elle tombe là où vous étiez. Restez en mouvement quand vous l'entendez.",
    "The scream of the dead takes the mind, not the body. Put a wall between you, or strike it while it screams.": "Le cri des morts prend l'esprit, non le corps. Mettez un mur entre vous, ou frappez-le pendant qu'il crie.",
  },
};
