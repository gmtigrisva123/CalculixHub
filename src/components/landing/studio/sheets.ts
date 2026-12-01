/**
 * The exam sheets the studio prints: twelve real problems from the archive,
 * oldest first, from IMO 1959 to AMC 12A 2024.
 *
 * Each is kept twice. `prompt` is copied verbatim from the paper file, maths
 * delimiters and all, so the test beside this file can check it against the
 * archive character for character. `markup` is the same problem written for
 * the canvas that prints the sheet, which cannot run the maths typesetter: a
 * variable is set between asterisks (`*n*`) and a superscript in `^{...}`.
 * The test also checks that the prose of the two agrees, word for word.
 */

import type { ArchiveFamilyFigure } from '../archiveFigures';

export type Family = ArchiveFamilyFigure['family'];

export interface Sheet {
  /** The archive's question id. */
  id: string;
  contest: string;
  year: number;
  /** The problem's number on its paper. */
  label: string;
  family: Family;
  /** Verbatim from the paper file. */
  prompt: string;
  /** The prompt in the sheet's own small markup. */
  markup: string;
  /** The answer choices of a multiple-choice problem, as printed. */
  choices?: string[];
}

/** How the answer to a problem in each bank is given. */
export const ANSWER_FORMAT: Record<Family, string> = {
  'AMC 12': 'One of five choices',
  AIME: 'An integer from 0 to 999',
  USAMO: 'A written proof',
  IMO: 'A written proof',
};

export const SHEETS: Sheet[] = [
  {
    id: 'imo-1959-1', contest: 'IMO', year: 1959, label: '1', family: 'IMO',
    prompt: 'Prove that the fraction \\(\\frac{21n+4}{14n+3}\\) is irreducible for every natural number \\(n\\).',
    markup: 'Prove that the fraction (21*n* + 4)/(14*n* + 3) is irreducible for every natural number *n*.',
  },
  {
    id: 'imo-1984-1', contest: 'IMO', year: 1984, label: '1', family: 'IMO',
    prompt: 'Let \\(x\\), \\(y\\), \\(z\\) be nonnegative real numbers with \\(x + y + z = 1\\). Show that \\(0 \\leq xy+yz+zx-2xyz \\leq \\frac{7}{27}\\)',
    markup: 'Let *x*, *y*, *z* be nonnegative real numbers with *x* + *y* + *z* = 1. Show that 0 ≤ *xy* + *yz* + *zx* − 2*xyz* ≤ 7/27.',
  },
  {
    id: 'imo-1988-6', contest: 'IMO', year: 1988, label: '6', family: 'IMO',
    prompt: 'Let \\(a\\) and \\(b\\) be positive integers such that \\(ab + 1\\) divides \\(a^{2} + b^{2}\\). Show that \\(\\frac {a^{2} + b^{2}}{ab + 1}\\) is the square of an integer.',
    markup: 'Let *a* and *b* be positive integers such that *ab* + 1 divides *a*^{2} + *b*^{2}. Show that (*a*^{2} + *b*^{2})/(*ab* + 1) is the square of an integer.',
  },
  {
    id: 'imo-2000-5', contest: 'IMO', year: 2000, label: '5', family: 'IMO',
    prompt: 'Does there exist a positive integer \\(n\\) such that \\(n\\) has exactly 2000 prime divisors and \\(n\\) divides \\(2^n + 1\\)?',
    markup: 'Does there exist a positive integer *n* such that *n* has exactly 2000 prime divisors and *n* divides 2^{*n*} + 1?',
  },
  {
    id: 'imo-2007-5', contest: 'IMO', year: 2007, label: '5', family: 'IMO',
    prompt: 'Let \\(a\\) and \\(b\\) be positive integers. Show that if \\(4ab-1\\) divides \\((4a^2-1)^2\\), then \\(a=b\\).',
    markup: 'Let *a* and *b* be positive integers. Show that if 4*ab* − 1 divides (4*a*^{2} − 1)^{2}, then *a* = *b*.',
  },
  {
    id: 'usajmo-2011-1', contest: 'USAJMO', year: 2011, label: '1', family: 'USAMO',
    prompt: 'Find all positive integers $n$ such that $2^{n}+12^{n}+2011^{n}$ is a perfect square.',
    markup: 'Find all positive integers *n* such that 2^{*n*} + 12^{*n*} + 2011^{*n*} is a perfect square.',
  },
  {
    id: 'aime-2011-ii-p2', contest: 'AIME II', year: 2011, label: '2', family: 'AIME',
    prompt: 'On square $ABCD$, point $E$ lies on side $AD$ and point $F$ lies on side $BC$, so that $BE=EF=FD=30$. Find the area of the square $ABCD$.',
    markup: 'On square *ABCD*, point *E* lies on side *AD* and point *F* lies on side *BC*, so that *BE* = *EF* = *FD* = 30. Find the area of the square *ABCD*.',
  },
  {
    id: 'aime-2014-ii-p9', contest: 'AIME II', year: 2014, label: '9', family: 'AIME',
    prompt: 'Ten chairs are arranged in a circle. Find the number of subsets of this set of chairs that contain at least three adjacent chairs.',
    markup: 'Ten chairs are arranged in a circle. Find the number of subsets of this set of chairs that contain at least three adjacent chairs.',
  },
  {
    id: 'aime-2016-i-p12', contest: 'AIME I', year: 2016, label: '12', family: 'AIME',
    prompt: 'Find the least positive integer $m$ such that $m^2 - m + 11$ is a product of at least four not necessarily distinct primes.',
    markup: 'Find the least positive integer *m* such that *m*^{2} − *m* + 11 is a product of at least four not necessarily distinct primes.',
  },
  {
    id: 'amc12-2016b-p16', contest: 'AMC 12B', year: 2016, label: '16', family: 'AMC 12',
    prompt: 'In how many ways can $345$ be written as the sum of an increasing sequence of two or more consecutive positive integers?',
    markup: 'In how many ways can 345 be written as the sum of an increasing sequence of two or more consecutive positive integers?',
    choices: ['1', '3', '5', '6', '7'],
  },
  {
    id: 'usamo-2022-4', contest: 'USAMO', year: 2022, label: '4', family: 'USAMO',
    prompt: 'Find all pairs of primes \\((p, q)\\) for which \\(p-q\\) and \\(pq-q\\) are both perfect squares.',
    markup: 'Find all pairs of primes (*p*, *q*) for which *p* − *q* and *pq* − *q* are both perfect squares.',
  },
  {
    id: 'amc12-2024a-p6', contest: 'AMC 12A', year: 2024, label: '6', family: 'AMC 12',
    prompt: 'The product of three integers is $60$. What is the least possible positive sum of the three integers?',
    markup: 'The product of three integers is 60. What is the least possible positive sum of the three integers?',
    choices: ['2', '3', '5', '6', '13'],
  },
];

export interface Run {
  text: string;
  italic: boolean;
  sup: boolean;
}

/** Splits a sheet's markup into runs of plain, italic and superscript text. */
export function parseMarkup(source: string): Run[] {
  const runs: Run[] = [];
  let italic = false;
  let sup = false;
  let buffer = '';
  const flush = () => {
    if (buffer) runs.push({ text: buffer, italic, sup });
    buffer = '';
  };
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (char === '*') { flush(); italic = !italic; }
    else if (char === '^' && source[index + 1] === '{') { flush(); sup = true; index += 1; }
    else if (char === '}' && sup) { flush(); sup = false; }
    else buffer += char;
  }
  flush();
  return runs;
}
