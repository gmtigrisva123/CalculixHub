/**
 * The few things every part of the landing page shares: the mark, the house
 * icons, and two small hooks.
 */

import { useEffect, useState, type RefObject } from 'react';
import { useMediaQuery } from '../../hooks/useBreakpoint';
import { MARK_DOT, MARK_PATH, MARK_STROKE, MARK_VIEWBOX } from '../brand';

export const useReducedMotion = (): boolean => useMediaQuery('(prefers-reduced-motion: reduce)');

/** The CalculixHub mark (see brand.ts). */
export function Mark() {
  return (
    <svg className="lx-mark" viewBox={MARK_VIEWBOX} fill="none" aria-hidden="true">
      <path d={MARK_PATH} stroke="currentColor" strokeWidth={MARK_STROKE} strokeLinecap="round" />
      <circle cx={MARK_DOT.cx} cy={MARK_DOT.cy} r={MARK_DOT.r} fill="currentColor" />
    </svg>
  );
}

export function Wordmark() {
  return <span className="lx-wordmark">Calculix<span>Hub</span></span>;
}

const GLYPHS = {
  arrow: 'M3 8h10M9 4l4 4-4 4',
  check: 'M3.5 8.5l3 3 6-7',
  cross: 'M4.25 4.25l7.5 7.5M11.75 4.25l-7.5 7.5',
  pause: 'M5.75 3.5v9M10.25 3.5v9',
  play: 'M5.5 3.75v8.5L12 8z',
  replay: 'M3.6 8a4.4 4.4 0 1 0 1.5-3.3M3.4 2.6v2.6H6',
} as const;

/** One icon set for the page: a 16-unit grid, a 1.5 stroke, round ends. */
export function Icon({ name, size = 16 }: { name: keyof typeof GLYPHS; size?: number }) {
  return (
    <svg className="lx-icon" width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d={GLYPHS[name]} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Whether an element is on screen, with `margin` of leeway. With `once`, it stays true after the first time. */
export function useOnScreen(ref: RefObject<Element | null>, { margin = '0px', once = false }: { margin?: string; once?: boolean } = {}): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver !== 'function') { setOn(true); return; }
    const observer = new IntersectionObserver(entries => {
      const visible = entries.some(entry => entry.isIntersecting);
      setOn(visible);
      if (visible && once) observer.disconnect();
    }, { rootMargin: margin });
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, margin, once]);
  return on;
}
