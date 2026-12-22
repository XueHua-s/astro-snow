import {
  OWNED_STAGE_EXHIBITS,
  UPSTREAM_ICON_OVERRIDES,
  UPSTREAM_STAGE_EXHIBITS,
} from '@/config/projects-stage';
import type {
  GitHubRepoSnapshot,
  ResolvedProject,
  StageExhibitItem,
  UpstreamProjectItem,
} from '@/types/projects';
import type { ResumeUpstreamContribution } from '@/types/resume';

export function normalizeDemoUrl(
  overrideDemo: string | undefined,
  repoHomepage: string | null,
  repoUrl: string,
): string | null {
  if (overrideDemo?.trim()) return overrideDemo.trim();
  const homepage = repoHomepage?.trim();
  if (!homepage) return null;
  const strip = (url: string) =>
    url.split('#')[0].replace(/\/+$/, '').toLowerCase();
  return strip(homepage) === strip(repoUrl) ? null : homepage;
}

function toUpstreamId(fullName: string): string {
  return `upstream-${fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function parseGitHubRepoUrl(url: string) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const [owner, repo] = parsed.pathname.split('/').filter(Boolean);
    if ((host !== 'github.com' && host !== 'www.github.com') || !owner || !repo)
      return null;
    const fullName = `${owner}/${repo}`;
    return { fullName, repoUrl: `https://github.com/${fullName}` };
  } catch {
    return null;
  }
}

export function mergeUpstreamProjects(
  pinnedExternal: readonly GitHubRepoSnapshot[],
  resumeItems: ResumeUpstreamContribution[],
): UpstreamProjectItem[] {
  const merged = new Map<string, UpstreamProjectItem>();

  for (const repo of pinnedExternal) {
    const key = repo.fullName.toLowerCase();
    merged.set(key, {
      id: toUpstreamId(key),
      name: repo.name,
      fullName: repo.fullName,
      url: repo.url,
      description:
        repo.description?.trim() || `${repo.fullName} 开源社区项目。`,
      stars: Math.max(0, repo.stars),
      forks: Math.max(0, repo.forks),
      primaryLanguage: repo.primaryLanguage ?? null,
      icon: UPSTREAM_ICON_OVERRIDES[key],
      source: 'github-pinned',
    });
  }

  for (const item of resumeItems) {
    const meta = item.prs[0]?.href
      ? parseGitHubRepoUrl(item.prs[0].href)
      : null;
    const key = (meta?.fullName ?? item.project).toLowerCase();
    const existing = merged.get(key);
    const prs = item.prs.map((pr) => ({ ...pr }));
    const desc = item.description.trim();
    // FIXED: Upgrade project showcase icons via UPSTREAM_ICON_OVERRIDES without
    // modifying /resume icon paths in resume-community.ts.
    const icon = UPSTREAM_ICON_OVERRIDES[key] ?? item.icon;
    merged.set(
      key,
      existing
        ? {
            ...existing,
            name: item.project,
            description: desc || existing.description,
            icon,
            prs,
          }
        : {
            id: toUpstreamId(key),
            name: item.project,
            fullName: meta?.fullName ?? item.project,
            url: meta?.repoUrl ?? item.prs[0]?.href ?? '',
            description: desc,
            icon,
            prs,
            source: 'resume',
          },
    );
  }

  return [...merged.values()].sort((a, b) => {
    const aHas = typeof a.stars === 'number';
    const bHas = typeof b.stars === 'number';
    if (aHas && bHas) return (b.stars ?? 0) - (a.stars ?? 0);
    return aHas === bHas ? 0 : aHas ? -1 : 1;
  });
}

export function buildStageExhibits(
  allProjects: readonly ResolvedProject[],
  pinnedExternal: readonly GitHubRepoSnapshot[],
  upstreamItems: readonly UpstreamProjectItem[],
): StageExhibitItem[] {
  const ownedByName = new Map(allProjects.map((p) => [p.name, p]));
  const pinnedByKey = new Map(
    pinnedExternal.map((r) => [r.fullName.toLowerCase(), r]),
  );
  const upstreamByKey = new Map(
    upstreamItems.map((item) => [item.fullName.toLowerCase(), item]),
  );

  const exhibits: StageExhibitItem[] = [];

  for (const spec of OWNED_STAGE_EXHIBITS) {
    const project = ownedByName.get(spec.repoName);
    if (!project) continue;

    exhibits.push({
      id: project.id,
      origin: 'owned',
      name: project.name,
      fullName: project.fullName,
      displayName: project.displayName,
      pinLabel: project.pinLabel || spec.pinLabel,
      domain: project.domain,
      tier: project.tier,
      order: spec.order,
      summary: project.summary,
      highlights: [...project.highlights],
      stars: project.stars,
      forks: project.forks,
      primaryLanguage: project.primaryLanguage,
      languages: [...project.languages],
      topics: [...project.topics],
      license: project.license,
      latestRelease: project.latestRelease,
      pushedAt: project.pushedAt,
      repoUrl: project.repoUrl,
      demoUrl: project.demoUrl,
      blogPostUrl: project.blogPostUrl,
      cover: project.cover,
      icon: project.icon,
      accentColor: project.accentColor,
      exhibitShape: project.exhibitShape,
      modelUrl: project.modelUrl ?? spec.modelUrl,
    });
  }

  for (const spec of UPSTREAM_STAGE_EXHIBITS) {
    const key = spec.fullName.toLowerCase();
    const pinned = pinnedByKey.get(key);
    const upstream = upstreamByKey.get(key);
    if (!pinned && !upstream) continue;

    const repoUrl =
      pinned?.url ?? upstream?.url ?? `https://github.com/${spec.fullName}`;
    const fullName = pinned?.fullName ?? upstream?.fullName ?? spec.fullName;
    const repoName = pinned?.name ?? fullName.split('/')[1] ?? spec.displayName;

    exhibits.push({
      id: upstream?.id ?? toUpstreamId(fullName),
      origin: 'upstream',
      name: repoName,
      fullName,
      displayName: spec.displayName,
      pinLabel: spec.pinLabel,
      domain: spec.domain,
      tier: spec.tier,
      order: spec.order,
      summary: upstream?.description.trim() || spec.fallbackSummary,
      highlights: [...spec.highlights],
      stars: Math.max(0, pinned?.stars ?? upstream?.stars ?? 0),
      forks: Math.max(0, pinned?.forks ?? upstream?.forks ?? 0),
      primaryLanguage:
        pinned?.primaryLanguage ?? upstream?.primaryLanguage ?? null,
      languages: Array.isArray(pinned?.languages) ? [...pinned.languages] : [],
      topics: Array.isArray(pinned?.topics) ? [...pinned.topics] : [],
      license: pinned?.license ?? null,
      latestRelease: pinned?.latestRelease ?? null,
      pushedAt: pinned?.pushedAt ?? '',
      repoUrl,
      demoUrl: pinned
        ? normalizeDemoUrl(undefined, pinned.homepageUrl, repoUrl)
        : null,
      blogPostUrl: null,
      cover: null,
      icon: spec.icon,
      accentColor: spec.accentColor,
      exhibitShape: spec.exhibitShape,
      modelUrl: spec.modelUrl,
      prs: upstream?.prs ? upstream.prs.map((pr) => ({ ...pr })) : undefined,
    });
  }

  return exhibits.sort((a, b) => a.order - b.order);
}
