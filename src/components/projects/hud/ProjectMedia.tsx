import { useState } from 'react';
import { cn } from '@/lib/utils';
import { ProjectEmblemSvg } from './ProjectEmblem';
import type { InspectableItem } from './inspectable';
import { sanitizeAccentColor, sanitizeHref } from './project-meta';

type BannerProject = Pick<
  InspectableItem,
  'displayName' | 'cover' | 'exhibitShape' | 'accentColor'
>;

interface ProjectVisualBannerProps {
  project: BannerProject;
  className?: string;
  compact?: boolean;
  /** When true (3D In-Stage Inspector), suppress generic 2D SVG emblem fallback. */
  coverOnly?: boolean;
}

export function ProjectVisualBanner({
  project,
  className,
  compact = false,
  coverOnly = false,
}: ProjectVisualBannerProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const safeCover = sanitizeHref(project.cover, { allowRelative: true });
  const showCover = Boolean(safeCover) && failedSrc !== safeCover;

  if (coverOnly && !showCover) {
    return null;
  }

  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden rounded-xl border border-[hsl(var(--glass-surface-hsl)/0.12)] bg-[hsl(var(--glass-surface-hsl)/0.04)]',
        compact ? 'h-28' : 'h-36',
        className,
      )}>
      {showCover && safeCover ? (
        <img
          src={safeCover}
          alt={`${project.displayName} 预览图`}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(safeCover)}
          className="h-full w-full object-cover"
        />
      ) : (
        <ProjectEmblemSvg
          shape={project.exhibitShape}
          accentColor={project.accentColor}
        />
      )}
    </div>
  );
}

export type ProjectIconSize = 'sm' | 'md' | 'lg';

interface ProjectTinyIconProps {
  src: string | null | undefined;
  alt: string;
  accentColor?: string;
  size?: ProjectIconSize;
}

const ICON_SIZE_CONFIG: Record<
  ProjectIconSize,
  { px: number; frame: string; img: string; dot: string }
> = {
  sm: {
    px: 16,
    frame: 'size-4',
    img: 'size-4 rounded object-contain',
    dot: 'size-2',
  },
  md: {
    px: 24,
    frame: 'size-6',
    img: 'size-6 rounded-md object-contain',
    dot: 'size-2.5',
  },
  lg: {
    px: 28,
    frame:
      'size-7 rounded-lg border border-[hsl(var(--glass-surface-hsl)/0.12)] bg-[hsl(var(--glass-surface-hsl)/0.05)] p-0.5',
    img: 'size-full rounded-md object-contain',
    dot: 'size-3',
  },
};

/** Renders real project icons at uniform crisp sizes without upscaling. */
export function ProjectTinyIcon({
  src,
  alt,
  accentColor,
  size = 'md',
}: ProjectTinyIconProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const safeSrc = sanitizeHref(src, { allowRelative: true });
  const cfg = ICON_SIZE_CONFIG[size];

  if (!safeSrc || failedSrc === safeSrc) {
    return (
      <span
        className={cn('inline-block shrink-0 rounded-full', cfg.dot)}
        style={{ backgroundColor: sanitizeAccentColor(accentColor) }}
        aria-hidden="true"
      />
    );
  }

  if (size === 'lg') {
    return (
      <span className={cn('flex-center shrink-0 overflow-hidden', cfg.frame)}>
        <img
          src={safeSrc}
          alt={alt}
          width={cfg.px}
          height={cfg.px}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(safeSrc)}
          className={cfg.img}
        />
      </span>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      width={cfg.px}
      height={cfg.px}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(safeSrc)}
      className={cn('shrink-0', cfg.img)}
    />
  );
}
