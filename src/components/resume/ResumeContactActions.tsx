import { useCallback, useEffect, useRef, useState } from 'react';
import { copyToClipboard } from '@lib/code-block-enhancer/clipboard';
import { cn } from '@lib/utils';

export interface ResumeContactActionsProps {
  email: string;
  githubUrl: string;
  githubHandle: string;
  className?: string;
}

export function ResumeContactActions({
  email,
  githubUrl,
  githubHandle,
  className,
}: ResumeContactActionsProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = useCallback(async () => {
    const ok = await copyToClipboard(email);
    setCopied(ok);
    if (!ok) return;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 2000);
  }, [email]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  return (
    <div
      className={cn(
        'resume-hero-actions flex flex-wrap items-center gap-2',
        className,
      )}>
      <div className="resume-email-group inline-flex items-center rounded-lg border border-border/80">
        <a
          href={`mailto:${email}`}
          className="resume-action-btn glass-flat inline-flex items-center gap-2 rounded-l-lg border-0 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:text-primary focus-visible:relative focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-1">
          <i
            className="fa-regular fa-envelope text-primary"
            aria-hidden="true"
          />
          <span>{email}</span>
        </a>
        <button
          type="button"
          onClick={() => {
            void handleCopyEmail();
          }}
          className={cn(
            'resume-copy-btn resume-print-hide inline-flex items-center gap-1 rounded-r-lg border-l border-border/70 px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:relative focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-1 print:hidden',
            copied
              ? 'text-primary'
              : 'text-muted-foreground hover:text-foreground',
          )}
          aria-label={copied ? '邮箱已复制到剪贴板' : '复制邮箱地址'}
          title={copied ? '已复制' : '复制邮箱'}>
          <i
            className={cn(
              copied ? 'fa-solid fa-check' : 'fa-regular fa-copy',
              'text-[11px]',
            )}
            aria-hidden="true"
          />
          <span className="xs:hidden">{copied ? '已复制' : '复制'}</span>
        </button>
      </div>

      <a
        href={githubUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="resume-action-btn glass-flat inline-flex items-center gap-2 rounded-lg border border-border/80 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-1">
        <i className="fa-brands fa-github" aria-hidden="true" />
        <span>{githubHandle}</span>
      </a>

      <button
        type="button"
        onClick={handlePrint}
        className="resume-print-btn resume-print-hide inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-1 print:hidden"
        aria-label="打印或导出 PDF 简历">
        <i className="fa-solid fa-print" aria-hidden="true" />
        <span>打印 / 导出 PDF</span>
      </button>

      <span className="sr-only" aria-live="polite">
        {copied ? '邮箱地址已复制到剪贴板' : ''}
      </span>
    </div>
  );
}
