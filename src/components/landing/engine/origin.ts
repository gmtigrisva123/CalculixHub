/**
 * Where a problem in the placement bank comes from, read from its id.
 *
 * The bank's `source` field is a level band, not a citation: the easiest items
 * are filed under "AMC 8" though every one of them is an AMC 12 question. The
 * id records the real paper, so the landing page cites from that.
 */

export interface Origin {
  contest: string;
  year: number;
  problem: number;
}

const CONTESTS: Record<string, string> = { amc12: 'AMC 12', aime: 'AIME', usamo: 'USAMO', imo: 'IMO' };

export function originOf(id: string): Origin | null {
  const match = /^(amc12|aime|usamo|imo)-(\d{4})([ab])?-p(\d+)$/.exec(id);
  if (!match) return null;
  const [, family, year, sitting, problem] = match;
  return { contest: `${CONTESTS[family]}${sitting ? sitting.toUpperCase() : ''}`, year: Number(year), problem: Number(problem) };
}

/** "AMC 12A 2022, Problem 4", or the bare id for one that does not follow the pattern. */
export function originLabel(id: string): string {
  const origin = originOf(id);
  return origin ? `${origin.contest} ${origin.year}, Problem ${origin.problem}` : id;
}
