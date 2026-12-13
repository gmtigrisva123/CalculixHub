/**
 * "How it works": the whole product in three steps, in the words a student
 * would use. This says them; the demo under them shows the first two happening.
 *
 * Each claim is checked against the engine by a test (figures.test.ts): how
 * many answers a placement usually takes, the fewest it can take, and that the
 * next problem does tend to get harder after a right answer.
 */

import { useEffect, useRef } from 'react';
import { PLACEMENT } from '../figures';
import Stage from '../stage/Stage';
import { Heading, useMidline } from '../ui';

const STEPS: [string, string][] = [
  ['Answer a few problems', 'Real contest problems, one at a time. Get one right and the next is usually harder; miss one and it eases off.'],
  ['Get your level', `It stops as soon as it has seen enough, usually after about ${PLACEMENT.usual} answers, and puts you on one of ${PLACEMENT.levels} paths, from Foundation to Olympiad.`],
  ['Practise from there', 'Work on problems at your level, with a hint when you are stuck and the full solution after. Your mastery of each topic is tracked as you go.'],
];

export default function How({ onRegister }: { onRegister: () => void }) {
  // The marker stands behind the number of the step that is across the middle of the window.
  const list = useRef<HTMLOListElement>(null);
  const disc = useRef<HTMLSpanElement>(null);
  const at = useMidline(list, '.lx-step');
  useEffect(() => {
    const put = () => {
      const number = list.current?.querySelectorAll<HTMLElement>('.lx-step-n')[at];
      if (!disc.current || !list.current) return;
      if (!number) { disc.current.removeAttribute('data-on'); return; }
      const from = list.current.getBoundingClientRect();
      const box = number.getBoundingClientRect();
      disc.current.style.transform = `translate(${box.left - from.left + box.width / 2}px, ${box.top - from.top + box.height / 2}px)`;
      disc.current.setAttribute('data-on', '');
    };
    put();
    window.addEventListener('resize', put);
    void document.fonts?.ready.then(put);
    return () => window.removeEventListener('resize', put);
  }, [at]);

  return (
    <section className="lx-section lx-how" id="how" aria-labelledby="lx-how-title">
      <div className="lx-wrap lx-how-grid">
        <header className="lx-head">
          <Heading id="lx-how-title">How it works.</Heading>
          <p className="lx-lede">You answer contest problems. CalculixHub works out where you stand and what to practise next.</p>
        </header>
        <ol className="lx-steps" role="list" ref={list}>
          <li className="lx-step-disc" role="presentation" aria-hidden="true"><span ref={disc} /></li>
          {STEPS.map(([title, body], index) => (
            <li key={title} className="lx-step" data-on={index === at || undefined}>
              <span className="lx-step-n lx-num" aria-hidden="true">{index + 1}</span>
              <h3 className="lx-step-title">{title}</h3>
              <p className="lx-step-body">{body}</p>
            </li>
          ))}
        </ol>
        <p className="lx-candour">Your level is a place to start, not a verdict. Problems at every level stay open to you.</p>
      </div>
      {/* The first two steps, happening: the real placement on a made-up student, then on the visitor. */}
      <div className="lx-wrap lx-how-demo">
        <Stage onRegister={onRegister} />
      </div>
    </section>
  );
}
