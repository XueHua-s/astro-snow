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
  size: number;
  node: {
    name: string;
    color: string | null;
  };
}

export interface GraphQLRepoEnrichment {
  name: string;
  usesCustomOpenGraphImage: boolean;
  primaryLanguage: { name: string; color: string | null } | null;
  languages: {
    totalSize: number;
    edges: GraphQLLanguageEdge[];
  };
  latestRelease: { tagName: string } | null;
}

export interface GraphQLPinnedRepoNode extends GraphQLRepoEnrichment {
  nameWithOwner: string;
  url: string;
  homepageUrl: string | null;
  description: string | null;
  stargazerCount: number;
  forkCount: number;
  isFork: boolean;
  isArchived: boolean;
  createdAt: string;
  pushedAt: string;
  updatedAt: string;
  licenseInfo: { spdxId: string | null } | null;
  repositoryTopics: {
    nodes: Array<{ topic: { name: string } }>;
  };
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
  edges: GraphQLLanguageEdge[],
  totalSize: number,
): ProjectLanguage[] {
  if (!edges.length || totalSize <= 0) return [];
  return edges
    .map((edge) => {
      const share = Math.round((edge.size / totalSize) * 1000) / 1000;
      return {
        name: edge.node.name,
        color: edge.node.color ?? getLanguageFallbackColor(edge.node.name),
        share,
      };
    })
    .filter((entry) => entry.share > 0);
}

export function mapGraphQLPinnedToSnapshot(
  node: GraphQLPinnedRepoNode,
): GitHubRepoSnapshot {
  const primaryLanguage = node.primaryLanguage
    ? {
        name: node.primaryLanguage.name,
        color:
          node.primaryLanguage.color ??
          getLanguageFallbackColor(node.primaryLanguage.name),
      }
    : null;

  return {
    name: node.name,
    fullName: node.nameWithOwner,
    url: node.url,
    homepageUrl: normalizeOptionalString(node.homepageUrl),
    description: normalizeOptionalString(node.description),
    stars: node.stargazerCount,
    forks: node.forkCount,
    primaryLanguage,
    languages: normalizeLanguages(
      node.languages.edges,
      node.languages.totalSize,
    ),
    topics: node.repositoryTopics.nodes.map((item) => item.topic.name),
    license: normalizeLicense(node.licenseInfo?.spdxId),
    latestRelease: normalizeOptionalString(node.latestRelease?.tagName),
    isFork: node.isFork,
    isArchived: node.isArchived,
    isPinnedOnProfile: true,
    usesCustomOgImage: node.usesCustomOpenGraphImage,
    createdAt: node.createdAt,
    pushedAt: node.pushedAt,
    updatedAt: node.updatedAt,
  };
}

export function mergeRestRepoSnapshot(
  restRepo: RestGitHubRepo,
  enrichment: GraphQLRepoEnrichment | null,
  previous: GitHubRepoSnapshot | null,
  pinnedOwnedNames: Set<string> | null,
): GitHubRepoSnapshot {
  const primaryFromEnrich = enrichment?.primaryLanguage
    ? {
        name: enrichment.primaryLanguage.name,
        color:
          enrichment.primaryLanguage.color ??
          getLanguageFallbackColor(enrichment.primaryLanguage.name),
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

  // FIXED: In REST-only CI mode (enrichment === null), preserve previously
  // committed GraphQL-enriched fields while keeping live REST stats fresh.
  const languages = enrichment
    ? normalizeLanguages(
        enrichment.languages.edges,
        enrichment.languages.totalSize,
      )
    : previous?.languages.length
      ? previous.languages
      : primaryLanguage
        ? [{ ...primaryLanguage, share: 1 }]
        : [];

  const latestRelease = enrichment
    ? normalizeOptionalString(enrichment.latestRelease?.tagName)
    : (previous?.latestRelease ?? null);

  const isPinnedOnProfile =
    pinnedOwnedNames !== null
      ? pinnedOwnedNames.has(restRepo.name.toLowerCase())
      : (previous?.isPinnedOnProfile ?? false);

  const usesCustomOgImage = enrichment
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
    topics: Array.isArray(restRepo.topics) ? restRepo.topics : [],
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
