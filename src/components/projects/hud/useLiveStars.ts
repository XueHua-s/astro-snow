import { useEffect, useMemo, useState } from 'react';
import { STAGE_UPSTREAM_FULL_NAMES } from '@/config/projects-stage';
import {
  applyLiveStarCounts,
  fetchLiveGitHubStars,
} from '@/lib/projects/live-stars';
import type {
  LiveStarsResult,
  LiveStarsSource,
  ProjectsPageData,
} from '@/types/projects';

export interface LiveStarsState {
  resolvedData: ProjectsPageData;
  starsSource: LiveStarsSource;
  starsSyncedAt: string;
}

/**
 * Fetches live GitHub star/fork counts asynchronously with AbortController
 * cancellation and merges them into the SSG snapshot without synchronous
 * setState inside useEffect.
 */
export function useLiveStars(data: ProjectsPageData): LiveStarsState {
  const [liveStars, setLiveStars] = useState<LiveStarsResult | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void fetchLiveGitHubStars(data.username, [...STAGE_UPSTREAM_FULL_NAMES], {
      signal: controller.signal,
    }).then((result) => {
      if (!active || result.source === 'snapshot') return;
      setLiveStars(result);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [data.username]);

  const resolvedData = useMemo(
    () => (liveStars ? applyLiveStarCounts(data, liveStars) : data),
    [data, liveStars],
  );

  return {
    resolvedData,
    starsSource: liveStars?.source ?? 'snapshot',
    starsSyncedAt: liveStars?.syncedAt || data.generatedAt,
  };
}
