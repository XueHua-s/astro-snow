import { useState } from 'react';
import type { ResolvedProject } from '@/types/projects';
import { cn } from '@/lib/utils';
import { ProjectEmblemSvg } from './ProjectEmblem';
import { sanitizeAccentColor, sanitizeHref } from './project-meta';

interface ProjectVisualBannerProps {
  project: ResolvedProject;
  className?: string;
  compact?: boolean;
}

export function ProjectVisualBanner({
  project,
  className,
  compact = false,
}: ProjectVisualBannerProps) {
  const [coverFailed, setCoverFailed] = useState(false);
  const safeCover = sanitizeHref(project.cover, { allowRelative: true });
  const showCover = Boolean(safeCover) && !coverFailed;

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border border-[hsl(var(--glass-surface-hsl)/0.12)] bg-[hsl(var(--glass-surface-hsl)/0.04)]',
        compact ? 'h-28' : 'h-36',
        className,
      )}>
      {showCover && safeCover ? (
        <img
          src={safeCover}
          alt={`${project.displayName} 预览图`}
          loading="lazy"
          decoding="async"
          onError={() => setCoverFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <ProjectEmblemSvg
          id={project.id}
          shape={project.exhibitShape}
          accentColor={project.accentColor}
          compact={compact}
        />
      )}
    </div>
  );
}

interface ProjectTinyIconProps {
  src: string | null | undefined;
  alt: string;
  accentColor?: string;
}

/** Strictly renders tiny <=24px project icons without ever upscaling them. */
export function ProjectTinyIcon({
  src,
  alt,
  accentColor,
}: ProjectTinyIconProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeHref(src, { allowRelative: true });

  if (!safeSrc || failed) {
    return (
      <span
        className="inline-block size-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: sanitizeAccentColor(accentColor) }}
        aria-hidden="true"
      />
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      width={20}
      height={20}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="size-5 max-h-6 max-w-6 shrink-0 rounded object-contain"
    />
  );
}
