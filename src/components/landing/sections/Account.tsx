/**
 * "What an account is for": the four things signing up gets you, said plainly,
 * beside the clock from the desk. A list, not a grid of cards: each line is a
 * link to the place it describes.
 */

import { Plate } from '../desk/Film';
import { Arrow } from '../kit';

const USES: { title: string; body: string; action: string; href?: string }[] = [
  { title: 'It finds your level.', body: 'A short quiz that adapts to every answer, then a starting point that fits.', action: 'Find my level' },
  { title: 'It keeps a hint between you and the answer.', body: 'Try a problem, take a hint when you are stuck, then read the full solution.', action: 'Start practising', href: '/?auth=signup&tab=learn' },
  { title: 'It runs contests against the clock.', body: 'Live contests in the Arena, on a timer, with other students.', action: 'See the Arena', href: '/?auth=signup&tab=compete' },
  { title: 'It asks a question back.', body: 'The tutor answers a stuck student with a guiding question, and the community is a post away.', action: 'Ask in the community', href: '/?auth=signup&tab=community' },
];

export default function Account({ onRegister }: { onRegister: () => void }) {
  return (
    <section className="lp-account" id="account" aria-labelledby="lp-account-title">
      <div className="lp-wrap lp-account-grid">
        <div className="lp-account-copy">
          <h2 id="lp-account-title" className="lp-h2">What an account is for.</h2>
          <ul className="lp-uses">
            {USES.map(use => {
              const inner = (
                <>
                  <span className="lp-use-title">{use.title}</span>
                  <span className="lp-use-body">{use.body}</span>
                  <span className="lp-use-action">{use.action} <Arrow size={14} /></span>
                </>
              );
              return (
                <li key={use.title}>
                  {use.href ? <a className="lp-use" href={use.href}>{inner}</a> : <button type="button" className="lp-use" onClick={onRegister}>{inner}</button>}
                </li>
              );
            })}
          </ul>
          <p className="lp-account-note">Scratch paper beside every problem, and a countdown to the day of your contest, come with all of it.</p>
        </div>
        <figure className="lp-account-plate">
          <Plate shot="clock" alt="The alarm clock on the desk, stopped at a quarter to ten." sizes="(min-width: 60rem) 38vw, 92vw" />
          <figcaption>The clock on the desk stopped at 9:45, as its problem says. The Arena’s keeps running.</figcaption>
        </figure>
      </div>
    </section>
  );
}
