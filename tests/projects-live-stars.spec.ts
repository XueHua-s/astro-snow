import { describe, expect, it, vi } from 'vitest';
import {
  applyLiveStarCounts,
  fetchLiveGitHubStars,
  LIVE_STARS_CACHE_KEY,
  LIVE_STARS_TTL_MS,
} from '@/lib/projects/live-stars';
import { getProjectsPageData } from '@/lib/projects/resolve';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    store,
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
  };
}

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('applyLiveStarCounts', () => {
  it('updates stars, forks, and owned totals across hero, showcase, experiments, allProjects, stageExhibits, and upstream without mutating input', () => {
    const base = getProjectsPageData();
    const originalDroidStars = base.hero.find(
      (p) => p.name === 'DroidXRay',
    )!.stars;
    const originalTotalStars = base.totalStars;
    const originalTotalForks = base.totalForks;
    const originalFastMd5Forks = base.hero.find(
      (p) => p.name === 'fast-md5-web',
    )!.forks;
    const originalExpStars = base.experiments[0]?.stars ?? 0;
    const expFullName = base.experiments[0]?.fullName ?? '';

    const next = applyLiveStarCounts(base, {
      starsByFullName: {
        'xuehua-s/droidxray': originalDroidStars + 12,
        'XueHua-s/astro-snow': 99,
        ...(expFullName ? { [expFullName]: originalExpStars + 5 } : {}),
        'cherryhq/cherry-studio': 60000,
        'tusen-ai/naive-ui': 19100,
      },
      forksByFullName: {
        'XueHua-s/fast-md5-web': originalFastMd5Forks + 4,
        'CherryHQ/cherry-studio': 5600,
      },
      syncedAt: '2026-12-22T10:00:00.000Z',
    });

    // Immutability check
    expect(base.hero.find((p) => p.name === 'DroidXRay')!.stars).toBe(
      originalDroidStars,
    );
    expect(base.totalStars).toBe(originalTotalStars);

    // Owned lists updated
    expect(next.hero.find((p) => p.name === 'DroidXRay')!.stars).toBe(
      originalDroidStars + 12,
    );
    expect(next.hero.find((p) => p.name === 'fast-md5-web')!.forks).toBe(
      originalFastMd5Forks + 4,
    );
    expect(next.showcase.find((p) => p.name === 'astro-snow')!.stars).toBe(99);
    if (expFullName) {
      expect(next.experiments[0].stars).toBe(originalExpStars + 5);
    }

    // Owned totals recalculated without counting upstream stars/forks
    const astroDelta =
      99 - base.showcase.find((p) => p.name === 'astro-snow')!.stars;
    const expDelta = expFullName ? 5 : 0;
    expect(next.totalStars).toBe(
      originalTotalStars + 12 + astroDelta + expDelta,
    );
    expect(next.totalForks).toBe(originalTotalForks + 4);

    // Stage exhibits updated (both owned and upstream)
    expect(next.stageExhibits.find((e) => e.name === 'DroidXRay')!.stars).toBe(
      originalDroidStars + 12,
    );
    expect(
      next.stageExhibits.find((e) => e.fullName === 'CherryHQ/cherry-studio')!
        .stars,
    ).toBe(60000);
    expect(
      next.stageExhibits.find((e) => e.fullName === 'CherryHQ/cherry-studio')!
        .forks,
    ).toBe(5600);
    expect(
      next.stageExhibits.find((e) => e.fullName === 'tusen-ai/naive-ui')!.stars,
    ).toBe(19100);

    // Upstream list updated
    const cherryUp = next.upstream.find(
      (u) => u.fullName === 'CherryHQ/cherry-studio',
    )!;
    expect(cherryUp.stars).toBe(60000);
    expect(cherryUp.forks).toBe(5600);
  });

  it('returns input data untouched when live snapshot is empty or invalid', () => {
    const base = getProjectsPageData();
    const same = applyLiveStarCounts(base, {
      starsByFullName: { 'XueHua-s/DroidXRay': -5, bad: Number.NaN },
      forksByFullName: {},
      syncedAt: '',
    });
    expect(same).toBe(base);
  });
});

describe('fetchLiveGitHubStars', () => {
  it('merges owned repos and up to 3 upstream repos in parallel and writes localStorage cache', async () => {
    const storage = createMemoryStorage();
    const now = Date.UTC(2026, 11, 22, 9, 0, 0);
    const requestedUrls: string[] = [];

    const fetchImpl = vi.fn((input: RequestInfo | URL) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;
      requestedUrls.push(url);
      if (url.includes('/users/XueHua-s/repos')) {
        return Promise.resolve(
          makeJsonResponse([
            {
              full_name: 'XueHua-s/DroidXRay',
              stargazers_count: 7,
              forks_count: 2,
            },
            {
              full_name: 'XueHua-s/fast-md5-web',
              stargazers_count: 105,
              forks_count: 11,
            },
          ]),
        );
      }
      if (url.endsWith('/repos/CherryHQ/cherry-studio')) {
        return Promise.resolve(
          makeJsonResponse({
            full_name: 'CherryHQ/cherry-studio',
            stargazers_count: 55123,
            forks_count: 5450,
          }),
        );
      }
      if (url.endsWith('/repos/tusen-ai/naive-ui')) {
        return Promise.resolve(
          makeJsonResponse({
            full_name: 'tusen-ai/naive-ui',
            stargazers_count: 18700,
            forks_count: 1880,
          }),
        );
      }
      if (url.endsWith('/repos/yukiyokotani/office-open-xml-viewer')) {
        return Promise.resolve(
          makeJsonResponse({
            full_name: 'yukiyokotani/office-open-xml-viewer',
            stargazers_count: 950,
            forks_count: 70,
          }),
        );
      }
      return Promise.resolve(makeJsonResponse({ message: 'Not Found' }, 404));
    }) as unknown as typeof fetch;

    const result = await fetchLiveGitHubStars(
      'XueHua-s',
      [
        'CherryHQ/cherry-studio',
        'tusen-ai/naive-ui',
        'yukiyokotani/office-open-xml-viewer',
        'PyCQA/isort', // 4th upstream repo should be capped at 3
        'XueHua-s/DroidXRay', // already covered by owned endpoint
        'invalid-repo-format',
      ],
      { fetchImpl, storage, now },
    );

    expect(requestedUrls).toHaveLength(4);
    expect(requestedUrls[0]).toBe(
      'https://api.github.com/users/XueHua-s/repos?type=owner&per_page=100',
    );
    expect(result.source).toBe('live');
    expect(result.syncedAt).toBe(new Date(now).toISOString());
    expect(result.starsByFullName).toEqual({
      'XueHua-s/DroidXRay': 7,
      'XueHua-s/fast-md5-web': 105,
      'CherryHQ/cherry-studio': 55123,
      'tusen-ai/naive-ui': 18700,
      'yukiyokotani/office-open-xml-viewer': 950,
    });
    expect(result.forksByFullName['CherryHQ/cherry-studio']).toBe(5450);
    expect(storage.setItem).toHaveBeenCalledTimes(1);
    expect(storage.store.has(LIVE_STARS_CACHE_KEY)).toBe(true);

    // Cache hit within 6-hour TTL skips network completely
    const cachedResult = await fetchLiveGitHubStars(
      'XueHua-s',
      [
        'CherryHQ/cherry-studio',
        'tusen-ai/naive-ui',
        'yukiyokotani/office-open-xml-viewer',
      ],
      { fetchImpl, storage, now: now + LIVE_STARS_TTL_MS - 1000 },
    );
    expect(cachedResult.source).toBe('cache');
    expect(cachedResult.starsByFullName['XueHua-s/DroidXRay']).toBe(7);
    expect(fetchImpl).toHaveBeenCalledTimes(4);

    // Cache expires at TTL boundary and re-fetches live
    const refreshed = await fetchLiveGitHubStars(
      'XueHua-s',
      [
        'CherryHQ/cherry-studio',
        'tusen-ai/naive-ui',
        'yukiyokotani/office-open-xml-viewer',
      ],
      { fetchImpl, storage, now: now + LIVE_STARS_TTL_MS + 1 },
    );
    expect(refreshed.source).toBe('live');
    expect(fetchImpl).toHaveBeenCalledTimes(8);
  });

  it('falls back silently to snapshot on HTTP 403 rate limit or offline errors', async () => {
    const storage = createMemoryStorage();
    const rateLimitedFetch = vi.fn(() =>
      Promise.resolve(
        makeJsonResponse({ message: 'API rate limit exceeded' }, 403),
      ),
    ) as unknown as typeof fetch;

    const rateLimitResult = await fetchLiveGitHubStars(
      'XueHua-s',
      ['CherryHQ/cherry-studio'],
      { fetchImpl: rateLimitedFetch, storage },
    );
    expect(rateLimitResult).toEqual({
      starsByFullName: {},
      forksByFullName: {},
      syncedAt: '',
      source: 'snapshot',
    });
    expect(storage.setItem).not.toHaveBeenCalled();

    const offlineFetch = vi.fn(() =>
      Promise.reject(new TypeError('Failed to fetch')),
    ) as unknown as typeof fetch;
    const offlineResult = await fetchLiveGitHubStars(
      'XueHua-s',
      ['CherryHQ/cherry-studio'],
      { fetchImpl: offlineFetch, storage: null },
    );
    expect(offlineResult.source).toBe('snapshot');
    expect(offlineResult.starsByFullName).toEqual({});
  });

  it('aborts hung requests cleanly via AbortController timeout and degrades gracefully when storage throws', async () => {
    const throwingStorage = {
      getItem: vi.fn(() => {
        throw new Error('SecurityError');
      }),
      setItem: vi.fn(() => {
        throw new Error('QuotaExceededError');
      }),
    };
    const abortSpy = vi.fn();
    const hangingFetch = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            abortSpy();
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    ) as unknown as typeof fetch;

    const result = await fetchLiveGitHubStars(
      'XueHua-s',
      ['CherryHQ/cherry-studio'],
      {
        fetchImpl: hangingFetch,
        storage: throwingStorage,
        timeoutMs: 25,
      },
    );

    expect(abortSpy).toHaveBeenCalled();
    expect(result.source).toBe('snapshot');
    expect(result.starsByFullName).toEqual({});
  });

  it('exits immediately without fetching or caching when signal is already aborted', async () => {
    const storage = createMemoryStorage();
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const controller = new AbortController();
    controller.abort();

    const result = await fetchLiveGitHubStars(
      'XueHua-s',
      ['CherryHQ/cherry-studio'],
      { fetchImpl, storage, signal: controller.signal },
    );

    expect(result.source).toBe('snapshot');
    expect(result.starsByFullName).toEqual({});
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('never writes partial aborted/timed-out results into 6h localStorage cache', async () => {
    const storage = createMemoryStorage();
    const externalController = new AbortController();

    const partialAbortFetch = vi.fn(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url;
        if (url.endsWith('/repos/CherryHQ/cherry-studio')) {
          return Promise.resolve(
            makeJsonResponse({
              full_name: 'CherryHQ/cherry-studio',
              stargazers_count: 55100,
              forks_count: 5400,
            }),
          );
        }
        // Owned endpoint hangs until external abort fires
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
          setTimeout(() => externalController.abort(), 15);
        });
      },
    ) as unknown as typeof fetch;

    const abortedResult = await fetchLiveGitHubStars(
      'XueHua-s',
      ['CherryHQ/cherry-studio'],
      {
        fetchImpl: partialAbortFetch,
        storage,
        signal: externalController.signal,
      },
    );

    expect(abortedResult.source).toBe('snapshot');
    expect(abortedResult.starsByFullName).toEqual({});
    expect(storage.setItem).not.toHaveBeenCalled();

    // Timeout abort after fast upstream resolves must also refuse to cache
    const partialTimeoutFetch = vi.fn(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url;
        if (url.endsWith('/repos/CherryHQ/cherry-studio')) {
          return Promise.resolve(
            makeJsonResponse({
              full_name: 'CherryHQ/cherry-studio',
              stargazers_count: 55100,
              forks_count: 5400,
            }),
          );
        }
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      },
    ) as unknown as typeof fetch;

    const timedOutResult = await fetchLiveGitHubStars(
      'XueHua-s',
      ['CherryHQ/cherry-studio'],
      { fetchImpl: partialTimeoutFetch, storage, timeoutMs: 20 },
    );

    expect(timedOutResult.source).toBe('snapshot');
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('refuses to mark totalStars live when owned endpoint fails, and skips 6h cache when any upstream fails', async () => {
    const storage = createMemoryStorage();

    // Case 1: owned fails (403), upstream succeeds -> must stay snapshot & never cache
    const ownedFailedFetch = vi.fn((input: RequestInfo | URL) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;
      if (url.includes('/users/XueHua-s/repos')) {
        return Promise.resolve(makeJsonResponse({ message: 'Forbidden' }, 403));
      }
      return Promise.resolve(
        makeJsonResponse({
          full_name: 'CherryHQ/cherry-studio',
          stargazers_count: 55200,
          forks_count: 5450,
        }),
      );
    }) as unknown as typeof fetch;

    const ownedFailResult = await fetchLiveGitHubStars(
      'XueHua-s',
      ['CherryHQ/cherry-studio'],
      { fetchImpl: ownedFailedFetch, storage },
    );
    expect(ownedFailResult.source).toBe('snapshot');
    expect(storage.setItem).not.toHaveBeenCalled();

    // Case 2: owned succeeds, one upstream fails -> live in-memory only, no 6h cache write
    const partialUpstreamFailFetch = vi.fn((input: RequestInfo | URL) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;
      if (url.includes('/users/XueHua-s/repos')) {
        return Promise.resolve(
          makeJsonResponse([
            {
              full_name: 'XueHua-s/svg2lottie',
              stargazers_count: 10,
              forks_count: 2,
            },
          ]),
        );
      }
      if (url.endsWith('/repos/CherryHQ/cherry-studio')) {
        return Promise.resolve(
          makeJsonResponse({
            full_name: 'CherryHQ/cherry-studio',
            stargazers_count: 55200,
            forks_count: 5450,
          }),
        );
      }
      return Promise.resolve(
        makeJsonResponse({ message: 'Server Error' }, 502),
      );
    }) as unknown as typeof fetch;

    const partialResult = await fetchLiveGitHubStars(
      'XueHua-s',
      ['CherryHQ/cherry-studio', 'tusen-ai/naive-ui'],
      { fetchImpl: partialUpstreamFailFetch, storage },
    );
    expect(partialResult.source).toBe('live');
    expect(partialResult.starsByFullName['XueHua-s/svg2lottie']).toBe(10);
    expect(storage.setItem).not.toHaveBeenCalled();
  });
});
