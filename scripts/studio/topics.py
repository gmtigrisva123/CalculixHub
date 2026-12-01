"""
The four topics, one still each: a brass balance (algebra), a glass
icosahedron on a clear protractor (geometry), a pair of dice (combinatorics)
and ash tiles burnt with the first primes (number theory).

    python scripts/studio/topics.py --assets <dir> --out <dir> [--only algebra]
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import studio as S  # noqa: E402

args = S.cli(1200, 1200, 64)
import bpy  # noqa: E402


def algebra():
    S.balance()
    return S.camera((-0.12, -0.74, 0.3), (0, 0, 0.115), lens=85, fstop=11)


def geometry():
    plate = S.protractor()
    plate.rotation_euler = (0, 0, math.radians(-12))
    crystal = S.convex('Icosahedron', S.icosahedron_points(0.03), bevel=0.0012)
    S.assign(crystal, S.glass('Clear glass', tint=(0.86, 0.95, 1.0)))
    S.resting_on_face(crystal)
    crystal.location.x, crystal.location.y = 0.062, 0.035
    pencil = S.pencil()
    pencil.location = (-0.01, -0.035, 0.0035)
    pencil.rotation_euler = (0, 0, math.radians(-24))
    return S.camera((0.02, -0.4, 0.33), (0.0, 0.015, 0.01), lens=85, fstop=8)


def combinatorics():
    for index, (location, rotation) in enumerate([((-0.014, 0.004, 0.008), (0, 0, 0.4)), ((0.016, -0.012, 0.008), (math.radians(90), 0, -0.3)),
                                                  ((0.004, 0.024, 0.032), (math.radians(36), math.radians(28), 0.9))]):
        die = S.die(f'Die-{index}')
        die.location = location
        die.rotation_euler = rotation
    return S.camera((0.0, -0.3, 0.16), (0.0, 0.004, 0.016), lens=100, fstop=8)


def number_theory():
    S.prime_tiles()
    return S.camera((0.0, -0.48, 0.14), (0.0, 0.03, 0.016), lens=85, fstop=9)


SCENES = {'algebra': algebra, 'geometry': geometry, 'combinatorics': combinatorics, 'number-theory': number_theory}

for name, build in SCENES.items():
    if args.only and name != args.only:
        continue
    S.reset()
    scene = S.render_settings(args.width, args.height, samples=args.samples)
    S.world_hdri('studio_small_09.hdr', strength=0.45, rotation=math.radians(110))
    S.area_light('Key', (-0.4, -0.35, 0.6), (0, 0, 0.05), 0.5, 9)
    S.area_light('Rim', (0.35, 0.4, 0.35), (0, 0, 0.05), 0.4, 4)
    S.floor()
    build()
    scene.render.filepath = os.path.join(args.out, f'{name}.png')
    bpy.ops.render.render(write_still=True)
    print(f'{name} rendered', flush=True)
