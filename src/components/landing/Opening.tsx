/**
 * The first two screens: the hero, and the sheet of paper that slides over it.
 *
 * The hero (Hero.tsx) is sticky inside this wrapper, so as the reader scrolls
 * the manifesto rises over it like a clean copy laid over scratch paper. Once
 * the sheet has covered it, the wrapper ends and the hero leaves with it.
 *
 * The idea is the page's thesis in three short lines, lit word by word as they
 * are read: dim words ahead of the reader, full ink behind.
 */

import { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import { m, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { Arrow, GLIDE, Rise } from './kit';
import { jumpTo } from './LandingNav';
import Hero from './Hero';

interface OpeningProps {
  onRegister: () => void;
}

export default function Opening({ onRegister }: OpeningProps) {
  const sheetRef = useRef<HTMLElement>(null);
  // 0 while the sheet waits below the fold, 1 once it has covered the hero.
  const { scrollYProgress: cover } = useScroll({ target: sheetRef, offset: ['start end', 'start start'] });
  return (
    <div className="lx-opening">
      <Hero cover={cover} onRegister={onRegister} />
      <Manifesto ref={sheetRef} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// The idea
// ---------------------------------------------------------------------------

/*
 * Three lines, lit word by word as they are read. The last word of each acts
 * itself out as it lights: "easy" drifts up as if it weighed nothing, "hard"
 * lands with a thud, and "right" is underlined.
 */
type Role = 'easy' | 'hard' | 'right';
const IDEA: { words: string[]; role: Role }[] = [
  { words: ['Not', 'too', 'easy.'], role: 'easy' },
  { words: ['Not', 'too', 'hard.'], role: 'hard' },
  { words: ['Just', 'right.'], role: 'right' },
];
const IDEA_WORDS = IDEA.flatMap((line, row) => line.words.map((text, position) => ({
  text,
  row,
  role: position === line.words.length - 1 ? line.role : undefined,
})));

const Manifesto = forwardRef<HTMLElement>(function Manifesto(_, ref) {
  const reduce = Boolean(useReducedMotion());
  const textRef = useRef<HTMLHeadingElement>(null);
  const { scrollYProgress } = useScroll({ target: textRef, offset: ['start 0.85', 'end 0.5'] });
  const total = IDEA_WORDS.length;

  return (
    <section ref={ref} className="lx-sheet lx-manifesto" id="idea" data-tone="paper" aria-labelledby="lx-idea-title">
      <div className="lx-wrap">
        <h2 ref={textRef} id="lx-idea-title" className="lx-idea">
          {IDEA.map((line, row) => (
            <span key={line.role} className="lx-idea-line">
              {IDEA_WORDS.map((word, index) => word.row === row && (
                <IdeaWord
                  key={index}
                  text={word.text}
                  role={word.role}
                  progress={scrollYProgress}
                  range={[index / total, Math.min(1, (index + 2) / total)]}
                  still={reduce}
                />
              ))}
            </span>
          ))}
        </h2>
        <div className="lx-idea-foot">
          <Rise as="p" className="lx-idea-sub">
            CalculixHub finds your level,{' '}
            <br className="lx-idea-br" />then gives you problems that <em>fit.</em>
          </Rise>
          <Rise delay={0.08}>
            <a className="lx-link lx-idea-cta" href="#engine" onClick={event => jumpTo(event, 'engine')}>
              See how it works <Arrow direction="down" size={15} />
            </a>
          </Rise>
        </div>
      </div>
    </section>
  );
});

interface IdeaWordProps {
  text: string;
  role?: Role;
  progress: MotionValue<number>;
  range: [number, number];
  still: boolean;
}

function IdeaWord({ text, role, progress, range, still }: IdeaWordProps) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  // The acted-out words play once they are half lit, and rewind if the reader scrolls back.
  const threshold = range[0] + (range[1] - range[0]) * 0.5;
  const [lit, setLit] = useState(false);
  useMotionValueEvent(progress, 'change', value => { if (role) setLit(value >= threshold); });
  useLayoutEffect(() => { if (role) setLit(progress.get() >= threshold); }, [progress, role, threshold]);

  if (!role) return <><m.span className="lx-lit" style={still ? undefined : { opacity }}>{text}</m.span>{' '}</>;
  const on = lit || still;
  const act = still ? {} : role === 'easy'
    ? { animate: { y: on ? '-0.12em' : '0.06em' }, transition: { type: 'spring' as const, stiffness: 46, damping: 7, mass: 1.3 } }
    : role === 'hard'
      ? {
          animate: on ? { y: '0em', scaleY: [1.08, 0.86, 1] } : { y: '-0.36em', scaleY: 1.08 },
          transition: on
            ? { y: { type: 'spring' as const, stiffness: 520, damping: 17, mass: 1.6 }, scaleY: { duration: 0.5, times: [0, 0.32, 1], ease: 'easeOut' as const } }
            : { duration: 0.5, ease: GLIDE },
        }
      : {};
  return (
    <>
      <m.span className={`lx-lit lx-idea-${role}`} style={still ? undefined : { opacity }} initial={false} {...act}>
        {text}
        {role === 'right' && (
          <m.span
            className="lx-idea-underline"
            aria-hidden="true"
            initial={false}
            animate={{ clipPath: on ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)' }}
            transition={{ duration: still ? 0 : 1, ease: GLIDE }}
          />
        )}
      </m.span>{' '}
    </>
  );
}
