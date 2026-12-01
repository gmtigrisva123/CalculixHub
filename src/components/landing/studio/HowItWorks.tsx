/**
 * "Watch it find your level": one real placement, replayed on a staircase.
 *
 * Four ceramic steps, Foundation to Olympiad, rendered in Cycles, and a yellow
 * ball for the learner. The ball's position is the engine's own estimate after
 * each answer (engineRun.ts runs the real engine against the real item bank),
 * so as the reader scrolls it hops up a step for a right answer that moves the
 * estimate up, drops back for a miss, and settles where the engine stops.
 *
 * The ball is its own render, from the same camera in the same light, moved
 * across the picture to where the step it stands on lies (stairs.json gives
 * each step's top in the picture's pixels). Its contact shadow is drawn by the
 * page, because the ball's height above the step changes as it hops.
 */

import { useRef, useState } from 'react';
import { m, useMotionValueEvent, useTransform, type MotionStyle, type MotionValue } from 'motion/react';
import { tierForTheta } from '../../../domain/irt';
import { ENGINE_RUN, TIER_BANDS, certainty } from '../engineRun';
import { Arrow, Magnetic, SplitText } from '../kit';
import { STAIRS } from './manifest';
import { Still } from './FrameSequence';
import { band, smoothstep, usePinProgress, useScrollRange } from './scroll';

const RUN = ENGINE_RUN;
const ANSWERS = RUN.steps.length - 1;

const BEATS = [
  { title: 'It starts open-minded.', body: 'Before the first answer, any level is possible.' },
  { title: 'Each answer moves it.', body: 'Right answers lift the guess; misses bring it down.' },
  { title: 'Each question fits.', body: 'Chosen where you are: not too easy, not too hard.' },
  { title: 'It stops when it’s sure.', body: `This time, after ${ANSWERS} questions.` },
];

/** The stretch of the pin the replay runs over; the rest is arrival and the result. */
const REPLAY: [number, number] = [0.08, 0.86];

/** Where on the staircase picture an ability estimate stands, in the large render's pixels. */
export function spotFor(theta: number): [number, number] {
  if (!STAIRS) return [0, 0];
  const tier = TIER_BANDS.findIndex(entry => entry.tier === tierForTheta(theta));
  const { from, to } = TIER_BANDS[tier];
  // The outer bands run to ±4; the steps only need the useful part of them.
  const low = Math.max(from, -2.6);
  const high = Math.min(to, 2.6);
  const along = 0.1 + 0.8 * Math.max(0, Math.min(1, (theta - low) / (high - low)));
  const step = STAIRS.steps[tier];
  return [step.left[0] + (step.right[0] - step.left[0]) * along, step.left[1] + (step.right[1] - step.left[1]) * along];
}

const SPOTS = RUN.steps.map(step => spotFor(step.theta));

/** The ball at a fractional point in the replay: on the path between two answers, raised in an arc. */
export function ballAt(position: number): { x: number; y: number; lift: number } {
  const at = Math.max(0, Math.min(ANSWERS, position));
  const k = Math.min(ANSWERS - 1, Math.floor(at));
  const f = smoothstep(at - k);
  const [x0, y0] = SPOTS[k];
  const [x1, y1] = SPOTS[Math.min(ANSWERS, k + 1)];
  const height = STAIRS?.height ?? 1;
  // A hop clears whatever rise lies between the two spots, and a little more.
  const hop = height * 0.045 + Math.max(0, y0 - y1) * 0.9;
  const lift = Math.sin(Math.PI * f) * hop;
  return { x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f - lift, lift };
}

export default function HowItWorks({ onRegister }: { onRegister: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const { raw, smooth } = usePinProgress(ref);
  const playhead = useTransform(smooth, value => band(value, REPLAY[0], REPLAY[1]) * ANSWERS);
  const [step, setStep] = useState(0);
  useMotionValueEvent(playhead, 'change', value => setStep(Math.round(value)));

  const beat = step < 1 ? 0 : step < 5 ? 1 : step < ANSWERS ? 2 : 3;
  const latest = step > 0 ? RUN.steps[step] : null;
  const sure = Math.round(certainty(RUN, step) * 100);
  const done = step >= ANSWERS;
  const result = useScrollRange(raw, [0.86, 0.94], [0, 1]);

  return (
    <section ref={ref} className="st-engine" id="engine" data-tone="paper" aria-labelledby="st-engine-title">
      <div className="st-pin st-engine-pin">
        <div className="st-engine-copy">
          <SplitText as="h2" id="st-engine-title" className="st-h2" text={'Watch it find\nyour *level.*'} />
          <p className="st-lead">Scroll to replay one real placement, answer by answer.</p>
          <ol className="st-beats">
            {BEATS.map((item, index) => (
              <li key={item.title} data-state={index === beat ? 'active' : index < beat ? 'past' : 'ahead'}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* --verdict follows the result card in, so a phone can let the readout give way to it. */}
        <m.div className="st-engine-stage" style={{ '--verdict': result } as MotionStyle}>
          <div className="st-engine-picture">
            <Still name="stairs" alt="Four white ceramic steps, engraved Foundation, Intermediate, Advanced and Olympiad, rising left to right." />
            <Ball playhead={playhead} />
          </div>

          <dl className="st-hud" aria-live="polite">
            <div><dt>Question</dt><dd className="lx-tabular">{step} <span>of {ANSWERS}</span></dd></div>
            <div><dt>Level</dt><dd>{RUN.steps[step].tier}</dd></div>
            <div className="st-hud-sure"><dt>How sure</dt><dd><span className="st-meter"><i style={{ transform: `scaleX(${sure / 100})` }} /></span><span className="lx-tabular">{sure}%</span></dd></div>
            <div className="st-hud-last">
              <dt>Last answer</dt>
              <dd>
                {latest?.item
                  ? <><b data-correct={latest.correct ? 'yes' : 'no'}>{latest.correct ? 'Right' : 'Missed'}</b> {latest.item.source} {latest.item.domain.toLowerCase()}</>
                  : <span className="st-hud-none">No answers yet</span>}
              </dd>
            </div>
          </dl>

          <m.div className="st-engine-result" style={{ opacity: result }} aria-hidden={!done}>
            <p><span>Level found</span> {RUN.tier}. Start with {RUN.source} problems.</p>
            <Magnetic>
              <button type="button" className="lx-btn lx-btn-ink" onClick={onRegister} tabIndex={done ? 0 : -1}>
                <span>Find your own level</span>
                <span className="lx-btn-icon" aria-hidden="true"><Arrow /></span>
              </button>
            </Magnetic>
          </m.div>
        </m.div>
      </div>
    </section>
  );
}

function Ball({ playhead }: { playhead: MotionValue<number> }) {
  const width = STAIRS?.width ?? 1;
  const height = STAIRS?.height ?? 1;
  const [rx, ry] = STAIRS?.ball.centre ?? [0, 0];
  const radius = STAIRS?.steps[0].radius ?? 10;
  // The ball's render is the size of the whole picture, so moving it by a share of its own size moves it in pixels of the picture.
  const x = useTransform(playhead, value => `${((ballAt(value).x - rx) / width) * 100}%`);
  const y = useTransform(playhead, value => `${((ballAt(value).y - ry) / height) * 100}%`);
  const shadowX = useTransform(playhead, value => `${(ballAt(value).x / width) * 100}%`);
  const shadowY = useTransform(playhead, value => `${((ballAt(value).y + ballAt(value).lift + radius * 0.92) / height) * 100}%`);
  const shadowScale = useTransform(playhead, value => 1 + ballAt(value).lift / (radius * 6));
  const shadowOpacity = useTransform(playhead, value => 0.55 - Math.min(0.4, ballAt(value).lift / (radius * 8)));
  if (!STAIRS) return null;
  return (
    <>
      <m.i className="st-ball-shadow" style={{ left: shadowX, top: shadowY, scale: shadowScale, opacity: shadowOpacity, width: `${(radius * 3.2 / width) * 100}%` }} aria-hidden="true" />
      <m.div className="st-ball" style={{ x, y }} aria-hidden="true">
        <Still name="ball" alt="" />
      </m.div>
    </>
  );
}
