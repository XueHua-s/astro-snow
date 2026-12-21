import { PROJECT_DOMAIN_LABELS, type ProjectDomain } from '@/types/projects';
import { PROJECT_DOMAINS, formatCompactCount } from './project-meta';

export type StageFallbackReason =
  | 'reduced-motion'
  | 'no-webgl'
  | 'error'
  | 'unavailable'
  | null;

export interface StageHudHeaderProps {
  totalRepos: number;
  totalStars: number;
  activeDomain: ProjectDomain | 'all';
  domainCounts: Record<ProjectDomain | 'all', number>;
  onDomainChange: (domain: ProjectDomain | 'all') => void;
  viewMode: '3d' | 'lite';
  canUse3D: boolean;
  fallbackReason?: StageFallbackReason;
  onToggleViewMode: () => void;
  onResetCamera: () => void;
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

export default function StageHudHeader({
  totalRepos,
  totalStars,
  activeDomain,
  domainCounts,
  onDomainChange,
  viewMode,
  canUse3D,
  fallbackReason = null,
  onToggleViewMode,
  onResetCamera,
}: StageHudHeaderProps) {
  const isLiteMode = viewMode === 'lite';
  const fallbackHint = isLiteMode ? getFallbackHint(fallbackReason) : null;

  return (
    <header
      data-pagefind-ignore
      className="glass glass-panel flex flex-col gap-3 px-5 py-4 md:px-4 md:py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 md:gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="flex-center size-8 shrink-0 rounded-lg bg-[hsl(var(--glass-primary-hsl)/0.14)] text-[hsl(var(--glass-primary-hsl))]"
              aria-hidden="true">
              <i className="fa-solid fa-cubes text-sm" />
            </span>
            <h1 className="text-lg font-bold tracking-wide text-foreground md:text-base">
              开源工坊 · 3D 项目展台
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="glass-tint inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium text-foreground">
              <i
                className="fa-solid fa-layer-group text-[11px] text-[hsl(var(--glass-primary-hsl))]"
                aria-hidden="true"
              />
              {totalRepos} 展品
            </span>
            {totalStars > 0 && (
              <span className="glass-tint inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium text-foreground">
                <i
                  className="fa-solid fa-star text-[11px] text-amber-500"
                  aria-hidden="true"
                />
                {formatCompactCount(totalStars)}
              </span>
            )}
            {fallbackHint && (
              <span className="text-muted-foreground inline-flex items-center gap-1 px-1.5 text-xs md:hidden">
                <i
                  className="fa-solid fa-circle-info text-[11px]"
                  aria-hidden="true"
                />
                {fallbackHint}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {viewMode === '3d' && (
            <button
              type="button"
              onClick={onResetCamera}
              className="projects-chip px-3 py-1.5 text-xs font-medium"
              aria-label="重置 3D 视角">
              <i
                className="fa-solid fa-rotate-left text-[11px]"
                aria-hidden="true"
              />
              <span className="xs:hidden">重置视角</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleViewMode}
            disabled={!canUse3D && isLiteMode}
            aria-pressed={isLiteMode}
            aria-label={
              isLiteMode ? '切换为 3D 展台视图' : '切换为 2D 轻量视图'
            }
            title={
              !canUse3D && isLiteMode
                ? (fallbackHint ?? '当前展示 2D 轻量视图')
                : isLiteMode
                  ? '切换至交互式 3D 晶体展台'
                  : '切换至低开销 2D 轻量视图'
            }
            className="projects-chip px-3 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-65">
            <i
              className={
                isLiteMode
                  ? 'fa-solid fa-cube text-[11px]'
                  : 'fa-solid fa-table-cells-large text-[11px]'
              }
              aria-hidden="true"
            />
            <span>
              {isLiteMode
                ? canUse3D
                  ? '3D 展台'
                  : '2D 轻量视图'
                : '2D 轻量视图'}
            </span>
          </button>
        </div>
      </div>

      <div
        role="group"
        aria-label="按技术领域筛选项目"
        className="projects-scroll-strip flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {PROJECT_DOMAINS.map((domain) => {
          const isActive = activeDomain === domain;
          const count = domainCounts[domain];
          return (
            <button
              key={domain}
              type="button"
              aria-pressed={isActive}
              onClick={() => onDomainChange(domain)}
              className="projects-chip shrink-0 px-3 py-1 text-xs font-medium">
              <span>{PROJECT_DOMAIN_LABELS[domain]}</span>
              {count > 0 && <span className="opacity-75">{count}</span>}
            </button>
          );
        })}
      </div>
    </header>
  );
}
