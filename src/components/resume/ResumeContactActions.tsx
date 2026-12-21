import { useEffect, useState } from 'react';
import { copyToClipboard } from '@lib/code-block-enhancer/clipboard';
import { cn } from '@lib/utils';

export interface ResumeContactActionsProps {
  email: string;
  githubUrl: string;
  githubHandle: string;
  className?: string;
}

type CopyStatus = 'idle' | 'copied' | 'failed';

/**
 * Single source of truth for everything the copy button communicates in each
 * status (visible label, accessible name, icon, tone and live announcement).
 * Adding a status means adding one entry here instead of editing parallel
 * ternary chains in the render body.
 */
const COPY_FEEDBACK: Record<
  CopyStatus,
  { label: string; ariaLabel: string; icon: string; tone: string; live: string }
> = {
  idle: {
    label: '复制',
    ariaLabel: '复制邮箱地址',
    icon: 'fa-regular fa-copy',
    tone: 'text-muted-foreground hover:text-foreground',
    live: '',
  },
  copied: {
    label: '已复制',
    ariaLabel: '邮箱已复制到剪贴板',
    icon: 'fa-solid fa-check',
    tone: 'text-primary',
    live: '邮箱地址已复制到剪贴板',
  },
  failed: {
    label: '复制失败',
    ariaLabel: '邮箱复制失败，请手动复制',
    icon: 'fa-solid fa-circle-exclamation',
    tone: 'text-destructive',
    live: '邮箱复制失败，请手动复制或点击邮件链接',
  },
};

/** How long copy feedback stays visible before the button returns to idle. */
const COPY_FEEDBACK_MS = 2000;

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-1';

// Stable module-level handler: no hook needed for a static side effect.
const printResume = () => window.print();

export function ResumeContactActions({
  email,
  githubUrl,
  githubHandle,
  className,
}: ResumeContactActionsProps) {
  // `attempt` changes on every copy, so repeated clicks restart the reset
  // timer even when the status itself does not change (copied -> copied).
  const [copy, setCopy] = useState<{ status: CopyStatus; attempt: number }>({
    status: 'idle',
    attempt: 0,
  });

  // FIXED: The reset timer is owned by the effect lifecycle (cleared on unmount
  // or when superseded by a newer attempt), replacing manual mountedRef/timerRef
  // bookkeeping. A clipboard write resolving after unmount only triggers a
  // harmless no-op setState in React 18+.
  useEffect(() => {
    if (copy.status === 'idle') return;
    const timer = window.setTimeout(
      () => setCopy((prev) => ({ ...prev, status: 'idle' })),
      COPY_FEEDBACK_MS,
    );
    return () => window.clearTimeout(timer);
  }, [copy.status, copy.attempt]);

  const handleCopyEmail = async () => {
    const ok = await copyToClipboard(email);
    setCopy((prev) => ({
      status: ok ? 'copied' : 'failed',
      attempt: prev.attempt + 1,
    }));
  };

  const feedback = COPY_FEEDBACK[copy.status];

  return (
    <div
      className={cn(
        'resume-hero-actions flex flex-wrap items-center gap-2',
        className,
      )}>
      <div className="resume-email-group inline-flex items-center rounded-lg border border-border/80">
        <a
          href={`mailto:${email}`}
          className={cn(
            'resume-action-btn glass-flat inline-flex items-center gap-2 rounded-l-lg border-0 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:text-primary focus-visible:relative focus-visible:z-10',
            FOCUS_RING,
          )}>
          <i
            className="fa-regular fa-envelope text-primary"
            aria-hidden="true"
          />
          <span>{email}</span>
        </a>
        <button
          type="button"
          onClick={() => void handleCopyEmail()}
          className={cn(
            'resume-copy-btn resume-print-hide inline-flex items-center gap-1 rounded-r-lg border-l border-border/70 px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:relative focus-visible:z-10 print:hidden',
            FOCUS_RING,
            feedback.tone,
          )}
          aria-label={feedback.ariaLabel}
          title={feedback.label}>
          <i className={cn(feedback.icon, 'text-[11px]')} aria-hidden="true" />
          <span className="xs:hidden">{feedback.label}</span>
        </button>
      </div>

      <a
        href={githubUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'resume-action-btn glass-flat inline-flex items-center gap-2 rounded-lg border border-border/80 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary',
          FOCUS_RING,
        )}>
        <i className="fa-brands fa-github" aria-hidden="true" />
        <span>{githubHandle}</span>
      </a>

      <button
        type="button"
        onClick={printResume}
        className={cn(
          'resume-print-btn resume-print-hide inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors print:hidden',
          FOCUS_RING,
        )}
        aria-label="打印或导出 PDF 简历">
        <i className="fa-solid fa-print" aria-hidden="true" />
        <span>打印 / 导出 PDF</span>
      </button>

      <span className="sr-only" aria-live="polite">
        {feedback.live}
      </span>
    </div>
  );
}
