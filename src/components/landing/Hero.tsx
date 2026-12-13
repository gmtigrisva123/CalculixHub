/**
 * The opening: what CalculixHub is, in one sentence, the way in, and beside
 * them the product at a glance: a real contest problem and the four levels.
 */

import { ARCHIVE } from './figures';
import Glimpse from './Glimpse';
import { Icon } from './ui';

export default function Hero({ onRegister }: { onRegister: () => void }) {
  return (
    <section className="lx-hero" aria-labelledby="lx-hero-title">
      <div className="lx-wrap lx-hero-grid">
        <div className="lx-hero-copy">
          <p className="lx-eyebrow">Maths contest training, from AMC to the IMO</p>
          {/* Three lines that rise one after the other; then the rule under "your level" draws itself and the marker rides it to its end. */}
          <h1 id="lx-hero-title" className="lx-display lx-hero-title">
            <span className="lx-line">Practise contest maths</span>{' '}
            <span className="lx-line">
              at exactly{' '}
              <span className="lx-under">
                your level
                <span className="lx-under-rule" aria-hidden="true" />
                <span className="lx-under-carrier" aria-hidden="true"><span className="lx-under-dot" /></span>
              </span>
              <span className="lx-sr">.</span>
            </span>
          </h1>
          <p className="lx-lede">
            CalculixHub is a practice app for maths competitions. Answer a few problems and it finds your level,
            then gives you the right ones to work on next, from {ARCHIVE.papers} real past papers.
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
        <Glimpse />
      </div>
    </section>
  );
}
