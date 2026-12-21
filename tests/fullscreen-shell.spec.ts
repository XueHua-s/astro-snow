import { atom } from 'nanostores';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Minimal DOM doubles: the shell only needs ids, classes, dataset and listeners.
class FakeClassList {
  private readonly set: Set<string>;
  constructor(...names: string[]) {
    this.set = new Set(names);
  }
  add(name: string) {
    this.set.add(name);
  }
  remove(name: string) {
    this.set.delete(name);
  }
  contains(name: string) {
    return this.set.has(name);
  }
  replace(from: string, to: string) {
    if (!this.set.delete(from)) return false;
    this.set.add(to);
    return true;
  }
  toggle(name: string, force: boolean) {
    if (force) this.set.add(name);
    else this.set.delete(name);
    return force;
  }
}

class FakeTarget {
  private listeners = new Map<string, Set<(event: unknown) => void>>();
  addEventListener(
    type: string,
    listener: (event: unknown) => void,
    options?: { signal?: AbortSignal },
  ) {
    if (options?.signal?.aborted) return;
    const set = this.listeners.get(type) ?? new Set();
    set.add(listener);
    this.listeners.set(type, set);
    options?.signal?.addEventListener('abort', () => set.delete(listener));
  }
  dispatch(type: string, event: object = {}) {
    for (const listener of this.listeners.get(type) ?? []) listener(event);
  }
  count(type: string) {
    return this.listeners.get(type)?.size ?? 0;
  }
}

class FakeElement extends FakeTarget {
  classList: FakeClassList;
  dataset: Record<string, string> = {};
  textContent = '';
  constructor(...classes: string[]) {
    super();
    this.classList = new FakeClassList(...classes);
  }
}

const PARTS = [
  'overlay',
  'dialog',
  'content',
  'close',
  'copy',
  'copy-icon',
  'check-icon',
  'copy-text',
];

let elements: Map<string, FakeElement>;
let doc: FakeTarget & { body: { style: { overflow: string } } };
let win: FakeTarget;
let writeText: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.useFakeTimers();
  elements = new Map(
    PARTS.map((part) => [
      `demo-fullscreen-${part}`,
      new FakeElement(
        ...(part === 'overlay' || part === 'content' ? ['opacity-0'] : []),
        ...(part === 'check-icon' ? ['hidden'] : []),
      ),
    ]),
  );
  doc = Object.assign(new FakeTarget(), { body: { style: { overflow: '' } } });
  win = new FakeTarget();
  vi.stubGlobal(
    'document',
    Object.assign(doc, { getElementById: (id: string) => elements.get(id) }),
  );
  vi.stubGlobal('window', win);
  vi.stubGlobal('requestAnimationFrame', (cb: () => void) =>
    setTimeout(cb, 16),
  );
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
  writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const el = (part: string) => elements.get(`demo-fullscreen-${part}`)!;

async function setup(onClosed = vi.fn()) {
  const { createFullscreenShell } =
    await import('../src/lib/fullscreen/overlay-shell');
  const store = atom<{ text: string } | null>(null);
  const render = vi.fn();
  const destroy = createFullscreenShell({
    prefix: 'demo',
    store,
    open: (data) => store.set(data),
    close: () => store.set(null),
    openEvent: 'open-demo',
    copy: { getText: (data) => data.text, idle: 'Copy', copied: 'Copied' },
    render,
    onClosed,
  });
  return { store, render, onClosed, destroy: destroy! };
}

describe('fullscreen shell', () => {
  it('returns null when the dialog markup is missing', async () => {
    elements.delete('demo-fullscreen-copy-text');
    const { createFullscreenShell } =
      await import('../src/lib/fullscreen/overlay-shell');
    expect(
      createFullscreenShell({
        prefix: 'demo',
        store: atom(null),
        open: () => {},
        close: () => {},
        openEvent: 'open-demo',
        copy: { getText: () => '', idle: '', copied: '' },
        render: () => {},
      }),
    ).toBeNull();
  });

  it('does not touch the scroll lock for the initial null subscription', async () => {
    doc.body.style.overflow = 'auto';
    const { onClosed } = await setup();
    await vi.advanceTimersByTimeAsync(500);
    expect(doc.body.style.overflow).toBe('auto');
    expect(onClosed).not.toHaveBeenCalled();
  });

  it('opens, fades in, and releases its lock after the close animation', async () => {
    const { store, render, onClosed } = await setup();
    store.set({ text: 'a' });
    expect(render).toHaveBeenCalledWith({ text: 'a' });
    expect(el('dialog').dataset.state).toBe('open');
    expect(doc.body.style.overflow).toBe('hidden');
    await vi.advanceTimersByTimeAsync(16);
    expect(el('overlay').classList.contains('opacity-100')).toBe(true);

    doc.dispatch('keydown', { key: 'Escape' });
    expect(store.get()).toBeNull();
    await vi.advanceTimersByTimeAsync(199);
    expect(doc.body.style.overflow).toBe('hidden');
    await vi.advanceTimersByTimeAsync(1);
    expect(el('dialog').dataset.state).toBe('closed');
    expect(doc.body.style.overflow).toBe('');
    expect(onClosed).toHaveBeenCalledOnce();
  });

  it('a fast reopen cancels the pending close and keeps exactly one lock', async () => {
    const { store, onClosed } = await setup();
    store.set({ text: 'a' });
    store.set(null);
    store.set({ text: 'b' });
    await vi.advanceTimersByTimeAsync(500);
    expect(el('dialog').dataset.state).toBe('open');
    expect(onClosed).not.toHaveBeenCalled();
    store.set(null);
    await vi.advanceTimersByTimeAsync(200);
    expect(doc.body.style.overflow).toBe('');
  });

  it('opens from the window event and closes from the backdrop only', async () => {
    const { store } = await setup();
    win.dispatch('open-demo', { detail: { text: 'x' } });
    expect(store.get()).toEqual({ text: 'x' });
    el('dialog').dispatch('click', { target: el('content') });
    expect(store.get()).not.toBeNull();
    el('dialog').dispatch('click', { target: el('dialog') });
    expect(store.get()).toBeNull();
  });

  it('shows copy feedback, and drops a copy that resolves after a switch', async () => {
    const { store } = await setup();
    store.set({ text: 'first' });
    el('copy').dispatch('click');
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith('first');
    expect(el('copy-text').textContent).toBe('Copied');
    expect(el('copy-icon').classList.contains('hidden')).toBe(true);
    await vi.advanceTimersByTimeAsync(2000);
    expect(el('copy-text').textContent).toBe('Copy');

    el('copy').dispatch('click');
    store.set({ text: 'second' });
    await vi.advanceTimersByTimeAsync(0);
    expect(el('copy-text').textContent).toBe('Copy');
  });

  it('teardown releases the lock and every listener', async () => {
    const { store, destroy } = await setup();
    store.set({ text: 'a' });
    destroy();
    expect(doc.body.style.overflow).toBe('');
    expect(doc.count('keydown')).toBe(0);
    expect(win.count('open-demo')).toBe(0);
    expect(el('copy').count('click')).toBe(0);
  });
});
