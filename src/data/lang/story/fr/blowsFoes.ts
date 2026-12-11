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
    "Its fist comes across, wild and short. Guard it; there is little weight behind it.": "Son poing passe en travers, sauvage et court. Parez-le ; il y a peu de poids derrière.",
    "It raises both fists over its head and clubs them down, late and straight. Step aside, then strike.": "Il lève les deux poings au-dessus de sa tête et les abat, tard et droit. Écartez-vous, puis frappez.",
    "Its rite turns left to right: a blow, a blow back, then a leap and a fist driven down. Guard the blows, roll the leap.": "Son rite tourne de gauche à droite : un coup, un coup en retour, puis un bond et un poing abattu. Parez les coups, et roulez sous le bond.",
    "The rite ends in a leap and a fist driven down, a breath late. Roll as it leaves the ground, then strike as it lands.": "Le rite s'achève sur un bond et un poing abattu, un souffle plus tard. Roulez quand il quitte le sol, puis frappez quand il retombe.",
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
    "Its whole mass quivers out all round it at once. Step back past its reach, or roll through it.": "Toute sa masse frémit d'un coup tout autour de lui. Reculez hors de sa portée, ou roulez au travers.",
  },
  deep_one: {
    "One long webbed paw rakes across from its crouch, the claws first. Guard it, or step back a pace.": "Une longue patte palmée ratisse en travers depuis sa posture tapie, les griffes en avant. Parez-la, ou reculez d'un pas.",
    "Both paws seize, and it hops back toward the water with what they hold. No guard holds it: roll as the paws go wide.": "Les deux pattes saisissent, et il bondit en arrière vers l'eau avec ce qu'elles tiennent. Aucune garde ne le retient : roulez au loin quand les pattes s'écartent.",
    "Both arms flail down at you, then it hops in and comes down on all four. Guard the arms, and roll the fall.": "Les deux bras s'abattent sur vous, puis il bondit et retombe à quatre pattes. Parez les bras, et roulez à la chute.",
    "It drops to all four and hops at you, the paws first. Roll aside as it gathers itself.": "Il se laisse tomber à quatre pattes et bondit sur vous, les pattes en avant. Roulez de côté quand il se ramasse.",
    "Its throat swells and the gills stand out: a gout of sea-water follows. Keep moving and it falls behind you.": "Sa gorge enfle et ses ouïes se dressent : un jet d'eau de mer suit. Restez en mouvement et il tombe derrière vous.",
    "It throws its head back and bays, and the mind reels. Put stone between you, or strike it as it bays.": "Il rejette la tête en arrière et aboie, et l'esprit vacille. Mettez la pierre entre vous, ou frappez-le pendant qu'il aboie.",
  },
  innsmouth_hybrid: {
    "The huge hand swings across, the short fingers curled into the palm. Guard it; it is quick, not heavy.": "L'énorme main passe en travers, les doigts courts recourbés dans la paume. Parez-la ; elle est rapide, pas lourde.",
    "Both large hands close on you, and no guard holds them. Roll away as they rise.": "Les deux grandes mains se referment sur vous, et aucune garde ne les retient. Roulez au loin quand elles se lèvent.",
    "Two firm knocks of the fist, then its whole weight at the shoulder. Guard the knocks, and roll the battering.": "Deux coups fermes du poing, puis tout son poids à l'épaule. Parez les coups, et roulez sous la charge.",
    "The knocking turns to a battering: its whole weight comes in at the shoulder, a breath late. Roll it, then strike.": "Les coups deviennent une charge : tout son poids arrive à l'épaule, un souffle plus tard. Roulez, puis frappez.",
    "It swings a lantern back and flings it underhand; it comes down where you stood. Keep moving and it falls behind you.": "Il balance une lanterne en arrière et la jette par en dessous ; elle tombe là où vous étiez. Restez en mouvement et elle tombe derrière vous.",
    "It croaks and jabbers in its guttural patois, and the mind goes with it. Put stone between you, or strike it quiet.": "Il croasse et baragouine dans son patois guttural, et l'esprit s'en va avec. Mettez la pierre entre vous, ou frappez-le jusqu'au silence.",
  },
  dagon_priest: {
    "A webbed paw sweeps out of the wide sleeve. It is light: guard it, or step back.": "Une patte palmée jaillit de la large manche. Elle est légère : parez-la, ou reculez.",
    "It crouches and hops onto you, the robes flung out. Step aside as it crouches, then strike.": "Il s'accroupit et bondit sur vous, les robes déployées. Écartez-vous quand il s'accroupit, puis frappez.",
    "Both robed arms come down over you, then it bows and drives the tiara's peak in. Guard the arms, and roll the bow.": "Les deux bras drapés s'abattent sur vous, puis il s'incline et enfonce la pointe de la tiare. Parez les bras, et roulez sous la révérence.",
    "Its bow ends its blows: the tiara's peak driven down, a breath late. Roll it, then strike its back.": "Sa révérence achève ses coups : la pointe de la tiare enfoncée, un souffle plus tard. Roulez, puis frappez son dos.",
    "It drops its lead charm and prays; a Deep One comes up where it falls. Strike while it prays, or make ready for two.": "Il laisse tomber son charme de plomb et prie ; un Profond surgit là où il tombe. Frappez-le pendant qu'il prie, ou préparez-vous à deux.",
    "The Order's howling takes the mind. Put a wall between you, or strike the singer quiet.": "Le hurlement de l'Ordre prend l'esprit. Mettez un mur entre vous, ou faites taire le chanteur.",
    "It points, and the sea rises under your feet a moment later. When the ground darkens, leave it.": "Il pointe, et la mer monte sous vos pieds un instant plus tard. Quand le sol s'assombrit, quittez-le.",
  },
  martense_degenerate: { // (2026-12-08, Phase 11)
    "Its snout drops forward and the yellow fangs snap at your face. Guard it; it is quick, not heavy.": "Son museau plonge en avant et les crocs jaunes claquent vers votre visage. Parez ; c'est rapide, pas lourd.",
    "It rears and rakes one heavy clawed arm wide across you. Roll in under the arm as it comes.": "Il se dresse et ratisse largement un lourd bras griffu en travers de vous. Roulez sous le bras quand il vient.",
    "Its talons tear from the left, then the right, then it comes in with the teeth. Guard the claws; roll the teeth.": "Ses serres déchirent par la gauche, puis par la droite, puis il vient avec les dents. Parez les griffes ; roulez devant les dents.",
    "It ends its tearing teeth first, to worry and chew, a breath late. Roll it, then strike while it chews.": "Il achève son déchirement les dents en avant, pour mordre et mâcher, un souffle plus tard. Roulez, puis frappez pendant qu'il mâche.",
    "It drops flat on all fours and springs in low, talons first. Roll aside as it flattens, and it lands past you.": "Il se jette à plat sur ses quatre membres et bondit bas, serres en avant. Roulez de côté quand il s'aplatit, et il retombe derrière vous.",
    "It rakes up a clod of its burrow and heaves it high; it falls where you stood. You hear it dig: keep moving.": "Il arrache une motte de son terrier et la lance haut ; elle tombe là où vous étiez. Vous l'entendez creuser : continuez de bouger.",
    "It freezes and stares, one eye blue, one brown, and makes no sound. Break its sight, or strike it where it crouches.": "Il se fige et fixe, un œil bleu, un brun, sans un bruit. Brisez son regard, ou frappez-le là où il est tapi.",
  },
  mi_go: { // (2026-12-11, Phase 11)
    "It cocks one forelimb aside and its saw-toothed nipper shears across. Guard it; it is quick, not heavy.": "Il plie un membre avant de côté et sa pince en dents de scie tranche en travers. Parez ; c'est rapide, pas lourd.",
    "It rears on its hindmost legs and spreads both nippers wide to bear you off alive. No guard holds it; roll.": "Il se dresse sur ses pattes arrière et ouvre grand ses deux pinces pour vous emporter vivant. Aucune parade ne tient ; roulez.",
    "Its upper limbs clatter out like horn, then both nippers clap in. Guard the clatter; roll the clap.": "Ses membres supérieurs claquent comme de la corne, puis ses deux pinces se referment. Parez le claquement ; roulez sous les pinces.",
    "After the clatter both nippers clap in on you, a breath late. Roll it, then strike its soft back.": "Après le claquement, ses deux pinces se referment sur vous, un souffle plus tard. Roulez, puis frappez son dos mou.",
    "Its fungoid back heaves with a wet hiss; a nipper plucks a pod of pink spores from it and flings it. Step aside.": "Son dos fongique se gonfle dans un sifflement humide ; une pince y cueille une cosse de spores roses et la lance. Écartez-vous.",
    "Its head flashes colour on colour and it buzzes like some vast insect. Break its line, or strike it quiet.": "Sa tête flamboie couleur après couleur et il bourdonne comme un insecte immense. Rompez sa ligne, ou frappez-le pour le faire taire.",
  },
  thousand_young: { // (2026-12-08, Phase 11)
    "Its blunt front darts at you and the hidden maw snaps shut. Guard it; it is quick, not heavy.": "Son front massif fonce sur vous et la gueule cachée claque. Parez ; c'est rapide, pas lourd.",
    "It braces on all four legs and the tentacles on its back whip wide across its front. Step back, or roll under.": "Il s'arc-boute sur ses quatre pattes et les tentacules de son dos fouettent largement devant lui. Reculez, ou roulez dessous.",
    "A cloven forefoot slams down, then it rears and crashes down on both. Guard the first; roll the second.": "Un sabot fendu de devant s'abat, puis il se cabre et retombe sur les deux. Parez le premier ; roulez devant le second.",
    "It rears after the first hoof and comes down on both, a breath late. Roll it, then strike its flank.": "Après le premier sabot il se cabre et retombe sur les deux, un souffle plus tard. Roulez, puis frappez son flanc.",
    "Its brow drops, the tentacles lie back, and it charges on its hooves. Roll aside late, and it thunders past.": "Son front s'abaisse, les tentacules se couchent, et il charge sur ses sabots. Écartez-vous au dernier moment, et il passe dans un grondement.",
    "It hunkers low and retches black ichor at you, which lies a while where it falls. Keep moving, and keep out of it.": "Il se tapit et vous crache une gerbe noire d'ichor, qui reste un moment où elle tombe. Bougez, et n'y marchez pas.",
    "It lifts its front, gapes and brays, the call of the Black Goat of the Woods. Get behind stone, or strike it quiet.": "Il lève son front, ouvre la gueule et bêle, l'appel de la Chèvre Noire des Bois. Mettez de la pierre entre vous, ou frappez-le jusqu'au silence.",
  },
  winged_hybrid: {
    "The long bare neck darts and the hooked beak tears once. Guard it; it is quick, not heavy.": "Le long cou nu se détend et le bec crochu déchire une fois. Parez-le ; il est rapide, pas lourd.",
    "It heaves up on both wings and flops its whole weight down on you. Roll out from under as the wings go up.": "Il se hisse sur ses deux ailes et laisse s'abattre tout son poids sur vous. Roulez hors de dessous quand les ailes montent.",
    "It hops and the webbed feet rake at you, then a wing comes round, the claw at its wrist. Guard the feet; roll the wing.": "Il sautille et ses pieds palmés vous griffent, puis une aile revient, la griffe à son poignet. Parez les pieds ; roulez sous l'aile.",
    "The wing comes round after the feet, the hooked claw at its wrist, a breath late. Roll it, then strike.": "L'aile revient après les pieds, la griffe crochue au poignet, un souffle plus tard. Roulez, puis frappez.",
    "It beats up heavily and comes down on you feet first. A shot brings it down; else roll as it drops.": "Il s'élève à lourds battements et retombe sur vous les pieds en avant. Un tir l'abat ; sinon roulez quand il descend.",
    "Its neck pumps and it throws up a foul mess at you, which lies a while where it falls. Keep moving, and keep out of it.": "Son cou se contracte et il vous vomit une bouillie immonde, qui reste un moment où elle tombe. Bougez, et n'y marchez pas.",
    "It spreads its wings and shrieks, a sound no sound brain will remember. Put stone between you, or strike it quiet.": "Il déploie ses ailes et hurle, un son dont nul cerveau sain ne se souviendra. Mettez de la pierre entre vous, ou faites-le taire.",
  },
};
