import type {
  LiveStarsResult,
  LiveStarsSnapshot,
  ProjectsPageData,
} from '@/types/projects';
import {
  collectRepoCounts,
  getSafeLocalStorage,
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
  const cleanUser = username.trim();
  if (!cleanUser) return EMPTY_SNAPSHOT;

  const extras = normalizeExtraRepos(cleanUser, extraFullNames);
  const extrasKey = extras
    .map((name) => name.toLowerCase())
    .sort()
    .join(',');
  const cacheKey = `${cleanUser.toLowerCase()}|${extrasKey}`;
  const now = options.now ?? Date.now();
  const storage = getSafeLocalStorage(options.storage);
  const cached = readLiveStarsCache(
    storage,
    cacheKey,
    now,
    options.ttlMs ?? LIVE_STARS_TTL_MS,
  );
  if (cached) return cached;

  const fetchFn =
    options.fetchImpl ?? (typeof fetch === 'function' ? fetch : null);
  if (!fetchFn) return EMPTY_SNAPSHOT;

  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? LIVE_STARS_TIMEOUT_MS,
  );
  const onExternalAbort = () => controller.abort();
  if (options.signal?.aborted) controller.abort();
  else {
    options.signal?.addEventListener('abort', onExternalAbort, { once: true });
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
    const starsByFullName: Record<string, number> = {};
    const forksByFullName: Record<string, number> = {};

    settled.forEach((outcome, index) => {
      if (outcome.status !== 'fulfilled') return;
      if (index === 0 && Array.isArray(outcome.value)) {
        for (const item of outcome.value) {
          collectRepoCounts(item, starsByFullName, forksByFullName);
        }
      } else if (index > 0) {
        collectRepoCounts(outcome.value, starsByFullName, forksByFullName);
      }
    });

    if (
      !Object.keys(starsByFullName).length &&
      !Object.keys(forksByFullName).length
    ) {
      return EMPTY_SNAPSHOT;
    }

    const syncedAt = new Date(now).toISOString();
    writeLiveStarsCache(
      storage,
      cacheKey,
      now,
      syncedAt,
      starsByFullName,
      forksByFullName,
    );
    return { starsByFullName, forksByFullName, syncedAt, source: 'live' };
  } catch {
    return EMPTY_SNAPSHOT;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onExternalAbort);
  }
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
