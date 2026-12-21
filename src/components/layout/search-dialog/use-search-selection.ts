import { useState } from 'react';
import { getSelectableItems } from './selectable-items';

const SELECTED_ATTR = 'data-selected';

export interface SearchSelection {
  /** Moves the keyboard highlight; stepping above the first item returns to the input. */
  move: (delta: 1 | -1) => void;
  /** Removes the highlight, e.g. when results change or the dialog closes. */
  clear: () => void;
  /** Activates the highlighted item. Returns false when nothing is highlighted. */
  activate: () => boolean;
}

/**
 * Keyboard selection over the rendered search results.
 *
 * The highlight is transient UI that is never rendered by React, so the index
 * and the highlighted node live here instead of in component state: arrow keys
 * do not re-render the dialog or its result list. The highlighted node itself
 * (not its index) is remembered, so a node that survives a re-render, such as
 * the load-more button, can never keep a stale `data-selected` mark.
 */
export function createSearchSelection(
  getItems: () => HTMLElement[],
  focusInput: () => void,
): SearchSelection {
  let index = -1;
  let marked: HTMLElement | null = null;

  const select = (items: HTMLElement[], nextIndex: number) => {
    marked?.removeAttribute(SELECTED_ATTR);
    index = nextIndex;
    marked = items[nextIndex] ?? null;
    marked?.setAttribute(SELECTED_ATTR, 'true');
  };

  return {
    move(delta) {
      const items = getItems();
      if (items.length === 0) return select(items, -1);

      const nextIndex = Math.max(-1, Math.min(index + delta, items.length - 1));
      select(items, nextIndex);
      if (marked) {
        marked.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        return;
      }
      focusInput();
    },
    clear() {
      select([], -1);
    },
    activate() {
      const items = getItems();
      const selected = items[index];
      if (!selected) return false;

      if (selected.classList.contains('pagefind-ui__button')) {
        // FIXED: The load-more button stays mounted while the next page loads;
        // unmark it so the next ArrowDown does not leave two highlighted items.
        select(items, -1);
        selected.click();
        return true;
      }

      // Dispatch the same link action as a pointer click so Astro owns navigation.
      selected
        .querySelector<HTMLAnchorElement>('.pagefind-ui__result-link')
        ?.click();
      return true;
    },
  };
}

function focusSearchInput() {
  document
    .querySelector<HTMLInputElement>('.pagefind-ui__search-input')
    ?.focus();
}

/** Stable selection controller for the lifetime of the search dialog. */
export function useSearchSelection(): SearchSelection {
  const [selection] = useState(() =>
    createSearchSelection(getSelectableItems, focusSearchInput),
  );
  return selection;
}
