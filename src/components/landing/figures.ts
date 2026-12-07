/**
 * Every figure the landing page quotes, and the four problems it prints.
 *
 * They are written out here rather than computed, because the things they are
 * counted from (a 150 KB catalog, the paper files, the item bank) belong to
 * screens the landing page should not have to download. The test beside this
 * file recomputes all of it from those sources, so nothing here can drift: add
 * a paper, or change a problem's wording, and the test fails until this file
 * says the same.
 */

export type Shelf = 'AMC 12' | 'AIME' | 'USAMO' | 'IMO';

export interface ShelfFigure {
  shelf: Shelf;
  /** The other contests filed with it, as the page names them. */
  also: string;
  /** How a problem on this shelf is answered. */
  answer: string;
  papers: number;
  problems: number;
  /** The years the shelf has at least one paper for, as inclusive runs. */
  years: readonly (readonly [number, number])[];
}

export const ARCHIVE = {
  problems: 2195,
  papers: 233,
  proofs: 1054,
  firstYear: 1959,
  lastYear: 2026,
  shelves: [
    { shelf: 'AMC 12', also: 'A and B sittings', answer: 'Multiple choice', papers: 27, problems: 580, years: [[2011, 2020], [2022, 2025]] },
    { shelf: 'AIME', also: 'I and II', answer: 'An integer from 0 to 999', papers: 39, problems: 550, years: [[2006, 2026]] },
    { shelf: 'USAMO', also: 'with USAJMO and the team selection tests', answer: 'Written proofs', papers: 96, problems: 540, years: [[1972, 2026]] },
    { shelf: 'IMO', also: 'with the Shortlist', answer: 'Written proofs', papers: 71, problems: 525, years: [[1959, 1979], [1981, 2025]] },
  ] satisfies ShelfFigure[],
} as const;

/** What the page says about the placement: how long it takes and where it can put you. */
export const PLACEMENT = {
  /** The fewest answers the engine will stop after: two in each of its four subject areas. */
  fewest: 8,
  /** About how many answers a placement usually takes: within one of both the median and the mean across the ability range. */
  usual: 12,
  /** The paths it can put a learner on. */
  levels: 4,
} as const;

export interface Specimen {
  shelf: Shelf;
  /** The archive paper the problem is in, and the problem's id within it. */
  paper: string;
  id: string;
  /** How the page cites it. */
  cite: string;
  kind: 'choice' | 'numeric' | 'proof';
  prompt: string;
  options?: readonly string[];
  /** Position of the right option, for a multiple-choice problem. */
  answerIndex?: number;
  /** The answer, for a problem that has a short one. */
  answer?: string;
  /** Reference solutions the archive holds, for a proof. */
  solutions?: number;
}

/**
 * One problem from each shelf, word for word as the archive holds it. None of
 * them is in the placement bank, so reading them here gives nothing away.
 */
export const SPECIMENS: readonly Specimen[] = [
  {
    shelf: 'AMC 12',
    paper: 'amc12-2015a',
    id: 'amc12-2015a-p10',
    cite: 'AMC 12A, 2015, Problem 10',
    kind: 'choice',
    prompt: 'Integers $x$ and $y$ with $x>y>0$ satisfy $x+y+xy=80$. What is $x$?',
    options: ['$8$', '$10$', '$15$', '$18$', '$26$'],
    answerIndex: 4,
  },
  {
    shelf: 'AIME',
    paper: 'aime-2015-i',
    id: 'aime-2015-i-p3',
    cite: 'AIME I, 2015, Problem 3',
    kind: 'numeric',
    prompt: 'There is a prime number $p$ such that $16p+1$ is the cube of a positive integer.  Find $p$.',
    answer: '307',
  },
  {
    shelf: 'USAMO',
    paper: 'usamo-2022',
    id: 'usamo-2022-4',
    cite: 'USAMO, 2022, Problem 4',
    kind: 'proof',
    prompt: 'Find all pairs of primes \\((p, q)\\) for which \\(p-q\\) and \\(pq-q\\) are both perfect squares.',
    solutions: 3,
  },
  {
    shelf: 'IMO',
    paper: 'imo-1959',
    id: 'imo-1959-1',
    cite: 'IMO, 1959, Problem 1',
    kind: 'proof',
    prompt: 'Prove that the fraction \\(\\frac{21n+4}{14n+3}\\) is irreducible for every natural number \\(n\\).',
    solutions: 3,
  },
];

/** A count with its thousands grouped, the way the page prints them. */
export const grouped = (value: number): string => value.toLocaleString('en-US');
