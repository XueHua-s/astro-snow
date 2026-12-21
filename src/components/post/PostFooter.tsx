import type { PostFooterData } from '@/lib/layout/footer-data';
import RandomPostList from './RandomPostList';
import RelatedPostList from './RelatedPostList';

type Props = PostFooterData;

/** Rows shown in the recommended column; the rest backfill the related column. */
const RECOMMENDED_COUNT = 5;

export default function PostFooter({
  randomPosts,
  relatedPosts,
  hasSimilarityData,
  postIndexMap,
}: Props) {
  return (
    <div className="tablet:grid-cols-1 grid grid-cols-2 gap-4 px-8 tablet:px-5">
      <RandomPostList
        posts={randomPosts.slice(0, RECOMMENDED_COUNT)}
        postIndexMap={postIndexMap}
      />
      {hasSimilarityData ? (
        <RelatedPostList
          posts={relatedPosts}
          fallbackPosts={randomPosts.slice(RECOMMENDED_COUNT)}
          fallbackStartRank={RECOMMENDED_COUNT + 1}
          postIndexMap={postIndexMap}
        />
      ) : null}
    </div>
  );
}
