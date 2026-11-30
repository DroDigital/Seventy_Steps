/** Les mots du jeu à deux, en français (coop/en.ts). */

import type { CoopKey } from './en';

export const FR_COOP: Readonly<Record<CoopKey, string>> = {
  'pause.coop': 'Compagnon',
  'coop.title': 'COMPAGNON',
  'coop.note': 'Un second rêveur devant cet écran, avec sa propre manette. Il partage vos niveaux, vos armes et vos Échos ; l’arme qu’il tient, son revolver, son Réactif et sa cible sont à lui. La caméra, la carte, les signes et les gens sont à vous. Abattu, il se vide de son sang si vous ne vous agenouillez pas près de lui en maintenant {interact}.',
  'coop.call': 'Appeler un compagnon',
  'coop.waiting': 'Appuyez sur A ou Start sur la seconde manette…',
  'coop.noPad': 'Aucune seconde manette ne se fait entendre : branchez-en une et appuyez sur un bouton. Si vous jouez vous-même à la manette, le compagnon en a besoin d’une autre.',
  'coop.dismiss': 'Renvoyer le compagnon',
  'coop.holds': 'Le compagnon tient {pad}.',
  'coop.lost': 'La manette du compagnon ne se fait plus entendre. Rebranchez-la, ou renvoyez-le.',
  'coop.controls': 'SA MANETTE',
  'coop.controlsLine': 'RB, RT frapper · LB garde · LT parer · B rouler, maintenir pour courir · X revolver · croix ← recharger · Y Réactif · R3 cibler, stick droit pour changer · croix → arme suivante · Start pause',
  'coop.harder': 'Avec un compagnon debout, chaque ennemi et chaque horreur a deux fois plus de vie.',
  'coop.n.joined': 'UN COMPAGNON REJOINT LE RÊVE',
  'coop.n.left': 'LE COMPAGNON S’ÉVEILLE ET S’EN VA',
  'coop.n.downed': 'VOTRE COMPAGNON EST ABATTU · AGENOUILLEZ-VOUS PRÈS DE LUI',
  'coop.n.raised': 'VOTRE COMPAGNON SE RELÈVE',
  'coop.n.bledOut': 'VOTRE COMPAGNON SOMBRE DANS LE RÊVE',
  'coop.n.returned': 'VOTRE COMPAGNON REVIENT',
  'coop.n.lost': 'LA MANETTE DU COMPAGNON EST PERDUE',
  'coop.n.found': 'LA MANETTE DU COMPAGNON EST RETROUVÉE',
  'coop.raise': '{key} · MAINTENIR · RELEVER VOTRE COMPAGNON',
  'coop.tag': 'II',
  'coop.bleeding': 'SE VIDE · {n}',
  'coop.away': 'REVIENT DANS {n}',
  'coop.aboard': 'À BORD',
};
