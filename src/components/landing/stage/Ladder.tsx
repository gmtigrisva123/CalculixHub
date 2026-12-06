/**
 * The four levels as a ladder, with a marker where the placement currently
 * puts the learner and a glow as tall as its doubt. A right answer sends the
 * marker up, a wrong one down, and the glow shrinks as the answers add up.
 *
 * The marker, the glow and the highlight are single elements moved by
 * transforms, so the browser animates them itself and nothing is re-laid out.
 */

import { LEVELS, height, type Reading } from '../engine/belief';

export default function Ladder({ reading }: { reading: Reading }) {
  // Before the first answer the marker waits in the middle and no level is named.
  const known = reading.answered > 0;
  const at = height(reading.theta);
  const low = height(reading.theta - reading.sem);
  const high = height(reading.theta + reading.sem);
  const rung = LEVELS.findIndex(level => level.tier === reading.tier);

  return (
    <div className="lx-ladder">
      <span className="lx-ladder-on" aria-hidden="true" data-known={known || undefined} style={{ transform: `translateY(${rung * 100}%)` }} />
      <ol className="lx-rungs" role="list">
        {LEVELS.map(level => {
          const on = known && level.tier === reading.tier;
          return (
            <li key={level.tier} className="lx-rung" data-on={on || undefined}>
              <p className="lx-rung-name">{level.tier}</p>
              <p className="lx-rung-what">{level.contests}</p>
              {on && <p className="lx-rung-sure"><b className="lx-num">{Math.round(reading.confidence * 100)}%</b> sure</p>}
            </li>
          );
        })}
      </ol>
      <div className="lx-rail" aria-hidden="true">
        <span className="lx-rail-doubt" style={{ transform: `translateY(${(1 - high) * 100}%) scaleY(${Math.max(0.02, high - low)})` }} />
        <span className="lx-rail-carrier" style={{ transform: `translateY(${(1 - at) * 100}%)` }}><i className="lx-rail-dot" /></span>
      </div>
    </div>
  );
}
