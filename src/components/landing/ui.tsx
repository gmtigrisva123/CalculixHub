/**
 * The few things every part of the landing page shares: the mark, the house
 * icons, and two small hooks.
 */

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useMediaQuery } from '../../hooks/useBreakpoint';
import { MARK_DOT, MARK_DOT_FILL, MARK_PATH, MARK_STROKE, MARK_VIEWBOX } from '../brand';

export const useReducedMotion = (): boolean => useMediaQuery('(prefers-reduced-motion: reduce)');

/** The CalculixHub mark (see brand.ts). */
export function Mark() {
  return (
    <svg className="lx-mark" viewBox={MARK_VIEWBOX} fill="none" aria-hidden="true">
      <path d={MARK_PATH} stroke="currentColor" strokeWidth={MARK_STROKE} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={MARK_DOT.cx} cy={MARK_DOT.cy} r={MARK_DOT.r} style={{ fill: MARK_DOT_FILL }} />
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

/**
 * Which of a list's items lies across the middle of the window: its index, -1
 * before the list has reached the middle, and the last index once it has gone
 * past. Read from an IntersectionObserver whose root is squeezed to that one
 * line, so nothing listens to the scroll.
 */
export function useMidline(list: RefObject<HTMLElement | null>, selector: string): number {
  const [at, setAt] = useState(-1);
  useEffect(() => {
    const root = list.current;
    if (!root || typeof IntersectionObserver !== 'function') return;
    const items = Array.from(root.querySelectorAll(selector));
    const across = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) across.add(entry.target);
        else across.delete(entry.target);
      }
      const index = items.findIndex(item => across.has(item));
      if (index >= 0) { setAt(index); return; }
      // Between two items, or outside the list: above the middle means it has all been read.
      const box = root.getBoundingClientRect();
      const middle = window.innerHeight / 2;
      if (box.bottom <= middle) setAt(items.length - 1);
      else if (box.top >= middle) setAt(-1);
    }, { rootMargin: '-50% 0px -50% 0px' });
    for (const item of items) observer.observe(item);
    observer.observe(root);
    return () => observer.disconnect();
  }, [list, selector]);
  return at;
}

/**
 * A figure that counts up to its value the first time it comes on screen. The
 * value itself holds the space from the start, so nothing shifts while the
 * count runs, and a screen reader is given the value and never the count.
 */
export function Count({ to, format }: { to: number; format: (value: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useOnScreen(ref, { margin: '-8% 0px', once: true });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!seen) return;
    if (reduce) { setShown(to); return; }
    const length = 1300;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now: number) {
      const part = Math.min(1, (now - start) / length);
      // Fast off the mark and slow into the value, as the page's entrances are.
      setShown(Math.round(to * (1 - (1 - part) ** 4)));
      if (part < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [seen, reduce, to]);
  return (
    <span className="lx-count" ref={ref}>
      <span className="lx-count-space" aria-hidden="true">{format(to)}</span>
      <span className="lx-count-now" aria-hidden="true">{format(seen || reduce ? shown : 0)}</span>
      <span className="lx-sr">{format(to)}</span>
    </span>
  );
}

/**
 * A section's heading. The first time it is read it rises out of its own
 * floor, as the headline's lines do; after that it is simply there.
 */
export function Heading({ id, children }: { id: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const seen = useOnScreen(ref, { margin: '-8% 0px', once: true });
  return <h2 id={id} ref={ref} className="lx-h2 lx-unveil" data-seen={seen || undefined}>{children}</h2>;
}

/** Whether a slab of the page has come on screen yet: it settles into its full size when it does. */
export function useArrival(ref: RefObject<Element | null>): true | undefined {
  return useOnScreen(ref, { margin: '0px 0px -12% 0px', once: true }) || undefined;
}
