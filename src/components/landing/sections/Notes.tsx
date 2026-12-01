/**
 * "Notes for candidates": the questions a visitor asks before signing up,
 * answered in a line or two, set out the way the notes on the front of an exam
 * paper are. Every answer is on the page; nothing has to be opened.
 */

import { PLANS, dollars } from '../../../../shared/plans';
import { Arrow } from '../kit';

const NOTES: [string, string][] = [
  ['What is CalculixHub?', 'A place to practise contest maths: find your level, solve real past problems, and learn from full solutions.'],
  ['Do I need to be an Olympiad student?', 'No. The placement finds a good starting point for you, from AMC up to IMO.'],
  ['Is Free really free?', 'Yes. Placement, practice, every past paper and the Arena are free, with no trial clock and no adverts.'],
  ['What does Pro add, and what does it cost?', `${dollars(PLANS.pro.price.monthly)} a month, or ${dollars(PLANS.pro.price.yearly)} a year. It adds a week-by-week plan up to your contest date, printable progress reports and every share-card design. Anything still being built is marked on the pricing slips.`],
  ['Can I cancel?', 'Any time, from the Plan page. You keep Pro until the period you paid for ends.'],
  ['What if I get stuck?', 'Take a hint first. When you’re ready, read the full solution. You can come back to any problem.'],
  ['How do the AI explanations work?', 'The tutor answers with Google’s Gemini. In Settings, under Live tutor, three steps walk you through getting a free key from your own Google account. Google’s free allowance covers normal practice, and anything beyond it is between you and Google, not us.'],
  ['Can I take my data with me, or delete it?', 'Both. Settings has a download of everything stored about you, and a delete-account button that removes it for good.'],
];

export default function Notes() {
  return (
    <section className="lp-notes" id="notes" aria-labelledby="lp-notes-title">
      <div className="lp-wrap">
        <div className="lp-notes-sheet">
          <header className="lp-notes-head">
            <h2 id="lp-notes-title" className="lp-h2">Notes for candidates.</h2>
            <a className="lp-link lp-link-ink" href="/?auth=signup&tab=community">Ask in the community <Arrow size={14} /></a>
          </header>
          <dl className="lp-notes-list">
            {NOTES.map(([question, answer]) => (
              <div key={question}>
                <dt>{question}</dt>
                <dd>{answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
