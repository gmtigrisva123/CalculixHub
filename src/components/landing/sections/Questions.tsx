/**
 * The questions a visitor asks before signing up, each answered in a line or
 * two. Plain disclosure elements: they open without script and can be found
 * with the browser's own search.
 */

import { PLANS, dollars } from '../../../../shared/plans';
import { PLACEMENT } from '../figures';
import { Heading } from '../ui';

const QUESTIONS: [string, string][] = [
  ['What is CalculixHub?', 'A place to train for maths contests. It finds your level, gives you real past problems to work on, and walks you through full solutions.'],
  ['Who is it for?', 'Anyone training for a maths contest. You do not need to be an olympiad student: the placement finds a starting point anywhere from AMC level up to the IMO, and practice begins there.'],
  ['How long is the placement?', `Usually about ${PLACEMENT.usual} problems, and never fewer than ${PLACEMENT.fewest}. It stops as soon as it has seen enough. If you do not know an answer, say so: a lucky guess would put you on a harder path than you need.`],
  ['How accurate is my level?', 'Treat it as a good place to start, not a verdict. Our difficulty ratings are still our own estimates, and you can practise above or below your level whenever you like.'],
  ['Is Free really free?', 'Yes. Placement, practice, every paper in the archive and the Arena are free, with no trial clock and no adverts.'],
  ['What does Pro add?', `${dollars(PLANS.pro.price.monthly)} a month, or ${dollars(PLANS.pro.price.yearly)} a year. It adds a week-by-week plan up to your contest date, printable progress reports and every share-card design. Anything still being built is marked as such in the plans above.`],
  ['What if I get stuck?', 'Take a hint first. When you are ready, read the full solution. You can come back to any problem.'],
  ['How does the tutor work?', 'It runs on Google’s Gemini. In Settings, under Live tutor, three steps connect it to your own Google account with a free key. Google’s free allowance covers normal practice, and anything beyond it is between you and Google.'],
  ['Can I leave with my data?', 'Cancel any time from the Plan page; you keep Pro until the period you paid for ends. Settings has a download of everything stored about you, and a delete-account button that removes it for good.'],
];

export default function Questions() {
  return (
    <section className="lx-section lx-questions" id="questions" aria-labelledby="lx-questions-title">
      <div className="lx-wrap lx-questions-grid">
        <header className="lx-head">
          <Heading id="lx-questions-title">Before you sign up.</Heading>
          <p className="lx-lede">
            Something else? <a className="lx-link" href="/?auth=signup&tab=community">Ask in the community</a>
          </p>
        </header>
        <div className="lx-faq">
          {QUESTIONS.map(([question, answer], at) => (
            <details key={question} className="lx-faq-item" name="lx-faq" open={at === 0}>
              <summary>
                <span>{question}</span>
                <i className="lx-faq-sign" aria-hidden="true" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
