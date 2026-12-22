import type {
  GitHubRepoSnapshot,
  ProjectsConfig,
} from '../../../src/types/projects';
import {
  mapGraphQLPinnedToSnapshot,
  mergeRestRepoSnapshot,
  type GraphQLPinnedRepoNode,
  type GraphQLRepoEnrichment,
  type RestGitHubRepo,
} from './mappers';

const GITHUB_API_BASE = 'https://api.github.com';
const REQUEST_TIMEOUT_MS = 15_000;

export interface GraphQLEnrichmentResult {
  enrichmentByRepo: Map<string, GraphQLRepoEnrichment>;
  pinnedOwnedNames: Set<string>;
  pinnedExternal: GitHubRepoSnapshot[];
  hasPinnedData: boolean;
}

function buildHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'astro-snow-projects-sync',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchOwnedReposRest(
  username: string,
  token: string | null,
): Promise<RestGitHubRepo[]> {
  const url = `${GITHUB_API_BASE}/users/${encodeURIComponent(username)}/repos?type=owner&per_page=100&sort=pushed`;
  const response = await fetch(url, {
    headers: buildHeaders(token),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `GitHub REST API failed (${response.status} ${response.statusText}): ${body.slice(0, 200)}`,
    );
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('GitHub REST API returned an unexpected payload.');
  }

  return data as RestGitHubRepo[];
}

export function filterReposByConfig(
  repos: RestGitHubRepo[],
  config: ProjectsConfig,
): RestGitHubRepo[] {
  const excludeSet = new Set(config.excludeRepos.map((name) => name.trim()));
  const includeForkSet = new Set(
    config.includeForks.map((name) => name.trim()),
  );

  return repos.filter((repo) => {
    if (excludeSet.has(repo.name)) return false;
    if (repo.fork && !includeForkSet.has(repo.name)) return false;
    return true;
  });
}

function buildAliasedEnrichmentQuery(
  username: string,
  repoNames: string[],
): string {
  // FIXED: Query only the filtered ~12-20 repos via compact GraphQL aliases
  // to avoid GitHub's HTTP 502 timeout on large 100-repo connection queries.
  const aliasedRepos = repoNames
    .map(
      (name, index) =>
        `  r${index}: repository(owner: ${JSON.stringify(username)}, name: ${JSON.stringify(name)}) { ...RepoEnrich }`,
    )
    .join('\n');

  return `
query ($login: String!) {
  user(login: $login) {
    pinnedItems(first: 6, types: [REPOSITORY]) {
      nodes {
        ... on Repository {
          name
          nameWithOwner
          url
          homepageUrl
          description
          stargazerCount
          forkCount
          isFork
          isArchived
          usesCustomOpenGraphImage
          createdAt
          pushedAt
          updatedAt
          licenseInfo { spdxId }
          primaryLanguage { name color }
          languages(first: 6, orderBy: { field: SIZE, direction: DESC }) {
            totalSize
            edges {
              size
              node { name color }
            }
          }
          latestRelease { tagName }
          repositoryTopics(first: 10) {
            nodes { topic { name } }
          }
        }
      }
    }
  }
${aliasedRepos}
}

fragment RepoEnrich on Repository {
  name
  usesCustomOpenGraphImage
  primaryLanguage { name color }
  languages(first: 6, orderBy: { field: SIZE, direction: DESC }) {
    totalSize
    edges {
      size
      node { name color }
    }
  }
  latestRelease { tagName }
}
`;
}

interface RawGraphQLResponse {
  data?: {
    user?: {
      pinnedItems?: {
        nodes?: Array<GraphQLPinnedRepoNode | null>;
      };
    };
    [alias: string]: unknown;
  };
  errors?: Array<{ message?: string }>;
}

export async function fetchGraphQLEnrichment(
  username: string,
  repoNames: string[],
  token: string,
): Promise<GraphQLEnrichmentResult> {
  const query = buildAliasedEnrichmentQuery(username, repoNames);
  const response = await fetch(`${GITHUB_API_BASE}/graphql`, {
    method: 'POST',
    headers: {
      ...buildHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query, variables: { login: username } }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `GitHub GraphQL API failed (${response.status} ${response.statusText}): ${body.slice(0, 200)}`,
    );
  }

  const payload = (await response.json()) as RawGraphQLResponse;
  if (payload.errors?.length && !payload.data) {
    const messages = payload.errors
      .map((err) => err.message ?? 'Unknown GraphQL error')
      .join('; ');
    throw new Error(`GitHub GraphQL returned errors: ${messages}`);
  }

  const enrichmentByRepo = new Map<string, GraphQLRepoEnrichment>();
  const data = payload.data ?? {};

  repoNames.forEach((repoName, index) => {
    const node = data[`r${index}`] as GraphQLRepoEnrichment | null | undefined;
    if (node && typeof node.name === 'string') {
      enrichmentByRepo.set(repoName, node);
    }
  });

  const normalizedUser = `${username.toLowerCase()}/`;
  const pinnedOwnedNames = new Set<string>();
  const pinnedExternal: GitHubRepoSnapshot[] = [];

  const rawPinnedNodes = data.user?.pinnedItems?.nodes;
  // FIXED: Partial GraphQL errors can return user: null alongside repo aliases;
  // track pinnedItems availability explicitly so prior pinned data is not wiped.
  const hasPinnedData = Array.isArray(rawPinnedNodes);
  const pinnedNodes = hasPinnedData ? rawPinnedNodes : [];
  for (const node of pinnedNodes) {
    if (!node || typeof node.nameWithOwner !== 'string') continue;
    if (node.nameWithOwner.toLowerCase().startsWith(normalizedUser)) {
      pinnedOwnedNames.add(node.name.toLowerCase());
    } else {
      pinnedExternal.push(mapGraphQLPinnedToSnapshot(node));
    }
  }

  return { enrichmentByRepo, pinnedOwnedNames, pinnedExternal, hasPinnedData };
}

export async function refreshPinnedExternalRest(
  existingPinned: readonly GitHubRepoSnapshot[],
  token: string | null,
): Promise<GitHubRepoSnapshot[]> {
  const results = await Promise.allSettled(
    existingPinned.map(async (previous) => {
      const [owner, repo] = previous.fullName.split('/');
      if (!owner || !repo) return previous;
      const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
      const response = await fetch(url, {
        headers: buildHeaders(token),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) return previous;
      const payload = (await response.json()) as RestGitHubRepo;
      return mergeRestRepoSnapshot(payload, null, previous, null);
    }),
  );

  return results.map((outcome, index) =>
    outcome.status === 'fulfilled' ? outcome.value : existingPinned[index],
  );
}
