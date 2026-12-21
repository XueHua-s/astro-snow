import { useEffect, useRef } from 'react';
import { PROJECT_DOMAIN_LABELS, type ResolvedProject } from '@/types/projects';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { lockBodyScroll } from '@/lib/body-scroll-lock';
import { cn } from '@/lib/utils';
import { closeModal, openModal } from '@/store/ui';
import { ProjectTinyIcon, ProjectVisualBanner } from './ProjectMedia';
import { ProjectLanguageBar, ProjectMetaPills } from './ProjectMetaPills';
import { TIER_LABELS, isExternalHref, sanitizeHref } from './project-meta';

export interface ProjectInspectorProps {
  project: ResolvedProject | null;
  isBlocked: boolean;
  onClose: () => void;
}

export default function ProjectInspector({
  project,
  isBlocked,
  onClose,
}: ProjectInspectorProps) {
  const isMobile = useIsMobile();
  const isVisible = Boolean(project) && !isBlocked;
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const wasVisibleRef = useRef(false);

  useEffect(() => {
    if (isVisible && !wasVisibleRef.current) {
      const active = document.activeElement;
      openerRef.current = active instanceof HTMLElement ? active : null;
      closeButtonRef.current?.focus({ preventScroll: true });
    } else if (!isVisible && wasVisibleRef.current) {
      const opener = openerRef.current;
      openerRef.current = null;
      if (opener?.isConnected) {
        opener.focus({ preventScroll: true });
      }
    }
    wasVisibleRef.current = isVisible;
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    const handleBeforePreparation = () => {
      onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener(
      'astro:before-preparation',
      handleBeforePreparation,
    );
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener(
        'astro:before-preparation',
        handleBeforePreparation,
      );
    };
  }, [isVisible, onClose]);

  useEffect(() => {
    if (!isVisible || !isMobile) return;
    openModal();
    const release = lockBodyScroll();
    return () => {
      release();
      closeModal();
    };
  }, [isVisible, isMobile]);

  if (!project) return null;

  const repoHref = sanitizeHref(project.repoUrl);
  const demoHref = sanitizeHref(project.demoUrl);
  const blogPostHref = sanitizeHref(project.blogPostUrl, {
    allowRelative: true,
  });

  return (
    <>
      {isVisible && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="关闭项目详情遮罩"
          onClick={onClose}
          className="glass-scrim fixed inset-0 z-[29] hidden bg-black/35 md:block"
        />
      )}

      <aside
        data-pagefind-ignore
        role="dialog"
        aria-label={`${project.displayName} 项目详情`}
        aria-modal={isMobile && isVisible ? true : undefined}
        aria-hidden={!isVisible || undefined}
        inert={!isVisible}
        className={cn(
          'glass glass-overlay fixed top-24 right-[4.75rem] bottom-6 z-30 flex w-[392px] max-w-[calc(100vw-6rem)] flex-col overflow-hidden transition-opacity duration-200 md:inset-x-3 md:top-auto md:right-3 md:bottom-3 md:max-h-[80svh] md:w-auto md:max-w-none',
          isVisible
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0',
        )}>
        <div className="flex items-start justify-between gap-3 border-b border-[hsl(var(--glass-surface-hsl)/0.12)] px-5 py-4 md:px-4 md:py-3.5">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
              <span className="rounded-full bg-[hsl(var(--glass-primary-hsl)/0.14)] px-2 py-0.5 text-[hsl(var(--glass-primary-hsl))]">
                {TIER_LABELS[project.tier]}
              </span>
              <span className="glass-tint rounded-full px-2 py-0.5 text-muted-foreground">
                {PROJECT_DOMAIN_LABELS[project.domain]}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <ProjectTinyIcon
                key={`icon-${project.id}`}
                src={project.icon}
                alt=""
                accentColor={project.accentColor}
              />
              <h2 className="truncate text-lg font-bold text-foreground">
                {project.displayName}
              </h2>
            </div>
            <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
              {project.fullName}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="关闭项目详情"
            className="material-action flex-center size-8 shrink-0 rounded-full text-sm">
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <div className="projects-inspector-scroll flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4 md:px-4">
          <ProjectVisualBanner
            key={`banner-${project.id}`}
            project={project}
            compact
          />

          <ProjectMetaPills project={project} showExtended />

          <p className="text-sm leading-relaxed text-foreground">
            {project.summary}
          </p>

          {project.highlights.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                项目亮点
              </h3>
              <ul className="flex flex-col gap-1.5 text-sm text-foreground">
                {project.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <i
                      className="fa-solid fa-diamond mt-1.5 text-[7px] text-[hsl(var(--glass-primary-hsl))]"
                      aria-hidden="true"
                    />
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ProjectLanguageBar project={project} showLegend />

          {project.topics.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {project.topics.slice(0, 6).map((topic) => (
                <span
                  key={topic}
                  className="glass-tint rounded-full px-2 py-0.5 text-[11px] text-muted-foreground">
                  #{topic}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[hsl(var(--glass-surface-hsl)/0.12)] px-5 py-3.5 md:px-4">
          {repoHref && (
            <a
              href={repoHref}
              target="_blank"
              rel="noopener noreferrer"
              className="projects-cta-primary inline-flex shrink-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold">
              <i className="fa-brands fa-github text-sm" aria-hidden="true" />
              GitHub 仓库
            </a>
          )}
          {demoHref && (
            <a
              href={demoHref}
              target="_blank"
              rel="noopener noreferrer"
              className="projects-cta-secondary inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium">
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
              className="projects-cta-secondary inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium">
              <i
                className="fa-regular fa-file-lines text-xs"
                aria-hidden="true"
              />
              阅读项目文章
            </a>
          )}
        </div>
      </aside>
    </>
  );
}
