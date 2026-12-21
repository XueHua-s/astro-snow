import type { ResolvedProject } from '@/types/projects';
import { cn } from '@/lib/utils';
import {
  formatCompactCount,
  formatPushedMonth,
  normalizeLanguageShares,
} from './project-meta';

interface ProjectMetaPillsProps {
  project: ResolvedProject;
  showExtended?: boolean;
}

export function ProjectMetaPills({
  project,
  showExtended = false,
}: ProjectMetaPillsProps) {
  const pushedMonth = formatPushedMonth(project.pushedAt);
  const pillClass = showExtended
    ? 'glass-tint inline-flex items-center gap-1 rounded-full px-2.5 py-1'
    : 'glass-tint inline-flex items-center gap-1 rounded-full px-2 py-0.5';

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-1.5',
        showExtended ? 'text-xs' : 'text-[11px]',
      )}>
      {project.stars > 0 && (
        <span className={cn(pillClass, 'font-medium text-foreground')}>
          <i
            className="fa-solid fa-star text-[10px] text-amber-500"
            aria-hidden="true"
          />
          {formatCompactCount(project.stars)}
        </span>
      )}
      {showExtended && project.forks > 0 && (
        <span className={cn(pillClass, 'text-muted-foreground')}>
          <i className="fa-solid fa-code-fork text-[10px]" aria-hidden="true" />
          {formatCompactCount(project.forks)}
        </span>
      )}
      {project.latestRelease && (
        <span className={cn(pillClass, 'font-medium text-foreground')}>
          <i
            className="fa-solid fa-tag text-[9px] text-[hsl(var(--glass-primary-hsl))]"
            aria-hidden="true"
          />
          {project.latestRelease}
        </span>
      )}
      {project.primaryLanguage && (
        <span className={cn(pillClass, 'gap-1.5 text-foreground')}>
          <span
            className="size-1.5 rounded-full"
            style={{ backgroundColor: project.primaryLanguage.color }}
            aria-hidden="true"
          />
          {project.primaryLanguage.name}
        </span>
      )}
      {showExtended && project.license && (
        <span className={cn(pillClass, 'text-muted-foreground')}>
          <i
            className="fa-solid fa-scale-balanced text-[10px]"
            aria-hidden="true"
          />
          {project.license}
        </span>
      )}
      {pushedMonth && (
        <span className={cn(pillClass, 'text-muted-foreground')}>
          {showExtended && (
            <i className="fa-regular fa-clock text-[10px]" aria-hidden="true" />
          )}
          {showExtended ? `更新 ${pushedMonth}` : pushedMonth}
        </span>
      )}
    </div>
  );
}

interface ProjectLanguageBarProps {
  project: ResolvedProject;
  showLegend?: boolean;
}

export function ProjectLanguageBar({
  project,
  showLegend = false,
}: ProjectLanguageBarProps) {
  const slices = normalizeLanguageShares(
    project.languages,
    project.primaryLanguage,
  );
  if (slices.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      {showLegend && (
        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          语言构成
        </h3>
      )}
      <div
        className={cn(
          'flex w-full overflow-hidden rounded-full bg-[hsl(var(--glass-surface-hsl)/0.1)]',
          showLegend ? 'h-2' : 'h-1.5',
        )}
        aria-label={showLegend ? '项目语言比例' : undefined}
        aria-hidden={showLegend ? undefined : true}>
        {slices.map((slice) => (
          <span
            key={slice.name}
            style={{
              width: `${slice.percent}%`,
              backgroundColor: slice.color,
            }}
            title={showLegend ? `${slice.name} ${slice.percent}%` : undefined}
          />
        ))}
      </div>
      {showLegend && (
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {slices.map((slice) => (
            <span key={slice.name} className="inline-flex items-center gap-1.5">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: slice.color }}
                aria-hidden="true"
              />
              <span className="text-foreground">{slice.name}</span>
              <span>{slice.percent}%</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
