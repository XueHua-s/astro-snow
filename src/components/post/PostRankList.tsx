import type { BlogPost } from '@/types/blog';
import { cn } from '@/lib/utils';
import { getPostHref, getPostLastCategory } from '@lib/content';

interface PostRankListProps {
  /** Empty titles keep the column aligned but are hidden from assistive tech. */
  title: string;
  posts: BlogPost[];
  postIndexMap: Map<string, number>;
  /** Rank of the first row, so a continued list keeps counting. */
  startRank?: number;
  listClassName?: string;
}

/**
 * FIXED: Random and related footers shared a copy of this row markup and its
 * href/category rules; one deep module now owns them.
 */
export function PostRankList({
  title,
  posts,
  postIndexMap,
  startRank = 1,
  listClassName,
}: PostRankListProps) {
  return (
    <div className="flex flex-col gap-4">
      <h2
        className="text-foreground/80 text-2xl font-semibold"
        aria-hidden={title ? undefined : true}>
        {title}
      </h2>
      {posts.length > 0 ? (
        <div className={cn('flex flex-col gap-2', listClassName)}>
          {posts.map((post, index) => {
            const category = getPostLastCategory(post);
            return (
              <a
                key={post.id}
                href={getPostHref(post, postIndexMap)}
                className="material-row group flex gap-3 rounded-md p-2 text-sm hover:text-primary">
                <span className="text-foreground/30 shrink-0 font-mono">
                  {index + startRank}
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  {category.name ? (
                    <div className="text-foreground/50 truncate text-xs">
                      {category.name}
                    </div>
                  ) : null}
                  <div className="text-foreground/80 group-hover:text-primary line-clamp-2 transition-colors">
                    {post.data.title}
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export default PostRankList;
