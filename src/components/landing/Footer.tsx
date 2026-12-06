/**
 * The close: one sentence, the way in, and a single line of small print with
 * the theme switch in it.
 */

import type { ChangeEvent } from 'react';
import { useTheme } from '../../context/ThemeContext';
import type { ThemePreference } from '../../lib/theme';
import { Icon, Mark, Wordmark } from './ui';

const THEMES: [ThemePreference, string][] = [['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']];

export default function Footer({ onSignIn, onRegister }: { onSignIn: () => void; onRegister: () => void }) {
  const { preference, setPreference } = useTheme();
  // The change spreads from the control that was chosen, as it does in the workspace (see lib/theme.ts).
  const choose = (next: ThemePreference) => (event: ChangeEvent<HTMLInputElement>) => {
    const box = (event.currentTarget.closest('label') ?? event.currentTarget).getBoundingClientRect();
    setPreference(next, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  return (
    <footer className="lx-foot">
      <div className="lx-wrap">
        <div className="lx-foot-close">
          <p className="lx-foot-line">Find out where you stand.</p>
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
