# The landing page: one desk

The landing page is a desk at night, and it makes one claim: **everything on
the desk is a problem.** Each object in its pictures is named in a real problem
in the archive and is built to that problem's own figures.

| On the desk | Problem | Built to |
| --- | --- | --- |
| The lamp | AMC 12B 2023, Problem 21 | A shade that is the frustum of a cone: 6 in across the top, 12 in across the bottom, 3√3 in tall |
| The clock | AMC 12B 2025, Problem 16 | Started at midnight, stopped 2025 minutes later: it reads 9:45 |
| The dice | AMC 12B 2023, Problem 23 | *n* dice whose product takes 936 values: there are eleven |
| The coins | AIME I 2021, Problem 4 | 66 coins in three piles of 13, 21 and 32 |
| The cards | AIME I 2020, Problem 5 | Six cards, 1 2 5 3 4 6: lift the 5 and the rest are in order |
| The book | AIME I 2016, Problem 5 | 374 pages (187 leaves) |
| The coffee | AMC 12B 2025, Problem 1 | A large mug of pour-over |
| The rooks | AIME II 2016, Problem 13 | Six rooks on a 6 × 6 board, one in each row and column |
| The two circles | AMC 12A 2015, Problem 11 | Radius 2 and radius 3, with their four common tangents |
| The folded pentagon | AMC 12B 2023, Problem 25 | A paper pentagon, corners folded to the centre |
| The scratch sheet | IMO 1959, Problem 1 | The working, in pencil |
| The pile | the archive | 233 sheaves, one for each past paper, with a dated slip at each decade |

The pencils and the eraser are the only things that are not problems. The
headline says so: "The pencil is yours."

`src/components/landing/desk/objects.ts` is this table as data, and
`desk.test.ts` beside it checks every quoted problem against the archive,
character for character, and that each object's figures are right (that 2025
minutes after midnight is 9:45, that eleven dice give 936 products, and so on).

## How the pictures are made

The desk is not a photograph. It is a scene built at real size in Blender and
rendered with Cycles, Blender's path tracer: one bulb under a linen shade, and a
window. Three things make it read as a photograph rather than as a render:

- **Scanned surfaces.** Wood, linen, plaster and paper are photographs of the
  real material, from Poly Haven and ambientCG (CC0). So are the clock, the
  rooks and the pencils.
- **Wear.** Gloss is broken up by fingerprints and smears, edges are bevelled,
  paper lifts at its corners, the pile of papers is not square, and there are
  eraser crumbs where someone has been working.
- **A lens.** Real focal lengths and apertures at real distances, so depth of
  field falls where a camera's would; a little halation round the lamp; grain.

Nothing in the browser renders 3D. The page shows pictures: one camera move
that the scroll plays, frame by frame, and a still for everything else.

| Shot | What it is |
| --- | --- |
| `hero` | The opening move, 48 frames: across the room, up and over, down to the sheet under the lamp |
| `hero-tall` | The same desk for a screen held upright, 24 frames. It opens as a poster does, the lamp and the lit desk above and the dark front of the desk below for the words, and ends close enough over the sheet for the problem on it to be read |
| `morning` | The hero's first frame again, the next morning: lamp off, sun at the window |
| `lamp` `dice` `cards` `book` `clock` `mug` | A close plate of each object the page lets you try |
| `archive` | The pile of past papers, from low down |
| `tangents` `level` | A clean sheet, seen from straight above, for the page to draw on |

The page chooses between the two moves by the shape of the screen, not its
width: a screen taller than it is wide gets `hero-tall`. Either picture is
scaled to cover the screen, so some of it is off the edges on a screen of
another shape; both moves keep what matters in the middle of the frame.

The page draws on those last two itself. "Move the circle" and the placement
replay are SVG, laid over the photographed sheet where the camera measured it
to be and multiplied into it, the way graphite darkens paper. The citations in
the opening picture stay on their objects for the same reason: the render
writes down where each object is in every frame.

## Where things are

| Path | What it is |
| --- | --- |
| `scripts/studio/kit.py` | Scene, camera and light; scanned materials; fingerprints and scratches; paper |
| `scripts/studio/props.py` | Everything on the desk, each built to its problem's figures |
| `scripts/studio/desk.py` | The scene and its shots. Writes the pictures and, beside them, `<shot>.json`: where the labelled objects and the sheets are in each picture |
| `scripts/studio/print.ts` | The flat artwork: exam sheets typeset by KaTeX from the archive, pencil work, the coin's relief, the book's gold stamp |
| `scripts/studio/fetch_assets.py` | Downloads the scans |
| `scripts/studio/render-all.sh` | Renders every shot. Frames already on disk are skipped |
| `scripts/studio/encode.py` | Renders to WebP (two sizes) under `public/desk/`, and writes `desk/manifest.ts` (which pictures exist) and `desk/tracks.ts` (where the labelled objects are in every frame of the two moves) |
| `src/components/landing/desk/` | The frame player, the two generated files, the objects and their problems, the tangent geometry, and `poster.ts`, which lets the app's entry ask for the first picture before the page's code has arrived |
| `src/components/landing/sections/` | The page's sections |
| `src/styles/landing.css` | All of the page's styles |
| `src/assets/fonts/latin-modern/` | Latin Modern Roman 17, the headings' face, with its licence |
| `scripts/generate-icons.py` | Among the icons, the card a shared link shows: the first frame of the opening move, with the headline |

## Re-rendering

You need Blender's Python module (`pip install bpy==5.3.0`, Python 3.13),
NumPy, Pillow and Playwright's Chromium. Pick three directories outside the
repository: one for the scans, one for the printed artwork, one for the renders.

```bash
python scripts/studio/fetch_assets.py <assets>
```

```bash
npx tsx scripts/studio/print.ts <art>
```

```bash
scripts/studio/render-all.sh <assets> <art> <renders>
```

```bash
python scripts/studio/encode.py <renders>
```

Cycles renders on the CPU here: about three and a half minutes a frame on four
cores, so the whole set is some five hours. Both moves are rendered ends first,
then the middle, then the quarters, so what is on disk at any moment is a
usable, coarser version of the whole; `encode.py` and the page work with
whatever frames exist.

Every address the page asks a picture from ends in `?v=` and a digest of all
the pictures (`DESK_VERSION` in the manifest), so `vercel.json` and
`scripts/build-cloudflare.mjs` let browsers keep `/desk/` for good: a new
render is a new address.

The card a shared link shows (`public/og-image.png`) is the opening picture's
first frame with the headline set on it. After a new render, make it again and
bump the `?v=` on the two image tags in `index.html`:

```bash
python3 scripts/generate-icons.py
```

To look at a shot before a long run:

```bash
python scripts/studio/desk.py --assets <assets> --art <art> --out <dir> --shot dice --scale 0.4 --samples 40 --threshold 0.06
```

`--frames still` is a shot's first frame, `end` its last, and
`first:last:total` part of a sequence.

## Changing what is on the desk

1. Put the object and its problem in `desk/objects.ts`. The test will tell you
   if the quotation or the answer does not match the archive.
2. Build it in `props.py`, to the problem's figures, and place it in `desk.py`.
   Give it a point in `spots` if the opening picture should label it.
3. Render, encode, and check the page: the label positions and the sheet
   corners come from the render, so nothing on the page is placed by eye.
