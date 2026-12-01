/**
 * "It finds your level": one real placement, replayed in pencil on squared paper.
 *
 * Nothing here is drawn by hand. engineRun.ts runs the real engine against the
 * real item bank for a simulated learner, and the curve on the sheet is the
 * engine's own belief about that learner after each answer: wide while it
 * knows little, narrow once it is sure. A right answer moves it up the scale, a
 * miss brings it back. The replay plays once when the sheet comes into view,
 * and the slider underneath lets the reader walk through it answer by answer.
 */

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { animate, useInView, useReducedMotion, type AnimationPlaybackControls } from 'motion/react';
import { ENGINE_RUN, TIER_BANDS, certainty } from '../engineRun';
import { DESK, DESK_PAGES } from '../desk/manifest';
import { Plate } from '../desk/Film';
import { Arrow } from '../kit';

const RUN = ENGINE_RUN;
const ANSWERS = RUN.steps.length - 1;
const SHEET = { width: 297, height: 210 };
/** The scale along the sheet: the engine's ability scale from -3 to 3, and the height the tallest curve reaches. */
const X = (theta: number) => 148.5 + theta * 36;
const BASE = 136;
const RISE = 92;
const SECONDS_AN_ANSWER = 0.62;
/** Where the row of answer boxes begins on the sheet. */
const BOXES = 46;
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
const NODES = RUN.grid.map((theta, index) => ({ theta, index })).filter(node => Math.abs(node.theta) <= 3.5);
const smooth = (t: number) => t * t * (3 - 2 * t);

/** The engine's state part-way between two answers: the curve and the estimate eased from one to the next. */
function between(position: number) {
  const at = Math.max(0, Math.min(ANSWERS, position));
  const k = Math.min(ANSWERS - 1, Math.floor(at));
  const f = smooth(at - k);
  const a = RUN.steps[k];
  const b = RUN.steps[Math.min(ANSWERS, k + 1)];
  const mix = (from: number, to: number) => from + (to - from) * f;
  const path = NODES.map(({ theta, index }, order) => `${order ? 'L' : 'M'}${X(theta).toFixed(1)} ${(BASE - (mix(a.weights[index], b.weights[index]) / RUN.peak) * RISE).toFixed(2)}`).join('');
  return { path, theta: mix(a.theta, b.theta), sem: mix(a.sem, b.sem) };
}

export default function Level({ onRegister }: { onRegister: () => void }) {
  const reduce = Boolean(useReducedMotion());
  const figure = useRef<HTMLElement>(null);
  const inView = useInView(figure, { once: true, amount: 0.55 });
  const [position, setPosition] = useState(reduce ? ANSWERS : 0);
  const playing = useRef<AnimationPlaybackControls | null>(null);
  const played = useRef(false);
  // The replay moves on its own for several seconds, so it can be stopped where it is.
  const [running, setRunning] = useState(false);

  const stop = () => { playing.current?.stop(); playing.current = null; setRunning(false); };
  const play = (from: number) => {
    stop();
    setRunning(true);
    playing.current = animate(from, ANSWERS, {
      duration: Math.max(0.2, (ANSWERS - from) * SECONDS_AN_ANSWER), ease: 'linear', onUpdate: setPosition, onComplete: () => { playing.current = null; setRunning(false); },
    });
  };

  useEffect(() => {
    if (!inView || reduce || played.current) return;
    played.current = true;
    play(0);
    return stop;
    // Played once, the first time the sheet is properly on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce]);
  useEffect(() => stop, []);

  const step = Math.round(position);
  const answered = Math.floor(position + 1e-6);
  const state = between(position);
  const now = RUN.steps[step];
  const done = position >= ANSWERS - 1e-6;
  const sure = Math.round(certainty(RUN, step) * 100);
  const page = DESK_PAGES.level ?? { left: 0, top: 0, width: 1, height: 1 };
  const [width, height] = DESK.level.large;
  const peakY = BASE - RISE - 8;

  return (
    <section className="lp-level" id="level" aria-labelledby="lp-level-title">
      <div className="lp-wrap lp-level-grid">
        <figure ref={figure} className="lp-sheet">
          <div className="lp-sheet-view" style={{ '--w': width, '--h': height, '--pl': page.left, '--pt': page.top, '--pw': page.width, '--ph': page.height } as CSSProperties}>
            <Plate shot="level" alt="" sizes="(min-width: 60rem) 58vw, 136vw" />
            <svg
              className="lp-sheet-drawing"
              viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
              role="img"
              aria-label={step === 0
                ? 'A wide, low curve over a scale from Foundation to Olympiad: before the first answer, any level is possible.'
                : `A bell-shaped curve over a scale from Foundation to Olympiad. After ${step} of ${ANSWERS} answers its peak is in ${now.tier}.`}
            >
              <g className="lp-print">
                <path d={`M${X(-3.4)} ${BASE}H${X(3.4)}`} />
                {TIER_BANDS.map((band, index) => {
                  const from = Math.max(-3.4, band.from);
                  const to = Math.min(3.4, band.to);
                  return (
                    <g key={band.tier}>
                      {index > 0 && <path className="lp-print-rule" d={`M${X(band.from)} ${BASE + 3}V${peakY}`} />}
                      <text className="lp-print-label" x={X((from + to) / 2)} y={BASE + 12} textAnchor="middle" data-here={band.tier === now.tier || undefined}
                        data-mid={(index > 0 && index < TIER_BANDS.length - 1) || undefined}>{band.tier}</text>
                    </g>
                  );
                })}
                <text className="lp-print-small" x="12" y="188.4">answers</text>
                {RUN.steps.slice(1).map((_, index) => <rect key={index} x={BOXES + index * 13.4} y={180} width="9.6" height="9.6" rx="0.6" data-next={index === answered || undefined} />)}
              </g>
              <g className="lp-pencil">
                <path className="lp-pencil-curve" d={state.path} />
                <path className="lp-pencil-fine" d={`M${X(state.theta)} ${BASE - 2}V${BASE - 9}M${X(state.theta - state.sem)} ${BASE + 19}v3H${X(state.theta + state.sem)}v-3`} />
                {RUN.steps.slice(1, answered + 1).map((entry, index) => (entry.correct
                  ? <path key={index} className="lp-pencil-tick" d={`M${BOXES + 1.4 + index * 13.4} 185.2l2.7 3.2 5.4-8.8`} pathLength={1} />
                  : <path key={index} className="lp-pencil-cross" d={`M${BOXES + 1.5 + index * 13.4} 181.4l6.8 6.8M${BOXES + 8.2 + index * 13.4} 181.5l-6.7 6.7`} pathLength={1} />
                ))}
              </g>
            </svg>
          </div>
          <figcaption>
            {step === 0 ? 'Before the first answer, any level is possible.' : now.item ? `Answer ${step}: ${now.item.source} ${now.item.domain.toLowerCase()}, ${now.correct ? 'right' : 'missed'}.` : ''}
          </figcaption>
        </figure>

        <div className="lp-level-copy">
          <h2 id="lp-level-title" className="lp-h2">{WORDS[ANSWERS] ?? ANSWERS} answers, and it knows where to start you.</h2>
          <p className="lp-lede">
            This is one real placement, replayed. The curve is what the engine believes about the learner after each answer: wide while it knows little, narrow once
            it is sure. Each next question is chosen where the curve is, so it is never far too easy or far too hard.
          </p>
          <dl className="lp-readout">
            <div><dt>Answers</dt><dd className="lp-tabular">{step} <span>of {ANSWERS}</span></dd></div>
            <div><dt>Level</dt><dd>{step === 0 ? 'Unknown' : now.tier}</dd></div>
            <div><dt>How sure</dt><dd className="lp-tabular">{sure}%</dd></div>
          </dl>
          <div className="lp-level-controls">
            <label htmlFor="lp-level-step">Walk through it, one answer at a time</label>
            <input id="lp-level-step" type="range" min={0} max={ANSWERS} step={1} value={step} onChange={event => { stop(); setPosition(Number(event.target.value)); }}
              aria-valuetext={step === 0 ? 'Before the first answer: level unknown' : `After ${step} of ${ANSWERS} answers: ${now.tier}, ${sure}% sure`} />
          </div>
          <p className="lp-level-result" data-done={done || undefined} aria-live="polite">
            {done ? <>Level found: <b>{RUN.tier}</b>. Start with {RUN.source} problems.</> : 'Still asking.'}
          </p>
          <div className="lp-row">
            <button type="button" className="lp-btn lp-btn-paper" onClick={onRegister}>
              <span>Find your own level</span>
              <Arrow />
            </button>
            <button type="button" className="lp-text-btn" onClick={() => (running ? stop() : play(done ? 0 : position))}>
              {running ? 'Pause' : done ? 'Replay it' : step === 0 ? 'Play it' : 'Carry on'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
