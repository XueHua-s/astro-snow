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

export default function StageOverlayControls({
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
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="3D 视角控制"
            className="glass glass-control pointer-events-auto inline-flex items-center gap-0.5 p-1">
            <button
              type="button"
              onClick={onResetCamera}
              aria-label="重置 3D 视角"
              title="重置视角 (R)"
              className="projects-stage-tool-btn flex-center size-7 rounded-lg">
              <i
                className="fa-solid fa-rotate-left text-[11px]"
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="放大 3D 视角"
              title="放大视角"
              className="projects-stage-tool-btn flex-center size-7 rounded-lg">
              <i className="fa-solid fa-plus text-[11px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="缩小 3D 视角"
              title="缩小视角"
              className="projects-stage-tool-btn flex-center size-7 rounded-lg">
              <i className="fa-solid fa-minus text-[11px]" aria-hidden="true" />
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
}
