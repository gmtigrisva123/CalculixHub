/**
 * "Practise, compete, get unstuck": what an account is for, in four cards, each
 * with a photograph from the studio.
 */

import { Arrow, Rise, SplitText, useSpotlight } from '../kit';
import { frameUrl, stillUrl } from './FrameSequence';

interface Card {
  title: string;
  copy: string;
  action: string;
  href?: string;
  image: string;
  alt: string;
  tone: 'light' | 'dark';
}

const CARDS: Card[] = [
  {
    title: 'Find your level.',
    copy: 'A short quiz that adapts to every answer, then a starting point that fits.',
    action: 'Find my level',
    image: stillUrl('stairs', 's'),
    alt: 'The level staircase, from Foundation to Olympiad.',
    tone: 'light',
  },
  {
    title: 'Practise with hints and solutions.',
    copy: 'Try a problem, take a hint when you are stuck, then read the full solution.',
    action: 'Start practising',
    href: '/?auth=signup&tab=learn',
    image: frameUrl('archive', 's', 12),
    alt: 'Printed exam sheets fanned out on a desk.',
    tone: 'light',
  },
  {
    title: 'Compete in timed contests.',
    copy: 'Live contests in the Arena, against the clock and other students.',
    action: 'See the Arena',
    href: '/?auth=signup&tab=compete',
    image: frameUrl('final', 's', 20),
    alt: 'A gold medal on a navy ribbon.',
    tone: 'dark',
  },
  {
    title: 'A nudge, not the answer.',
    copy: 'Stuck? The tutor asks a guiding question, and the community is a post away.',
    action: 'Ask in the community',
    href: '/?auth=signup&tab=community',
    image: stillUrl('geometry', 's'),
    alt: 'A pencil beside a protractor and a glass solid.',
    tone: 'light',
  },
];

export default function Features({ onRegister }: { onRegister: () => void }) {
  return (
    <section className="st-features" id="workspace" data-tone="paper" aria-labelledby="st-features-title">
      <div className="lx-wrap">
        <header className="st-features-head">
          <SplitText as="h2" id="st-features-title" className="st-h2" text={'Practise, compete,\nget *unstuck.*'} />
          <Rise as="p" className="st-lead" delay={0.08}>Scratch paper beside every problem, and a countdown to the day of your contest.</Rise>
        </header>
        <div className="st-feature-grid">
          {CARDS.map((card, index) => <FeatureCard key={card.title} card={card} index={index} onRegister={onRegister} />)}
        </div>
      </div>
    </section>
  );
}

function FeatureCard({ card, index, onRegister }: { card: Card; index: number; onRegister: () => void }) {
  const ref = useSpotlight<HTMLAnchorElement & HTMLButtonElement>();
  const body = (
    <>
      <img className="st-feature-image" src={card.image} alt={card.alt} loading="lazy" decoding="async" draggable={false} />
      <span className="st-feature-text">
        <span className="st-feature-title">{card.title}</span>
        <span className="st-feature-copy">{card.copy}</span>
        <span className="st-feature-action">{card.action} <Arrow direction="right" size={15} /></span>
      </span>
    </>
  );
  const className = `st-feature lx-spot is-${card.tone} is-${index}`;
  return (
    <Rise delay={index * 0.06} y={40} panel>
      {card.href
        ? <a ref={ref} className={className} href={card.href} data-tone={card.tone === 'dark' ? 'ink' : undefined}>{body}</a>
        : <button ref={ref} type="button" className={className} onClick={onRegister}>{body}</button>}
    </Rise>
  );
}
