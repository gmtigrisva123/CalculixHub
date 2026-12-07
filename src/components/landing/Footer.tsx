/**
 * The close: one sentence, the way in, and a single line of small print with
 * the theme switch in it.
 */

import { useRef, type ChangeEvent } from 'react';
import { useTheme } from '../../context/ThemeContext';
import type { ThemePreference } from '../../lib/theme';
import { Icon, Mark, Wordmark, useArrival, useOnScreen } from './ui';

const THEMES: [ThemePreference, string][] = [['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']];

export default function Footer({ onSignIn, onRegister }: { onSignIn: () => void; onRegister: () => void }) {
  const { preference, setPreference } = useTheme();
  // The change spreads from the control that was chosen, as it does in the workspace (see lib/theme.ts).
  const choose = (next: ThemePreference) => (event: ChangeEvent<HTMLInputElement>) => {
    const box = (event.currentTarget.closest('label') ?? event.currentTarget).getBoundingClientRect();
    setPreference(next, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  // The rule under "stand" draws itself when the line is first read, and the marker riding it comes to rest where the full stop goes.
  const line = useRef<HTMLParagraphElement>(null);
  const seen = useOnScreen(line, { margin: '-18% 0px', once: true });
  const slab = useRef<HTMLDivElement>(null);
  const arrived = useArrival(slab);

  return (
    <footer className="lx-foot">
      <div className="lx-wrap">
        <div className="lx-foot-close lx-slab" ref={slab} data-seen={arrived}>
          <p className="lx-foot-line" ref={line} data-seen={seen || undefined}>
            Find out where you{' '}
            <span className="lx-under">
              stand
              <span className="lx-under-rule" aria-hidden="true" />
              <span className="lx-under-carrier" aria-hidden="true"><span className="lx-under-dot" /></span>
            </span>
            <span className="lx-sr">.</span>
          </p>
          <div className="lx-foot-ways">
            <button type="button" className="lx-btn lx-btn-ink" onClick={onRegister}>
              <span>Find your level</span>
              <span className="lx-btn-tip"><Icon name="arrow" /></span>
            </button>
            <button type="button" className="lx-link" onClick={onSignIn}>I already have an account</button>
          </div>
        </div>
        <div className="lx-foot-meta">
          <a className="lx-brand" href="#top" aria-label="CalculixHub, top of the page">
            <Mark />
            <Wordmark />
          </a>
          <p className="lx-foot-note">© {new Date().getFullYear()} CalculixHub. Contest maths, from AMC to the IMO.</p>
          <fieldset className="lx-theme">
            <legend className="lx-sr">Theme</legend>
            {THEMES.map(([value, label]) => (
              <label key={value} className="lx-theme-option">
                <input type="radio" name="lx-theme" value={value} checked={preference === value} onChange={choose(value)} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        </div>
      </div>
    </footer>
  );
}
