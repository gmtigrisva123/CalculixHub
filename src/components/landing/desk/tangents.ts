/**
 * Two circles and the lines tangent to both: the geometry behind "Move the circle".
 *
 * AMC 12A 2015, Problem 11 asks how many different numbers of common tangents a
 * circle of radius 2 and a circle of radius 3 can have. The page lets the
 * reader find out by moving one of them, so this file answers, for any two
 * centres, exactly which lines to draw.
 */

export const BIG = 3;
export const SMALL = 2;

/** How many lines are tangent to both circles when their centres are `d` apart. */
export function tangentCount(d: number): 0 | 1 | 2 | 3 | 4 {
  if (d > BIG + SMALL) return 4;
  if (d === BIG + SMALL) return 3;
  if (d > BIG - SMALL) return 2;
  if (d === BIG - SMALL) return 1;
  return 0;
}

/** Every count there is, from the circles apart to one inside the other. */
export const TANGENT_COUNTS = [4, 3, 2, 1, 0] as const;

/**
 * A hand cannot hold a circle at exactly five units, and the two counts that only happen at one exact
 * distance are the ones the problem turns on. So a distance near enough to touching settles on it.
 */
export function settle(d: number, reach = 0.16): number {
  if (Math.abs(d - (BIG + SMALL)) <= reach) return BIG + SMALL;
  if (Math.abs(d - (BIG - SMALL)) <= reach) return BIG - SMALL;
  return d;
}

/** A line, as a point on it and a unit direction along it. */
export interface Line {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

/**
 * The lines tangent to both a circle of radius BIG at `a` and one of radius SMALL at `b`.
 *
 * A tangent has a unit normal n with the big circle touching it at a + BIG·n. For the small circle to
 * touch it too, n must make an angle with the line of centres whose cosine is (BIG − SMALL)/d when both
 * circles are on the same side of the line, and (BIG + SMALL)/d when it passes between them.
 */
export function commonTangents(a: { x: number; y: number }, b: { x: number; y: number }): Line[] {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  if (d === 0) return [];
  const ux = (b.x - a.x) / d;
  const uy = (b.y - a.y) / d;
  const lines: Line[] = [];
  for (const reach of [BIG - SMALL, BIG + SMALL]) {
    const ratio = reach / d;
    // Touching is one exact distance, and a distance worked out from two points never comes back exact:
    // within a rounding error of it, the circles touch.
    const touching = Math.abs(ratio - 1) < 1e-9;
    if (ratio > 1 && !touching) continue;
    const cos = touching ? 1 : ratio;
    const sin = touching ? 0 : Math.sqrt(1 - cos * cos);
    // Touching, the two mirror-image tangents are one line.
    for (const side of touching ? [1] : [1, -1]) {
      const nx = ux * cos - uy * sin * side;
      const ny = uy * cos + ux * sin * side;
      lines.push({ x: a.x + BIG * nx, y: a.y + BIG * ny, dx: -ny, dy: nx });
    }
  }
  return lines;
}
