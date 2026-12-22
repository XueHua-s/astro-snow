import { memo } from 'react';
import { PROJECT_DOMAIN_LABELS, type ResolvedProject } from '@/types/projects';
import { cn } from '@/lib/utils';
import {
  isLocalProjectIcon,
  ProjectTinyIcon,
  ProjectVisualBanner,
} from './ProjectMedia';
import { ProjectLanguageBar, ProjectMetaPills } from './ProjectMetaPills';
import { TIER_LABELS, isExternalHref, sanitizeHref } from './project-meta';

export interface ProjectBentoCardProps {
  project: ResolvedProject;
  spanClass: string;
  isSelected: boolean;
  onSelectProject: (id: string) => void;
}

const ProjectBentoCard = memo(function ProjectBentoCard({
  project,
  spanClass,
  isSelected,
  onSelectProject,
}: ProjectBentoCardProps) {
  const repoHref = sanitizeHref(project.repoUrl);
  const demoHref = sanitizeHref(project.demoUrl);
  const blogPostHref = sanitizeHref(project.blogPostUrl, {
    allowRelative: true,
  });

  const bannerShowsIcon = !project.cover && isLocalProjectIcon(project.icon);

  return (
    <article
      data-selected={isSelected ? 'true' : undefined}
      className={cn(
        'glass glass-card glass-interactive projects-bento-card flex flex-col justify-between gap-4 p-4',
        spanClass,
      )}>
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => onSelectProject(project.id)}
          aria-label={`查看 ${project.displayName} 项目详情`}
          className="group flex flex-col gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--ring))]">
          <ProjectVisualBanner
            project={project}
            className="transition-transform duration-300 group-hover:scale-[1.01] motion-reduce:group-hover:scale-100"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <ProjectTinyIcon
                src={bannerShowsIcon ? null : project.icon}
                alt=""
                accentColor={project.accentColor}
                size={bannerShowsIcon ? 'md' : 'lg'}
              />
              <h3 className="truncate text-base font-bold text-foreground transition-colors group-hover:text-[hsl(var(--glass-primary-hsl))]">
                {project.displayName}
              </h3>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-[11px] font-medium">
              {project.isStageExhibit && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--shoka-blue)/0.14)] px-2 py-0.5 text-blue">
                  <i
                    className="fa-solid fa-cube text-[9px]"
                    aria-hidden="true"
                  />
                  3D 展品
                </span>
              )}
              <span className="rounded-full bg-[hsl(var(--glass-primary-hsl)/0.14)] px-2 py-0.5 text-[hsl(var(--glass-primary-hsl))]">
                {TIER_LABELS[project.tier]}
              </span>
              <span className="glass-tint rounded-full px-2 py-0.5 text-muted-foreground">
                {PROJECT_DOMAIN_LABELS[project.domain]}
              </span>
            </div>
          </div>

          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {project.summary}
          </p>
        </button>

        {project.tier === 'hero' && project.highlights.length > 0 && (
          <ul className="flex flex-col gap-1 text-xs text-foreground/90">
            {project.highlights.slice(0, 2).map((point) => (
              <li key={point} className="flex items-start gap-1.5">
                <i
                  className="fa-solid fa-diamond mt-1 shrink-0 text-[6px] text-[hsl(var(--glass-primary-hsl))]"
                  aria-hidden="true"
                />
                <span className="line-clamp-1">{point}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3 pt-1">
        <ProjectMetaPills project={project} />
        <ProjectLanguageBar project={project} />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[hsl(var(--glass-surface-hsl)/0.1)] pt-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {repoHref && (
              <a
                href={repoHref}
                target="_blank"
                rel="noopener noreferrer"
                className="projects-cta-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium">
                <i className="fa-brands fa-github text-xs" aria-hidden="true" />
                GitHub
              </a>
            )}
            {demoHref && (
              <a
                href={demoHref}
                target="_blank"
                rel="noopener noreferrer"
                className="projects-cta-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium">
                <i
                  className="fa-solid fa-arrow-up-right-from-square text-[10px]"
                  aria-hidden="true"
                />
                Demo
              </a>
            )}
            {blogPostHref && (
              <a
                href={blogPostHref}
                {...(isExternalHref(blogPostHref)
                  ? { target: '_blank', rel: 'noopener noreferrer' }
                  : {})}
                className="projects-cta-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium">
                <i
                  className="fa-regular fa-file-lines text-[11px]"
                  aria-hidden="true"
                />
                文章
              </a>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelectProject(project.id)}
            className="inline-flex items-center gap-1 font-medium text-[hsl(var(--glass-primary-hsl))] hover:underline">
            详情
            <i
              className="fa-solid fa-angle-right text-[11px]"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </article>
  );
});

export default ProjectBentoCard;
