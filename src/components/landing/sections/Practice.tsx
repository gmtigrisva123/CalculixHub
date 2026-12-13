/**
 * "What you do here": the four things an account is for, each a card with a
 * small picture of the screen it leads to, drawn in code.
 *
 * The pictures show shapes, not records: no invented names, scores or times.
 * The only words in them are real ones: the papers the archive section prints
 * a problem from, and a hint to the problem in the opening.
 */

import type { CSSProperties, ReactNode } from 'react';
import { ARCHIVE, SPECIMENS } from '../figures';
import { Heading, Icon } from '../ui';

/** A problem with the two things you can ask for when it will not give. */
function PracticeArt() {
  return (
    <div className="lx-art lx-art-practice">
      <div className="lx-art-card">
        <span className="lx-art-tag">Advanced · Number Theory</span>
        <i className="lx-art-bar" style={{ inlineSize: '92%' }} />
        <i className="lx-art-bar" style={{ inlineSize: '78%' }} />
        <i className="lx-art-bar" style={{ inlineSize: '46%' }} />
        <div className="lx-art-pills">
          <span className="lx-art-pill" data-on="">Take a hint</span>
          <span className="lx-art-pill">Full solution</span>
        </div>
      </div>
    </div>
  );
}

/** The four papers the archive section prints a problem from, as a fan of covers. */
function PapersArt() {
  return (
    <div className="lx-art lx-art-papers">
      {SPECIMENS.map((specimen, index) => {
        const [contest, year] = specimen.cite.split(', ');
        return (
          <div key={specimen.paper} className="lx-art-paper" style={{ '--at': index } as CSSProperties}>
            <b>{contest}</b>
            <span className="lx-num">{year}</span>
            <i className="lx-art-bar" style={{ inlineSize: '80%' }} />
            <i className="lx-art-bar" style={{ inlineSize: '62%' }} />
            <i className="lx-art-bar" style={{ inlineSize: '71%' }} />
          </div>
        );
      })}
    </div>
  );
}

/** A clock running down beside a board of places, yours among them. */
function ArenaArt() {
  return (
    <div className="lx-art lx-art-arena">
      <svg className="lx-art-clock" viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="26" className="lx-art-clock-track" />
        <path d="M32 6a26 26 0 1 1-24.7 17.9" className="lx-art-clock-left" />
        <path d="M32 18v14l9 6" className="lx-art-clock-hands" />
      </svg>
      <ol className="lx-art-board" role="list">
        {[86, 74, 68, 52].map((width, index) => (
          <li key={width} data-you={index === 1 ? '' : undefined}>
            <span className="lx-num">{index + 1}</span>
            {index === 1 ? <b>You</b> : <i className="lx-art-bar" style={{ inlineSize: '3.25rem' }} />}
            <i className="lx-art-score" style={{ inlineSize: `${width}%` }} />
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The tutor answering with a question: a first step into the problem in the opening. */
function TutorArt() {
  return (
    <div className="lx-art lx-art-tutor">
      <p className="lx-art-said" data-by="you">I am stuck on <i>x</i> + <i>y</i> + <i>xy</i> = 80.</p>
      <p className="lx-art-said" data-by="tutor">What happens if you add 1 to both sides? Can the left side be factored?</p>
    </div>
  );
}

const CARDS: { title: string; body: string; action: string; href: string; art: ReactNode }[] = [
  { title: 'Practise at your level', body: 'Problems sorted by level and topic, so you can work right where you are. Take a hint when you are stuck, then read the full solution.', action: 'Start practising', href: '/?auth=signup&tab=learn', art: <PracticeArt /> },
  { title: 'Sit a past paper', body: `Any of the ${ARCHIVE.papers}, whole or one problem at a time, with your answers kept.`, action: 'Open the archive', href: '/?auth=signup&tab=archive', art: <PapersArt /> },
  { title: 'Race in the Arena', body: 'Live contests on a clock, against other students, with a leaderboard at the end.', action: 'See the Arena', href: '/?auth=signup&tab=compete', art: <ArenaArt /> },
  { title: 'Ask when you are stuck', body: 'A tutor that answers with a guiding question, and a community one post away.', action: 'Ask the community', href: '/?auth=signup&tab=community', art: <TutorArt /> },
];

export default function Practice() {
  return (
    <section className="lx-section lx-practice" id="practice" aria-labelledby="lx-practice-title">
      <div className="lx-wrap">
        <header className="lx-head">
          <Heading id="lx-practice-title">Four ways to train.</Heading>
          <p className="lx-lede">Everything a contest season needs, in one place, and all of it starts from your level.</p>
        </header>
        <ul className="lx-cards" role="list">
          {CARDS.map(card => (
            <li key={card.title} className="lx-card">
              <div className="lx-card-art" aria-hidden="true">{card.art}</div>
              <h3 className="lx-card-title">{card.title}</h3>
              <p className="lx-card-body">{card.body}</p>
              {/* The link is the short label; its hit area is stretched over the whole card. */}
              <a className="lx-card-link" href={card.href}>
                <span>{card.action}</span>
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
