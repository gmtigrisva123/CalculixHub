import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { findArchivePaper, loadArchivePaper } from '../../domain/examArchive';
import { TOPIC_ROOMS } from './topicRooms';

// The segments MathText renders, as the archive test reads them.
const SEGMENT = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$/g;

function mathErrors(text: string): string[] {
  const errors: string[] = [];
  for (const match of text.matchAll(SEGMENT)) {
    const [, displayDollar, displayBracket, inlineParen, inlineDollar] = match;
    const expr = displayDollar ?? displayBracket ?? inlineParen ?? inlineDollar;
    try {
      katex.renderToString(expr, { throwOnError: true, displayMode: displayDollar !== undefined || displayBracket !== undefined, strict: 'ignore' });
    } catch (error) {
      errors.push(`${expr.slice(0, 60)}: ${(error as Error).message.slice(0, 80)}`);
    }
  }
  return errors;
}

describe('mathematics quoted on the landing page', () => {
  it('quotes each topic room’s problem, choices and answer exactly as the archive holds them', async () => {
    for (const room of TOPIC_ROOMS) {
      const { id, ref, prompt, options, answer } = room.problem;
      const paperId = id.replace(/-p?\d+$/, '');
      const paper = findArchivePaper(paperId);
      expect(paper, id).toBeDefined();
      const question = (await loadArchivePaper(paperId)).find(entry => entry.id === id);
      expect(question?.prompt, id).toBe(prompt);
      expect(question && 'options' in question ? question.options : undefined, id).toEqual(options);
      expect(question && 'answerIndex' in question ? question.answerIndex : undefined, id).toBe(answer);
      expect(ref).toContain(String(paper!.year));
      expect(ref.endsWith(`Problem ${question!.label}`)).toBe(true);
    }
    expect(TOPIC_ROOMS.map(room => room.topic)).toEqual(['Algebra', 'Geometry', 'Combinatorics', 'Number Theory']);
  });

  it('renders every formula in the topic rooms without a KaTeX error', () => {
    for (const room of TOPIC_ROOMS) {
      for (const text of [room.problem.prompt, ...room.problem.options, room.hint, room.reason]) expect(mathErrors(text), room.topic).toEqual([]);
    }
  });
});
