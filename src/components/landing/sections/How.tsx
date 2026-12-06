/**
 * "How it works": the whole product in three steps, in the words a student
 * would use. The demo above shows the first two happening; this says them.
 *
 * Each claim is checked against the engine by a test (figures.test.ts): how
 * many answers a placement usually takes, the fewest it can take, and that the
 * next problem does tend to get harder after a right answer.
 */

import { PLACEMENT } from '../figures';

const STEPS: [string, string][] = [
  ['Answer a few problems', 'Real contest problems, one at a time. Get one right and the next is usually harder; miss one and it eases off.'],
  ['Get your level', `It stops as soon as it has seen enough, usually after about ${PLACEMENT.usual} answers, and puts you on one of ${PLACEMENT.levels} paths, from Foundation to Olympiad.`],
  ['Practise from there', 'Work on problems at your level, with a hint when you are stuck and the full solution after. Your mastery of each topic is tracked as you go.'],
];

export default function How() {
  return (
    <section className="lx-section lx-how" id="how" aria-labelledby="lx-how-title">
      <div className="lx-wrap lx-how-grid">
        <header className="lx-head">
          <h2 id="lx-how-title" className="lx-h2">How it works.</h2>
          <p className="lx-lede">You answer contest problems. CalculixHub works out where you stand and what to practise next.</p>
        </header>
        <ol className="lx-steps" role="list">
          {STEPS.map(([title, body], at) => (
            <li key={title} className="lx-step">
              <span className="lx-step-n lx-num" aria-hidden="true">{at + 1}</span>
              <h3 className="lx-step-title">{title}</h3>
              <p className="lx-step-body">{body}</p>
            </li>
          ))}
        </ol>
        <p className="lx-candour">Your level is a place to start, not a verdict. Problems at every level stay open to you.</p>
      </div>
    </section>
  );
}
