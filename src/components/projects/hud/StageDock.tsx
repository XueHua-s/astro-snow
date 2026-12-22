import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { cn } from '@/lib/utils';
import type { StageExhibitItem } from '@/types/projects';
import { ProjectTinyIcon } from './ProjectMedia';
import { useScrollFade } from './useScrollFade';

export interface StageDockProps {
  exhibits: StageExhibitItem[];
  selectedExhibitId: string | null;
  hoveredExhibitId: string | null;
  reducedMotion?: boolean;
  onSelectExhibit: (id: string | null) => void;
  onHoverExhibit: (id: string | null) => void;
}

const StageDock = memo(function StageDock({
  exhibits,
  selectedExhibitId,
  hoveredExhibitId,
  reducedMotion = false,
  onSelectExhibit,
  onHoverExhibit,
}: StageDockProps) {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const buttonMapRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const scrollFade = useScrollFade(stripRef, exhibits.length);

  const { ownedExhibits, upstreamExhibits } = useMemo(() => {
    const owned: StageExhibitItem[] = [];
    const upstream: StageExhibitItem[] = [];
    for (const item of exhibits) {
      if (item.origin === 'upstream') upstream.push(item);
      else owned.push(item);
    }
    return { ownedExhibits: owned, upstreamExhibits: upstream };
  }, [exhibits]);

  useEffect(() => {
    if (!selectedExhibitId) return;
    const activeButton = buttonMapRef.current.get(selectedExhibitId);
    if (!activeButton) return;
    activeButton.scrollIntoView({
      behavior: reducedMotion ? 'instant' : 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [selectedExhibitId, reducedMotion]);

  const scrollByStep = useCallback(
    (direction: -1 | 1) => {
      stripRef.current?.scrollBy({
        left: direction * 220,
        behavior: reducedMotion ? 'instant' : 'smooth',
      });
    },
    [reducedMotion],
  );

  const buttonRefCallbacks = useMemo(
    () =>
      new Map(
        exhibits.map((item) => [
          item.id,
          (el: HTMLButtonElement | null) => {
            if (el) buttonMapRef.current.set(item.id, el);
            else buttonMapRef.current.delete(item.id);
          },
        ]),
      ),
    [exhibits],
  );

  if (exhibits.length === 0) return null;

  const hasOverflow = scrollFade.canScrollLeft || scrollFade.canScrollRight;
  const showDivider = ownedExhibits.length > 0 && upstreamExhibits.length > 0;

  const renderExhibitButton = (exhibit: StageExhibitItem) => {
    const isSelected = exhibit.id === selectedExhibitId;
    const isHovered = exhibit.id === hoveredExhibitId && !isSelected;
    const isUpstream = exhibit.origin === 'upstream';

    return (
      <button
        key={exhibit.id}
        ref={buttonRefCallbacks.get(exhibit.id)}
        type="button"
        aria-pressed={isSelected}
        data-hovered={isHovered ? 'true' : undefined}
        onClick={() => onSelectExhibit(isSelected ? null : exhibit.id)}
        onMouseEnter={() => onHoverExhibit(exhibit.id)}
        onMouseLeave={() => onHoverExhibit(null)}
        onFocus={() => onHoverExhibit(exhibit.id)}
        onBlur={() => onHoverExhibit(null)}
        className="projects-dock-item shrink-0 px-2.5 py-1.5 text-xs font-medium">
        <ProjectTinyIcon
          src={exhibit.icon}
          alt=""
          accentColor={exhibit.accentColor}
          size="sm"
        />
        <span>{exhibit.pinLabel}</span>
        {isUpstream && (
          <i
            className={cn(
              'fa-solid fa-code-pull-request text-[9px] opacity-85',
              isSelected ? 'text-current' : 'text-blue',
            )}
            aria-hidden="true"
          />
        )}
      </button>
    );
  };

  return (
    <div
      data-pagefind-ignore
      className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-4 md:px-3">
      <nav
        aria-label="展台项目快速跳转"
        className="glass glass-panel pointer-events-auto flex max-w-full items-center gap-1 px-2 py-1.5">
        {hasOverflow && (
          <button
            type="button"
            disabled={!scrollFade.canScrollLeft}
            onClick={() => scrollByStep(-1)}
            aria-label="向左滚动展品列表"
            className="projects-dock-chevron flex-center size-7 rounded-lg md:hidden">
            <i className="fa-solid fa-chevron-left text-[10px]" aria-hidden />
          </button>
        )}

        <div
          ref={stripRef}
          data-fade-left={scrollFade.canScrollLeft ? 'true' : undefined}
          data-fade-right={scrollFade.canScrollRight ? 'true' : undefined}
          className="projects-scroll-strip flex min-w-0 items-center gap-1 overflow-x-auto">
          {selectedExhibitId && (
            <button
              type="button"
              onClick={() => onSelectExhibit(null)}
              aria-label="返回展台总览"
              className="projects-dock-item shrink-0 px-2.5 py-1.5 text-xs font-medium">
              <i
                className="fa-solid fa-compass text-[11px]"
                aria-hidden="true"
              />
              <span>总览</span>
            </button>
          )}

          {ownedExhibits.map(renderExhibitButton)}

          {showDivider && (
            <span
              role="separator"
              aria-orientation="vertical"
              className="mx-0.5 h-4 w-px shrink-0 bg-foreground/15"
            />
          )}

          {upstreamExhibits.map(renderExhibitButton)}
        </div>

        {hasOverflow && (
          <button
            type="button"
            disabled={!scrollFade.canScrollRight}
            onClick={() => scrollByStep(1)}
            aria-label="向右滚动展品列表"
            className="projects-dock-chevron flex-center size-7 rounded-lg md:hidden">
            <i className="fa-solid fa-chevron-right text-[10px]" aria-hidden />
          </button>
        )}
      </nav>
    </div>
  );
});

export default StageDock;
