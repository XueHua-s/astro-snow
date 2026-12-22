import type {
  GitHubRepoSnapshot,
  ProjectLanguage,
} from '../../../src/types/projects';
import { getLanguageFallbackColor } from './cache';

export interface RestGitHubRepo {
  name: string;
  full_name: string;
  html_url: string;
  homepage: string | null;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  topics?: string[];
  license?: { spdx_id?: string | null } | null;
  fork: boolean;
  archived: boolean;
  created_at: string;
  pushed_at: string;
  updated_at: string;
}

export interface GraphQLLanguageEdge {
  size?: number | null;
  node?: {
    name?: string | null;
    color?: string | null;
  } | null;
}

export interface GraphQLRepoEnrichment {
  name: string;
  usesCustomOpenGraphImage?: boolean | null;
  primaryLanguage?: { name?: string | null; color?: string | null } | null;
  languages?: {
    totalSize?: number | null;
    edges?: Array<GraphQLLanguageEdge | null> | null;
  } | null;
  latestRelease?: { tagName?: string | null } | null;
}

export interface GraphQLPinnedRepoNode extends GraphQLRepoEnrichment {
  nameWithOwner: string;
  url: string;
  homepageUrl?: string | null;
  description?: string | null;
  stargazerCount?: number | null;
  forkCount?: number | null;
  isFork?: boolean | null;
  isArchived?: boolean | null;
  createdAt?: string | null;
  pushedAt?: string | null;
  updatedAt?: string | null;
  licenseInfo?: { spdxId?: string | null } | null;
  repositoryTopics?: {
    nodes?: Array<{ topic?: { name?: string | null } | null } | null> | null;
  } | null;
}

export function normalizeOptionalString(
  value: string | null | undefined,
): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function normalizeLicense(
  spdxId: string | null | undefined,
): string | null {
  const normalized = normalizeOptionalString(spdxId);
  if (!normalized || normalized.toUpperCase() === 'NOASSERTION') {
    return null;
  }
  return normalized;
}

export function normalizeLanguages(
  edges: Array<GraphQLLanguageEdge | null> | null | undefined,
  totalSize: number | null | undefined,
): ProjectLanguage[] {
  if (
    !Array.isArray(edges) ||
    !edges.length ||
    typeof totalSize !== 'number' ||
    !Number.isFinite(totalSize) ||
    totalSize <= 0
  ) {
    return [];
  }
  const normalized: ProjectLanguage[] = [];
  for (const edge of edges) {
    const langName = normalizeOptionalString(edge?.node?.name);
    const size = edge?.size;
    if (
      !langName ||
      typeof size !== 'number' ||
      !Number.isFinite(size) ||
      size <= 0
    ) {
      continue;
    }
    const share = Math.round((size / totalSize) * 1000) / 1000;
    if (share > 0) {
      normalized.push({
        name: langName,
        color:
          normalizeOptionalString(edge?.node?.color) ??
          getLanguageFallbackColor(langName),
        share,
      });
    }
  }
  return normalized;
}

function normalizeGraphQLTopics(
  nodes:
    | Array<{ topic?: { name?: string | null } | null } | null>
    | null
    | undefined,
): string[] | null {
  if (!Array.isArray(nodes)) return null;
  const topics: string[] = [];
  for (const item of nodes) {
    const topicName = normalizeOptionalString(item?.topic?.name);
    if (topicName) topics.push(topicName);
  }
  return topics;
}

function resolveEnrichedLanguages(
  languagesNode: GraphQLRepoEnrichment['languages'],
  previous: GitHubRepoSnapshot | null | undefined,
  primaryLanguage: GitHubRepoSnapshot['primaryLanguage'],
): ProjectLanguage[] {
  // FIXED: Guard against partial GraphQL errors where languages/edges/node
  // fields are null so we safely fall back to previous metadata instead of throwing.
  const edges = languagesNode?.edges;
  if (Array.isArray(edges)) {
    const parsed = normalizeLanguages(edges, languagesNode?.totalSize);
    const hadCorruptEdges = edges.length > 0 && parsed.length === 0;
    if (!hadCorruptEdges) return parsed;
  }
  if (previous?.languages.length) return previous.languages;
  return primaryLanguage ? [{ ...primaryLanguage, share: 1 }] : [];
}

export function mapGraphQLPinnedToSnapshot(
  node: GraphQLPinnedRepoNode,
  previous?: GitHubRepoSnapshot | null,
): GitHubRepoSnapshot {
  const primaryName = normalizeOptionalString(node.primaryLanguage?.name);
  const primaryLanguage = primaryName
    ? {
        name: primaryName,
        color:
          normalizeOptionalString(node.primaryLanguage?.color) ??
          getLanguageFallbackColor(primaryName),
      }
    : (previous?.primaryLanguage ?? null);

  const parsedTopics = normalizeGraphQLTopics(node.repositoryTopics?.nodes);

  return {
    name: node.name,
    fullName: node.nameWithOwner,
    url: node.url,
    homepageUrl:
      node.homepageUrl !== undefined
        ? normalizeOptionalString(node.homepageUrl)
        : (previous?.homepageUrl ?? null),
    description:
      node.description !== undefined
        ? normalizeOptionalString(node.description)
        : (previous?.description ?? null),
    stars:
      typeof node.stargazerCount === 'number'
        ? node.stargazerCount
        : (previous?.stars ?? 0),
    forks:
      typeof node.forkCount === 'number'
        ? node.forkCount
        : (previous?.forks ?? 0),
    primaryLanguage,
    languages: resolveEnrichedLanguages(
      node.languages,
      previous,
      primaryLanguage,
    ),
    topics: parsedTopics ?? previous?.topics ?? [],
    license:
      node.licenseInfo !== undefined
        ? normalizeLicense(node.licenseInfo?.spdxId)
        : (previous?.license ?? null),
    latestRelease:
      node.latestRelease !== undefined
        ? normalizeOptionalString(node.latestRelease?.tagName)
        : (previous?.latestRelease ?? null),
    isFork:
      typeof node.isFork === 'boolean'
        ? node.isFork
        : (previous?.isFork ?? false),
    isArchived:
      typeof node.isArchived === 'boolean'
        ? node.isArchived
        : (previous?.isArchived ?? false),
    isPinnedOnProfile: true,
    usesCustomOgImage:
      typeof node.usesCustomOpenGraphImage === 'boolean'
        ? node.usesCustomOpenGraphImage
        : (previous?.usesCustomOgImage ?? false),
    createdAt: node.createdAt ?? previous?.createdAt ?? '',
    pushedAt: node.pushedAt ?? previous?.pushedAt ?? '',
    updatedAt: node.updatedAt ?? previous?.updatedAt ?? '',
  };
}

export function mergeRestRepoSnapshot(
  restRepo: RestGitHubRepo,
  enrichment: GraphQLRepoEnrichment | null,
  previous: GitHubRepoSnapshot | null,
  pinnedOwnedNames: Set<string> | null,
): GitHubRepoSnapshot {
  const enrichLangName = normalizeOptionalString(
    enrichment?.primaryLanguage?.name,
  );
  const primaryFromEnrich = enrichLangName
    ? {
        name: enrichLangName,
        color:
          normalizeOptionalString(enrichment?.primaryLanguage?.color) ??
          getLanguageFallbackColor(enrichLangName),
      }
    : null;

  const restLangName = normalizeOptionalString(restRepo.language);
  const primaryFromRest = restLangName
    ? previous?.primaryLanguage?.name === restLangName
      ? previous.primaryLanguage
      : {
          name: restLangName,
          color: getLanguageFallbackColor(restLangName),
        }
    : null;

  const primaryLanguage = primaryFromEnrich ?? primaryFromRest;

  // FIXED: In REST-only CI mode (enrichment === null) or partial GraphQL null
  // fields, preserve previously committed GraphQL-enriched fields cleanly.
  const languages = resolveEnrichedLanguages(
    enrichment?.languages,
    previous,
    primaryLanguage,
  );

  const latestRelease =
    enrichment && enrichment.latestRelease !== undefined
      ? normalizeOptionalString(enrichment.latestRelease?.tagName)
      : (previous?.latestRelease ?? null);

  const isPinnedOnProfile =
    pinnedOwnedNames !== null
      ? pinnedOwnedNames.has(restRepo.name.toLowerCase())
      : (previous?.isPinnedOnProfile ?? false);

  const usesCustomOgImage =
    typeof enrichment?.usesCustomOpenGraphImage === 'boolean'
      ? enrichment.usesCustomOpenGraphImage
      : (previous?.usesCustomOgImage ?? false);

  return {
    name: restRepo.name,
    fullName: restRepo.full_name,
    url: restRepo.html_url,
    homepageUrl: normalizeOptionalString(restRepo.homepage),
    description: normalizeOptionalString(restRepo.description),
    stars: restRepo.stargazers_count,
    forks: restRepo.forks_count,
    primaryLanguage,
    languages,
    topics: Array.isArray(restRepo.topics)
      ? restRepo.topics
      : (previous?.topics ?? []),
    license: normalizeLicense(restRepo.license?.spdx_id),
    latestRelease,
    isFork: restRepo.fork,
    isArchived: restRepo.archived,
    isPinnedOnProfile,
    usesCustomOgImage,
    createdAt: restRepo.created_at,
    pushedAt: restRepo.pushed_at,
    updatedAt: restRepo.updated_at,
  };
}
