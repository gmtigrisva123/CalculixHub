/**
 * The close: the same desk, the next morning.
 *
 * The page opened on the desk at night; it ends on the same picture from the
 * same place, with the lamp off and the sun coming in at the window. As the
 * section is scrolled to, night gives way to day: two photographs of one
 * scene, one laid over the other. The clock still reads 9:45, because its
 * problem stopped it there.
 */

import { useRef } from 'react';
import { m, useReducedMotion, useScroll } from 'motion/react';
import { Plate } from '../desk/Film';
import { Arrow, useRange } from '../kit';

interface MorningProps {
  onRegister: () => void;
  onSignIn: () => void;
}

export default function Morning({ onRegister, onSignIn }: MorningProps) {
  const ref = useRef<HTMLElement>(null);
  const reduce = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.9', 'start 0.15'] });
  const day = useRange(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section ref={ref} className="lp-morning" id="begin" aria-labelledby="lp-morning-title">
      <div className="lp-morning-picture">
        <div className="lp-film-box" style={{ aspectRatio: '1600 / 1000' }}>
          <Plate shot="hero" frame={0} alt="" sizes="100vw" className="lp-film-poster" />
          <m.div className="lp-morning-day" style={reduce ? undefined : { opacity: day }}>
            <Plate shot="morning" alt="The same desk the next morning: the lamp is off and sunlight from a window falls across the papers." sizes="100vw" className="lp-film-poster" />
          </m.div>
        </div>
      </div>
      <div className="lp-morning-veil" aria-hidden="true" />
      <div className="lp-morning-copy">
        <h2 id="lp-morning-title" className="lp-h2 lp-morning-title">The problems will still be here in the morning.</h2>
        <div className="lp-morning-lead">
          <p>A free account keeps your place: the level it found, what you have solved, and what to try next.</p>
          <div className="lp-row">
            <button type="button" className="lp-btn lp-btn-paper" onClick={onRegister}>
              <span>Find your level</span>
              <Arrow />
            </button>
            <button type="button" className="lp-link" onClick={onSignIn}>I already have an account</button>
          </div>
        </div>
      </div>
    </section>
  );
}
