import chalk from 'chalk';
import { projectsConfig } from '../src/config/projects';
import type { GitHubRepoSnapshot } from '../src/types/projects';
import { resolveGitHubAuth } from './lib/projects/auth';
import {
  buildNextProjectsCache,
  loadExistingProjectsCache,
  mergePinnedExternalSnapshots,
  PROJECTS_CACHE_FILE,
  saveProjectsCache,
  shouldPreserveCacheOnEmptyRest,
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

    if (shouldPreserveCacheOnEmptyRest(selectedRepos.length, existingCache)) {
      // FIXED: Refuse to wipe a populated cache if REST unexpectedly returns
      // zero matching repositories during a transient GitHub outage.
      const existingRepoCount = Object.keys(existingCache!.repos).length;
      console.warn(
        chalk.yellow(
          `Warning: GitHub REST returned 0 matching repos; preserving existing ${PROJECTS_CACHE_FILE} (${existingRepoCount} repos).`,
        ),
      );
      return;
    }

    let graphQL: GraphQLEnrichmentResult | null = null;
    if (auth.mode === 'full' && auth.token) {
      try {
        graphQL = await fetchGraphQLEnrichment(
          username,
          selectedRepos.map((repo) => repo.name),
          auth.token,
          existingCache?.pinnedExternal,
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
    const rawRepos: Record<string, GitHubRepoSnapshot> = {};
    for (const restRepo of selectedRepos) {
      const enrichment = graphQL?.enrichmentByRepo.get(restRepo.name) ?? null;
      const previous = existingCache?.repos[restRepo.name] ?? null;
      rawRepos[restRepo.name] = mergeRestRepoSnapshot(
        restRepo,
        enrichment,
        previous,
        pinnedOwnedNames,
      );
    }

    const pinnedExternal = graphQL?.hasPinnedData
      ? graphQL.pinnedExternal
      : graphQL?.hasPartialPinnedData
        ? mergePinnedExternalSnapshots(
            existingCache?.pinnedExternal ?? [],
            graphQL.pinnedExternal,
          )
        : existingCache?.pinnedExternal.length
          ? await refreshPinnedExternalRest(
              existingCache.pinnedExternal,
              auth.token,
            )
          : [];

    const { nextCache, changed } = buildNextProjectsCache({
      existingCache,
      username,
      repos: rawRepos,
      pinnedExternal,
    });

    if (changed) {
      await saveProjectsCache(nextCache, PROJECTS_CACHE_FILE);
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    const totalStars = Object.values(nextCache.repos).reduce(
      (sum, repo) => sum + repo.stars,
      0,
    );
    console.log(
      chalk.green(
        `Done. Synced ${selectedRepos.length} repos (${totalStars}★, ${nextCache.pinnedExternal.length} pinned upstream, changed: ${changed}) in ${elapsed}s -> ${PROJECTS_CACHE_FILE}`,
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
