/**
 * The landing page's navigation: the mark in one corner, the way in at the
 * other, and a contents page behind a button.
 *
 * It keeps out of the photographs. There is no bar: the mark and the two
 * actions float over whatever is under them, on a shade that appears once the
 * page has moved. Going down the page it steps out of the way; any move back
 * up brings it straight back (never while it holds focus or the contents are
 * open). The contents are a full-screen sheet listing the page's sections, the
 * way the front of an exam paper lists what is inside.
 */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m, useMotionValueEvent, useScroll } from 'motion/react';
import { ARCHIVE_FIGURES } from './archiveFigures';
import { ENGINE_RUN } from './engineRun';
import { Arrow, BrandMark, GLIDE } from './kit';
import { setScrollLocked } from './smoothScroll';

/** The page's sections, each with the one fact that says what is in it. */
export const CONTENTS = [
  { id: 'try', label: 'Pick one up', note: 'Six problems from the desk' },
  { id: 'hands', label: 'Move the circle', note: 'AMC 12A 2015 · 11' },
  { id: 'level', label: 'Your level', note: `Found in ${ENGINE_RUN.steps.length - 1} answers` },
  { id: 'archive', label: 'Past papers', note: `${ARCHIVE_FIGURES.papers} of them, ${ARCHIVE_FIGURES.firstYear} to ${ARCHIVE_FIGURES.lastYear}` },
  { id: 'account', label: 'What an account is for', note: 'Four things' },
  { id: 'plans', label: 'Pricing', note: 'Free, Pro, Team' },
  { id: 'notes', label: 'Notes for candidates', note: 'Eight answers' },
] as const;

interface LandingNavProps {
  onSignIn: () => void;
  onRegister: () => void;
  onGo: (hash: string) => void;
}

export default function LandingNav({ onSignIn, onRegister, onGo }: LandingNavProps) {
  const [hidden, setHidden] = useState(false);
  const [moved, setMoved] = useState(false);
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, 'change', y => {
    const delta = y - (scrollY.getPrevious() ?? y);
    setMoved(y > 24);
    const holding = header.current?.contains(document.activeElement);
    if (y < 160 || holding) setHidden(false);
    else if (delta > 4) setHidden(true);
    else if (delta < -4) setHidden(false);
  });

  const close = () => { setOpen(false); toggle.current?.focus(); };

  useEffect(() => {
    setScrollLocked(open);
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); setScrollLocked(false); };
  }, [open]);

  const go = (id: string) => {
    // Release the page first: a locked page cannot be scrolled.
    setOpen(false);
    setScrollLocked(false);
    onGo(`#${id}`);
  };

  return (
    <>
      <header ref={header} className="lp-nav" data-moved={moved || undefined} data-hidden={(hidden && !open) || undefined}>
        <a className="lp-brand" href="/?home=1" aria-label="CalculixHub, back to the top" onClick={event => { event.preventDefault(); setOpen(false); onGo('#top'); }}>
          <BrandMark />
          <span className="lp-brand-word">calculix<span>hub</span></span>
        </a>
        <div className="lp-nav-actions">
          <button type="button" className="lp-nav-link" onClick={onSignIn}>Sign in</button>
          <button type="button" className="lp-btn lp-btn-paper lp-btn-small" onClick={onRegister}>Start free</button>
          <button ref={toggle} type="button" className="lp-nav-link lp-nav-contents" aria-expanded={open} aria-controls="lp-contents" onClick={() => setOpen(value => !value)}>
            {open ? 'Close' : 'Contents'}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && <Contents onGo={go} onClose={close} onSignIn={() => { setOpen(false); onSignIn(); }} onRegister={() => { setOpen(false); onRegister(); }} />}
      </AnimatePresence>
    </>
  );
}

interface ContentsProps {
  onGo: (id: string) => void;
  onClose: () => void;
  onSignIn: () => void;
  onRegister: () => void;
}

/** The contents sheet. A dialog: focus moves in, stays in, and goes back to the button that opened it. */
function Contents({ onGo, onClose, onSignIn, onRegister }: ContentsProps) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = panel.current;
    node?.querySelector<HTMLElement>('a, button')?.focus();
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !node) return;
      const focusable = Array.from(node.querySelectorAll<HTMLElement>('a, button'));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', trap);
    return () => window.removeEventListener('keydown', trap);
  }, []);

  return (
    <m.div
      ref={panel}
      id="lp-contents"
      className="lp-contents"
      role="dialog"
      aria-modal="true"
      aria-label="Contents"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.32, ease: GLIDE } }}
      exit={{ opacity: 0, transition: { duration: 0.22, ease: [0.7, 0, 0.84, 0] } }}
      data-lenis-prevent
    >
      <div className="lp-contents-inner">
        <button type="button" className="lp-nav-link lp-contents-close" onClick={onClose}>Close</button>
        <ol className="lp-contents-list">
          {CONTENTS.map(entry => (
            <li key={entry.id}>
              <a href={`#${entry.id}`} onClick={event => { event.preventDefault(); onGo(entry.id); }}>
                <span className="lp-contents-label">{entry.label}</span>
                <span className="lp-cite">{entry.note}</span>
              </a>
            </li>
          ))}
        </ol>
        <div className="lp-row">
          <button type="button" className="lp-btn lp-btn-paper" onClick={onRegister}>
            <span>Start free</span>
            <Arrow />
          </button>
          <button type="button" className="lp-link" onClick={onSignIn}>I already have an account</button>
        </div>
      </div>
    </m.div>
  );
}
