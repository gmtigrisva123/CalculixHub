/**
 * The first screen: the desk at night, and the page's one claim about it.
 *
 * Everything on the desk is a problem in the archive, and the picture says so
 * itself: each object carries the citation of the problem it comes from, and
 * the citations stay on their objects as the camera moves, because their places
 * were measured from the camera for every frame (see desk/tracks.ts).
 *
 * As the reader scrolls, the camera comes across the room, up and over, and
 * ends looking down at the sheet under the lamp: the lampshade problem, which
 * is about the lamp it is lying under. The section is as tall as the move is
 * long, with the picture pinned inside it. A reader who has asked for less
 * motion gets the opening picture, still, and no pin.
 *
 * The move was shot twice, once for a wide screen and once for a screen held
 * upright, and the picture always fills the screen. On a wide screen the words
 * are set into its corners; on any other they lie across its foot, on the dark
 * of the desk's front, and lift off as the camera starts to move.
 */

import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { m, useMotionValueEvent, useReducedMotion, useScroll, useSpring, type MotionStyle } from 'motion/react';
import { ARCHIVE_FIGURES } from '../archiveFigures';
import { DESK, type ShotName } from '../desk/manifest';
import { openingShot } from '../desk/poster';
import { DESK_TRACKS } from '../desk/tracks';
import { DESK_LABELS, type DeskLabel, type DeskObjectId } from '../desk/objects';
import { Film, Plate } from '../desk/Film';
import { Arrow, Underlined, useFontsReady, useRange, useUprightScreen, useWideScreen } from '../kit';

const ALT = 'A desk at night under a table lamp. On it: an exam sheet, a twin-bell alarm clock stopped at a quarter to ten, a mug of coffee, a cloth-bound book, six numbered cards, eleven red dice, three piles of coins, a small board with six rooks, and a tall pile of past papers.';

interface Placing {
  /** Where the words go from the dot, in units that grow with the picture (see `UNIT`). */
  dx: number;
  dy: number;
  /** The words end at that point instead of starting there. */
  end?: boolean;
  /** When the words show without being asked for: on every screen, on a wide one, or only under a pointer or focus. */
  words: 'always' | 'wide' | 'asked';
  /** The slip that opens from the words hangs below them instead of standing above. */
  drop?: boolean;
}

/** How each citation sits by its object in the wide picture. */
const SET: Record<string, Placing> = {
  lamp: { dx: 10.5, dy: -1.6, words: 'always', drop: true },
  clock: { dx: -1.2, dy: -8.6, words: 'always' },
  mug: { dx: -2.4, dy: -6.6, words: 'wide' },
  book: { dx: -3.4, dy: -4.6, words: 'wide' },
  cards: { dx: 0.4, dy: -5.4, words: 'wide' },
  dice: { dx: 1.2, dy: 4.6, words: 'always' },
  coins: { dx: 2.2, dy: 0.3, words: 'wide' },
  rooks: { dx: 1.6, dy: -5.6, end: true, words: 'wide' },
  circles: { dx: 1.2, dy: -4.2, words: 'asked' },
  pentagon: { dx: 1.2, dy: -4.2, end: true, words: 'asked' },
  archive: { dx: 2.2, dy: -4.2, words: 'asked' },
};

/**
 * And in the upright one, where there is room for two: the two the opening sentence names. Both sit on
 * the bare wall to the left of the lamp, so neither is under the navigation nor over the words.
 */
const SET_TALL: Record<string, Placing> = {
  lamp: { dx: -8, dy: -1, end: true, words: 'always', drop: true },
  clock: { dx: -0.8, dy: -5.6, words: 'always' },
  mug: { dx: 1.2, dy: -4.2, words: 'asked' },
  dice: { dx: 1.2, dy: -4.2, words: 'asked' },
  circles: { dx: -1.2, dy: -4.2, end: true, words: 'asked' },
  coins: { dx: -1.2, dy: -4.2, end: true, words: 'asked' },
  cards: { dx: 1.2, dy: -4.2, words: 'asked' },
  book: { dx: 1.2, dy: -4.2, words: 'asked' },
  archive: { dx: 1.2, dy: -4.2, words: 'asked' },
  rooks: { dx: -1.2, dy: -4.2, end: true, words: 'asked' },
  pentagon: { dx: -1.2, dy: -4.2, end: true, words: 'asked' },
};

/** One unit of a citation's stand-off, as a share of the width each picture is drawn at. */
const UNIT = { hero: 0.0082, hero_tall: 0.029 } as const;

/** The part of a picture on screen once it has been scaled to cover its window, as shares of the picture, and the width it is drawn at. */
interface Crop { left: number; top: number; width: number; height: number; drawn: number }
const WHOLE: Crop = { left: 0, top: 0, width: 1, height: 1, drawn: 0 };

/**
 * Which part of the picture the stage is showing. The picture covers the stage, so on a screen of another
 * shape some of it is off the edges, and a citation for something that is off the edge must not be drawn.
 */
function useCrop(stage: RefObject<HTMLElement | null>, shot: ShotName): Crop {
  const [crop, setCrop] = useState<Crop>(WHOLE);
  useLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    const ratio = DESK[shot].large[0] / DESK[shot].large[1];
    const measure = () => {
      const { width, height } = node.getBoundingClientRect();
      if (!width || !height) return;
      const drawn = Math.max(width, height * ratio);
      const shown = { width: width / drawn, height: height / (drawn / ratio) };
      setCrop(was => {
        const next = { left: (1 - shown.width) / 2, top: (1 - shown.height) / 2, ...shown, drawn };
        return Math.abs(was.width - next.width) < 1e-4 && Math.abs(was.height - next.height) < 1e-4 && Math.abs(was.drawn - drawn) < 0.5 ? was : next;
      });
    };
    measure();
    const sizer = new ResizeObserver(measure);
    sizer.observe(node);
    return () => sizer.disconnect();
  }, [stage, shot]);
  return crop;
}

/**
 * Which side of its dot a citation's words go on. They go where they were placed unless that would
 * carry them off the edge of the screen, as it can once the camera has moved; then they change sides,
 * and if neither side has room for them they are left unwritten and the dot stands alone.
 */
function sideFor(cite: string, set: Placing, dot: number, unit: number, stage: number): { dx: number; end: boolean; cramped: boolean } {
  const placed = { dx: set.dx, end: Boolean(set.end), cramped: false };
  if (!unit || !stage) return placed;
  // Near enough the width of the words in their own small type, with the padding they sit in.
  const words = cite.length * 6.7 + 18;
  const fits = (dx: number, end: boolean) => {
    const edge = dot + dx * unit;
    return end ? edge - words >= 8 && edge <= stage - 8 : edge >= 8 && edge + words <= stage - 8;
  };
  if (fits(placed.dx, placed.end)) return placed;
  if (fits(-placed.dx, !placed.end)) return { dx: -placed.dx, end: !placed.end, cramped: false };
  return { ...placed, cramped: true };
}

interface HeroProps {
  onRegister: () => void;
  /** Open one of the six objects in "Pick one up" and go there. */
  onPick: (id: DeskObjectId) => void;
  onGo: (hash: string) => void;
}

export default function Hero({ onRegister, onPick, onGo }: HeroProps) {
  const ref = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const still = Boolean(useReducedMotion());
  const upright = useUprightScreen();
  const ready = useFontsReady("400 1em 'LM Roman 17'");
  // Two moves were shot: one for a wide screen, one for a screen held upright.
  const shot = openingShot(upright);
  const crop = useCrop(stage, shot);
  const wide = useWideScreen();
  const copy = useRef<HTMLDivElement>(null);
  // Where the words begin, as a share of the stage's height. On a wide screen they are set into the
  // picture's corners; on any other they are a block across its foot, and a citation under them would
  // be read through the headline.
  const [foot, setFoot] = useState(1);
  useLayoutEffect(() => {
    const whole = stage.current;
    const words = copy.current;
    if (!whole || !words || wide) { setFoot(1); return; }
    const measure = () => {
      const outer = whole.getBoundingClientRect();
      if (outer.height) setFoot((words.getBoundingClientRect().top - outer.top) / outer.height);
    };
    measure();
    const sizer = new ResizeObserver(measure);
    sizer.observe(whole);
    sizer.observe(words);
    return () => sizer.disconnect();
  }, [wide]);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  // A light spring rides on the scroll, so the camera glides to a stop instead of halting on a wheel notch.
  const eased = useSpring(scrollYProgress, { stiffness: 170, damping: 32, mass: 0.55, restDelta: 0.0005 });
  const move = useRange(eased, [0, 0.84], [0, 1]);
  const copyOpacity = useRange(scrollYProgress, [0.04, 0.17], [1, 0]);
  const tagsOpacity = useRange(scrollYProgress, [0.3, 0.44], [1, 0]);
  const closeOpacity = useRange(scrollYProgress, [0.8, 0.9], [0, 1]);
  const closeY = useRange(scrollYProgress, [0.8, 0.9], [18, 0]);
  const [shown, setShown] = useState<{ shot: ShotName; frame: number }>({ shot, frame: DESK[shot].frames[0] ?? 0 });
  // A frame number belongs to the move it was reported for: after a turn of the screen, start from the new move's first.
  const frame = shown.shot === shot ? shown.frame : DESK[shot].frames[0] ?? 0;
  const [phase, setPhase] = useState<'open' | 'move' | 'close'>('open');
  // With no move to play there is one phase: the opening picture, with everything on it live.
  useMotionValueEvent(scrollYProgress, 'change', value => { if (!still) setPhase(value < 0.17 ? 'open' : value < 0.8 ? 'move' : 'close'); });

  const track = DESK_TRACKS[shot];
  const placing = shot === 'hero_tall' ? SET_TALL : SET;
  // One unit of stand-off, in pixels on this screen; nothing until the stage has been measured.
  const unit = crop.drawn * UNIT[shot === 'hero_tall' ? 'hero_tall' : 'hero'];
  const act = (label: DeskLabel) => {
    if (label.opens) onPick(label.opens);
    else if (label.href) onGo(label.href);
  };

  return (
    <section ref={ref} className="lp-hero" id="top" data-still={still || undefined} data-shot={shot} aria-labelledby="lp-hero-title">
      <div ref={stage} className="lp-hero-stage">
        <div className="lp-film">
          <div className="lp-film-box" style={{ aspectRatio: `${DESK[shot].large[0]} / ${DESK[shot].large[1]}` }}>
            <Plate shot={shot} alt={still ? ALT : ''} sizes="100vw" eager className="lp-film-poster" />
            {!still && <Film key={shot} shot={shot} progress={move} alt={ALT} onFrame={at => setShown({ shot, frame: at })} />}
          </div>
        </div>

        <m.div ref={copy} className="lp-hero-copy" style={still ? undefined : { opacity: copyOpacity }} data-ready={ready || undefined} inert={phase !== 'open' && !still}>
          <h1 id="lp-hero-title" className="lp-hero-title">Everything on this desk is a <Underlined>problem.</Underlined></h1>
          <div className="lp-hero-lead">
            <p>
              The lamp is Problem 21 of the 2023 AMC 12B. The clock stopped on Problem 16. The pencil is yours:{' '}
              {ARCHIVE_FIGURES.problems.toLocaleString('en-US')} real contest problems, and a short placement that finds the ones at your level.
            </p>
            <div className="lp-hero-actions">
              <button type="button" className="lp-btn lp-btn-paper" onClick={onRegister}>
                <span>Find your level</span>
                <Arrow />
              </button>
              <a className="lp-link" href="#try" onClick={event => { event.preventDefault(); onGo('#try'); }}>
                Pick one up <Arrow direction="down" size={14} />
              </a>
            </div>
          </div>
        </m.div>

        {/* The citations ride in a second box laid over the picture exactly, above the words, so a slip opened from one is never under the headline. */}
        {track && (
          <div className="lp-film lp-film-over">
            <div className="lp-film-box" style={{ aspectRatio: `${DESK[shot].large[0]} / ${DESK[shot].large[1]}` }}>
              <m.ul className="lp-tags" style={{ ...(still ? null : { opacity: tagsOpacity }), ...(unit ? { '--u': `${unit.toFixed(2)}px` } : null) } as MotionStyle}
                data-live={phase === 'close' ? undefined : ''} aria-label="What is on the desk">
                {DESK_LABELS.map(label => {
                  const point = track.points[label.spot]?.[Math.min(frame, track.frames - 1)];
                  const set = placing[label.spot];
                  if (!point || !set) return null;
                  const [x, y] = point;
                  // On screen, clear of the edges, and below the navigation.
                  const across = (x - crop.left) / crop.width;
                  const down = (y - crop.top) / crop.height;
                  const seen = across > 0.06 && across < 0.94 && down > 0.11 && down < 0.96;
                  const under = phase === 'open' && down > foot - 0.015;
                  const side = sideFor(label.cite, set, across * crop.width * crop.drawn, unit, crop.width * crop.drawn);
                  return (
                    <li key={label.spot} className="lp-tag" data-words={set.words} data-end={side.end || undefined} data-drop={set.drop || undefined} data-under={under || undefined}
                      data-cramped={side.cramped || undefined} hidden={!seen}
                      style={{ left: `${(x * 100).toFixed(2)}%`, top: `${(y * 100).toFixed(2)}%`, '--dx': side.dx, '--dy': set.dy, '--reach': Math.hypot(side.dx, set.dy).toFixed(3) } as CSSProperties}>
                      <i className="lp-tag-lead" style={{ transform: `rotate(${Math.atan2(set.dy, side.dx)}rad)` }} aria-hidden="true" />
                      <button type="button" className="lp-tag-point" onClick={() => act(label)} tabIndex={phase === 'close' ? -1 : 0}
                        aria-label={`${label.name}: ${label.cite}. ${label.line}`}>
                        <span className="lp-tag-dot" aria-hidden="true" />
                        <span className="lp-tag-words" aria-hidden="true">
                          <span className="lp-tag-cite">{label.cite}</span>
                          <span className="lp-tag-slip">
                            <b>{label.name}</b>
                            <span>{label.line}</span>
                            {(label.opens || label.href) && <em>{label.opens ? 'Try it' : 'See it'} <Arrow direction="down" size={12} /></em>}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </m.ul>
            </div>
          </div>
        )}

        {!still && (
          <m.aside className="lp-hero-close" style={{ opacity: closeOpacity, y: closeY }} inert={phase !== 'close'} aria-label="The sheet under the lamp">
            <p className="lp-cite">AMC 12B 2023 · Problem 21</p>
            <p className="lp-hero-close-text">
              This sheet is about the lamp above it. The shade is the problem’s own: 6 inches across the top, 12 across the bottom, 3√3 tall.
            </p>
            <button type="button" className="lp-btn lp-btn-ink" onClick={() => onPick('lamp')}>
              <span>Try this one</span>
              <Arrow direction="down" />
            </button>
          </m.aside>
        )}

        {!still && (
          <m.p className="lp-cue" style={{ opacity: copyOpacity }} aria-hidden="true">
            <i />
            Scroll to cross the desk
          </m.p>
        )}
      </div>
    </section>
  );
}
