"""
The level staircase: four ceramic steps, Foundation to Olympiad, each engraved
with its level and the contest it means, and the yellow ball that stands for
the learner.

The steps are rendered once. The ball is rendered alone in the same light,
from the same camera, and the page moves it from step to step as the engine's
estimate moves. So that it lands on the steps exactly, this script also writes
where each step's top is in the picture: stairs.json.

    python scripts/studio/stairs.py --assets <dir> --out <dir>
"""

import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import studio as S  # noqa: E402

args = S.cli(1600, 1100, 64)
import bpy  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402
from mathutils import Vector  # noqa: E402

S.reset()
scene = S.render_settings(args.width, args.height, samples=args.samples)
S.world_hdri('studio_small_09.hdr', strength=0.35, rotation=math.radians(80))
S.area_light('Key', (-0.35, -0.15, 0.6), (0, 0, 0.05), 0.5, 6)
S.area_light('Rim', (0.45, 0.3, 0.35), (0, 0, 0.05), 0.4, 3)
S.floor()
stairs = S.staircase()
ball = S.marker_ball()
ball.location = (S.step_x(2), 0, S.step_top(2) + 0.011)
cam = S.camera((-0.17, -0.55, 0.31), (0.012, 0.0, 0.035), lens=50, fstop=11)

if args.frames in ('still', 'all'):
    ball.hide_render = True
    scene.render.filepath = os.path.join(args.out, 'stairs.png')
    bpy.ops.render.render(write_still=True)
    ball.hide_render = False

    # The ball alone: everything else holds out of the picture but still lights it and casts onto it.
    # The floor goes too: with the steps hidden it would show their shadows. The page draws the ball's own.
    for obj in bpy.data.objects:
        if obj.type in ('MESH', 'FONT') and obj is not ball:
            obj.visible_camera = False
        if obj.name == 'Floor':
            obj.hide_render = True
    scene.render.filepath = os.path.join(args.out, 'ball.png')
    bpy.ops.render.render(write_still=True)

    # Where each step's top runs in the picture, and how big the ball is there, in pixels.
    width, height = scene.render.resolution_x, scene.render.resolution_y

    def pixel(point):
        co = world_to_camera_view(scene, cam, Vector(point))
        return [round(co.x * width, 2), round((1 - co.y) * height, 2)]

    steps = []
    for index in range(4):
        top = S.step_top(index)
        half = S.STEP_W / 2 - 0.016
        centre = (S.step_x(index), 0.0, top + 0.011)
        radius = abs(pixel((centre[0], 0, top + 0.022))[1] - pixel(centre)[1])
        steps.append({
            'left': pixel((S.step_x(index) - half, 0.0, top + 0.011)),
            'right': pixel((S.step_x(index) + half, 0.0, top + 0.011)),
            'floor': pixel((S.step_x(index), 0.0, top)),
            'radius': round(radius, 2),
        })
    ball_pixel = pixel(tuple(ball.location))
    with open(os.path.join(args.out, 'stairs.json'), 'w') as handle:
        json.dump({'width': width, 'height': height, 'ball': {'centre': ball_pixel, 'step': 2}, 'steps': steps}, handle, indent=2)
    print('stairs rendered')
