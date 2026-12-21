import sanitizeHtml from 'sanitize-html';

const STRIP_ALL_TAGS: sanitizeHtml.IOptions = {
  allowedTags: [],
  allowedAttributes: {},
};
const QUOTE_RE = /["']/g;
const QUOTE_ENTITIES: Record<string, string> = { '"': '&quot;', "'": '&#39;' };
const SAFE_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * Strip markup and escape every HTML-significant character, so the result is
 * safe both as element text and inside a double- or single-quoted attribute.
 */
export function sanitizeText(text: string): string {
  // FIXED: sanitize-html leaves quotes untouched in text, which let remote OG
  // titles/images break out of `alt`, `aria-label`, `href` and `src` attributes.
  return sanitizeHtml(text, STRIP_ALL_TAGS).replace(
    QUOTE_RE,
    (quote) => QUOTE_ENTITIES[quote],
  );
}

/** Return an attribute-safe http(s) URL, or an empty string for anything else. */
export function sanitizeUrl(url: string): string {
  if (!URL.canParse(url)) return '';
  if (!SAFE_PROTOCOLS.has(new URL(url).protocol)) return '';
  return sanitizeText(url);
}
