import dayjs from 'dayjs';
import type {
  ProjectDomain,
  ProjectLanguage,
  ProjectTier,
  ResolvedProject,
} from '@/types/projects';

export const PROJECT_DOMAINS: readonly (ProjectDomain | 'all')[] = [
  'all',
  'wasm-perf',
  'ai-agent',
  'acg-web',
  'systems',
  'tooling',
] as const;

export const TIER_LABELS: Record<ProjectTier, string> = {
  hero: '核心项目',
  showcase: '精选展品',
  experiment: '实验工坊',
};

const SAFE_COLOR_RE =
  /^(?:#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})|hsla?\([^)]+\)|rgba?\([^)]+\))$/i;

export function sanitizeAccentColor(color?: string | null): string {
  const trimmed = color?.trim();
  if (trimmed && SAFE_COLOR_RE.test(trimmed)) return trimmed;
  return '#e9536a';
}

export function formatCompactCount(count: number): string {
  if (!Number.isFinite(count) || count < 0) return '0';
  if (count >= 1000) {
    const k = count / 1000;
    return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(Math.round(count));
}

export function formatPushedMonth(iso?: string | null): string | null {
  if (!iso?.trim()) return null;
  const parsed = dayjs(iso);
  return parsed.isValid() ? parsed.format('YYYY-MM') : null;
}

export function formatSyncTimeLabel(iso?: string | null): string | null {
  if (!iso?.trim()) return null;
  const parsed = dayjs(iso);
  return parsed.isValid() ? parsed.format('MM-DD HH:mm') : null;
}

export function sanitizeHref(
  url?: string | null,
  options?: { allowRelative?: boolean },
): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  if (
    options?.allowRelative &&
    trimmed.startsWith('/') &&
    !trimmed.startsWith('//')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

export function isExternalHref(href: string): boolean {
  return href.startsWith('http://') || href.startsWith('https://');
}

export function sanitizePrLinks(
  prs?: ReadonlyArray<{ label: string; href: string }>,
): Array<{ label: string; href: string }> {
  if (!prs?.length) return [];
  return prs.flatMap((pr) => {
    const href = sanitizeHref(pr.href);
    return href ? [{ label: pr.label, href }] : [];
  });
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function isStageResetKey(e: KeyboardEvent): boolean {
  return (
    (e.key === 'r' || e.key === 'R') &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !isEditableTarget(e.target)
  );
}

export interface NormalizedLanguageSlice {
  name: string;
  color: string;
  percent: number;
}

export function normalizeLanguageShares(
  languages: ProjectLanguage[],
  fallback?: Pick<ProjectLanguage, 'name' | 'color'> | null,
): NormalizedLanguageSlice[] {
  const valid = languages
    .filter(
      (item) =>
        item.name.trim() && Number.isFinite(item.share) && item.share > 0,
    )
    .sort((a, b) => b.share - a.share);

  if (valid.length === 0) {
    if (!fallback?.name.trim()) return [];
    return [
      {
        name: fallback.name,
        color: sanitizeAccentColor(fallback.color),
        percent: 100,
      },
    ];
  }

  const total = valid.reduce((sum, item) => sum + item.share, 0);
  if (total <= 0) return [];

  const top = valid.slice(0, 5);
  const restShare = valid.slice(5).reduce((sum, item) => sum + item.share, 0);
  const slices: NormalizedLanguageSlice[] = top.map((item) => ({
    name: item.name,
    color: sanitizeAccentColor(item.color),
    percent: Math.max(1, Math.round((item.share / total) * 100)),
  }));

  if (restShare > 0) {
    const restPercent = Math.max(1, Math.round((restShare / total) * 100));
    slices.push({
      name: '其他',
      color: '#94a3b8',
      percent: restPercent,
    });
  }

  return slices;
}

export function filterProjectsByDomain(
  projects: ResolvedProject[],
  domain: ProjectDomain | 'all',
): ResolvedProject[] {
  return domain === 'all'
    ? projects
    : projects.filter((item) => item.domain === domain);
}

export function computeDomainCounts(
  projects: ResolvedProject[],
): Record<ProjectDomain | 'all', number> {
  const counts: Record<ProjectDomain | 'all', number> = {
    all: projects.length,
    'wasm-perf': 0,
    'ai-agent': 0,
    'acg-web': 0,
    systems: 0,
    tooling: 0,
  };
  for (const project of projects) {
    counts[project.domain] += 1;
  }
  return counts;
}
