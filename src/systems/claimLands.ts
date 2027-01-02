/** The lands with a night sky of their own stars over them, in which the thing between Hydra and Argo Navis can be seen and heard (docs/OUTSIDENESS.md 4.2, 4.4). Data only. */

/** The waking world, where it comes the first time (the demo's: the university and Arkham). */
export const WAKING_REALMS: readonly string[] = __DEMO__ ? ['hub', 'arkham'] : ['hub', 'arkham', 'dunwich', 'innsmouth', 'providence', 'vermont'];

/** ...and the ice, from where Argo stands high: here it is seen and heard in the nights after. Under the rock of K'n-yan, in the Dreamlands and beyond there are other skies, or none. */
export const NIGHT_LANDS: readonly string[] = __DEMO__ ? WAKING_REALMS : [...WAKING_REALMS, 'mountains'];

/** ...and where there is nothing of it in the sky, and its tune comes from: there it is only piped (data/courtPiping.ts). None in the demo. */
export const COURT_LAND: string = __DEMO__ ? '' : 'court_centre';
