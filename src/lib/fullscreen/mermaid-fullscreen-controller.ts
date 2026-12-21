import {
  mermaidFullscreenData,
  openMermaidFullscreen,
  closeMermaidFullscreen,
  type MermaidFullscreenData,
} from '@store/ui';
import { createFullscreenShell, queryElementsById } from './overlay-shell';
import { bindPanZoom } from './pan-zoom';

/** Wire the Mermaid fullscreen dialog; returns its teardown. */
export function initMermaidFullscreenController() {
  const parts = queryElementsById({
    resetBtn: 'mermaid-fullscreen-reset',
    viewport: 'mermaid-fullscreen-viewport',
    svgContainer: 'mermaid-fullscreen-svg',
    zoomLevel: 'mermaid-zoom-level',
  });
  if (!parts) return () => {};

  // Pan/zoom exists before the shell subscribes, because the subscription can
  // render an already-open diagram synchronously.
  const viewListeners = new AbortController();
  const view = bindPanZoom(
    {
      viewport: parts.viewport,
      content: parts.svgContainer,
      zoomLevel: parts.zoomLevel,
    },
    viewListeners.signal,
  );
  parts.resetBtn.addEventListener('click', view.reset, {
    signal: viewListeners.signal,
  });

  const destroyShell = createFullscreenShell<MermaidFullscreenData>({
    prefix: 'mermaid',
    store: mermaidFullscreenData,
    open: openMermaidFullscreen,
    close: closeMermaidFullscreen,
    openEvent: 'open-mermaid-fullscreen',
    copy: { getText: (data) => data.source, idle: 'Copy', copied: 'Copied' },
    render: (data) => {
      view.reset();
      parts.svgContainer.innerHTML = data.svg;
    },
    onClosed: () => {
      parts.svgContainer.innerHTML = '';
    },
  });

  if (!destroyShell) {
    viewListeners.abort();
    return () => {};
  }
  return () => {
    destroyShell();
    viewListeners.abort();
  };
}
