import { memo, useCallback, useEffect, useRef } from 'react';
import { FloatingFocusManager, useFloating } from '@floating-ui/react';
import { lockBodyScroll } from '@/lib/body-scroll-lock';
import { cn } from '@/lib/utils';
import { closeModal, openModal } from '@/store/ui';
import ProjectInspectorBody from './ProjectInspectorBody';
import {
  ProjectInspectorFooter,
  ProjectInspectorHeader,
  type StageStepControls,
} from './ProjectInspectorChrome';
import type { InspectableItem } from './inspectable';
import { isEditableTarget } from './project-meta';

export type { StageStepControls };
export type InspectorMode = 'in-stage' | 'modal' | 'sheet';

export interface ProjectInspectorProps {
  item: InspectableItem | null;
  mode: InspectorMode;
  isBlocked: boolean;
  suppressFocusRestore?: boolean;
  stageStep?: StageStepControls | null;
  canJumpToStage?: boolean;
  onJumpToStage?: (id: string) => void;
  onClose: () => void;
}

const ProjectInspector = memo(function ProjectInspector({
  item,
  mode,
  isBlocked,
  suppressFocusRestore = false,
  stageStep = null,
  canJumpToStage = false,
  onJumpToStage,
  onClose,
}: ProjectInspectorProps) {
  const hasItem = Boolean(item);
  const isVisible = hasItem && !isBlocked;
  const isModalMode = mode === 'modal' || mode === 'sheet';
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const scrimRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const hadItemRef = useRef(false);
  const wasVisibleRef = useRef(false);
  const stageStepRef = useRef(stageStep);

  useEffect(() => {
    stageStepRef.current = stageStep;
  }, [stageStep]);

  const { refs, context } = useFloating({ open: isModalMode && isVisible });
  const setFloating = useCallback(
    (element: HTMLElement | null) => refs.setFloating(element),
    [refs],
  );
  const getInsideElements = useCallback(
    () => (scrimRef.current ? [scrimRef.current] : []),
    [],
  );

  // FIXED: Capture and restore openerRef strictly on item open/close transitions
  // so transient SearchDialog/MobileDrawer overlays cannot overwrite openerRef
  // with a soon-to-be-hidden dialog input.
  useEffect(() => {
    if (hasItem && !hadItemRef.current) {
      const active = document.activeElement;
      openerRef.current =
        active instanceof HTMLElement &&
        !active.closest('#search-dialog, #mobile-drawer')
          ? active
          : null;
    } else if (!hasItem && hadItemRef.current) {
      const opener = openerRef.current;
      openerRef.current = null;
      // FIXED: Explicit `suppressFocusRestore` handles modal -> in-stage handoff
      // deterministically without relying on JSX sibling mount order.
      if (opener?.isConnected && !suppressFocusRestore) {
        opener.focus({ preventScroll: true });
      }
    }
    hadItemRef.current = hasItem;
  }, [hasItem, suppressFocusRestore]);

  useEffect(() => {
    if (isVisible && !wasVisibleRef.current) {
      closeButtonRef.current?.focus({ preventScroll: true });
    }
    wasVisibleRef.current = isVisible;
  }, [isVisible]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [item?.id]);

  // FIXED: Keep astro:before-preparation bound for the entire item lifecycle
  // (even while blocked by SearchDialog/MobileDrawer) and clear openerRef first
  // so internal/search navigations never flash the modal or yank focus back.
  useEffect(() => {
    if (!hasItem) return;
    const handleBeforePreparation = () => {
      openerRef.current = null;
      onClose();
    };
    document.addEventListener(
      'astro:before-preparation',
      handleBeforePreparation,
    );
    return () => {
      document.removeEventListener(
        'astro:before-preparation',
        handleBeforePreparation,
      );
    };
  }, [hasItem, onClose]);

  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      const step = stageStepRef.current;
      if (!step || isEditableTarget(event.target)) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        step.onPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        step.onNext();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, onClose]);

  useEffect(() => {
    if (!isVisible || !isModalMode) return;
    openModal();
    const release = lockBodyScroll();
    return () => {
      release();
      closeModal();
    };
  }, [isVisible, isModalMode]);

  if (!item) return null;

  const panelClass =
    mode === 'in-stage'
      ? 'glass glass-overlay projects-stage-inspector absolute flex flex-col overflow-hidden transition-opacity duration-200'
      : mode === 'modal'
        ? 'glass glass-overlay relative z-10 flex max-h-[82svh] w-full max-w-[520px] flex-col overflow-hidden transition-opacity duration-200'
        : 'glass glass-overlay fixed inset-x-3 bottom-3 z-40 flex max-h-[80svh] flex-col overflow-hidden transition-opacity duration-200';

  const panelContent = (
    <aside
      ref={isModalMode ? setFloating : undefined}
      data-pagefind-ignore
      data-inspector-mode={mode}
      role="dialog"
      aria-label={`${item.displayName} 项目详情`}
      aria-modal={isModalMode && isVisible ? true : undefined}
      aria-hidden={!isVisible || undefined}
      inert={!isVisible}
      className={cn(
        panelClass,
        isVisible
          ? 'pointer-events-auto opacity-100'
          : 'pointer-events-none opacity-0',
      )}>
      {mode === 'sheet' && (
        <div
          className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-foreground/20"
          aria-hidden="true"
        />
      )}

      <ProjectInspectorHeader
        item={item}
        stageStep={stageStep}
        closeButtonRef={closeButtonRef}
        onClose={onClose}
      />

      <ProjectInspectorBody
        item={item}
        suppressFallbackBanner={mode === 'in-stage'}
        scrollRef={scrollRef}
      />

      <ProjectInspectorFooter
        item={item}
        showJumpToStage={Boolean(canJumpToStage && mode === 'modal')}
        onJumpToStage={onJumpToStage}
      />
    </aside>
  );

  if (mode === 'in-stage') return panelContent;

  // FIXED: Trap keyboard focus and mark background inert for modal/sheet modes
  // via FloatingFocusManager while keeping in-stage non-modal and unobtrusive.
  const trappedPanel = (
    <FloatingFocusManager
      context={context}
      disabled={!isVisible}
      modal
      initialFocus={-1}
      returnFocus={false}
      outsideElementsInert
      getInsideElements={getInsideElements}>
      {panelContent}
    </FloatingFocusManager>
  );

  if (mode === 'modal') {
    return (
      <div
        className={cn(
          'fixed inset-0 z-40 flex items-center justify-center p-6',
          isVisible ? 'pointer-events-auto' : 'pointer-events-none',
        )}>
        {isVisible && (
          <button
            ref={scrimRef}
            type="button"
            tabIndex={-1}
            aria-label="关闭项目详情遮罩"
            onClick={onClose}
            className="glass-scrim fixed inset-0 bg-black/35"
          />
        )}
        {trappedPanel}
      </div>
    );
  }

  return (
    <>
      {isVisible && (
        <button
          ref={scrimRef}
          type="button"
          tabIndex={-1}
          aria-label="关闭项目详情遮罩"
          onClick={onClose}
          className="glass-scrim fixed inset-0 z-[39] bg-black/35"
        />
      )}
      {trappedPanel}
    </>
  );
});

export default ProjectInspector;
