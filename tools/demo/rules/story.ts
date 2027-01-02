/** The demo's pruning of the story (docs/DEMO_BUILD.md): see rules/index.ts. */

import { KEEP } from '../../../src/data/demoContent.ts';
import { PARTS } from '../../../src/data/journey.ts';
import type { PruneRule } from '../prune.ts';
import { ALL_REALMS, kept, realmsOrOther } from './keep.ts';

const hintsLeftOut = new Set<string>(KEEP.hintsLeftOut);
const keptRealms = new Set<string>(KEEP.regions);
const realms = new Set<string>(ALL_REALMS);

/**
 * The horrors' status lines and notices (`sig.*`: each belongs to a signature the demo does not keep; the Colour's has none of them) and
 * the Dunwich's powder, which only the full game's Dunwich Horror shows (`boss.powder`): the demo's bundle never holds their names.
 */
const horrorLinesLeftOut = (key: string): boolean => key.startsWith('sig.') || key === 'boss.powder' || ['act.nodens', 'act.powder'].includes(key); // (the keys of Nyarlathotep's and the Dunwich Horror's fights, 1.5.0)

/** A line of the field guide or a hint the demo leaves out (`hint.ship`), and a realm's epigraph the demo does not keep (`epigraph.pnakotus`). */
const lineKept = (key: string): boolean => {
  if (horrorLinesLeftOut(key)) return false;
  if (partLeftOut(key)) return false;
  if (key.startsWith('hint.') && hintsLeftOut.has(key.slice(5))) return false;
  if (key.startsWith('guide.title.') && hintsLeftOut.has(key.slice(12))) return false;
  if (key.startsWith('epigraph.') && realms.has(key.slice(9)) && !keptRealms.has(key.slice(9))) return false;
  return true;
};

/** The journey's parts the demo plays (data/journey.ts; 2026-11-28): those begun by a quest it keeps. Their words are `part.<id>` and `part.<id>.line`. */
const partsKept = new Set<string>(PARTS.filter((p) => (KEEP.quests as readonly string[]).includes(p.quest)).map((p) => p.id));
const partLeftOut = (key: string): boolean => key.startsWith('part.') && !partsKept.has(key.split('.')[1]);

const language = (file: string, decl: string): PruneRule => ({ file, decl, shape: 'properties', keep: lineKept });

/** A keepsake's lines (`keep.<id>`, `.note`, `.gift`: src/data/lang/keepsakes) stay when the demo keeps the keepsake; the page's own lines stay. */
const keepsakes = kept('keepsakes');
const keepsakeLine = (key: string): boolean => !key.startsWith('keep.') || keepsakes(key.split('.')[1]!);

/**
 * The story's translations (src/data/lang/story, 1.5.0): each language's table of a domain is keyed by the ids of the source it
 * translates, and cut by the same ids the demo keeps of that source, so the demo holds the lines of its own people, horrors and pages only.
 */
const storyTable = (domain: string, keep: (id: string) => boolean, mustRemove = true): PruneRule[] =>
  (['de', 'fr', 'es'] as const).map((l) => ({ file: `src/data/lang/story/${l}/${domain}.ts`, decl: `${l.toUpperCase()}_${domain.toUpperCase()}`, shape: 'properties', keep, mustRemove }));
const npcs = kept('npcs');
const shutIns = kept('shutIns');
const entities = kept('entities');

export const rules: readonly PruneRule[] = [
  // the journey's shape (data/journey.ts; 2026-11-28): the parts the demo plays, and the rings of the realms it keeps
  { file: 'src/data/journey.ts', decl: 'PARTS', shape: 'elements', by: 'id', keep: (id) => partsKept.has(id) },
  { file: 'src/data/journey.ts', decl: 'REALM_RING', shape: 'properties', keep: kept('regions') },
  // the field guide's hints and the veil's lines: the ones the demo leaves out, and the one quote that names a horror it does not keep
  { file: 'src/data/fieldGuide.ts', decl: 'GUIDE', shape: 'properties', keep: (k) => !hintsLeftOut.has(k) },
  { file: 'src/data/loreLines.ts', decl: 'QUOTES', shape: 'elements', by: 'self', keep: (s) => !s.includes('Cthulhu') },
  { file: 'src/data/loreLines.ts', decl: 'TIPS', shape: 'elements', by: { prop: 'topic' }, keep: (t) => !hintsLeftOut.has(t) },
  // the four languages' lines (src/data/lang: each is typed to hold every key, and the demo holds the ones it keeps)
  language('src/data/lang/en.ts', 'EN'),
  language('src/data/lang/de.ts', 'DE'),
  language('src/data/lang/fr.ts', 'FR'),
  language('src/data/lang/es.ts', 'ES'),
  // the screens' words, spread into each (1.5.0): the Court's heading names a horror the demo does not keep
  language('src/data/lang/screens/en.ts', 'EN_SCREENS'),
  language('src/data/lang/screens/de.ts', 'DE_SCREENS'),
  language('src/data/lang/screens/fr.ts', 'FR_SCREENS'),
  language('src/data/lang/screens/es.ts', 'ES_SCREENS'),
  // the menus' newer words, what each hint is called in the Field Guide among them
  ...(['en', 'de', 'fr', 'es'] as const).map((l) => language(`src/data/lang/menus/${l}.ts`, `${l.toUpperCase()}_MENUS`)),
  // the keepsakes' words: the ones of the keepsakes the demo's secrets hold
  ...(['en', 'de', 'fr', 'es'] as const).map((l): PruneRule => ({ file: `src/data/lang/keepsakes/${l}.ts`, decl: `${l.toUpperCase()}_KEEPSAKES`, shape: 'properties', keep: keepsakeLine })),
  // the story's translations, by the source's ids: the people (and the trader at the lamps), the rumours of a horror's fall, the mutterings, the epilogues
  ...storyTable('people', (id) => npcs(id) || id === 'trader'),
  ...storyTable('peopleShutIns', shutIns), // those shut in behind the lit doors
  ...storyTable('rumors', entities),
  ...storyTable('overheard', (id) => npcs(id) || shutIns(id)),
  ...storyTable('fates', npcs),
  { file: 'src/data/lang/story/fatesMore.ts', decl: 'MORE_FATES_LINES', shape: 'properties', keep: () => false }, // (no last page in the demo: rules/creatures.ts)
  ...storyTable('quests', kept('quests')),
  ...storyTable('questsShutIns', kept('quests')), // their favours
  ...storyTable('errands', kept('errands')), // and the things they send one to fetch
  ...storyTable('documents', kept('documents')),
  ...storyTable('documentsMore', kept('documents')),
  ...storyTable('places', kept('regions')),
  ...storyTable('placesDeep', kept('regions')),
  ...storyTable('placesFar', kept('regions')),
  ...storyTable('creatures', entities),
  ...storyTable('creaturesMore', entities),
  ...storyTable('creaturesLast', entities),
  ...storyTable('pois', kept('pois')),
  ...storyTable('poisMore', kept('pois')),
  ...storyTable('poisWorks', kept('pois')), // (the monuments' lines: docs/MONUMENTS.md)
  ...storyTable('deaths', realmsOrOther()),
  ...storyTable('blows', entities),
  ...storyTable('blowsMore', entities),
  ...storyTable('blowsFoes', entities, false), // (the standard enemies' own blows, 2026-12-02: so far only the demo's own creatures)
  ...storyTable('scenes', (id) => id === 'wake' || entities(id)),
  ...storyTable('arms', kept('weapons')),
  ...storyTable('achievements', kept('achievements')),
  ...storyTable('rooms', kept('dungeons')),
  ...storyTable('ways', kept('arenas')),
  ...storyTable('traps', kept('dungeons')),
  ...storyTable('wanderers', kept('wanderings')),
  ...storyTable('lore', (id) => id !== 'cthulhu' && !hintsLeftOut.has(id)),
];

export const rest: readonly string[] = [];
