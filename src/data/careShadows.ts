/**
 * The shadow beside one's own (2026-12-29; docs/IN_YOUR_CARE.md 3.2): from somebody's loss until it has been told truly, the investigator throws two by lamplight, his own,
 * and next to it that of whoever was lost: their height and stoop, their hat, and what they carried. It does nothing; it stands when he stands and goes when he goes, a
 * little late. Metres and degrees. Data only (render/careShadow.ts draws it, into the lamps' maps and nowhere else).
 */

import type { CareId } from './careFolk/types';

export interface CareShape {
  tall: number; // metres, without the hat
  broad: number; // half the breadth of their shoulders
  stoop: number; // degrees
  coat: number; // metres over the ground its hem hangs
  hat?: 'felt' | 'bowler' | 'cap';
  hand?: 'bottle' | 'bag' | 'stick' | 'case' | 'legs'; // in the hand that is farther from him (`case`: a violin's; `legs`: a brass thing's three, over the shoulder)
}

export const CARE_SHAPES: Readonly<Record<CareId, CareShape>> = {
  surveyor: { tall: 1.74, broad: 0.21, stoop: 5, coat: 0.72, hat: 'felt', hand: 'legs' },
  ward_father: { tall: 1.7, broad: 0.22, stoop: 14, coat: 0.6, hand: 'stick' },
  zadok: { tall: 1.62, broad: 0.21, stoop: 24, coat: 0.62, hat: 'cap', hand: 'bottle' },
  casey: { tall: 1.7, broad: 0.24, stoop: 7, coat: 0.66, hat: 'bowler', hand: 'bag' },
  nathaniel: { tall: 1.72, broad: 0.2, stoop: 10, coat: 0.6, hat: 'felt', hand: 'stick' },
  b67: { tall: 1.76, broad: 0.21, stoop: 4, coat: 0.7, hat: 'felt', hand: 'bag' },
  zann: { tall: 1.5, broad: 0.19, stoop: 30, coat: 0.56, hand: 'case' },
};

export const CARE_SHADOW = {
  beside: 0.62, // metres to the side of him, across the light
  behind: 0.16, // ...and farther from the lamp
  late: 0.32, // seconds it lags behind him in coming round, as the lamps change
  stride: 1.35, // metres of ground to one swing of a leg and back
  swing: 26, // degrees a leg goes forward
  walks: 1.2, // m/s at which it takes its whole stride
  lamp: 14, // metres within which a lamp has a say in where it falls
} as const;
