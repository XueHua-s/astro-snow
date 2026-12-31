import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { projectsConfig } from '@/config/projects';
import { resumeUpstreamContributions } from '@/config/resume-community';
import {
  computeProjectStats,
  getProjectsPageData,
  resolveProjectsData,
} from '@/lib/projects/resolve';
import type {
  GitHubProjectsCache,
  GitHubRepoSnapshot,
  ProjectsConfig,
} from '@/types/projects';
import { filterReposByConfig } from '../scripts/lib/projects/github-api';
import {
  mergeRestRepoSnapshot,
  type RestGitHubRepo,
} from '../scripts/lib/projects/mappers';

function makeRepo(
  name: string,
  overrides: Partial<GitHubRepoSnapshot> = {},
): GitHubRepoSnapshot {
  return {
    name,
    fullName: `XueHua-s/${name}`,
    url: `https://github.com/XueHua-s/${name}`,
    homepageUrl: null,
    description: `${name} description`,
    stars: 0,
    forks: 0,
    primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
    languages: [{ name: 'TypeScript', color: '#3178c6', share: 1 }],
    topics: [],
    license: 'MIT',
    latestRelease: null,
    isFork: false,
    isArchived: false,
    isPinnedOnProfile: false,
    usesCustomOgImage: false,
    createdAt: '2026-01-01T00:00:00Z',
    pushedAt: '2026-12-20T00:00:00Z',
    updatedAt: '2026-12-20T00:00:00Z',
    ...overrides,
  };
}

function makeCache(
  repos: GitHubRepoSnapshot[],
  pinnedExternal: GitHubRepoSnapshot[] = [],
): GitHubProjectsCache {
  return {
    schemaVersion: 1,
    generatedAt: '2026-12-21T21:00:00Z',
    username: 'XueHua-s',
    repos: Object.fromEntries(repos.map((repo) => [repo.name, repo])),
    pinnedExternal,
  };
}

describe('resolveProjectsData', () => {
  it('orders hero, showcase, and experiments and applies editorial overrides', () => {
    const cache = makeCache([
      makeRepo('RaidenShinBoot', {
        description: null,
        stars: 2,
        pushedAt: '2026-09-27T00:00:00Z',
      }),
      makeRepo('fast-md5-web', {
        stars: 98,
        forks: 10,
        isPinnedOnProfile: true,
        latestRelease: 'v1.1.2',
        homepageUrl: 'https://www.npmjs.com/package/fast-md5-web',
      }),
      makeRepo('dsh-bybit-ai-quant', {
        stars: 1,
        homepageUrl: 'https://github.com/XueHua-s/dsh-bybit-ai-quant#readme',
        primaryLanguage: { name: 'Python', color: '#3572A5' },
      }),
      makeRepo('svg2lottie', {
        stars: 4,
        forks: 1,
        homepageUrl: 'https://svg2lottie.pages.dev/',
      }),
      makeRepo('DroidXRay', {
        stars: 1,
        primaryLanguage: { name: 'Kotlin', color: '#A97BFF' },
      }),
      makeRepo('astro-snow', { description: null, stars: 5, forks: 1 }),
      makeRepo('sfacgSaveForMarkdown', {
        description: '保存菠萝包轻小说整本小说为markodown',
        stars: 20,
        forks: 1,
        primaryLanguage: { name: 'JavaScript', color: '#f1e05a' },
      }),
      makeRepo('PixelOS-17-Xiaomi-Mi6-sagit', {
        isFork: true,
        stars: 3,
        forks: 1,
        primaryLanguage: { name: 'Python', color: '#3572A5' },
      }),
      makeRepo('wx-miniprogram-axios', {
        stars: 1,
        primaryLanguage: { name: 'JavaScript', color: '#f1e05a' },
      }),
    ]);

    const result = resolveProjectsData(cache, projectsConfig, []);

    expect(result.hero.map((item) => item.name)).toEqual([
      'fast-md5-web',
      'svg2lottie',
      'DroidXRay',
      'dsh-bybit-ai-quant',
      'RaidenShinBoot',
    ]);
    expect(result.hero.map((item) => item.exhibitShape)).toEqual([
      'prism',
      'ribbons',
      'radar',
      'towers',
      'orb',
    ]);
    expect(result.showcase.map((item) => item.name)).toEqual([
      'sfacgSaveForMarkdown',
      'astro-snow',
      'PixelOS-17-Xiaomi-Mi6-sagit',
    ]);
    expect(result.experiments.map((item) => item.name)).toEqual([
      'wx-miniprogram-axios',
    ]);
    expect(result.allProjects).toHaveLength(9);

    const fastMd5 = result.hero[0];
    expect(fastMd5.cover).toBeNull();
    expect(fastMd5.icon).toBe('/img/projects/icons/fast-md5-web.svg');
    expect(fastMd5.isStageExhibit).toBe(true);
    expect(fastMd5.modelUrl).toBe('/models/projects/icon-fast-md5-web.glb');
    expect(fastMd5.pinLabel).toBe('fast-md5-web');

    const raiden = result.hero[4];
    expect(raiden.isStageExhibit).toBe(false);
    expect(raiden.modelUrl).toBeNull();

    const bybit = result.hero[3];
    expect(bybit.demoUrl).toBeNull();
    expect(bybit.icon).toBe('/img/projects/icons/dsh-bybit-ai-quant.svg');
    expect(bybit.pinLabel).toBe('bybit-quant');

    const sfacg = result.showcase[0];
    expect(sfacg.summary).not.toContain('markodown');
    expect(sfacg.summary).toContain('Markdown');
    expect(sfacg.isStageExhibit).toBe(false);

    const astroSnow = result.showcase[1];
    expect(astroSnow.summary).toContain('Astro 5');
    expect(astroSnow.blogPostUrl).toBe('/blog/post/40');
    expect(astroSnow.icon).toBe('/img/projects/icons/astro-snow.webp');
    expect(astroSnow.isStageExhibit).toBe(true);

    const pixelos = result.showcase[2];
    expect(pixelos.icon).toBe('/img/projects/icons/pixelos-mi6-sagit.svg');
    expect(pixelos.pinLabel).toBe('PixelOS 17');
    expect(pixelos.isStageExhibit).toBe(true);

    expect(result.stageExhibits.map((item) => item.id)).toEqual([
      'fast-md5-web',
      'svg2lottie',
      'DroidXRay',
      'dsh-bybit-ai-quant',
      'astro-snow',
      'PixelOS-17-Xiaomi-Mi6-sagit',
    ]);

    expect(result.totalStars).toBe(135);
    expect(result.totalForks).toBe(14);
  });

  it('deduplicates pinned external repos and resume upstream contributions', () => {
    const cache = makeCache(
      [makeRepo('fast-md5-web', { stars: 98 })],
      [
        makeRepo('cherry-studio', {
          fullName: 'CherryHQ/cherry-studio',
          url: 'https://github.com/CherryHQ/cherry-studio',
          description: 'Your AI workspace.',
          stars: 54676,
          primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
        }),
        makeRepo('naive-ui', {
          fullName: 'tusen-ai/naive-ui',
          url: 'https://github.com/tusen-ai/naive-ui',
          description: 'A Vue 3 Component Library.',
          stars: 18651,
          primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
        }),
        makeRepo('isort', {
          fullName: 'PyCQA/isort',
          url: 'https://github.com/PyCQA/isort',
          description: 'A Python utility to sort imports.',
          stars: 6965,
          primaryLanguage: { name: 'Python', color: '#3572A5' },
        }),
      ],
    );

    const result = resolveProjectsData(
      cache,
      projectsConfig,
      resumeUpstreamContributions,
    );

    const fullNames = result.upstream.map((u) => u.fullName.toLowerCase());
    expect(new Set(fullNames).size).toBe(fullNames.length);
    expect(result.upstream).toHaveLength(4);
    expect(fullNames).toEqual([
      'cherryhq/cherry-studio',
      'tusen-ai/naive-ui',
      'pycqa/isort',
      'yukiyokotani/office-open-xml-viewer',
    ]);

    const cherry = result.upstream[0];
    expect(cherry.fullName).toBe('CherryHQ/cherry-studio');
    expect(cherry.stars).toBe(54676);
    expect(cherry.icon).toBe('/img/projects/icons/cherry-studio.svg');
    expect(cherry.prs?.[0]?.label).toBe('#23831');
    expect(cherry.description).toContain('Doc2X');
    expect(cherry.source).toBe('github-pinned');

    const naiveUi = result.upstream.find(
      (item) => item.fullName === 'tusen-ai/naive-ui',
    );
    expect(naiveUi?.icon).toBe('/img/projects/icons/naive-ui.svg');

    const isort = result.upstream.find(
      (item) => item.fullName === 'PyCQA/isort',
    );
    expect(isort?.icon).toBe('/img/projects/icons/isort.png');

    const ooxml = result.upstream.find(
      (item) => item.fullName === 'yukiyokotani/office-open-xml-viewer',
    );
    expect(ooxml?.icon).toBe('/img/projects/icons/office-open-xml-viewer.png');
    expect(ooxml?.source).toBe('resume');

    // Verify /resume icon definitions stay untouched
    expect(resumeUpstreamContributions[0].icon).toBe('/img/resume/cherry.png');
  });

  it('parses only exact github.com / www.github.com upstream PR URLs and rejects lookalike hosts', () => {
    const result = resolveProjectsData(makeCache([]), projectsConfig, [
      {
        project: 'Spoofed Host',
        icon: 'ri:alert-line',
        prs: [
          {
            label: '#1',
            href: 'https://evil-github.com/attacker/repo/pull/1',
          },
        ],
        description: 'Should not parse as GitHub owner/repo.',
      },
      {
        project: 'WWW GitHub',
        icon: 'ri:git-pull-request-line',
        prs: [
          {
            label: '#2',
            href: 'https://www.github.com/org-name/real-repo/pull/2',
          },
        ],
        description: 'Valid www.github.com PR link.',
      },
    ]);

    const spoofed = result.upstream.find((u) => u.name === 'Spoofed Host');
    expect(spoofed?.fullName).toBe('Spoofed Host');
    expect(spoofed?.url).toBe('https://evil-github.com/attacker/repo/pull/1');

    const valid = result.upstream.find((u) => u.name === 'WWW GitHub');
    expect(valid?.fullName).toBe('org-name/real-repo');
    expect(valid?.url).toBe('https://github.com/org-name/real-repo');
  });

  it('computes accurate aggregate stats and sorted primary language counts', () => {
    const cache = makeCache([
      makeRepo('fast-md5-web', {
        stars: 98,
        forks: 10,
        primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
      }),
      makeRepo('svg2lottie', {
        stars: 4,
        forks: 1,
        primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
      }),
      makeRepo('DroidXRay', {
        stars: 1,
        forks: 0,
        primaryLanguage: { name: 'Kotlin', color: '#A97BFF' },
      }),
    ]);

    const resolved = resolveProjectsData(cache, projectsConfig, []);
    const stats = computeProjectStats(resolved.allProjects);

    expect(stats.totalRepos).toBe(3);
    expect(stats.totalStars).toBe(103);
    expect(stats.totalForks).toBe(11);
    expect(stats.primaryLanguages).toEqual([
      { name: 'TypeScript', color: '#3178c6', count: 2 },
      { name: 'Kotlin', color: '#A97BFF', count: 1 },
    ]);
  });

  it('excludes routine forks, excluded noise repos, and hidden repos while allowing allowlisted forks', () => {
    const cache = makeCache([
      makeRepo('PixelOS-17-Xiaomi-Mi6-sagit', { isFork: true, stars: 3 }),
      makeRepo('some-routine-fork', { isFork: true, stars: 500 }),
      makeRepo('snow-new-api', { isFork: false, stars: 1 }),
      makeRepo('XueHua-s.github.io', { isFork: false, stars: 0 }),
      makeRepo('ouchn-learn', { isFork: false, stars: 20, forks: 5 }),
    ]);

    const defaultResult = resolveProjectsData(cache, projectsConfig, []);
    expect(defaultResult.allProjects.map((item) => item.name)).toEqual([
      'PixelOS-17-Xiaomi-Mi6-sagit',
    ]);
    expect(defaultResult.totalStars).toBe(3);

    const unhiddenConfig: ProjectsConfig = {
      ...projectsConfig,
      overrides: {
        ...projectsConfig.overrides,
        'ouchn-learn': {
          ...projectsConfig.overrides['ouchn-learn'],
          hidden: false,
        },
      },
    };
    const unhiddenResult = resolveProjectsData(cache, unhiddenConfig, []);
    expect(unhiddenResult.allProjects.map((item) => item.name)).toContain(
      'ouchn-learn',
    );
    expect(unhiddenResult.totalStars).toBe(23);
  });

  it('falls back safely on null, undefined, or malformed caches and missing descriptions', () => {
    const nullResult = resolveProjectsData(
      null,
      projectsConfig,
      resumeUpstreamContributions,
    );
    expect(nullResult.allProjects).toEqual([]);
    expect(nullResult.totalStars).toBe(0);
    expect(nullResult.username).toBe('XueHua-s');
    expect(nullResult.upstream.length).toBe(resumeUpstreamContributions.length);

    const malformed = {
      schemaVersion: 1,
      generatedAt: 12345,
      username: '',
      repos: {
        bad: { name: '', stars: 'NaN' },
        validNoDesc: makeRepo('mystery-tool', { description: null, stars: 2 }),
      },
      pinnedExternal: ['not-a-repo'],
    } as unknown as GitHubProjectsCache;

    const malformedResult = resolveProjectsData(malformed, projectsConfig, []);
    expect(malformedResult.allProjects).toHaveLength(1);
    expect(malformedResult.allProjects[0].summary).toBe(
      'mystery-tool 开源项目仓库。',
    );
    expect(malformedResult.upstream).toEqual([]);
    expect(malformedResult.stageExhibits).toEqual([]);
  });

  it('resolves the committed live cache cleanly via getProjectsPageData including 9 stage exhibits', () => {
    const liveData = getProjectsPageData();

    expect(liveData.username).toBe('XueHua-s');
    expect(liveData.hero).toHaveLength(5);
    expect(liveData.showcase).toHaveLength(5);
    expect(
      liveData.allProjects.some((item) => item.name === 'ouchn-learn'),
    ).toBe(false);
    expect(
      liveData.showcase.some(
        (item) => item.name === 'PixelOS-17-Xiaomi-Mi6-sagit',
      ),
    ).toBe(true);
    expect(liveData.upstream.length).toBeGreaterThanOrEqual(5);
    expect(liveData.totalStars).toBeGreaterThan(100);

    // Exact 9 curated 3D stage exhibits (6 owned + 3 upstream)
    expect(liveData.stageExhibits).toHaveLength(9);
    expect(liveData.stageExhibits.map((ex) => ex.order)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9,
    ]);
    expect(liveData.stageExhibits.map((ex) => ex.origin)).toEqual([
      'owned',
      'owned',
      'owned',
      'owned',
      'owned',
      'owned',
      'upstream',
      'upstream',
      'upstream',
    ]);
    expect(liveData.stageExhibits.map((ex) => ex.pinLabel)).toEqual([
      'fast-md5-web',
      'svg2lottie',
      'DroidXRay',
      'bybit-quant',
      'astro-snow',
      'PixelOS 17',
      'Cherry Studio',
      'Naive UI',
      'OOXML Viewer',
    ]);
    expect(liveData.stageExhibits.map((ex) => ex.modelUrl)).toEqual([
      '/models/projects/icon-fast-md5-web.glb',
      '/models/projects/icon-svg2lottie.glb',
      '/models/projects/icon-droidxray.glb',
      '/models/projects/icon-dsh-bybit-ai-quant.glb',
      '/models/projects/icon-astro-snow.glb',
      '/models/projects/icon-pixelos-mi6-sagit.glb',
      '/models/projects/icon-cherry-studio.glb',
      '/models/projects/icon-naive-ui.glb',
      '/models/projects/icon-office-open-xml-viewer.glb',
    ]);

    const stageFlaggedOwned = liveData.allProjects.filter(
      (project) => project.isStageExhibit,
    );
    expect(stageFlaggedOwned).toHaveLength(6);

    const cherry = liveData.stageExhibits[6];
    expect(cherry.fullName).toBe('CherryHQ/cherry-studio');
    expect(cherry.displayName).toBe('Cherry Studio');
    expect(cherry.accentColor).toBe('#ea5e5d');
    expect(cherry.domain).toBe('ai-agent');
    expect(cherry.stars).toBeGreaterThanOrEqual(54000);
    expect(cherry.languages.length).toBeGreaterThan(0);
    expect(cherry.prs?.[0]?.label).toBe('#23831');

    const naive = liveData.stageExhibits[7];
    expect(naive.fullName).toBe('tusen-ai/naive-ui');
    expect(naive.accentColor).toBe('#5fbc21');
    expect(naive.domain).toBe('acg-web');
    expect(naive.prs?.map((pr) => pr.label)).toEqual(['#5582', '#5669']);

    const ooxml = liveData.stageExhibits[8];
    expect(ooxml.fullName).toBe('yukiyokotani/office-open-xml-viewer');
    expect(ooxml.displayName).toBe('OOXML Viewer');
    expect(ooxml.accentColor).toBe('#38bdf8');
    expect(ooxml.domain).toBe('wasm-perf');
    expect(ooxml.prs?.map((pr) => pr.label)).toEqual(['#1425', '#1437']);

    // Every icon configured on stageExhibits exists in source/img/projects/icons/
    const publicDir = join(process.cwd(), 'source');
    for (const exhibit of liveData.stageExhibits) {
      expect(exhibit.icon).toMatch(/^\/img\/projects\/icons\//);
      expect(existsSync(join(publicDir, exhibit.icon!.slice(1)))).toBe(true);
    }
    const isort = liveData.upstream.find((u) => u.fullName === 'PyCQA/isort');
    expect(isort?.icon).toBe('/img/projects/icons/isort.png');
    expect(existsSync(join(publicDir, isort!.icon!.slice(1)))).toBe(true);
  });
});

describe('GitHub sync REST-only preservation helpers', () => {
  it('refreshes REST fields while preserving committed GraphQL enrichment in CI REST-only mode', () => {
    const previous = makeRepo('svg2lottie', {
      stars: 4,
      forks: 1,
      latestRelease: 'v0.3.0',
      isPinnedOnProfile: true,
      usesCustomOgImage: true,
      languages: [
        { name: 'TypeScript', color: '#3178c6', share: 0.502 },
        { name: 'Rust', color: '#dea584', share: 0.341 },
      ],
    });

    const freshRest: RestGitHubRepo = {
      name: 'svg2lottie',
      full_name: 'XueHua-s/svg2lottie',
      html_url: 'https://github.com/XueHua-s/svg2lottie',
      homepage: 'https://svg2lottie.pages.dev/',
      description: 'Updated description from REST',
      stargazers_count: 19,
      forks_count: 3,
      language: 'TypeScript',
      topics: ['rust', 'wasm', 'lottie'],
      license: { spdx_id: 'MIT' },
      fork: false,
      archived: false,
      created_at: '2026-12-01T00:00:00Z',
      pushed_at: '2026-12-22T00:00:00Z',
      updated_at: '2026-12-22T00:00:00Z',
    };

    const merged = mergeRestRepoSnapshot(freshRest, null, previous, null);
    expect(merged.stars).toBe(19);
    expect(merged.forks).toBe(3);
    expect(merged.description).toBe('Updated description from REST');
    expect(merged.latestRelease).toBe('v0.3.0');
    expect(merged.isPinnedOnProfile).toBe(true);
    expect(merged.usesCustomOgImage).toBe(true);
    expect(merged.languages).toEqual(previous.languages);
  });

  it('filters excluded repos and non-allowlisted forks before GraphQL enrichment', () => {
    const restRepos: RestGitHubRepo[] = [
      {
        name: 'PixelOS-17-Xiaomi-Mi6-sagit',
        full_name: 'XueHua-s/PixelOS-17-Xiaomi-Mi6-sagit',
        html_url: 'https://github.com/XueHua-s/PixelOS-17-Xiaomi-Mi6-sagit',
        homepage: null,
        description: null,
        stargazers_count: 3,
        forks_count: 1,
        language: 'Python',
        fork: true,
        archived: false,
        created_at: '',
        pushed_at: '',
        updated_at: '',
      },
      {
        name: 'random-fork',
        full_name: 'XueHua-s/random-fork',
        html_url: 'https://github.com/XueHua-s/random-fork',
        homepage: null,
        description: null,
        stargazers_count: 0,
        forks_count: 0,
        language: 'Go',
        fork: true,
        archived: false,
        created_at: '',
        pushed_at: '',
        updated_at: '',
      },
      {
        name: 'snow-new-api',
        full_name: 'XueHua-s/snow-new-api',
        html_url: 'https://github.com/XueHua-s/snow-new-api',
        homepage: null,
        description: null,
        stargazers_count: 1,
        forks_count: 0,
        language: 'Go',
        fork: false,
        archived: false,
        created_at: '',
        pushed_at: '',
        updated_at: '',
      },
    ];

    const filtered = filterReposByConfig(restRepos, projectsConfig);
    expect(filtered.map((r) => r.name)).toEqual([
      'PixelOS-17-Xiaomi-Mi6-sagit',
    ]);
  });
});
