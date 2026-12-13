/**
 * The picture beside the headline: the product, in one glance.
 *
 * A real problem from the archive (the same AMC 12 specimen the archive
 * section prints, so it is not in the placement bank) that the visitor can
 * answer, and beside it the four levels with the marker that every answer
 * moves. It says what the product is before a word of the page is read:
 * contest problems, and a level that follows how you do.
 *
 * The marker's moves here are a picture of the idea, not a reading from the
 * engine, so no level is named and no figure is printed. The demo further
 * down the page is the engine itself.
 */

import { useState } from 'react';
import { LEVELS } from './engine/belief';
import { SPECIMENS } from './figures';
import { Icon } from './ui';

const PROBLEM = SPECIMENS[0];
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
/** Where the marker stands on the ladder, from its foot: before an answer, after a right one, after a wrong one. */
const START_AT = 0.42;
const UP_AT = 0.6;
const DOWN_AT = 0.26;

export default function Glimpse() {
  const [chosen, setChosen] = useState<number | null>(null);
  const answered = chosen !== null;
  const right = chosen === PROBLEM.answerIndex;
  const at = !answered ? START_AT : right ? UP_AT : DOWN_AT;

  return (
    <div className="lx-glimpse">
      <div className="lx-glimpse-sheet">
        <p className="lx-glimpse-cite">
          <span>{PROBLEM.cite}</span>
          <span className="lx-glimpse-kind">Multiple choice</span>
        </p>
        {/* The specimen's own words, set by hand so the typesetter is not needed above the fold. */}
        <p className="lx-glimpse-prompt">
          Integers <i>x</i> and <i>y</i> with <i>x</i> &gt; <i>y</i> &gt; 0 satisfy <i>x</i> + <i>y</i> + <i>xy</i> = 80. What is <i>x</i>?
        </p>
        <ul className="lx-glimpse-options" role="list">
          {(PROBLEM.options ?? []).map((option, index) => {
            const went = !answered ? undefined : index === PROBLEM.answerIndex ? 'right' : index === chosen ? 'wrong' : undefined;
            return (
              <li key={option}>
                <button
                  type="button"
                  className="lx-glimpse-option"
                  data-went={went}
                  aria-pressed={chosen === index}
                  onClick={() => setChosen(index)}
                >
                  <span className="lx-glimpse-letter" aria-hidden="true">{LETTERS[index]}</span>
                  <span className="lx-glimpse-value lx-num">{option.replace(/\$/g, '')}</span>
                  {went && <span className="lx-glimpse-verdict"><Icon name={went === 'right' ? 'check' : 'cross'} size={14} /></span>}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="lx-glimpse-say" role="status" data-went={!answered ? undefined : right ? 'right' : 'wrong'}>
          {!answered
            ? 'Try it. Pick an answer.'
            : right
              ? 'Right. The next problem would be a little harder.'
              : `Not this one: it is ${PROBLEM.options?.[PROBLEM.answerIndex ?? 0].replace(/\$/g, '')}. The next problem would ease off.`}
        </p>
      </div>

      <div className="lx-glimpse-level" aria-hidden="true">
        <p className="lx-glimpse-level-head">Your level</p>
        <div className="lx-glimpse-ladder">
          <ol role="list">
            {LEVELS.map(level => (
              <li key={level.tier}>
                <b>{level.tier}</b>
                <span>{level.contests}</span>
              </li>
            ))}
          </ol>
          <span className="lx-glimpse-rail">
            <span className="lx-glimpse-carrier" style={{ transform: `translateY(${(1 - at) * 100}%)` }}><i /></span>
          </span>
        </div>
        <p className="lx-glimpse-level-foot">Every answer moves the marker.</p>
      </div>
    </div>
  );
}
