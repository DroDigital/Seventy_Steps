import { describe, expect, it } from 'vitest';
import { beside, type Spot } from '../src/ui/menuSteps';

const spot = (left: number, top: number, width = 100, height = 40): Spot => ({ left, top, width, height });

describe('Left and Right go to the choice that stands beside', () => {
  const three = [spot(0, 0), spot(120, 0), spot(240, 0), spot(0, 80, 340)]; // the difficulties, and a line under them
  it('steps along a row, and stops at its ends', () => {
    expect(beside(three, 0, 'right')).toBe(1);
    expect(beside(three, 1, 'right')).toBe(2);
    expect(beside(three, 2, 'right')).toBe(-1);
    expect(beside(three, 1, 'left')).toBe(0);
    expect(beside(three, 0, 'left')).toBe(-1);
  });
  it('does not leave the row for a line above or below it', () => {
    expect(beside(three, 3, 'left')).toBe(-1);
    expect(beside(three, 3, 'right')).toBe(-1);
  });
  it('goes up and down a grid by its columns, to the nearest where they do not line up', () => {
    const grid = [spot(0, 0), spot(120, 0), spot(0, 60), spot(120, 60), spot(60, 120)];
    expect(beside(grid, 0, 'down')).toBe(2);
    expect(beside(grid, 3, 'up')).toBe(1);
    expect(beside(grid, 2, 'down')).toBe(4);
    expect(beside(grid, 0, 'up')).toBe(-1);
  });
  it('finds nothing from nowhere', () => {
    expect(beside(three, -1, 'right')).toBe(-1);
    expect(beside([], 0, 'down')).toBe(-1);
  });
});
