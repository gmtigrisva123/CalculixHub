/**
 * "A level is only where you start": the four things an account is for, each
 * a row that leads to the place it describes.
 */

import { ARCHIVE } from '../figures';
import { Heading, Icon } from '../ui';

const ROWS: { title: string; body: string; action: string; href: string }[] = [
  { title: 'Practise at your level', body: 'Problems sorted by level and topic, so you can work right where you are. Take a hint when you are stuck, then read the full solution.', action: 'Start practising', href: '/?auth=signup&tab=learn' },
  { title: 'Sit a past paper', body: `Any of the ${ARCHIVE.papers}, whole or one problem at a time, with your answers kept.`, action: 'Open the archive', href: '/?auth=signup&tab=archive' },
  { title: 'Race in the Arena', body: 'Live contests on a clock, against other students, with a leaderboard at the end.', action: 'See the Arena', href: '/?auth=signup&tab=compete' },
  { title: 'Ask when you are stuck', body: 'A tutor that answers with a guiding question, and a community one post away.', action: 'Ask the community', href: '/?auth=signup&tab=community' },
];

export default function Practice() {
  return (
    <section className="lx-section lx-practice" id="practice" aria-labelledby="lx-practice-title">
      <div className="lx-wrap">
        <header className="lx-head">
          <Heading id="lx-practice-title">A level is only where you start.</Heading>
          <p className="lx-lede">This is what you do with it.</p>
        </header>
        <ul className="lx-rows" role="list">
          {ROWS.map(row => (
            <li key={row.title} className="lx-row">
              <h3 className="lx-row-title">{row.title}</h3>
              <p className="lx-row-body">{row.body}</p>
              {/* The link is the short label; its hit area is stretched over the whole row. */}
              <a className="lx-row-link" href={row.href}>
                <span>{row.action}</span>
                <span className="lx-btn-tip"><Icon name="arrow" /></span>
              </a>
            </li>
          ))}
        </ul>
        <p className="lx-fine">Scratch paper on every screen and a countdown to your contest date come with all of it.</p>
      </div>
    </section>
  );
}
