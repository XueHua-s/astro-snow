import type { BlogPost } from '@/types/blog';
import { PostRankList } from './PostRankList';

interface Props {
  posts: BlogPost[];
  fallbackPosts?: BlogPost[];
  postIndexMap: Map<string, number>;
  /** Fallback rows continue the numbering of the list rendered before them. */
  fallbackStartRank?: number;
}

export default function RelatedPostList({
  posts,
  fallbackPosts = [],
  postIndexMap,
  fallbackStartRank = 6,
}: Props) {
  const hasRelatedPosts = posts.length > 0;

  return (
    <PostRankList
      title={hasRelatedPosts ? '相关文章' : ''}
      posts={hasRelatedPosts ? posts : fallbackPosts}
      postIndexMap={postIndexMap}
      startRank={hasRelatedPosts ? 1 : fallbackStartRank}
      listClassName={
        hasRelatedPosts ? undefined : '-mt-4 pt-12 md:-mt-5 md:pt-0'
      }
    />
  );
}
