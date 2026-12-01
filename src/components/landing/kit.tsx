/**
 * The few things every part of the landing page shares: its curve, its arrow,
 * the mark, and the pencil.
 */

import { useEffect, useState, type ReactNode } from 'react';
import { useTransform, type MotionValue } from 'motion/react';
import { useMediaQuery } from '../../hooks/useBreakpoint';
import { MARK_DOT, MARK_PATH, MARK_STROKE, MARK_VIEWBOX } from '../brand';
import { UPRIGHT } from './desk/poster';

/** The page's one curve for things arriving: a fast start that glides into place. */
export const GLIDE = [0.16, 1, 0.3, 1] as const;

export const useFinePointer = () => useMediaQuery('(hover: hover) and (pointer: fine)');

/** Wide enough, and wide rather than tall: the layouts that put a picture beside its text. */
export const useWideScreen = () => useMediaQuery('(min-width: 60rem) and (min-aspect-ratio: 11/10)');

/** A screen held upright, or a window taller than it is wide: the opening picture has a move composed for it. */
export const useUprightScreen = () => useMediaQuery(UPRIGHT);

/** True once the faces a first screen is set in have arrived, or after a short wait if they are slow. */
export function useFontsReady(...faces: string[]): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const loaded = typeof document.fonts?.load === 'function' ? Promise.all(faces.map(face => document.fonts.load(face).catch(() => undefined))) : Promise.resolve();
    const cap = new Promise<void>(resolve => window.setTimeout(resolve, 900));
    void Promise.race([loaded, cap]).then(() => { if (live) setReady(true); });
    return () => { live = false; };
    // The faces are fixed for the life of the component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ready;
}

/**
 * A value that runs from `out[0]` to `out[1]` while a scroll progress crosses `span`, and holds at either end.
 *
 * It is worked out in script on every change, on purpose. Given keyframes, Motion hands a scroll-linked
 * opacity or transform to the browser's own scroll timeline, and for a stage that is pinned inside a
 * taller section that timeline does not follow the section's progress: a headline that had faded out
 * stayed on screen to the end of the move. Opacity and transform set from script are still composited.
 */
export function useRange(progress: MotionValue<number>, span: readonly [number, number], out: readonly [number, number]): MotionValue<number> {
  const [from, to] = span;
  const [a, b] = out;
  return useTransform(() => {
    const t = Math.max(0, Math.min(1, (progress.get() - from) / (to - from)));
    return a + (b - a) * t;
  });
}

/** The house arrow, drawn at the page's stroke weight rather than an icon set's. */
export function Arrow({ direction = 'right', size = 16 }: { direction?: 'right' | 'up-right' | 'down' | 'up'; size?: number }) {
  const rotate = { right: 0, 'up-right': -45, down: 90, up: -90 }[direction];
  return (
    <svg className="lp-arrow" width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ transform: `rotate(${rotate}deg)` }}>
      <path d="M2.5 8h10.5M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The CalculixHub mark (see brand.ts). */
export function BrandMark() {
  return (
    <svg className="lp-mark" viewBox={MARK_VIEWBOX} fill="none" aria-hidden="true">
      <path d={MARK_PATH} stroke="currentColor" strokeWidth={MARK_STROKE} strokeLinecap="round" />
      <circle cx={MARK_DOT.cx} cy={MARK_DOT.cy} r={MARK_DOT.r} fill="currentColor" />
    </svg>
  );
}

/**
 * The filter that makes a drawn line a pencilled one: its edge shaken by a little turbulence and its
 * body broken up, the way graphite catches on the tooth of a page. One copy serves every drawing on the
 * page; it is mounted once, by the page.
 */
export function PencilFilter() {
  return (
    <svg className="lp-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id="lp-pencil" x="-4%" y="-4%" width="108%" height="108%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="0.9" xChannelSelector="R" yChannelSelector="G" result="shaken" />
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="9" result="tooth" />
          <feColorMatrix in="tooth" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.9 1.52" result="gaps" />
          <feComposite in="shaken" in2="gaps" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}

/** A word the heading leans on, with a pencil stroke drawn under it. The heading stays upright. */
export function Underlined({ children }: { children: ReactNode }) {
  return (
    <span className="lp-under">
      {children}
      <svg className="lp-under-stroke" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 7.5C38 3.5 74 9.5 112 6C146 3 176 7.5 198 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}
