import { getCollection } from 'astro:content';

import type { BlogPost, BlogSchema } from '@/types/blog';
import { memoizeBuild } from '../build-cache';

async function fetchVisibleBlogPosts(): Promise<BlogPost[]> {
  return (await getCollection('blog', ({ data }: { data: BlogSchema }) => {
    const { draft } = data;
    return import.meta.env.PROD ? draft !== true : true;
  })) as BlogPost[];
}

const readVisiblePosts = memoizeBuild(fetchVisibleBlogPosts);
const readSortedDescPosts = memoizeBuild(() =>
  readVisiblePosts().then(sortPostsByDateDesc),
);
const readSortedAscPosts = memoizeBuild(() =>
  readVisiblePosts().then(sortPostsByDateAsc),
);

/**
 * 统一管理博客内容读取，避免在业务模块里重复写集合过滤细节。
 */
export async function getVisibleBlogPosts(): Promise<BlogPost[]> {
  return [...(await readVisiblePosts())];
}

/**
 * 文章稳定 key：优先短链接，其次 id。
 */
export function getPostStableKey(post: BlogPost): string {
  return post.data?.link ?? post.id ?? '';
}

/**
 * 按日期排序（不修改入参）：无效日期排在有效日期之后，同日期或同为无效日期时按 key 升序保持严格全序。
 */
function sortPostsByDate(posts: BlogPost[], direction: 1 | -1): BlogPost[] {
  // FIXED: Parse each date and key once instead of twice per comparison
  // (O(n log n) Date allocations), and sink non-finite timestamps to the end
  // in both directions so mixed valid/invalid dates preserve strict weak order.
  const invalidTime = direction === 1 ? Infinity : -Infinity;
  const keyed = posts.map((post) => {
    const rawTime = new Date(post.data.date).getTime();
    return {
      post,
      time: Number.isFinite(rawTime) ? rawTime : invalidTime,
      key: getPostStableKey(post),
    };
  });
  keyed.sort(
    (a, b) => (a.time - b.time) * direction || a.key.localeCompare(b.key),
  );
  return keyed.map(({ post }) => post);
}

/**
 * 按日期降序，日期相同时按 key 保持稳定顺序。
 */
export function sortPostsByDateDesc(posts: BlogPost[]): BlogPost[] {
  return sortPostsByDate(posts, -1);
}

/**
 * 按日期升序，便于生成文章序号。
 */
export function sortPostsByDateAsc(posts: BlogPost[]): BlogPost[] {
  return sortPostsByDate(posts, 1);
}

/**
 * 按置顶状态拆分文章，保持原顺序不变。
 */
export function splitPostsBySticky(posts: BlogPost[]): {
  stickyPosts: BlogPost[];
  nonStickyPosts: BlogPost[];
} {
  return posts.reduce(
    (result, post) => {
      if (post.data?.sticky) {
        result.stickyPosts.push(post);
      } else {
        result.nonStickyPosts.push(post);
      }
      return result;
    },
    {
      stickyPosts: [] as BlogPost[],
      nonStickyPosts: [] as BlogPost[],
    },
  );
}

/**
 * 统一提供按日期降序的可见文章，生产环境缓存，开发环境实时读取。
 */
export async function getVisibleBlogPostsSortedDesc(): Promise<BlogPost[]> {
  return [...(await readSortedDescPosts())];
}

/**
 * 统一提供按日期升序的可见文章，生产环境缓存，开发环境实时读取。
 */
export async function getVisibleBlogPostsSortedAsc(): Promise<BlogPost[]> {
  return [...(await readSortedAscPosts())];
}
