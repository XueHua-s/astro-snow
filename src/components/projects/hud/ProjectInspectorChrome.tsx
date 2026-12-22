import type { RefObject } from 'react';
import { PROJECT_DOMAIN_LABELS } from '@/types/projects';
import { ProjectTinyIcon } from './ProjectMedia';
import type { InspectableItem } from './inspectable';
import { TIER_LABELS, isExternalHref, sanitizeHref } from './project-meta';

export interface StageStepControls {
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}

interface ProjectInspectorHeaderProps {
  item: InspectableItem;
  stageStep: StageStepControls | null;
  closeButtonRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}

export function ProjectInspectorHeader({
  item,
  stageStep,
  closeButtonRef,
  onClose,
}: ProjectInspectorHeaderProps) {
  const isUpstream = item.origin === 'upstream';

  return (
    <div className="flex shrink-0 items-start justify-between gap-2.5 border-b border-[hsl(var(--glass-surface-hsl)/0.12)] px-5 py-3.5 md:px-4">
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
          {isUpstream ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--shoka-blue)/0.16)] px-2 py-0.5 text-blue">
              <i
                className="fa-solid fa-code-pull-request text-[9px]"
                aria-hidden="true"
              />
              上游 PR 贡献
            </span>
          ) : (
            <span className="rounded-full bg-[hsl(var(--glass-primary-hsl)/0.14)] px-2 py-0.5 text-[hsl(var(--glass-primary-hsl))]">
              {TIER_LABELS[item.tier]}
            </span>
          )}
          <span className="glass-tint rounded-full px-2 py-0.5 text-muted-foreground">
            {item.domain ? PROJECT_DOMAIN_LABELS[item.domain] : '开源生态协作'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <ProjectTinyIcon
            src={item.icon}
            alt=""
            accentColor={item.accentColor}
            size="md"
          />
          <h2 className="truncate text-base font-bold text-foreground">
            {item.displayName}
          </h2>
        </div>
        <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
          {item.fullName}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {stageStep && stageStep.total > 1 && (
          <div className="glass-tint mr-0.5 inline-flex items-center gap-0.5 rounded-full px-1 py-0.5">
            <button
              type="button"
              onClick={stageStep.onPrev}
              aria-label="上一个 3D 展品"
              title="上一个展品 (←)"
              className="flex-center size-6 rounded-full text-xs text-foreground transition-colors hover:bg-[hsl(var(--glass-surface-hsl)/0.12)]">
              <i className="fa-solid fa-chevron-left text-[10px]" aria-hidden />
            </button>
            <span className="min-w-[2.25rem] text-center font-mono text-[11px] font-medium text-muted-foreground">
              {stageStep.index + 1}/{stageStep.total}
            </span>
            <button
              type="button"
              onClick={stageStep.onNext}
              aria-label="下一个 3D 展品"
              title="下一个展品 (→)"
              className="flex-center size-6 rounded-full text-xs text-foreground transition-colors hover:bg-[hsl(var(--glass-surface-hsl)/0.12)]">
              <i
                className="fa-solid fa-chevron-right text-[10px]"
                aria-hidden
              />
            </button>
          </div>
        )}

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="关闭项目详情"
          className="material-action flex-center size-8 shrink-0 rounded-full text-sm">
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

interface ProjectInspectorFooterProps {
  item: InspectableItem;
  showJumpToStage: boolean;
  onJumpToStage?: (id: string) => void;
}

export function ProjectInspectorFooter({
  item,
  showJumpToStage,
  onJumpToStage,
}: ProjectInspectorFooterProps) {
  const isUpstream = item.origin === 'upstream';
  const repoHref = sanitizeHref(item.repoUrl);
  const demoHref = sanitizeHref(item.demoUrl);
  const blogPostHref = sanitizeHref(item.blogPostUrl, { allowRelative: true });
  const singlePrHref =
    isUpstream && item.prs?.length === 1
      ? sanitizeHref(item.prs[0].href)
      : null;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-[hsl(var(--glass-surface-hsl)/0.12)] px-5 py-3 md:px-4">
      {repoHref && (
        <a
          href={repoHref}
          target="_blank"
          rel="noopener noreferrer"
          className="projects-cta-primary inline-flex shrink-0 flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap">
          <i className="fa-brands fa-github text-sm" aria-hidden="true" />
          {isUpstream ? 'GitHub 上游仓库' : 'GitHub 仓库'}
        </a>
      )}
      {singlePrHref && item.prs?.[0] && (
        <a
          href={singlePrHref}
          target="_blank"
          rel="noopener noreferrer"
          className="projects-cta-secondary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap">
          <i
            className="fa-solid fa-code-pull-request text-[11px]"
            aria-hidden="true"
          />
          查看 {item.prs[0].label}
        </a>
      )}
      {showJumpToStage && onJumpToStage && (
        <button
          type="button"
          onClick={() => onJumpToStage(item.id)}
          className="projects-cta-secondary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap">
          <i className="fa-solid fa-cube text-[11px]" aria-hidden="true" />在 3D
          展台查看
        </button>
      )}
      {demoHref && (
        <a
          href={demoHref}
          target="_blank"
          rel="noopener noreferrer"
          className="projects-cta-secondary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap">
          <i
            className="fa-solid fa-arrow-up-right-from-square text-[11px]"
            aria-hidden="true"
          />
          在线 Demo
        </a>
      )}
      {blogPostHref && (
        <a
          href={blogPostHref}
          {...(isExternalHref(blogPostHref)
            ? { target: '_blank', rel: 'noopener noreferrer' }
            : {})}
          className="projects-cta-secondary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap">
          <i className="fa-regular fa-file-lines text-xs" aria-hidden="true" />
          阅读项目文章
        </a>
      )}
    </div>
  );
}
