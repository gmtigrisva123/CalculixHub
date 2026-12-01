/**
 * The first picture: which of the two opening moves this screen gets, where
 * its pictures are fetched from, and a head start on fetching the first one.
 *
 * This file is kept apart from the player on purpose. The app's entry is what
 * decides a visit is headed for the landing page, long before the landing
 * page's own code has arrived, and it can ask for the opening picture and the
 * headline's face at that moment (see Welcome.tsx). To do so it carries these
 * few lines and the list of shots, and nothing else of the page.
 */

import headlineFace from '../../../assets/fonts/latin-modern/lmroman17-regular.woff2?url';
import { DESK, DESK_VERSION, type ShotName } from './manifest';

export const frameUrl = (shot: ShotName, size: 'l' | 's', frame: number) =>
  `/desk/${shot.replace('_', '-')}/${size}/${String(frame).padStart(3, '0')}.webp?v=${DESK_VERSION}`;
export const thumbUrl = (shot: ShotName) => `/desk/${shot.replace('_', '-')}/thumb.webp?v=${DESK_VERSION}`;

/** A photograph offered at both its sizes, for the browser to choose between. */
export const frameSources = (shot: ShotName, frame: number) => ({
  src: frameUrl(shot, 's', frame),
  srcSet: `${frameUrl(shot, 's', frame)} ${DESK[shot].small[0]}w, ${frameUrl(shot, 'l', frame)} ${DESK[shot].large[0]}w`,
});

/** A screen held upright, or a window taller than it is wide. */
export const UPRIGHT = '(max-aspect-ratio: 1/1)';

/** The opening move a screen gets: the one shot upright if the screen is, and if it has been rendered. */
export const openingShot = (upright: boolean): ShotName => (upright && DESK.hero_tall.frames.length > 0 ? 'hero_tall' : 'hero');

let asked = false;

/**
 * Ask the browser for the opening picture and the headline's face now. Both are otherwise found only
 * once the landing page's code and stylesheet have arrived and been read; asked for here, they travel
 * alongside that code instead of after it. The picture is described exactly as the page's own <img>
 * describes it, so the browser makes one choice of size and one request.
 */
export function preloadOpening(): void {
  if (asked || typeof document === 'undefined') return;
  asked = true;
  const shot = openingShot(typeof window.matchMedia === 'function' && window.matchMedia(UPRIGHT).matches);
  const picture = document.createElement('link');
  picture.rel = 'preload';
  picture.as = 'image';
  picture.setAttribute('imagesrcset', frameSources(shot, DESK[shot].frames[0] ?? 0).srcSet);
  picture.setAttribute('imagesizes', '100vw');
  picture.setAttribute('fetchpriority', 'high');
  const face = document.createElement('link');
  face.rel = 'preload';
  face.as = 'font';
  face.type = 'font/woff2';
  face.crossOrigin = 'anonymous';
  face.href = headlineFace;
  document.head.append(picture, face);
}
