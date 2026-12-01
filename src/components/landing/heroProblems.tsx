/**
 * The real problems on the hero's difficulty ruler, easiest first.
 *
 * Two from each bank of the archive, placed on the ruler by where they sit in
 * their paper: the ruler is cut into four quarters, one per bank (AMC 12,
 * AIME, USAMO, IMO), and problem 13 of fifteen sits most of the way across the
 * AIME's quarter.
 *
 * Each problem is kept twice. `prompt` is copied verbatim from the paper file,
 * math delimiters and all, so the test beside this file can check it against
 * the archive character for character. `body` is the same problem set by hand
 * in HTML, because the hero is on the first screen and should not have to load
 * the maths typesetter to show one line of algebra. The test also checks that
 * the words of the two agree.
 */

import type { ReactNode } from 'react';
import type { ArchiveFamilyFigure } from './archiveFigures';

type Family = ArchiveFamilyFigure['family'];

export interface HeroProblem {
  /** The archive's question id. */
  id: string;
  contest: string;
  year: number;
  /** The problem's number on its paper. */
  label: string;
  family: Family;
  /** Verbatim from the paper file. */
  prompt: string;
  /** The answer choices of a multiple-choice problem, set by hand. */
  choices?: ReactNode[];
  /** The prompt, set by hand. */
  body: ReactNode;
}

/** The ruler's four quarters, easiest first, and how many problems a paper in each has. */
export const HERO_FAMILIES: { family: Family; perPaper: number }[] = [
  { family: 'AMC 12', perPaper: 25 },
  { family: 'AIME', perPaper: 15 },
  { family: 'USAMO', perPaper: 6 },
  { family: 'IMO', perPaper: 6 },
];

/** How the answer to a problem in each bank is given. */
export const ANSWER_FORMAT: Record<Family, string> = {
  'AMC 12': 'One of five choices',
  AIME: 'An integer from 0 to 999',
  USAMO: 'A written proof',
  IMO: 'A written proof',
};

/** A variable. */
const V = ({ children }: { children: ReactNode }) => <i>{children}</i>;
/** A run of mathematics that should not break across a line. */
const M = ({ children }: { children: ReactNode }) => <span className="lx-hero-m">{children}</span>;
/** A small upright fraction, set inline. */
const Frac = ({ top, bottom }: { top: ReactNode; bottom: ReactNode }) => (
  <span className="lx-hero-frac"><span>{top}</span><span>{bottom}</span></span>
);

export const HERO_PROBLEMS: HeroProblem[] = [
  {
    id: 'amc12-2024a-p6',
    contest: 'AMC 12A',
    year: 2024,
    label: '6',
    family: 'AMC 12',
    prompt: 'The product of three integers is $60$. What is the least possible positive sum of the three integers?',
    choices: ['2', '3', '5', '6', '13'],
    body: <>The product of three integers is 60. What is the least possible positive sum of the three integers?</>,
  },
  {
    id: 'amc12-2016b-p16',
    contest: 'AMC 12B',
    year: 2016,
    label: '16',
    family: 'AMC 12',
    prompt: 'In how many ways can $345$ be written as the sum of an increasing sequence of two or more consecutive positive integers?',
    choices: ['1', '3', '5', '6', '7'],
    body: <>In how many ways can 345 be written as the sum of an increasing sequence of two or more consecutive positive integers?</>,
  },
  {
    id: 'aime-2011-ii-p2',
    contest: 'AIME II',
    year: 2011,
    label: '2',
    family: 'AIME',
    prompt: 'On square $ABCD$, point $E$ lies on side $AD$ and point $F$ lies on side $BC$, so that $BE=EF=FD=30$. Find the area of the square $ABCD$.',
    body: (
      <>
        On square <V>ABCD</V>, point <V>E</V> lies on side <V>AD</V> and point <V>F</V> lies on side <V>BC</V>, so
        that <M><V>BE</V> = <V>EF</V> = <V>FD</V> = 30</M>. Find the area of the square <V>ABCD</V>.
      </>
    ),
  },
  {
    id: 'aime-2016-i-p12',
    contest: 'AIME I',
    year: 2016,
    label: '12',
    family: 'AIME',
    prompt: 'Find the least positive integer $m$ such that $m^2 - m + 11$ is a product of at least four not necessarily distinct primes.',
    body: (
      <>
        Find the least positive integer <V>m</V> such that <M><V>m</V><sup>2</sup> − <V>m</V> + 11</M> is a product of at
        least four not necessarily distinct primes.
      </>
    ),
  },
  {
    id: 'usajmo-2011-1',
    contest: 'USAJMO',
    year: 2011,
    label: '1',
    family: 'USAMO',
    prompt: 'Find all positive integers $n$ such that $2^{n}+12^{n}+2011^{n}$ is a perfect square.',
    body: (
      <>
        Find all positive integers <V>n</V> such that <M>2<sup><V>n</V></sup> + 12<sup><V>n</V></sup> + 2011<sup><V>n</V></sup></M> is
        a perfect square.
      </>
    ),
  },
  {
    id: 'usamo-2022-4',
    contest: 'USAMO',
    year: 2022,
    label: '4',
    family: 'USAMO',
    prompt: 'Find all pairs of primes \\((p, q)\\) for which \\(p-q\\) and \\(pq-q\\) are both perfect squares.',
    body: (
      <>
        Find all pairs of primes <M>(<V>p</V>, <V>q</V>)</M> for which <M><V>p</V> − <V>q</V></M> and <M><V>pq</V> − <V>q</V></M> are
        both perfect squares.
      </>
    ),
  },
  {
    id: 'imo-1984-1',
    contest: 'IMO',
    year: 1984,
    label: '1',
    family: 'IMO',
    prompt: 'Let \\(x\\), \\(y\\), \\(z\\) be nonnegative real numbers with \\(x + y + z = 1\\). Show that \\(0 \\leq xy+yz+zx-2xyz \\leq \\frac{7}{27}\\)',
    body: (
      <>
        Let <V>x</V>, <V>y</V>, <V>z</V> be nonnegative real numbers with <M><V>x</V> + <V>y</V> + <V>z</V> = 1</M>. Show
        that <M>0 ≤ <V>xy</V> + <V>yz</V> + <V>zx</V> − 2<V>xyz</V> ≤ <Frac top="7" bottom="27" /></M>.
      </>
    ),
  },
  {
    id: 'imo-2007-5',
    contest: 'IMO',
    year: 2007,
    label: '5',
    family: 'IMO',
    prompt: 'Let \\(a\\) and \\(b\\) be positive integers. Show that if \\(4ab-1\\) divides \\((4a^2-1)^2\\), then \\(a=b\\).',
    body: (
      <>
        Let <V>a</V> and <V>b</V> be positive integers. Show that if <M>4<V>ab</V> − 1</M> divides <M>(4<V>a</V><sup>2</sup> − 1)<sup>2</sup></M>,
        then <M><V>a</V> = <V>b</V></M>.
      </>
    ),
  },
];

/** Where a problem sits on the ruler, from 0 (the easy end) to 1. */
export function rulerPosition(problem: HeroProblem): number {
  const quarter = HERO_FAMILIES.findIndex(entry => entry.family === problem.family);
  const { perPaper } = HERO_FAMILIES[quarter];
  return (quarter + (Number(problem.label) - 0.5) / perPaper) / HERO_FAMILIES.length;
}

export const HERO_POSITIONS = HERO_PROBLEMS.map(rulerPosition);

/** The problem nearest a point on the ruler. */
export function nearestProblem(at: number): number {
  let best = 0;
  for (let index = 1; index < HERO_POSITIONS.length; index += 1) {
    if (Math.abs(HERO_POSITIONS[index] - at) < Math.abs(HERO_POSITIONS[best] - at)) best = index;
  }
  return best;
}
