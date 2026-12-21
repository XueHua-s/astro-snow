import { type CodeBlockInfo, readCodeBlock } from './extractors';
import { bindCopyButton } from './clipboard';
import { createToolbar, type ToolbarOptions } from './toolbar';

export interface EnhanceOptions {
  onCopy?: (code: string) => void;
  onFullscreen?: (info: CodeBlockInfo) => void;
  enableCopy?: boolean;
  enableFullscreen?: boolean;
  /** AbortSignal for cleaning up event listeners on re-enhancement */
  signal?: AbortSignal;
}

export function enhanceCodeBlock(
  preElement: HTMLElement,
  options: ToolbarOptions = {},
): CodeBlockInfo | null {
  if (preElement.dataset.enhanced === 'true') return null;

  const info = readCodeBlock(preElement);
  if (info.language === 'mermaid') return null;

  const wrapper = document.createElement('div');
  wrapper.className = 'code-block-wrapper';

  preElement.parentNode?.insertBefore(wrapper, preElement);
  wrapper.appendChild(preElement);
  preElement.insertAdjacentHTML(
    'beforebegin',
    createToolbar(info.language, options),
  );

  preElement.dataset.enhanced = 'true';
  preElement.dataset.language = info.language;
  return info;
}

/** Undo one enhancement so a later pass (or a cached page) starts clean. */
function restoreCodeBlock(
  preElement: HTMLElement,
  wrapper: HTMLElement | null,
  originalLanguage: string | undefined,
): void {
  if (wrapper && preElement.parentElement === wrapper)
    wrapper.replaceWith(preElement);
  delete preElement.dataset.enhanced;
  if (originalLanguage === undefined) delete preElement.dataset.language;
  else preElement.dataset.language = originalLanguage;
}

export function enhanceAllCodeBlocks(
  container: Element,
  options: EnhanceOptions = {},
): void {
  const { enableCopy = true, enableFullscreen = true, signal } = options;
  if (signal?.aborted) return;

  for (const preElement of container.querySelectorAll<HTMLElement>('pre')) {
    const originalLanguage = preElement.dataset.language;
    const info = enhanceCodeBlock(preElement, { enableCopy, enableFullscreen });
    if (!info) continue;

    const wrapper = preElement.parentElement;
    signal?.addEventListener(
      'abort',
      () => restoreCodeBlock(preElement, wrapper, originalLanguage),
      { once: true },
    );

    const copyBtn = enableCopy && wrapper?.querySelector('.code-block-copy');
    if (copyBtn) {
      bindCopyButton(copyBtn, info.code, {
        checkmarkPrefix: 'checkmark-anim',
        onCopied: options.onCopy,
        signal,
      });
    }

    const fullscreenBtn =
      enableFullscreen && wrapper?.querySelector('.code-block-fullscreen');
    if (fullscreenBtn) {
      fullscreenBtn.addEventListener(
        'click',
        () => options.onFullscreen?.(info),
        { signal },
      );
    }
  }
}
