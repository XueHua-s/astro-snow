import {
  codeFullscreenData,
  closeCodeFullscreen,
  openCodeFullscreen,
  type CodeBlockData,
} from '@store/ui';
import { createFullscreenShell, queryElementsById } from './overlay-shell';

/** Copy `a: b; c: d` declarations onto `element`, skipping malformed ones. */
function applyInlineStyles(element: HTMLElement, styleString: string): void {
  for (const declaration of styleString.split(';')) {
    const colonIndex = declaration.indexOf(':');
    if (colonIndex === -1) continue;
    const property = declaration.slice(0, colonIndex).trim();
    const value = declaration.slice(colonIndex + 1).trim();
    if (property && value) element.style.setProperty(property, value);
  }
}

/** Wire the code-block fullscreen dialog; returns its teardown. */
export function initCodeFullscreenController() {
  const parts = queryElementsById({
    language: 'code-fullscreen-language',
    pre: 'code-fullscreen-pre',
    code: 'code-fullscreen-code',
  });
  if (!parts) return () => {};

  const destroy = createFullscreenShell<CodeBlockData>({
    prefix: 'code',
    store: codeFullscreenData,
    open: openCodeFullscreen,
    close: closeCodeFullscreen,
    openEvent: 'open-code-fullscreen',
    copy: { getText: (data) => data.code, idle: '复制', copied: '已复制' },
    render: (data) => {
      parts.language.textContent = data.language;
      parts.pre.className = `${data.preClassName} p-4`;
      parts.pre.removeAttribute('style');
      applyInlineStyles(parts.pre, data.preStyle);
      parts.code.className = data.codeClassName;
      parts.code.innerHTML = data.codeHTML;
    },
  });
  return destroy ?? (() => {});
}
