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
    "It wrenches a stone from the ground and heaves it high; it falls where you stood. Keep moving when you hear it.": "Il arrache une pierre au sol et la soulève bien haut ; elle tombe là où vous étiez. Restez en mouvement quand vous l'entendez.",
    "The scream of the dead takes the mind, not the body. Put a wall between you, or strike it while it screams.": "Le cri des morts prend l'esprit, non le corps. Mettez un mur entre vous, ou frappez-le pendant qu'il crie.",
  },
  cthulhu_cultist: {
    "The knife in its hand comes across, quick and short. Guard it; there is little weight behind it.": "Le couteau qu'il tient passe en travers, vif et court. Parez-le ; il y a peu de poids derrière.",
    "It raises the knife in both hands, as for a sacrifice; it comes down late and straight. Step aside, then strike.": "Il lève le couteau à deux mains, comme pour un sacrifice ; il descend tard et droit. Écartez-vous, puis frappez.",
    "Its rite turns from left to right: a cut, a cut back, then a leap and a stab. Guard the cuts, and roll the leap.": "Son rite tourne de gauche à droite : une entaille, une entaille en retour, puis un bond et un coup de lame. Parez les entailles, et roulez sous le bond.",
    "The rite ends in a leap and a stab, a breath late. Roll as it leaves the ground, then strike as it lands.": "Le rite s'achève sur un bond et un coup de lame, un souffle plus tard. Roulez quand il quitte le sol, puis frappez quand il retombe.",
    "It runs at you shoulder first, to jostle you off your feet. Roll aside as it starts its run.": "Il court sur vous l'épaule en avant, pour vous renverser. Roulez de côté quand il s'élance.",
    "The chant it cannot pronounce takes the mind. Put a wall between you, or cut it short.": "La psalmodie qu'il ne sait pas prononcer prend l'esprit. Mettez un mur entre vous, ou coupez-la court.",
    "It howls in its frenzy, and the mind reels. You hear it bellow first: put stone between you, or strike it as it howls.": "Il hurle dans sa frénésie, et l'esprit chancelle. Vous l'entendez d'abord mugir : mettez de la pierre entre vous, ou frappez-le pendant qu'il hurle.",
  },
  exham_troglodyte: {
    "It gnaws low and quick from all fours, as the drove gnawed the bones of its pens. Guard low, or step back a pace.": "Il ronge bas et vite, à quatre pattes, comme le troupeau rongeait les os de ses enclos. Parez bas, ou reculez d'un pas.",
    "It seizes and drags you down to feed, and no guard holds it. Roll away as its arms open.": "Il vous saisit et vous traîne à terre pour se repaître, et aucune garde ne le retient. Roulez au loin quand ses bras s'ouvrent.",
    "In its frenzy it flails both arms down, then falls on you with its teeth. Guard the arms, and roll the fall.": "Dans sa frénésie, il abat ses deux bras, puis tombe sur vous les dents en avant. Parez les bras, et roulez sous la chute.",
    "It gibbers in the speech its kind has lost, and the mind goes with it. Put stone between you, or strike it quiet.": "Il baragouine dans la langue que les siens ont perdue, et l'esprit s'en va avec. Mettez de la pierre entre vous, ou frappez-le jusqu'au silence.",
    "It lobs a gnawed skull from the heaps; it comes down where you stood. Keep moving and it falls behind you.": "Il lance un crâne rongé tiré des tas ; il retombe là où vous étiez. Restez en mouvement, et il tombe derrière vous.",
  },
  rat_swarm: {
    "Lean jaws gnaw as the swarm runs over your feet. Roll out of it, and strike while it mills.": "Des mâchoires efflanquées rongent tandis que la nuée vous court sur les pieds. Roulez hors d'elle, et frappez tandis qu'elle grouille.",
  },
  moon_bog_wraith: {
    "Its flutes pipe and the mind follows them. Put stone between you, or strike it while it pipes.": "Ses flûtes jouent et l'esprit les suit. Mettez de la pierre entre vous, ou frappez-le pendant qu'il joue.",
    "Its arms beckon, and the body follows them to the water. Walk away against it: it cannot hold one who keeps walking.": "Ses bras font signe, et le corps les suit vers l'eau. Éloignez-vous en marchant : il ne peut retenir qui continue de marcher.",
    "Come into its arms and they close and draw you under; no guard holds them. Roll back out as they rise.": "Entrez dans ses bras et ils se referment et vous entraînent au fond ; aucune garde ne les retient. Roulez hors d'eux quand ils se lèvent.",
  },
  being_from_beyond: {
    "It launches itself and closes over you, as the things beyond devour one another. No guard holds it; roll as it gathers.": "Il se jette sur vous et se referme, comme les choses de l'au-delà se dévorent entre elles. Aucune garde ne le retient ; roulez quand il se ramasse.",
    "Its filaments quiver out all round it at once. Step back past their reach, or roll through them.": "Ses filaments jaillissent en tremblant tout autour de lui à la fois. Reculez hors de leur portée, ou roulez au travers.",
  },
};
