import { describe, expect, it } from 'vitest';
import { framesAt, halvingOrder } from './FrameSequence';
import { band, offsets } from './scroll';

describe('the frame player', () => {
  it('loads every frame once, the ends first, then ever finer midpoints', () => {
    for (const count of [1, 2, 3, 20, 48]) {
      const order = halvingOrder(count);
      expect(order.length).toBe(count);
      expect(new Set(order).size).toBe(count);
      expect(order[0]).toBe(0);
      if (count > 1) expect(order[1]).toBe(count - 1);
    }
    expect(halvingOrder(9).slice(0, 5)).toEqual([0, 8, 4, 2, 6]);
  });

  it('blends the two frames either side of a position once both have arrived', () => {
    const all = () => true;
    expect(framesAt(3.25, all, 10)).toEqual({ a: 3, b: 4, mix: 0.25 });
    expect(framesAt(-1, all, 10)).toEqual({ a: 0, b: 1, mix: 0 });
    expect(framesAt(12, all, 10)).toEqual({ a: 9, b: 9, mix: 0 });
  });

  it('falls back to the nearest frame that has arrived, or nothing', () => {
    expect(framesAt(3.4, index => index === 7 || index === 0, 10)).toEqual({ a: 0, b: 0, mix: 0 });
    expect(framesAt(5.6, index => index === 7 || index === 0, 10)).toEqual({ a: 7, b: 7, mix: 0 });
    expect(framesAt(2, () => false, 10)).toBeNull();
  });
});

describe('scroll keyframes', () => {
  it('are clamped to the scroll range and strictly rising', () => {
    for (const points of [[-0.05, 0.03, 0.22, 0.3], [0.7, 0.78, 0.97, 1.05], [0, 0, 0.1, 0.26], [0.9, 1, 1.2]]) {
      const out = offsets(...points);
      expect(out.length).toBe(points.length);
      for (const value of out) { expect(value).toBeGreaterThanOrEqual(0); expect(value).toBeLessThanOrEqual(1); }
      for (let index = 1; index < out.length; index += 1) expect(out[index]).toBeGreaterThan(out[index - 1]);
    }
  });

  it('bands a progress into 0 to 1', () => {
    expect(band(0.1, 0.2, 0.6)).toBe(0);
    expect(band(0.4, 0.2, 0.6)).toBeCloseTo(0.5);
    expect(band(0.9, 0.2, 0.6)).toBe(1);
  });
});
