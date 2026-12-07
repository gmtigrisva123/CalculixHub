/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * What is on: the first thing someone opening the Arena wants to know.
 *
 * A live match, or failing that the next one to open, gets the lobby's one
 * slate card: its name, when it closes or opens, a countdown, and a way to its
 * ticket on the board. When the board lists only finished matches this is a
 * single quiet line. While the board is loading, empty or out of reach it is
 * nothing at all: the board just below already says so, once.
 *
 * Every number here is read off the match board the server already sent and
 * the clock the lobby already keeps. Nothing is fetched, stored or invented.
 *
 * The file keeps its old name. It used to be the lobby's hero; the page now
 * opens with the shared PageHead (see Arena.tsx) and the stadium drawing in
 * ArenaStage.tsx is no longer mounted.
 */

import { ArrowDown, CalendarClock } from 'lucide-react';
import type { Arena } from '../../../shared/arena';
import { splitCountdown, spotlightMatch, ticketId } from './lobbyModel';

interface NextMatchProps {
  arenas: Arena[];
  clock: number;
  loaded: boolean;
  catalogError: boolean;
  /** prefers-reduced-motion, resolved once by the lobby. */
  still: boolean;
}

export default function NextMatch({ arenas, clock, loaded, catalogError, still }: NextMatchProps) {
  // Loading, out of reach, or nothing on the board: the board's own status and empty state carry it.
  if (!loaded || catalogError || arenas.length === 0) return null;

  const spotlight = spotlightMatch(arenas, clock);
  if (!spotlight) {
    return (
      <p className="al-next is-quiet">
        <CalendarClock size={16} aria-hidden="true" />
        <span><strong>No match is scheduled.</strong> New matches appear here when they are published.</span>
      </p>
    );
  }

  const { arena } = spotlight;
  const live = spotlight.status === 'Live now';
  const when = new Date(spotlight.target).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <section className={'al-next is-card' + (live ? ' is-live' : '')} aria-labelledby="arena-next-title">
      <div className="al-next-grid">
        <div className="al-next-main">
          <span className="al-pill">{live && <i className="al-dot" aria-hidden="true" />}{live ? 'Live now' : 'Next up'}</span>
          <h2 id="arena-next-title" className="al-next-title">{arena.title}</h2>
          <ul className="al-next-meta">
            <li>{live ? 'Closes' : 'Opens'} {when}</li>
            <li>{arena.duration_minutes} minutes</li>
            {arena.question_count != null && <li>{arena.question_count} questions</li>}
          </ul>
        </div>
        <p className="al-next-clock" role="timer">
          <span className="al-next-label">{live ? 'Closes in' : 'Opens in'}</span>
          <Countdown ms={spotlight.target - clock} />
        </p>
        <button type="button" className="al-next-find" onClick={() => findTicket(arena.id, still)}>
          Find it on the board <ArrowDown size={15} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

/** Scrolls the board to a match and rings its ticket once. */
function findTicket(arenaId: string, still: boolean) {
  const ticket = document.getElementById(ticketId(arenaId));
  if (!ticket) return;
  ticket.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
  ticket.focus({ preventScroll: true });
  ticket.classList.remove('is-found');
  void ticket.offsetWidth; // restart the ring if it is already running
  ticket.classList.add('is-found');
  window.setTimeout(() => ticket.classList.remove('is-found'), 1800);
}

/** Days, hours, minutes and seconds in their own cells. The figures change in place: a clock is read, not watched. */
function Countdown({ ms }: { ms: number }) {
  const { days, hours, minutes, seconds } = splitCountdown(ms);
  const units: [string, number, string][] = [['h', hours, 'hrs'], ['m', minutes, 'min'], ['s', seconds, 'sec']];
  if (days) units.unshift(['d', days, days === 1 ? 'day' : 'days']);
  return (
    <span className="al-count">
      {units.map(([key, value, label]) => (
        <span className="al-count-unit" key={key}>
          <span className="al-count-digits">{String(value).padStart(2, '0')}</span>
          <small>{label}</small>
        </span>
      ))}
    </span>
  );
}
