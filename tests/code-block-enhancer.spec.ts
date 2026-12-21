import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bindCopyButton,
  createCopyCheckmarkSvg,
} from '../src/lib/code-block-enhancer/clipboard';
import { readCodeBlock } from '../src/lib/code-block-enhancer/extractors';

function fakeButton(icon = '<svg>copy</svg>') {
  const classes = new Set<string>();
  const listeners: Array<() => void> = [];
  return {
    innerHTML: icon,
    classList: {
      add: (name: string) => classes.add(name),
      remove: (name: string) => classes.delete(name),
      has: (name: string) => classes.has(name),
    },
    addEventListener: (
      _type: string,
      listener: () => void,
      options?: { signal?: AbortSignal },
    ) => {
      listeners.push(listener);
      options?.signal?.addEventListener('abort', () =>
        listeners.splice(listeners.indexOf(listener), 1),
      );
    },
    click: () => listeners.forEach((listener) => listener()),
    listenerCount: () => listeners.length,
  };
}

const maskId = (svg: string) => /mask id="([^"]+)"/.exec(svg)?.[1];

describe('copy buttons', () => {
  let writeText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('gives every checkmark a unique mask id, even in the same millisecond', () => {
    vi.setSystemTime(0);
    const ids = new Set(
      Array.from({ length: 5 }, () => maskId(createCopyCheckmarkSvg('x'))),
    );
    expect(ids.size).toBe(5);
  });

  it('copies, shows the checkmark and restores the icon after 2s', async () => {
    const button = fakeButton();
    const onCopied = vi.fn();
    bindCopyButton(button as unknown as Element, 'code', {
      checkmarkPrefix: 'c',
      onCopied,
    });

    button.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith('code');
    expect(onCopied).toHaveBeenCalledWith('code');
    expect(button.classList.has('copied')).toBe(true);
    expect(button.innerHTML).toContain('<mask');

    await vi.advanceTimersByTimeAsync(2000);
    expect(button.classList.has('copied')).toBe(false);
    expect(button.innerHTML).toBe('<svg>copy</svg>');
  });

  it('a second click restarts the feedback window instead of ending it early', async () => {
    const button = fakeButton();
    bindCopyButton(button as unknown as Element, 'code', {
      checkmarkPrefix: 'c',
    });

    button.click();
    await vi.advanceTimersByTimeAsync(1500);
    button.click();
    await vi.advanceTimersByTimeAsync(1000);
    expect(button.classList.has('copied')).toBe(true);
    await vi.advanceTimersByTimeAsync(1000);
    expect(button.innerHTML).toBe('<svg>copy</svg>');
  });

  it('shows nothing when both clipboard paths fail', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    vi.stubGlobal('document', {
      createElement: () => {
        throw new Error('no DOM');
      },
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const button = fakeButton();
    const onCopied = vi.fn();
    bindCopyButton(button as unknown as Element, 'code', {
      checkmarkPrefix: 'c',
      onCopied,
    });

    button.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(onCopied).not.toHaveBeenCalled();
    expect(button.classList.has('copied')).toBe(false);
  });

  it('abort removes the listener and restores pending feedback', async () => {
    const controller = new AbortController();
    const button = fakeButton();
    bindCopyButton(button as unknown as Element, 'code', {
      checkmarkPrefix: 'c',
      signal: controller.signal,
    });

    button.click();
    await vi.advanceTimersByTimeAsync(0);
    controller.abort();
    expect(button.listenerCount()).toBe(0);
    expect(button.innerHTML).toBe('<svg>copy</svg>');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('never binds to an already aborted signal', () => {
    const button = fakeButton();
    bindCopyButton(button as unknown as Element, 'code', {
      checkmarkPrefix: 'c',
      signal: AbortSignal.abort(),
    });
    expect(button.listenerCount()).toBe(0);
  });
});

describe('readCodeBlock', () => {
  function pre({
    preClasses = [] as string[],
    attrs = {} as Record<string, string>,
    code = null as null | { className: string; text: string; html: string },
  }) {
    const querySelector = vi.fn(() =>
      code
        ? {
            className: code.className,
            classList: code.className.split(' ').filter(Boolean),
            textContent: code.text,
            innerHTML: code.html,
          }
        : null,
    );
    const element = {
      className: preClasses.join(' '),
      classList: { contains: (name: string) => preClasses.includes(name) },
      getAttribute: (name: string) => attrs[name] ?? null,
      querySelector,
    };
    return { element: element as unknown as HTMLElement, querySelector };
  }

  it('reads every field with a single <code> lookup', () => {
    const { element, querySelector } = pre({
      preClasses: ['shiki'],
      attrs: { style: 'color: red' },
      code: { className: 'x language-ts', text: 'let a', html: '<i>let</i> a' },
    });
    expect(readCodeBlock(element)).toEqual({
      element,
      language: 'ts',
      code: 'let a',
      codeHTML: '<i>let</i> a',
      preClassName: 'shiki',
      preStyle: 'color: red',
      codeClassName: 'x language-ts',
    });
    expect(querySelector).toHaveBeenCalledOnce();
  });

  it('prefers mermaid and data-language, and falls back to text', () => {
    expect(
      readCodeBlock(pre({ preClasses: ['mermaid'] }).element).language,
    ).toBe('mermaid');
    expect(
      readCodeBlock(pre({ attrs: { 'data-language': 'py' } }).element).language,
    ).toBe('py');
    const empty = readCodeBlock(pre({}).element);
    expect(empty).toMatchObject({ language: 'text', code: '', preStyle: '' });
  });
});
