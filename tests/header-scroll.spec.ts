import { describe, expect, it } from 'vitest';
import {
  SOLID_HEADER_HIDE_THRESHOLD,
  SOLID_HEADER_REVEAL_TOP,
  resolveSolidHeaderVisible,
} from '../src/hooks/useHeaderScroll';

describe('resolveSolidHeaderVisible', () => {
  it('stays visible at top and within the near-top reveal zone', () => {
    expect(
      resolveSolidHeaderVisible({
        currentScrollY: 0,
        lastScrollY: 0,
        wasVisible: true,
      }),
    ).toBe(true);

    expect(
      resolveSolidHeaderVisible({
        currentScrollY: SOLID_HEADER_REVEAL_TOP,
        lastScrollY: 0,
        wasVisible: false,
      }),
    ).toBe(true);
  });

  it('stays visible while scrolling down inside the hide threshold', () => {
    expect(
      resolveSolidHeaderVisible({
        currentScrollY: 40,
        lastScrollY: 0,
        wasVisible: true,
      }),
    ).toBe(true);

    expect(
      resolveSolidHeaderVisible({
        currentScrollY: SOLID_HEADER_HIDE_THRESHOLD,
        lastScrollY: 40,
        wasVisible: true,
      }),
    ).toBe(true);
  });

  it('collapses when scrolling down past the hide threshold', () => {
    expect(
      resolveSolidHeaderVisible({
        currentScrollY: SOLID_HEADER_HIDE_THRESHOLD + 1,
        lastScrollY: SOLID_HEADER_HIDE_THRESHOLD,
        wasVisible: true,
      }),
    ).toBe(false);

    expect(
      resolveSolidHeaderVisible({
        currentScrollY: 240,
        lastScrollY: 0,
        wasVisible: true,
      }),
    ).toBe(false);
  });

  it('reveals immediately when scrolling up from a collapsed position', () => {
    expect(
      resolveSolidHeaderVisible({
        currentScrollY: 360,
        lastScrollY: 400,
        wasVisible: false,
      }),
    ).toBe(true);

    expect(
      resolveSolidHeaderVisible({
        currentScrollY: 90,
        lastScrollY: 120,
        wasVisible: false,
      }),
    ).toBe(true);
  });

  it('preserves visibility on zero-delta trailing throttle callbacks', () => {
    expect(
      resolveSolidHeaderVisible({
        currentScrollY: 320,
        lastScrollY: 320,
        wasVisible: false,
      }),
    ).toBe(false);

    expect(
      resolveSolidHeaderVisible({
        currentScrollY: 320,
        lastScrollY: 320,
        wasVisible: true,
      }),
    ).toBe(true);
  });

  it('handles negative overscroll and non-finite inputs safely', () => {
    expect(
      resolveSolidHeaderVisible({
        currentScrollY: -24,
        lastScrollY: 0,
        wasVisible: false,
      }),
    ).toBe(true);

    expect(
      resolveSolidHeaderVisible({
        currentScrollY: Number.NaN,
        lastScrollY: 200,
        wasVisible: false,
      }),
    ).toBe(true);

    expect(
      resolveSolidHeaderVisible({
        currentScrollY: 120,
        lastScrollY: Number.POSITIVE_INFINITY,
        wasVisible: true,
      }),
    ).toBe(false);
  });
});
