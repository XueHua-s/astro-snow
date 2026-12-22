import { memo } from 'react';
import type { StageScopeFilter } from '@/types/projects';
import { cn } from '@/lib/utils';
import { STAGE_SCOPES, STAGE_SCOPE_LABELS } from './inspectable';

export interface ModelsProgressState {
  loaded: number;
  total: number;
}

export interface StageOverlayControlsProps {
  activeScope: StageScopeFilter;
  scopeCounts: Record<StageScopeFilter, number>;
  hintDismissed: boolean;
  modelsProgress: ModelsProgressState | null;
  onScopeChange: (scope: StageScopeFilter) => void;
  onResetCamera: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

const StageOverlayControls = memo(function StageOverlayControls({
  activeScope,
  scopeCounts,
  hintDismissed,
  modelsProgress,
  onScopeChange,
  onResetCamera,
  onZoomIn,
  onZoomOut,
}: StageOverlayControlsProps) {
  const showProgressChip =
    Boolean(modelsProgress) && (modelsProgress?.total ?? 0) > 0;
  const isModelsComplete =
    showProgressChip &&
    (modelsProgress?.loaded ?? 0) >= (modelsProgress?.total ?? 0);

  return (
    <>
      <div
        data-pagefind-ignore
        className="pointer-events-none absolute top-3 left-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-col items-start gap-2">
        <div className="flex flex-wrap items-center gap-2 md:gap-1.5">
          {/* High-contrast elevated camera toolbar for first-glance discoverability */}
          <div
            role="group"
            aria-label="3D 视角控制"
            className="glass glass-control pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-[hsl(var(--glass-primary-hsl)/0.42)] bg-background/85 p-1 shadow-[0_6px_20px_-6px_hsl(var(--glass-primary-hsl)/0.38)] backdrop-blur-md dark:border-[hsl(var(--glass-primary-hsl)/0.48)] dark:bg-background/80 dark:shadow-[0_6px_22px_-6px_hsl(var(--glass-primary-hsl)/0.48)]">
            <button
              type="button"
              onClick={onResetCamera}
              aria-label="重置视角 (R)"
              title="重置视角 (R)"
              className="projects-stage-tool-btn inline-flex h-8 items-center gap-1.5 rounded-lg border border-[hsl(var(--glass-primary-hsl)/0.44)] bg-[hsl(var(--glass-primary-hsl)/0.14)] px-2.5 text-xs font-semibold whitespace-nowrap text-[hsl(var(--glass-primary-hsl))] shadow-sm hover:border-[hsl(var(--glass-primary-hsl)/0.72)] hover:bg-[hsl(var(--glass-primary-hsl)/0.24)] active:scale-[0.98] dark:bg-[hsl(var(--glass-primary-hsl)/0.22)] dark:hover:bg-[hsl(var(--glass-primary-hsl)/0.32)] md:h-7 md:gap-1 md:px-2 md:text-[11px]">
              <i
                className="fa-solid fa-rotate-left text-[12px] md:text-[11px]"
                aria-hidden="true"
              />
              <span className="md:hidden">重置视角</span>
              <span className="hidden md:inline">重置</span>
            </button>
            <span
              aria-hidden="true"
              className="mx-0.5 h-5 w-px shrink-0 bg-foreground/20 md:h-4"
            />
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="放大视角"
              title="放大视角"
              className="projects-stage-tool-btn flex-center size-8 rounded-lg border border-foreground/20 bg-foreground/[0.08] text-foreground shadow-sm hover:border-[hsl(var(--glass-primary-hsl)/0.55)] hover:bg-[hsl(var(--glass-primary-hsl)/0.16)] hover:text-[hsl(var(--glass-primary-hsl))] active:scale-[0.96] dark:border-foreground/25 dark:bg-foreground/[0.12] md:size-7">
              <i
                className="fa-solid fa-plus text-[15px] md:text-[13px]"
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="缩小视角"
              title="缩小视角"
              className="projects-stage-tool-btn flex-center size-8 rounded-lg border border-foreground/20 bg-foreground/[0.08] text-foreground shadow-sm hover:border-[hsl(var(--glass-primary-hsl)/0.55)] hover:bg-[hsl(var(--glass-primary-hsl)/0.16)] hover:text-[hsl(var(--glass-primary-hsl))] active:scale-[0.96] dark:border-foreground/25 dark:bg-foreground/[0.12] md:size-7">
              <i
                className="fa-solid fa-minus text-[15px] md:text-[13px]"
                aria-hidden="true"
              />
            </button>
          </div>

          <div
            role="group"
            aria-label="3D 展品来源筛选"
            className="glass glass-control pointer-events-auto inline-flex items-center gap-0.5 p-1">
            {STAGE_SCOPES.map((scope) => {
              const isActive = activeScope === scope;
              const count = scopeCounts[scope];
              return (
                <button
                  key={scope}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onScopeChange(scope)}
                  className="projects-segment-btn inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium whitespace-nowrap">
                  <span>{STAGE_SCOPE_LABELS[scope]}</span>
                  <span className="opacity-75">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          aria-hidden={hintDismissed || undefined}
          className={cn(
            'glass-tint pointer-events-none rounded-full px-3 py-1 text-[11px] font-medium text-muted-foreground transition-opacity duration-300 md:hidden',
            hintDismissed ? 'opacity-0' : 'opacity-100',
          )}>
          拖拽旋转 · ⌘/Ctrl 滚轮缩放 · 点击展品
        </div>
      </div>

      {showProgressChip && modelsProgress && (
        <div
          data-pagefind-ignore
          data-complete={isModelsComplete ? 'true' : undefined}
          role="status"
          aria-live="polite"
          className="projects-model-progress glass glass-control pointer-events-none absolute bottom-[4.5rem] left-3 z-10 inline-flex items-center gap-2 px-3 py-1 text-[11px] font-medium text-foreground">
          <i
            className={cn(
              'text-[10px] text-[hsl(var(--glass-primary-hsl))]',
              isModelsComplete
                ? 'fa-solid fa-check'
                : 'fa-solid fa-circle-notch animate-spin',
            )}
            aria-hidden="true"
          />
          <span>
            {isModelsComplete
              ? `3D 模型已就绪 ${modelsProgress.total}/${modelsProgress.total}`
              : `3D 模型加载中 ${modelsProgress.loaded}/${modelsProgress.total}`}
          </span>
        </div>
      )}
    </>
  );
});

export default StageOverlayControls;
