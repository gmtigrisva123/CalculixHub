import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { findArchivePaper, loadArchivePaper, type ArchiveQuestion } from '../../../domain/examArchive';
import { DESK_LABELS, DESK_OBJECTS, SCRATCH_PROBLEM, TANGENT_PROBLEM, type DeskProblem } from './objects';
import { BIG, SMALL, TANGENT_COUNTS, commonTangents, settle, tangentCount } from './tangents';
import { DESK, DESK_PAGES } from './manifest';
import { DESK_TRACKS } from './tracks';
import { nearestFrame, loadOrder } from './Film';
import { frameUrl, thumbUrl } from './poster';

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

async function archived(id: string): Promise<ArchiveQuestion | undefined> {
  const paperId = id.replace(/-p?\d+$/, '');
  expect(findArchivePaper(paperId), id).toBeDefined();
  return (await loadArchivePaper(paperId)).find(entry => entry.id === id);
}

async function expectQuoted(problem: DeskProblem) {
  const question = await archived(problem.id);
  expect(question?.prompt, problem.id).toBe(problem.prompt);
  const paper = findArchivePaper(problem.id.replace(/-p?\d+$/, ''))!;
  expect(problem.cite, problem.id).toContain(String(paper.year));
  expect(problem.cite, problem.id).toContain(paper.contest);
  expect(problem.cite.endsWith(`Problem ${question!.label}`), problem.id).toBe(true);
  if (problem.options) {
    expect(question!.options, problem.id).toEqual(problem.options);
    expect(question!.answerIndex, problem.id).toBe(problem.answer);
  } else {
    expect(question!.kind, problem.id).toBe('numeric');
    expect(Number(question!.answer), problem.id).toBe(problem.answer);
  }
}

describe('what is on the desk', () => {
  it('quotes each problem, its choices and its answer exactly as the archive holds them', async () => {
    for (const object of DESK_OBJECTS) await expectQuoted(object.problem);
    await expectQuoted(TANGENT_PROBLEM);
    expect(await archived(SCRATCH_PROBLEM.id)).toBeDefined();
  });

  it('typesets every formula it shows without a KaTeX error', () => {
    for (const object of DESK_OBJECTS) {
      for (const text of [object.problem.prompt, ...(object.problem.options ?? []), object.hint, object.reason, object.built]) expect(mathErrors(text), object.id).toEqual([]);
    }
    for (const text of [TANGENT_PROBLEM.prompt, ...(TANGENT_PROBLEM.options ?? [])]) expect(mathErrors(text)).toEqual([]);
  });

  it('runs from the first problem of a paper to one of the last', () => {
    const numbers = DESK_OBJECTS.map(object => Number(object.problem.cite.match(/Problem (\d+)$/)![1]));
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    expect(numbers[0]).toBe(1);
  });

  it('labels only things that are in the archive, each with a short citation of the right problem', async () => {
    for (const label of DESK_LABELS) {
      if (!label.problem) continue;
      const question = await archived(label.problem);
      expect(question, label.spot).toBeDefined();
      const paper = findArchivePaper(label.problem.replace(/-p?\d+$/, ''))!;
      expect(label.cite, label.spot).toBe(`${paper.contest} ${paper.year} · ${question!.label}`);
    }
    for (const object of DESK_OBJECTS) expect(DESK_LABELS.find(label => label.opens === object.id)?.problem, object.id).toBe(object.problem.id);
  });

  it('is built to the figures of the problems', () => {
    // The clock: midnight plus 2025 minutes is a quarter to ten, hands 22.5 degrees apart.
    const minutes = 2025 % (12 * 60);
    expect([Math.floor(minutes / 60), minutes % 60]).toEqual([9, 45]);
    const apart = Math.abs((minutes / 60) * 30 - (minutes % 60) * 6);
    expect(apart).toBe(22.5);
    expect(Math.tan((apart * Math.PI) / 180)).toBeCloseTo(Math.SQRT2 - 1, 12);

    // The lamp: unrolled, the shade is half a ring; the shortest path is a tangent and then an arc.
    const slant = Math.hypot(6 - 3, 3 * Math.sqrt(3));
    expect(slant).toBeCloseTo(6, 12);
    const tangent = Math.sqrt(12 ** 2 - 6 ** 2);
    const arc = 6 * (Math.PI / 2 - Math.acos(6 / 12));
    expect(tangent + arc).toBeCloseTo(6 * Math.sqrt(3) + Math.PI, 12);

    // The dice: the products of n dice, counted outright, number 936 exactly when there are eleven.
    let products = new Set<bigint>([1n]);
    const counts: number[] = [];
    for (let n = 1; n <= 11; n += 1) {
      const next = new Set<bigint>();
      for (const product of products) for (let face = 1n; face <= 6n; face += 1n) next.add(product * face);
      products = next;
      counts.push(products.size);
      expect(products.size).toBe(((n + 1) ** 2 * (n + 2)) / 2);
    }
    expect(counts.indexOf(936) + 1).toBe(11);

    // The cards: rows of 1..6 that are in order once one card is lifted out.
    const rows: number[][] = [];
    const permute = (rest: number[], row: number[]) => {
      if (!rest.length) { rows.push(row); return; }
      rest.forEach((value, index) => permute([...rest.slice(0, index), ...rest.slice(index + 1)], [...row, value]));
    };
    permute([1, 2, 3, 4, 5, 6], []);
    const ordered = (row: number[]) => row.every((value, index) => index === 0 || value > row[index - 1]) || row.every((value, index) => index === 0 || value < row[index - 1]);
    const good = (row: number[]) => row.some((_, index) => ordered([...row.slice(0, index), ...row.slice(index + 1)]));
    expect(rows.filter(good).length).toBe(52);
    expect(good([1, 2, 5, 3, 4, 6])).toBe(true);

    // The book: eleven days, 29 pages and 24 minutes on the first.
    const total = (first: number, days: number) => (days * (2 * first + days - 1)) / 2;
    expect([total(29, 11), total(24, 11)]).toEqual([374, 319]);

    // The coffee.
    expect(Math.floor(350 / 20)).toBe(17);
  });
});

describe('two circles and their tangents', () => {
  it('counts 4, 3, 2, 1 and 0 lines as the circles come together', () => {
    expect([8, 5.01, 5, 4.99, 3, 1.01, 1, 0.99, 0.2, 0].map(tangentCount)).toEqual([4, 4, 3, 2, 2, 2, 1, 0, 0, 0]);
    expect(new Set([7, 5, 3, 1, 0.5].map(tangentCount)).size).toBe(TANGENT_COUNTS.length);
  });

  it('settles on touching when the circles are nearly touching, and nowhere else', () => {
    expect(settle(5.1)).toBe(5);
    expect(settle(4.9)).toBe(5);
    expect(settle(1.12)).toBe(1);
    expect(settle(0.9)).toBe(1);
    expect(settle(3)).toBe(3);
    expect(settle(5.4)).toBe(5.4);
  });

  it('draws exactly the lines that touch both circles', () => {
    const a = { x: 1.5, y: -0.5 };
    for (const d of [0.4, 1, 1.7, 3.3, 5, 5.6, 7.25]) {
      for (let turn = 0; turn < 6; turn += 1) {
        const angle = turn * 1.1;
        const b = { x: a.x + d * Math.cos(angle), y: a.y + d * Math.sin(angle) };
        const lines = commonTangents(a, b);
        expect(lines.length, `d=${d}`).toBe(tangentCount(d));
        for (const line of lines) {
          expect(Math.hypot(line.dx, line.dy)).toBeCloseTo(1, 12);
          const distance = (p: { x: number; y: number }) => Math.abs((p.x - line.x) * line.dy - (p.y - line.y) * line.dx);
          expect(distance(a)).toBeCloseTo(BIG, 9);
          expect(distance(b)).toBeCloseTo(SMALL, 9);
        }
      }
    }
    expect(commonTangents(a, a)).toEqual([]);
  });
});

describe('the photographs', () => {
  const publicDir = join(process.cwd(), 'public');
  const onDisk = (url: string) => join(publicDir, url.split('?')[0]);
  const shots = Object.keys(DESK) as (keyof typeof DESK)[];

  it('are all there: every picture the page can ask for is a file, at both sizes', () => {
    // The manifest and the folder are written by one script. If it is cut short they disagree, and the
    // page asks for pictures that do not exist; nothing else would notice until someone looked.
    for (const shot of shots) {
      expect(DESK[shot].frames.length, `${shot} has been rendered`).toBeGreaterThan(0);
      for (const frame of DESK[shot].frames) {
        for (const size of ['l', 's'] as const) {
          const file = onDisk(frameUrl(shot, size, frame));
          expect(existsSync(file) && statSync(file).size > 1000, `${shot} ${size} ${frame}`).toBe(true);
        }
      }
    }
    for (const object of DESK_OBJECTS) expect(existsSync(onDisk(thumbUrl(object.id))), `thumb of ${object.id}`).toBe(true);
  });

  it('and nothing else is: the folder holds only what the manifest lists', () => {
    const listed = new Set<string>();
    for (const shot of shots) for (const frame of DESK[shot].frames) for (const size of ['l', 's'] as const) listed.add(onDisk(frameUrl(shot, size, frame)));
    for (const object of DESK_OBJECTS) listed.add(onDisk(thumbUrl(object.id)));
    const found: string[] = [];
    const walk = (dir: string) => { for (const entry of readdirSync(dir, { withFileTypes: true })) { if (entry.isDirectory()) walk(join(dir, entry.name)); else found.push(join(dir, entry.name)); } };
    walk(join(publicDir, 'desk'));
    expect(found.filter(file => !listed.has(file))).toEqual([]);
    expect(found.length).toBe(listed.size);
  });

  it('are whole: each opening move has every one of its frames', () => {
    for (const move of ['hero', 'hero_tall'] as const) {
      const track = DESK_TRACKS[move];
      expect(track, move).toBeDefined();
      expect(DESK[move].frames, move).toEqual(Array.from({ length: track!.frames }, (_, index) => index));
    }
  });

  it('track every labelled object through every frame of both opening moves', () => {
    for (const move of ['hero', 'hero_tall'] as const) {
      const track = DESK_TRACKS[move];
      expect(track, move).toBeDefined();
      for (const label of DESK_LABELS) {
        const points = track!.points[label.spot];
        expect(points, `${move} ${label.spot}`).toBeDefined();
        expect(points.length, `${move} ${label.spot}`).toBe(track!.frames);
      }
      for (const frame of DESK[move].frames) expect(frame).toBeLessThan(track!.frames);
    }
  });

  it('know where the sheet lies in the two pictures the page draws on', () => {
    for (const name of ['tangents', 'level'] as const) {
      const page = DESK_PAGES[name];
      expect(page, name).toBeDefined();
      // An A4 sheet lying landscape, seen from straight above.
      const [width, height] = DESK[name].large;
      expect((page!.width * width) / (page!.height * height)).toBeCloseTo(297 / 210, 1);
    }
  });
});

describe('the frame player', () => {
  it('shows the nearest frame that has arrived', () => {
    const frames = [0, 12, 24, 35, 47];
    const all = () => true;
    expect(nearestFrame(frames, 0, all)).toBe(0);
    expect(nearestFrame(frames, 17, all)).toBe(12);
    expect(nearestFrame(frames, 19, all)).toBe(24);
    expect(nearestFrame(frames, 60, all)).toBe(47);
    expect(nearestFrame(frames, 30, frame => frame === 0 || frame === 47)).toBe(47);
    expect(nearestFrame(frames, 30, () => false)).toBeNull();
    expect(nearestFrame([], 3, all)).toBeNull();
  });

  it('asks for the frame on screen first, then the ends, then ever finer midpoints, each once', () => {
    for (const count of [1, 2, 5, 24, 48]) {
      const frames = Array.from({ length: count }, (_, index) => index);
      const order = loadOrder(frames, Math.floor(count / 3));
      expect(order.length).toBe(count);
      expect(new Set(order).size).toBe(count);
      expect(order[0]).toBe(Math.floor(count / 3));
    }
    expect(loadOrder([0, 1, 2, 3, 4, 5, 6, 7, 8], 0).slice(0, 5)).toEqual([0, 8, 4, 2, 6]);
  });
});
