/**
 * What is on the desk, and the problem each thing comes from.
 *
 * The landing page makes one claim: everything on the desk is a problem. This
 * file is that claim written down. Every object in the photographs is named in
 * a real problem in the archive, and is built to that problem's own figures:
 * the lampshade is a frustum six inches across the top, the clock stopped at
 * 9:45, there are eleven dice. Six of them can be tried on the page.
 *
 * Each problem is copied verbatim, with its answer choices, and the test beside
 * this file checks every one against the paper it came from, character for
 * character, and that the answer given here is the archive's. The hints and
 * reasons are this page's own words.
 */

export type DeskObjectId = 'mug' | 'book' | 'cards' | 'clock' | 'lamp' | 'dice';

export interface DeskProblem {
  /** The archive's question id. */
  id: string;
  /** How the page cites it. */
  cite: string;
  /** Verbatim from the paper. */
  prompt: string;
  /** The five choices of a multiple-choice problem, verbatim. Absent for an AIME problem. */
  options?: string[];
  /** The index of the right choice, or the integer answer of an AIME problem. */
  answer: number;
}

export interface DeskObject {
  id: DeskObjectId;
  /** What the page calls it. */
  name: string;
  /** The kind of problem it is. */
  kind: string;
  /** What its photograph shows, for anyone who cannot see it. */
  alt: string;
  /** How the object on the desk matches the problem's figures. */
  built: string;
  problem: DeskProblem;
  /** A nudge that does not give the answer away. */
  hint: string;
  /** Shown once the answer is found: the idea, in a few words. */
  reason: string;
}

/**
 * The six that can be picked up, in the order their papers put them. A contest paper runs from its
 * easiest problem to its hardest, so the later the number, the harder the problem.
 */
export const DESK_OBJECTS: DeskObject[] = [
  {
    id: 'mug',
    name: 'The coffee',
    kind: 'Warm-up',
    alt: "A stoneware mug of black coffee on the desk, the lamp’s light on its rim.",
    built: 'A large mug of pour-over, most of it still there.',
    problem: {
      id: 'amc12-2025b-p1',
      cite: 'AMC 12B 2025 · Problem 1',
      prompt: "The instructions on a $350$-gram bag of coffee beans say that proper brewing of a large mug of pour-over coffee requires $20$ grams of coffee beans. What is the greatest number of properly brewed large mugs of coffee that can be made from the coffee beans in that bag?",
      options: ["$16$", "$17$", "$18$", "$19$", "$20$"],
      answer: 1,
    },
    hint: 'Half a mug is not a properly brewed mug.',
    reason: '$350 \\div 20 = 17.5$: seventeen full mugs, and ten grams of beans left in the bag.',
  },
  {
    id: 'book',
    name: 'The book',
    kind: 'Algebra',
    alt: "A cloth-bound book with a ribbon marker, lying closed beside the pile of past papers.",
    built: 'Bound to the page: 187 leaves, 374 pages.',
    problem: {
      id: 'aime-2016-i-p5',
      cite: 'AIME I 2016 · Problem 5',
      prompt: "Anh read a book. On the first day she read $n$ pages in $t$ minutes, where $n$ and $t$ are positive integers. On the second day Anh read $n + 1$ pages in $t + 1$ minutes. Each day thereafter Anh read one more page than she read on the previous day, and it took her one more minute than on the previous day until she completely read the $374$ page book. It took her a total of $319$ minutes to read the book. Find $n + t$.",
      answer: 53,
    },
    hint: 'Pages and minutes are both sums of consecutive whole numbers, over the same number of days. What can that number of days be?',
    reason: 'Over $d$ days, $d(2n+d-1)=748$ and $d(2t+d-1)=638$, so $d$ divides $\\gcd(748,638)=22$. Only $d=11$ gives whole numbers: $n=29$ and $t=24$.',
  },
  {
    id: 'cards',
    name: 'The cards',
    kind: 'Combinatorics',
    alt: "Six cards numbered 1, 2, 5, 3, 4, 6 in a row on the desk; the 5 is pushed a little out of line.",
    built: 'Six cards, laid out so that lifting the 5 leaves the rest in order.',
    problem: {
      id: 'aime-2020-i-p5',
      cite: 'AIME I 2020 · Problem 5',
      prompt: "Six cards numbered $1$ through $6$ are to be lined up in a row. Find the number of arrangements of these six cards where one of the cards can be removed leaving the remaining five cards in either ascending or descending order.",
      answer: 52,
    },
    hint: 'Start from 1 2 3 4 5 6, lift one card and put it down somewhere else. How many rows can that make, and which did you count twice?',
    reason: 'One card can move to $6\\times 5=30$ places, but swapping two neighbours is counted twice, five times over: $25$ rows, and the untouched one makes $26$. Descending gives $26$ more.',
  },
  {
    id: 'clock',
    name: 'The clock',
    kind: 'Geometry',
    alt: "A twin-bell alarm clock, stopped at a quarter to ten.",
    built: 'Set to the minute it stops: 9:45.',
    problem: {
      id: 'amc12-2025b-p16',
      cite: 'AMC 12B 2025 · Problem 16',
      prompt: "An analog clock starts at midnight and runs for $2025$ minutes before stopping. What is the tangent of the acute angle between the hour hand and the minute hand when the clock stops?",
      options: ["$0$", "$\\sqrt{2}-1$", "$2-\\sqrt{2}$", "$\\frac{\\sqrt{2}}{2}$", "$3-\\sqrt{2}$"],
      answer: 1,
    },
    hint: '$2025$ minutes is $33$ hours and $45$ minutes. Read the clock on the desk.',
    reason: 'It stops at 9:45. The minute hand is on the 9 and the hour hand is three quarters of the way to the 10: $22.5^\\circ$ apart, and $\\tan 22.5^\\circ=\\sqrt{2}-1$.',
  },
  {
    id: 'lamp',
    name: 'The lamp',
    kind: 'Geometry',
    alt: "The lampshade: linen over a wire ring at top and bottom, lit from inside.",
    built: 'The shade is the problem’s frustum, to the inch: 6 across the top, 12 across the bottom, $3\\sqrt{3}$ tall.',
    problem: {
      id: 'amc12-2023b-p21',
      cite: 'AMC 12B 2023 · Problem 21',
      prompt: "A lampshade is made in the form of the lateral surface of the frustum of a right circular cone. The height of the frustum is $3\\sqrt3$ inches, its top diameter is $6$ inches, and its bottom diameter is $12$ inches. A bug is at the bottom of the lampshade and there is a glob of honey on the top edge of the lampshade at the spot farthest from the bug. The bug wants to crawl to the honey, but it must stay on the surface of the lampshade. What is the length in inches of its shortest path to the honey?",
      options: ["$6 + 3\\pi$", "$6 + 6\\pi$", "$6\\sqrt3$", "$6\\sqrt5$", "$6\\sqrt3 + \\pi$"],
      answer: 4,
    },
    hint: 'Cut the shade down its side and lay it flat. What shape is it, and can a straight line always stay on it?',
    reason: 'Flat, the shade is half a ring with radii $6$ and $12$. The straight line would cross the hole, so the path follows a tangent to the inner edge, $\\sqrt{12^2-6^2}=6\\sqrt{3}$, then runs round that edge for $6\\cdot\\tfrac{\\pi}{6}=\\pi$.',
  },
  {
    id: 'dice',
    name: 'The dice',
    kind: 'Number theory',
    alt: "Red dice scattered on the desk in the lamplight.",
    built: 'As many dice as the answer. Count them if you like.',
    problem: {
      id: 'amc12-2023b-p23',
      cite: 'AMC 12B 2023 · Problem 23',
      prompt: "When $n$ standard six-sided dice are rolled, the product of the numbers rolled can be any of $936$ possible values. What is $n$?",
      options: ["$11$", "$6$", "$8$", "$10$", "$9$"],
      answer: 0,
    },
    hint: 'Every product is $2^a3^b5^c$. Count the triples $(a,b,c)$ instead of the products. Or count the dice in the picture.',
    reason: 'Counting the triples that $n$ dice can make gives $\\tfrac{1}{2}(n+1)^2(n+2)$, which is $936$ when $n=11$. There are eleven dice on the desk.',
  },
];

export const deskObject = (id: DeskObjectId): DeskObject => DESK_OBJECTS.find(entry => entry.id === id)!;

/** Everything the opening picture labels: the six above, and what else is lying there. */
export interface DeskLabel {
  /** The name of its point in the camera track (see desk/manifest.ts). */
  spot: string;
  name: string;
  /** The archive's question id, where the thing is a single problem. */
  problem?: string;
  /** A short citation: paper and problem number. */
  cite: string;
  /** One line about it, shown when it is pointed at. */
  line: string;
  /** The object to open in "Pick one up", or the section it leads to. */
  opens?: DeskObjectId;
  href?: string;
}

export const DESK_LABELS: DeskLabel[] = [
  { spot: 'lamp', name: 'The lamp', problem: 'amc12-2023b-p21', cite: 'AMC 12B 2023 · 21', line: 'A lampshade is the frustum of a cone. A bug wants the honey on its far rim.', opens: 'lamp' },
  { spot: 'clock', name: 'The clock', problem: 'amc12-2025b-p16', cite: 'AMC 12B 2025 · 16', line: 'Started at midnight, stopped 2025 minutes later. What is the angle between its hands?', opens: 'clock' },
  { spot: 'mug', name: 'The coffee', problem: 'amc12-2025b-p1', cite: 'AMC 12B 2025 · 1', line: 'Twenty grams of beans to the mug, and a 350-gram bag.', opens: 'mug' },
  { spot: 'book', name: 'The book', problem: 'aime-2016-i-p5', cite: 'AIME I 2016 · 5', line: '374 pages, read a page more and a minute longer each day.', opens: 'book' },
  { spot: 'cards', name: 'The cards', problem: 'aime-2020-i-p5', cite: 'AIME I 2020 · 5', line: 'Six cards in a row. Lift one and the other five are in order.', opens: 'cards' },
  { spot: 'dice', name: 'The dice', problem: 'amc12-2023b-p23', cite: 'AMC 12B 2023 · 23', line: 'Their product can take 936 values. How many dice is that?', opens: 'dice' },
  { spot: 'coins', name: 'The coins', problem: 'aime-2021-i-p4', cite: 'AIME I 2021 · 4', line: '66 identical coins in three piles, each larger than the last.' },
  { spot: 'rooks', name: 'The rooks', problem: 'aime-2016-ii-p13', cite: 'AIME II 2016 · 13', line: 'Six rooks on a 6 × 6 board, no two in a row or a column.' },
  { spot: 'circles', name: 'The two circles', problem: 'amc12-2015a-p11', cite: 'AMC 12A 2015 · 11', line: 'Radius 2, radius 3, and every line tangent to both.', href: '#hands' },
  { spot: 'pentagon', name: 'The folded pentagon', problem: 'amc12-2023b-p25', cite: 'AMC 12B 2023 · 25', line: 'A paper pentagon with its five corners folded to the centre.' },
  { spot: 'archive', name: 'The pile', cite: '233 past papers', line: 'Every paper in the archive, 1959 to 2026, one sheaf each.', href: '#archive' },
];

/** The problem the page lets the reader work with their hands: the two circles on the sheet. */
export const TANGENT_PROBLEM: DeskProblem = {
  id: 'amc12-2015a-p11',
  cite: 'AMC 12A 2015 · Problem 11',
  prompt: 'On a sheet of paper, Isabella draws a circle of radius $2$, a circle of radius $3$, and all possible lines simultaneously tangent to both circles. Isabella notices that she has drawn exactly $k \\ge 0$ lines. How many different values of $k$ are possible?',
  options: ['$2$', '$3$', '$4$', '$5$', '$6$'],
  answer: 3,
};

/** What the scratch sheet under the exam paper is working on: the first problem of the first IMO. */
export const SCRATCH_PROBLEM = { id: 'imo-1959-1', cite: 'IMO 1959 · Problem 1' } as const;
