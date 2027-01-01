/** Ce que laissent les ennemis, en français (loot/en.ts). */

import type { LootKey } from './en';

export const FR_LOOT: Readonly<Record<LootKey, string>> = {
  'loot.reagent': 'Dose de réactif',
  'loot.laudanum': 'Laudanum',
  'loot.oil': 'Flacon d’huile à lampe',
  'loot.rounds': 'Cartouches',
  'loot.gold': 'Or étrange',
  'loot.ruby': 'Rubis des galères',
  'loot.leaf': 'Feuillet arraché',
  'loot.star_stone': 'Pierre-étoile',
  'loot.shard': 'Éclat du Trapézoèdre',
  'loot.held': '{n} sur {most}',
  'loot.carried': '{n} sur vous',
  'loot.full': 'plus de place',
  'loot.echoes': '+{n} Échos',
  'loot.insight': '+{n} Discernement',
  'loot.some.reagent': 'réactif',
  'loot.some.laudanum': 'laudanum',
  'loot.some.oil': 'huile à lampe',
  'loot.some.rounds': 'cartouches',
  'loot.some.salts': 'sels pour l’huile',
  'loot.some.gold': 'or étrange',
  'loot.some.ruby': 'rubis',
  'loot.some.leaf': 'feuillets arrachés',
  'loot.some.star_stone': 'pierres-étoiles',
  'loot.some.shard': 'éclats',
  'beast.leaves': 'Laisse parfois : {things}.',
  'guide.title.spoils': 'Ce que laissent les morts',
  'hint.spoils': 'Ce que vous tuez livre aussitôt ses Échos, et laisse parfois autre chose au sol : une dose, un flacon, des cartouches, un sel, de l’or étrange, un feuillet arraché à quelque livre. Marchez dessus pour le prendre. Plus l’ennemi est grand, plus souvent il laisse quelque chose, et celui qui montre son autre forme à un esprit défaillant, plus souvent encore. Reposez-vous ou mourez, et ce que vous avez laissé là n’y est plus ; seuls une pierre-étoile ou un éclat attendent où ils sont tombés. Le Bestiaire dit ce que chacun laisse d’ordinaire.',
};
