/**
 * The close, on a dark stage: the gold medal on its ribbon turns towards the
 * reader as the section scrolls by, beside the invitation.
 */

import { useRef } from 'react';
import { Arrow, Rise, SplitText, useSpotlight } from '../kit';
import FrameSequence from './FrameSequence';
import { usePinProgress, useScrollRange } from './scroll';

export default function FinalStudio({ onRegister }: { onRegister: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const { smooth } = usePinProgress(ref);
  const turn = useScrollRange(smooth, [0, 0.9], [0, 1]);

  return (
    <section ref={ref} className="st-final" id="begin" data-tone="ink" aria-labelledby="st-final-title">
      <div className="st-pin st-final-pin">
        <div className="st-final-medal">
          <FrameSequence name="final" progress={turn} label="A gold medal hanging from a navy and gold ribbon, turning towards you." />
        </div>
        <div className="st-final-copy">
          <SplitText as="h2" id="st-final-title" className="st-h2" text={'You’re allowed\nto *not know yet.*'} />
          <Rise as="p" className="st-lead">Cross things out. Try a smaller case. Come back tomorrow.</Rise>
          <div className="st-paths">
            <PathCard title="Try a problem" copy="Pick one and give it a go." action="Open practice" href="/?auth=signup&tab=learn" />
            <PathCard title="Find your level" copy="A quiz that adapts as you answer." action="Create a free account" onClick={onRegister} featured />
          </div>
        </div>
      </div>
    </section>
  );
}

interface PathCardProps {
  title: string;
  copy: string;
  action: string;
  href?: string;
  onClick?: () => void;
  featured?: boolean;
}

function PathCard({ title, copy, action, href, onClick, featured = false }: PathCardProps) {
  const ref = useSpotlight<HTMLAnchorElement & HTMLButtonElement>();
  const body = (
    <>
      <span className="st-path-title">{title}<span className="st-path-icon" aria-hidden="true"><Arrow size={18} /></span></span>
      <span className="st-path-copy">{copy}</span>
      <span className="st-path-action">{action} <Arrow direction="right" size={15} /></span>
    </>
  );
  const className = featured ? 'st-path lx-spot is-featured' : 'st-path lx-spot';
  return href
    ? <a ref={ref} className={className} href={href}>{body}</a>
    : <button ref={ref} type="button" className={className} onClick={onClick}>{body}</button>;
}
