/**
 * The first screen: a still life on the page, photographed as it moves.
 *
 * An exam sheet with a real problem on it, a gold medal on its ribbon, a
 * sharpened pencil, two dice and a honey-glass dodecahedron, built at real
 * size in Blender and rendered with Cycles. The headline sits on the clear
 * desk to their left. As the reader scrolls, the camera cranes up and over
 * until it looks straight down at the problem: the page's promise, then the
 * thing itself.
 */

import { useEffect, useRef, useState } from 'react';
import { m, useReducedMotion } from 'motion/react';
import { ARCHIVE_FIGURES } from '../archiveFigures';
import { Arrow, Eyebrow, Magnetic, SPRING, SplitText, fade } from '../kit';
import { jumpTo } from '../LandingNav';
import FrameSequence from './FrameSequence';
import { usePinProgress, useScrollRange } from './scroll';

/**
 * The moment the entrance may start: once the browser has drawn a frame of the
 * finished layout, and the display face is in (capped, so a slow font only
 * delays the words a moment).
 */
function useHeroCue(): boolean {
  const [cued, setCued] = useState(false);
  useEffect(() => {
    let live = true;
    const fonts = typeof document.fonts?.load === 'function' ? document.fonts.load("560 1em 'Geist'").catch(() => undefined) : Promise.resolve();
    const painted = new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const cap = new Promise<void>(resolve => window.setTimeout(resolve, 900));
    void Promise.all([painted, Promise.race([fonts, cap])]).then(() => { if (live) setCued(true); });
    return () => { live = false; };
  }, []);
  return cued;
}

export default function StudioHero({ onRegister }: { onRegister: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = Boolean(useReducedMotion());
  const cued = useHeroCue();
  const shown = cued ? { opacity: 1, y: 0 } : undefined;
  const { raw, smooth } = usePinProgress(ref);

  // The camera move takes most of the pin; the last stretch holds on the problem.
  const camera = useScrollRange(smooth, [0, 0.86], [0, 1]);
  const copyOpacity = useScrollRange(raw, [0.12, 0.42], [1, 0]);
  const copyY = useScrollRange(raw, [0, 0.5], ['0vh', reduce ? '0vh' : '-9vh']);
  const caption = useScrollRange(raw, [0.72, 0.9], [0, 1]);
  const cue = useScrollRange(raw, [0, 0.08], [1, 0]);
  // As the camera comes down over the sheet the picture grows from its lower right corner, so the
  // close view fills the screen instead of sitting in a box with the page around it.
  const grow = useScrollRange(smooth, [0.12, 0.9], [1, reduce ? 1 : 1.34]);

  return (
    <section ref={ref} className="st-hero" id="top" data-tone="paper" aria-labelledby="st-hero-title">
      <div className="st-pin">
        <m.div className="st-hero-picture" style={{ scale: grow }}>
          <FrameSequence
            name="hero"
            progress={camera}
            eager
            label="A photograph of a desk: an AIME exam sheet, a gold medal on a navy ribbon, a yellow pencil, two dice and a glass dodecahedron."
          />
        </m.div>

        <m.div className="st-hero-copy" style={{ opacity: copyOpacity, y: copyY }}>
          <m.div initial={{ opacity: 0, y: 14 }} animate={shown} transition={{ ...SPRING.arrive, delay: 0.02, opacity: fade(0.02) }}>
            <Eyebrow>Competition maths · AMC to IMO</Eyebrow>
          </m.div>
          <SplitText as="h1" id="st-hero-title" className="st-hero-title" text={'Problems at the\n*edge* of what\nyou can solve.'} trigger="mount" play={cued} delay={0.08} stagger={0.06} />
          <m.p className="st-hero-lead" initial={{ opacity: 0, y: 18 }} animate={shown} transition={{ ...SPRING.arrive, delay: 0.36, opacity: fade(0.36) }}>
            {ARCHIVE_FIGURES.problems.toLocaleString('en-US')} real contest problems from {ARCHIVE_FIGURES.papers} past papers. A short placement finds
            your level; every problem after it is picked to stretch you a little, with a hint and a full solution.
          </m.p>
          <m.div className="st-hero-actions" initial={{ opacity: 0, y: 18 }} animate={shown} transition={{ ...SPRING.arrive, delay: 0.46, opacity: fade(0.46) }}>
            <Magnetic>
              <button type="button" className="lx-btn lx-btn-ink" onClick={onRegister}>
                <span>Find your level</span>
                <span className="lx-btn-icon" aria-hidden="true"><Arrow /></span>
              </button>
            </Magnetic>
            <a className="lx-btn st-btn-line" href="#playground" onClick={event => jumpTo(event, 'playground')}>
              <span>Try a problem</span>
              <Arrow direction="down" size={15} />
            </a>
          </m.div>
        </m.div>

        <m.p className="st-hero-caption" style={{ opacity: caption }} aria-hidden="true">
          <span>On the desk</span> AIME I 2016, Problem 12. A real problem from the archive.
        </m.p>
        <m.a className="st-cue" href="#idea" style={{ opacity: cue }} onClick={event => jumpTo(event, 'idea')}>
          <span>Scroll</span>
          <i aria-hidden="true" />
        </m.a>
      </div>
    </section>
  );
}
