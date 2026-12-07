import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARCHIVE_FAMILIES, ARCHIVE_PAPERS, archiveCounts, findArchivePaper, type ArchiveQuestion } from '../../domain/examArchive';
import { ITEM_BANK } from '../../domain/itemBank';
import { LEVELS } from './engine/belief';
import { simulate, type Step } from './engine/replay';
import { ARCHIVE, PLACEMENT, SPECIMENS } from './figures';

describe('the archive figures on the landing page', () => {
  it('match the catalog exactly', () => {
    const counts = archiveCounts();
    expect(ARCHIVE.problems).toBe(counts.questions);
    expect(ARCHIVE.papers).toBe(counts.papers);
    expect(ARCHIVE.proofs).toBe(counts.proofs);
    expect(ARCHIVE.firstYear).toBe(counts.firstYear);
    expect(ARCHIVE.lastYear).toBe(counts.lastYear);
    expect(ARCHIVE.shelves.map(entry => entry.shelf)).toEqual(ARCHIVE_FAMILIES);
    for (const entry of ARCHIVE.shelves) {
      expect(entry.papers, entry.shelf).toBe(counts.families[entry.shelf].papers);
      expect(entry.problems, entry.shelf).toBe(counts.families[entry.shelf].questions);
    }
  });

  it('draw each shelf over exactly the years it has a paper for', () => {
    for (const entry of ARCHIVE.shelves) {
      const held = [...new Set(ARCHIVE_PAPERS.filter(paper => paper.family === entry.shelf && paper.year).map(paper => paper.year as number))].sort((a, b) => a - b);
      const drawn: number[] = [];
      for (const [from, to] of entry.years) for (let year = from; year <= to; year++) drawn.push(year);
      expect(drawn, entry.shelf).toEqual(held);
    }
  });
});

describe('what the landing page says about the placement', () => {
  // Placements for learners across the whole range, each answering as the model says they would.
  const runs: Step[][] = [];
  for (let theta = -2.5; theta <= 2.5; theta += 0.5) {
    for (let seed = 1; seed <= 12; seed++) runs.push(simulate({ theta, seed }));
  }

  it('never stops before two answers in each area, which is the fewest it quotes', () => {
    const areas = new Set(ITEM_BANK.map(item => item.domain)).size;
    expect(PLACEMENT.fewest).toBe(2 * areas);
    expect(Math.min(...runs.map(run => run.length - 1))).toBe(PLACEMENT.fewest);
  });

  it('usually takes the number of answers it quotes', () => {
    const lengths = runs.map(run => run.length - 1).sort((a, b) => a - b);
    // "About": within one answer of both the middle placement and the average one.
    const median = lengths[Math.floor(lengths.length / 2)];
    const mean = lengths.reduce((sum, length) => sum + length, 0) / lengths.length;
    expect(Math.abs(median - PLACEMENT.usual)).toBeLessThanOrEqual(1);
    expect(Math.abs(mean - PLACEMENT.usual)).toBeLessThanOrEqual(1);
    // "Usually": three placements in four end within a few answers of it.
    const near = lengths.filter(length => Math.abs(length - PLACEMENT.usual) <= 4).length;
    expect(near / lengths.length).toBeGreaterThan(0.75);
  });

  it('places a learner on one of the levels it counts', () => {
    expect(PLACEMENT.levels).toBe(LEVELS.length);
    expect(new Set(runs.map(run => run[run.length - 1].reading.tier)).size).toBe(PLACEMENT.levels);
  });

  it('does ask a harder problem after a right answer, and an easier one after a wrong one, most of the time', () => {
    let harder = 0, right = 0, easier = 0, wrong = 0;
    for (const run of runs) {
      for (let at = 1; at < run.length - 1; at++) {
        const now = run[at].item!, then = run[at + 1].item!;
        if (run[at].correct) { right++; if (then.b > now.b) harder++; }
        else { wrong++; if (then.b < now.b) easier++; }
      }
    }
    expect(harder / right).toBeGreaterThan(0.65);
    expect(easier / wrong).toBeGreaterThan(0.65);
  });
});

describe('the four problems printed on the landing page', () => {
  it('are word for word what the archive holds', () => {
    expect(SPECIMENS.map(specimen => specimen.shelf)).toEqual(ARCHIVE_FAMILIES);
    for (const specimen of SPECIMENS) {
      const paper = findArchivePaper(specimen.paper);
      expect(paper, specimen.paper).toBeDefined();
      expect(paper!.family).toBe(specimen.shelf);
      const file = JSON.parse(readFileSync(`src/data/examArchive/papers/${specimen.paper}.json`, 'utf8')) as { questions: ArchiveQuestion[] };
      const question = file.questions.find(entry => entry.id === specimen.id);
      expect(question, specimen.id).toBeDefined();
      expect(question!.prompt).toBe(specimen.prompt);
      expect(question!.kind).toBe(specimen.kind);
      expect(specimen.cite).toBe(`${paper!.contest}, ${paper!.year}, Problem ${question!.number}`);
      if (specimen.kind === 'choice') {
        expect(question!.options).toEqual(specimen.options);
        expect(question!.answerIndex).toBe(specimen.answerIndex);
      }
      if (specimen.kind === 'numeric') expect(question!.answer).toBe(specimen.answer);
      if (specimen.kind === 'proof') expect(question!.solutions?.length).toBe(specimen.solutions);
    }
  });

  it('give away nothing from the placement bank', () => {
    const bank = new Set(ITEM_BANK.map(item => item.id));
    const prompts = new Set(ITEM_BANK.map(item => item.question));
    for (const specimen of SPECIMENS) {
      expect(bank.has(specimen.id), specimen.id).toBe(false);
      expect(prompts.has(specimen.prompt), specimen.id).toBe(false);
    }
  });
});
