/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Where the learner stands: the four levels the placement sorts into, with the
 * amber marker on theirs. It is the ladder the front page demonstrates and the
 * placement test moves a marker along, now holding still on a saved level.
 *
 * Presentation only: it is handed the level and says it. Before a learner is
 * placed there is no marker, and the ladder says so rather than guessing one.
 */

import { LEVELS } from '../landing/engine/belief';

interface LevelLadderProps {
  /** The saved level, absent until the placement has been taken. */
  level?: string;
}

/* The foot of the ladder first: the list reads upward, and CSS stands it up. */
const RUNGS = [...LEVELS].reverse();

export default function LevelLadder({ level }: LevelLadderProps) {
  const mine = RUNGS.find((rung) => rung.tier === level);

  return (
    <div className="dh-level" data-placed={mine ? '' : undefined}>
      <h3 className="dh-level-title">Your level</h3>
      <p className="dh-level-read">
        {mine ? (
          <>
            <strong>{mine.tier}</strong>
            <span>{mine.contests}</span>
          </>
        ) : (
          <>
            <strong>Not placed yet</strong>
            <span>The placement puts your marker here</span>
          </>
        )}
      </p>
      <ol className="dh-rungs" aria-label="The four levels, lowest first">
        {RUNGS.map((rung) => {
          const on = rung === mine;
          return (
            <li key={rung.tier} className="dh-rung" data-on={on ? '' : undefined} aria-current={on ? 'true' : undefined}>
              <span className="dh-rung-stop" aria-hidden="true">{on && <i className="dh-rung-dot" />}</span>
              <span className="dh-rung-name">{rung.tier}</span>
              <span className="dh-rung-what">{rung.contests}</span>
            </li>
          );
        })}
      </ol>
      <p className="dh-level-ends" aria-hidden="true">
        <span>{RUNGS[0].tier}</span>
        <span>{RUNGS[RUNGS.length - 1].tier}</span>
      </p>
    </div>
  );
}
