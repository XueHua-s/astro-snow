export interface CodeBlockInfo {
  element: HTMLElement;
  language: string;
  code: string;
  codeHTML: string;
  preClassName: string;
  preStyle: string;
  codeClassName: string;
}

const LANGUAGE_CLASS_PREFIX = 'language-';

function languageFrom(
  preElement: HTMLElement,
  codeElement: Element | null,
): string {
  if (preElement.classList.contains('mermaid')) return 'mermaid';

  const dataLang = preElement.getAttribute('data-language');
  if (dataLang) return dataLang;

  for (const cls of codeElement?.classList ?? []) {
    if (cls.startsWith(LANGUAGE_CLASS_PREFIX))
      return cls.slice(LANGUAGE_CLASS_PREFIX.length);
  }
  return 'text';
}

/**
 * Read everything the toolbar and fullscreen view need from one `<pre>`,
 * querying its `<code>` child once instead of once per field.
 */
export function readCodeBlock(preElement: HTMLElement): CodeBlockInfo {
  const codeElement = preElement.querySelector('code');
  return {
    element: preElement,
    language: languageFrom(preElement, codeElement),
    code: codeElement?.textContent || '',
    codeHTML: codeElement?.innerHTML || '',
    preClassName: preElement.className,
    preStyle: preElement.getAttribute('style') || '',
    codeClassName: codeElement?.className || '',
  };
}

export function extractLanguage(preElement: HTMLElement): string {
  return languageFrom(preElement, preElement.querySelector('code'));
}

export function extractCode(preElement: HTMLElement): string {
  return preElement.querySelector('code')?.textContent || '';
}

export function extractCodeHTML(preElement: HTMLElement): string {
  return preElement.querySelector('code')?.innerHTML || '';
}

export function extractPreClassName(preElement: HTMLElement): string {
  return preElement.className;
}

export function extractPreStyle(preElement: HTMLElement): string {
  return preElement.getAttribute('style') || '';
}

export function extractCodeClassName(preElement: HTMLElement): string {
  return preElement.querySelector('code')?.className || '';
}
