/** Les mots du jeu à deux, en français (coop/en.ts). */

import type { CoopKey } from './en';

export const FR_COOP: Readonly<Record<CoopKey, string>> = {
  'pause.coop': 'Compagnon',
  'coop.title': 'COMPAGNON',
  'coop.note': 'Votre compagnon joue sur le même écran et partage vos niveaux, vos armes et vos Échos. Il a sa propre arme équipée, son revolver, son Réactif et son verrouillage de cible. Vous contrôlez la caméra, la carte, les Signes des Anciens et les conversations. S’il tombe, maintenez {interact} près de lui avant qu’il ne se vide de son sang.',
  'coop.call': 'Appeler un compagnon',
  'coop.waiting': 'Appuyez sur {interact} ou {pause} sur la manette de votre compagnon…',
  'coop.noPad': 'Branchez une manette pour votre compagnon et appuyez sur un bouton. Chaque joueur à la manette a besoin de la sienne.',
  'coop.dismiss': 'Renvoyer le compagnon',
  'coop.holds': 'Le compagnon tient {pad}.',
  'coop.lost': 'La manette du compagnon ne se fait plus entendre. Rebranchez-la, ou renvoyez-le.',
  'coop.controls': 'SA MANETTE',
  'coop.controlsLine': '{light} attaque légère · {heavy} attaque lourde · {block} garde · {parry} parade · {dodge} roulade, maintenir pour courir · {shoot} tirer · Croix ← recharger · {heal} Réactif · {lock} verrouiller, poussez brièvement le stick droit pour changer de cible · Croix → arme suivante · {pause} pause',
  'coop.harder': 'Avec un compagnon debout, chaque ennemi et chaque horreur a deux fois plus de vie.',
  'coop.n.joined': "Un compagnon rejoint le rêve",
  'coop.n.left': "Le compagnon s’éveille et s’en va",
  'coop.n.downed': "Compagnon à terre · Approchez pour le relever",
  'coop.n.raised': "Votre compagnon se relève",
  'coop.n.bledOut': "Votre compagnon sombre dans le rêve",
  'coop.n.returned': "Votre compagnon revient",
  'coop.n.lost': "La manette du compagnon est perdue",
  'coop.n.found': "La manette du compagnon est retrouvée",
  'coop.raise': "Maintenez {interact} pour relever le compagnon",
  'coop.tag': 'II',
  'coop.bleeding': "Se vide de son sang · {n}",
  'coop.away': "Revient dans {n}",
  'coop.aboard': "À bord",
};
