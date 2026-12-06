/**
 * Typeset mathematics, fetched only when it is about to be read.
 *
 * The typesetter is the largest thing the landing page uses and nothing above
 * the fold needs it, so it is not part of the page's own code: it is asked for
 * when a block of mathematics comes near the screen. Until it arrives the block
 * holds its place with the plain source, dimmed, so nothing jumps.
 */

import { Suspense, lazy, useRef, type ElementType } from 'react';
import { useOnScreen } from './ui';

const MathText = lazy(() => import('../MathText'));

export default function Maths({ text, className, as: Tag = 'div' }: { text: string; className?: string; as?: ElementType }) {
  const ref = useRef<HTMLElement>(null);
  const near = useOnScreen(ref, { margin: '900px 0px', once: true });
  const waiting = <span className="lx-maths-wait">{text.replace(/\$\$?|\\\(|\\\)|\\\[|\\\]/g, '')}</span>;
  return (
    <Tag ref={ref} className={className}>
      {near ? <Suspense fallback={waiting}><MathText text={text} /></Suspense> : waiting}
    </Tag>
  );
}
