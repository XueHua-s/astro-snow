import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GitHubProjectsCache, GitHubRepoSnapshot } from '@/types/projects';
import {
  buildNextProjectsCache,
  mergePinnedExternalSnapshots,
  shouldPreserveCacheOnEmptyRest,
  sortReposRecord,
  stabilizeSelfRepoTimestamps,
} from '../scripts/lib/projects/cache';
import { fetchGraphQLEnrichment } from '../scripts/lib/projects/github-api';
import {
  mapGraphQLPinnedToSnapshot,
  mergeRestRepoSnapshot,
  normalizeLanguages,
  type GraphQLPinnedRepoNode,
  type GraphQLRepoEnrichment,
  type RestGitHubRepo,
} from '../scripts/lib/projects/mappers';

function makeSnapshot(
  name: string,
  overrides: Partial<GitHubRepoSnapshot> = {},
): GitHubRepoSnapshot {
  return {
    name,
    fullName: `XueHua-s/${name}`,
    url: `https://github.com/XueHua-s/${name}`,
    homepageUrl: null,
    description: `${name} desc`,
    stars: 5,
    forks: 1,
    primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
    languages: [{ name: 'TypeScript', color: '#3178c6', share: 1 }],
    topics: ['astro'],
    license: 'MIT',
    latestRelease: null,
    isFork: false,
    isArchived: false,
    isPinnedOnProfile: false,
    usesCustomOgImage: false,
    createdAt: '2026-01-01T00:00:00Z',
    pushedAt: '2026-12-20T08:00:00Z',
    updatedAt: '2026-12-20T08:00:00Z',
    ...overrides,
  };
}

function makeRestRepo(
  name: string,
  overrides: Partial<RestGitHubRepo> = {},
): RestGitHubRepo {
  return {
    name,
    full_name: `XueHua-s/${name}`,
    html_url: `https://github.com/XueHua-s/${name}`,
    homepage: null,
    description: `${name} desc`,
    stargazers_count: 5,
    forks_count: 1,
    language: 'TypeScript',
    topics: ['astro'],
    license: { spdx_id: 'MIT' },
    fork: false,
    archived: false,
    created_at: '2026-01-01T00:00:00Z',
    pushed_at: '2026-12-20T08:00:00Z',
    updated_at: '2026-12-20T08:00:00Z',
    ...overrides,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('projects sync cache stability & empty REST guard', () => {
  it('sorts repo keys deterministically in ASCII order regardless of REST pushed order', () => {
    const unsorted = {
      svg2lottie: makeSnapshot('svg2lottie'),
      DroidXRay: makeSnapshot('DroidXRay'),
      'astro-snow': makeSnapshot('astro-snow'),
      'fast-md5-web': makeSnapshot('fast-md5-web'),
    };
    expect(Object.keys(sortReposRecord(unsorted))).toEqual([
      'DroidXRay',
      'astro-snow',
      'fast-md5-web',
      'svg2lottie',
    ]);
  });

  it('ignores same-month pushedAt/updatedAt jitter on astro-snow and avoids spurious cache writes', () => {
    const existingCache: GitHubProjectsCache = {
      schemaVersion: 1,
      generatedAt: '2026-12-20T08:00:00.000Z',
      username: 'XueHua-s',
      // Deliberately out of alphabetical order to verify order-insensitive diff
      repos: {
        svg2lottie: makeSnapshot('svg2lottie', { stars: 4 }),
        'astro-snow': makeSnapshot('astro-snow', {
          pushedAt: '2026-12-20T08:00:00Z',
          updatedAt: '2026-12-20T08:00:00Z',
        }),
      },
      pinnedExternal: [],
    };

    const nextRepos = {
      'astro-snow': makeSnapshot('astro-snow', {
        pushedAt: '2026-12-22T02:00:15Z',
        updatedAt: '2026-12-22T02:00:15Z',
      }),
      svg2lottie: makeSnapshot('svg2lottie', { stars: 4 }),
    };

    const result = buildNextProjectsCache({
      existingCache,
      username: 'XueHua-s',
      repos: nextRepos,
      pinnedExternal: [],
      now: '2026-12-22T02:00:20.000Z',
    });

    expect(result.changed).toBe(false);
    expect(result.nextCache.generatedAt).toBe(existingCache.generatedAt);
    expect(result.nextCache.repos['astro-snow'].pushedAt).toBe(
      '2026-12-20T08:00:00Z',
    );
    expect(result.nextCache.repos['astro-snow'].updatedAt).toBe(
      '2026-12-20T08:00:00Z',
    );
    expect(Object.keys(result.nextCache.repos)).toEqual([
      'astro-snow',
      'svg2lottie',
    ]);
  });

  it('preserves astro-snow same-month timestamps even when another repo changes, but updates on month rollover or substantive changes', () => {
    const existingCache: GitHubProjectsCache = {
      schemaVersion: 1,
      generatedAt: '2026-12-20T08:00:00.000Z',
      username: 'XueHua-s',
      repos: {
        'astro-snow': makeSnapshot('astro-snow', {
          stars: 5,
          pushedAt: '2026-12-20T08:00:00Z',
          updatedAt: '2026-12-20T08:00:00Z',
        }),
        svg2lottie: makeSnapshot('svg2lottie', { stars: 4 }),
      },
      pinnedExternal: [],
    };

    // Another repo gains stars while astro-snow only has same-month timestamp jitter
    const otherChanged = buildNextProjectsCache({
      existingCache,
      username: 'XueHua-s',
      repos: {
        'astro-snow': makeSnapshot('astro-snow', {
          stars: 5,
          pushedAt: '2026-12-23T02:00:00Z',
          updatedAt: '2026-12-23T02:00:00Z',
        }),
        svg2lottie: makeSnapshot('svg2lottie', { stars: 6 }),
      },
      pinnedExternal: [],
      now: '2026-12-23T02:00:05.000Z',
    });
    expect(otherChanged.changed).toBe(true);
    expect(otherChanged.nextCache.repos['astro-snow'].pushedAt).toBe(
      '2026-12-20T08:00:00Z',
    );
    expect(otherChanged.nextCache.repos.svg2lottie.stars).toBe(6);

    // Month rollover on astro-snow (2026-12 -> 2027-01) must trigger update
    const monthRollover = buildNextProjectsCache({
      existingCache,
      username: 'XueHua-s',
      repos: {
        'astro-snow': makeSnapshot('astro-snow', {
          stars: 5,
          pushedAt: '2027-01-01T02:00:00Z',
          updatedAt: '2027-01-01T02:00:00Z',
        }),
        svg2lottie: makeSnapshot('svg2lottie', { stars: 4 }),
      },
      pinnedExternal: [],
    });
    expect(monthRollover.changed).toBe(true);
    expect(monthRollover.nextCache.repos['astro-snow'].pushedAt).toBe(
      '2027-01-01T02:00:00Z',
    );

    // Substantive field change on astro-snow (stars) must trigger update
    const substantiveChanged = stabilizeSelfRepoTimestamps(
      {
        'astro-snow': makeSnapshot('astro-snow', {
          stars: 6,
          pushedAt: '2026-12-23T02:00:00Z',
          updatedAt: '2026-12-23T02:00:00Z',
        }),
      },
      existingCache.repos,
    );
    expect(substantiveChanged['astro-snow'].stars).toBe(6);
    expect(substantiveChanged['astro-snow'].pushedAt).toBe(
      '2026-12-23T02:00:00Z',
    );
  });

  it('refuses to overwrite a populated cache when REST returns zero matching repos', () => {
    const populated: GitHubProjectsCache = {
      schemaVersion: 1,
      generatedAt: '2026-12-20T08:00:00.000Z',
      username: 'XueHua-s',
      repos: { svg2lottie: makeSnapshot('svg2lottie') },
      pinnedExternal: [],
    };
    const emptyCache: GitHubProjectsCache = {
      ...populated,
      repos: {},
    };

    expect(shouldPreserveCacheOnEmptyRest(0, populated)).toBe(true);
    expect(shouldPreserveCacheOnEmptyRest(1, populated)).toBe(false);
    expect(shouldPreserveCacheOnEmptyRest(0, emptyCache)).toBe(false);
    expect(shouldPreserveCacheOnEmptyRest(0, null)).toBe(false);
  });
});

describe('GraphQL partial error handling & mappers null guards', () => {
  it('warns on partial GraphQL errors without logging token and safely merges partial pinnedExternal', async () => {
    const secretToken = 'ghp_SUPER_SECRET_TOKEN_SHOULD_NEVER_LOG';
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const existingPinned = [
      makeSnapshot('cherry-studio', {
        fullName: 'CherryHQ/cherry-studio',
        stars: 50000,
      }),
      makeSnapshot('naive-ui', {
        fullName: 'tusen-ai/naive-ui',
        stars: 18600,
      }),
    ];

    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                user: {
                  pinnedItems: {
                    nodes: [
                      {
                        name: 'cherry-studio',
                        nameWithOwner: 'CherryHQ/cherry-studio',
                        url: 'https://github.com/CherryHQ/cherry-studio',
                        homepageUrl: null,
                        description: 'Updated description',
                        stargazerCount: 55000,
                        forkCount: 5400,
                        isFork: false,
                        isArchived: false,
                        usesCustomOpenGraphImage: true,
                        createdAt: '2024-01-01T00:00:00Z',
                        pushedAt: '2026-12-22T00:00:00Z',
                        updatedAt: '2026-12-22T00:00:00Z',
                        licenseInfo: { spdxId: 'MIT' },
                        primaryLanguage: {
                          name: 'TypeScript',
                          color: '#3178c6',
                        },
                        languages: null, // partial field error!
                        latestRelease: null,
                        repositoryTopics: null, // partial field error!
                      },
                      null, // partial node error!
                    ],
                  },
                },
                r0: {
                  name: 'svg2lottie',
                  usesCustomOpenGraphImage: true,
                  primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
                  languages: null,
                  latestRelease: null,
                },
              },
              errors: [
                {
                  message:
                    'Resource protected by organization SAML enforcement',
                  path: ['user', 'pinnedItems', 'nodes', 1],
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        ),
      ),
    );

    const result = await fetchGraphQLEnrichment(
      'XueHua-s',
      ['svg2lottie'],
      secretToken,
      existingPinned,
    );

    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(String(warnSpy.mock.calls[0][0])).toContain('partial error');
    expect(String(warnSpy.mock.calls[0][0])).not.toContain(secretToken);

    expect(result.hasPinnedData).toBe(false);
    expect(result.hasPartialPinnedData).toBe(true);
    expect(result.pinnedExternal).toHaveLength(1);
    // Preserved previous languages & topics when GraphQL returned null fields
    expect(result.pinnedExternal[0].stars).toBe(55000);
    expect(result.pinnedExternal[0].languages).toEqual(
      existingPinned[0].languages,
    );
    expect(result.pinnedExternal[0].topics).toEqual(existingPinned[0].topics);

    // Merging partial pinnedExternal updates cherry-studio without wiping naive-ui
    const merged = mergePinnedExternalSnapshots(
      existingPinned,
      result.pinnedExternal,
    );
    expect(merged.map((item) => item.fullName)).toEqual([
      'CherryHQ/cherry-studio',
      'tusen-ai/naive-ui',
    ]);
    expect(merged[0].stars).toBe(55000);
    expect(merged[1].stars).toBe(18600);
  });

  it('guards null nested GraphQL fields in mappers without throwing TypeError', () => {
    const previous = makeSnapshot('svg2lottie', {
      languages: [
        { name: 'TypeScript', color: '#3178c6', share: 0.6 },
        { name: 'Rust', color: '#dea584', share: 0.4 },
      ],
      topics: ['rust', 'wasm'],
      latestRelease: 'v0.3.0',
      usesCustomOgImage: true,
    });

    expect(normalizeLanguages(null, 100)).toEqual([]);
    expect(
      normalizeLanguages(
        [
          null,
          { size: 50, node: null },
          { size: null, node: { name: 'Rust', color: null } },
        ],
        100,
      ),
    ).toEqual([]);

    const partialEnrichment: GraphQLRepoEnrichment = {
      name: 'svg2lottie',
      usesCustomOpenGraphImage: null,
      primaryLanguage: null,
      languages: {
        totalSize: 100,
        edges: [null, { size: 50, node: null }],
      },
      latestRelease: undefined,
    };

    const merged = mergeRestRepoSnapshot(
      makeRestRepo('svg2lottie', { topics: undefined }),
      partialEnrichment,
      previous,
      null,
    );
    expect(merged.languages).toEqual(previous.languages);
    expect(merged.topics).toEqual(previous.topics);
    expect(merged.latestRelease).toBe('v0.3.0');
    expect(merged.usesCustomOgImage).toBe(true);

    const partialPinnedNode: GraphQLPinnedRepoNode = {
      name: 'naive-ui',
      nameWithOwner: 'tusen-ai/naive-ui',
      url: 'https://github.com/tusen-ai/naive-ui',
      languages: null,
      repositoryTopics: {
        nodes: [null, { topic: null }, { topic: { name: 'vue3' } }],
      },
    };
    const pinnedSnapshot = mapGraphQLPinnedToSnapshot(
      partialPinnedNode,
      previous,
    );
    expect(pinnedSnapshot.languages).toEqual(previous.languages);
    expect(pinnedSnapshot.topics).toEqual(['vue3']);
  });
});
