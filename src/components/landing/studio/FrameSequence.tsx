/**
 * A Cycles-rendered sequence, played by the scroll.
 *
 * The studio's renders are photographs of a scene that moves: a camera that
 * rises over the desk, a fan of exam sheets that opens, a medal that turns.
 * Each is a run of frames, and this component shows the one the reader has
 * scrolled to, on a canvas. Between two frames it shows both, weighted by how
 * far between them the reader is (an exact cross-fade, added in premultiplied
 * light), so the picture moves continuously rather than in steps. Once the
 * scroll comes to rest the picture glides the last fraction onto the nearer
 * frame: a blend of two frames is right in motion, but held still it shows
 * fine detail, like the type on the exam sheet, twice.
 *
 * Loading is in the reader's favour. The frame for the current position is
 * fetched first; then the rest in halving order (first, last, middle,
 * quarters, ...), so a fast scroll finds a near frame early and the gaps fill
 * in behind it. A sequence two screens from view is not loaded at all, and one
 * left far behind lets its frames go, to keep memory for the screen in front.
 */

import { useEffect, useRef } from 'react';
import { useMotionValueEvent, type MotionValue } from 'motion/react';
import { STUDIO, STUDIO_VERSION, type StudioName } from './manifest';

/** 0, n-1, then midpoints of ever smaller gaps: every prefix of this order covers the run evenly. */
export function halvingOrder(count: number): number[] {
  if (count <= 0) return [];
  const order: number[] = [0];
  const seen = new Set(order);
  if (count > 1) { order.push(count - 1); seen.add(count - 1); }
  let gaps: [number, number][] = [[0, count - 1]];
  while (gaps.length) {
    const next: [number, number][] = [];
    for (const [a, b] of gaps) {
      if (b - a < 2) continue;
      const mid = Math.floor((a + b) / 2);
      if (!seen.has(mid)) { order.push(mid); seen.add(mid); }
      next.push([a, mid], [mid, b]);
    }
    gaps = next;
  }
  return order;
}

/** The two loaded frames to show for a fractional position, and how much of the second. */
export function framesAt(position: number, loaded: (index: number) => boolean, count: number): { a: number; b: number; mix: number } | null {
  const at = Math.max(0, Math.min(count - 1, position));
  const low = Math.floor(at);
  const high = Math.min(count - 1, low + 1);
  if (loaded(low) && loaded(high)) return { a: low, b: high, mix: at - low };
  // Something nearer than nothing: the closest frame that has arrived.
  for (let reach = 0; reach < count; reach += 1) {
    for (const index of [Math.round(at) - reach, Math.round(at) + reach]) {
      if (index >= 0 && index < count && loaded(index)) return { a: index, b: index, mix: 0 };
    }
  }
  return null;
}

/** How long the scroll must stay still before the picture settles, and how long settling takes. */
const REST_MS = 140;
const SETTLE_MS = 260;

export const frameUrl = (name: StudioName, size: 'l' | 's', index: number) => `/studio/${name}/${size}/${String(index).padStart(3, '0')}.webp?v=${STUDIO_VERSION}`;
export const stillUrl = (name: StudioName, size: 'l' | 's') => `/studio/${name}/${size}/still.webp?v=${STUDIO_VERSION}`;

interface FrameSequenceProps {
  name: StudioName;
  /** 0 to 1 through the sequence. */
  progress: MotionValue<number>;
  /** What the picture shows, for anyone who cannot see it. */
  label: string;
  className?: string;
  /** Load at once instead of when near the screen: for the first screen. */
  eager?: boolean;
}

export default function FrameSequence({ name, progress, label, className, eager = false }: FrameSequenceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    images: [] as (HTMLImageElement | null)[],
    ready: [] as boolean[],
    size: 's' as 'l' | 's',
    queued: false,
    near: eager,
    generation: 0,
    /** The fractional frame drawn: the scroll's while it moves, then eased onto a whole frame. */
    position: Math.round(progress.get() * (STUDIO[name].frames - 1)),
    idle: 0,
    settling: 0,
  });
  const sequence = STUDIO[name];
  const count = sequence.frames;

  const draw = () => {
    const s = state.current;
    s.queued = false;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pick = framesAt(s.position, index => s.ready[index], count);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!pick) return;
    const first = s.images[pick.a];
    if (!first) return;
    // The first picture fades in (see .st-frames), rather than popping onto an empty stage.
    if (!canvas.dataset.ready) canvas.dataset.ready = '1';
    if (pick.mix < 0.002 || pick.a === pick.b) {
      ctx.drawImage(first, 0, 0, canvas.width, canvas.height);
      return;
    }
    // (1 - m)·A + m·B, exactly: the second frame is added, not laid over the first.
    ctx.globalAlpha = 1 - pick.mix;
    ctx.drawImage(first, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = pick.mix;
    ctx.drawImage(s.images[pick.b]!, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };

  const schedule = () => {
    const s = state.current;
    if (s.queued) return;
    s.queued = true;
    requestAnimationFrame(draw);
  };

  /** At rest between two frames: ease onto the nearer one, or jump there when motion is reduced. */
  const settle = () => {
    const s = state.current;
    const from = s.position;
    const to = Math.round(from);
    if (Math.abs(to - from) < 0.002) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      s.position = to;
      schedule();
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / SETTLE_MS);
      s.position = from + (to - from) * (1 - (1 - t) ** 3);
      draw();
      s.settling = t < 1 ? requestAnimationFrame(step) : 0;
    };
    s.settling = requestAnimationFrame(step);
  };

  useMotionValueEvent(progress, 'change', value => {
    const s = state.current;
    cancelAnimationFrame(s.settling);
    window.clearTimeout(s.idle);
    s.position = value * (count - 1);
    schedule();
    s.idle = window.setTimeout(settle, REST_MS);
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const s = state.current;
    let alive = true;

    const release = () => {
      s.generation += 1;
      for (const image of s.images) if (image) image.src = '';
      s.images = [];
      s.ready = [];
    };

    const load = () => {
      if (s.images.length) return;
      const generation = ++s.generation;
      s.images = new Array(count).fill(null);
      s.ready = new Array(count).fill(false);
      const first = Math.round(s.position);
      const order = [first, ...halvingOrder(count).filter(index => index !== first)];
      let cursor = 0;
      let running = 0;
      // The frame on screen comes alone, so it is not queued behind the others; then four at a time.
      const pump = () => {
        const width = s.ready.some(Boolean) ? 4 : 1;
        while (alive && generation === s.generation && running < width && cursor < order.length) {
          const index = order[cursor++];
          const image = new Image();
          image.decoding = 'async';
          running += 1;
          image.onload = () => {
            void image.decode().catch(() => undefined).then(() => {
              running -= 1;
              if (!alive || generation !== s.generation) return;
              s.ready[index] = true;
              schedule();
              pump();
            });
          };
          image.onerror = () => { running -= 1; pump(); };
          image.src = frameUrl(name, s.size, index);
          s.images[index] = image;
        }
      };
      pump();
    };

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const wanted = box.width * dpr > sequence.small[0] * 1.15 ? 'l' : 's';
      const [w, h] = wanted === 'l' ? sequence.large : sequence.small;
      // The canvas keeps the frames' own resolution: scaling happens once, in CSS, on the GPU.
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (wanted !== s.size) {
        s.size = wanted;
        if (s.images.length) { release(); if (s.near) load(); }
      }
      schedule();
    };

    resize();
    const sizer = new ResizeObserver(resize);
    sizer.observe(canvas);

    // Near: within two screens. Far: more than four away, where the frames can be let go.
    const nearby = new IntersectionObserver(([entry]) => {
      s.near = entry.isIntersecting;
      if (s.near) load();
    }, { rootMargin: '200% 0px 200% 0px' });
    const distant = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !eager) release();
    }, { rootMargin: '400% 0px 400% 0px' });
    nearby.observe(canvas);
    distant.observe(canvas);
    if (eager) load();

    return () => {
      alive = false;
      cancelAnimationFrame(s.settling);
      window.clearTimeout(s.idle);
      sizer.disconnect();
      nearby.disconnect();
      distant.disconnect();
      release();
    };
    // The sequence is fixed for the life of the component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  return (
    <canvas
      ref={canvasRef}
      className={className ? `st-frames ${className}` : 'st-frames'}
      role="img"
      aria-label={label}
      style={{ aspectRatio: `${sequence.large[0]} / ${sequence.large[1]}` }}
    />
  );
}

interface StillProps {
  name: StudioName;
  alt: string;
  className?: string;
  eager?: boolean;
}

/** A single studio render, with the large file offered to screens that can show it. */
export function Still({ name, alt, className, eager = false }: StillProps) {
  const sequence = STUDIO[name];
  return (
    <img
      className={className ? `st-still ${className}` : 'st-still'}
      src={stillUrl(name, 's')}
      srcSet={`${stillUrl(name, 's')} ${sequence.small[0]}w, ${stillUrl(name, 'l')} ${sequence.large[0]}w`}
      sizes="(max-width: 760px) 92vw, 50vw"
      width={sequence.large[0]}
      height={sequence.large[1]}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
    />
  );
}
