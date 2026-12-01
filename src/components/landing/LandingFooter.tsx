/**
 * The foot of the page: what the thing is, and a colophon that says how the
 * pictures were made, because they are not photographs and should not pass for
 * them.
 */

import { BrandMark } from './kit';

export default function LandingFooter({ onSignIn, onGo }: { onSignIn: () => void; onGo: (hash: string) => void }) {
  return (
    <footer className="lp-foot">
      <div className="lp-wrap lp-foot-grid">
        <div className="lp-foot-brand">
          <span className="lp-brand"><BrandMark /><span className="lp-brand-word">calculix<span>hub</span></span></span>
          <p>Competition mathematics practice, AMC to IMO.</p>
        </div>
        <div className="lp-colophon">
          <h2>Colophon</h2>
          <p>
            The desk is not a photograph. It was built at real size and lit with one lamp and one window, and each picture is a path-traced render of it. Every
            object on it is in a problem in the archive, and is made to that problem’s figures. The wood, linen, plaster and paper are scans from Poly Haven and
            ambientCG; so are the clock, the rooks and the pencils. The headings are set in Latin Modern, the face contest papers are printed in.
          </p>
        </div>
        <nav className="lp-foot-links" aria-label="More">
          <a href="/?preview=ios">iPhone preview</a>
          <a href="/?preview=mac">MacBook preview</a>
          <button type="button" onClick={onSignIn}>Sign in</button>
          <button type="button" onClick={() => onGo('#top')}>Back to the top</button>
        </nav>
      </div>
    </footer>
  );
}
