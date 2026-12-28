/** Lo que dejan los enemigos, en español (loot/en.ts). */

import type { LootKey } from './en';

export const ES_LOOT: Readonly<Record<LootKey, string>> = {
  'loot.reagent': 'Dosis de reactivo',
  'loot.laudanum': 'Láudano',
  'loot.oil': 'Frasco de aceite de lámpara',
  'loot.rounds': 'Cartuchos',
  'loot.gold': 'Oro extraño',
  'loot.ruby': 'Rubí de las galeras',
  'loot.leaf': 'Hoja arrancada',
  'loot.star_stone': 'Piedra estelar',
  'loot.shard': 'Esquirla del Trapezoedro',
  'loot.held': '{n} de {most}',
  'loot.carried': 'llevas {n}',
  'loot.full': 'no cabe más',
  'loot.echoes': '+{n} Ecos',
  'loot.insight': '+{n} Discernimiento',
  'loot.some.reagent': 'reactivo',
  'loot.some.laudanum': 'láudano',
  'loot.some.oil': 'aceite de lámpara',
  'loot.some.rounds': 'cartuchos',
  'loot.some.salts': 'sales para el aceite',
  'loot.some.gold': 'oro extraño',
  'loot.some.ruby': 'rubíes',
  'loot.some.leaf': 'hojas arrancadas',
  'loot.some.star_stone': 'piedras estelares',
  'loot.some.shard': 'esquirlas',
  'beast.leaves': 'A veces deja: {things}.',
  'guide.title.spoils': 'Lo que dejan los muertos',
  'hint.spoils': 'Lo que matas entrega sus Ecos al instante, y a veces deja algo más en el suelo: una dosis, un frasco, cartuchos, una sal, oro extraño, una hoja arrancada de algún libro. Pasa por encima para recogerlo. Cuanto mayor es el enemigo, más a menudo deja algo, y el que muestra su otra forma a una mente que falla, más a menudo todavía. Descansa o muere, y lo que dejaste atrás ya no está; solo una piedra estelar o una esquirla espera donde cayó. El Bestiario dice lo que suele dejar cada uno.',
};
