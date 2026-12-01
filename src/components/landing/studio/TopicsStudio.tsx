/**
 * "Four kinds of problem": algebra, geometry, combinatorics and number theory,
 * each shown as an object on the desk and tried with a real problem.
 *
 * On a wide screen the section is pinned and the reader scrolls from one topic
 * to the next: the photograph of the last one lifts away as the next rises
 * into its place, and the problem beside it changes with it. On a phone the
 * four simply follow one another down the page. Either way each problem can be
 * answered on the spot, with a nudge if wanted, and says why the answer is
 * right once it is found.
 */

import { useRef, useState } from 'react';
import { AnimatePresence, m, useMotionValueEvent, type MotionValue } from 'motion/react';
import MathText from '../../MathText';
import { useMediaQuery } from '../../../hooks/useBreakpoint';
import { TOPIC_ROOMS, type TopicRoom } from '../topicRooms';
import { Arrow, GLIDE, Magnetic, SplitText } from '../kit';
import { Still } from './FrameSequence';
import { offsets, usePinProgress, useScrollRange } from './scroll';
import type { StudioName } from './manifest';

const PICTURE: Record<string, { name: StudioName; alt: string }> = {
  Algebra: { name: 'algebra', alt: 'A brass balance, level: a navy block marked x on one pan, three brass unit weights on the other.' },
  Geometry: { name: 'geometry', alt: 'A clear protractor, a glass icosahedron and a yellow pencil.' },
  Combinatorics: { name: 'combinatorics', alt: 'Three white dice, one caught in mid-roll.' },
  'Number Theory': { name: 'number-theory', alt: 'Ash tiles burnt with the primes 2, 3, 5, 7, 11 and 13.' },
};

export default function TopicsStudio({ onRegister }: { onRegister: () => void }) {
  const wide = useMediaQuery('(min-width: 1081px) and (min-height: 700px)');
  return wide ? <Pinned onRegister={onRegister} /> : <Stacked onRegister={onRegister} />;
}

function Head() {
  return (
    <header className="st-topics-head">
      <SplitText as="h2" id="st-topics-title" className="st-h2" text={'Four kinds\nof *problem.*'} />
      <p className="st-lead">Contest problems fall into four topics. Try a real one from each, no sign-up needed.</p>
    </header>
  );
}

function Pinned({ onRegister }: { onRegister: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const { raw } = usePinProgress(ref);
  const [active, setActive] = useState(0);
  useMotionValueEvent(raw, 'change', value => setActive(Math.min(3, Math.max(0, Math.floor(value * 4)))));
  const room = TOPIC_ROOMS[active];

  return (
    <section ref={ref} className="st-topics is-pinned" id="topics" data-tone="paper" aria-labelledby="st-topics-title">
      <div className="st-pin st-topics-pin">
        <div className="st-topics-copy">
          <Head />
          <ol className="st-topic-tabs" aria-label="Topics">
            {TOPIC_ROOMS.map((entry, index) => (
              <li key={entry.topic} aria-current={index === active ? 'step' : undefined}>
                <span className="lx-tabular">{String(index + 1).padStart(2, '0')}</span> {entry.topic}
              </li>
            ))}
          </ol>
          <AnimatePresence mode="wait" initial={false}>
            <m.div key={room.topic} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35, ease: GLIDE }}>
              <Problem room={room} onRegister={onRegister} />
            </m.div>
          </AnimatePresence>
        </div>
        <div className="st-topics-pictures">
          {TOPIC_ROOMS.map((entry, index) => <Picture key={entry.topic} index={index} progress={raw} topic={entry.topic} />)}
        </div>
      </div>
    </section>
  );
}

/** One topic's photograph: it rises into place in its quarter of the pin and lifts away at the end of it. */
function Picture({ index, progress, topic }: { index: number; progress: MotionValue<number>; topic: string }) {
  const start = index / 4;
  const end = (index + 1) / 4;
  const first = index === 0;
  const last = index === 3;
  const stops = offsets(start - 0.05, start + 0.03, end - 0.03, end + 0.05);
  const y = useScrollRange(progress, stops, [first ? '0%' : '14%', '0%', '0%', last ? '0%' : '-14%']);
  const opacity = useScrollRange(progress, stops, [first ? 1 : 0, 1, 1, last ? 1 : 0]);
  const scale = useScrollRange(progress, stops, [first ? 1 : 0.94, 1, 1, last ? 1 : 1.04]);
  const picture = PICTURE[topic];
  return (
    <m.div className="st-topic-picture" style={{ y, opacity, scale }}>
      <Still name={picture.name} alt={picture.alt} />
    </m.div>
  );
}

function Stacked({ onRegister }: { onRegister: () => void }) {
  return (
    <section className="st-topics is-stacked" id="topics" data-tone="paper" aria-labelledby="st-topics-title">
      <div className="lx-wrap">
        <Head />
        {TOPIC_ROOMS.map(room => (
          <article key={room.topic} className="st-topic-block">
            <Still name={PICTURE[room.topic].name} alt={PICTURE[room.topic].alt} className="st-topic-still" />
            <Problem room={room} onRegister={onRegister} />
          </article>
        ))}
      </div>
    </section>
  );
}

function Problem({ room, onRegister }: { room: TopicRoom; onRegister: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const solved = picked === room.problem.answer;
  return (
    <div className="st-problem">
      <p className="st-problem-topic"><b>{room.topic}</b> <em>{room.feel}</em></p>
      <p className="st-problem-ref">{room.problem.ref}</p>
      <MathText className="st-problem-prompt" text={room.problem.prompt} />
      <div className="st-choices" role="group" aria-label="Answer choices">
        {room.problem.options.map((option, index) => (
          <button
            key={option}
            type="button"
            className="st-choice"
            data-state={picked === index ? (index === room.problem.answer ? 'right' : 'wrong') : undefined}
            aria-pressed={picked === index}
            onClick={() => setPicked(index)}
          >
            <span>{'ABCDE'[index]}</span>
            <MathText text={option} />
          </button>
        ))}
      </div>
      <div className="st-problem-foot" aria-live="polite">
        {solved ? (
          <p className="st-problem-reason"><b>That’s it.</b> <MathText text={room.reason} /></p>
        ) : picked !== null ? (
          <p className="st-problem-retry">Not quite. Try another, or take the nudge.</p>
        ) : null}
        {!solved && (
          <button type="button" className="st-hint-toggle" aria-expanded={hint} onClick={() => setHint(open => !open)}>
            {hint ? 'Hide the nudge' : 'Need a nudge?'}
          </button>
        )}
        {hint && !solved && <p className="st-problem-hint"><MathText text={room.hint} /></p>}
        {solved && (
          <Magnetic>
            <button type="button" className="lx-btn lx-btn-ink st-problem-next" onClick={onRegister}>
              <span>More {room.topic.toLowerCase()} at your level</span>
              <span className="lx-btn-icon" aria-hidden="true"><Arrow /></span>
            </button>
          </Magnetic>
        )}
      </div>
    </div>
  );
}
