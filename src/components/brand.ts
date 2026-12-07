/**
 * The CalculixHub mark: an open "C" with two steps climbing out of its mouth,
 * and an amber point where the steps lead. The C is the name; the steps are the
 * ladder of levels the app places you on; the point is "you are here".
 *
 * This geometry is the single source in code. Everything that draws the mark —
 * the sidebar, the sign-in screens, the landing page, the printed report — reads
 * it from here, and `brand.test.ts` checks that `public/favicon.svg`, the first
 * frame in `index.html` and `scripts/generate-icons.py` (and so the generated app
 * icons, the favicon.ico and the link-preview card) draw exactly the same shape.
 * To change the logo, change it in all of those, then run
 * `python3 scripts/generate-icons.py`.
 *
 * The stroke is `currentColor`. The point is `var(--brand-dot)`, which each
 * surface sets to its own amber (`--ws-brass` on the workspace's paper,
 * `--color-signal` on the landing page's); where nothing sets it, it takes the
 * stroke's colour.
 */

/** The open "C" (a circle of radius 14 about 20,20, open 96° to the right) and the steps, in a 40 × 40 box. */
export const MARK_PATH = 'M29.4 9.6C23.8 4.5 15.2 4.8 9.9 10.3C4.7 15.7 4.7 24.3 9.9 29.7C15.2 35.2 23.8 35.5 29.4 30.4M13 27L19.5 27 19.5 20.5 26 20.5';
/** The point the steps climb towards. */
export const MARK_DOT = { cx: 31, cy: 15.5, r: 3.3 } as const;
export const MARK_STROKE = 3;
export const MARK_VIEWBOX = '0 0 40 40';
/** The point's fill: the surface's amber, or the stroke's colour where none is set. */
export const MARK_DOT_FILL = 'var(--brand-dot, currentColor)';
