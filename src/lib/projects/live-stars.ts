import type {
  LiveStarsResult,
  LiveStarsSnapshot,
  ProjectsPageData,
} from '@/types/projects';
import {
  collectRepoCounts,
  getSafeLocalStorage,
  isRecord,
  LIVE_STARS_CACHE_KEY,
  LIVE_STARS_TTL_MS,
  normalizeExtraRepos,
  readLiveStarsCache,
  sanitizeCountRecord,
  writeLiveStarsCache,
  type LiveStarsStorage,
} from './live-stars-cache';

export { LIVE_STARS_CACHE_KEY, LIVE_STARS_TTL_MS };
export type { LiveStarsResult, LiveStarsSnapshot };

export const LIVE_STARS_TIMEOUT_MS = 6000;

const GITHUB_API_BASE = 'https://api.github.com';
const EMPTY_SNAPSHOT: LiveStarsResult = {
  starsByFullName: {},
  forksByFullName: {},
  syncedAt: '',
  source: 'snapshot',
};

type CountableRepo = { fullName: string; stars?: number; forks?: number };

interface MemoryCacheEntry {
  fetchedAt: number;
  result: LiveStarsResult;
}

// Runtime-only SWR memory cache & in-flight deduplication (bypassed when tests
// inject custom `fetchImpl` or `storage` so unit tests stay 100% isolated).
const memoryCacheByKey = new Map<string, MemoryCacheEntry>();
const inFlightByKey = new Map<string, Promise<LiveStarsResult>>();
let storageListenerBound = false;

function ensureStorageInvalidationListener(): void {
  if (storageListenerBound || typeof window === 'undefined') return;
  storageListenerBound = true;
  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === LIVE_STARS_CACHE_KEY) {
      memoryCacheByKey.clear();
    }
  });
}

function awaitWithSignal(
  promise: Promise<LiveStarsResult>,
  signal?: AbortSignal,
): Promise<LiveStarsResult> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.resolve(EMPTY_SNAPSHOT);
  return new Promise<LiveStarsResult>((resolve) => {
    const onAbort = () => resolve(EMPTY_SNAPSHOT);
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (result) => {
        signal.removeEventListener('abort', onAbort);
        resolve(signal.aborted ? EMPTY_SNAPSHOT : result);
      },
      () => {
        signal.removeEventListener('abort', onAbort);
        resolve(EMPTY_SNAPSHOT);
      },
    );
  });
}

export interface FetchLiveStarsOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  ttlMs?: number;
  now?: number;
  fetchImpl?: typeof fetch;
  storage?: LiveStarsStorage | null;
}

export async function fetchLiveGitHubStars(
  username: string,
  extraFullNames: string[] = [],
  options: FetchLiveStarsOptions = {},
): Promise<LiveStarsResult> {
  // FIXED: Exit immediately when the caller's AbortSignal is already aborted
  // so no network requests or cache writes occur on cancelled navigations.
  if (options.signal?.aborted) return EMPTY_SNAPSHOT;

  const cleanUser = username.trim();
  if (!cleanUser) return EMPTY_SNAPSHOT;

  const extras = normalizeExtraRepos(cleanUser, extraFullNames);
  const extrasKey = extras
    .map((name) => name.toLowerCase())
    .sort()
    .join(',');
  const cacheKey = `${cleanUser.toLowerCase()}|${extrasKey}`;
  const now = options.now ?? Date.now();
  const ttlMs = options.ttlMs ?? LIVE_STARS_TTL_MS;
  const useRuntimeCache =
    options.fetchImpl === undefined && options.storage === undefined;

  if (useRuntimeCache) {
    ensureStorageInvalidationListener();
    const mem = memoryCacheByKey.get(cacheKey);
    if (mem && now - mem.fetchedAt >= 0 && now - mem.fetchedAt < ttlMs) {
      return mem.result;
    }
    const pending = inFlightByKey.get(cacheKey);
    if (pending) return awaitWithSignal(pending, options.signal);
  }

  const storage = getSafeLocalStorage(options.storage);
  const cached = readLiveStarsCache(storage, cacheKey, now, ttlMs);
  if (cached) {
    if (useRuntimeCache) {
      memoryCacheByKey.set(cacheKey, { fetchedAt: now, result: cached });
    }
    return cached;
  }

  const fetchFn =
    options.fetchImpl ?? (typeof fetch === 'function' ? fetch : null);
  if (!fetchFn) return EMPTY_SNAPSHOT;

  const runFetch = async (): Promise<LiveStarsResult> => {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      options.timeoutMs ?? LIVE_STARS_TIMEOUT_MS,
    );
    const onExternalAbort = () => controller.abort();
    // FIXED: Shared runtime in-flight requests must not abort sibling callers;
    // direct/test calls forward AbortSignal immediately to fetch().
    if (!useRuntimeCache) {
      options.signal?.addEventListener('abort', onExternalAbort, {
        once: true,
      });
    }

    const fetchJson = async (url: string): Promise<unknown> => {
      const res = await fetchFn(url, {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller.signal,
      });
      return res.ok ? res.json() : null;
    };

    try {
      const ownedUrl = `${GITHUB_API_BASE}/users/${encodeURIComponent(cleanUser)}/repos?type=owner&per_page=100`;
      const extraUrls = extras.map(
        (fullName) =>
          `${GITHUB_API_BASE}/repos/${fullName.split('/').map(encodeURIComponent).join('/')}`,
      );
      const settled = await Promise.allSettled(
        [ownedUrl, ...extraUrls].map(fetchJson),
      );

      // FIXED: Never write to the 6h localStorage cache or report live data when
      // either the caller cancelled or the internal timeout aborted mid-flight.
      if (
        controller.signal.aborted ||
        (!useRuntimeCache && options.signal?.aborted)
      ) {
        return EMPTY_SNAPSHOT;
      }

      let ownedOk = false;
      let allUpstreamOk = true;
      const starsByFullName: Record<string, number> = {};
      const forksByFullName: Record<string, number> = {};

      settled.forEach((outcome, index) => {
        if (index === 0) {
          if (outcome.status === 'fulfilled' && Array.isArray(outcome.value)) {
            ownedOk = true;
            for (const item of outcome.value) {
              collectRepoCounts(item, starsByFullName, forksByFullName);
            }
          }
          return;
        }

        if (
          outcome.status === 'fulfilled' &&
          isRecord(outcome.value) &&
          typeof outcome.value.full_name === 'string'
        ) {
          collectRepoCounts(outcome.value, starsByFullName, forksByFullName);
        } else {
          allUpstreamOk = false;
        }
      });

      // FIXED: Do not mark totalStars as `live` if the owned-repos request failed;
      // only persist to 6h localStorage when both owned and all upstream succeeded.
      if (
        !ownedOk ||
        (!Object.keys(starsByFullName).length &&
          !Object.keys(forksByFullName).length)
      ) {
        return EMPTY_SNAPSHOT;
      }

      const syncedAt = new Date(now).toISOString();
      const result: LiveStarsResult = {
        starsByFullName,
        forksByFullName,
        syncedAt,
        source: 'live',
      };
      if (ownedOk && allUpstreamOk) {
        writeLiveStarsCache(
          storage,
          cacheKey,
          now,
          syncedAt,
          starsByFullName,
          forksByFullName,
        );
        if (useRuntimeCache) {
          memoryCacheByKey.set(cacheKey, {
            fetchedAt: now,
            result: { ...result, source: 'cache' },
          });
        }
      }
      return result;
    } catch {
      return EMPTY_SNAPSHOT;
    } finally {
      clearTimeout(timer);
      if (!useRuntimeCache) {
        options.signal?.removeEventListener('abort', onExternalAbort);
      }
    }
  };

  if (!useRuntimeCache) return runFetch();

  const sharedPromise = runFetch().finally(() => {
    if (inFlightByKey.get(cacheKey) === sharedPromise) {
      inFlightByKey.delete(cacheKey);
    }
  });
  inFlightByKey.set(cacheKey, sharedPromise);
  return awaitWithSignal(sharedPromise, options.signal);
}

export function applyLiveStarCounts(
  data: ProjectsPageData,
  live: LiveStarsSnapshot,
): ProjectsPageData {
  const toLowerMap = (record?: Record<string, number>) =>
    new Map(
      Object.entries(sanitizeCountRecord(record) ?? {}).map(([k, v]) => [
        k.toLowerCase(),
        v,
      ]),
    );
  const starMap = toLowerMap(live.starsByFullName);
  const forkMap = toLowerMap(live.forksByFullName);
  if (starMap.size === 0 && forkMap.size === 0) return data;

  const patch = <T extends CountableRepo>(item: T): T => {
    const key = item.fullName.toLowerCase();
    const stars = starMap.has(key) ? starMap.get(key) : item.stars;
    const forks = forkMap.has(key) ? forkMap.get(key) : item.forks;
    return stars === item.stars && forks === item.forks
      ? item
      : { ...item, stars, forks };
  };

  const allProjects = data.allProjects.map(patch);
  return {
    ...data,
    totalStars: allProjects.reduce((sum, item) => sum + item.stars, 0),
    totalForks: allProjects.reduce((sum, item) => sum + item.forks, 0),
    hero: data.hero.map(patch),
    showcase: data.showcase.map(patch),
    experiments: data.experiments.map(patch),
    allProjects,
    stageExhibits: data.stageExhibits.map(patch),
    upstream: data.upstream.map(patch),
  };
}
