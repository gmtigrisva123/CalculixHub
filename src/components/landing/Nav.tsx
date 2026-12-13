/**
 * The navigation: one small pill, detached from the edges of the window,
 * holding the mark, five places on the page and the two ways in. Under 60rem
 * it keeps only the mark and the two ways in, so nothing has to open.
 *
 * The marker, the page's one amber dot, sits under the place being read and
 * glides to the next as the page moves.
 */

import { useEffect, useRef, useState } from 'react';
import { Mark, Wordmark } from './ui';

const PLACES = [
  ['practice', 'What you get'],
  ['how', 'How it works'],
  ['archive', 'Archive'],
  ['plans', 'Plans'],
  ['questions', 'Questions'],
] as const;

export default function Nav({ onSignIn, onRegister }: { onSignIn: () => void; onRegister: () => void }) {
  // Which of the five places is under the middle of the window, if any.
  const [here, setHere] = useState<string | null>(null);
  // Whether the page has moved off its top, so the pill should lift off it.
  const [lifted, setLifted] = useState(false);

  useEffect(() => {
    const onScroll = () => setLifted(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return;
    const inView = new Set<string>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) inView.add(entry.target.id);
        else inView.delete(entry.target.id);
      }
      setHere(PLACES.map(([id]) => id).find(id => inView.has(id)) ?? null);
    }, { rootMargin: '-45% 0px -50% 0px' });
    for (const [id] of PLACES) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  // The marker is one element, moved under the current place. It is set by hand so that it can
  // appear where it is needed, and only glide when it was already showing.
  const places = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const put = (glide: boolean) => {
      const dot = spot.current;
      const link = here ? places.current?.querySelector<HTMLElement>(`[href="#${here}"]`) : null;
      if (!dot) return;
      if (!link) { dot.removeAttribute('data-on'); return; }
      const at = `translateX(${link.offsetLeft + link.offsetWidth / 2}px)`;
      if (glide && dot.hasAttribute('data-on')) dot.style.transform = at;
      else {
        dot.style.transition = 'none';
        dot.style.transform = at;
        void dot.offsetWidth;
        dot.style.transition = '';
      }
      dot.setAttribute('data-on', '');
    };
    put(true);
    // The links change width when the typeface arrives or the window is resized.
    const settle = () => put(false);
    window.addEventListener('resize', settle);
    void document.fonts?.ready.then(settle);
    return () => window.removeEventListener('resize', settle);
  }, [here]);

  return (
    <header className="lx-nav-shell" data-lifted={lifted || undefined}>
      <nav className="lx-nav" aria-label="Primary">
        <a className="lx-brand" href="#top" aria-label="CalculixHub, top of the page">
          <Mark />
          <Wordmark />
        </a>
        <div className="lx-nav-places" ref={places}>
          <ul role="list">
            {PLACES.map(([id, label]) => (
              <li key={id}>
                <a className="lx-nav-link" href={`#${id}`} aria-current={here === id ? 'true' : undefined}>{label}</a>
              </li>
            ))}
          </ul>
          <span className="lx-nav-spot" ref={spot} aria-hidden="true" />
        </div>
        <div className="lx-nav-ways">
          <button type="button" className="lx-nav-link" onClick={onSignIn}>Sign in</button>
          <button type="button" className="lx-btn lx-btn-ink lx-btn-small" onClick={onRegister}>Sign up</button>
        </div>
      </nav>
    </header>
  );
}
