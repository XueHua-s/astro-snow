import { memo } from 'react';
import type { LiveStarsSource } from '@/types/projects';
import { cn } from '@/lib/utils';
import { formatCompactCount, formatSyncTimeLabel } from './project-meta';

export type StageFallbackReason =
  | 'reduced-motion'
  | 'no-webgl'
  | 'error'
  | 'unavailable'
  | null;

export interface StageHudHeaderProps {
  stageExhibitCount: number;
  totalStars: number;
  starsSource: LiveStarsSource;
  starsSyncedAt?: string | null;
  viewMode: '3d' | 'lite';
  canUse3D: boolean;
  fallbackReason?: StageFallbackReason;
  onSelectViewMode: (mode: '3d' | 'lite') => void;
}

function getFallbackHint(reason: StageFallbackReason): string | null {
  switch (reason) {
    case 'reduced-motion':
      return '已遵循减弱动态偏好';
    case 'no-webgl':
      return '当前环境不支持 WebGL';
    case 'error':
      return '3D 展台已切换至轻量视图';
    default:
      return null;
  }
}

function getSyncMeta(
  source: LiveStarsSource,
  syncedAt?: string | null,
): { dotClass: string; tooltip: string } {
  const timeLabel = formatSyncTimeLabel(syncedAt);
  if (source === 'live') {
    return {
      dotClass: 'bg-emerald-500',
      tooltip: timeLabel
        ? `GitHub 实时同步（${timeLabel}）`
        : 'GitHub 实时同步',
    };
  }
  if (source === 'cache') {
    return {
      dotClass: 'bg-emerald-500/80',
      tooltip: timeLabel
        ? `GitHub 同步缓存（${timeLabel}）`
        : 'GitHub 同步缓存',
    };
  }
  return {
    dotClass: 'bg-foreground/30',
    tooltip: timeLabel ? `构建期快照数据（${timeLabel}）` : '构建期快照数据',
  };
}

const StageHudHeader = memo(function StageHudHeader({
  stageExhibitCount,
  totalStars,
  starsSource,
  starsSyncedAt,
  viewMode,
  canUse3D,
  fallbackReason = null,
  onSelectViewMode,
}: StageHudHeaderProps) {
  const isLiteMode = viewMode === 'lite';
  const fallbackHint = isLiteMode ? getFallbackHint(fallbackReason) : null;
  const syncMeta = getSyncMeta(starsSource, starsSyncedAt);

  return (
    <header
      data-pagefind-ignore
      className="glass glass-panel projects-hud-header flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 md:gap-2.5 md:px-3.5 md:py-2.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2.5 md:gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex-center size-7 shrink-0 rounded-lg bg-[hsl(var(--glass-primary-hsl)/0.14)] text-[hsl(var(--glass-primary-hsl))]"
            aria-hidden="true">
            <i className="fa-solid fa-cubes text-xs" />
          </span>
          <h1 className="truncate text-base font-bold tracking-wide text-foreground md:text-sm">
            开源工坊 · 3D 项目展台
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="glass-tint inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium text-foreground">
            <i
              className="fa-solid fa-layer-group text-[10px] text-[hsl(var(--glass-primary-hsl))]"
              aria-hidden="true"
            />
            {stageExhibitCount} 件 3D 展品
          </span>

          {totalStars > 0 && (
            <span
              title={syncMeta.tooltip}
              data-stars-source={starsSource}
              className="glass-tint inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium text-foreground">
              <i
                className="fa-solid fa-star text-[10px] text-amber-500"
                aria-hidden="true"
              />
              <span>{formatCompactCount(totalStars)}</span>
              <span
                className={cn(
                  'inline-block size-1.5 shrink-0 rounded-full',
                  syncMeta.dotClass,
                )}
                aria-hidden="true"
              />
              <span className="sr-only">{syncMeta.tooltip}</span>
            </span>
          )}

          {fallbackHint && (
            <span className="inline-flex items-center gap-1 px-1 text-xs text-muted-foreground md:hidden">
              <i
                className="fa-solid fa-circle-info text-[11px]"
                aria-hidden="true"
              />
              {fallbackHint}
            </span>
          )}
        </div>
      </div>

      <div
        role="group"
        aria-label="视图模式切换"
        className="projects-segmented-control glass-tint inline-flex shrink-0 items-center gap-0.5 rounded-full p-0.5">
        <button
          type="button"
          disabled={!canUse3D}
          aria-pressed={viewMode === '3d'}
          aria-label="切换为 3D 展台视图"
          title={
            canUse3D
              ? '切换至交互式 3D 晶体展台'
              : (fallbackHint ?? '当前环境不支持 3D 展台')
          }
          onClick={() => onSelectViewMode('3d')}
          className="projects-segment-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50">
          <i className="fa-solid fa-cube text-[11px]" aria-hidden="true" />
          <span>3D 展台</span>
        </button>

        <button
          type="button"
          aria-pressed={isLiteMode}
          aria-label="切换为 2D 视图"
          title="切换至低开销 2D 轻量视图"
          onClick={() => onSelectViewMode('lite')}
          className="projects-segment-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap">
          <i
            className="fa-solid fa-table-cells-large text-[11px]"
            aria-hidden="true"
          />
          <span>2D 视图</span>
        </button>
      </div>
    </header>
  );
});

export default StageHudHeader;
