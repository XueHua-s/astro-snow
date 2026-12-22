import type { UpstreamProjectItem } from '@/types/projects';
import { ProjectTinyIcon } from './ProjectMedia';
import { formatCompactCount, sanitizeHref } from './project-meta';

export interface UpstreamStripProps {
  items: UpstreamProjectItem[];
  stageUpstreamIds: ReadonlySet<string>;
  selectedId: string | null;
  canJumpToStage: boolean;
  onInspectUpstream: (id: string) => void;
  onJumpToStage?: (id: string) => void;
}

function getRoleBadge(item: UpstreamProjectItem): string {
  if (item.prs && item.prs.length > 0) return '上游 PR 贡献';
  return item.source === 'github-pinned' ? '生态协作' : '开源贡献';
}

export default function UpstreamStrip({
  items,
  stageUpstreamIds,
  selectedId,
  canJumpToStage,
  onInspectUpstream,
  onJumpToStage,
}: UpstreamStripProps) {
  if (items.length === 0) return null;

  return (
    <section
      aria-labelledby="projects-upstream-heading"
      className="glass glass-panel flex flex-col gap-4 px-5 py-5 md:px-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="flex-center size-7 rounded-lg bg-[hsl(var(--shoka-blue)/0.16)] text-blue"
            aria-hidden="true">
            <i className="fa-solid fa-code-pull-request text-xs" />
          </span>
          <div>
            <h2
              id="projects-upstream-heading"
              className="text-base font-bold text-foreground">
              开源社区贡献
            </h2>
            <p className="text-xs text-muted-foreground">
              参与维护与提交 PR 的上游开源项目，点击可查看贡献详情
            </p>
          </div>
        </div>
        <span className="glass-tint rounded-full px-2.5 py-1 text-xs font-medium text-muted-foreground">
          {items.length} 个项目
        </span>
      </div>

      <div className="projects-grid-three gap-4">
        {items.map((item) => {
          const repoHref = sanitizeHref(item.url);
          const isStageItem = stageUpstreamIds.has(item.id);
          const isSelected = selectedId === item.id;
          const safePrs = (item.prs ?? [])
            .map((pr) => ({
              label: pr.label,
              href: sanitizeHref(pr.href),
            }))
            .filter((pr): pr is { label: string; href: string } =>
              Boolean(pr.href),
            );

          return (
            <article
              key={item.id}
              data-selected={isSelected ? 'true' : undefined}
              className="glass glass-card glass-interactive projects-bento-card flex flex-col justify-between gap-3 p-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectUpstream(item.id)}
                    aria-label={`查看 ${item.name} 开源贡献详情`}
                    className="group flex min-w-0 flex-1 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--ring))]">
                    <ProjectTinyIcon
                      src={item.icon}
                      alt=""
                      accentColor={item.primaryLanguage?.color ?? '#38a3db'}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-foreground transition-colors group-hover:text-[hsl(var(--glass-primary-hsl))]">
                        {item.name}
                      </h3>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        {item.fullName}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {isStageItem && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--shoka-blue)/0.14)] px-2 py-0.5 text-[10px] font-medium text-blue">
                        <i
                          className="fa-solid fa-cube text-[9px]"
                          aria-hidden="true"
                        />
                        3D 展品
                      </span>
                    )}
                    <span className="glass-tint rounded-full px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {getRoleBadge(item)}
                    </span>
                  </div>
                </div>

                {item.description && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[hsl(var(--glass-surface-hsl)/0.1)] pt-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  {typeof item.stars === 'number' && item.stars > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-foreground">
                      <i
                        className="fa-solid fa-star text-[10px] text-amber-500"
                        aria-hidden="true"
                      />
                      {formatCompactCount(item.stars)}
                    </span>
                  )}
                  {item.primaryLanguage && (
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <span
                        className="size-1.5 rounded-full"
                        style={{ backgroundColor: item.primaryLanguage.color }}
                        aria-hidden="true"
                      />
                      {item.primaryLanguage.name}
                    </span>
                  )}
                  {safePrs.map((pr) => (
                    <a
                      key={pr.href}
                      href={pr.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-[hsl(var(--glass-primary-hsl)/0.12)] px-2 py-0.5 font-medium text-[hsl(var(--glass-primary-hsl))] hover:underline">
                      {pr.label}
                    </a>
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  {isStageItem && canJumpToStage && onJumpToStage && (
                    <button
                      type="button"
                      onClick={() => onJumpToStage(item.id)}
                      className="inline-flex items-center gap-1 font-medium text-blue hover:underline">
                      <i
                        className="fa-solid fa-cube text-[10px]"
                        aria-hidden="true"
                      />
                      3D 展台
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onInspectUpstream(item.id)}
                    className="inline-flex items-center gap-0.5 font-medium text-[hsl(var(--glass-primary-hsl))] hover:underline">
                    详情
                    <i
                      className="fa-solid fa-angle-right text-[10px]"
                      aria-hidden="true"
                    />
                  </button>
                  {repoHref && (
                    <a
                      href={repoHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`访问 ${item.fullName} GitHub 仓库`}
                      className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground">
                      <i className="fa-brands fa-github" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
