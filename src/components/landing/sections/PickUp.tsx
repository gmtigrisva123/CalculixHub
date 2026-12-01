/**
 * "Pick one up": six of the things on the desk, each with the problem it comes
 * from, to be tried here and now.
 *
 * A strip of six photographs chooses the object; its plate fills the picture
 * and its problem lies on a slip of paper beside it. Answers are marked the
 * way a pencil would mark them: a ring round the choice, a tick or a cross.
 * Nothing here needs an account, and nothing is recorded.
 */

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, m } from 'motion/react';
import MathText from '../../MathText';
import { DESK_OBJECTS, deskObject, type DeskObject, type DeskObjectId } from '../desk/objects';
import { Plate, thumbUrl } from '../desk/Film';
import { Arrow, GLIDE } from '../kit';

interface PickUpProps {
  active: DeskObjectId;
  onChoose: (id: DeskObjectId) => void;
  onRegister: () => void;
}

export default function PickUp({ active, onChoose, onRegister }: PickUpProps) {
  const object = deskObject(active);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = DESK_OBJECTS.findIndex(entry => entry.id === active);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? DESK_OBJECTS.length - 1 : step === undefined ? null : (index + step + DESK_OBJECTS.length) % DESK_OBJECTS.length;
    if (next === null) return;
    event.preventDefault();
    onChoose(DESK_OBJECTS[next].id);
    tabs.current[next]?.focus({ preventScroll: true });
  };

  return (
    <section className="lp-try" id="try" aria-labelledby="lp-try-title">
      <div className="lp-wrap">
        <header className="lp-head">
          <h2 id="lp-try-title" className="lp-h2">Pick one up.</h2>
          <p className="lp-lede">
            Six of the things on the desk, with the problems they come from. They are in the order their papers put them, and a paper runs from its easiest
            problem to its hardest. No account is needed to try them.
          </p>
        </header>

        <div className="lp-strip" role="tablist" aria-label="Objects on the desk" onKeyDown={onKey}>
          {DESK_OBJECTS.map((entry, index) => (
            <button
              key={entry.id}
              ref={node => { tabs.current[index] = node; }}
              type="button"
              role="tab"
              id={`${base}-tab-${entry.id}`}
              className="lp-strip-item"
              aria-selected={entry.id === active}
              aria-controls={`${base}-panel`}
              tabIndex={entry.id === active ? 0 : -1}
              onClick={() => onChoose(entry.id)}
            >
              <img src={thumbUrl(entry.id)} alt="" width={240} height={240} loading="lazy" decoding="async" draggable={false} />
              <span className="lp-strip-name">{entry.name}</span>
              <span className="lp-strip-cite">{entry.problem.cite.replace(' · Problem ', ' · ')}</span>
            </button>
          ))}
        </div>

        <div className="lp-try-body" role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${active}`}>
          <figure className="lp-try-plate">
            <AnimatePresence initial={false} mode="popLayout">
              <m.div key={active} className="lp-try-frame" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.42, ease: GLIDE }}>
                <Plate shot={active} alt={object.alt} sizes="(min-width: 60rem) 54vw, 100vw" />
              </m.div>
            </AnimatePresence>
            <figcaption><MathText text={object.built} /></figcaption>
          </figure>
          <Slip key={active} object={object} onRegister={onRegister} onEasier={active === 'mug' ? undefined : () => onChoose('mug')} />
        </div>
      </div>
    </section>
  );
}

/** A ring drawn round a choice in pencil. */
function Ring() {
  return (
    <svg className="lp-ring" viewBox="0 0 120 44" preserveAspectRatio="none" aria-hidden="true">
      <path d="M61 4C92 3 116 11 115 23C114 35 90 41 58 40C27 39 5 33 6 21C7 9 30 3 66 5" pathLength={1} />
    </svg>
  );
}

function Slip({ object, onRegister, onEasier }: { object: DeskObject; onRegister: () => void; onEasier?: () => void }) {
  const { problem } = object;
  const [picked, setPicked] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState(false);
  const [nudged, setNudged] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const numeric = !problem.options;
  const attempt = numeric ? (checked && typed !== '' ? Number(typed) : null) : picked;
  const solved = attempt === problem.answer;
  const missed = attempt !== null && !solved;
  const fieldId = useId();

  // A cross is not the end: the next keystroke starts a new attempt.
  useEffect(() => { if (numeric && missed) field.current?.select(); }, [numeric, missed]);

  return (
    <article className="lp-slip" data-solved={solved || undefined}>
      <header className="lp-slip-head">
        <span className="lp-slip-kind">{object.kind}</span>
        <span className="lp-cite">{problem.cite}</span>
      </header>
      <MathText className="lp-slip-prompt" text={problem.prompt} />

      {problem.options ? (
        <div className="lp-choices" role="group" aria-label="Answer choices">
          {problem.options.map((option, index) => {
            const state = picked === index ? (index === problem.answer ? 'right' : 'wrong') : undefined;
            return (
              <button key={option} type="button" className="lp-choice" data-state={state} aria-pressed={picked === index} disabled={solved && picked !== index} onClick={() => setPicked(index)}>
                <span className="lp-choice-letter">({'ABCDE'[index]})</span>
                <MathText text={option} />
                {state && <Ring />}
              </button>
            );
          })}
        </div>
      ) : (
        <form className="lp-answer" data-state={solved ? 'right' : missed ? 'wrong' : undefined} onSubmit={event => { event.preventDefault(); if (typed !== '') setChecked(true); }}>
          <label htmlFor={fieldId}>Your answer, a whole number from 0 to 999</label>
          <div className="lp-answer-row">
            <input
              ref={field}
              id={fieldId}
              inputMode="numeric"
              pattern="[0-9]{1,3}"
              maxLength={3}
              autoComplete="off"
              value={typed}
              readOnly={solved}
              onChange={event => { setTyped(event.target.value.replace(/[^0-9]/g, '')); setChecked(false); }}
            />
            <button type="submit" className="lp-btn lp-btn-ink" disabled={typed === '' || solved}>Check</button>
          </div>
        </form>
      )}

      <div className="lp-slip-foot" aria-live="polite">
        {solved && (
          <p className="lp-slip-reason">
            <b>That is it.</b> <MathText text={object.reason} />
          </p>
        )}
        {missed && <p className="lp-slip-miss">Not that one. {numeric ? 'Change it and check again' : 'Try another'}, or take the nudge.</p>}
        {nudged && !solved && <p className="lp-slip-nudge"><MathText text={object.hint} /></p>}
        <div className="lp-slip-actions">
          {!solved && (
            <button type="button" className="lp-text-btn" aria-expanded={nudged} onClick={() => setNudged(open => !open)}>
              {nudged ? 'Hide the nudge' : 'Give me a nudge'}
            </button>
          )}
          {!solved && onEasier && (
            <button type="button" className="lp-text-btn" onClick={onEasier}>Start with the coffee instead</button>
          )}
          {solved && (
            <button type="button" className="lp-btn lp-btn-ink" onClick={onRegister}>
              <span>More like this, at your level</span>
              <Arrow />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
