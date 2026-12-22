import type { RefObject } from 'react';
import { ProjectVisualBanner } from './ProjectMedia';
import { ProjectLanguageBar, ProjectMetaPills } from './ProjectMetaPills';
import type { InspectableItem } from './inspectable';
import { sanitizeHref } from './project-meta';

export interface ProjectInspectorBodyProps {
  item: InspectableItem;
  suppressFallbackBanner: boolean;
  scrollRef: RefObject<HTMLDivElement | null>;
}

export default function ProjectInspectorBody({
  item,
  suppressFallbackBanner,
  scrollRef,
}: ProjectInspectorBodyProps) {
  const isUpstream = item.origin === 'upstream';
  const safePrs = (item.prs ?? [])
    .map((pr) => ({
      label: pr.label,
      href: sanitizeHref(pr.href),
    }))
    .filter((pr): pr is { label: string; href: string } => Boolean(pr.href));

  return (
    <div
      ref={scrollRef}
      className="projects-inspector-scroll block flex-1 overflow-y-auto px-5 py-4 md:px-4">
      <div key={item.id} className="projects-inspector-content block space-y-4">
        <ProjectVisualBanner
          project={item}
          compact
          coverOnly={suppressFallbackBanner}
        />

        <ProjectMetaPills project={item} showExtended />

        {isUpstream && safePrs.length > 0 && (
          <section
            aria-label="我的开源贡献 PR"
            className="rounded-xl border border-[hsl(var(--shoka-blue)/0.25)] bg-[hsl(var(--shoka-blue)/0.08)] p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <i
                className="fa-solid fa-code-pull-request text-[11px] text-blue"
                aria-hidden="true"
              />
              <span>我的开源贡献 PR</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {safePrs.map((pr) => (
                <a
                  key={pr.href}
                  href={pr.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[hsl(var(--glass-primary-hsl)/0.24)] bg-[hsl(var(--glass-primary-hsl)/0.14)] px-2.5 py-1 text-xs font-semibold text-[hsl(var(--glass-primary-hsl))] transition-opacity hover:opacity-85">
                  <span>{pr.label}</span>
                  <i
                    className="fa-solid fa-arrow-up-right-from-square text-[9px]"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
          </section>
        )}

        <p className="text-sm leading-relaxed text-foreground">
          {item.summary}
        </p>

        {item.highlights.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {isUpstream ? '贡献亮点与生态特性' : '项目亮点'}
            </h3>
            <ul className="space-y-1.5 text-sm text-foreground">
              {item.highlights.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <i
                    className="fa-solid fa-diamond mt-1.5 shrink-0 text-[7px] text-[hsl(var(--glass-primary-hsl))]"
                    aria-hidden="true"
                  />
                  <span className="leading-snug">{point}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <ProjectLanguageBar project={item} showLegend />

        {item.topics.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {item.topics.slice(0, 6).map((topic) => (
              <span
                key={topic}
                className="glass-tint rounded-full px-2 py-0.5 text-[11px] text-muted-foreground">
                #{topic}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
