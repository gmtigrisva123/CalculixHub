/**
 * "Every past paper": twelve real exam sheets, IMO 1959 to AMC 12A 2024,
 * fanning out across the desk as the reader scrolls. A Cycles sequence; the
 * sheets are printed with their actual problems, typeset by KaTeX.
 */

import { useRef } from 'react';
import { m } from 'motion/react';
import { ARCHIVE_FIGURES } from '../archiveFigures';
import { Arrow, CountUp, Magnetic, Rise, SplitText } from '../kit';
import FrameSequence from './FrameSequence';
import { usePinProgress, useScrollRange } from './scroll';

export default function ArchiveStudio() {
  const ref = useRef<HTMLElement>(null);
  const { raw, smooth } = usePinProgress(ref);
  const fan = useScrollRange(smooth, [0.04, 0.82], [0, 1]);
  const lift = useScrollRange(raw, [0, 0.3], ['6vh', '0vh']);

  return (
    <section ref={ref} className="st-archive" id="archive" data-tone="paper" aria-labelledby="st-archive-title">
      <div className="st-pin st-archive-pin">
        <div className="st-archive-copy">
          <SplitText as="h2" id="st-archive-title" className="st-h2" text={'Every past paper,\nfrom *AMC to IMO.*'} />
          <Rise as="p" className="st-lead" delay={0.08}>
            {ARCHIVE_FIGURES.firstYear} to {ARCHIVE_FIGURES.lastYear}. Take a whole paper against the clock, or one problem at a time.
          </Rise>
          <dl className="st-figures">
            <div><dt>problems</dt><dd><CountUp value={ARCHIVE_FIGURES.problems} /></dd></div>
            <div><dt>past papers</dt><dd><CountUp value={ARCHIVE_FIGURES.papers} delay={0.08} /></dd></div>
            <div><dt>proof problems</dt><dd><CountUp value={ARCHIVE_FIGURES.proofs} delay={0.16} /></dd></div>
          </dl>
          <ul className="st-families">
            {ARCHIVE_FIGURES.families.map(family => (
              <li key={family.family}><b>{family.family}</b><span>{family.format}</span><span className="lx-tabular">{family.problems}</span></li>
            ))}
          </ul>
          <Magnetic>
            <a className="lx-btn lx-btn-ink" href="/?auth=signup&tab=archive">
              <span>Open the archive</span>
              <span className="lx-btn-icon" aria-hidden="true"><Arrow /></span>
            </a>
          </Magnetic>
        </div>
        <m.div className="st-archive-picture" style={{ y: lift }}>
          <FrameSequence
            name="archive"
            progress={fan}
            label="Twelve printed exam sheets, from IMO 1959 to AMC 12A 2024, spreading out across a desk like a hand of cards."
          />
        </m.div>
      </div>
    </section>
  );
}
