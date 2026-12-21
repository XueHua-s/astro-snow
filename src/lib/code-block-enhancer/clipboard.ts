const COPY_FEEDBACK_MS = 2000;
let checkmarkId = 0;

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textArea);
      return success;
    } catch {
      console.error('Failed to copy:', err);
      return false;
    }
  }
}

export function createCopyCheckmarkSvg(prefix: string): string {
  // FIXED: `Date.now()` gave every block enhanced in the same millisecond the
  // same `<mask id>`, so the document carried duplicate IDs.
  const id = `${prefix}-${++checkmarkId}`;
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
      <mask id="${id}">
        <g fill="none" stroke="#fff" stroke-dasharray="24" stroke-dashoffset="24" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
          <path d="M2 13.5l4 4l10.75 -10.75">
            <animate fill="freeze" attributeName="stroke-dashoffset" dur="0.4s" values="24;0"/>
          </path>
          <path stroke="#000" stroke-width="6" d="M7.5 13.5l4 4l10.75 -10.75">
            <animate fill="freeze" attributeName="stroke-dashoffset" begin="0.4s" dur="0.4s" values="24;0"/>
          </path>
          <path d="M7.5 13.5l4 4l10.75 -10.75">
            <animate fill="freeze" attributeName="stroke-dashoffset" begin="0.4s" dur="0.4s" values="24;0"/>
          </path>
        </g>
      </mask>
      <rect width="24" height="24" fill="currentColor" mask="url(#${id})"/>
    </svg>`;
}

export interface CopyButtonOptions {
  /** Prefix for the animated checkmark's mask id. */
  checkmarkPrefix: string;
  /** Called after a successful copy, before the feedback timer starts. */
  onCopied?: (text: string) => void;
  /** Removes the listener, cancels pending feedback and restores the icon. */
  signal?: AbortSignal;
}

/**
 * Make an inline toolbar button copy `text` and briefly show an animated
 * checkmark. Shared by code blocks and Mermaid diagrams so both get the same
 * re-click and teardown semantics.
 */
export function bindCopyButton(
  button: Element,
  text: string,
  { checkmarkPrefix, onCopied, signal }: CopyButtonOptions,
): void {
  if (signal?.aborted) return;
  const originalIcon = button.innerHTML;
  let resetTimer: ReturnType<typeof setTimeout> | undefined;

  const reset = () => {
    resetTimer = undefined;
    button.classList.remove('copied');
    button.innerHTML = originalIcon;
  };

  const copy = async () => {
    const success = await copyToClipboard(text);
    if (!success || signal?.aborted) return;
    button.classList.add('copied');
    button.innerHTML = createCopyCheckmarkSvg(checkmarkPrefix);
    onCopied?.(text);
    // FIXED: A second click restarts the window instead of letting the first
    // click's timer restore the icon early.
    clearTimeout(resetTimer);
    resetTimer = setTimeout(reset, COPY_FEEDBACK_MS);
  };

  button.addEventListener('click', () => void copy(), { signal });
  signal?.addEventListener(
    'abort',
    () => {
      if (resetTimer === undefined) return;
      clearTimeout(resetTimer);
      reset();
    },
    { once: true },
  );
}
