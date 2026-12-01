/**
 * The idea, in three objects: a plain white cube, a great stellated solid in
 * dark steel, and a dodecahedron of honey glass. Too easy, too hard, just right.
 *
 * The section is pinned while the reader scrolls through it. Each line lights
 * in turn and its object steps forward on the shelf while the other two fall
 * back; all three turn slowly with the scroll, each a Cycles turntable. By the
 * last line the glass dodecahedron is the one in the light.
 */

import { useRef } from 'react';
import { m, useReducedMotion, type MotionValue } from 'motion/react';
import { Arrow, Rise } from '../kit';
import { jumpTo } from '../LandingNav';
import FrameSequence from './FrameSequence';
import { offsets, usePinProgress, useScrollRange } from './scroll';

const LINES = [
  { lead: 'Not too', word: 'easy.', solid: 'easy', label: 'Too easy', alt: 'A plain white ceramic cube.' },
  { lead: 'Not too', word: 'hard.', solid: 'hard', label: 'Too hard', alt: 'A spiky great stellated solid in dark steel.' },
  { lead: 'Just', word: 'right.', solid: 'right', label: 'Just right', alt: 'A dodecahedron of honey-coloured glass.' },
] as const;

/** Where in the pin each line has the stage: a third each, the last one holding to the end. */
const PHASE = [[0.04, 0.3], [0.34, 0.6], [0.64, 1.01]] as const;

export default function IdeaChapter() {
  const ref = useRef<HTMLElement>(null);
  const { raw, smooth } = usePinProgress(ref);
  const turn = smooth;

  return (
    <section ref={ref} className="st-idea" id="idea" data-tone="paper" aria-labelledby="st-idea-title">
      <div className="st-pin st-idea-pin">
        <div className="st-idea-shelf" aria-hidden="false">
          {LINES.map((line, index) => (
            <Solid key={line.solid} index={index} progress={raw} turn={turn} name={line.solid} label={line.label} alt={line.alt} />
          ))}
        </div>
        <div className="st-idea-copy">
          <h2 id="st-idea-title" className="st-idea-lines">
            {LINES.map((line, index) => <Line key={line.word} index={index} progress={raw} lead={line.lead} word={line.word} />)}
          </h2>
          <Rise className="st-idea-foot">
            <p>CalculixHub finds your level, then gives you problems that <em>fit.</em></p>
            <a className="lx-link" href="#engine" onClick={event => jumpTo(event, 'engine')}>
              See how it works <Arrow direction="down" size={15} />
            </a>
          </Rise>
        </div>
      </div>
    </section>
  );
}

function Line({ index, progress, lead, word }: { index: number; progress: MotionValue<number>; lead: string; word: string }) {
  const [from] = PHASE[index];
  const opacity = useScrollRange(progress, offsets(from - 0.02, from + 0.06), [0.16, 1]);
  return (
    <m.span className={`st-idea-line is-${index}`} style={{ opacity }}>
      {lead} <span className="st-idea-word">{word}</span>
    </m.span>
  );
}

interface SolidProps {
  index: number;
  progress: MotionValue<number>;
  turn: MotionValue<number>;
  name: 'easy' | 'hard' | 'right';
  label: string;
  alt: string;
}

function Solid({ index, progress, turn, name, label, alt }: SolidProps) {
  const reduce = Boolean(useReducedMotion());
  const [from, to] = PHASE[index];
  const last = index === LINES.length - 1;
  // In its own phase a solid comes forward; outside it, it waits a step back and dimmer.
  const stops = last ? offsets(0, from - 0.04, from + 0.06, 1) : offsets(0, from - 0.04, from + 0.06, to - 0.04, to + 0.06, 1);
  const scales = last ? [0.74, 0.74, 1.12, 1.12] : [0.74, 0.74, 1.04, 1.04, 0.74, 0.74];
  const dims = last ? [0.42, 0.42, 1, 1] : [0.42, 0.42, 1, 1, 0.42, 0.42];
  const scale = useScrollRange(progress, stops, scales);
  const opacity = useScrollRange(progress, stops, dims);
  const glow = useScrollRange(progress, offsets(from - 0.02, from + 0.1), [0, 1]);
  return (
    <m.figure className={`st-solid is-${name}`} style={reduce ? { opacity } : { scale, opacity }}>
      {last && <m.i className="st-solid-glow" style={{ opacity: glow }} aria-hidden="true" />}
      <FrameSequence name={name} progress={turn} label={alt} className="st-solid-frames" />
      <figcaption>{label}</figcaption>
    </m.figure>
  );
}
