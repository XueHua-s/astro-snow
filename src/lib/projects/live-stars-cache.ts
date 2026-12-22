import type { LiveStarsResult } from '@/types/projects';

export const LIVE_STARS_CACHE_KEY = 'projects:live-stars:v1';
export const LIVE_STARS_TTL_MS = 6 * 60 * 60 * 1000;

// Cross-module contract: keep in sync with UPSTREAM_STAGE_EXHIBITS.length
// in `src/config/projects-stage.ts` (3 upstream exhibits).
const MAX_EXTRA_REPOS = 3;
const REPO_FULL_NAME_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

export type LiveStarsStorage = Pick<Storage, 'getItem' | 'setItem'>;

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const toNonNegativeInt = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : null;

export function sanitizeCountRecord(
  input: unknown,
): Record<string, number> | null {
  if (!isRecord(input)) return null;
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(input)) {
    const count = toNonNegativeInt(value);
    if (count !== null) result[key] = count;
  }
  return result;
}

export function normalizeExtraRepos(
  username: string,
  extraFullNames: string[],
): string[] {
  const ownerPrefix = `${username.toLowerCase()}/`;
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const raw of extraFullNames) {
    const trimmed = raw.trim();
    const key = trimmed.toLowerCase();
    if (
      !REPO_FULL_NAME_RE.test(trimmed) ||
      key.startsWith(ownerPrefix) ||
      seen.has(key)
    ) {
      continue;
    }
    seen.add(key);
    normalized.push(trimmed);
    if (normalized.length >= MAX_EXTRA_REPOS) break;
  }
  return normalized;
}

export function collectRepoCounts(
  raw: unknown,
  starsByFullName: Record<string, number>,
  forksByFullName: Record<string, number>,
): void {
  if (!isRecord(raw) || typeof raw.full_name !== 'string') return;
  const fullName = raw.full_name.trim();
  const stars = toNonNegativeInt(raw.stargazers_count);
  const forks = toNonNegativeInt(raw.forks_count);
  if (fullName && stars !== null) starsByFullName[fullName] = stars;
  if (fullName && forks !== null) forksByFullName[fullName] = forks;
}

export function getSafeLocalStorage(
  override?: LiveStarsStorage | null,
): LiveStarsStorage | null {
  if (override !== undefined) return override;
  try {
    const ls = 'localStorage' in globalThis ? globalThis.localStorage : null;
    return ls &&
      typeof ls.getItem === 'function' &&
      typeof ls.setItem === 'function'
      ? ls
      : null;
  } catch {
    return null;
  }
}

export function readLiveStarsCache(
  storage: LiveStarsStorage | null,
  cacheKey: string,
  now: number,
  ttlMs: number,
): LiveStarsResult | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(LIVE_STARS_CACHE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== 1 || parsed.key !== cacheKey) {
      return null;
    }
    if (
      typeof parsed.fetchedAt !== 'number' ||
      typeof parsed.syncedAt !== 'string'
    ) {
      return null;
    }
    const age = now - parsed.fetchedAt;
    if (!Number.isFinite(age) || age < 0 || age >= ttlMs) return null;
    const starsByFullName = sanitizeCountRecord(parsed.starsByFullName);
    const forksByFullName = sanitizeCountRecord(parsed.forksByFullName);
    if (!starsByFullName || !forksByFullName) return null;
    return {
      starsByFullName,
      forksByFullName,
      syncedAt: parsed.syncedAt,
      source: 'cache',
    };
  } catch {
    return null;
  }
}

export function writeLiveStarsCache(
  storage: LiveStarsStorage | null,
  cacheKey: string,
  now: number,
  syncedAt: string,
  starsByFullName: Record<string, number>,
  forksByFullName: Record<string, number>,
): void {
  if (!storage) return;
  try {
    const payload = {
      version: 1,
      key: cacheKey,
      fetchedAt: now,
      syncedAt,
      starsByFullName,
      forksByFullName,
    };
    storage.setItem(LIVE_STARS_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // FIXED: Ignore quota or restricted storage failures gracefully.
  }
}
