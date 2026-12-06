/**
 * The opening: one sentence, one way in, and the placement itself, working.
 */

import { ARCHIVE } from './figures';
import Stage from './stage/Stage';
import { Icon } from './ui';

export default function Hero({ onRegister }: { onRegister: () => void }) {
  return (
    <section className="lx-hero" aria-labelledby="lx-hero-title">
      <div className="lx-wrap">
        <div className="lx-hero-head">
          <h1 id="lx-hero-title" className="lx-display">Train at the edge of your ability.</h1>
          <div className="lx-hero-side">
            <p className="lx-lede">
              Answer a few contest problems and CalculixHub finds your level. Then practise from there,
              with {ARCHIVE.papers} real past papers from AMC 12 to the IMO.
            </p>
            <div className="lx-hero-ways">
              <button type="button" className="lx-btn lx-btn-ink" onClick={onRegister}>
                <span>Find your level</span>
                <span className="lx-btn-tip"><Icon name="arrow" /></span>
              </button>
              <a className="lx-link" href="#how">See how it works</a>
            </div>
            <p className="lx-fine">Free to use. No card, no trial clock.</p>
          </div>
        </div>
        <Stage onRegister={onRegister} />
      </div>
    </section>
  );
}
