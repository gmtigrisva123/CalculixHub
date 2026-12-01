/**
 * The landing page arrives in two parts.
 *
 * The first is the nav and the opening picture: everything on the first
 * screen. The second is every section below it, which brings the maths
 * typesetter and most of the page's markup. Mounting all of it at once would
 * keep the browser busy while the first picture is still arriving, so the
 * sections are mounted a moment later: once the opening has settled, or at
 * once if the reader shows any sign of leaving the first screen (a wheel tick,
 * a touch, a key, a link to a section).
 *
 * This file is the small piece of shared state that lets a link ask for the
 * sections and wait until they exist.
 */

let mounted = false;
let demand: (() => void) | null = null;
const waiting: (() => void)[] = [];

/** The page registers how to bring the sections in now. */
export function onChapterDemand(handler: (() => void) | null): void {
  demand = handler;
  if (!handler) mounted = false;
}

/** The page reports that the sections are in the document. */
export function chaptersMounted(): void {
  mounted = true;
  for (const resolve of waiting.splice(0)) resolve();
}

/** Resolves once the sections are in the document, without asking for them. */
export function afterChapters(): Promise<void> {
  return mounted ? Promise.resolve() : new Promise(resolve => { waiting.push(resolve); });
}

/** Resolves once the sections are in the document, asking for them if they are not. */
export function whenChapters(): Promise<void> {
  if (mounted) return Promise.resolve();
  demand?.();
  return new Promise(resolve => { waiting.push(resolve); });
}
