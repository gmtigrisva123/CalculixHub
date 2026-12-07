/**
 * The placement engine, run for the landing page.
 *
 * Two things live here, and both are the real engine against the real bank.
 * `simulate` plays a whole placement for a learner of known ability, who
 * answers each problem correctly with exactly the probability the model gives;
 * the page replays it on arrival. `next` is the engine's choice of problem
 * for whatever answers a visitor has given so far, for when they take over.
 *
 * This file brings the item bank with it, so the page asks for it after its
 * first frame rather than with it.
 */

import { ITEM_BANK } from '../../../domain/itemBank';
import { probCorrect, selectNextItem, type IRTItem, type ResponseRecord } from '../../../domain/irt';
import { read, type Reading } from './belief';

export interface Step {
  /** The problem answered to reach this step; null for the prior. */
  item: IRTItem | null;
  correct: boolean | null;
  reading: Reading;
}

/** A small seeded generator (mulberry32), so every visitor watches the same run. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** The learner the page follows: strong, not flawless, so the run shows both kinds of evidence. */
export const LEARNER = { theta: 0.9, seed: 4 } as const;

/** The engine's pick for the answers so far, or null once the bank is used up. */
export function next(responses: ResponseRecord[], bank: IRTItem[] = ITEM_BANK): IRTItem | null {
  return selectNextItem(bank, responses, 0);
}

/** One whole placement: steps[0] is the prior, steps[k] follows the k-th answer, and the last is where the engine stopped. */
export function simulate(learner: { theta: number; seed: number } = LEARNER, bank: IRTItem[] = ITEM_BANK): Step[] {
  const random = seeded(learner.seed);
  const responses: ResponseRecord[] = [];
  const steps: Step[] = [{ item: null, correct: null, reading: read(responses, bank) }];
  while (!steps[steps.length - 1].reading.decision.stop) {
    const item = next(responses, bank);
    if (!item) break;
    const correct = random() < probCorrect(learner.theta, item);
    responses.push({ item, correct, latencySec: 0 });
    steps.push({ item, correct, reading: read(responses, bank) });
  }
  return steps;
}

export { ITEM_BANK as BANK };
