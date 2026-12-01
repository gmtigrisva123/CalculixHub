/**
 * "Move the circle": one problem the reader works with their hands.
 *
 * AMC 12A 2015, Problem 11 asks how many different numbers of common tangents
 * two circles of radius 2 and 3 can have. The sheet in the photograph is blank;
 * the page draws on it in pencil. The reader drags the small circle and the
 * lines tangent to both are redrawn exactly (desk/tangents.ts), so the answer
 * is found by looking: four lines, then three as the circles touch, two, one,
 * none. Each count found is ticked off on the sheet.
 *
 * The drawing is laid over the picture where the camera measured the sheet to
 * be (desk/manifest.ts), in the sheet's own millimetres, and multiplied into
 * it the way graphite darkens paper.
 */

import { useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import MathText from '../../MathText';
import { DESK, DESK_PAGES } from '../desk/manifest';
import { TANGENT_PROBLEM } from '../desk/objects';
import { BIG, SMALL, TANGENT_COUNTS, commonTangents, settle, tangentCount } from '../desk/tangents';
import { Plate } from '../desk/Film';
import { Arrow } from '../kit';

/** The sheet, in millimetres, and one unit of the problem on it. */
const SHEET = { width: 297, height: 210 };
const UNIT = 18;
const A = { x: 92, y: 114 };
const START = { x: A.x + 6.3 * UNIT * Math.cos(-0.2), y: A.y + 6.3 * UNIT * Math.sin(-0.2) };
const MARGIN = SMALL * UNIT + 5;
const FAR = 8;
/** Where the row of boxes the sheet keeps its count in begins. */
const TALLY = 33;

/** Until the camera has measured the sheet, the drawing is laid over the whole picture. */
const WHOLE = { left: 0, top: 0, width: 1, height: 1 };

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** The small circle's centre for a pointer or a slider: kept on the sheet, and settled onto touching when nearly there. */
function place(x: number, y: number) {
  const px = clamp(x, MARGIN, SHEET.width - MARGIN);
  const py = clamp(y, MARGIN, SHEET.height - MARGIN);
  const d = Math.hypot(px - A.x, py - A.y) / UNIT;
  const settled = settle(d);
  if (settled === d || d === 0) return { x: px, y: py, d };
  return { x: A.x + ((px - A.x) / d) * settled, y: A.y + ((py - A.y) / d) * settled, d: settled };
}

export default function Tangents({ onRegister }: { onRegister: () => void }) {
  const page = DESK_PAGES.tangents ?? WHOLE;
  const svg = useRef<SVGSVGElement>(null);
  const [b, setB] = useState(() => place(START.x, START.y));
  const [dragging, setDragging] = useState(false);
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([tangentCount(place(START.x, START.y).d)]));
  const [picked, setPicked] = useState<number | null>(null);

  const count = tangentCount(b.d);
  const lines = useMemo(() => commonTangents({ x: A.x / UNIT, y: A.y / UNIT }, { x: b.x / UNIT, y: b.y / UNIT }), [b.x, b.y]);
  const move = (next: { x: number; y: number; d: number }) => {
    setB(next);
    const found = tangentCount(next.d);
    setSeen(previous => (previous.has(found) ? previous : new Set(previous).add(found)));
  };
  const follow = (event: ReactPointerEvent) => {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    move(place(point.x, point.y));
  };
  /** The slider keeps the circle on the line it is on and changes only how far along it is. */
  const slide = (d: number) => {
    const reach = Math.hypot(b.x - A.x, b.y - A.y);
    const ux = reach ? (b.x - A.x) / reach : Math.cos(-0.2);
    const uy = reach ? (b.y - A.y) / reach : Math.sin(-0.2);
    move(place(A.x + ux * d * UNIT, A.y + uy * d * UNIT));
  };

  const all = seen.size === TANGENT_COUNTS.length;
  const solved = picked === TANGENT_PROBLEM.answer;
  const [width, height] = DESK.tangents.large;

  return (
    <section className="lp-hands" id="hands" aria-labelledby="lp-hands-title">
      <div className="lp-wrap lp-hands-grid">
        <div className="lp-hands-copy">
          <h2 id="lp-hands-title" className="lp-h2">Move the circle.</h2>
          <p className="lp-lede">Some problems give way when you can get your hands on them. This one is drawn on the sheet: drag the small circle, and count the lines.</p>

          <article className="lp-slip lp-slip-small" data-solved={solved || undefined}>
            <header className="lp-slip-head">
              <span className="lp-slip-kind">Geometry</span>
              <span className="lp-cite">{TANGENT_PROBLEM.cite}</span>
            </header>
            <MathText className="lp-slip-prompt" text={TANGENT_PROBLEM.prompt} />
            <div className="lp-choices" role="group" aria-label="Answer choices">
              {TANGENT_PROBLEM.options!.map((option, index) => {
                const state = picked === index ? (index === TANGENT_PROBLEM.answer ? 'right' : 'wrong') : undefined;
                return (
                  <button key={option} type="button" className="lp-choice" data-state={state} aria-pressed={picked === index} disabled={solved && picked !== index} onClick={() => setPicked(index)}>
                    <span className="lp-choice-letter">({'ABCDE'[index]})</span>
                    <MathText text={option} />
                    {state && (
                      <svg className="lp-ring" viewBox="0 0 120 44" preserveAspectRatio="none" aria-hidden="true">
                        <path d="M61 4C92 3 116 11 115 23C114 35 90 41 58 40C27 39 5 33 6 21C7 9 30 3 66 5" pathLength={1} />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="lp-slip-foot" aria-live="polite">
              {solved && <p className="lp-slip-reason"><b>That is it.</b> Apart, touching, crossing, touching from inside, one inside the other: 4, 3, 2, 1 and 0 lines.</p>}
              {picked !== null && !solved && <p className="lp-slip-miss">Not that one. {all ? 'Count the ticks on the sheet.' : 'Keep moving the circle: there are counts you have not seen yet.'}</p>}
              {solved && (
                <div className="lp-slip-actions">
                  <button type="button" className="lp-btn lp-btn-ink" onClick={onRegister}>
                    <span>More geometry, at your level</span>
                    <Arrow />
                  </button>
                </div>
              )}
            </div>
          </article>

          <div className="lp-hands-controls">
            <label htmlFor="lp-hands-distance">Distance between the centres</label>
            <input id="lp-hands-distance" type="range" min={0} max={FAR} step={0.05} value={Math.min(FAR, b.d)} onChange={event => slide(Number(event.target.value))}
              aria-valuetext={`${b.d.toFixed(2)} units apart, ${count} ${count === 1 ? 'line' : 'lines'}`} />
            <p className="lp-hands-read" aria-live="polite">
              <span className="lp-figure">{count}</span> {count === 1 ? 'line' : 'lines'} now, with the centres <span className="lp-tabular">{b.d.toFixed(2)}</span> apart.{' '}
              {all ? 'You have seen every count there is.' : `${seen.size} of the counts found.`}
            </p>
          </div>
        </div>

        <figure className="lp-sheet">
          <div className="lp-sheet-view" style={{ '--w': width, '--h': height, '--pl': page.left, '--pt': page.top, '--pw': page.width, '--ph': page.height } as CSSProperties}>
            <Plate shot="tangents" alt="" sizes="(min-width: 60rem) 58vw, 136vw" />
            <svg
              ref={svg}
              className="lp-sheet-drawing"
              data-dragging={dragging || undefined}
              viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
              role="img"
              aria-label={`A circle of radius 3 and a circle of radius 2 drawn on a sheet of paper, their centres ${b.d.toFixed(1)} apart, with ${count} ${count === 1 ? 'line' : 'lines'} tangent to both.`}
              onPointerMove={dragging ? follow : undefined}
              onPointerUp={() => setDragging(false)}
              onPointerCancel={() => setDragging(false)}
            >
              <defs>
                <clipPath id="lp-hands-clip"><rect x="3" y="3" width={SHEET.width - 6} height={SHEET.height - 6} /></clipPath>
              </defs>
              <g className="lp-print">
                <text x="12" y="19.4">k =</text>
                {TANGENT_COUNTS.map((value, index) => (
                  <g key={value} transform={`translate(${TALLY + index * 21} 0)`}>
                    <text x="0" y="19.4">{value}</text>
                    <rect x="6.6" y="11" width="10" height="10" rx="0.6" />
                  </g>
                ))}
              </g>
              <g className="lp-pencil" clipPath="url(#lp-hands-clip)">
                {TANGENT_COUNTS.map((value, index) => seen.has(value) && (
                  <path key={value} className="lp-pencil-tick" d={`M${TALLY + 8 + index * 21} 16.4l2.8 3.2 5.8-9`} pathLength={1} />
                ))}
                {lines.map((line, index) => (
                  <path key={index} className="lp-pencil-line" d={`M${line.x * UNIT - line.dx * 500} ${line.y * UNIT - line.dy * 500}L${line.x * UNIT + line.dx * 500} ${line.y * UNIT + line.dy * 500}`} />
                ))}
                <circle cx={A.x} cy={A.y} r={BIG * UNIT} />
                <circle cx={b.x} cy={b.y} r={SMALL * UNIT} />
                <path className="lp-pencil-fine" d={`M${A.x - 2.4} ${A.y}h4.8M${A.x} ${A.y - 2.4}v4.8M${b.x - 2.4} ${b.y}h4.8M${b.x} ${b.y - 2.4}v4.8`} />
                <path className="lp-pencil-fine" d={`M${A.x} ${A.y}L${A.x - BIG * UNIT * 0.72} ${A.y + BIG * UNIT * 0.69}M${b.x} ${b.y}L${b.x + SMALL * UNIT * 0.6} ${b.y + SMALL * UNIT * 0.8}`} />
                <text className="lp-pencil-text" x={A.x - BIG * UNIT * 0.36 - 6} y={A.y + BIG * UNIT * 0.34}>3</text>
                <text className="lp-pencil-text" x={b.x + SMALL * UNIT * 0.3 + 3} y={b.y + SMALL * UNIT * 0.4 - 2}>2</text>
              </g>
              <g
                className="lp-handle"
                onPointerDown={event => { event.preventDefault(); svg.current?.setPointerCapture(event.pointerId); setDragging(true); follow(event); }}
              >
                <circle cx={b.x} cy={b.y} r={SMALL * UNIT} className="lp-handle-hit" />
                <circle cx={b.x} cy={b.y} r="5.2" className="lp-handle-grip" />
              </g>
            </svg>
          </div>
          <figcaption>Drag the small circle. The sheet keeps count.</figcaption>
        </figure>
      </div>
    </section>
  );
}
