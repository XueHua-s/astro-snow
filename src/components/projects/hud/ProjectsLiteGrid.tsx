import {
  PROJECT_DOMAIN_LABELS,
  type ProjectDomain,
  type ResolvedProject,
} from '@/types/projects';
import ProjectBentoCard from './ProjectBentoCard';
import { formatCompactCount, sanitizeHref } from './project-meta';

export interface ProjectsLiteGridProps {
  projects: ResolvedProject[];
  experiments: ResolvedProject[];
  activeDomain: ProjectDomain | 'all';
  selectedProjectId: string | null;
  onSelectProject: (id: string) => void;
  onResetDomain: () => void;
}

function getBentoSpanClass(project: ResolvedProject, index: number): string {
  if (project.tier === 'hero' && index < 2) {
    return 'col-span-3 tablet:col-span-1';
  }
  return 'col-span-2 tablet:col-span-1';
}

export default function ProjectsLiteGrid({
  projects,
  experiments,
  activeDomain,
  selectedProjectId,
  onSelectProject,
  onResetDomain,
}: ProjectsLiteGridProps) {
  return (
    <section
      aria-labelledby="projects-catalog-heading"
      className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <h2
            id="projects-catalog-heading"
            className="text-xl font-bold text-foreground md:text-lg">
            精选开源展品
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            点击任意卡片打开详细面板，查看技术栈构成、版本发布与关联博文
          </p>
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          当前展示 {projects.length} 项
          {activeDomain !== 'all'
            ? ` · ${PROJECT_DOMAIN_LABELS[activeDomain]}`
            : ''}
        </span>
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
              : `「${PROJECT_DOMAIN_LABELS[activeDomain]}」领域暂无展品`}
          </p>
          {activeDomain !== 'all' && (
            <button
              type="button"
              onClick={onResetDomain}
              className="projects-cta-primary rounded-xl px-4 py-1.5 text-xs font-semibold">
              查看全部展品
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-6 gap-5 tablet:grid-cols-2 md:grid-cols-1">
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

          <div className="mt-4 grid grid-cols-3 gap-3 tablet:grid-cols-2 md:grid-cols-1">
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
                      className="truncate text-left text-sm font-semibold text-foreground hover:text-[hsl(var(--glass-primary-hsl))]">
                      {item.displayName}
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
}
