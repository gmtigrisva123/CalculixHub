/**
 * What the demo on the landing page reads off the placement engine.
 *
 * Nothing here estimates anything: every value is the engine's own
 * (src/domain/irt.ts), gathered into one object and turned into the plain
 * things the page shows: which of four levels, how sure, and where on the
 * ladder the marker stands. The page never prints the engine's own scale.
 */

import {
  estimateAbility,
  evaluatePlacement,
  recommendedSource,
  tierForTheta,
  type IRTItem,
  type ItemSource,
  type PlacementDecision,
  type ResponseRecord,
  type Tier,
} from '../../../domain/irt';

export interface Reading {
  /** How many answers the engine has heard. */
  answered: number;
  /** The engine's estimate, on its own scale. */
  theta: number;
  /** How far off that estimate may be, on the same scale. */
  sem: number;
  /** The level the estimate falls in. */
  tier: Tier;
  /** The contest level the estimate matches. */
  source: ItemSource;
  /** How sure the engine is of `tier`, from 0 to 1. */
  confidence: number;
  decision: PlacementDecision;
}

/**
 * The engine's state after `responses`.
 *
 * `bank` is what is left to ask; the stopping decision depends on it. The
 * confidence does not, so the level can be read before the bank has been
 * downloaded by passing an empty one (the decision is then ignored).
 */
export function read(responses: ResponseRecord[], bank: readonly IRTItem[] = []): Reading {
  const { theta, sem } = estimateAbility(responses);
  const decision = evaluatePlacement(responses, bank as IRTItem[]);
  return {
    answered: responses.length,
    theta,
    sem,
    tier: tierForTheta(theta),
    source: recommendedSource(theta),
    confidence: decision.confidence,
    decision,
  };
}

/** Before any answer: where the engine starts everyone. */
export const START: Reading = read([]);

export interface Level {
  tier: Tier;
  /** The stretch of the engine's scale the level covers. The outer two are drawn out to ±3, past which the engine hardly ever goes. */
  from: number;
  to: number;
  /** What its problems are as hard as, in the words the page uses. */
  contests: string;
}

/** The four levels, top of the ladder first. `tierForTheta` and `recommendedSource` draw the same lines. */
export const LEVELS: readonly Level[] = [
  { tier: 'Olympiad', from: 1.2, to: 3, contests: 'USAMO and IMO level' },
  { tier: 'Advanced', from: 0.4, to: 1.2, contests: 'AIME level' },
  { tier: 'Intermediate', from: -0.8, to: 0.4, contests: 'AMC 10 level' },
  { tier: 'Foundation', from: -3, to: -0.8, contests: 'AMC 8 level' },
];

/**
 * How far up the ladder an estimate stands: 0 at the foot of Foundation, 1 at
 * the top of Olympiad. Every level is given the same height, so the marker is
 * always inside the level the engine names.
 */
export function height(theta: number): number {
  const rungs = LEVELS.length;
  for (let index = 0; index < rungs; index++) {
    const level = LEVELS[index];
    if (theta >= level.from || index === rungs - 1) {
      const within = Math.max(0, Math.min(1, (theta - level.from) / (level.to - level.from)));
      return (rungs - 1 - index + within) / rungs;
    }
  }
  return 0;
}

/** Why a run ended, in plain words, to follow "it stopped because". */
export function stopSentence(decision: PlacementDecision): string {
  switch (decision.reason) {
    case 'precision': return 'it had narrowed the level down far enough';
    case 'classification': return 'one level clearly fits';
    case 'limited-information': return 'none of the problems it has left would change the result';
    case 'bank-exhausted': return 'it has run out of problems to ask';
    default: return 'it is still working the level out';
  }
}
