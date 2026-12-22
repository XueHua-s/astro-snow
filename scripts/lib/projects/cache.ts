import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  GitHubProjectsCache,
  GitHubRepoSnapshot,
} from '../../../src/types/projects';

export const PROJECTS_CACHE_FILE = 'src/cache/github-projects.json';
export const SELF_REPO_NAME = 'astro-snow';

const FALLBACK_LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Rust: '#dea584',
  Python: '#3572A5',
  Kotlin: '#A97BFF',
  Astro: '#ff5a03',
  Vue: '#41b883',
  Go: '#00ADD8',
  CSS: '#663399',
  HTML: '#e34c26',
  Shell: '#89e051',
  'C++': '#f34b7d',
  C: '#555555',
  Java: '#b07219',
};

export function getLanguageFallbackColor(name: string): string {
  return FALLBACK_LANGUAGE_COLORS[name] ?? '#94a3b8';
}

function extractYearMonth(iso: string): string {
  const match = iso.match(/^(\d{4}-\d{2})/);
  return match ? match[1] : iso;
}

/**
 * Returns a new repos record with keys sorted deterministically in ASCII
 * order so GitHub REST `sort=pushed` ordering jitter never produces fake diffs.
 */
export function sortReposRecord(
  repos: Record<string, GitHubRepoSnapshot>,
): Record<string, GitHubRepoSnapshot> {
  const sorted: Record<string, GitHubRepoSnapshot> = {};
  const keys = Object.keys(repos).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  for (const key of keys) {
    sorted[key] = repos[key];
  }
  return sorted;
}

/**
 * Stabilizes same-month pushedAt/updatedAt timestamps on the blog's own repo
 * (`astro-snow`) when no substantive fields changed, preventing CI cache
 * commits from triggering a daily self-reinforcing rebuild loop.
 */
export function stabilizeSelfRepoTimestamps(
  repos: Record<string, GitHubRepoSnapshot>,
  existingRepos: Record<string, GitHubRepoSnapshot> | undefined,
  selfRepoName: string = SELF_REPO_NAME,
): Record<string, GitHubRepoSnapshot> {
  const sorted = sortReposRecord(repos);
  const previous = existingRepos?.[selfRepoName];
  const candidate = sorted[selfRepoName];
  if (!previous || !candidate) return sorted;

  const sameMonth =
    extractYearMonth(previous.pushedAt) ===
      extractYearMonth(candidate.pushedAt) &&
    extractYearMonth(previous.updatedAt) ===
      extractYearMonth(candidate.updatedAt);
  if (!sameMonth) return sorted;

  const prevSubstantive = { ...previous, pushedAt: '', updatedAt: '' };
  const nextSubstantive = { ...candidate, pushedAt: '', updatedAt: '' };
  if (JSON.stringify(prevSubstantive) !== JSON.stringify(nextSubstantive)) {
    return sorted;
  }

  // FIXED: Preserve existing same-month pushedAt/updatedAt on astro-snow so
  // bot cache commits cannot trigger a daily self-reinforcing sync cycle.
  return {
    ...sorted,
    [selfRepoName]: {
      ...candidate,
      pushedAt: previous.pushedAt,
      updatedAt: previous.updatedAt,
    },
  };
}

/**
 * Safely merges partial GraphQL pinned external repos into the existing list
 * by lowercase `fullName` so partial errors or null nodes never wipe prior
 * cached upstream metadata.
 */
export function mergePinnedExternalSnapshots(
  existingPinned: readonly GitHubRepoSnapshot[],
  incomingPinned: readonly GitHubRepoSnapshot[],
): GitHubRepoSnapshot[] {
  const incomingByKey = new Map<string, GitHubRepoSnapshot>();
  for (const item of incomingPinned) {
    incomingByKey.set(item.fullName.toLowerCase(), item);
  }

  const seen = new Set<string>();
  const merged: GitHubRepoSnapshot[] = [];
  for (const prev of existingPinned) {
    const key = prev.fullName.toLowerCase();
    seen.add(key);
    merged.push(incomingByKey.get(key) ?? prev);
  }
  for (const item of incomingPinned) {
    const key = item.fullName.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }
  return merged;
}

export interface BuildNextProjectsCacheArgs {
  existingCache: GitHubProjectsCache | null;
  username: string;
  repos: Record<string, GitHubRepoSnapshot>;
  pinnedExternal: GitHubRepoSnapshot[];
  now?: string;
  selfRepoName?: string;
}

export function shouldPreserveCacheOnEmptyRest(
  selectedRepoCount: number,
  existingCache: GitHubProjectsCache | null,
): boolean {
  return (
    selectedRepoCount === 0 &&
    existingCache !== null &&
    Object.keys(existingCache.repos).length > 0
  );
}

export function buildNextProjectsCache({
  existingCache,
  username,
  repos,
  pinnedExternal,
  now = new Date().toISOString(),
  selfRepoName = SELF_REPO_NAME,
}: BuildNextProjectsCacheArgs): {
  nextCache: GitHubProjectsCache;
  changed: boolean;
} {
  const stabilizedRepos = stabilizeSelfRepoTimestamps(
    repos,
    existingCache?.repos,
    selfRepoName,
  );
  const existingSortedRepos = existingCache
    ? sortReposRecord(existingCache.repos)
    : null;
  const changed =
    !existingCache ||
    existingCache.username !== username ||
    JSON.stringify(existingSortedRepos) !== JSON.stringify(stabilizedRepos) ||
    JSON.stringify(existingCache.pinnedExternal) !==
      JSON.stringify(pinnedExternal);

  return {
    changed,
    nextCache: {
      schemaVersion: 1,
      generatedAt: changed ? now : existingCache.generatedAt,
      username,
      repos: stabilizedRepos,
      pinnedExternal,
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRepoSnapshot(value: unknown): value is GitHubRepoSnapshot {
  if (!isRecord(value)) return false;
  return (
    typeof value.name === 'string' &&
    typeof value.fullName === 'string' &&
    typeof value.url === 'string' &&
    typeof value.stars === 'number' &&
    typeof value.forks === 'number' &&
    Array.isArray(value.languages) &&
    Array.isArray(value.topics)
  );
}

export function isValidProjectsCache(
  value: unknown,
): value is GitHubProjectsCache {
  if (!isRecord(value)) return false;
  if (value.schemaVersion !== 1) return false;
  if (typeof value.generatedAt !== 'string') return false;
  if (typeof value.username !== 'string') return false;
  if (!isRecord(value.repos)) return false;
  if (!Array.isArray(value.pinnedExternal)) return false;

  const validRepos = Object.values(value.repos).every(isRepoSnapshot);
  const validPinned = value.pinnedExternal.every(isRepoSnapshot);
  return validRepos && validPinned;
}

export async function loadExistingProjectsCache(
  filePath: string = PROJECTS_CACHE_FILE,
): Promise<GitHubProjectsCache | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    return isValidProjectsCache(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveProjectsCache(
  cache: GitHubProjectsCache,
  filePath: string = PROJECTS_CACHE_FILE,
): Promise<void> {
  const normalizedCache: GitHubProjectsCache = {
    ...cache,
    repos: sortReposRecord(cache.repos),
  };
  const rawJson = `${JSON.stringify(normalizedCache, null, 2)}\n`;
  let formatted = rawJson;
  try {
    // FIXED: Keep generated cache JSON aligned with Prettier so CI auto-commits
    // never cause subsequent `pnpm run format:check` failures.
    const prettier = await import('prettier');
    formatted = await prettier.format(rawJson, { parser: 'json' });
  } catch {
    formatted = rawJson;
  }
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, formatted, 'utf8');
}
