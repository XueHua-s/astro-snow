import { memo, useRef } from 'react';
import {
  PROJECT_DOMAIN_LABELS,
  type ProjectDomain,
  type ResolvedProject,
} from '@/types/projects';
import ProjectBentoCard from './ProjectBentoCard';
import { ProjectTinyIcon } from './ProjectMedia';
import {
  PROJECT_DOMAINS,
  formatCompactCount,
  sanitizeHref,
} from './project-meta';
import { useScrollFade } from './useScrollFade';

export interface ProjectsLiteGridProps {
  projects: ResolvedProject[];
  experiments: ResolvedProject[];
  totalStars: number;
  activeDomain: ProjectDomain | 'all';
  domainCounts: Record<ProjectDomain | 'all', number>;
  selectedProjectId: string | null;
  onDomainChange: (domain: ProjectDomain | 'all') => void;
  onSelectProject: (id: string) => void;
  onResetDomain: () => void;
}

function getBentoSpanClass(project: ResolvedProject, index: number): string {
  if (project.tier === 'hero' && index < 2) {
    return 'projects-bento-hero';
  }
  return 'projects-bento-standard';
}

const ProjectsLiteGrid = memo(function ProjectsLiteGrid({
  projects,
  experiments,
  totalStars,
  activeDomain,
  domainCounts,
  selectedProjectId,
  onDomainChange,
  onSelectProject,
  onResetDomain,
}: ProjectsLiteGridProps) {
  const filterStripRef = useRef<HTMLDivElement | null>(null);
  const filterFade = useScrollFade(filterStripRef, activeDomain);

  return (
    <section
      aria-labelledby="projects-catalog-heading"
      className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 px-1">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="projects-catalog-heading"
              className="text-xl font-bold text-foreground md:text-lg">
              个人作品全览
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              收录个人全部开源项目与实验作品，Star 与版本同步自 GitHub
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
            {totalStars > 0 && (
              <span className="glass-tint inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-foreground">
                <i
                  className="fa-solid fa-star text-[10px] text-amber-500"
                  aria-hidden="true"
                />
                {formatCompactCount(totalStars)}
              </span>
            )}
            <span>
              当前展示 {projects.length} 项
              {activeDomain !== 'all'
                ? ` · ${PROJECT_DOMAIN_LABELS[activeDomain]}`
                : ''}
            </span>
          </div>
        </div>

        <div
          ref={filterStripRef}
          role="group"
          aria-label="按技术领域筛选项目"
          data-fade-left={filterFade.canScrollLeft ? 'true' : undefined}
          data-fade-right={filterFade.canScrollRight ? 'true' : undefined}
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
      </div>

      {projects.length === 0 ? (
        <div className="glass glass-panel flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <i
            className="fa-solid fa-cubes text-2xl text-[hsl(var(--glass-primary-hsl))]"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-foreground">
            {activeDomain === 'all'
              ? '开源项目数据正在准备中'
              : `「${PROJECT_DOMAIN_LABELS[activeDomain]}」领域暂无作品`}
          </p>
          {activeDomain !== 'all' && (
            <button
              type="button"
              onClick={onResetDomain}
              className="projects-cta-primary rounded-xl px-4 py-1.5 text-xs font-semibold">
              查看全部作品
            </button>
          )}
        </div>
      ) : (
        <div className="projects-grid-bento gap-5">
          {projects.map((project, index) => (
            <ProjectBentoCard
              key={project.id}
              project={project}
              spanClass={getBentoSpanClass(project, index)}
              isSelected={project.id === selectedProjectId}
              onSelectProject={onSelectProject}
            />
          ))}
        </div>
      )}

      {experiments.length > 0 && (
        <details className="glass glass-panel group px-5 py-4 md:px-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
            <span className="inline-flex items-center gap-2">
              <i
                className="fa-solid fa-flask text-xs text-[hsl(var(--glass-primary-hsl))]"
                aria-hidden="true"
              />
              实验工坊与归档项目（{experiments.length}）
            </span>
            <i
              className="fa-solid fa-chevron-down text-xs text-muted-foreground transition-transform duration-200 group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>

          <div className="projects-grid-three mt-4 gap-3">
            {experiments.map((item) => {
              const href = sanitizeHref(item.repoUrl);
              return (
                <div
                  key={item.id}
                  className="glass glass-card flex flex-col justify-between gap-2 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectProject(item.id)}
                      className="flex min-w-0 items-center gap-2 text-left text-sm font-semibold text-foreground hover:text-[hsl(var(--glass-primary-hsl))]">
                      <ProjectTinyIcon
                        src={item.icon}
                        alt=""
                        accentColor={item.accentColor}
                        size="sm"
                      />
                      <span className="truncate">{item.displayName}</span>
                    </button>
                    {item.stars > 0 && (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        ★ {formatCompactCount(item.stars)}
                      </span>
                    )}
                  </div>
                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {item.summary}
                  </p>
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[hsl(var(--glass-primary-hsl))] hover:underline">
                      <i className="fa-brands fa-github" aria-hidden="true" />
                      {item.fullName}
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </details>
      )}
    </section>
  );
});

export default ProjectsLiteGrid;
