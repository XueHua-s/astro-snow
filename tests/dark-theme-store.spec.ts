import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getIsDarkTheme,
  subscribeToDarkTheme,
} from '../src/hooks/useIsDarkTheme';

afterEach(() => {
  vi.unstubAllGlobals();
});

function mockDocument(initialClasses: string[] = []) {
  const classes = new Set(initialClasses);
  const observers: Array<{
    notify: () => void;
    observe: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  }> = [];

  vi.stubGlobal('document', {
    documentElement: {
      classList: { contains: (name: string) => classes.has(name) },
    },
  });
  vi.stubGlobal(
    'MutationObserver',
    class {
      observe = vi.fn();
      disconnect = vi.fn();
      constructor(notify: () => void) {
        observers.push({
          notify,
          observe: this.observe,
          disconnect: this.disconnect,
        });
      }
    },
  );

  return {
    observers,
    setClass(name: string, enabled: boolean) {
      if (enabled) classes.add(name);
      else classes.delete(name);
      observers.forEach((observer) => observer.notify());
    },
  };
}

describe('dark theme store', () => {
  it('shares one observer and only notifies when the dark flag flips', () => {
    const browser = mockDocument();
    const first = vi.fn();
    const second = vi.fn();
    const unsubscribeFirst = subscribeToDarkTheme(first);
    const unsubscribeSecond = subscribeToDarkTheme(second);

    expect(browser.observers).toHaveLength(1);
    expect(browser.observers[0].observe).toHaveBeenCalledTimes(1);

    browser.setClass('theme-transition', true);
    expect(first).not.toHaveBeenCalled();

    browser.setClass('dark', true);
    expect(getIsDarkTheme()).toBe(true);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);

    unsubscribeFirst();
    unsubscribeFirst();
    expect(browser.observers[0].disconnect).not.toHaveBeenCalled();
    unsubscribeSecond();
    expect(browser.observers[0].disconnect).toHaveBeenCalledTimes(1);
  });

  it('re-reads the theme when resubscribing after the observer was released', () => {
    const browser = mockDocument(['dark']);
    const listener = vi.fn();
    subscribeToDarkTheme(vi.fn())();

    // Changed while nobody was observing; the new baseline must be fresh.
    browser.setClass('dark', false);
    const unsubscribe = subscribeToDarkTheme(listener);
    expect(browser.observers).toHaveLength(2);
    browser.setClass('theme-transition', true);
    expect(listener).not.toHaveBeenCalled();
    browser.setClass('dark', true);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});
