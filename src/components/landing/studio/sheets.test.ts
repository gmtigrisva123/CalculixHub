import { describe, expect, it } from 'vitest';
import { findArchivePaper, loadArchivePaper } from '../../../domain/examArchive';
import { parseMarkup, SHEETS } from './sheets';

/** The words of a prompt outside its mathematics: what the sheet has to keep. */
function proseWords(text: string): string[] {
  return text
    .replace(/\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$/g, ' ')
    .split(/[^A-Za-z]+/)
    .filter(word => word.length > 2);
}

/** The words of a sheet's markup outside its variables. */
function markupWords(markup: string): string[] {
  return parseMarkup(markup)
    .filter(run => !run.italic && !run.sup)
    .map(run => run.text)
    .join(' ')
    .split(/[^A-Za-z]+/)
    .filter(word => word.length > 2);
}

describe('the studio exam sheets', () => {
  it('quote each problem exactly as the archive holds it', async () => {
    for (const sheet of SHEETS) {
      const paperId = sheet.id.replace(/-p?\d+$/, '');
      const paper = findArchivePaper(paperId);
      expect(paper, sheet.id).toBeDefined();
      expect(paper!.family, sheet.id).toBe(sheet.family);
      expect(paper!.contest, sheet.id).toBe(sheet.contest);
      expect(paper!.year, sheet.id).toBe(sheet.year);
      const question = (await loadArchivePaper(paperId)).find(entry => entry.id === sheet.id);
      expect(question?.prompt, sheet.id).toBe(sheet.prompt);
      expect(question!.label, sheet.id).toBe(sheet.label);
      if (sheet.choices) expect(question!.options?.map(option => option.replace(/\$/g, '')), sheet.id).toEqual(sheet.choices);
    }
  });

  it('keep every word of the prompt in the printed copy', () => {
    for (const sheet of SHEETS) expect(markupWords(sheet.markup), sheet.id).toEqual(proseWords(sheet.prompt));
  });

  it('run from the oldest paper to the newest', () => {
    for (let index = 1; index < SHEETS.length; index += 1) expect(SHEETS[index].year).toBeGreaterThanOrEqual(SHEETS[index - 1].year);
  });

  it('parse variables and superscripts into runs', () => {
    expect(parseMarkup('*m*^{2} − 1')).toEqual([
      { text: 'm', italic: true, sup: false },
      { text: '2', italic: false, sup: true },
      { text: ' − 1', italic: false, sup: false },
    ]);
    expect(parseMarkup('2^{*n*}')).toEqual([
      { text: '2', italic: false, sup: false },
      { text: 'n', italic: true, sup: true },
    ]);
  });
});
