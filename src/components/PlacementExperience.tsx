/**
 * The placement test: one question at a time, and beside it the ladder the
 * landing page demonstrates, now carrying the learner's own marker.
 *
 * Nothing here estimates or stores anything. The answers, the estimate and the
 * finished level are the caller's (WelcomeScreen); this component only says
 * them in plain words: which of four levels, how sure, and how much is left.
 * The engine's own scale is never printed.
 */

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import MathText from './MathText';
import BrandLogo from './BrandLogo';
import { evaluatePlacement, tierForTheta, type Domain, type IRTItem, type ResponseRecord } from '../domain/irt';
import { ITEM_BANK } from '../domain/itemBank';
import { LEVELS, height } from './landing/engine/belief';
import { PLACEMENT } from './landing/figures';
import { Icon } from './landing/ui';
import '../styles/placement.css';

interface Props {
  item: IRTItem; selected: number | null; onSelect: (index: number) => void;
  onNext: () => void; onUnsure: () => void; onHome: () => void;
  error: string; completed: boolean; level: string; provisional: boolean;
  onFinish: () => Promise<void>;
  theta: number; sem: number; responses: ResponseRecord[]; log: string[];
}

const TOPICS: readonly Domain[] = ['Algebra', 'Geometry', 'Combinatorics', 'Number Theory'];
/** The engine does not stop before it has this many answers in every topic. */
const PER_TOPIC = PLACEMENT.fewest / TOPICS.length;
/** The key that picks each choice. */
const KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

export default function PlacementExperience(props: Props) {
  const { item, selected, responses, completed, level, provisional, theta, sem, error } = props;
  const answered = responses.length;
  const known = answered > 0;
  const decision = evaluatePlacement(responses, ITEM_BANK);
  const tier = completed ? level : tierForTheta(theta);
  const sure = Math.round(decision.confidence * 100);
  const counts = TOPICS.map(topic => responses.filter(response => response.item.domain === topic).length);
  const owed = counts.reduce((sum, count) => sum + Math.max(0, PER_TOPIC - count), 0);

  // A new question, or the result, is read from its first word and seen from the top of the page.
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    if (first.current) { first.current = false; return; }
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  }, [item.id, completed]);

  // A to E (or 1 to 5) pick a choice; Enter, on a choice, is the form's own Continue.
  const choices = useRef<(HTMLInputElement | null)[]>([]);
  const pick = useRef(props.onSelect);
  pick.current = props.onSelect;
  const optionCount = item.options.length;
  useEffect(() => {
    if (completed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toUpperCase();
      const index = /^[1-9]$/.test(key) ? Number(key) - 1 : KEYS.indexOf(key);
      if (index < 0 || index >= optionCount) return;
      event.preventDefault();
      pick.current(index);
      choices.current[index]?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [completed, optionCount]);

  const submit = (event: FormEvent) => { event.preventDefault(); props.onNext(); };

  const [busy, setBusy] = useState(false);
  const finish = async () => {
    if (busy) return;
    setBusy(true);
    try { await props.onFinish(); } finally { setBusy(false); }
  };

  // Where the marker stands, and how far off it may be, as shares of the ladder.
  const rung = Math.max(0, LEVELS.findIndex(entry => entry.tier === tier));
  const ladder = {
    '--at': height(theta),
    '--low': height(theta - sem),
    '--high': height(theta + sem),
    '--rung': rung,
  } as CSSProperties;

  let reading: { level: ReactNode; sure: ReactNode };
  if (completed) reading = { level: <>Your level: <b>{level}</b></>, sure: provisional ? 'A first estimate' : `After ${plural(answered, 'question')}` };
  else if (known) reading = { level: <>Around <b>{tier}</b></>, sure: <><b className="lv-num">{sure}%</b> sure so far</> };
  else reading = { level: 'Not placed yet', sure: 'Your first answer moves the marker' };

  const length = owed > 0 ? `At least ${plural(owed, 'more question')}.` : 'It stops as soon as your level holds steady.';

  return (
    <div className="lv" data-done={completed || undefined}>
      <header className="lv-top">
        <button type="button" className="lv-brand" onClick={props.onHome} aria-label="CalculixHub home">
          <BrandLogo className="lv-brand-mark" />
          <span className="lv-brand-word">Calculix<span>Hub</span></span>
        </button>
        <button type="button" className="lv-btn lv-btn-line lv-btn-small" onClick={props.onHome}>
          <span className="lv-back" aria-hidden="true"><Icon name="arrow" size={14} /></span>
          Back home
        </button>
      </header>

      <main className="lv-main">
        <section className="lv-level" aria-labelledby="lv-title">
          <h1 id="lv-title" className="lv-title">{completed ? 'Your placement' : 'Finding your level'}</h1>
          <p className="lv-read" role="status">
            <span className="lv-read-level">{reading.level}</span>
            <span className="lv-read-sure">{reading.sure}</span>
          </p>
          <div className="lv-ladder" data-known={known || undefined} style={ladder}>
            <span className="lv-lit" aria-hidden="true" />
            <ol className="lv-rungs" role="list">
              {LEVELS.map(entry => (
                <li key={entry.tier} className="lv-rung" data-on={(known && entry.tier === tier) || undefined}>
                  <p className="lv-rung-name">{entry.tier}</p>
                  <p className="lv-rung-what">{entry.contests}</p>
                </li>
              ))}
            </ol>
            <div className="lv-rail" aria-hidden="true">
              <span className="lv-doubt" />
              <span className="lv-carrier"><i className="lv-dot" key={`${answered}-${completed}`} /></span>
            </div>
          </div>
        </section>

        {completed ? (
          <section className="lv-sheet lv-result" aria-labelledby="lv-heading">
            <p className="lv-count">{provisional ? 'A first estimate' : 'Placement complete'}</p>
            <h2 id="lv-heading" className="lv-result-title" ref={heading} tabIndex={-1}>
              <span className="lv-line">You start at</span>{' '}
              <span className="lv-line">
                <span className="lv-under">
                  {level}
                  <span className="lv-under-rule" aria-hidden="true" />
                  <span className="lv-under-carrier" aria-hidden="true"><span className="lv-under-dot" /></span>
                </span>
                <span className="lv-sr">.</span>
              </span>
            </h2>
            <p className="lv-result-copy">
              {provisional ? 'This is a first estimate: there were not enough questions to be sure.' : 'Your answers were enough to place you.'}
              {' '}{level} is about {LEVELS[rung].contests}. The level moves as you practise.
            </p>
            <div className="lv-actions">
              <button type="button" className="lv-btn lv-btn-ink" disabled={busy} aria-busy={busy || undefined} onClick={finish}>
                {busy ? 'Opening your workspace…' : 'Begin learning'}
                <span className="lv-btn-tip" aria-hidden="true"><Icon name="arrow" /></span>
              </button>
            </div>
          </section>
        ) : (
          <form className="lv-sheet" onSubmit={submit} noValidate aria-labelledby="lv-heading">
            {/* Only the question and its choices change from one question to the next; the sheet and its buttons stay where they are. */}
            <div className="lv-turn" key={item.id}>
              <div className="lv-meta">
                <p className="lv-count">Question <span className="lv-num">{answered + 1}</span></p>
                <p className="lv-from">{item.domain} <span aria-hidden="true">·</span> {item.source} level</p>
              </div>
              <h2 id="lv-heading" className="lv-question" ref={heading} tabIndex={-1}><MathText text={item.question} /></h2>
              <fieldset className="lv-choices">
                <legend className="lv-sr">Choose your answer</legend>
                {item.options.map((option, index) => (
                  <label key={index} className="lv-choice" data-on={selected === index || undefined} style={{ '--i': index } as CSSProperties}>
                    <input
                      ref={node => { choices.current[index] = node; }}
                      className="lv-sr" type="radio" name={`placement-${item.id}`}
                      checked={selected === index} onChange={() => props.onSelect(index)}
                    />
                    <span className="lv-key" aria-hidden="true">{KEYS[index]}</span>
                    <span className="lv-choice-text"><MathText text={option} /></span>
                  </label>
                ))}
              </fieldset>
            </div>
            {error && <p role="alert" className="lv-error">{error}</p>}
            <div className="lv-actions">
              <button type="submit" className="lv-btn lv-btn-ink" disabled={selected === null}>
                Continue
                <span className="lv-btn-tip" aria-hidden="true"><Icon name="arrow" /></span>
              </button>
              <button type="button" className="lv-btn lv-btn-line" onClick={props.onUnsure}>I’m not sure yet</button>
              <p className="lv-keys" aria-hidden="true">Press <kbd>A</kbd>–<kbd>{KEYS[optionCount - 1] ?? 'E'}</kbd> to choose, then <kbd>Enter</kbd></p>
            </div>
            <p className="lv-fine">Not knowing is an answer too: it helps place you.</p>
          </form>
        )}

        <section className="lv-notes" aria-labelledby="lv-notes-title">
          <h2 id="lv-notes-title" className="lv-notes-title">{completed ? 'What it asked' : 'How long it takes'}</h2>
          <ul className="lv-topics" role="list">
            {TOPICS.map((topic, index) => {
              const filled = Math.min(PER_TOPIC, counts[index]);
              return (
                <li key={topic} className="lv-topic">
                  <span className="lv-topic-name">{topic}</span>
                  {completed ? <span className="lv-num">{plural(counts[index], 'question')}</span> : (
                    <>
                      <span className="lv-pips" aria-hidden="true">
                        {Array.from({ length: PER_TOPIC }, (_, pip) => <i key={pip} data-on={pip < filled || undefined} />)}
                      </span>
                      <span className="lv-sr">{filled} of {PER_TOPIC} answered</span>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          {!completed && <p className="lv-length">{length}</p>}
          {!completed && (
            <p className="lv-notes-copy">
              Two questions in each topic at least, then it stops as soon as your level holds steady.
              Most placements take about {PLACEMENT.usual} questions. There is no clock.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
