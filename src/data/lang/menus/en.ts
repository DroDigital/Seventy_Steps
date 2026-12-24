/**
 * The words the menus gained when they were made anew (2026-12-23), in English: the names of a weapon's figures, which were written in English
 * whatever the language, and what the pages' new pictures and columns say. Spread into the English table (data/lang/en.ts); each language
 * holds the same keys (menus/de.ts, fr.ts, es.ts).
 */

export const EN_MENUS = {
  // a weapon's figures (ui/signInspector.ts, ui/armsPage.ts, ui/findCard.ts)
  'arms.light': 'Light blow',
  'arms.heavy': 'Heavy blow',
  'arms.shot': 'Shot',
  'arms.reach': 'Reach',
  'arms.lands': 'Lands in',
  'arms.cost': 'Stamina',
  'arms.tab.keepsakes': 'Keepsakes',
  'arms.loaded': '{ammo} / {chamber} loaded  ·  {spare} spare',
  'relic.keptHead': 'KEPT',
  'stat.health': 'Health',
  'stat.stamina': 'Stamina',
  'stat.damage': 'Damage',
  'stat.sanity': 'Sanity',
  'carry.laudanum': 'Laudanum',
  'carry.spare': 'loaded, {n} spare',
  'carry.canLevel': 'Echoes, enough to level up',
  'pause.charted': '{n}% charted',
  'pause.open': '{n} open',
  'pause.withYou': 'with you',
  'arms.held': 'In hand',
  'arms.carried': 'Carried',
  // what a page shows beside its list
  'menu.next': 'Next',
  'menu.level': 'Level {n}',
  // the settings' pictures and the controls (ui/settingViews.ts, ui/controlsTab.ts)
  'set.view.signs': 'It is right when the first of the three signs can only just be seen.',
  'ctl.group.self': 'Body and world',
  'ctl.block': 'Block',
  'ctl.parry': 'Parry',
  // the achievements (ui/achievements.ts)
  'ach.earned': 'Earned',
  'ach.open': 'Still to earn',
  'ach.sofar': 'So far',
};

export type MenusKey = keyof typeof EN_MENUS;
