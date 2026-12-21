/**
 * Circular-reveal theme switch built on the View Transitions API.
 *
 * Owns the `theme-transition` class on `<html>`, which gates the reveal
 * keyframes in `styles/theme/theme-transition.css` and pauses competing CSS
 * transitions. Only the most recent switch may clear that class: starting a
 * second view transition skips the first, and the skipped one's `finished`
 * promise must not strip the class out from under the running animation.
 */

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => ViewTransitionLike;
};

export interface RevealOrigin {
  x: number;
  y: number;
}

const TRANSITION_CLASS = 'theme-transition';
/** Fallback cleanup delay; long enough for the class-gated styles to apply. */
const FALLBACK_CLEANUP_MS = 100;

let latestSwitch = 0;

export function runThemeTransition(
  applyTheme: () => void,
  origin: RevealOrigin,
  doc: Document = document,
): void {
  const root = doc.documentElement;
  const switchId = ++latestSwitch;
  const finish = () => {
    // FIXED: A superseded (skipped) transition leaves the class to the newest one.
    if (switchId === latestSwitch) root.classList.remove(TRANSITION_CLASS);
  };

  // FIXED: Publish the reveal origin before the transition starts, so the
  // keyframes never resolve `var(--x)` / `var(--y)` from the previous click.
  root.style.setProperty('--x', `${origin.x}px`);
  root.style.setProperty('--y', `${origin.y}px`);
  root.classList.add(TRANSITION_CLASS);

  const startViewTransition = (doc as ViewTransitionDocument)
    .startViewTransition;
  if (!startViewTransition) {
    applyTheme();
    setTimeout(finish, FALLBACK_CLEANUP_MS);
    return;
  }

  let transition: ViewTransitionLike;
  try {
    transition = startViewTransition.call(doc, applyTheme);
  } catch (error) {
    console.error('Theme transition error:', error);
    applyTheme();
    finish();
    return;
  }

  // `ready` rejects when this transition is skipped by a newer one; that is
  // expected, but it must be handled to avoid an unhandled rejection.
  transition.ready.catch(() => {});
  transition.finished.then(finish, finish);
}
