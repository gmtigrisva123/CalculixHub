/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The four domains, each a door into Learn.
 *
 * A tile is a medallion -- a ring that fills to the learner's mastery, around a
 * small drawing of the subject -- then the name, a line about the subject and
 * the mastery figure itself. The ring is drawn from the same number the text
 * states, so the two can never disagree.
 *
 * The drawing rests on its clearest frame and runs only while its tile is
 * pointed at or focused, so nothing on the page moves unless it is asked to.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { m, useInView } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import type { Level, Topic } from '../../../shared/types';
import { spring } from '../../lib/motion';
import { TOPIC_LIST } from '../../lib/topics';
import { AnimatedNumber } from '../motion';
import { clampPercent, formatLike, TOPIC_KEY } from './dashboardModel';
import { createGlyph } from './glyphs';
import { useCanvasScene } from './useCanvasScene';

/* What each topic covers, in the words a contest syllabus uses. */
const DESCRIPTIONS: Record<Topic, string> = {
  Algebra: 'Equations, inequalities, polynomials, sequences',
  Geometry: 'Triangles, circles, areas, coordinates',
  Combinatorics: 'Counting, probability, graphs, games',
  'Number Theory': 'Divisibility, primes, remainders, digits',
};

const RING = 46;

interface TopicTilesProps {
  skills: Record<Topic, number>;
  still: boolean;
  navigate: (tab: string, arg?: { topic?: Topic; level?: Level }) => void;
}

export default function TopicTiles({ skills, still, navigate }: TopicTilesProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const inView = useInView(gridRef, { once: true, amount: 0.25 });
  const shown = still || inView;

  return (
    <section className="dh-topics" aria-labelledby="dh-topics-title">
      <div className="dh-section-head">
        <div>
          <h2 id="dh-topics-title">The four topics</h2>
          <p>Open one to practise it. The ring is your mastery so far.</p>
        </div>
        <button type="button" className="dh-link" onClick={() => navigate('learn')}>
          All problems <ArrowUpRight size={15} aria-hidden="true" />
        </button>
      </div>
      <div className="dh-topic-grid" ref={gridRef}>
        {TOPIC_LIST.map((topic, index) => (
          <TopicTile
            key={topic}
            topic={topic}
            index={index}
            // Same clamp as ever: a mastery outside 0–100 is shown at the nearest end.
            mastery={clampPercent(skills[topic] || 0)}
            shown={shown}
            still={still}
            onOpen={() => navigate('learn', { topic })}
          />
        ))}
      </div>
    </section>
  );
}

interface TopicTileProps {
  topic: Topic;
  index: number;
  mastery: number;
  shown: boolean;
  still: boolean;
  onOpen: () => void;
}

function TopicTile({ topic, index, mastery, shown, still, onOpen }: TopicTileProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // The drawing keeps its own unhurried pace: nothing here speeds it up.
  const boost = useRef(0);
  const [awake, setAwake] = useState(false);
  const create = useCallback(() => createGlyph(topic, still, boost), [topic, still]);
  const { controls, sceneRef } = useCanvasScene(canvasRef, create, { still, paused: !awake, fps: 30 });
  // It opens on the frame that reads best, and stays there until someone points at it.
  useEffect(() => {
    sceneRef.current?.rest?.();
    controls.current.redraw();
  }, [controls, sceneRef, create]);
  const wake = () => setAwake(true);
  const settle = () => setAwake(false);

  const sweep = (mastery / 100) * Math.PI * 2;
  const cap = { x: 50 + Math.cos(sweep) * RING, y: 50 + Math.sin(sweep) * RING };
  const settled = formatLike(mastery, mastery);

  return (
    <m.button
      type="button"
      className="dh-card dh-topic"
      data-topic={TOPIC_KEY[topic]}
      onClick={onOpen}
      onPointerEnter={(event) => { if (event.pointerType !== 'touch') wake(); }}
      onPointerLeave={settle}
      onFocus={wake}
      onBlur={settle}
      initial={still ? false : { opacity: 0, y: 16 }}
      animate={shown ? { opacity: 1, y: 0 } : undefined}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.985 }}
      transition={{ ...spring.smooth, delay: shown ? index * 0.07 : 0 }}
    >
      <span className="dh-topic-top">
        <span className="dh-medallion" aria-hidden="true">
          <svg className="dh-ring" viewBox="0 0 100 100">
            <circle className="dh-ring-track" cx="50" cy="50" r={RING} />
            {mastery > 0 && (
              <>
                <m.circle
                  className="dh-ring-fill"
                  cx="50"
                  cy="50"
                  r={RING}
                  initial={still ? false : { pathLength: 0 }}
                  animate={{ pathLength: shown ? mastery / 100 : 0 }}
                  transition={{ ...spring.data, delay: 0.15 + index * 0.07 }}
                />
                <m.circle
                  className="dh-ring-cap"
                  cx={cap.x}
                  cy={cap.y}
                  r="4.4"
                  initial={still ? false : { opacity: 0 }}
                  animate={{ opacity: shown ? 1 : 0 }}
                  transition={{ duration: 0.3, delay: 0.75 + index * 0.07 }}
                />
              </>
            )}
          </svg>
          <canvas ref={canvasRef} className="dh-glyph" />
        </span>
        <ArrowUpRight className="dh-topic-arrow" size={18} aria-hidden="true" />
      </span>
      <span className="dh-topic-name">{topic}</span>
      <span className="dh-topic-desc">{DESCRIPTIONS[topic]}</span>
      <span className="dh-topic-foot">
        <span>{mastery ? 'Mastery' : 'Not started'}</span>
        <strong>
          <span aria-hidden="true">
            <AnimatedNumber value={shown ? mastery : 0} format={(value) => formatLike(value, mastery)} />%
          </span>
          <span className="sr-only">{settled}%</span>
        </strong>
      </span>
    </m.button>
  );
}
