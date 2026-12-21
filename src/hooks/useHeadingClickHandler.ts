/**
 * useHeadingClickHandler Hook
 *
 * 处理 TOC 中标题点击的可复用 hook。
 * 滚动到对应标题并管理手风琴展开状态。
 *
 * @example
 * ```tsx
 * function TableOfContents() {
 *   const headings = useHeadingTree();
 *   const { expandedIds, setExpandedIds } = useExpandedState({ headings, activeId });
 *
 *   const handleHeadingClick = useHeadingClickHandler({
 *     headings,
 *     setExpandedIds,
 *   });
 *
 *   return <HeadingList onHeadingClick={handleHeadingClick} />;
 * }
 * ```
 */

import { useCallback } from 'react';
import { expandHeadingPath, type Heading } from './useHeadingTree';
import { getArticleHeadings } from './useHeadingTree/dom-store';

export interface UseHeadingClickHandlerOptions {
  /** 层级化的标题树 */
  headings: Heading[];
  /** 展开状态的 setter */
  setExpandedIds: React.Dispatch<React.SetStateAction<Set<string>>>;
}

/**
 * 处理标题点击，滚动到对应位置并更新手风琴展开状态
 *
 * @param options - 配置选项
 * @returns 标题点击处理函数
 */
export function useHeadingClickHandler({
  headings,
  setExpandedIds,
}: UseHeadingClickHandlerOptions): (id: string) => void {
  return useCallback(
    (id: string) => {
      const element = getArticleHeadings().find(
        (heading) => heading.id === id,
      )?.element;
      if (!element) return;

      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.location.hash !== `#${id}`) {
        history.pushState(null, '', `#${id}`);
      }

      // FIXED: Same accordion rule as useExpandedState; the pure helper returns
      // `prev` untouched when nothing needs to expand, skipping a re-render.
      setExpandedIds((prev) => expandHeadingPath(prev, headings, id));
    },
    [headings, setExpandedIds],
  );
}
