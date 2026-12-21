/**
 * Hand-rolled hash routing (no router library).
 * Routes:
 *   #/lesson/<lessonId>/<step>   step is 1-based in the URL
 *   #/review
 * Anything else falls back to lesson 1, step 1 (app-first entry).
 */

export type Route =
  | { view: 'lesson'; lessonId: string; stepIndex: number }
  | { view: 'review' };

export const DEFAULT_ROUTE: Route = {
  view: 'lesson',
  lessonId: 'lesson-01',
  stepIndex: 0,
};

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'review') return { view: 'review' };
  if (parts[0] === 'lesson' && parts[1]) {
    const step = Number.parseInt(parts[2] ?? '1', 10);
    return {
      view: 'lesson',
      lessonId: parts[1],
      stepIndex: Number.isFinite(step) && step > 0 ? step - 1 : 0,
    };
  }
  return DEFAULT_ROUTE;
}

export function routeToHash(route: Route): string {
  if (route.view === 'review') return '#/review';
  return `#/lesson/${route.lessonId}/${route.stepIndex + 1}`;
}

export function navigate(route: Route): void {
  const hash = routeToHash(route);
  if (window.location.hash === hash) {
    // Same hash: still notify listeners so state stays in sync.
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = hash;
  }
}
