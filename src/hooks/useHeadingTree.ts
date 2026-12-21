import { useMemo, useSyncExternalStore } from 'react';
import {
  getHeadingTree,
  subscribeToArticleHeadings,
} from './useHeadingTree/dom-store';
import { subscribeToNoHeadings } from './heading-viewport-store';
import {
  buildHeadingTree,
  EMPTY_HEADINGS,
  normalizeHeadingInputs,
  type HeadingInput,
} from './useHeadingTree/tree-utils';

export interface Heading {
  id: string;
  text: string;
  level: number;
  children: Heading[];
  parent?: Heading;
}

const emptyHeadingTree = () => EMPTY_HEADINGS;

export function useHeadingTree(
  sourceHeadings?: HeadingInput[],
  enabled = true,
): Heading[] {
  const domHeadings = useSyncExternalStore(
    enabled ? subscribeToArticleHeadings : subscribeToNoHeadings,
    enabled ? getHeadingTree : emptyHeadingTree,
    emptyHeadingTree,
  );

  return useMemo(() => {
    if (domHeadings.length > 0) return domHeadings;
    if (sourceHeadings && sourceHeadings.length > 0) {
      return buildHeadingTree(normalizeHeadingInputs(sourceHeadings));
    }
    return domHeadings;
  }, [domHeadings, sourceHeadings]);
}

export function findHeadingById(
  headings: Heading[],
  id: string,
): Heading | null {
  for (const heading of headings) {
    if (heading.id === id) return heading;
    const found = findHeadingById(heading.children, id);
    if (found) return found;
  }
  return null;
}

export function getParentIds(heading: Heading): string[] {
  const parentIds: string[] = [];
  let current = heading.parent;
  while (current) {
    parentIds.push(current.id);
    current = current.parent;
  }
  return parentIds;
}

export function getSiblingIds(
  targetHeading: Heading,
  allHeadings: Heading[],
): string[] {
  const siblings: string[] = [];

  if (!targetHeading.parent) {
    allHeadings.forEach((heading) => {
      if (heading.id !== targetHeading.id && heading.children.length > 0) {
        siblings.push(heading.id);
      }
    });
    return siblings;
  }

  targetHeading.parent.children.forEach((heading) => {
    if (heading.id !== targetHeading.id && heading.children.length > 0) {
      siblings.push(heading.id);
    }
  });

  return siblings;
}

/**
 * Applies the TOC accordion rule for `targetId`: every ancestor (and the
 * target itself when it has children) is expanded, and expandable siblings at
 * each of those levels are collapsed. Returns the input set unchanged when the
 * target is unknown or has nothing to expand; otherwise returns a new set.
 * The input set is never mutated, so this is safe inside a state updater.
 */
export function expandHeadingPath(
  expandedIds: Set<string>,
  headings: Heading[],
  targetId: string,
): Set<string> {
  const target = targetId ? findHeadingById(headings, targetId) : null;
  if (!target) return expandedIds;

  const path: Heading[] = target.children.length > 0 ? [target] : [];
  for (let node = target.parent; node; node = node.parent) path.push(node);
  if (path.length === 0) return expandedIds;

  const next = new Set(expandedIds);
  for (const node of path) {
    // Siblings of a path node are never themselves on the path, so the
    // collapse/expand order across levels does not matter.
    getSiblingIds(node, headings).forEach((id) => next.delete(id));
    next.add(node.id);
  }
  return next;
}
