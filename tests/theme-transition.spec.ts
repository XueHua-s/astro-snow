import { afterEach, describe, expect, it, vi } from 'vitest';
import { runThemeTransition } from '../src/components/theme/theme-transition';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function deferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function mockDocument(withViewTransitions = true) {
  const classes = new Set<string>();
  const properties = new Map<string, string>();
  const transitions: Array<{
    update: () => void;
    ready: ReturnType<typeof deferred>;
    finished: ReturnType<typeof deferred>;
  }> = [];
  const doc = {
    documentElement: {
      classList: {
        add: (name: string) => classes.add(name),
        remove: (name: string) => classes.delete(name),
      },
      style: {
        setProperty: (name: string, value: string) =>
          properties.set(name, value),
      },
    },
    ...(withViewTransitions && {
      startViewTransition(update: () => void) {
        const transition = { update, ready: deferred(), finished: deferred() };
        transitions.push(transition);
        return {
          ready: transition.ready.promise,
          finished: transition.finished.promise,
        };
      },
    }),
  };
  return { doc: doc as unknown as Document, classes, properties, transitions };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('runThemeTransition', () => {
  it('sets the origin up front and lets only the newest switch clear the class', async () => {
    const browser = mockDocument();
    const apply = vi.fn();

    runThemeTransition(apply, { x: 10, y: 20 }, browser.doc);
    expect(browser.properties.get('--x')).toBe('10px');
    expect(browser.properties.get('--y')).toBe('20px');
    expect(browser.classes.has('theme-transition')).toBe(true);

    runThemeTransition(apply, { x: 30, y: 40 }, browser.doc);
    expect(browser.properties.get('--x')).toBe('30px');
    const [skipped, latest] = browser.transitions;

    // The superseded transition is skipped: ready rejects, finished resolves.
    skipped.ready.reject(new DOMException('Skipped', 'AbortError'));
    skipped.finished.resolve();
    await flush();
    expect(browser.classes.has('theme-transition')).toBe(true);

    latest.finished.reject(new Error('update failed'));
    await flush();
    expect(browser.classes.has('theme-transition')).toBe(false);
  });

  it('applies immediately and cleans up after a delay without view transitions', () => {
    vi.useFakeTimers();
    const browser = mockDocument(false);
    const apply = vi.fn();

    runThemeTransition(apply, { x: 0, y: 0 }, browser.doc);
    expect(apply).toHaveBeenCalledTimes(1);
    expect(browser.classes.has('theme-transition')).toBe(true);
    vi.advanceTimersByTime(100);
    expect(browser.classes.has('theme-transition')).toBe(false);
  });

  it('falls back to a direct switch when starting the transition throws', () => {
    const browser = mockDocument();
    const error = new Error('invalid state');
    const doc = browser.doc as Document & { startViewTransition: () => never };
    doc.startViewTransition = () => {
      throw error;
    };
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const apply = vi.fn();

    runThemeTransition(apply, { x: 0, y: 0 }, doc);
    expect(apply).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith('Theme transition error:', error);
    expect(browser.classes.has('theme-transition')).toBe(false);
  });
});
