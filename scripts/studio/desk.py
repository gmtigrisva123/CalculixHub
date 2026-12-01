"""
The desk, and its photographs.

One scene, built once, shot from several cameras: the long move that opens the
page, a close plate of each object the page lets you try, the two sheets the
page draws on, the pile of past papers, and the same desk the next morning.
Because every shot is of the same room under the same lamp, they agree with
one another the way photographs of one place do.

    python scripts/studio/desk.py --assets <dir> --art <dir> --out <dir> --shot hero --frames 0:47:48

--frames is `still` for a shot's first frame, `end` for its last, or
first:last:total for part of a sequence. Frames already on disk are skipped,
so a long render can be stopped and picked up again. Beside the pictures the
script writes <shot>.json: where in each picture the things the page points at
are (the labels that follow the objects, the corners of a sheet the page draws
on), measured from the camera rather than by eye.
"""

import argparse
import json
import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(__file__))

parser = argparse.ArgumentParser()
parser.add_argument('--assets', required=True)
parser.add_argument('--art', required=True)
parser.add_argument('--out', required=True)
parser.add_argument('--shot', default='hero')
parser.add_argument('--frames', default='still')
parser.add_argument('--samples', type=int, default=None)
parser.add_argument('--threshold', type=float, default=None)
parser.add_argument('--scale', type=float, default=1.0, help='render at a fraction of the shot size, for a quick look')
parser.add_argument('--track-only', action='store_true', help='write the json and render nothing')
parser.add_argument('--white', type=float, default=None, help='try another white balance, in kelvin')
parser.add_argument('--count', type=int, default=None, help='stop after rendering this many frames')
args = parser.parse_args()
os.environ['STUDIO_ASSETS'] = args.assets
os.environ['STUDIO_ART'] = args.art

import bpy  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402
from mathutils import Vector  # noqa: E402

import kit as K  # noqa: E402
import props as P  # noqa: E402

# What the camera calls white, by the light it is under.
WHITE = {'night': 4700.0, 'morning': 6000.0}
DEPTH = 0.9
WALL_Y = DEPTH / 2 + 0.035
LAMP = (0.335, 0.215)
EXAM = (0.145, -0.075)


def build(shot):
    """Everything on the desk. Returns the points the page labels, and the objects a shot may re-dress."""
    spots, stage = {}, {}
    P.desk(1.8, DEPTH)
    P.wall(WALL_Y)

    lamp, bulb = P.lamp()
    lamp.location = (*LAMP, 0.0)
    lamp.rotation_euler = (0, 0, math.radians(-25))
    spots['lamp'] = (LAMP[0] - 0.03, LAMP[1] - 0.11, 0.300 + P.SHADE_HEIGHT * 0.55)
    P.cord([(LAMP[0] + 0.06, LAMP[1] + 0.06, 0.004), (0.46, 0.33, 0.003), (0.50, 0.40, 0.003), (0.47, DEPTH / 2 - 0.004, 0.002), (0.46, DEPTH / 2 + 0.02, -0.06),
            (0.47, DEPTH / 2 + 0.028, -0.4)])
    stage['bulb'] = bulb

    clock, dial = P.clock(9, 45, 22)
    clock.location = (-0.12, 0.235, 0.0)
    clock.rotation_euler = (0, 0, math.radians(31))
    bpy.context.view_layer.update()
    spots['clock'] = tuple(clock.matrix_world @ Vector(dial))
    stage['clock'] = clock

    # The paper under the lamp: the problem itself, on top of what has been tried.
    scratch = P.sheet('Scratch', K.paper_material('Scratch paper', K.art('sheet-scratch.png'), gloss_of_ink=0.2), seed=5, lifts=(0.0005, 0.0, 0.0, 0.0035))
    scratch.location = (0.03, -0.02, 0.0)
    K.turn(scratch, 9)
    circles = P.sheet('Circles', K.paper_material('Circles paper', K.art('sheet-circles.png'), gloss_of_ink=0.25), seed=8, lifts=(0.0, 0.003, 0.0012, 0.0))
    circles.location = (0.345, -0.10, 0.0009)
    K.turn(circles, -13)
    spots['circles'] = (0.365, -0.07, 0.002)
    exam = P.sheet('Exam', K.paper_material('Exam paper', K.art('sheet-lamp.png'), gloss_of_ink=0.14), seed=3, lifts=(0.0, 0.0018, 0.0, 0.0008))
    exam.location = (*EXAM, 0.0018)
    K.turn(exam, -4)
    spots['exam'] = (*EXAM, 0.002)
    stage.update(scratch=scratch, circles=circles, exam=exam)

    tools = P.stationery(['pencil_new_a', 'pencil_used', 'eraser', 'pen_red'])
    pencil = tools['pencil_new_a']
    pencil.location = (0.262, -0.115, 0.0026)
    K.turn(pencil, 68)
    stub = tools['pencil_used']
    stub.location = (-0.215, -0.075, 0.0002)
    K.turn(stub, -52)
    eraser = tools['eraser']
    eraser.location = (0.268, -0.255, 0.0002)
    K.turn(eraser, 24)
    pen = tools['pen_red']
    pen.location = (0.02, 0.105, 0.0005)
    K.turn(pen, 15)
    crumbs = P.crumbs((0.235, -0.215, 0.0008), spread=0.045, count=80)
    compass = P.compass()
    compass.location = (0.405, -0.035, 0.0014)
    compass.rotation_euler = (0, 0, math.radians(-150))
    stage.update(pencil=pencil, stub=stub, eraser=eraser, pen=pen, crumbs=crumbs, compass=compass)

    spill = [(0.000, 0.000, 4, 20), (-0.034, -0.014, 1, -31), (-0.012, -0.041, 6, 55), (0.027, -0.028, 3, 8), (0.049, -0.058, 5, -64),
             (-0.062, -0.052, 2, 40), (0.006, -0.078, 2, -12), (0.071, -0.014, 6, 28), (-0.084, -0.010, 5, 71), (-0.036, -0.088, 3, -47),
             (0.040, -0.096, 1, 16)]
    dice = P.dice([(x - 0.045, y - 0.215, face, turn) for x, y, face, turn in spill])
    spots['dice'] = (-0.05, -0.255, 0.018)
    stage['dice'] = dice

    coins = P.coin_piles([(0.455, -0.262, 13), (0.494, -0.243, 21), (0.487, -0.292, 32)])
    spots['coins'] = (0.487, -0.292, 32 * 0.00158)
    stage['coins'] = coins

    places = [(-0.53 + 0.069 * k, -0.265 + 0.004 * math.sin(k * 1.7), -6 + 3.1 * math.sin(k * 2.3)) for k in range(6)]
    places[2] = (places[2][0] + 0.002, places[2][1] - 0.021, 7)  # the one to take away, nudged out of line
    row = P.cards([1, 2, 5, 3, 4, 6], places)
    spots['cards'] = (places[2][0], places[2][1], 0.001)
    stage['cards'] = row

    book, book_t = P.book()
    book.location = (-0.50, 0.05, 0.0)
    book.rotation_euler = (0, 0, math.radians(-9))
    spots['book'] = (-0.50, 0.05, book_t)
    mug = P.mug()
    mug.location = (-0.30, 0.06, 0.0)
    mug.rotation_euler = (0, 0, math.radians(215))
    spots['mug'] = (-0.30, 0.06, 0.098)
    stage.update(book=book, mug=mug)

    slips = [(index, K.art(f'slip-{year}.png')) for index, year in ((0, 1959), (22, 1970), (52, 1980), (84, 1990), (120, 2000), (160, 2010), (203, 2020))]
    pile, pile_h = P.paper_stack(233, tabs=slips)
    pile.location = (-0.66, 0.24, 0.0)
    pile.rotation_euler = (0, 0, math.radians(7))
    cover = P.sheet('Archive top', K.paper_material('Cover paper', K.art('sheet-cover.png'), gloss_of_ink=0.12), seed=21, lifts=(0.0, 0.0012, 0.0, 0.0))
    cover.parent = pile
    cover.location = (0.002, -0.001, pile_h + 0.0001)
    K.turn(cover, 1.5)
    spots['archive'] = (-0.575, 0.105, pile_h)
    stage.update(pile=pile, pile_height=pile_h)

    board = P.rook_board([3, 6, 1, 5, 2, 4])
    board.location = (0.665, 0.07, 0.0)
    board.rotation_euler = (0, 0, math.radians(-17))
    spots['rooks'] = (0.665, 0.07, 0.035)
    pentagon = P.folded_pentagon()
    pentagon.location = (0.60, -0.13, 0.0)
    K.turn(pentagon, 11)
    spots['pentagon'] = (0.60, -0.13, 0.01)
    stage.update(board=board, pentagon=pentagon)

    lighting(shot.get('light', 'night'), bulb)
    return spots, stage


def lighting(mode, bulb):
    scene = bpy.context.scene
    glow = bulb.data.materials[0].node_tree.nodes['Glow']
    if mode == 'night':
        K.world_room('small_empty_room_1', strength=0.012, rotation=math.radians(200), tint=(0.55, 0.72, 1.0))
        glow.inputs['Strength'].default_value = 520.0
        # The window, off to the left: what is left of the sky, a long way under the lamp.
        K.area_light('Window', (-2.3, -0.7, 1.5), (0.0, 0.0, 0.1), 1.4, 95.0, color=(0.60, 0.74, 1.0), size_y=1.8)
        scene.view_settings.exposure = 0.2
    else:
        # Morning: the lamp is off, and the sun comes in low through the window on the left, across the desk.
        K.world_room('small_empty_room_1', strength=0.9, rotation=math.radians(200), tint=(0.84, 0.92, 1.0))
        glow.inputs['Strength'].default_value = 0.0
        ray = Vector((0.72, 0.52, -0.46)).normalized()
        K.sun_light('Sun', ray, 9.0, color=(1.0, 0.84, 0.62), angle=math.radians(1.3))
        lands = Vector((0.02, -0.06, 0.0))
        P.window(lands - ray * (1.25 / -ray.z), lands, width=1.3, height=1.55, bars=(2, 3))
        K.area_light('Sky', (-2.0, -1.2, 1.7), (0.0, 0.0, 0.1), 1.6, 150.0, color=(0.74, 0.85, 1.0), size_y=1.8)
        scene.view_settings.exposure = -0.9


# ---------------------------------------------------------------------------
# Shots
# ---------------------------------------------------------------------------

def ease(t):
    return t * t * (3 - 2 * t)


def lerp(a, b, k):
    return tuple(x + (y - x) * k for x, y in zip(a, b))


HERO_START = dict(eye=(-0.30, -1.46, 0.72), look=(0.03, 0.0, 0.135))
HERO_END = dict(eye=(0.125, -0.37, 0.64), look=(0.14, -0.065, 0.0))


def pose_hero(cam, t, stage):
    """From across the room, up and over, to looking down at the sheet under the lamp."""
    k = ease(t)
    eye = list(lerp(HERO_START['eye'], HERO_END['eye'], k))
    eye[2] += math.sin(math.pi * k) * 0.10
    cam.location = eye
    K.aim(cam, lerp(HERO_START['look'], HERO_END['look'], k))
    cam.data.dof.focus_distance = (Vector((*EXAM, 0.0)) - Vector(eye)).length


# A screen held upright gets its own move, composed for it: the same desk, seen by someone standing at it.
# It opens as a poster does, the lamp and the lit desk in the upper half with the dark of the desk's front
# under them for the words, and it ends close enough over the sheet for the problem on it to be read.
TALL_START = dict(eye=(0.10, -1.35, 0.50), look=(0.12, 0.0, -0.05))
TALL_END = dict(eye=(EXAM[0], EXAM[1] - 0.0444, 0.39), look=(EXAM[0], EXAM[1] - 0.044, 0.0))
TALL_ROLL = math.radians(-2.5)


def pose_tall(cam, t, stage):
    """Up from the front of the desk, over it, and down onto the sheet under the lamp."""
    k = ease(t)
    eye = list(lerp(TALL_START['eye'], TALL_END['eye'], k))
    eye[2] += math.sin(math.pi * k) * 0.22
    cam.location = eye
    # The sheet lies a little askew; the camera turns part of the way to meet it, as a hand would.
    K.aim(cam, lerp(TALL_START['look'], TALL_END['look'], k), TALL_ROLL * k)
    cam.data.dof.focus_distance = (Vector((*EXAM, 0.0)) - Vector(eye)).length


def still(eye, look, focus=None, roll=0.0):
    def pose(cam, t, stage):
        cam.location = eye
        K.aim(cam, look, roll)
        cam.data.dof.focus_distance = (Vector(focus or look) - Vector(eye)).length
    return pose


def dress_sheet(print_name, tools):
    """Clears the middle of the desk for one clean sheet, lying landscape and square to the camera, to be
    drawn on by the page. `tools` puts back what was used to draw."""
    def dress(stage):
        for name in ('scratch', 'circles', 'exam', 'pencil', 'stub', 'eraser', 'pen', 'crumbs', 'compass', 'pentagon'):
            stage[name].hide_render = True
            for child in stage[name].children_recursive:
                child.hide_render = True
        for obj in stage['dice'] + stage['coins'] + stage['cards']:
            obj.hide_render = True
        page = P.sheet('Page', K.paper_material('Page paper', K.art(print_name) if print_name else None), seed=14, lifts=(0.0, 0.0011, 0.0, 0.0016), nx=42, ny=30,
                       width=0.297, height=0.210)
        page.location = (PAGE[0], PAGE[1], 0.0)
        stage['page'] = page
        tools(stage)
    return dress


PAGE = (0.10, -0.13)


def hide(stage, name):
    stage[name].hide_render = True
    for child in stage[name].children_recursive:
        child.hide_render = True


def show(stage, name):
    stage[name].hide_render = False
    for child in stage[name].children_recursive:
        child.hide_render = False
    return stage[name]


def tangent_tools(stage):
    # Nothing may lie where the page will draw, so the compasses are closed up and laid in the margin of
    # wood beside the sheet, and the pencil in the margin below it.
    compass = P.compass(opening=math.radians(15))
    compass.location = (PAGE[0] + 0.176, PAGE[1] - 0.052, 0.0005)
    compass.rotation_euler = (0, 0, math.radians(176))
    pencil = show(stage, 'pencil')
    pencil.location = (PAGE[0] + 0.050, PAGE[1] - 0.1195, 0.0002)
    K.turn(pencil, 2.5)


def level_tools(stage):
    pencil = show(stage, 'pencil')
    pencil.location = (PAGE[0] - 0.035, PAGE[1] + 0.1195, 0.0002)
    K.turn(pencil, -2)
    eraser = show(stage, 'eraser')
    eraser.location = (PAGE[0] + 0.176, PAGE[1] - 0.058, 0.0002)
    K.turn(eraser, 82)
    crumbs = show(stage, 'crumbs')
    # The crumbs were made round the eraser's first place on the desk; they go with it.
    crumbs.location = (PAGE[0] + 0.170 - 0.235, PAGE[1] - 0.105 + 0.215, 0.0)


def page_corners(stage):
    w, h = 0.297, 0.210
    return [(PAGE[0] - w / 2, PAGE[1] + h / 2, 0.0002), (PAGE[0] + w / 2, PAGE[1] + h / 2, 0.0002), (PAGE[0] + w / 2, PAGE[1] - h / 2, 0.0002),
            (PAGE[0] - w / 2, PAGE[1] - h / 2, 0.0002)]


OVER_PAGE = still((PAGE[0], PAGE[1] - 0.0004, 0.56), (PAGE[0], PAGE[1], 0.0))

SHOTS = {
    # The opening move. Its first frame is also the picture the page closes on, by daylight (see `morning`).
    'hero': dict(size=(1600, 1000), samples=96, threshold=0.02, lens=40, fstop=4.0, pose=pose_hero, track='labels'),
    'hero-tall': dict(size=(810, 1440), samples=96, threshold=0.02, lens=32, fstop=4.0, pose=pose_tall, track='labels'),
    'morning': dict(size=(1600, 1000), samples=128, threshold=0.015, lens=40, fstop=4.0, pose=pose_hero, light='morning'),
    # The four you can pick up.
    'lamp': dict(size=(1400, 1050), samples=128, threshold=0.014, lens=70, fstop=3.2,
                 pose=still((0.02, -0.62, 0.50), (LAMP[0] - 0.01, LAMP[1], 0.345), (LAMP[0] - 0.05, LAMP[1] - 0.12, 0.36)), exposure=-0.55),
    'dice': dict(size=(1400, 1050), samples=160, threshold=0.012, lens=72, fstop=3.5,
                 pose=still((-0.30, -0.69, 0.17), (-0.052, -0.262, 0.002), (-0.055, -0.268, 0.008)), exposure=0.5),
    'cards': dict(size=(1400, 1050), samples=128, threshold=0.014, lens=52, fstop=4.0,
                  pose=still((-0.30, -0.86, 0.40), (-0.352, -0.262, 0.0), (-0.36, -0.285, 0.0)), exposure=1.05),
    'book': dict(size=(1400, 1050), samples=128, threshold=0.014, lens=75, fstop=3.2,
                 pose=still((-0.36, -0.62, 0.30), (-0.455, 0.045, 0.03), (-0.50, -0.03, 0.026)), exposure=0.85),
    'clock': dict(size=(1400, 1050), samples=128, threshold=0.014, lens=85, fstop=2.8,
                  pose=still((0.10, -0.62, 0.20), (-0.105, 0.20, 0.088), (-0.10, 0.20, 0.085)), exposure=0.25),
    # The pile: tall, from low down, so the years climb the picture.
    'mug': dict(size=(1400, 1050), samples=128, threshold=0.014, lens=85, fstop=3.2,
                pose=still((-0.12, -0.50, 0.33), (-0.295, 0.055, 0.052), (-0.30, 0.03, 0.09)), exposure=0.9),
    'archive': dict(size=(1120, 1680), samples=128, threshold=0.014, lens=70, fstop=4.5,
                    pose=still((-0.50, -0.60, 0.21), (-0.652, 0.20, 0.076), (-0.66, 0.09, 0.09)), exposure=1.35, dress=lambda stage: hide(stage, 'book')),
    # Two sheets the page draws on, seen from straight above so the page's own lines sit square on them.
    'tangents': dict(size=(1800, 1200), samples=128, threshold=0.014, lens=50, fstop=8.0, pose=OVER_PAGE, dress=dress_sheet(None, tangent_tools),
                     track='page', exposure=-0.35),
    'level': dict(size=(1800, 1200), samples=128, threshold=0.014, lens=50, fstop=8.0, pose=OVER_PAGE, dress=dress_sheet('sheet-graph.png', level_tools),
                  track='page', exposure=-0.35),
}


def halving(count):
    order, seen = [0], {0}
    if count > 1:
        order.append(count - 1)
        seen.add(count - 1)
    gaps = [(0, count - 1)]
    while gaps:
        following = []
        for a, b in gaps:
            if b - a < 2:
                continue
            mid = (a + b) // 2
            if mid not in seen:
                order.append(mid)
                seen.add(mid)
            following += [(a, mid), (mid, b)]
        gaps = following
    return order


def on_screen(scene, cam, point):
    """Where a point of the room falls in the picture: x from the left, y from the top, both 0..1."""
    view = world_to_camera_view(scene, cam, Vector(point))
    return [round(view.x, 5), round(1.0 - view.y, 5), 1 if view.z > 0 else 0]


def main():
    shot = SHOTS[args.shot]
    width, height = (round(v * args.scale) for v in shot['size'])
    K.reset()
    scene = K.render_settings(width, height, samples=args.samples or shot['samples'], threshold=args.threshold or shot['threshold'])
    spots, stage = build(shot)
    if 'dress' in shot:
        shot['dress'](stage)
    scene.view_settings.exposure += shot.get('exposure', 0.0)
    scene.view_settings.white_balance_temperature = args.white or shot.get('white', WHITE[shot.get('light', 'night')])
    cam = K.camera(lens=shot['lens'], fstop=shot['fstop'])
    pose = shot['pose']
    os.makedirs(args.out, exist_ok=True)

    if args.frames in ('still', 'end'):
        frames = [(args.frames, 1.0 if args.frames == 'end' else 0.0)]
        total = 1
    else:
        first, last, total = (int(x) for x in args.frames.split(':'))
        # The ends first, then the middle, then the quarters: stopped at any point, what is on disk is an
        # evenly spaced, coarser version of the whole move rather than its first half.
        frames = [(f'{frame:03d}', frame / max(1, total - 1)) for frame in halving(total) if first <= frame <= last]

    track = shot.get('track')
    if track:
        data = {'width': shot['size'][0], 'height': shot['size'][1]}
        if track == 'labels':
            data['frames'] = total
            data['labels'] = {name: [] for name in spots}
            for index in range(total):
                pose(cam, index / max(1, total - 1), stage)
                bpy.context.view_layer.update()
                for name, point in spots.items():
                    data['labels'][name].append(on_screen(scene, cam, point))
        else:
            pose(cam, 0.0, stage)
            bpy.context.view_layer.update()
            data['page'] = [on_screen(scene, cam, corner)[:2] for corner in page_corners(stage)]
        with open(os.path.join(args.out, f'{args.shot}.json'), 'w') as handle:
            json.dump(data, handle)
    if args.track_only:
        return

    done = 0
    for label, t in frames:
        target = os.path.join(args.out, f'{args.shot}-{label}.png')
        if os.path.exists(target):
            continue
        if args.count is not None and done >= args.count:
            break
        done += 1
        pose(cam, t, stage)
        scene.render.filepath = target
        start = time.time()
        bpy.ops.render.render(write_still=True)
        print(f'{os.path.basename(target)} rendered in {time.time() - start:.1f}s', flush=True)


main()
