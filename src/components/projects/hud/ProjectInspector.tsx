import { useEffect, useRef } from 'react';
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
  stageStep?: StageStepControls | null;
  canJumpToStage?: boolean;
  onJumpToStage?: (id: string) => void;
  onClose: () => void;
}

export default function ProjectInspector({
  item,
  mode,
  isBlocked,
  stageStep = null,
  canJumpToStage = false,
  onJumpToStage,
  onClose,
}: ProjectInspectorProps) {
  const isVisible = Boolean(item) && !isBlocked;
  const isModalMode = mode === 'modal' || mode === 'sheet';
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const wasVisibleRef = useRef(false);

  useEffect(() => {
    if (isVisible && !wasVisibleRef.current) {
      const active = document.activeElement;
      openerRef.current = active instanceof HTMLElement ? active : null;
      closeButtonRef.current?.focus({ preventScroll: true });
    } else if (!isVisible && wasVisibleRef.current) {
      const opener = openerRef.current;
      openerRef.current = null;
      const movedToOtherDialog = Boolean(
        document.activeElement?.closest('[role="dialog"]'),
      );
      if (opener?.isConnected && !movedToOtherDialog) {
        opener.focus({ preventScroll: true });
      }
    }
    wasVisibleRef.current = isVisible;
  }, [isVisible]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [item?.id]);

  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (!stageStep || isEditableTarget(event.target)) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stageStep.onPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        stageStep.onNext();
      }
    };
    const handleBeforePreparation = () => onClose();
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener(
      'astro:before-preparation',
      handleBeforePreparation,
    );
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener(
        'astro:before-preparation',
        handleBeforePreparation,
      );
    };
  }, [isVisible, onClose, stageStep]);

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

  if (mode === 'modal') {
    return (
      <div
        className={cn(
          'fixed inset-0 z-40 flex items-center justify-center p-6',
          isVisible ? 'pointer-events-auto' : 'pointer-events-none',
        )}>
        {isVisible && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="关闭项目详情遮罩"
            onClick={onClose}
            className="glass-scrim fixed inset-0 bg-black/35"
          />
        )}
        {panelContent}
      </div>
    );
  }

  return (
    <>
      {isVisible && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="关闭项目详情遮罩"
          onClick={onClose}
          className="glass-scrim fixed inset-0 z-[39] bg-black/35"
        />
      )}
      {panelContent}
    </>
  );
}
