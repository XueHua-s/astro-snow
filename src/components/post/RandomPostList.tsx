import type { BlogPost } from '@/types/blog';
import { PostRankList } from './PostRankList';

interface Props {
  posts: BlogPost[];
  postIndexMap: Map<string, number>;
}

export default function RandomPostList({ posts, postIndexMap }: Props) {
  return (
    <PostRankList
      title="推荐文章"
      posts={posts ?? []}
      postIndexMap={postIndexMap}
    />
  );
}
