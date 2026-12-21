import type { ResolvedProject } from '@/types/projects';
import { ProjectTinyIcon } from './ProjectMedia';

export interface StageDockProps {
  projects: ResolvedProject[];
  selectedProjectId: string | null;
  onSelectProject: (id: string | null) => void;
}

export default function StageDock({
  projects,
  selectedProjectId,
  onSelectProject,
}: StageDockProps) {
  if (projects.length === 0) return null;

  return (
    <div
      data-pagefind-ignore
      className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-16 md:justify-start md:pr-[4.5rem] md:pl-3">
      <nav
        aria-label="展台项目快速跳转"
        className="glass glass-panel pointer-events-auto max-w-full px-2 py-1.5">
        <div className="projects-scroll-strip flex items-center gap-1 overflow-x-auto">
          {selectedProjectId && (
            <button
              type="button"
              onClick={() => onSelectProject(null)}
              aria-label="返回展台总览"
              className="projects-dock-item shrink-0 px-2.5 py-1.5 text-xs font-medium">
              <i
                className="fa-solid fa-compass text-[11px]"
                aria-hidden="true"
              />
              <span>总览</span>
            </button>
          )}

          {projects.map((project) => {
            const isSelected = project.id === selectedProjectId;
            return (
              <button
                key={project.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectProject(isSelected ? null : project.id)}
                className="projects-dock-item shrink-0 px-3 py-1.5 text-xs font-medium">
                <ProjectTinyIcon
                  src={project.icon}
                  alt=""
                  accentColor={project.accentColor}
                />
                <span>{project.displayName}</span>
                {project.tier === 'hero' && (
                  <span
                    className="inline-block size-1.5 rounded-full bg-current opacity-65"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
