/**
 * How each of the people met in the dream is built and dressed, by their id (out of npcs.ts since 2026-12-25: a person may be seen, in the
 * opening's film, by a build that has nothing else of theirs: `OPENING_CAST`, demoContent.ts). Data only.
 */

export interface NpcLook {
  coat: 'tweed' | 'black' | 'grey' | 'rust' | 'robe';
  hat: 'none' | 'fedora' | 'bowler' | 'cap' | 'band';
  hair: 'grey' | 'dark' | 'white';
  beard?: boolean;
  glasses?: boolean;
  stoop?: number; // resting forward lean, radians
}

export const NPC_LOOKS = {
  peaslee: { coat: 'tweed', hat: 'none', hair: 'grey', glasses: true },
  gilman: { coat: 'black', hat: 'cap', hair: 'dark' },
  morgan: { coat: 'grey', hat: 'bowler', hair: 'dark', glasses: true },
  kuranes: { coat: 'robe', hat: 'band', hair: 'white', beard: true },
  zadok: { coat: 'rust', hat: 'cap', hair: 'white', beard: true, stoop: 0.35 },
  wilmarth: { coat: 'grey', hat: 'bowler', hair: 'dark', glasses: true },
  willett: { coat: 'black', hat: 'bowler', hair: 'grey', beard: true },
  curtis: { coat: 'rust', hat: 'fedora', hair: 'dark', beard: true },
  dyer: { coat: 'grey', hat: 'fedora', hair: 'grey', glasses: true },
  nathaniel: { coat: 'tweed', hat: 'fedora', hair: 'white', glasses: true, stoop: 0.12 },
  zamacona: { coat: 'rust', hat: 'none', hair: 'dark', beard: true },
  johansen: { coat: 'black', hat: 'cap', hair: 'grey', beard: true },
  akeley: { coat: 'grey', hat: 'none', hair: 'white', beard: true, stoop: 0.18 },
  carter: { coat: 'black', hat: 'fedora', hair: 'dark' },
  nasht: { coat: 'robe', hat: 'band', hair: 'white', beard: true },
} as const satisfies Readonly<Record<string, NpcLook>>;

/** The look of `id`, if they have one. */
export const npcLook = (id: string): NpcLook | undefined => (NPC_LOOKS as Readonly<Record<string, NpcLook>>)[id];
