import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bindPanZoom } from '../src/lib/fullscreen/pan-zoom';

type Listener = (event: Record<string, unknown>) => void;

function target() {
  const listeners = new Map<string, { fn: Listener; passive?: boolean }>();
  return {
    listeners,
    style: { transform: '' },
    textContent: '',
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 100 }),
    addEventListener: (
      type: string,
      fn: Listener,
      options: { passive?: boolean; signal: AbortSignal },
    ) => {
      listeners.set(type, { fn, passive: options.passive });
      options.signal.addEventListener('abort', () => listeners.delete(type));
    },
    fire: (type: string, event: Record<string, unknown> = {}) =>
      listeners.get(type)?.fn({ preventDefault: vi.fn(), ...event }),
  };
}

const touches = (...points: Array<[number, number]>) =>
  points.map(([clientX, clientY]) => ({ clientX, clientY }));

let viewport: ReturnType<typeof target>;
let content: ReturnType<typeof target>;
let zoomLevel: ReturnType<typeof target>;
let doc: ReturnType<typeof target>;
let controller: AbortController;

beforeEach(() => {
  viewport = target();
  content = target();
  zoomLevel = target();
  doc = target();
  vi.stubGlobal('document', doc);
  controller = new AbortController();
});

afterEach(() => vi.unstubAllGlobals());

function bind() {
  return bindPanZoom(
    {
      viewport: viewport as unknown as HTMLElement,
      content: content as unknown as HTMLElement,
      zoomLevel: zoomLevel as unknown as HTMLElement,
    },
    controller.signal,
  );
}

describe('Mermaid pan/zoom', () => {
  it('zooms toward the cursor and clamps between 50% and 500%', () => {
    bind();
    viewport.fire('wheel', { deltaY: -1, clientX: 100, clientY: 50 });
    expect(zoomLevel.textContent).toBe('110%');
    for (let i = 0; i < 40; i++) viewport.fire('wheel', { deltaY: -1 });
    expect(zoomLevel.textContent).toBe('500%');
    for (let i = 0; i < 40; i++) viewport.fire('wheel', { deltaY: 1 });
    expect(zoomLevel.textContent).toBe('50%');
  });

  it('only cancels native behavior where it must (passive flags)', () => {
    bind();
    expect(viewport.listeners.get('wheel')?.passive).toBe(false);
    expect(viewport.listeners.get('touchmove')?.passive).toBe(false);
    expect(doc.listeners.get('mousemove')?.passive).toBe(true);
    expect(doc.listeners.get('mouseup')?.passive).toBe(true);
  });

  it('pans while the primary button is held', () => {
    bind();
    viewport.fire('mousedown', { button: 2, clientX: 0, clientY: 0 });
    doc.fire('mousemove', { clientX: 30, clientY: 40 });
    expect(content.style.transform).toBe('');

    viewport.fire('mousedown', { button: 0, clientX: 0, clientY: 0 });
    doc.fire('mousemove', { clientX: 30, clientY: 40 });
    expect(content.style.transform).toBe('translate(30px, 40px) scale(1)');
    doc.fire('mouseup');
    doc.fire('mousemove', { clientX: 90, clientY: 90 });
    expect(content.style.transform).toBe('translate(30px, 40px) scale(1)');
  });

  it('pinches relative to the starting distance', () => {
    bind();
    viewport.fire('touchstart', { touches: touches([0, 0], [100, 0]) });
    viewport.fire('touchmove', { touches: touches([0, 0], [200, 0]) });
    expect(zoomLevel.textContent).toBe('200%');
  });

  it('a zero-distance pinch start cannot poison the scale with NaN', () => {
    bind();
    viewport.fire('touchstart', { touches: touches([10, 10], [10, 10]) });
    viewport.fire('touchmove', { touches: touches([0, 0], [100, 0]) });
    viewport.fire('touchmove', { touches: touches([0, 0], [150, 0]) });
    expect(zoomLevel.textContent).toBe('150%');
    expect(content.style.transform).not.toContain('NaN');
  });

  it('reset returns to 100% and abort removes every listener', () => {
    const { reset } = bind();
    viewport.fire('wheel', { deltaY: -1, clientX: 0, clientY: 0 });
    reset();
    expect(content.style.transform).toBe('translate(0px, 0px) scale(1)');
    expect(zoomLevel.textContent).toBe('100%');
    controller.abort();
    expect(viewport.listeners.size + doc.listeners.size).toBe(0);
  });
});
