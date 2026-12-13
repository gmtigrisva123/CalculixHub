import { useEffect } from 'react';
import { PAPER_CHROME, setChromeColors } from '../../lib/theme';
import Nav from './Nav';
import Hero from './Hero';
import Contests from './sections/Contests';
import How from './sections/How';
import Archive from './sections/Archive';
import Practice from './sections/Practice';
import Plans from './sections/Plans';
import Questions from './sections/Questions';
import Footer from './Footer';
import '../../styles/landing.css';

interface LandingPageProps {
  onSignIn: () => void;
  onRegister: () => void;
}

/**
 * The public front page.
 *
 * It is built as a workbench rather than a brochure: where a marketing page
 * would show a screenshot, this one runs the thing. It opens by saying what
 * the product is, beside a real problem to answer; then the four contests,
 * the four things an account is for, each with a picture, and how it works,
 * where the demo is the real placement, replaying one made-up student and
 * then handing the controls to the visitor; the archive prints four of its
 * own problems. It is written for a student, not for a statistician: four levels,
 * plain sentences, and none of the engine's notation. Every figure is checked
 * against its source by a test (figures.test.ts), and there are no pictures to
 * download: everything on the page is drawn in code, in whichever theme the
 * visitor uses.
 */
export default function LandingPage({ onSignIn, onRegister }: LandingPageProps) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('lx-root');
    // The browser's own chrome takes the page's paper rather than the workspace's desk.
    const restore = setChromeColors(PAPER_CHROME);
    // A link straight to a section (/#plans): the browser looked for it before the page existed.
    const target = window.location.hash.length > 1 ? document.getElementById(window.location.hash.slice(1)) : null;
    target?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
    return () => { root.classList.remove('lx-root'); restore(); };
  }, []);

  return (
    <div className="lx" id="top">
      <a className="lx-skip" href="#main">Skip to the page</a>
      <Nav onSignIn={onSignIn} onRegister={onRegister} />
      <main id="main" tabIndex={-1}>
        <Hero onRegister={onRegister} />
        <Contests />
        <Practice />
        <How onRegister={onRegister} />
        <Archive />
        <Plans onRegister={onRegister} />
        <Questions />
      </main>
      <Footer onSignIn={onSignIn} onRegister={onRegister} />
    </div>
  );
}
