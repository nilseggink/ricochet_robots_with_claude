import { describe, expect, it } from 'vitest';
import { fullRoute, improvedIcons, legsOf, mergeLegs, mergeStores, upgradeStore } from './best';
import type { Level } from './types';

// One blue robot in an open 3x3 room; it stops in the corners.
const level: Level = {
  name: 'test',
  rows: 3,
  cols: 3,
  walls: [],
  robots: [{ colour: 'blue', pos: { row: 0, col: 0 } }],
  icons: [
    { id: 'a', shape: 'play', colour: 'blue', pos: { row: 0, col: 2 } },
    { id: 'b', shape: 'book', colour: 'blue', pos: { row: 2, col: 2 } },
  ],
  order: ['a', 'b'],
};
const legs = (text: string, at = 't') => legsOf(level, text, at);

describe('legsOf', () => {
  it('gives one leg per collected icon, without needing a full solution', () => {
    expect(legs('1R')).toEqual({ a: { moves: '1R*', count: 1, before: '', savedAt: 't' } });
    expect(legs('1D 1R 1U 1L 1D 1R')).toEqual({
      a: { moves: '1D 1R 1U*', count: 3, before: '', savedAt: 't' },
      b: { moves: '1L 1D 1R*', count: 3, before: '1D 1R 1U*', savedAt: 't' },
    });
  });

  it('ignores an unfinished leg and stops at an impossible move', () => {
    expect(legs('1D')).toEqual({});
    expect(Object.keys(legs('1R 1R 1D'))).toEqual(['a']);
    expect(Object.keys(legs('1R 2D 1D'))).toEqual(['a']);
    expect(() => legs('nonsense')).toThrow();
  });

  it('keeps the route that a leg needs', () => {
    expect(fullRoute(legs('1R 1D').b)).toBe('1R* 1D*');
    expect(fullRoute(legs('1R').a)).toBe('1R*');
  });
});

describe('mergeLegs', () => {
  it('compares each icon by itself, not the total', () => {
    const saved = legs('1R 1L 1D 1R', 'old'); // a: 1, b: 3, total 4
    const found = legs('1D 1U 1D 1R 1U 1D', 'new'); // a: 5, b: 1, total 6
    expect(improvedIcons(saved, found)).toEqual(['b']);
    const merged = mergeLegs(saved, found);
    expect(merged.a).toBe(saved.a);
    expect(merged.b).toBe(found.b);
  });

  it('keeps the saved leg on a tie', () => {
    const saved = legs('1R', 'old');
    expect(mergeLegs(saved, legs('1R', 'new')).a.savedAt).toBe('old');
  });

  it('merges stores per puzzle', () => {
    const merged = mergeStores({ x: legs('1R') }, { x: legs('1D 1R 1U 1D'), y: legs('1R') });
    expect([merged.x.a.count, merged.x.b.count, merged.y.a.count]).toEqual([1, 1, 1]);
  });
});

describe('upgradeStore', () => {
  it('splits an old full solution into legs and leaves the new format alone', () => {
    const old = { test: { moves: '1R* 1L 1D 1R*', count: 4, savedAt: 't' } };
    const upgraded = upgradeStore(old, [level]);
    expect(upgraded).toEqual({ test: legs('1R 1L 1D 1R') });
    expect(upgradeStore(upgraded, [level])).toEqual(upgraded);
  });

  it('handles an empty store', () => {
    expect(upgradeStore({}, [level])).toEqual({});
    expect(upgradeStore(null, [level])).toEqual({});
  });
});
