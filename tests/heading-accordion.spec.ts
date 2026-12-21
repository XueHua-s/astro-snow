import { describe, expect, it } from 'vitest';
import { expandHeadingPath } from '../src/hooks/useHeadingTree';
import { buildHeadingTree } from '../src/hooks/useHeadingTree/tree-utils';

// a (h2) > a1 (h3) > a1x (h4); a > a2 (h3) > a2x (h4); b (h2) > b1 (h3); c (h2)
const tree = buildHeadingTree([
  { id: 'a', text: 'A', level: 2 },
  { id: 'a1', text: 'A1', level: 3 },
  { id: 'a1x', text: 'A1x', level: 4 },
  { id: 'a2', text: 'A2', level: 3 },
  { id: 'a2x', text: 'A2x', level: 4 },
  { id: 'b', text: 'B', level: 2 },
  { id: 'b1', text: 'B1', level: 3 },
  { id: 'c', text: 'C', level: 2 },
]);

describe('expandHeadingPath', () => {
  it('expands the ancestor path and collapses expandable siblings per level', () => {
    const before = new Set(['b', 'a2', 'unrelated']);
    const next = expandHeadingPath(before, tree, 'a1x');

    expect([...next].sort()).toEqual(['a', 'a1', 'unrelated']);
    // The input is never mutated, so it is safe inside a state updater.
    expect([...before].sort()).toEqual(['a2', 'b', 'unrelated']);
  });

  it('expands the target itself when it has children', () => {
    expect([...expandHeadingPath(new Set(['a']), tree, 'b')].sort()).toEqual([
      'b',
    ]);
  });

  it('returns the same set when there is nothing to expand', () => {
    const expanded = new Set(['a']);
    expect(expandHeadingPath(expanded, tree, 'missing')).toBe(expanded);
    expect(expandHeadingPath(expanded, tree, '')).toBe(expanded);
    // A top-level leaf has no ancestors and no children.
    expect(expandHeadingPath(expanded, tree, 'c')).toBe(expanded);
    expect(expandHeadingPath(expanded, [], 'a')).toBe(expanded);
  });
});
