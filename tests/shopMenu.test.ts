// The shop's item inspector says whose wares they are over the name of the ware (a local name once hid the merchant's).
import { expect, it, vi } from 'vitest';
import { SHOPS, WARES } from '../src/data/wares';
import { createWorldGame } from '../src/systems/game';
import { createShopMenu } from '../src/ui/shopMenu';
import type { Page } from '../src/ui/menuKit';
import type { InspectSpec } from '../src/ui/signInspector';

const seen = vi.hoisted(() => ({ rows: [] as InspectSpec[], first: [] as InspectSpec[], titles: [] as string[] }));

const node = (): HTMLElement => ({ dataset: {}, className: '', innerHTML: '' }) as unknown as HTMLElement;
const drawn = vi.hoisted(() => () => ({ dataset: {}, className: '', innerHTML: '' }));

vi.mock('../src/ui/menuKit', () => ({
  createScreen: () => ({ open: false, show: (page: Page) => page.build(node()), close: () => undefined }),
  option: () => node(),
  footer: () => undefined,
  title: (_panel: HTMLElement, text: string) => void seen.titles.push(text),
}));
vi.mock('../src/ui/menuParts', () => ({ box: drawn, columns: () => ({ split: drawn(), list: drawn() }), pictured: () => undefined }));
vi.mock('../src/ui/leafArt', () => ({ icon: drawn, item: (id: string) => ({ kind: 'item', id }) }));
vi.mock('../src/ui/menuChips', () => ({ beside: () => undefined, chips: () => undefined, price: () => undefined, resources: () => undefined }));
vi.mock('../src/ui/signInspector', () => ({
  BAR_COLOR: { might: '' },
  tagInspect: (_row: HTMLElement, spec: InspectSpec) => void seen.rows.push(spec),
  createInspector: (_split: HTMLElement, _list: HTMLElement, spec: InspectSpec) => void seen.first.push(spec),
}));

it('every ware is inspected under its merchant’s name, and by its own', () => {
  const g = createWorldGame();
  createShopMenu(g);
  g.events.emit('Trade', { shop: 'morgan', name: 'Dr. Francis Morgan' });
  expect(seen.titles).toEqual(['Dr. Francis Morgan']); // (the head sets it in capitals of its own)
  expect(seen.rows.map((s) => s.title)).toEqual(SHOPS.morgan.map((id) => WARES[id].name));
  expect(seen.first).toHaveLength(1);
  for (const s of [...seen.rows, ...seen.first]) expect(s.kicker).toBe('Dr. Francis Morgan');
});
