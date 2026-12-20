export type ProductOpenMode =
  | { kind: "path-replace"; slug: string }
  | { kind: "query-push"; slug: string }
  | { kind: "query-replace"; slug: string };

export type ProductCloseMode =
  | { kind: "path-to-index" }
  | { kind: "history-back" }
  | { kind: "query-replace" };

/**
 * Decide how opening a product drawer should mutate browser history.
 *
 * - On a `/p/<slug>` deep-link route, swap the slug in place.
 * - When opening from a list/view with no drawer open, PUSH a history entry so
 *   the browser / Android system Back button closes the drawer and returns to
 *   the project list instead of leaving the page or closing the tab.
 * - When stepping between products while the drawer is already open, REPLACE so
 *   a single Back press still returns directly to the project list.
 */
export function decideProductOpenMode(params: {
  slug: string;
  currentPathSlug: string | null;
  currentEffectiveSlug: string | null;
}): ProductOpenMode {
  if (params.currentPathSlug !== null) {
    return { kind: "path-replace", slug: params.slug };
  }
  if (params.currentEffectiveSlug === null) {
    return { kind: "query-push", slug: params.slug };
  }
  return { kind: "query-replace", slug: params.slug };
}

/**
 * Check whether the current history entry is the exact drawer entry pushed by
 * `openProduct`, meaning `history.back()` will safely pop back to the list
 * without leaving the app or undoing an unrelated navigation.
 */
export function canPopTrackedDrawerEntry(params: {
  pushedFromIndex: number | null;
  currentHistoryIndex: number | null;
  pushedPathname: string | null;
  currentPathname: string;
}): boolean {
  if (params.pushedFromIndex === null || params.currentHistoryIndex === null) {
    return false;
  }
  if (params.pushedPathname !== params.currentPathname) {
    return false;
  }
  return params.currentHistoryIndex === params.pushedFromIndex + 1;
}

/**
 * Decide how closing the product drawer (X button, Escape, backdrop click)
 * should update browser history.
 */
export function decideProductCloseMode(params: {
  currentPathSlug: string | null;
  canPopDrawerHistory: boolean;
}): ProductCloseMode {
  if (params.currentPathSlug !== null) {
    return { kind: "path-to-index" };
  }
  if (params.canPopDrawerHistory) {
    return { kind: "history-back" };
  }
  return { kind: "query-replace" };
}
