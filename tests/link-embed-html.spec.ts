import { describe, expect, it, vi } from 'vitest';
import {
  sanitizeText,
  sanitizeUrl,
} from '../src/lib/markdown/remark-link-embed/sanitize';
import {
  generateCodePenEmbedHTML,
  generateLinkPreviewHTML,
} from '../src/lib/markdown/remark-link-embed/html';

const ATTRIBUTE_BREAKOUT = /"\s*on\w+=/i;

describe('link-embed sanitizers', () => {
  it('strips tags and escapes quotes so text is attribute-safe', () => {
    expect(sanitizeText(`a" onmouseover="x' <b>bold</b> & c`)).toBe(
      'a&quot; onmouseover=&quot;x&#39; bold &amp; c',
    );
  });

  it('keeps ordinary http(s) URLs readable', () => {
    expect(sanitizeUrl('https://example.com/a?b=1&c=2')).toBe(
      'https://example.com/a?b=1&amp;c=2',
    );
  });

  it('rejects unsafe protocols and unparsable input', () => {
    expect(sanitizeUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeUrl('data:text/html,<p>x</p>')).toBe('');
    expect(sanitizeUrl('not a url')).toBe('');
  });

  it('escapes quotes inside otherwise valid URLs', () => {
    expect(sanitizeUrl('https://e.com/x.png" onerror="alert(1)')).not.toMatch(
      ATTRIBUTE_BREAKOUT,
    );
  });
});

describe('link preview HTML', () => {
  it('cannot be broken out of by hostile remote Open Graph metadata', () => {
    const html = generateLinkPreviewHTML({
      originUrl: 'https://example.com/post',
      url: 'https://example.com/post',
      title: 'Title" onmouseover="alert(1)',
      description: '<script>alert(2)</script>desc',
      image: 'https://evil.test/a.png" onerror="alert(3)',
      logo: 'javascript:alert(4)',
    });

    expect(html).not.toMatch(ATTRIBUTE_BREAKOUT);
    expect(html).not.toContain('<script');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('data-state="success"');
    expect(html).toContain('Title&quot; onmouseover=&quot;alert(1)');
  });

  it('escapes the visible origin URL instead of interpolating raw HTML', () => {
    const originUrl = 'https://example.com/<img src=x onerror=alert(1)>';
    const html = generateLinkPreviewHTML({
      originUrl,
      url: 'https://example.com/',
      title: 'Ok',
    });
    expect(html).not.toContain('<img src=x');
  });

  it('falls back to the error card when the fetch failed', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const html = generateLinkPreviewHTML({
      originUrl: 'https://github.com/owner/repo',
      url: 'https://github.com/owner/repo',
      error: 'Request timeout',
    });
    expect(html).toContain('data-state="error"');
    expect(html).toContain('GitHub - owner/repo');
    vi.restoreAllMocks();
  });

  it('keeps CodePen embeds attribute-safe', () => {
    const html = generateCodePenEmbedHTML(
      'user"x',
      'pen',
      'https://codepen.io/u/pen/p',
    );
    expect(html).toContain('data-user="user&quot;x"');
  });
});
