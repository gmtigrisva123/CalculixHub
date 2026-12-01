import { describe, expect, it } from 'vitest';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { findArchivePaper, loadArchivePaper } from '../../domain/examArchive';
import { HERO_FAMILIES, HERO_POSITIONS, HERO_PROBLEMS, nearestProblem } from './heroProblems';

/** The words of a prompt outside its mathematics: what a hand-set copy has to keep. */
function proseWords(text: string): string[] {
  return text
    .replace(/\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$/g, ' ')
    .split(/[^A-Za-z]+/)
    .filter(word => word.length > 2);
}

/** The words of a hand-set copy outside its variables, which are set in italic. */
function textOf(node: Parameters<typeof createElement>[2]): string {
  return renderToStaticMarkup(createElement(Fragment, null, node)).replace(/<i>[\s\S]*?<\/i>/g, ' ').replace(/<[^>]+>/g, ' ');
}

describe('the hero difficulty ruler', () => {
  it('quotes each problem exactly as the archive holds it', async () => {
    for (const problem of HERO_PROBLEMS) {
      const paperId = problem.id.replace(/-p?\d+$/, '');
      const paper = findArchivePaper(paperId);
      expect(paper, problem.id).toBeDefined();
      expect(paper!.family, problem.id).toBe(problem.family);
      expect(paper!.contest, problem.id).toBe(problem.contest);
      expect(paper!.year, problem.id).toBe(problem.year);
      const question = (await loadArchivePaper(paperId)).find(entry => entry.id === problem.id);
      expect(question?.prompt, problem.id).toBe(problem.prompt);
      expect(question!.label, problem.id).toBe(problem.label);
      if (problem.choices) expect(question!.options?.map(option => option.replace(/\$/g, '')), problem.id).toEqual(problem.choices);
    }
  });

  it('keeps every word of the prompt in the hand-set copy', () => {
    for (const problem of HERO_PROBLEMS) {
      const set = textOf(problem.body).split(/[^A-Za-z]+/).filter(word => word.length > 2);
      expect(set, problem.id).toEqual(proseWords(problem.prompt));
    }
  });

  it('places the problems from easiest to hardest, each in its own bank’s quarter', () => {
    HERO_PROBLEMS.forEach((problem, index) => {
      const quarter = HERO_FAMILIES.findIndex(entry => entry.family === problem.family);
      expect(HERO_POSITIONS[index]).toBeGreaterThan(quarter / 4);
      expect(HERO_POSITIONS[index]).toBeLessThan((quarter + 1) / 4);
      if (index > 0) expect(HERO_POSITIONS[index]).toBeGreaterThan(HERO_POSITIONS[index - 1]);
    });
  });

  it('snaps any point on the ruler to the nearest problem', () => {
    expect(nearestProblem(0)).toBe(0);
    expect(nearestProblem(1)).toBe(HERO_PROBLEMS.length - 1);
    HERO_POSITIONS.forEach((position, index) => expect(nearestProblem(position)).toBe(index));
  });
});
