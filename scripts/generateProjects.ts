import chalk from 'chalk';
import { projectsConfig } from '../src/config/projects';
import type {
  GitHubProjectsCache,
  GitHubRepoSnapshot,
} from '../src/types/projects';
import { resolveGitHubAuth } from './lib/projects/auth';
import {
  loadExistingProjectsCache,
  PROJECTS_CACHE_FILE,
  saveProjectsCache,
} from './lib/projects/cache';
import {
  fetchGraphQLEnrichment,
  fetchOwnedReposRest,
  filterReposByConfig,
  refreshPinnedExternalRest,
  type GraphQLEnrichmentResult,
} from './lib/projects/github-api';
import { mergeRestRepoSnapshot } from './lib/projects/mappers';

async function main() {
  const startTime = Date.now();
  const { username } = projectsConfig;
  const auth = resolveGitHubAuth();
  const existingCache = await loadExistingProjectsCache();

  console.log(
    chalk.cyan(
      `Syncing GitHub projects for ${username} (mode: ${auth.mode}, auth: ${auth.source})...`,
    ),
  );

  try {
    const allOwnedRepos = await fetchOwnedReposRest(username, auth.token);
    const selectedRepos = filterReposByConfig(allOwnedRepos, projectsConfig);

    let graphQL: GraphQLEnrichmentResult | null = null;
    if (auth.mode === 'full' && auth.token) {
      try {
        graphQL = await fetchGraphQLEnrichment(
          username,
          selectedRepos.map((repo) => repo.name),
          auth.token,
        );
      } catch (error) {
        // FIXED: Degrade gracefully to REST-only refresh while keeping prior
        // GraphQL metadata intact if GraphQL fails or lacks token scope.
        console.warn(
          chalk.yellow(
            'Warning: GraphQL enrichment failed; preserving cached GraphQL fields with fresh REST stats.',
          ),
          error instanceof Error ? error.message : error,
        );
      }
    }

    const pinnedOwnedNames = graphQL?.hasPinnedData
      ? graphQL.pinnedOwnedNames
      : null;
    const repos: Record<string, GitHubRepoSnapshot> = {};
    for (const restRepo of selectedRepos) {
      const enrichment = graphQL?.enrichmentByRepo.get(restRepo.name) ?? null;
      const previous = existingCache?.repos[restRepo.name] ?? null;
      repos[restRepo.name] = mergeRestRepoSnapshot(
        restRepo,
        enrichment,
        previous,
        pinnedOwnedNames,
      );
    }

    const pinnedExternal = graphQL?.hasPinnedData
      ? graphQL.pinnedExternal
      : existingCache?.pinnedExternal.length
        ? await refreshPinnedExternalRest(
            existingCache.pinnedExternal,
            auth.token,
          )
        : [];

    const hasContentChanged =
      !existingCache ||
      existingCache.username !== username ||
      JSON.stringify(existingCache.repos) !== JSON.stringify(repos) ||
      JSON.stringify(existingCache.pinnedExternal) !==
        JSON.stringify(pinnedExternal);

    const nextCache: GitHubProjectsCache = {
      schemaVersion: 1,
      generatedAt: hasContentChanged
        ? new Date().toISOString()
        : existingCache.generatedAt,
      username,
      repos,
      pinnedExternal,
    };

    if (hasContentChanged) {
      await saveProjectsCache(nextCache, PROJECTS_CACHE_FILE);
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    const totalStars = Object.values(repos).reduce(
      (sum, repo) => sum + repo.stars,
      0,
    );
    console.log(
      chalk.green(
        `Done. Synced ${selectedRepos.length} repos (${totalStars}★, ${nextCache.pinnedExternal.length} pinned upstream) in ${elapsed}s -> ${PROJECTS_CACHE_FILE}`,
      ),
    );
  } catch (error) {
    if (existingCache) {
      // FIXED: Preserve existing committed cache cleanly when GitHub API or
      // network is unavailable so offline/CI builds never break.
      console.warn(
        chalk.yellow(
          `Warning: GitHub sync failed; preserving existing ${PROJECTS_CACHE_FILE} (${Object.keys(existingCache.repos).length} repos).`,
        ),
        error instanceof Error ? error.message : error,
      );
      return;
    }

    console.error(
      chalk.red(
        `Error: GitHub sync failed and no existing ${PROJECTS_CACHE_FILE} was found.`,
      ),
      error,
    );
    process.exitCode = 1;
  }
}

void main();
