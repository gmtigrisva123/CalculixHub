/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * One match on the board, cut like a ticket: a stub with the date and the
 * match's own crest, and a body with its status, clock and actions.
 *
 * The actions arrive as children, so every handler and every disabled rule
 * stays in Arena.tsx beside the match logic it belongs to. This file only
 * decides how a match looks.
 *
 * A ticket is a row of a working list, so it does not animate in and nothing
 * on it follows the pointer. The one movement it has is the ring that marks it
 * when "Find it on the board" lands on it (see arena-lobby.css, `is-found`).
 */

import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { CalendarClock, Hash, Timer, WifiOff } from 'lucide-react';
import type { Arena } from '../../../shared/arena';
import { crestFor, formatCountdown, ticketId, windowProgress, type MatchStatus } from './lobbyModel';

interface MatchTicketProps {
  arena: Arena;
  status: MatchStatus;
  clock: number;
  children: ReactNode;
}

const STATUS_CLASS: Record<MatchStatus, string> = { 'Live now': 'is-live', Upcoming: 'is-upcoming', Finished: 'is-finished' };

export default function MatchTicket({ arena, status, clock, children }: MatchTicketProps) {
  const crest = useMemo(() => crestFor(arena.id), [arena.id]);
  const start = new Date(arena.starts_at);
  const live = status === 'Live now';
  const countdown =
    status === 'Upcoming' ? `Opens in ${formatCountdown(Date.parse(arena.starts_at) - clock)}`
    : live ? `Closes in ${formatCountdown(Date.parse(arena.ends_at) - clock)}`
    : null;
  const year = start.getFullYear() === new Date(clock).getFullYear() ? '' : `${start.getFullYear()} · `;

  return (
    <article
      id={ticketId(arena.id)}
      tabIndex={-1}
      className={`arena-match al-ticket ${STATUS_CLASS[status]}`}
      style={{ '--al-hue': `var(--al-${crest.hue})` } as CSSProperties}
    >
      <div className="al-ticket-stub">
        <span className="sr-only">Starts {start.toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}</span>
        <span className="al-stub-month" aria-hidden="true">{start.toLocaleDateString(undefined, { month: 'short' })}</span>
        <strong className="al-stub-day" aria-hidden="true">{start.toLocaleDateString(undefined, { day: 'numeric' })}</strong>
        <span className="al-stub-time" aria-hidden="true">
          {year}{start.toLocaleDateString(undefined, { weekday: 'short' })} · {start.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
        </span>
        <svg className="al-crest" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="47" />
          <path d={crest.path} pathLength={1} />
        </svg>
      </div>
      <div className="al-ticket-body">
        <div className="al-ticket-info">
          <div className="al-ticket-top">
            <span className={'arena-status al-status' + (live ? ' is-live' : '')}>
              {live && <i className="al-dot" aria-hidden="true" />}
              {status}
            </span>
            {countdown && <span className="al-ticket-clock">{countdown}</span>}
          </div>
          <h3>{arena.title}</h3>
          {arena.description && <p className="al-ticket-desc">{arena.description}</p>}
          <ul className="al-ticket-meta">
            <li><Timer size={15} aria-hidden="true" />{arena.duration_minutes} minutes</li>
            {arena.question_count != null && <li><Hash size={15} aria-hidden="true" />{arena.question_count} questions</li>}
          </ul>
        </div>
        <div className="arena-match-actions">{children}</div>
      </div>
      {live && (
        <span className="al-ticket-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${windowProgress(arena, clock)})` }} />
        </span>
      )}
    </article>
  );
}

/** A ticket-shaped placeholder while the board loads. */
export function TicketSkeleton() {
  return (
    <div className="al-ticket al-ticket-ghost" aria-hidden="true">
      <div className="al-ticket-stub">
        <span className="al-skel is-short" />
        <span className="al-skel is-tall" />
        <span className="al-skel" />
      </div>
      <div className="al-ticket-body">
        <div className="al-ticket-info">
          <span className="al-skel is-short" />
          <span className="al-skel is-title" />
          <span className="al-skel is-wide" />
        </div>
      </div>
    </div>
  );
}

/** Nothing scheduled, or the board is out of reach: the workspace's shared empty state, with the lobby's words. */
export function BoardEmpty({ catalogError }: { catalogError: boolean }) {
  return (
    <div className={'al-empty pg-empty' + (catalogError ? ' is-offline' : '')}>
      <span className="pg-empty-mark" aria-hidden="true">{catalogError ? <WifiOff size={22} strokeWidth={1.8} /> : <CalendarClock size={22} strokeWidth={1.8} />}</span>
      <h3>{catalogError ? 'The board is unavailable.' : 'No matches are scheduled.'}</h3>
      <p>{catalogError ? 'Use Refresh to reconnect after setup is complete.' : 'The next match will appear here when an administrator publishes it.'}</p>
    </div>
  );
}
