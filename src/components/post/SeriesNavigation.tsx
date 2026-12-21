/**
 * SeriesNavigation - 系列文章上一篇/下一篇导航
 */
import { cn } from '@lib/utils';
import {
  RiArrowDownSLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiArrowUpSLine,
} from 'react-icons/ri';
import type { PostLinkItem } from '@lib/content/posts/types';

interface SeriesNavigationProps {
  prevPost: PostLinkItem | null;
  nextPost: PostLinkItem | null;
  className?: string;
}

const POST_LINK_CLASS = cn(
  'group flex items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors',
  'hover:bg-accent text-muted-foreground hover:text-primary',
  'max-w-[45%] min-w-0 flex-1',
);
const NEXT_POST_LINK_CLASS = cn(POST_LINK_CLASS, 'justify-end text-right');
const SCROLL_BUTTON_CLASS = cn(
  'flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 transition-colors',
  'hover:bg-accent text-muted-foreground hover:text-primary text-xs',
);
const POST_LINK_PLACEHOLDER = <div className="max-w-[45%] flex-1" />;

/**
 * FIXED: Read the motion preference at click time so reduced-motion users get
 * an instant jump, and measure the root scroller instead of `<body>`.
 */
export function scrollPageTo(edge: 'top' | 'bottom') {
  const reduceMotion = window.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  window.scrollTo({
    top: edge === 'top' ? 0 : document.documentElement.scrollHeight,
    behavior: reduceMotion ? 'auto' : 'smooth',
  });
}

const scrollToTop = () => scrollPageTo('top');
const scrollToBottom = () => scrollPageTo('bottom');

export function SeriesNavigation({
  prevPost,
  nextPost,
  className,
}: SeriesNavigationProps) {
  if (!prevPost && !nextPost) {
    return null;
  }

  return (
    <div
      className={cn(
        'border-border mt-4 flex flex-col gap-3 border-t pt-4 md:mt-0 md:pt-2',
        className,
      )}>
      {/* 文章导航 */}
      <div className="flex items-center justify-between gap-2">
        {/* 上一篇 */}
        {prevPost ? (
          <a
            href={prevPost.href}
            className={POST_LINK_CLASS}
            title={prevPost.title}
            suppressHydrationWarning>
            <RiArrowLeftSLine className="h-4 w-4 shrink-0" />
            <span className="truncate text-xs">{prevPost.title}</span>
          </a>
        ) : (
          POST_LINK_PLACEHOLDER
        )}

        {/* 下一篇 */}
        {nextPost ? (
          <a
            href={nextPost.href}
            className={NEXT_POST_LINK_CLASS}
            title={nextPost.title}
            suppressHydrationWarning>
            <span className="truncate text-xs">{nextPost.title}</span>
            <RiArrowRightSLine className="h-4 w-4 shrink-0" />
          </a>
        ) : (
          POST_LINK_PLACEHOLDER
        )}
      </div>

      {/* 回到顶部和滚到底部 */}
      <div className="flex justify-center gap-2">
        <button
          type="button"
          onClick={scrollToTop}
          className={SCROLL_BUTTON_CLASS}
          title="回到顶部"
          aria-label="回到顶部"
          suppressHydrationWarning>
          <RiArrowUpSLine className="h-4 w-4" />
          回到顶部
        </button>
        <button
          type="button"
          onClick={scrollToBottom}
          className={SCROLL_BUTTON_CLASS}
          title="滚到底部"
          aria-label="滚到底部"
          suppressHydrationWarning>
          <RiArrowDownSLine className="h-4 w-4" />
          滚到底部
        </button>
      </div>
    </div>
  );
}
