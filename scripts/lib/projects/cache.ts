import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  GitHubProjectsCache,
  GitHubRepoSnapshot,
} from '../../../src/types/projects';

export const PROJECTS_CACHE_FILE = 'src/cache/github-projects.json';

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
  const rawJson = `${JSON.stringify(cache, null, 2)}\n`;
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
