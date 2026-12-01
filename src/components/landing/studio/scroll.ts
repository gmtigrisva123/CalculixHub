/**
 * Scroll progress for the studio's pinned sections.
 *
 * Each pinned section is taller than the screen, with a sticky stage inside;
 * its progress runs from 0 when its top reaches the top of the screen to 1
 * when its bottom reaches the bottom. A light spring rides on top of the
 * scroll position, so the renders it drives glide to a stop instead of halting
 * on the frame the wheel happened to land on. Under reduced motion there is no
 * spring: the picture follows the scrollbar exactly.
 */

import { useMemo, type RefObject } from 'react';
import { interpolate, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react';

export function usePinProgress(target: RefObject<HTMLElement | null>): { raw: MotionValue<number>; smooth: MotionValue<number> } {
  const reduce = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target, offset: ['start start', 'end end'] });
  const spring = useSpring(scrollYProgress, { stiffness: 170, damping: 32, mass: 0.55, restDelta: 0.0005 });
  return { raw: scrollYProgress, smooth: reduce ? scrollYProgress : spring };
}

/** A value from 0 to 1 that rises across [from, to] of a progress, clamped. */
export function band(progress: number, from: number, to: number): number {
  return Math.max(0, Math.min(1, (progress - from) / (to - from)));
}

export const smoothstep = (t: number) => t * t * (3 - 2 * t);

/**
 * Keyframe offsets for a transform driven by scroll progress: clamped to [0, 1] and strictly rising.
 * Motion hands scroll-linked transforms to the browser's scroll timeline where it can, and that
 * refuses offsets outside the range or out of order.
 */
export function offsets(...points: number[]): number[] {
  const out: number[] = [];
  for (const point of points) {
    const clamped = Math.max(0, Math.min(1, point));
    const previous = out.length ? out[out.length - 1] : -1;
    out.push(clamped <= previous ? Math.min(1, previous + 1e-4) : clamped);
  }
  // A run squeezed against 1 can only rise by stepping back from it.
  for (let index = out.length - 2; index >= 0; index -= 1) if (out[index] >= out[index + 1]) out[index] = out[index + 1] - 1e-4;
  return out;
}

/**
 * A value mapped from a scroll progress through keyframes, computed in script on each change.
 *
 * Motion would otherwise hand a keyframed scroll transform to the browser's scroll timeline,
 * and for a stage that is sticky inside a taller section that timeline does not track the
 * section's own progress: an opacity came back rising again as the reader scrolled past.
 * A transform or opacity set from script is still applied on the compositor.
 */
export function useScrollRange<T extends number | string>(progress: MotionValue<number>, stops: number[], values: T[]): MotionValue<T> {
  const map = useMemo(() => interpolate(stops, values, { clamp: true }), [stops.join(','), values.join(',')]);
  return useTransform(progress, value => map(value) as T);
}
