import { describe, expect, it } from 'vitest';
import { lorenzPath } from './particleShapes';

describe('the Lorenz path', () => {
  it('traces the Lorenz attractor inside a bounded stage', () => {
    const path = lorenzPath(4000);
    expect(path.samples.every(Number.isFinite)).toBe(true);
    for (let i = 0; i < path.length; i += 1) {
      expect(Math.abs(path.samples[i * 4])).toBeLessThan(2.2);
      expect(Math.abs(path.samples[i * 4 + 1])).toBeLessThan(2.4);
      expect(Math.abs(path.samples[i * 4 + 2])).toBeLessThan(2.6);
      expect(path.samples[i * 4 + 3]).toBeGreaterThanOrEqual(0);
      expect(path.samples[i * 4 + 3]).toBeLessThanOrEqual(1);
    }
  });

  it('visits both wings, crossing between them again and again', () => {
    const path = lorenzPath(4000);
    let crossings = 0;
    for (let i = 1; i < path.length; i += 1) {
      if (Math.sign(path.samples[i * 4]) !== Math.sign(path.samples[(i - 1) * 4])) crossings += 1;
    }
    expect(crossings).toBeGreaterThan(5);
  });

  it('is deterministic', () => {
    const a = lorenzPath(500);
    const b = lorenzPath(500);
    expect(Array.from(a.samples)).toEqual(Array.from(b.samples));
  });
});
