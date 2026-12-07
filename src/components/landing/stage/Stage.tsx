/**
 * The demo under the headline: the placement, working.
 *
 * On arrival it replays one whole placement, a made-up student answering what
 * the real engine asks, so the page shows what the product does before it
 * says anything about it. Then it hands over: the visitor says, problem by
 * problem, whether they would have got it right, and the engine answers as it
 * would for real: a level, how sure it is, a harder or easier next problem,
 * and in the end a decision to stop.
 *
 * Everything is said in plain words. The engine's own scale and its
 * parameters stay behind the page: a visitor sees four levels, a marker, and
 * a percentage.
 *
 * It shows which problem the engine picked and never the problem itself. The
 * bank is small and the real placement draws on it, so printing its questions
 * here would spoil the placement the page is asking people to take.
 *
 * Two panes. The light one holds the words and the controls, always in the
 * same order (what is happening, the problem on the table, what can be done,
 * the latest answers), whoever is answering. The dark one is the ladder, and
 * has nothing in it to focus, so on a phone it can be shown first without
 * disturbing the order of the controls.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { probCorrect, type IRTItem, type ResponseRecord, type Tier } from '../../../domain/irt';
import { START, read, stopSentence, type Reading } from '../engine/belief';
import { originLabel } from '../engine/origin';
import { Icon, useOnScreen, useReducedMotion } from '../ui';
import Ladder from './Ladder';

type Engine = typeof import('../engine/replay');

/** How long one replayed answer stays before the next, and the quiet before the first, in ms. */
const BEAT = 900;
const LEAD = 1100;
/** How many of the latest answers the log lists. */
const LOG_ROWS = 4;

const NO_BANK: IRTItem[] = [];

interface Entry {
  n: number;
  item: IRTItem;
  correct: boolean;
  /** The level after this answer. */
  tier: Tier;
}

export default function Stage({ onRegister }: { onRegister: () => void }) {
  const reduce = useReducedMotion();
  const [engine, setEngine] = useState<Engine | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<'watch' | 'drive'>('watch');
  // Watching: which step of the replay is on screen, and whether it is advancing.
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(() => !(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  // Driving: what the visitor has said so far.
  const [responses, setResponses] = useState<ResponseRecord[]>([]);
  const panel = useRef<HTMLElement>(null);
  const onScreen = useOnScreen(panel);
  const heading = useRef<HTMLHeadingElement>(null);

  // The engine and its bank arrive after the first frame; until then the ladder shows where everyone starts.
  useEffect(() => {
    let live = true;
    import('../engine/replay').then(code => { if (live) setEngine(code); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);

  const run = useMemo(() => (engine ? engine.simulate() : null), [engine]);
  const last = run ? run.length - 1 : 0;

  // A visitor who asked for less motion is shown the finished run, not a moving one.
  useEffect(() => { if (run && reduce) setFrame(run.length - 1); }, [run, reduce]);

  useEffect(() => {
    if (!run || mode !== 'watch' || !playing || !onScreen) return;
    if (frame >= last) { setPlaying(false); return; }
    const timer = window.setTimeout(() => setFrame(value => value + 1), frame === 0 ? LEAD : BEAT);
    return () => window.clearTimeout(timer);
  }, [run, mode, playing, onScreen, frame, last]);

  const bank = engine?.BANK ?? NO_BANK;
  const driven = useMemo(() => read(responses, bank), [responses, bank]);
  const reading: Reading = mode === 'drive' ? driven : run ? run[frame].reading : START;

  const entries: Entry[] = useMemo(() => {
    if (mode === 'drive') return responses.map((response, index) => ({ n: index + 1, item: response.item, correct: response.correct, tier: read(responses.slice(0, index + 1)).tier }));
    return run ? run.slice(1, frame + 1).map((step, index) => ({ n: index + 1, item: step.item as IRTItem, correct: Boolean(step.correct), tier: step.reading.tier })) : [];
  }, [mode, responses, run, frame]);

  const pick = useMemo(() => (engine && mode === 'drive' && !driven.decision.stop ? engine.next(responses) : null), [engine, mode, driven, responses]);
  const driving = mode === 'drive';
  const finished = !driving && run !== null && frame >= last;
  const done = driving && engine !== null && (driven.decision.stop || !pick);
  // The engine has stopped asking, whoever was answering.
  const over = driving ? done : finished;
  // The problem on the table: the engine's pick for the answers so far.
  const upcoming: IRTItem | null = driving ? pick : run && frame < last ? run[frame + 1].item : null;

  // When the visitor changes what the pane is about, its heading takes the focus, so a keyboard or a screen reader follows.
  const was = useRef({ driving, done });
  useEffect(() => {
    if (was.current.driving === driving && was.current.done === done) return;
    was.current = { driving, done };
    heading.current?.focus({ preventScroll: true });
  }, [driving, done]);

  const drive = () => { setMode('drive'); setResponses([]); setPlaying(false); };
  const watch = () => { setMode('watch'); setFrame(reduce ? last : 0); setPlaying(!reduce); };
  const replay = () => { setFrame(0); setPlaying(true); };
  const answer = (correct: boolean) => { if (pick) setResponses(current => [...current, { item: pick, correct, latencySec: 0 }]); };

  const right = entries.filter(entry => entry.correct).length;
  const wrong = entries.length - right;
  const latest = entries[entries.length - 1];
  const sure = Math.round(reading.confidence * 100);

  return (
    <div className="lx-stage">
      <div className="lx-stage-pane">
        <h2 ref={heading} tabIndex={-1} className="lx-pane-title">
          {!driving ? 'Watch it find a level.' : done ? 'That is enough to place you.' : 'Now you answer.'}
        </h2>
        <p className="lx-pane-text">
          {failed
            ? 'The demo could not be loaded just now. Reloading the page will try again.'
            : !driving
              ? finished
                ? <>After {last} answers it stopped, because {stopSentence(reading.decision)}. This student would start on the {reading.tier} path, with problems at {reading.source} level.</>
                : 'This is the real placement, working on a made-up student. A right answer moves them up, a wrong one moves them down, and it stops once it is sure enough.'
              : done
                ? <>After {driven.answered} answers it stopped, because {stopSentence(driven.decision)}. You only pressed buttons, so treat this as a guess. The real placement gives you the problems.</>
                : 'For each problem, say whether you would get it right. The problems stay hidden here, so the real placement is still fresh when you take it.'}
        </p>

        {/* The problem on the table, or where the run ended. It shows which problem and never the problem. */}
        {!failed && (
          over ? (
            <div className="lx-pick" key="result">
              <p className="lx-pick-label">{driving ? 'Where you would start' : 'Where this student would start'}</p>
              <p className="lx-pick-cite">{reading.tier} path</p>
              <dl className="lx-pick-facts">
                <div><dt>Problems at</dt><dd>{reading.source} level</dd></div>
                <div><dt>Answered right</dt><dd className="lx-num">{right} of {reading.answered}</dd></div>
              </dl>
            </div>
          ) : (
            <div className="lx-pick" key="next" aria-busy={upcoming ? undefined : true}>
              <p className="lx-pick-label">{driving ? 'Your next problem' : 'Next problem'}</p>
              <p className="lx-pick-cite">{upcoming ? originLabel(upcoming.id) : 'Getting the problems'}</p>
              <dl className="lx-pick-facts">
                <div><dt>Topic</dt><dd>{upcoming ? upcoming.domain : '—'}</dd></div>
                <div><dt>{driving ? 'Your chance to solve it' : 'Chance to solve it'}</dt><dd className="lx-num">{upcoming ? `${Math.round(probCorrect(reading.theta, upcoming) * 100)}%` : '—'}</dd></div>
              </dl>
            </div>
          )
        )}

        {!driving ? (
          <div className="lx-pane-ways">
            <button type="button" className="lx-btn lx-btn-line" onClick={drive} disabled={!engine} aria-busy={!engine && !failed ? true : undefined}>
              <span>Try it yourself</span>
              <span className="lx-btn-tip"><Icon name="arrow" /></span>
            </button>
            {run && !finished && (
              <button type="button" className="lx-quiet" onClick={() => setPlaying(value => !value)}>
                <Icon name={playing ? 'pause' : 'play'} />
                <span>{playing ? 'Pause' : frame === 0 ? 'Play' : 'Resume'}</span>
              </button>
            )}
            {finished && (
              <button type="button" className="lx-quiet" onClick={replay}>
                <Icon name="replay" />
                <span>Replay</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {done ? (
              <div className="lx-pane-ways">
                <button type="button" className="lx-btn lx-btn-ink" onClick={onRegister}>
                  <span>Find your real level</span>
                  <span className="lx-btn-tip"><Icon name="arrow" /></span>
                </button>
              </div>
            ) : (
              <div className="lx-answers">
                <button type="button" className="lx-answer" data-went="right" onClick={() => answer(true)} disabled={!pick}>
                  <Icon name="check" />
                  <span>Got it right</span>
                </button>
                <button type="button" className="lx-answer" data-went="wrong" onClick={() => answer(false)} disabled={!pick}>
                  <Icon name="cross" />
                  <span>Got it wrong</span>
                </button>
              </div>
            )}
            <div className="lx-pane-ways lx-pane-ways-quiet">
              {driven.answered > 0 && (
                <button type="button" className="lx-quiet" onClick={() => setResponses([])}>
                  <Icon name="replay" />
                  <span>Start over</span>
                </button>
              )}
              <button type="button" className="lx-quiet" onClick={watch}>
                <Icon name="play" />
                <span>Watch the example</span>
              </button>
            </div>
            <p className="lx-sr" role="status">
              {latest ? `Answer ${latest.n} recorded as ${latest.correct ? 'right' : 'wrong'}. Level so far: ${driven.tier}, ${sure}% sure.` : ''}
            </p>
          </>
        )}

        <ol className="lx-log" aria-label="Latest answers, newest first">
          {Array.from({ length: LOG_ROWS }, (_, row) => {
            const entry = entries[entries.length - 1 - row];
            return entry ? (
              <li key={entry.n}>
                <span className="lx-log-n">{String(entry.n).padStart(2, '0')}</span>
                <span className="lx-log-area">{entry.item.domain}</span>
                <span className="lx-log-went" data-went={entry.correct ? 'right' : 'wrong'}><Icon name={entry.correct ? 'check' : 'cross'} size={12} />{entry.correct ? 'right' : 'wrong'}</span>
                <span className="lx-log-level">{entry.tier}</span>
              </li>
            ) : <li key={`empty-${row}`} aria-hidden="true" data-empty="" />;
          })}
        </ol>
      </div>

      <figure className="lx-stage-panel" ref={panel}>
        <figcaption className="lx-panel-head">
          <span className="lx-panel-who" data-live={(!driving && playing && !finished) || undefined}>{driving ? 'Your answers' : 'A made-up student'}</span>
          <span className="lx-panel-count"><b className="lx-num">{reading.answered}</b> {reading.answered === 1 ? 'answer' : 'answers'}</span>
        </figcaption>
        <Ladder reading={reading} />
        <div className="lx-panel-foot">
          {/* One mark an answer, read out as a single picture: filled for right, hollow for wrong. */}
          <div className="lx-strip" role="img" aria-label={entries.length ? `${entries.length} answers: ${right} right, ${wrong} wrong` : 'No answers yet'}>
            {entries.map(entry => <span key={entry.n} data-went={entry.correct ? 'right' : 'wrong'} />)}
          </div>
          <p className="lx-tally" aria-hidden="true">{entries.length ? <><b className="lx-num">{right}</b> right, <b className="lx-num">{wrong}</b> wrong</> : 'Everyone starts in the middle'}</p>
        </div>
      </figure>
    </div>
  );
}
