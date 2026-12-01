"""
Turns the desk's renders into what the landing page loads.

Every picture is finished the way a photograph is (a little halation round the
lamp, nothing else) and written twice as WebP: at the rendered size ('l') and
smaller ('s', for phones), under public/desk/<shot>/<size>/<frame>.webp. The
script then writes two files beside the page's code: desk/manifest.ts, how many
frames each shot has, how big they are and where the sheet lies in the two
pictures the page draws on; and desk/tracks.ts, where each labelled object is
in every frame of the two opening moves.

    python scripts/studio/encode.py <render-dir>

A shot that has not been rendered yet keeps its place in the manifest with no
frames, so the page still builds.

Nothing the page uses is touched until the whole run has succeeded: the
pictures are written to a folder beside public/desk and the two files to names
beside their own, and all three are put in place together at the end. A run
that is stopped half-way leaves the page exactly as it was.
"""

import hashlib
import json
import os
import re
import shutil
import sys

import numpy as np
from PIL import Image, ImageFilter

RENDERS = sys.argv[1]
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PUBLIC = os.path.join(ROOT, 'public', 'desk')
# Where this run writes; it becomes PUBLIC only once everything has been written.
STAGING = PUBLIC + '.new'
MANIFEST = os.path.join(ROOT, 'src', 'components', 'landing', 'desk', 'manifest.ts')
TRACKS = os.path.join(ROOT, 'src', 'components', 'landing', 'desk', 'tracks.ts')

# shot -> (rendered size, width of the small copy, WebP quality)
SHOTS = {
    'hero': ((1600, 1000), 960, 80),
    'hero-tall': ((810, 1440), 540, 80),
    'morning': ((1600, 1000), 960, 82),
    'lamp': ((1400, 1050), 760, 84),
    'dice': ((1400, 1050), 760, 84),
    'cards': ((1400, 1050), 760, 84),
    'book': ((1400, 1050), 760, 84),
    'clock': ((1400, 1050), 760, 84),
    'mug': ((1400, 1050), 760, 84),
    'archive': ((1120, 1680), 640, 84),
    'tangents': ((1800, 1200), 900, 86),
    'level': ((1800, 1200), 900, 86),
}
# Square crops of the six plates, for the strip the reader picks an object from: (shot, centre x, centre y, share of the height).
THUMBS = {'lamp': (0.50, 0.42, 0.86), 'dice': (0.47, 0.58, 0.80), 'cards': (0.52, 0.60, 0.78), 'book': (0.36, 0.60, 0.84), 'clock': (0.50, 0.48, 0.92),
          'mug': (0.46, 0.56, 0.90)}

digest = hashlib.sha256()


def finish(image):
    """Halation: the glow a bright source leaves in a lens and on film. Only what is nearly white spreads."""
    rgb = np.asarray(image.convert('RGB'), dtype=np.float32) / 255.0
    luma = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    hot = np.clip((luma - 0.86) / 0.14, 0.0, 1.0)[..., None] * rgb
    radius = max(2.0, image.width / 130.0)
    glow = np.asarray(Image.fromarray((hot * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius)), dtype=np.float32) / 255.0
    wide = np.asarray(Image.fromarray((hot * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius * 3.2)), dtype=np.float32) / 255.0
    bloom = glow * 0.30 + wide * 0.34
    bloom *= np.array([1.0, 0.86, 0.66], dtype=np.float32)  # warmer than the source, as halation is
    out = 1.0 - (1.0 - rgb) * (1.0 - np.clip(bloom, 0.0, 1.0))
    return Image.fromarray((np.clip(out, 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8))


def load(path):
    image = Image.open(path)
    if image.mode in ('I;16', 'I'):
        raise SystemExit(f'{path}: expected an RGB render')
    if image.mode == 'RGB' and getattr(image, 'bits', 8) == 8:
        return image
    # 16-bit RGB: Pillow hands it over as 8-bit already; nothing more to do.
    return image.convert('RGB')


def save(image, path, quality):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    image.save(path, 'WEBP', quality=quality, method=6)
    with open(path, 'rb') as handle:
        digest.update(handle.read())


def encode(source, shot, stem, small, quality):
    image = finish(load(source))
    width, height = image.size
    save(image, os.path.join(STAGING, shot, 'l', f'{stem}.webp'), quality)
    short = round(height * small / width)
    save(image.resize((small, short), Image.LANCZOS), os.path.join(STAGING, shot, 's', f'{stem}.webp'), quality)
    return image


files = os.listdir(RENDERS) if os.path.isdir(RENDERS) else []
if os.path.isdir(STAGING):
    shutil.rmtree(STAGING)
os.makedirs(STAGING)

manifest = {}
labels = {}
pages = {}
for shot, (size, small, quality) in SHOTS.items():
    key = shot.replace('-', '_')
    entry = {'frames': [], 'large': list(size), 'small': [small, round(size[1] * small / size[0])]}
    numbered = sorted(int(m.group(1)) for m in (re.fullmatch(rf'{re.escape(shot)}-(\d{{3}})\.png', f) for f in files) if m)
    if numbered:
        for frame in numbered:
            encode(os.path.join(RENDERS, f'{shot}-{frame:03d}.png'), shot, f'{frame:03d}', small, quality)
        entry['frames'] = numbered
        print(f'{shot}: {len(numbered)} frames')
    elif f'{shot}-still.png' in files:
        image = encode(os.path.join(RENDERS, f'{shot}-still.png'), shot, '000', small, quality)
        entry['frames'] = [0]
        if shot in THUMBS:
            cx, cy, share = THUMBS[shot]
            side = round(image.height * share)
            left = min(max(0, round(image.width * cx - side / 2)), image.width - side)
            top = min(max(0, round(image.height * cy - side / 2)), image.height - side)
            save(image.crop((left, top, left + side, top + side)).resize((240, 240), Image.LANCZOS), os.path.join(STAGING, shot, 'thumb.webp'), 80)
        print(f'{shot}: still')
    else:
        print(f'{shot}: not rendered')
    manifest[key] = entry
    track = os.path.join(RENDERS, f'{shot}.json')
    if os.path.exists(track):
        data = json.load(open(track))
        if 'labels' in data:
            # x and y per frame, to four places: a tenth of a pixel is closer than anyone can point.
            labels[key] = {'frames': data['frames'], 'points': {name: [[round(x, 4), round(y, 4)] for x, y, _ in points] for name, points in data['labels'].items()}}
        if 'page' in data:
            xs = [p[0] for p in data['page']]
            ys = [p[1] for p in data['page']]
            pages[key] = {'left': round(min(xs), 5), 'top': round(min(ys), 5), 'width': round(max(xs) - min(xs), 5), 'height': round(max(ys) - min(ys), 5)}

os.makedirs(os.path.dirname(MANIFEST), exist_ok=True)
with open(MANIFEST + '.new', 'w') as handle:
    handle.write('/**\n * The photographs of the desk. GENERATED by scripts/studio/encode.py: render, then run that,\n')
    handle.write(' * rather than editing this file.\n *\n')
    handle.write(' * A shot is a run of frames under /desk/<shot>/<l|s>/<000>.webp, rendered at `large` and\n')
    handle.write(' * scaled to `small`. `frames` lists the ones that exist; a still is a shot of one.\n */\n\n')
    handle.write('export interface DeskShot {\n  frames: readonly number[];\n  large: readonly [number, number];\n  small: readonly [number, number];\n}\n\n')
    handle.write(f'export const DESK = {json.dumps(manifest, indent=2)} as const satisfies Record<string, DeskShot>;\n\n')
    handle.write('export type ShotName = keyof typeof DESK;\n\n')
    handle.write('/** Changes whenever any picture does, so a cache never serves an old one under the same name. */\n')
    handle.write(f"export const DESK_VERSION = '{digest.hexdigest()[:10]}';\n\n")
    handle.write('/** Where the sheet lies in the pictures the page draws on, as shares of the picture. */\n')
    handle.write('export interface DeskPage {\n  left: number;\n  top: number;\n  width: number;\n  height: number;\n}\n\n')
    handle.write(f'export const DESK_PAGES: Partial<Record<ShotName, DeskPage>> = {json.dumps(pages, indent=2)};\n')

# The camera tracks are long, and only the opening picture's labels read them: they are a file of their
# own, so the few lines above can be carried by code that only needs to know which pictures exist.
with open(TRACKS + '.new', 'w') as handle:
    handle.write('/**\n * Where the labelled objects are in the opening moves. GENERATED by scripts/studio/encode.py.\n *\n')
    handle.write(' * For each move and each labelled object, a point per frame, measured from the camera: x from the left\n')
    handle.write(' * and y from the top of the picture, 0 to 1, for every frame of the move whether it was rendered or not.\n */\n\n')
    handle.write("import type { ShotName } from './manifest';\n\n")
    handle.write('export interface DeskTrack {\n  frames: number;\n  points: Record<string, readonly (readonly [number, number])[]>;\n}\n\n')
    handle.write(f'export const DESK_TRACKS: Partial<Record<ShotName, DeskTrack>> = {json.dumps(labels, separators=(",", ":"))};\n')

# Everything is written. Put the pictures and the two files that describe them in place together.
if os.path.isdir(PUBLIC):
    shutil.rmtree(PUBLIC)
os.replace(STAGING, PUBLIC)
os.replace(MANIFEST + '.new', MANIFEST)
os.replace(TRACKS + '.new', TRACKS)
print(f'wrote {os.path.relpath(PUBLIC, ROOT)}, {os.path.relpath(MANIFEST, ROOT)} and {os.path.relpath(TRACKS, ROOT)}')
