"""
"Not too easy. Not too hard. Just right." Three solids, each rendered on its
own as a slow turn, floating a few centimetres above the page with its shadow
below it: a plain white ceramic cube, a great stellated form in dark steel,
and a honey-glass dodecahedron.

    python scripts/studio/solids.py --assets <dir> --out <dir> --frames 0:19:20 [--only easy]
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import studio as S  # noqa: E402

args = S.cli(800, 800, 48)
import bpy  # noqa: E402

SOLIDS = {
    'easy': lambda: S.assign(S.box('Cube', (0.042, 0.042, 0.042), bevel=0.006, segments=6), S.ceramic('White ceramic', (0.88, 0.87, 0.84))),
    'hard': lambda: S.assign(S.great_stellated('Stellated', 0.017), S.principled('Dark steel', (0.16, 0.17, 0.19), Metallic=1.0, Roughness=0.22, Anisotropic=0.4)),
    'right': lambda: S.assign(S.convex('Dodecahedron', S.dodecahedron_points(0.03), bevel=0.0012), S.glass('Honey glass', tint=(0.98, 0.78, 0.46))),
}

for name, make in SOLIDS.items():
    if args.only and name != args.only:
        continue
    S.reset()
    S.render_settings(args.width, args.height, samples=args.samples)
    # A big softbox almost overhead, so the one shadow falls straight down under the floating solid.
    S.world_hdri('studio_small_09.hdr', strength=0.3, rotation=math.radians(110))
    S.area_light('Key', (-0.08, -0.12, 0.55), (0, 0, 0.05), 0.5, 7)
    S.area_light('Rim', (0.3, 0.35, 0.25), (0, 0, 0.05), 0.3, 2.5, shadow=False)
    S.floor()
    solid = make()
    holder = S.empty('Turn', (0, 0, 0.055))
    solid.parent = holder
    solid.rotation_euler = (math.radians(24), math.radians(12), 0)
    cam = S.camera((0, -0.36, 0.16), (0, 0, 0.042), lens=100, fstop=9)

    def pose(t, holder=holder):
        # A quarter turn over the whole scroll, with a slow lean, so each frame differs a little from the last.
        holder.rotation_euler = (0, 0, math.radians(90) * t)
        bpy.context.view_layer.update()

    S.render_sequence(args, pose, name)
