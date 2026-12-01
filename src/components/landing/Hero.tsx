/**
 * The first screen: a sheet of squared scratch paper, a promise, and a ruler.
 *
 * The promise is the product in one line: problems at the edge of what you can
 * solve. The ruler under it shows what that means rather than saying it. It
 * runs from the easy end of the AMC 12 to the hard end of the IMO, with real
 * problems from the archive pinned along it; the reader drags the marker and
 * the problem on the card changes to one from that point on the ruler. On
 * arrival the marker walks a little way along it by itself, from the AMC to
 * the AIME, so the first thing the page does is show that it can be moved.
 *
 * The hero is sticky inside the opening (see Opening.tsx): the next sheet rises
 * over it, and as it does the scratch paper sinks back and dims a little, like
 * the page underneath a clean copy.
 */

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { animate, m, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type AnimationPlaybackControls, type MotionValue } from 'motion/react';
import { ARCHIVE_FIGURES } from './archiveFigures';
import { Arrow, Eyebrow, Magnetic, SPRING, SWEEP, SplitText, fade } from './kit';
import { jumpTo } from './LandingNav';
import { useMediaQuery } from '../../hooks/useBreakpoint';
import { ANSWER_FORMAT, HERO_FAMILIES, HERO_POSITIONS, HERO_PROBLEMS, nearestProblem } from './heroProblems';

/** The problem the marker walks to on arrival, and rests on: the later of the two AIME problems. */
const REST = 3;
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
/** When the hero is pinned for the next sheet to slide over it. Matches landing-hero.css. */
const PINNED = '(min-width: 1081px) and (min-height: 681px)';

/**
 * The moment the hero may start to move.
 *
 * The page is mounted in one go, and for a stretch after that the browser is
 * busy laying it out. An entrance started at mount runs into that stretch and
 * skips half its frames. So it waits for the browser to have drawn a frame of
 * the finished layout, and for the display face, so the words rise in their
 * real type; the wait for the face is capped, so a slow font can only delay
 * the entrance by a moment.
 */
function useHeroCue(): boolean {
  const [cued, setCued] = useState(false);
  useEffect(() => {
    let live = true;
    const fonts = typeof document.fonts?.load === 'function'
      ? document.fonts.load("560 1em 'Geist'").catch(() => undefined)
      : Promise.resolve();
    const painted = new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const cap = new Promise<void>(resolve => window.setTimeout(resolve, 900));
    void Promise.all([painted, Promise.race([fonts, cap])]).then(() => { if (live) setCued(true); });
    return () => { live = false; };
  }, []);
  return cued;
}

interface HeroProps {
  /** 0 while the next sheet waits below the fold, 1 once it has covered the hero. */
  cover: MotionValue<number>;
  onRegister: () => void;
}

export default function Hero({ cover, onRegister }: HeroProps) {
  const reduce = Boolean(useReducedMotion());
  const cued = useHeroCue();
  const shown = cued ? { opacity: 1, y: 0 } : undefined;

  // Where the marker is on the ruler, 0 to 1, and the problem it is nearest.
  const at = useMotionValue(HERO_POSITIONS[reduce ? REST : 0]);
  const [active, setActive] = useState(() => nearestProblem(at.get()));
  useMotionValueEvent(at, 'change', value => setActive(nearestProblem(value)));
  const travel = useRef<AnimationPlaybackControls | null>(null);
  const touched = useRef(false);

  const moveTo = (index: number) => {
    touched.current = true;
    travel.current?.stop();
    const target = HERO_POSITIONS[Math.max(0, Math.min(HERO_PROBLEMS.length - 1, index))];
    if (reduce) at.set(target);
    else travel.current = animate(at, target, SPRING.press);
  };

  // The walk on arrival, once the headline is up. Any touch of the ruler cancels it.
  useEffect(() => {
    if (!cued || touched.current) return;
    // Without motion the marker is simply put where the walk would have ended.
    if (reduce) { at.set(HERO_POSITIONS[REST]); return; }
    const timer = window.setTimeout(() => {
      if (touched.current) return;
      travel.current = animate(at, HERO_POSITIONS[REST], { duration: 1.5, ease: SWEEP });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [cued, reduce, at]);
  useEffect(() => () => travel.current?.stop(), []);

  // Only a pinned hero is covered by the next sheet; one that scrolls away (see landing-hero.css) is left as it is.
  const pinned = useMediaQuery(PINNED);
  const sink = useTransform(cover, [0, 1], ['0vh', reduce || !pinned ? '0vh' : '-5vh']);
  const fadeOut = useTransform(cover, [0.1, 0.7], [1, pinned ? 0 : 1]);
  const shade = useTransform(cover, [0, 1], [0, pinned ? 0.1 : 0]);

  return (
    <section className="lx-hero" id="top" data-tone="paper" aria-labelledby="lx-hero-title">
      <m.div className="lx-hero-stage" style={{ y: sink }}>
        <div className="lx-hero-squares" aria-hidden="true" />

        <m.div className="lx-hero-body" style={{ opacity: fadeOut }}>
          <div className="lx-hero-copy">
            <m.div initial={{ opacity: 0, y: 14 }} animate={shown} transition={{ ...SPRING.arrive, delay: 0.02, opacity: fade(0.02) }}>
              <Eyebrow>Competition maths · AMC to IMO</Eyebrow>
            </m.div>
            <SplitText as="h1" id="lx-hero-title" className="lx-hero-title" text={'Problems at the\n*edge* of what\nyou can solve.'} trigger="mount" play={cued} delay={0.08} stagger={0.06} />
            <m.p className="lx-hero-lead" initial={{ opacity: 0, y: 18 }} animate={shown} transition={{ ...SPRING.arrive, delay: 0.36, opacity: fade(0.36) }}>
              {ARCHIVE_FIGURES.problems.toLocaleString('en-US')} real problems from {ARCHIVE_FIGURES.papers} past papers. A short placement finds
              your level, then every problem is picked to stretch you a little further, with a hint and a full solution.
            </m.p>
            <m.div className="lx-hero-actions" initial={{ opacity: 0, y: 18 }} animate={shown} transition={{ ...SPRING.arrive, delay: 0.46, opacity: fade(0.46) }}>
              <Magnetic>
                <button type="button" className="lx-btn lx-btn-ink" onClick={onRegister}>
                  <span>Find your level</span>
                  <span className="lx-btn-icon" aria-hidden="true"><Arrow /></span>
                </button>
              </Magnetic>
              <a className="lx-btn lx-btn-line" href="#playground" onClick={event => jumpTo(event, 'playground')}>
                <span>Try a problem</span>
                <Arrow direction="down" size={15} />
              </a>
            </m.div>
          </div>

          <m.div className="lx-hero-card-wrap" initial={{ opacity: 0, y: 26 }} animate={shown} transition={{ ...SPRING.settle, delay: 0.5, opacity: fade(0.5) }}>
            <ProblemCard active={active} />
          </m.div>

          <m.div className="lx-hero-ruler-wrap" initial={{ opacity: 0 }} animate={cued ? { opacity: 1 } : undefined} transition={fade(0.62)}>
            <Ruler at={at} active={active} drawn={cued} onPick={moveTo} onGrab={() => { touched.current = true; travel.current?.stop(); }} />
          </m.div>
        </m.div>

        <m.div className="lx-hero-shade" style={{ opacity: shade }} aria-hidden="true" />
      </m.div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// The card
// ---------------------------------------------------------------------------

/**
 * Every problem is in the card at once, stacked in one grid cell, and only the
 * active one is shown. The card is therefore always the height of its longest
 * problem, so nothing below it moves when the problem changes.
 */
function ProblemCard({ active }: { active: number }) {
  return (
    <figure className="lx-hero-card" aria-label="A problem from the archive at the marked level">
      {HERO_PROBLEMS.map((problem, index) => {
        const on = index === active;
        return (
          <div key={problem.id} className={on ? 'lx-hero-problem is-on' : 'lx-hero-problem'} aria-hidden={!on}>
            <header className="lx-hero-card-head">
              <span>{problem.contest} · {problem.year}</span>
              <span>Problem {problem.label}</span>
            </header>
            <p className="lx-hero-prompt">{problem.body}</p>
            <footer className="lx-hero-card-foot">
              <span>Answer</span>
              {problem.choices ? (
                <ol className="lx-hero-choices" aria-label={ANSWER_FORMAT[problem.family]}>
                  {problem.choices.map((choice, letter) => (
                    <li key={letter}><span>({LETTERS[letter]})</span> {choice}</li>
                  ))}
                </ol>
              ) : <span>{ANSWER_FORMAT[problem.family]}</span>}
            </footer>
          </div>
        );
      })}
    </figure>
  );
}

// ---------------------------------------------------------------------------
// The ruler
// ---------------------------------------------------------------------------

interface RulerProps {
  at: MotionValue<number>;
  active: number;
  drawn: boolean;
  onPick: (index: number) => void;
  onGrab: () => void;
}

function Ruler({ at, active, drawn, onPick, onGrab }: RulerProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  // Read by the pointer handlers, which can fire twice before a render (pointerup, then lostpointercapture).
  const held = useRef(false);
  // The marker travels by transform: its box is as wide as the track, so a translate of 50% is half way along.
  const x = useTransform(at, value => `${(value * 100).toFixed(3)}%`);
  const current = HERO_PROBLEMS[active];

  const pointAt = (clientX: number) => {
    const box = trackRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return at.get();
    return Math.max(0, Math.min(1, (clientX - box.left) / box.width));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    onGrab();
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = true;
    setDragging(true);
    at.set(pointAt(event.clientX));
    handleRef.current?.focus({ preventScroll: true });
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (held.current) at.set(pointAt(event.clientX));
  };
  const release = () => {
    if (!held.current) return;
    held.current = false;
    setDragging(false);
    onPick(nearestProblem(at.get()));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (step !== undefined) onPick(active + step);
    else if (event.key === 'Home') onPick(0);
    else if (event.key === 'End') onPick(HERO_PROBLEMS.length - 1);
    else return;
    event.preventDefault();
  };

  return (
    <div className={['lx-hero-ruler', drawn && 'is-drawn', dragging && 'is-dragging'].filter(Boolean).join(' ')}>
      <div className="lx-hero-ruler-ends" aria-hidden="true">
        <span><Arrow direction="right" size={12} /> Easier</span>
        <span>Harder <Arrow direction="right" size={12} /></span>
      </div>
      <div
        ref={trackRef}
        className="lx-hero-track"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        <i className="lx-hero-ticks" aria-hidden="true" />
        {HERO_POSITIONS.map((position, index) => (
          <i
            key={HERO_PROBLEMS[index].id}
            className={index === active ? 'lx-hero-pin is-on' : 'lx-hero-pin'}
            style={{ left: `${position * 100}%` }}
            aria-hidden="true"
          />
        ))}
        <m.div className="lx-hero-marker" style={{ x }}>
          <div
            ref={handleRef}
            className="lx-hero-handle"
            role="slider"
            tabIndex={0}
            aria-label="Difficulty"
            aria-valuemin={1}
            aria-valuemax={HERO_PROBLEMS.length}
            aria-valuenow={active + 1}
            aria-valuetext={`${current.contest} ${current.year}, problem ${current.label}`}
            onKeyDown={onKeyDown}
          >
            <svg width="16" height="10" viewBox="0 0 16 10" fill="none" aria-hidden="true">
              <path d="M5 1 1 5l4 4M11 1l4 4-4 4M1 5h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </m.div>
      </div>
      <ol className="lx-hero-rungs">
        {HERO_FAMILIES.map(({ family }) => {
          const figures = ARCHIVE_FIGURES.families.find(entry => entry.family === family);
          return (
            <li key={family} className={current.family === family ? 'is-on' : undefined}>
              <strong>{family}</strong>
              <span>{figures?.problems ?? ''} problems</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
