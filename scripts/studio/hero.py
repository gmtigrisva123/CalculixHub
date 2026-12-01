"""
The hero: a still life on the page. An exam sheet with a real problem on it, a
gold medal on its ribbon, a sharpened pencil, two dice and a glass
dodecahedron, lit like a product shot and photographed from above the desk.
The camera rises from a low three-quarter view to look straight down at the
problem as the reader scrolls.
"""

import argparse
import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(__file__))

parser = argparse.ArgumentParser()
parser.add_argument('--assets', required=True)
parser.add_argument('--out', required=True)
parser.add_argument('--frames', default='still')
parser.add_argument('--width', type=int, default=1600)
parser.add_argument('--height', type=int, default=1000)
parser.add_argument('--samples', type=int, default=96)
args = parser.parse_args()
os.environ['STUDIO_ASSETS'] = args.assets

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
import studio as S  # noqa: E402

S.reset()
scene = S.render_settings(args.width, args.height, samples=args.samples)
S.world_hdri('studio_small_09.hdr', strength=0.42, rotation=math.radians(110))
S.area_light('Key', (-0.55, -0.35, 0.85), (0, 0, 0), 0.6, 17)
S.area_light('Fill', (0.7, -0.6, 0.45), (0, 0, 0), 0.9, 2.5, color=(0.9, 0.95, 1.0))
S.area_light('Rim', (0.25, 0.9, 0.5), (0, 0, 0.02), 0.4, 5)
S.floor()

sheet = S.exam_sheet('Sheet', S.asset('print', 'sheet-08.png'))
sheet.location = (0.005, 0.02, 0)
sheet.rotation_euler = (0, 0, math.radians(-5))

medal = S.medal(radius=0.034)
medal.location = (0.06, -0.008, 0.00025 + 0.0016)
medal.rotation_euler = (0, 0, math.radians(-25))
bpy.context.view_layer.update()
ring = medal.matrix_world @ Vector((0, 0.0378, 0))
# The two tails fall away to the right, off the sheet, clear of the problem, lying as dropped cloth does.
S.desk_ribbon('Ribbon-a', [(ring.x - 0.002, ring.y, 0.0007), (ring.x + 0.02, ring.y + 0.022, 0.0009), (ring.x + 0.075, ring.y + 0.03, 0.0005),
                           (ring.x + 0.19, ring.y + 0.01, 0.0003)], seed=3)
S.desk_ribbon('Ribbon-b', [(ring.x + 0.002, ring.y, 0.0012), (ring.x + 0.03, ring.y + 0.004, 0.0013), (ring.x + 0.09, ring.y - 0.012, 0.0005),
                           (ring.x + 0.2, ring.y - 0.04, 0.0003)], seed=8)

pencil = S.pencil()
pencil.location = (0.0, -0.09, 0.00025 + 0.0040 * math.cos(math.radians(30)))
pencil.rotation_euler = (0, 0, math.radians(18))

for name, location, rotation in [('Die-a', (-0.13, -0.03, 0.008), (0, 0, math.radians(24))), ('Die-b', (-0.105, -0.072, 0.008), (math.radians(90), 0, math.radians(-38)))]:
    die = S.die(name)
    die.location = location
    die.rotation_euler = rotation

crystal = S.convex('Dodecahedron', S.dodecahedron_points(0.03), bevel=0.0012, segments=3)
S.assign(crystal, S.glass('Honey glass', tint=(0.98, 0.78, 0.46)))
S.resting_on_face(crystal)
crystal.location.x, crystal.location.y = -0.135, 0.125

# The camera's path: from a low three-quarter view, framed so the still life sits right of centre and the
# headline has clear desk to its left, up and over to look straight down at the problem.
START = dict(location=(-0.045, -0.74, 0.6), target=(-0.068, 0.0, 0.0))
END = dict(location=(0.005, -0.1, 0.74), target=(0.0, 0.055, 0.0))


def ease(t):
    return t * t * (3 - 2 * t)


def place_camera(cam, t):
    k = ease(t)
    lerp = lambda a, b: tuple(x + (y - x) * k for x, y in zip(a, b))
    # Rise on an arc rather than a straight line, so the move feels like a crane, not a zoom.
    location = list(lerp(START['location'], END['location']))
    location[2] += math.sin(math.pi * k) * 0.06
    cam.location = location
    S.aim(cam, lerp(START['target'], END['target']))


cam = S.camera(START['location'], START['target'], lens=85, fstop=5.6)
cam.data.dof.focus_object = medal

os.makedirs(args.out, exist_ok=True)
if args.frames in ('still', 'end'):
    place_camera(cam, 1.0 if args.frames == 'end' else 0.0)
    scene.render.filepath = os.path.join(args.out, f'{args.frames}.png')
    start = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'rendered in {time.time() - start:.1f}s')
else:
    first, last, total = (int(x) for x in args.frames.split(':'))
    for frame in range(first, last + 1):
        target = os.path.join(args.out, f'{frame:03d}.png')
        if os.path.exists(target):
            continue
        place_camera(cam, frame / (total - 1))
        scene.render.filepath = target
        start = time.time()
        bpy.ops.render.render(write_still=True)
        print(f'frame {frame} rendered in {time.time() - start:.1f}s', flush=True)
