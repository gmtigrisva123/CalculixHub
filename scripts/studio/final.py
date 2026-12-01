"""
The close: the gold medal hanging on its ribbon, turning slowly towards the
reader as the last section scrolls into view. Rendered on its own, with no
floor, for the dark closing stage.

    python scripts/studio/final.py --assets <dir> --out <dir> --frames 0:29:30
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import studio as S  # noqa: E402

args = S.cli(1000, 1250, 48)
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

S.reset()
S.render_settings(args.width, args.height, samples=args.samples)
S.world_hdri('studio_small_09.hdr', strength=0.25, rotation=math.radians(140))
S.area_light('Key', (-0.35, -0.45, 0.25), (0, 0, 0), 0.4, 7)
S.area_light('Rim-left', (-0.4, 0.3, 0.15), (0, 0, 0), 0.25, 9, color=(1.0, 0.9, 0.75))
S.area_light('Rim-right', (0.4, 0.25, 0.3), (0, 0, 0.02), 0.25, 7, color=(0.8, 0.9, 1.0))

turn = S.empty('Turn')
medal = S.medal(radius=0.034)
medal.rotation_euler = (math.radians(90), 0, 0)
medal.parent = turn
ring = Vector((0, 0, 0.0378))
for side in (-1, 1):
    tail = S.hanging_ribbon(f'Tail-{side}', (side * 0.05, 0.004, 0.24), (side * 0.003, 0.0, ring.z + 0.003))
    tail.parent = turn

cam = S.camera((0.0, -0.42, 0.06), (0.0, 0.0, 0.036), lens=85, fstop=5.6)
cam.data.dof.focus_object = medal


def pose(t):
    turn.rotation_euler = (0, 0, math.radians(-38 + 58 * S.ease(t)))
    bpy.context.view_layer.update()


S.render_sequence(args, pose)
