import { describe, expect, it, vi } from 'vitest';
import { createSearchSelection } from '../src/components/layout/search-dialog/use-search-selection';

interface FakeItem {
  attrs: Map<string, string>;
  isButton: boolean;
  click: ReturnType<typeof vi.fn>;
  linkClick: ReturnType<typeof vi.fn>;
  scrollIntoView: ReturnType<typeof vi.fn>;
}

function fakeItem(isButton = false) {
  const item: FakeItem = {
    attrs: new Map(),
    isButton,
    click: vi.fn(),
    linkClick: vi.fn(),
    scrollIntoView: vi.fn(),
  };
  const element = {
    setAttribute: (name: string, value: string) => item.attrs.set(name, value),
    removeAttribute: (name: string) => item.attrs.delete(name),
    scrollIntoView: item.scrollIntoView,
    click: item.click,
    classList: {
      contains: (name: string) => isButton && name === 'pagefind-ui__button',
    },
    querySelector: () => (isButton ? null : { click: item.linkClick }),
  } as unknown as HTMLElement;
  return { item, element };
}

const selected = (items: { item: FakeItem }[]) =>
  items.filter(({ item }) => item.attrs.get('data-selected') === 'true').length;

describe('createSearchSelection', () => {
  it('moves through results and activates the highlighted link', () => {
    const items = [fakeItem(), fakeItem()];
    const focusInput = vi.fn();
    const selection = createSearchSelection(
      () => items.map(({ element }) => element),
      focusInput,
    );

    selection.move(1);
    selection.move(1);
    selection.move(1); // Clamped at the last item.
    expect(items[1].item.attrs.get('data-selected')).toBe('true');
    expect(selected(items)).toBe(1);
    expect(items[1].item.scrollIntoView).toHaveBeenCalled();

    expect(selection.activate()).toBe(true);
    expect(items[1].item.linkClick).toHaveBeenCalledTimes(1);

    selection.move(-1);
    selection.move(-1);
    expect(selected(items)).toBe(0);
    expect(focusInput).toHaveBeenCalledTimes(1);
  });

  it('does not activate anything when nothing is highlighted', () => {
    const items = [fakeItem()];
    const selection = createSearchSelection(
      () => items.map(({ element }) => element),
      vi.fn(),
    );
    expect(selection.activate()).toBe(false);

    selection.move(1);
    selection.clear();
    expect(selected(items)).toBe(0);
    expect(selection.activate()).toBe(false);
    expect(items[0].item.linkClick).not.toHaveBeenCalled();
  });

  it('never leaves a stale mark on a load-more button that stays mounted', () => {
    const results = [fakeItem()];
    const more = fakeItem(true);
    let items = [...results, more];
    const selection = createSearchSelection(
      () => items.map(({ element }) => element),
      vi.fn(),
    );

    selection.move(1);
    selection.move(1);
    expect(more.item.attrs.get('data-selected')).toBe('true');
    expect(selection.activate()).toBe(true);
    expect(more.item.click).toHaveBeenCalledTimes(1);

    // The next page renders new results while the same button node survives.
    items = [...results, fakeItem(), more];
    selection.move(1);
    expect(selected(items)).toBe(1);
    expect(results[0].item.attrs.get('data-selected')).toBe('true');
    expect(more.item.attrs.has('data-selected')).toBe(false);
  });

  it('unmarks a node that was removed when the results change', () => {
    const stale = fakeItem();
    let items = [stale];
    const selection = createSearchSelection(
      () => items.map(({ element }) => element),
      vi.fn(),
    );
    selection.move(1);
    items = [];
    selection.move(1);
    expect(stale.item.attrs.has('data-selected')).toBe(false);
    expect(selection.activate()).toBe(false);
  });
});
