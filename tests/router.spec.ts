import { describe, expect, it } from 'vitest';
import {
  Routes,
  isRoutePathActive,
  normalizeRoutePath,
  routers,
  withBlogBase,
} from '../src/constants/router';

describe('router helpers', () => {
  it('withBlogBase should prefix blog base correctly', () => {
    expect(withBlogBase('/about')).toBe('/blog/about');
    expect(withBlogBase('tags')).toBe('/blog/tags');
    expect(withBlogBase('/')).toBe('/blog');
  });

  it('Routes enum should expose expected blog entry route', () => {
    expect(Routes.Home).toBe('/blog');
    expect(Routes.Projects).toBe('/blog/projects');
    expect(Routes.Post).toBe('/blog/post');
  });

  it('routers should place Projects navigation item between Articles and Friends', () => {
    const names = routers.map((item) => item.name);
    const articlesIndex = names.indexOf('文章');
    const projectsIndex = names.indexOf('项目');
    const friendsIndex = names.indexOf('友链');

    expect(projectsIndex).toBeGreaterThan(articlesIndex);
    expect(friendsIndex).toBeGreaterThan(projectsIndex);
    expect(routers[projectsIndex]).toEqual({
      name: '项目',
      path: Routes.Projects,
      icon: 'fa-solid fa-cubes',
    });
  });

  it('normalizeRoutePath should remove search, hash, and trailing slash', () => {
    expect(normalizeRoutePath('/blog/categories/?page=1#top')).toBe(
      '/blog/categories',
    );
    expect(normalizeRoutePath('https://example.com/blog/tags/react/')).toBe(
      '/blog/tags/react',
    );
  });

  it('isRoutePathActive should match exact routes and descendants', () => {
    expect(isRoutePathActive(Routes.Categories, '/blog/categories')).toBe(true);
    expect(
      isRoutePathActive(Routes.Categories, '/blog/categories/学习笔记'),
    ).toBe(true);
    expect(isRoutePathActive(Routes.Projects, '/blog/projects')).toBe(true);
    expect(isRoutePathActive(Routes.Projects, '/blog/projects/')).toBe(true);
    expect(isRoutePathActive(Routes.Home, '/blog/posts/2')).toBe(true);
  });

  it('isRoutePathActive should reject empty and sibling-prefix paths', () => {
    expect(isRoutePathActive(undefined, '/blog/categories')).toBe(false);
    expect(isRoutePathActive(Routes.Categories, undefined)).toBe(false);
    expect(isRoutePathActive(Routes.Categories, '/blog/categories-old')).toBe(
      false,
    );
    expect(isRoutePathActive(Routes.Projects, '/blog/projects-archive')).toBe(
      false,
    );
  });
});
