/**
 * "Real papers, back to 1959": the archive, as a chart of what it holds and
 * four of its own problems, one from each shelf.
 *
 * Every figure and every word of the four problems is checked against the
 * catalog and the paper files by figures.test.ts.
 */

import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { ARCHIVE, SPECIMENS, grouped, type ShelfFigure } from '../figures';
import Maths from '../Maths';
import { Count, Heading, Icon, useArrival, useOnScreen } from '../ui';

const SPAN = ARCHIVE.lastYear - ARCHIVE.firstYear + 1;
/** Where a year begins across the chart, as a share of its width. */
const yearAt = (year: number): number => (year - ARCHIVE.firstYear) / SPAN;
const DECADES = [1960, 1970, 1980, 1990, 2000, 2010, 2020];
const LETTERS = ['A', 'B', 'C', 'D', 'E'];

const yearsInWords = (shelf: ShelfFigure): string => shelf.years.map(([from, to]) => `${from} to ${to}`).join(' and ');

export default function Archive() {
  const slab = useRef<HTMLElement>(null);
  const arrived = useArrival(slab);
  return (
    <section className="lx-section lx-archive lx-slab" id="archive" aria-labelledby="lx-archive-title" ref={slab} data-seen={arrived}>
      <div className="lx-wrap">
        <header className="lx-head">
          <Heading id="lx-archive-title">Real papers, back to {ARCHIVE.firstYear}.</Heading>
          <p className="lx-lede">
            Work through a whole paper, or pull one problem out of the middle. Short answers are checked for you; proofs come with reference solutions to mark your own against.
          </p>
        </header>
        <dl className="lx-stats">
          <div><dt>problems</dt><dd className="lx-num"><Count to={ARCHIVE.problems} format={grouped} /></dd></div>
          <div><dt>past papers</dt><dd className="lx-num"><Count to={ARCHIVE.papers} format={grouped} /></dd></div>
          <div><dt>to be proved</dt><dd className="lx-num"><Count to={ARCHIVE.proofs} format={grouped} /></dd></div>
        </dl>
        <Coverage />
        <Specimens />
      </div>
    </section>
  );
}

/** Which years each shelf has papers for: one row a shelf, one tick a year. */
function Coverage() {
  const ref = useRef<HTMLElement>(null);
  const seen = useOnScreen(ref, { margin: '-12% 0px', once: true });
  return (
    <figure className="lx-cover" ref={ref} data-seen={seen || undefined}>
      <figcaption className="lx-cover-caption">What is on each shelf, year by year</figcaption>
      <ul className="lx-cover-rows" role="list">
        {ARCHIVE.shelves.map((shelf, row) => (
          <li key={shelf.shelf} className="lx-cover-row" style={{ '--row': row } as CSSProperties}>
            <p className="lx-cover-name"><strong>{shelf.shelf}</strong> <span>{shelf.also}</span></p>
            <div className="lx-cover-track" aria-hidden="true">
              {shelf.years.map(([from, to]) => (
                <span key={from} style={{ left: `${yearAt(from) * 100}%`, width: `${((to - from + 1) / SPAN) * 100}%`, '--years': to - from + 1 } as CSSProperties} />
              ))}
            </div>
            <p className="lx-cover-count">
              <b><span className="lx-num">{shelf.papers}</span> papers, <span className="lx-num">{shelf.problems}</span> problems</b>
              <span>{shelf.answer}</span>
              <span className="lx-sr">, for {yearsInWords(shelf)}</span>
            </p>
          </li>
        ))}
      </ul>
      <ol className="lx-cover-axis" aria-hidden="true">
        {DECADES.map(year => <li key={year} style={{ left: `${yearAt(year) * 100}%` }}>{year}</li>)}
      </ol>
    </figure>
  );
}

/** One problem from each shelf, behind four tabs. */
function Specimens() {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const specimen = SPECIMENS[index];

  const go = (next: number) => {
    const wrapped = (next + SPECIMENS.length) % SPECIMENS.length;
    setIndex(wrapped);
    setShown(false);
    tabs.current[wrapped]?.focus({ preventScroll: true });
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); go(index + 1); }
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); go(index - 1); }
    else if (event.key === 'Home') { event.preventDefault(); go(0); }
    else if (event.key === 'End') { event.preventDefault(); go(SPECIMENS.length - 1); }
  };

  const answer = specimen.kind === 'choice'
    ? `(${LETTERS[specimen.answerIndex ?? 0]}) ${(specimen.options?.[specimen.answerIndex ?? 0] ?? '').replace(/\$/g, '')}`
    : specimen.answer ?? '';

  return (
    <div className="lx-specimens">
      <div className="lx-specimens-head">
        <h3 className="lx-h3">One from each shelf.</h3>
        {/* The chosen tab is a second, inked copy of the row, cut down to one tab; choosing another slides the cut. */}
        <div className="lx-tabs" role="tablist" aria-label="A problem from each shelf" onKeyDown={onKey} style={{ '--tab': index, '--tabs': SPECIMENS.length } as CSSProperties}>
          {SPECIMENS.map((entry, at) => (
            <button
              key={entry.id}
              ref={node => { tabs.current[at] = node; }}
              type="button"
              role="tab"
              id={`lx-tab-${at}`}
              className="lx-tab"
              aria-selected={at === index}
              aria-controls="lx-specimen"
              tabIndex={at === index ? 0 : -1}
              onClick={() => { setIndex(at); setShown(false); }}
            >
              {entry.shelf}
            </button>
          ))}
          <span className="lx-tabs-on" aria-hidden="true">
            {SPECIMENS.map(entry => <span key={entry.id}>{entry.shelf}</span>)}
          </span>
        </div>
      </div>
      <div className="lx-specimen" role="tabpanel" id="lx-specimen" aria-labelledby={`lx-tab-${index}`} tabIndex={0}>
        <p className="lx-specimen-cite">{specimen.cite}</p>
        <Maths key={specimen.id} className="lx-specimen-prompt" text={specimen.prompt} />
        {specimen.options && (
          <ol className="lx-specimen-options">
            {specimen.options.map((option, at) => (
              <li key={option}><span className="lx-specimen-letter">{LETTERS[at]}</span><Maths as="span" text={option} /></li>
            ))}
          </ol>
        )}
        <div className="lx-specimen-foot">
          {specimen.kind === 'proof' ? (
            <p>A written proof. The archive holds {specimen.solutions} reference solutions for this one.</p>
          ) : (
            <>
              <button type="button" className="lx-quiet" aria-expanded={shown} aria-controls="lx-specimen-answer" onClick={() => setShown(value => !value)}>
                <Icon name={shown ? 'cross' : 'check'} />
                <span>{shown ? 'Hide the answer' : 'Show the answer'}</span>
              </button>
              <output id="lx-specimen-answer" className="lx-specimen-answer lx-num" hidden={!shown}>{answer}</output>
            </>
          )}
          <a className="lx-link" href="/?auth=signup&tab=archive">Open the archive</a>
        </div>
      </div>
    </div>
  );
}
