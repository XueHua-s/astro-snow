import type { ReadableAtom } from 'nanostores';
import { copyToClipboard } from '@lib/code-block-enhancer/clipboard';
import { lockBodyScroll } from '@lib/body-scroll-lock';

const CLOSE_ANIMATION_MS = 200;
const COPY_FEEDBACK_MS = 2000;

/** The parts every fullscreen dialog shares, found by `#<prefix>-fullscreen-<part>`. */
interface ShellElements {
  overlay: HTMLElement;
  dialog: HTMLElement;
  content: HTMLElement;
  closeBtn: HTMLElement;
  copyBtn: HTMLElement;
  copyIcon: HTMLElement;
  checkIcon: HTMLElement;
  copyText: HTMLElement;
}

/** Look up every id, or return null when any is missing (e.g. on a page without the dialog). */
export function queryElementsById<K extends string>(
  ids: Record<K, string>,
): Record<K, HTMLElement> | null {
  const elements = {} as Record<K, HTMLElement>;
  for (const key in ids) {
    const element = document.getElementById(ids[key]);
    if (!element) return null;
    elements[key] = element;
  }
  return elements;
}

function queryShellElements(prefix: string): ShellElements | null {
  const id = (part: string) => `${prefix}-fullscreen-${part}`;
  return queryElementsById({
    overlay: id('overlay'),
    dialog: id('dialog'),
    content: id('content'),
    closeBtn: id('close'),
    copyBtn: id('copy'),
    copyIcon: id('copy-icon'),
    checkIcon: id('check-icon'),
    copyText: id('copy-text'),
  });
}

export interface FullscreenShellOptions<T> {
  /** Element id prefix, e.g. `code` for `#code-fullscreen-dialog`. */
  prefix: string;
  /** The store that owns open/closed state; `null` means closed. */
  store: ReadableAtom<T | null>;
  open: (data: T) => void;
  close: () => void;
  /** Window event whose `detail` opens the dialog (kept for non-store callers). */
  openEvent: string;
  copy: { getText: (data: T) => string; idle: string; copied: string };
  /** Fill the dialog for `data`; runs before the dialog becomes visible. */
  render: (data: T) => void;
  /** Release heavy content once the close animation has finished. */
  onClosed?: () => void;
}

/**
 * Own the lifecycle every fullscreen dialog shares: store subscription, the
 * open/close fade, one body-scroll lock per dialog, copy feedback, Escape /
 * backdrop / close-button dismissal, and leak-free teardown. Callers supply
 * only what differs: how to render their data. Returns the teardown, or null
 * when the dialog markup is absent.
 */
export function createFullscreenShell<T>(
  options: FullscreenShellOptions<T>,
): (() => void) | null {
  const elements = queryShellElements(options.prefix);
  if (!elements) return null;

  const { store, copy } = options;
  const listeners = new AbortController();
  const { signal } = listeners;
  let currentData: T | null = null;
  let copyTimeoutId: ReturnType<typeof setTimeout> | null = null;
  let closeTimeoutId: ReturnType<typeof setTimeout> | null = null;
  let frameId: number | null = null;
  let releaseScroll: (() => void) | null = null;

  const setOpacity = (from: string, to: string) => {
    elements.overlay.classList.replace(from, to);
    elements.content.classList.replace(from, to);
  };
  const setState = (state: 'open' | 'closed') => {
    elements.overlay.dataset.state = state;
    elements.dialog.dataset.state = state;
  };
  const cancelAnimation = () => {
    if (closeTimeoutId !== null) clearTimeout(closeTimeoutId);
    if (frameId !== null) cancelAnimationFrame(frameId);
    closeTimeoutId = null;
    frameId = null;
  };

  const show = (data: T) => {
    // FIXED: Reopening cancels stale close work and keeps one lock per owner.
    cancelAnimation();
    releaseScroll ??= lockBodyScroll();
    options.render(data);
    setState('open');
    frameId = requestAnimationFrame(() => {
      frameId = null;
      setOpacity('opacity-0', 'opacity-100');
    });
  };

  const hide = () => {
    // Initial null subscriptions never acquired a lock or opened the overlay.
    if (!releaseScroll) return;
    cancelAnimation();
    setOpacity('opacity-100', 'opacity-0');
    closeTimeoutId = setTimeout(() => {
      closeTimeoutId = null;
      setState('closed');
      releaseScroll?.();
      releaseScroll = null;
      options.onClosed?.();
    }, CLOSE_ANIMATION_MS);
  };

  const setCopied = (copied: boolean) => {
    elements.copyIcon.classList.toggle('hidden', copied);
    elements.checkIcon.classList.toggle('hidden', !copied);
    elements.copyBtn.classList.toggle('text-primary', copied);
    elements.copyText.textContent = copied ? copy.copied : copy.idle;
  };

  const onCopy = async () => {
    if (!currentData) return;
    const data = currentData;
    const success = await copyToClipboard(copy.getText(data));
    // Drop results that arrive after teardown or for a different diagram/block.
    if (!success || signal.aborted || currentData !== data) return;

    if (copyTimeoutId) clearTimeout(copyTimeoutId);
    setCopied(true);
    copyTimeoutId = setTimeout(() => {
      copyTimeoutId = null;
      setCopied(false);
    }, COPY_FEEDBACK_MS);
  };

  const unsubscribe = store.subscribe((data) => {
    currentData = data;
    if (data) show(data);
    else hide();
  });

  document.addEventListener(
    'keydown',
    (e) => e.key === 'Escape' && store.get() && options.close(),
    { signal },
  );
  elements.closeBtn.addEventListener('click', () => options.close(), {
    signal,
  });
  elements.dialog.addEventListener(
    'click',
    (e) => e.target === elements.dialog && options.close(),
    { signal },
  );
  elements.copyBtn.addEventListener('click', () => void onCopy(), { signal });
  window.addEventListener(
    options.openEvent,
    (e) => options.open((e as CustomEvent<T>).detail),
    { signal },
  );

  return () => {
    if (copyTimeoutId) clearTimeout(copyTimeoutId);
    cancelAnimation();
    currentData = null;
    releaseScroll?.();
    releaseScroll = null;
    listeners.abort();
    unsubscribe();
  };
}
