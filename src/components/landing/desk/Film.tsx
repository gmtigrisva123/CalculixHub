/**
 * The desk's photographs, as the page shows them.
 *
 * `Film` plays a camera move: a run of frames, one of which is on screen at a
 * time, chosen by a progress the scroll drives. It always shows a whole frame,
 * the nearest one that has arrived, and never a blend of two: a blend of two
 * camera positions doubles every edge, and the sheet of paper this move ends on
 * has to be readable. Frames come in the order that helps a hurried reader:
 * the one on screen, then the two ends, then the middle, then the quarters, so
 * a fast scroll finds a near frame early and the gaps fill in behind it.
 *
 * `Plate` is a single photograph, with the larger file offered to the screens
 * that can show it.
 */

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useMotionValueEvent, type MotionValue } from 'motion/react';
import { DESK, DESK_TRACKS, DESK_VERSION, type ShotName } from './manifest';

export const frameUrl = (shot: ShotName, size: 'l' | 's', frame: number) =>
  `/desk/${shot.replace('_', '-')}/${size}/${String(frame).padStart(3, '0')}.webp?v=${DESK_VERSION}`;
export const thumbUrl = (shot: ShotName) => `/desk/${shot.replace('_', '-')}/thumb.webp?v=${DESK_VERSION}`;

/** How many frames a move has along its whole length, rendered or not. */
export const moveLength = (shot: ShotName): number => DESK_TRACKS[shot]?.frames ?? (DESK[shot].frames[DESK[shot].frames.length - 1] ?? 0) + 1;

/** The frame to show for a position along the move: the nearest that has arrived, or none yet. */
export function nearestFrame(frames: readonly number[], position: number, arrived: (frame: number) => boolean): number | null {
  let best: number | null = null;
  for (const frame of frames) {
    if (!arrived(frame)) continue;
    if (best === null || Math.abs(frame - position) < Math.abs(best - position)) best = frame;
  }
  return best;
}

/** `first`, then the two ends, then midpoints of ever smaller gaps: every prefix covers the move evenly. */
export function loadOrder(frames: readonly number[], first: number): number[] {
  if (!frames.length) return [];
  const order: number[] = [];
  const seen = new Set<number>();
  const take = (index: number) => { if (!seen.has(index)) { seen.add(index); order.push(frames[index]); } };
  take(frames.reduce((best, frame, index) => (Math.abs(frame - first) < Math.abs(frames[best] - first) ? index : best), 0));
  take(0);
  take(frames.length - 1);
  let gaps: [number, number][] = [[0, frames.length - 1]];
  while (gaps.length) {
    const next: [number, number][] = [];
    for (const [a, b] of gaps) {
      if (b - a < 2) continue;
      const mid = Math.floor((a + b) / 2);
      take(mid);
      next.push([a, mid], [mid, b]);
    }
    gaps = next;
  }
  return order;
}

interface FilmProps {
  shot: ShotName;
  /** 0 to 1 along the move. */
  progress: MotionValue<number>;
  /** What the picture shows, for anyone who cannot see it. */
  alt: string;
  /** Told which frame is on screen whenever it changes, so labels can keep to the picture. */
  onFrame?: (frame: number) => void;
  className?: string;
}

export function Film({ shot, progress, alt, onFrame, className }: FilmProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const report = useRef(onFrame);
  report.current = onFrame;
  const state = useRef({ images: new Map<number, HTMLImageElement>(), ready: new Set<number>(), size: 's' as 'l' | 's', shown: -1, queued: false, generation: 0 });
  const frames = DESK[shot].frames;
  const length = moveLength(shot);

  const draw = () => {
    const s = state.current;
    s.queued = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const frame = nearestFrame(frames, progress.get() * (length - 1), candidate => s.ready.has(candidate));
    if (frame === null || frame === s.shown) return;
    const image = s.images.get(frame);
    const context = canvas.getContext('2d');
    if (!image || !context) return;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    s.shown = frame;
    canvas.dataset.ready = '1';
    report.current?.(frame);
  };
  const schedule = () => {
    if (state.current.queued) return;
    state.current.queued = true;
    requestAnimationFrame(draw);
  };

  useMotionValueEvent(progress, 'change', schedule);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !frames.length) return;
    const s = state.current;
    let alive = true;
    let near = false;

    const release = () => {
      s.generation += 1;
      for (const image of s.images.values()) image.src = '';
      s.images.clear();
      s.ready.clear();
    };

    const load = () => {
      if (s.images.size) return;
      const generation = ++s.generation;
      const order = loadOrder(frames, progress.get() * (length - 1));
      let cursor = 0;
      let running = 0;
      // The frame on screen comes alone, so nothing is queued ahead of it; then four at a time.
      const pump = () => {
        const width = s.ready.size ? 4 : 1;
        while (alive && generation === s.generation && running < width && cursor < order.length) {
          const frame = order[cursor++];
          const image = new Image();
          image.decoding = 'async';
          running += 1;
          const done = (ok: boolean) => {
            running -= 1;
            if (!alive || generation !== s.generation) return;
            if (ok) { s.ready.add(frame); schedule(); }
            pump();
          };
          image.onload = () => { void image.decode().then(() => done(true), () => done(true)); };
          image.onerror = () => done(false);
          image.src = frameUrl(shot, s.size, frame);
          s.images.set(frame, image);
        }
      };
      pump();
    };

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const wanted = box.width * density > DESK[shot].small[0] * 1.15 ? 'l' : 's';
      const [width, height] = wanted === 'l' ? DESK[shot].large : DESK[shot].small;
      // The canvas keeps the frames' own resolution; scaling to the screen happens once, in CSS.
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; s.shown = -1; }
      if (wanted !== s.size) {
        s.size = wanted;
        if (s.images.size) { release(); if (near) load(); }
      }
      schedule();
    };

    resize();
    const sizer = new ResizeObserver(resize);
    sizer.observe(canvas);
    // Near: within two screens. Far: more than four away, where the frames can be let go.
    const nearby = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; if (near) load(); }, { rootMargin: '200% 0px 200% 0px' });
    const distant = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) { release(); s.shown = -1; } }, { rootMargin: '400% 0px 400% 0px' });
    nearby.observe(canvas);
    distant.observe(canvas);

    return () => {
      alive = false;
      sizer.disconnect();
      nearby.disconnect();
      distant.disconnect();
      release();
      s.shown = -1;
    };
    // The player is rebuilt only when it is given another move to play.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shot]);

  const [width, height] = DESK[shot].large;
  return <canvas ref={canvasRef} className={className ? `lp-film-frames ${className}` : 'lp-film-frames'} role="img" aria-label={alt} width={width} height={height} />;
}

interface PlateProps {
  shot: ShotName;
  alt: string;
  /** How wide the picture is drawn, as the `sizes` attribute puts it. */
  sizes: string;
  className?: string;
  style?: CSSProperties;
  /** Fetch now and first: for the picture the page opens on. */
  eager?: boolean;
  frame?: number;
}

export function Plate({ shot, alt, sizes, className, style, eager = false, frame }: PlateProps) {
  const entry = DESK[shot];
  const index = frame ?? entry.frames[0] ?? 0;
  const image = useRef<HTMLImageElement>(null);
  // A photograph comes up out of the dark it is hung on rather than arriving all at once.
  const [arrived, setArrived] = useState(false);
  useEffect(() => { if (image.current?.complete && image.current.naturalWidth > 0) setArrived(true); }, [shot, index]);
  return (
    <img
      ref={image}
      className={className ? `lp-plate-image ${className}` : 'lp-plate-image'}
      data-arrived={arrived || undefined}
      onLoad={() => setArrived(true)}
      style={style}
      src={frameUrl(shot, 's', index)}
      srcSet={`${frameUrl(shot, 's', index)} ${entry.small[0]}w, ${frameUrl(shot, 'l', index)} ${entry.large[0]}w`}
      sizes={sizes}
      width={entry.large[0]}
      height={entry.large[1]}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      draggable={false}
    />
  );
}
