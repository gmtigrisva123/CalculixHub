/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * A change of screen that opens out of the control that asked for it.
 *
 * It is the wipe the theme switch uses (`runThemeTransition` in theme.ts, and
 * the `theme-wipe` keyframes in index.css, which read the origin set here),
 * given to a change that takes a moment to arrive: `change` may return a
 * promise, and the reveal starts once it settles, which is when the new screen
 * is in the document. Where the browser has no view transitions, or the
 * visitor asked for less motion, the change is simply made.
 */

interface Point { x: number; y: number }

/** Where the pointer last went down, and when. */
let pressed: (Point & { at: number }) | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (event) => {
    pressed = { x: event.clientX, y: event.clientY, at: performance.now() };
  }, { capture: true, passive: true });
}

/**
 * The point a change was asked for from: where the pointer just pressed, or,
 * when a key did the asking, the middle of whatever has the focus.
 */
export function pressPoint(): Point | null {
  if (pressed && performance.now() - pressed.at < 1000) return { x: pressed.x, y: pressed.y };
  const focused = document.activeElement;
  if (!focused || focused === document.body) return null;
  const box = focused.getBoundingClientRect();
  return box.width ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null;
}

export function revealFrom(origin: Point | null, change: () => void | Promise<void>): void {
  type WithViewTransition = Document & {
    startViewTransition?: (callback: () => void | Promise<void>) => { finished: Promise<void> };
  };
  const start = (document as WithViewTransition).startViewTransition;
  const still = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (typeof start !== 'function' || still) {
    void change();
    return;
  }

  const root = document.documentElement;
  if (origin) {
    root.style.setProperty('--theme-origin-x', `${origin.x}px`);
    root.style.setProperty('--theme-origin-y', `${origin.y}px`);
  } else {
    root.style.removeProperty('--theme-origin-x');
    root.style.removeProperty('--theme-origin-y');
  }

  start.call(document, change);
}
