"""
The archive: twelve real exam sheets, IMO 1959 to AMC 12A 2024, in a loose
stack that fans out across the desk like a hand of cards as the reader
scrolls, each one showing its contest, its year and its problem.

    python scripts/studio/archive.py --assets <dir> --out <dir> --frames 0:35:36
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import studio as S  # noqa: E402

args = S.cli(1600, 1000, 40)
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

S.reset()
S.render_settings(args.width, args.height, samples=args.samples)
# White paper on a pale page needs less exposure than the other scenes and a lower light from the side,
# so the paper keeps its tone and every sheet throws a thin shadow on the one beneath it.
bpy.context.scene.view_settings.exposure = 0.0
S.world_hdri('studio_small_09.hdr', strength=0.3, rotation=math.radians(110))
S.area_light('Key', (-0.62, -0.2, 0.42), (0, 0.02, 0), 0.32, 15)
S.area_light('Fill', (0.2, -0.7, 0.7), (0, 0.02, 0), 0.8, 3)
S.area_light('Rim', (0.4, 0.6, 0.5), (0, 0.05, 0), 0.5, 3)
S.floor()

PIVOT = Vector((0.0, -0.3, 0.0))
COUNT = 12
sheets = []
for index in range(COUNT):
    sheet = S.exam_sheet(f'Sheet-{index}', S.asset('print', f'sheet-{index:02d}.png'), curl=0.003 + 0.0011 * (index % 3), ink=2.2)
    holder = S.empty(f'Hold-{index}', tuple(PIVOT))
    sheet.parent = holder
    sheet.location = Vector((0, 0.02, 0)) - PIVOT + Vector((0, 0, index * 0.00022))
    sheets.append(holder)

cam = S.camera((0.0, -0.66, 0.78), (0.0, 0.02, 0.0), lens=50, fstop=7)


def pose(t):
    k = S.ease(t)
    for index, holder in enumerate(sheets):
        offset = index - (COUNT - 1) / 2
        # A slightly untidy stack opens into a fan of about seventy degrees.
        jitter = math.sin(index * 2.3) * 1.2
        holder.rotation_euler = (0, 0, math.radians(-(offset * 6.2 * k + jitter * (1 - k))))
    bpy.context.view_layer.update()


S.render_sequence(args, pose)
