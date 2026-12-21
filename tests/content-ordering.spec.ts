import { describe, expect, it, vi } from 'vitest';
import type { BlogPost } from '../src/types/blog';
import type { Category } from '../src/lib/content/types';

vi.mock('astro:content', () => ({ getCollection: vi.fn() }));

const { sortPostsByDateAsc, sortPostsByDateDesc } =
  await import('../src/lib/content/repository');
const { getCategoryByLink, getCategoryNameByLink, getParentCategory } =
  await import('../src/lib/content/categories');

function post(id: string, date: string | Date, link?: string): BlogPost {
  return {
    id,
    collection: 'blog',
    data: { title: id, date: new Date(date), link },
  } as BlogPost;
}

const ids = (posts: BlogPost[]) => posts.map((p) => p.id);

describe('post date ordering', () => {
  const posts = [
    post('b', '2024-01-02'),
    post('a', '2024-01-02'),
    post('old', '2020-05-01'),
    post('new', '2025-03-01'),
  ];

  it('sorts both directions with a stable key tie-break, without mutating input', () => {
    const snapshot = [...posts];
    expect(ids(sortPostsByDateDesc(posts))).toEqual(['new', 'a', 'b', 'old']);
    expect(ids(sortPostsByDateAsc(posts))).toEqual(['old', 'a', 'b', 'new']);
    expect(posts).toEqual(snapshot);
  });

  it('prefers the short link as the tie-break key', () => {
    const sorted = sortPostsByDateAsc([
      post('1', '2024-01-01', 'zeta'),
      post('2', '2024-01-01', 'alpha'),
    ]);
    expect(ids(sorted)).toEqual(['2', '1']);
  });

  it('orders invalid dates deterministically by key instead of returning NaN', () => {
    const broken = [post('y', 'nope'), post('x', 'nope')];
    expect(ids(sortPostsByDateDesc(broken))).toEqual(['x', 'y']);
    expect(ids(sortPostsByDateAsc(broken))).toEqual(['x', 'y']);
    expect(sortPostsByDateDesc([])).toEqual([]);
  });

  it('sinks invalid dates after valid dates identically across all input permutations', () => {
    const a = post('a', '2025-01-01');
    const m = post('m', 'nope');
    const z = post('z', '2020-01-01');
    const b = post('b', 'also-nope');

    // Every permutation of the cyclic counterexample [a, m, z] plus a second invalid post.
    const permutations = [
      [a, m, z, b],
      [a, z, b, m],
      [m, a, z, b],
      [m, z, a, b],
      [z, a, m, b],
      [z, m, b, a],
      [b, m, z, a],
    ];

    for (const input of permutations) {
      expect(ids(sortPostsByDateAsc(input))).toEqual(['z', 'a', 'b', 'm']);
      expect(ids(sortPostsByDateDesc(input))).toEqual(['a', 'z', 'b', 'm']);
    }
  });
});

describe('category links', () => {
  const tree: Category[] = [
    {
      name: '笔记',
      path: ['笔记'],
      children: [{ name: '前端', path: ['笔记', '前端'], children: [] }],
    },
    { name: 'Misc', path: ['Misc'], children: [] },
  ];

  it('resolves names and nodes regardless of edge slashes or encoding', () => {
    expect(getCategoryNameByLink('//a/%E5%89%8D%E7%AB%AF//')).toBe('前端');
    expect(
      getCategoryByLink(tree, `/${encodeURIComponent('笔记')}/前端/`),
    ).toBe(tree[0].children?.[0]);
  });

  it('returns empty results for blank, slash-only or unknown links', () => {
    expect(getCategoryNameByLink('')).toBe('');
    expect(getCategoryNameByLink('///')).toBe('');
    expect(getCategoryByLink(tree, '///')).toBeNull();
    expect(getCategoryByLink(tree, 'nope')).toBeNull();
    expect(getCategoryByLink([], 'Misc')).toBeNull();
  });

  it('finds a parent breadth-first and returns null for roots or misses', () => {
    const child = tree[0].children![0];
    expect(getParentCategory(child, tree)).toBe(tree[0]);
    expect(getParentCategory(tree[1], tree)).toBeNull();
    expect(getParentCategory({ name: 'x', path: ['x'] }, tree)).toBeNull();
    expect(getParentCategory(null, tree)).toBeNull();
  });
});
