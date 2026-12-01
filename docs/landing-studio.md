# The landing page studio

Every object on the landing page is a photograph from a 3D studio: props built at
real size in Blender, lit like a product shot and rendered with Cycles, Blender's
path tracer. Some are single stills; others are short sequences that the scroll
plays (the camera rising over the desk in the hero, the exam sheets fanning out
in the archive, the medal turning at the close, the three solids of "not too
easy, not too hard, just right").

Nothing in the browser renders 3D. The page draws the frame for the current
scroll position on a canvas, cross-fading between neighbouring frames, so the
motion is continuous and costs no more than showing an image.

## Where things are

| Path | What it is |
| --- | --- |
| `scripts/studio/studio.py` | The prop library: materials, the pencil, dice, medal, ribbon, exam sheets, solids, staircase, balance, tiles, protractor. |
| `scripts/studio/{hero,solids,stairs,topics,archive,final}.py` | One script per scene: arranges props, sets the light and camera, renders. |
| `scripts/studio/print.ts` | Prints the flat artwork: exam sheets typeset by KaTeX, the medal's relief, the protractor scale. |
| `scripts/studio/render-all.sh` | Renders every scene in turn. Frames already on disk are skipped, so it can be resumed. |
| `scripts/studio/encode.py` | Turns renders into WebP (large and small) under `public/studio/` and writes `manifest.ts`. |
| `src/components/landing/studio/` | The page: the frame player and the sections that use the renders. |
| `src/components/landing/studio/sheets.ts` | The real archive problems printed on the sheets; a test checks them against the archive. |

## Re-rendering

You need Blender's Python module (`pip install bpy==5.3.0`, Python 3.13), Pillow,
fontTools and Playwright's Chromium. The assets are downloaded once:

- Studio HDRI `studio_small_09` and the wood scans `ash_veneer`,
  `black_walnut_veneer_01` and `japanese_cedar_planks` from
  [Poly Haven](https://polyhaven.com) (CC0), 2k, into `<assets>/`.
- The site's fonts converted to TTF for Blender into `<assets>/fonts/`
  (`Geist-SemiBold.ttf`, `GeistMono-Medium.ttf`, `Newsreader-Italic.ttf`).

Then:

```bash
npx tsx scripts/studio/print.ts <assets>/print
```

```bash
PY=<python with bpy> scripts/studio/render-all.sh <assets> <renders>
```

```bash
python scripts/studio/encode.py <renders>
```

Cycles renders on the CPU here; the whole set takes a few hours on four cores.
Each scene script also takes `--frames still` (or `end`) and small `--width`,
`--height` and `--samples` for a quick look before a full run.
