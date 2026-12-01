import { startTransition, useCallback, useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import LandingNav from './LandingNav';
import Hero from './sections/Hero';
import LandingFooter from './LandingFooter';
import { PencilFilter } from './kit';
import { afterChapters, onChapterDemand, whenChapters } from './chapters';
import { scrollToTarget, useSmoothScroll } from './smoothScroll';
import type { DeskObjectId } from './desk/objects';
import { whenIdle } from '../../lib/lazy';
import '../../styles/landing.css';

type Chapters = typeof import('./LandingChapters');

/*
 * Asked for as soon as this file runs, so the download overlaps the first
 * picture's arrival. Having the code is not the same as mounting it: that
 * waits for the opening to settle (see chapters.ts).
 */
const chaptersCode: Promise<Chapters | null> = import('./LandingChapters').catch(() => null);

// The headline's face, asked for now rather than when the headline is first laid out.
if (typeof document !== 'undefined') void document.fonts?.load("400 1em 'LM Roman 17'").catch(() => undefined);

/** How long the opening is given before the sections are mounted under it, in ms. */
const AFTER_OPENING = 1400;

interface LandingPageProps {
  liveStats?: { registeredUsers: number; testsCompleted: number; problemsSolved: number };
  onSignIn: () => void;
  onRegister: () => void;
}

/**
 * The public front page.
 *
 * It is one desk, at night, and it makes one claim: everything on the desk is
 * a problem. Every object in the pictures is named in a real problem in the
 * archive and built to that problem's figures (desk/objects.ts); the page
 * crosses the desk to the sheet under the lamp, lets the reader pick six of
 * the objects up and try their problems, draws on the paper in pencil, and
 * ends on the same desk the next morning. The pictures are path-traced
 * renders of a scene built at real size (scripts/studio, docs/landing-studio.md).
 */
export default function LandingPage({ onSignIn, onRegister }: LandingPageProps) {
  const reduce = Boolean(useReducedMotion());
  const [chapters, setChapters] = useState<Chapters | null>(null);
  // Which of the six objects "Pick one up" has open. The lamp, because the opening ends on its sheet.
  const [active, setActive] = useState<DeskObjectId>('lamp');
  useSmoothScroll(!reduce);

  // The room is dark behind the page too: an over-scrolled phone must not show paper above the night.
  useEffect(() => {
    document.documentElement.classList.add('lp-root');
    return () => document.documentElement.classList.remove('lp-root');
  }, []);

  useEffect(() => {
    let live = true;
    let asked = false;
    let cancelIdle = () => {};
    const begin = () => {
      if (asked) return;
      asked = true;
      void chaptersCode.then(code => { if (live && code) startTransition(() => setChapters(code)); });
    };
    onChapterDemand(begin);
    // A link straight to a section (/#plans), or a reader who asked for no motion and so has no opening to protect.
    if (window.location.hash.length > 1 || reduce) begin();
    const timer = window.setTimeout(() => { cancelIdle = whenIdle(begin, 600); }, AFTER_OPENING);
    // Any sign of leaving the first screen starts the sections without waiting for the timer.
    const intents = ['wheel', 'touchstart', 'keydown'] as const;
    for (const type of intents) window.addEventListener(type, begin, { passive: true, once: true });
    void afterChapters().then(() => {
      if (!live) return;
      const target = window.location.hash.length > 1 ? document.getElementById(window.location.hash.slice(1)) : null;
      if (target) requestAnimationFrame(() => scrollToTarget(target, { immediate: true }));
    });
    return () => {
      live = false;
      window.clearTimeout(timer);
      cancelIdle();
      for (const type of intents) window.removeEventListener(type, begin);
      onChapterDemand(null);
    };
  }, [reduce]);

  /** Travels to a section, asking for the sections first if they are not in the document yet. */
  const go = useCallback((hash: string) => {
    const id = hash.replace('#', '');
    if (id === 'top') { scrollToTarget(0); return; }
    void whenChapters().then(() => requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (target) scrollToTarget(target);
    }));
  }, []);

  const pick = useCallback((id: DeskObjectId) => { setActive(id); go('#try'); }, [go]);

  const Rest = chapters?.default;

  return (
    <div className="lp">
      <PencilFilter />
      <a className="lp-skip" href="#try" onClick={event => { event.preventDefault(); go('#try'); }}>Skip to the problems</a>
      <LandingNav onSignIn={onSignIn} onRegister={onRegister} onGo={go} />
      <main>
        <Hero onRegister={onRegister} onPick={pick} onGo={go} />
        {/* Until the sections are in, a stretch of the dark keeps the foot of the page out of reach. */}
        {Rest ? <Rest active={active} onChoose={setActive} onRegister={onRegister} onSignIn={onSignIn} /> : <div className="lp-hold" aria-hidden="true" />}
      </main>
      <LandingFooter onSignIn={onSignIn} onGo={go} />
    </div>
  );
}
