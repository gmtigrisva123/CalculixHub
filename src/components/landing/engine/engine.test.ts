import { describe, expect, it } from 'vitest';
import { evaluatePlacement, recommendedSource, tierForTheta, TARGET_SEM, type ResponseRecord } from '../../../domain/irt';
import { ITEM_BANK } from '../../../domain/itemBank';
import { LEVELS, START, height, read, stopSentence } from './belief';
import { originLabel, originOf } from './origin';
import { LEARNER, next, simulate } from './replay';

describe('what the demo reads off the engine', () => {
  it('starts where the engine starts everyone', () => {
    expect(START.answered).toBe(0);
    expect(START.theta).toBeCloseTo(0, 6);
    expect(START.sem).toBeGreaterThan(0.95);
    expect(START.tier).toBe('Intermediate');
  });

  it('reports the engine’s own confidence and decision', () => {
    const responses: ResponseRecord[] = ITEM_BANK.slice(0, 5).map((item, index) => ({ item, correct: index % 2 === 0, latencySec: 0 }));
    const reading = read(responses, ITEM_BANK);
    expect(reading.decision).toEqual(evaluatePlacement(responses, ITEM_BANK));
    expect(reading.confidence).toBe(reading.decision.confidence);
    // The confidence does not depend on what is left to ask, so it can be read before the bank has loaded.
    expect(read(responses).confidence).toBeCloseTo(reading.confidence, 12);
  });

  it('has a plain sentence for every way a placement can end', () => {
    for (const reason of ['precision', 'classification', 'limited-information', 'bank-exhausted'] as const) {
      const sentence = stopSentence({ stop: true, reason, confidence: 1 });
      expect(sentence.length, reason).toBeGreaterThan(10);
      expect(sentence, reason).not.toMatch(/theta|θ|sem\b|variance|posterior|uncertaint/i);
    }
  });
});

describe('the ladder of levels', () => {
  it('draws the four levels where the engine draws them, top first', () => {
    expect(LEVELS.map(level => level.tier)).toEqual(['Olympiad', 'Advanced', 'Intermediate', 'Foundation']);
    for (let index = 0; index < LEVELS.length; index++) {
      const level = LEVELS[index];
      expect(tierForTheta(level.from), level.tier).toBe(level.tier);
      expect(tierForTheta(level.to - 1e-6), level.tier).toBe(level.tier);
      // Each level begins exactly where the one under it ends.
      if (index < LEVELS.length - 1) expect(LEVELS[index + 1].to).toBe(level.from);
    }
  });

  it('names for each level the contests the engine recommends there', () => {
    for (const level of LEVELS) {
      for (let theta = level.from; theta < level.to; theta += 0.05) {
        expect(level.contests, `${level.tier} at ${theta.toFixed(2)}`).toContain(recommendedSource(theta));
      }
    }
  });

  it('gives every level the same height and keeps the marker inside the level named', () => {
    expect(height(-3)).toBe(0);
    expect(height(3)).toBe(1);
    expect(height(-99)).toBe(0);
    expect(height(99)).toBe(1);
    for (let index = 0; index < LEVELS.length; index++) {
      const level = LEVELS[index];
      const floor = (LEVELS.length - 1 - index) / LEVELS.length;
      expect(height(level.from)).toBeCloseTo(floor, 12);
      expect(height((level.from + level.to) / 2)).toBeCloseTo(floor + 0.5 / LEVELS.length, 12);
    }
    // It only ever rises with the estimate.
    let before = -1;
    for (let theta = -3.5; theta <= 3.5; theta += 0.05) {
      const now = height(theta);
      expect(now).toBeGreaterThanOrEqual(before);
      before = now;
    }
  });
});

describe('the simulated placement the page replays', () => {
  const steps = simulate();
  const last = steps[steps.length - 1];

  it('is deterministic', () => {
    expect(simulate().map(step => step.correct)).toEqual(steps.map(step => step.correct));
  });

  it('asks each problem the engine would ask, never twice', () => {
    const asked = steps.slice(1).map(step => step.item!.id);
    expect(new Set(asked).size).toBe(asked.length);
    const responses: ResponseRecord[] = [];
    for (const step of steps.slice(1)) {
      expect(next(responses)!.id).toBe(step.item!.id);
      responses.push({ item: step.item!, correct: step.correct!, latencySec: 0 });
    }
  });

  it('ends because the engine is sure enough, close to the learner’s real ability', () => {
    expect(last.reading.decision.stop).toBe(true);
    expect(last.reading.decision.reason).toBe('precision');
    expect(last.reading.sem).toBeLessThanOrEqual(TARGET_SEM);
    expect(Math.abs(last.reading.theta - LEARNER.theta)).toBeLessThan(last.reading.sem);
    expect(steps.slice(0, -1).every(step => !step.reading.decision.stop)).toBe(true);
  });

  it('is short enough to watch and shows both kinds of evidence', () => {
    const answers = steps.slice(1).map(step => step.correct);
    expect(answers.length).toBeGreaterThanOrEqual(8);
    expect(answers.length).toBeLessThanOrEqual(16);
    expect(answers).toContain(true);
    expect(answers).toContain(false);
  });

  it('closes in: the doubt at the end is a fraction of the doubt at the start', () => {
    expect(steps[0].reading.sem).toBeGreaterThan(last.reading.sem * 2.5);
    const tall = (step: typeof last) => height(step.reading.theta + step.reading.sem) - height(step.reading.theta - step.reading.sem);
    expect(tall(steps[0])).toBeGreaterThan(tall(last) * 1.8);
  });

  it('ends on a level the ladder can show with some confidence', () => {
    expect(LEVELS.map(level => level.tier)).toContain(last.reading.tier);
    expect(last.reading.confidence).toBeGreaterThan(0.6);
  });
});

describe('citing a problem from the placement bank', () => {
  it('reads the paper out of every id in the bank', () => {
    for (const item of ITEM_BANK) expect(originOf(item.id), item.id).not.toBeNull();
  });

  it('writes the citation the way the page prints it', () => {
    expect(originLabel('amc12-2022a-p4')).toBe('AMC 12A 2022, Problem 4');
    expect(originLabel('aime-2025-p17')).toBe('AIME 2025, Problem 17');
    expect(originLabel('imo-1968-p2')).toBe('IMO 1968, Problem 2');
    expect(originLabel('something-else')).toBe('something-else');
  });
});
