import { MARK_DOT, MARK_DOT_FILL, MARK_PATH, MARK_STROKE, MARK_VIEWBOX } from './brand';

/**
 * The CalculixHub mark: the stroke in whatever colour the surrounding text is,
 * the point in the surface's amber (`--brand-dot`). The size is the caller's to
 * set (the parent's CSS, or `className`); the mark fills it.
 */
export default function BrandLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={MARK_VIEWBOX} fill="none" aria-hidden="true" focusable="false">
      <path d={MARK_PATH} stroke="currentColor" strokeWidth={MARK_STROKE} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={MARK_DOT.cx} cy={MARK_DOT.cy} r={MARK_DOT.r} style={{ fill: MARK_DOT_FILL }} />
    </svg>
  );
}
