import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import FriendRequestForm from '../src/components/friends/FriendRequestForm';
import {
  scrollPageTo,
  SeriesNavigation,
} from '../src/components/post/SeriesNavigation';
import { Segmented } from '../src/components/ui/segmented';

const prevPost = { key: 'a', title: 'Previous', href: '/blog/post/1' };
const nextPost = { key: 'b', title: 'Next', href: '/blog/post/3' };

function stubScrollEnvironment(matchMedia?: (query: string) => unknown) {
  const scrollTo = vi.fn();
  vi.stubGlobal('window', { scrollTo, matchMedia });
  vi.stubGlobal('document', {
    documentElement: { scrollHeight: 4321 },
    body: { scrollHeight: 10 },
  });
  return scrollTo;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('SeriesNavigation', () => {
  it('renders nothing when the post has no series neighbours', () => {
    const html = renderToStaticMarkup(
      createElement(SeriesNavigation, { prevPost: null, nextPost: null }),
    );
    expect(html).toBe('');
  });

  it('links both neighbours and keeps a placeholder for a missing side', () => {
    const both = renderToStaticMarkup(
      createElement(SeriesNavigation, { prevPost, nextPost }),
    );
    expect(both).toContain('href="/blog/post/1"');
    expect(both).toContain('href="/blog/post/3"');
    expect(both).toContain('justify-end text-right');

    const onlyNext = renderToStaticMarkup(
      createElement(SeriesNavigation, { prevPost: null, nextPost }),
    );
    expect(onlyNext).not.toContain('/blog/post/1');
    expect(onlyNext).toContain('<div class="max-w-[45%] flex-1"></div>');
  });

  it('scrolls the root scroller smoothly by default', () => {
    const scrollTo = stubScrollEnvironment(() => ({ matches: false }));
    scrollPageTo('bottom');
    expect(scrollTo).toHaveBeenCalledWith({ top: 4321, behavior: 'smooth' });
  });

  it('jumps instantly for reduced motion and tolerates missing matchMedia', () => {
    const reduced = stubScrollEnvironment(() => ({ matches: true }));
    scrollPageTo('top');
    expect(reduced).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });

    const legacy = stubScrollEnvironment(undefined);
    scrollPageTo('top');
    expect(legacy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });
});

describe('Segmented', () => {
  const options = [
    { label: 'Info', value: 'info' },
    null,
    { label: 'Series', value: 'series' },
  ];

  it('marks only the selected option and shows only its label', () => {
    const html = renderToStaticMarkup(
      createElement(Segmented<string>, {
        options,
        defaultValue: 'series',
        label: 'Panel',
      }),
    );
    expect(html).toContain('aria-label="Panel"');
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toMatch(
      /data-segment-value="series"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-segment-value="series"/,
    );
    expect(html).toContain('>Series</span>');
    expect(html).not.toContain('>Info</span>');
  });

  it('falls back to the first option when no value is provided', () => {
    const html = renderToStaticMarkup(
      createElement(Segmented<string>, { options: [null, ...options] }),
    );
    // Leading null placeholders are skipped when choosing the default.
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toContain('>Info</span>');
  });
});

describe('FriendRequestForm', () => {
  it('previews placeholder YAML and binds both colour inputs to one field', () => {
    const html = renderToStaticMarkup(createElement(FriendRequestForm));
    expect(html).toContain('site: &quot;站点名称&quot;');
    expect(html).toContain('color: &quot;#ffc0cb&quot;');
    expect(html.match(/name="color"/g)).toHaveLength(2);
    expect(html).toContain('type="button"');
    expect(html).toContain('复制配置');
  });
});
