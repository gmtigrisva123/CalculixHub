"""
The CalculixHub studio: props for the landing page, modelled and lit in
Blender and rendered with Cycles, a path tracer.

Everything is built at real size, in metres: an A4 sheet is 210 x 297 mm, a
pencil 175 mm, a die 16 mm. Real size is what makes depth of field, the
softness of a shadow and the scale of a reflection come out as a camera would
see them. Hard edges are bevelled, because nothing made is perfectly sharp,
and the light is a photographic studio captured as an HDRI, plus a softbox.

This module only builds things. A scene script (hero.py and the others)
arranges them, animates the camera and renders frames.

Run scene scripts with Blender's Python module (pip install bpy==5.3.0):

    python scripts/studio/hero.py --assets <dir> --out <dir> [--frames 0-59]
"""

import math
import os

import bpy  # noqa: I001 - bpy has to come first: it is what makes bmesh and mathutils importable
import bmesh
from mathutils import Matrix, Vector

TAU = math.pi * 2


def asset(*parts):
    return os.path.join(os.environ.get('STUDIO_ASSETS', ''), *parts)


def cli(width, height, samples):
    """The arguments every scene script takes."""
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--assets', required=True)
    parser.add_argument('--out', required=True)
    parser.add_argument('--frames', default='still', help="'still', 'end', or first:last:total")
    parser.add_argument('--width', type=int, default=width)
    parser.add_argument('--height', type=int, default=height)
    parser.add_argument('--samples', type=int, default=samples)
    parser.add_argument('--only', default=None)
    args = parser.parse_args()
    os.environ['STUDIO_ASSETS'] = args.assets
    os.makedirs(args.out, exist_ok=True)
    return args


def render_sequence(args, pose, name=''):
    """Renders a still at t=0 ('still') or t=1 ('end'), or frames first..last of a sequence of `total`,
    calling pose(t) before each. Frames already on disk are skipped, so a long run can be resumed."""
    import time
    scene = bpy.context.scene
    prefix = f'{name}-' if name else ''
    if args.frames in ('still', 'end'):
        pose(1.0 if args.frames == 'end' else 0.0)
        scene.render.filepath = os.path.join(args.out, f'{prefix}{args.frames}.png')
        start = time.time()
        bpy.ops.render.render(write_still=True)
        print(f'{prefix}{args.frames} rendered in {time.time() - start:.1f}s', flush=True)
        return
    first, last, total = (int(x) for x in args.frames.split(':'))
    for frame in range(first, last + 1):
        target = os.path.join(args.out, f'{prefix}{frame:03d}.png')
        if os.path.exists(target):
            continue
        pose(frame / max(1, total - 1))
        scene.render.filepath = target
        start = time.time()
        bpy.ops.render.render(write_still=True)
        print(f'{prefix}frame {frame} rendered in {time.time() - start:.1f}s', flush=True)


def ease(t):
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------------------
# Scene
# ---------------------------------------------------------------------------

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def render_settings(width, height, samples=128, transparent=True, threshold=0.012):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = threshold
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = 'OPENIMAGEDENOISE'
    scene.cycles.max_bounces = 10
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 10
    scene.cycles.transparent_max_bounces = 8
    scene.cycles.caustics_reflective = True
    scene.cycles.caustics_refractive = True
    scene.cycles.blur_glossy = 0.4
    scene.cycles.use_light_tree = True
    scene.render.film_transparent = transparent
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    scene.render.image_settings.color_depth = '8'
    scene.view_settings.view_transform = 'AgX'
    try:
        scene.view_settings.look = 'AgX - Medium High Contrast'
    except TypeError:
        pass
    scene.view_settings.exposure = 0.45
    scene.render.use_persistent_data = True
    return scene


def world_hdri(name, strength=1.0, rotation=0.0):
    world = bpy.data.worlds.new('Studio')
    bpy.context.scene.world = world
    world.use_nodes = True
    nodes = world.node_tree.nodes
    links = world.node_tree.links
    nodes.clear()
    coords = nodes.new('ShaderNodeTexCoord')
    mapping = nodes.new('ShaderNodeMapping')
    mapping.inputs['Rotation'].default_value = (0, 0, rotation)
    env = nodes.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(asset(name))
    background = nodes.new('ShaderNodeBackground')
    background.inputs['Strength'].default_value = strength
    output = nodes.new('ShaderNodeOutputWorld')
    links.new(coords.outputs['Generated'], mapping.inputs['Vector'])
    links.new(mapping.outputs['Vector'], env.inputs['Vector'])
    links.new(env.outputs['Color'], background.inputs['Color'])
    links.new(background.outputs['Background'], output.inputs['Surface'])
    return world


def area_light(name, location, target, size, power, color=(1.0, 0.97, 0.92), shape='RECTANGLE', size_y=None, shadow=True):
    """A softbox. One that only lights edges can leave its shadow out, so a prop has a single shadow on the page."""
    data = bpy.data.lights.new(name, 'AREA')
    data.use_shadow = shadow
    data.shape = shape
    data.size = size
    data.size_y = size_y or size
    data.energy = power
    data.color = color
    light = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(light)
    light.location = location
    aim(light, target)
    return light


def aim(obj, target):
    direction = Vector(target) - Vector(obj.location)
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def camera(location, target, lens=85, fstop=4.0, focus=None):
    data = bpy.data.cameras.new('Camera')
    data.lens = lens
    data.sensor_width = 36
    data.clip_start = 0.01
    data.dof.use_dof = fstop is not None
    if fstop:
        data.dof.aperture_fstop = fstop
        data.dof.focus_distance = focus or (Vector(target) - Vector(location)).length
    cam = bpy.data.objects.new('Camera', data)
    bpy.context.collection.objects.link(cam)
    cam.location = location
    aim(cam, target)
    bpy.context.scene.camera = cam
    return cam


def floor(size=4.0):
    """An invisible floor that only keeps the shadows falling on it: the page shows through everywhere else."""
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, 0))
    plane = bpy.context.active_object
    plane.name = 'Floor'
    plane.is_shadow_catcher = True
    return plane


# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------

def principled(name, color=(0.8, 0.8, 0.8), **inputs):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    bsdf = material.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1.0)
    for key, value in inputs.items():
        socket = bsdf.inputs[key.replace('_', ' ')]
        socket.default_value = value
    return material


def node(material, kind, **props):
    created = material.node_tree.nodes.new(kind)
    for key, value in props.items():
        setattr(created, key, value)
    return created


def bsdf(material):
    return material.node_tree.nodes['Principled BSDF']


def link(material, source, target):
    material.node_tree.links.new(source, target)


def image(material, path, colorspace='sRGB', projection='FLAT', mapping=None):
    texture = node(material, 'ShaderNodeTexImage')
    texture.image = bpy.data.images.load(path, check_existing=True)
    texture.image.colorspace_settings.name = colorspace
    texture.projection = projection
    texture.interpolation = 'Cubic'
    if mapping is not None:
        link(material, mapping.outputs['Vector'], texture.inputs['Vector'])
    return texture


def uv_mapping(material, scale=(1, 1, 1), rotation=(0, 0, 0), location=(0, 0, 0), source='UV'):
    coords = node(material, 'ShaderNodeTexCoord')
    mapping = node(material, 'ShaderNodeMapping')
    mapping.inputs['Scale'].default_value = scale
    mapping.inputs['Rotation'].default_value = rotation
    mapping.inputs['Location'].default_value = location
    link(material, coords.outputs[source], mapping.inputs['Vector'])
    return mapping


def scanned_wood(name, stem, scale=(1, 1, 1), rotation=(0, 0, 0), tint=None, coat=0.0, roughness_gain=1.0, source='Object'):
    """A wood from a Poly Haven scan: colour, roughness and a normal map from the same board, laid on the
    object in its own coordinates (lathed and boxed parts carry no UV map), one tile per 1/scale metres."""
    material = principled(name, Coat_Weight=coat, Coat_Roughness=0.08)
    mapping = uv_mapping(material, scale, rotation, source=source)
    colour = image(material, asset(f'{stem}_diff.jpg'), mapping=mapping)
    rough = image(material, asset(f'{stem}_rough.jpg'), 'Non-Color', mapping=mapping)
    normal_tex = image(material, asset(f'{stem}_nor.jpg'), 'Non-Color', mapping=mapping)
    normal_map = node(material, 'ShaderNodeNormalMap')
    normal_map.inputs['Strength'].default_value = 0.8
    out = colour.outputs['Color']
    if tint is not None:
        mix = node(material, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
        mix.inputs['Factor'].default_value = 1.0
        mix.inputs[7].default_value = (*tint, 1.0)
        link(material, out, mix.inputs[6])
        out = mix.outputs[2]
    gain = node(material, 'ShaderNodeMath', operation='MULTIPLY')
    gain.inputs[1].default_value = roughness_gain
    link(material, rough.outputs['Color'], gain.inputs[0])
    link(material, out, bsdf(material).inputs['Base Color'])
    link(material, gain.outputs['Value'], bsdf(material).inputs['Roughness'])
    link(material, normal_tex.outputs['Color'], normal_map.inputs['Color'])
    link(material, normal_map.outputs['Normal'], bsdf(material).inputs['Normal'])
    return material


def micro_bump(material, scale=900.0, strength=0.06, distance=0.0002):
    """Fine surface tooth from noise: the difference between a printed sheet and a flat colour."""
    noise = node(material, 'ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 6
    bump = node(material, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    bump.inputs['Distance'].default_value = distance
    link(material, noise.outputs['Fac'], bump.inputs['Height'])
    link(material, bump.outputs['Normal'], bsdf(material).inputs['Normal'])
    return bump


GOLD = (1.0, 0.71, 0.29)


def gold(name='Gold', roughness=0.2):
    return principled(name, GOLD, Metallic=1.0, Roughness=roughness)


def paint(name, color, roughness=0.3, coat=0.6):
    return principled(name, color, Roughness=roughness, Coat_Weight=coat, Coat_Roughness=0.06)


def glass(name, tint=(0.98, 0.93, 0.82), roughness=0.0, ior=1.5):
    material = principled(name, tint, Roughness=roughness, IOR=ior, Transmission_Weight=1.0)
    return material


# ---------------------------------------------------------------------------
# Mesh helpers
# ---------------------------------------------------------------------------

def link_object(name, mesh):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def smooth(obj, bevel=None, segments=3, angle=35, harden=True):
    mesh = obj.data
    mesh.shade_smooth()
    if bevel:
        modifier = obj.modifiers.new('Bevel', 'BEVEL')
        modifier.width = bevel
        modifier.segments = segments
        modifier.limit_method = 'ANGLE'
        modifier.angle_limit = math.radians(angle)
        modifier.harden_normals = harden
        modifier.miter_outer = 'MITER_ARC'
    else:
        mesh.set_sharp_from_angle(angle=math.radians(angle))
    return obj


def lathe(name, profile, segments=96, axis='Z'):
    """Turns a profile of (radius, height) points on a lathe, about z."""
    bm = bmesh.new()
    verts = [bm.verts.new((r, 0.0, z)) for r, z in profile]
    edges = [bm.edges.new((verts[i], verts[i + 1])) for i in range(len(verts) - 1)]
    bmesh.ops.spin(bm, geom=verts + edges, cent=(0, 0, 0), axis=(0, 0, 1), angle=TAU, steps=segments, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = link_object(name, mesh)
    obj.data.shade_smooth()
    obj.data.set_sharp_from_angle(angle=math.radians(50))
    return obj


def box(name, size, bevel=None, segments=4):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = link_object(name, mesh)
    return smooth(obj, bevel, segments)


def convex(name, points, bevel=None, segments=3):
    bm = bmesh.new()
    for point in points:
        bm.verts.new(point)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1), verts=bm.verts, edges=bm.edges)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = link_object(name, mesh)
    return smooth(obj, bevel, segments)


def apply_modifiers(obj):
    bpy.context.view_layer.objects.active = obj
    for modifier in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=modifier.name)


def parent(child, holder):
    child.parent = holder
    return child


def empty(name, location=(0, 0, 0), rotation=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = rotation
    return obj


def assign(obj, *materials):
    obj.data.materials.clear()
    for material in materials:
        obj.data.materials.append(material)
    return obj


def text(name, body, size, font_path=None, extrude=0.0, align='CENTER'):
    curve = bpy.data.curves.new(name, 'FONT')
    curve.body = body
    curve.size = size
    curve.extrude = extrude
    curve.align_x = align
    curve.align_y = 'CENTER'
    if font_path:
        curve.font = bpy.data.fonts.load(font_path, check_existing=True)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    return obj


# ---------------------------------------------------------------------------
# Props
# ---------------------------------------------------------------------------

def exam_sheet(name, print_path, curl=0.004, ink=1.0):
    """
    An A4 sheet with a printed problem, lying flat with a soft lift at one corner.

    Seen from far off, type a few pixels tall averages out to a pale grey. An ink above 1 darkens the
    print's greys more than its paper white, the way a press prints type a shade heavier.
    """
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=40, y_segments=56, size=1.0)
    span = max(vert.co.x for vert in bm.verts) * 2
    bmesh.ops.scale(bm, vec=(0.21 / span, 0.297 / span, 1), verts=bm.verts)
    for vert in bm.verts:
        x, y = vert.co.x / 0.105, vert.co.y / 0.1485
        lift = max(0.0, x * 0.6 + y * 0.8 - 0.9)
        vert.co.z = 0.00012 + curl * lift ** 2.2
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.uv_layers.new(name='UVMap')
    uv = mesh.uv_layers['UVMap'].data
    for loop in mesh.loops:
        co = mesh.vertices[loop.vertex_index].co
        uv[loop.index].uv = (co.x / 0.21 + 0.5, co.y / 0.297 + 0.5)
    obj = link_object(name, mesh)
    obj.data.shade_smooth()
    thickness = obj.modifiers.new('Thickness', 'SOLIDIFY')
    thickness.thickness = 0.0001
    thickness.offset = -1

    material = principled(f'{name}-paper', Roughness=0.62, Subsurface_Weight=0.04, Specular_IOR_Level=0.35)
    mapping = uv_mapping(material)
    printed = image(material, print_path, mapping=mapping)
    color = printed.outputs['Color']
    if ink != 1.0:
        heavier = node(material, 'ShaderNodeGamma')
        heavier.inputs['Gamma'].default_value = ink
        link(material, color, heavier.inputs['Color'])
        color = heavier.outputs['Color']
    link(material, color, bsdf(material).inputs['Base Color'])
    micro_bump(material, scale=1400, strength=0.08, distance=0.00015)
    assign(obj, material)
    return obj


def pencil(name='Pencil', length=0.175):
    """A sharpened hexagonal pencil, its point at -x, in yellow lacquer with a gold stamp."""
    holder = empty(name)
    across_corners = 0.0040
    sharpened = 0.021
    body_len = length - sharpened - 0.026

    # The body runs from the point's shoulder to the ferrule; the sharpening cone is cut into it by a boolean,
    # which leaves the scalloped edge of lacquer that a real sharpener leaves.
    lacquer = paint(f'{name}-lacquer', (0.93, 0.6, 0.04), roughness=0.22, coat=0.8)
    cedar = scanned_wood(f'{name}-cedar', 'japanese_cedar_planks', scale=(14, 3, 3), tint=(1.0, 0.86, 0.7))
    graphite = principled(f'{name}-graphite', (0.035, 0.037, 0.04), Metallic=0.55, Roughness=0.36)

    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=across_corners, radius2=across_corners, depth=body_len + sharpened)
    # Turned so that, once laid along x, a flat faces straight up and another straight down.
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(30), 3, 'Z'))
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(90), 3, 'Y'))
    mesh = bpy.data.meshes.new(f'{name}-body')
    bm.to_mesh(mesh)
    bm.free()
    body = link_object(f'{name}-body', mesh)
    assign(body, lacquer, cedar)
    smooth(body, bevel=0.00035, segments=3, angle=40)
    apply_modifiers(body)

    cutter = lathe(f'{name}-cutter', [(0.0, -0.002), (0.0011, -0.002), (0.0011, 0.0), (across_corners * 1.15, sharpened * 1.15),
                                       (0.02, sharpened * 1.15), (0.02, body_len + sharpened + 0.01), (0.0, body_len + sharpened + 0.01)])
    cutter.rotation_euler = (0, math.radians(90), 0)
    cutter.location.x = -(body_len + sharpened) / 2
    assign(cutter, cedar)
    apply_transform(cutter)
    boolean = body.modifiers.new('Sharpen', 'BOOLEAN')
    boolean.operation = 'INTERSECT'
    boolean.object = cutter
    boolean.solver = 'EXACT'
    boolean.material_mode = 'TRANSFER'
    apply_modifiers(body)
    bpy.data.objects.remove(cutter)
    parent(body, holder)

    tip_x = -(body_len + sharpened) / 2
    lead = lathe(f'{name}-lead', [(0.0, -0.0001), (0.00112, 0.0), (0.00016, 0.0042), (0.0, 0.0044)], segments=48)
    lead.rotation_euler = (0, math.radians(-90), 0)
    lead.location.x = tip_x + 0.00002
    assign(lead, graphite)
    parent(lead, holder)

    # The ferrule: an aluminium sleeve with two crimped bands.
    aluminium = principled(f'{name}-aluminium', (0.86, 0.87, 0.88), Metallic=1.0, Roughness=0.3, Anisotropic=0.6)
    profile = [(0.0, 0.0), (across_corners * 0.98, 0.0)]
    for step in range(16):
        z = 0.0008 + step * 0.0008
        dip = 0.00018 if step in (3, 4, 10, 11) else 0.0
        profile.append((across_corners * 1.03 - dip, z))
    profile += [(across_corners * 0.99, 0.0138), (0.0, 0.0138)]
    ferrule = lathe(f'{name}-ferrule', profile)
    ferrule.rotation_euler = (0, math.radians(90), 0)
    ferrule.location.x = (body_len + sharpened) / 2 - 0.0016
    assign(ferrule, aluminium)
    parent(ferrule, holder)

    rubber = principled(f'{name}-rubber', (0.86, 0.38, 0.38), Roughness=0.78, Subsurface_Weight=0.25, Subsurface_Scale=0.002)
    micro_bump(rubber, scale=3000, strength=0.25, distance=0.0001)
    eraser = lathe(f'{name}-eraser', [(0.0, 0.0), (across_corners * 0.93, 0.0), (across_corners * 0.93, 0.0085),
                                       (across_corners * 0.8, 0.0108), (across_corners * 0.45, 0.0117), (0.0, 0.0119)])
    eraser.rotation_euler = (0, math.radians(90), 0)
    eraser.location.x = (body_len + sharpened) / 2 + 0.0118
    assign(eraser, rubber)
    parent(eraser, holder)

    # A foil stamp on the uppermost flat.
    flat = across_corners * math.cos(math.radians(30))
    stamp = text(f'{name}-stamp', 'CALCULIXHUB  ·  HB', 0.0021, asset('fonts', 'GeistMono-Medium.ttf'))
    stamp.location = (0.012, 0.0, flat + 0.00003)
    assign_curve(stamp, gold(f'{name}-foil', 0.32))
    parent(stamp, holder)
    return holder


def assign_curve(obj, material):
    obj.data.materials.clear()
    obj.data.materials.append(material)
    return obj


def apply_transform(obj):
    bpy.context.view_layer.objects.active = obj
    for other in bpy.context.selected_objects:
        other.select_set(False)
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.select_set(False)


PIPS = {
    1: [(0, 0)],
    2: [(-1, -1), (1, 1)],
    3: [(-1, -1), (0, 0), (1, 1)],
    4: [(-1, -1), (1, -1), (-1, 1), (1, 1)],
    5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)],
    6: [(-1, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (1, 1)],
}


def die(name='Die', size=0.016):
    """A 16 mm die in ivory resin with drilled, painted pips. Opposite faces add to seven."""
    ivory = principled(f'{name}-resin', (0.93, 0.9, 0.83), Roughness=0.18, Subsurface_Weight=0.35, Subsurface_Scale=0.004,
                       Subsurface_Radius=(1.0, 0.8, 0.55), Coat_Weight=0.5, Coat_Roughness=0.05)
    ink = principled(f'{name}-ink', (0.02, 0.03, 0.05), Roughness=0.4)
    red = principled(f'{name}-red', (0.55, 0.03, 0.03), Roughness=0.35)
    cube = box(name, (size, size, size), bevel=size * 0.12, segments=6)
    assign(cube, ivory, ink, red)
    apply_modifiers(cube)

    half = size / 2
    spread = size * 0.26
    faces = {  # face normal -> count; 1/6, 2/5, 3/4 opposite
        (0, 0, 1): 1, (0, 0, -1): 6, (1, 0, 0): 2, (-1, 0, 0): 5, (0, 1, 0): 3, (0, -1, 0): 4,
    }
    drills = []
    for normal, count in faces.items():
        n = Vector(normal)
        u = Vector((0, 1, 0)) if abs(n.y) < 0.5 else Vector((1, 0, 0))
        v = n.cross(u)
        radius = size * (0.105 if count == 1 else 0.085)
        for a, b in PIPS[count]:
            centre = n * (half + radius * 0.35) + u * a * spread + v * b * spread
            bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=24, ring_count=12, location=centre)
            drill = bpy.context.active_object
            assign(drill, red if count == 1 else ink)
            drills.append(drill)
    tools = bpy.data.collections.new(f'{name}-drills')
    bpy.context.scene.collection.children.link(tools)
    for drill in drills:
        for collection in drill.users_collection:
            collection.objects.unlink(drill)
        tools.objects.link(drill)
    boolean = cube.modifiers.new('Drill', 'BOOLEAN')
    boolean.operation = 'DIFFERENCE'
    boolean.operand_type = 'COLLECTION'
    boolean.collection = tools
    boolean.solver = 'EXACT'
    boolean.material_mode = 'TRANSFER'
    apply_modifiers(cube)
    for drill in drills:
        bpy.data.objects.remove(drill)
    bpy.data.collections.remove(tools)
    return cube


def medal(name='Medal', radius=0.03, thickness=0.0032):
    """A struck gold medal: frosted field, polished relief and rim, from the printed height map."""
    holder = empty(name)
    height = asset('print', 'medal-height.png')

    struck = principled(f'{name}-struck', GOLD, Metallic=1.0)
    mapping = uv_mapping(struck)
    relief = image(struck, height, 'Non-Color', mapping=mapping)
    # Raised parts are polished, the field is frosted.
    ramp = node(struck, 'ShaderNodeMapRange')
    ramp.inputs['To Min'].default_value = 0.34
    ramp.inputs['To Max'].default_value = 0.12
    link(struck, relief.outputs['Color'], ramp.inputs['Value'])
    link(struck, ramp.outputs['Result'], bsdf(struck).inputs['Roughness'])
    bump = node(struck, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 1.0
    bump.inputs['Distance'].default_value = 0.0004
    link(struck, relief.outputs['Color'], bump.inputs['Height'])
    frost = node(struck, 'ShaderNodeTexNoise')
    frost.inputs['Scale'].default_value = 4000
    bump2 = node(struck, 'ShaderNodeBump')
    bump2.inputs['Strength'].default_value = 0.08
    bump2.inputs['Distance'].default_value = 0.00002
    link(struck, frost.outputs['Fac'], bump2.inputs['Height'])
    link(struck, bump2.outputs['Normal'], bump.inputs['Normal'])
    link(struck, bump.outputs['Normal'], bsdf(struck).inputs['Normal'])

    polished = gold(f'{name}-polished', 0.11)

    # The blank: a disc with a rolled rim, the face recessed inside it.
    face_r = radius * 0.86
    half = thickness / 2
    profile = [(0.0, -half + 0.0002), (face_r, -half + 0.0002), (face_r * 1.02, -half - 0.0001), (radius * 0.96, -half - 0.00025),
               (radius, -half + 0.0002), (radius, half - 0.0002), (radius * 0.96, half + 0.00025), (face_r * 1.02, half + 0.0001),
               (face_r, half - 0.0002), (0.0, half - 0.0002)]
    disc = lathe(f'{name}-disc', profile, segments=192)
    disc.data.set_sharp_from_angle(angle=math.radians(25))
    assign(disc, polished, struck)
    # The two flat faces take the struck material, mapped flat across the face.
    mesh = disc.data
    mesh.uv_layers.new(name='UVMap')
    uv = mesh.uv_layers['UVMap'].data
    for poly in mesh.polygons:
        flat = abs(poly.normal.z) > 0.999 and all(Vector(mesh.vertices[i].co).to_2d().length <= face_r + 1e-6 for i in poly.vertices)
        poly.material_index = 1 if flat else 0
        for loop_index in poly.loop_indices:
            co = mesh.vertices[mesh.loops[loop_index].vertex_index].co
            u = co.x / (face_r * 2) + 0.5
            u = u if poly.normal.z > 0 else 1 - u
            uv[loop_index].uv = (u, co.y / (face_r * 2) + 0.5)
    parent(disc, holder)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.0042, minor_radius=0.0011, major_segments=64, minor_segments=24,
                                     location=(0, radius + 0.0038, 0), rotation=(0, math.radians(90), 0))
    ring = bpy.context.active_object
    ring.name = f'{name}-ring'
    ring.data.shade_smooth()
    assign(ring, polished)
    parent(ring, holder)
    return holder


def ribbon(name, path_points, width=0.022, twist=None):
    """A satin ribbon following a path laid on the desk: navy, with a gold stripe down the middle."""
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    spline = curve.splines.new('BEZIER')
    spline.bezier_points.add(len(path_points) - 1)
    for point, co in zip(spline.bezier_points, path_points):
        point.co = co
        point.handle_left_type = point.handle_right_type = 'AUTO'
    for index, point in enumerate(spline.bezier_points):
        point.tilt = math.pi / 2 + (twist[index] if twist else 0.0)
    curve.resolution_u = 48
    curve.extrude = width / 2
    curve.twist_mode = 'Z_UP'
    curve.use_fill_caps = False
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)

    satin = satin_material(f'{name}-satin')
    assign_curve(obj, satin)
    return obj


def satin_material(name):
    """Woven satin: navy, a thin cream line, a gold stripe, cream, navy, across the ribbon (its V coordinate).

    Satin's sheen runs along the threads, so the highlight is anisotropic, stretched along the ribbon's
    length: the tangent comes from the U direction of the ribbon's own UV map.
    """
    satin = principled(name, Roughness=0.3, Anisotropic=0.85, Sheen_Weight=0.25, Sheen_Roughness=0.3, Specular_IOR_Level=0.45)
    coords = node(satin, 'ShaderNodeTexCoord')
    sep = node(satin, 'ShaderNodeSeparateXYZ')
    link(satin, coords.outputs['UV'], sep.inputs['Vector'])
    ramp = node(satin, 'ShaderNodeValToRGB')
    elements = ramp.color_ramp.elements
    ramp.color_ramp.interpolation = 'LINEAR'
    stops = [(0.0, (0.012, 0.03, 0.075)), (0.355, (0.012, 0.03, 0.075)), (0.365, (0.78, 0.72, 0.6)), (0.385, (0.78, 0.72, 0.6)),
             (0.395, (0.7, 0.42, 0.08)), (0.605, (0.7, 0.42, 0.08)), (0.615, (0.78, 0.72, 0.6)), (0.635, (0.78, 0.72, 0.6)),
             (0.645, (0.012, 0.03, 0.075)), (1.0, (0.012, 0.03, 0.075))]
    elements[0].position, elements[0].color = stops[0][0], (*stops[0][1], 1)
    elements[1].position, elements[1].color = stops[-1][0], (*stops[-1][1], 1)
    for position, colour in stops[1:-1]:
        element = elements.new(position)
        element.color = (*colour, 1)
    link(satin, sep.outputs['Y'], ramp.inputs['Fac'])
    link(satin, ramp.outputs['Color'], bsdf(satin).inputs['Base Color'])
    tangent = node(satin, 'ShaderNodeTangent')
    tangent.direction_type = 'UV_MAP'
    tangent.uv_map = 'UVMap'
    link(satin, tangent.outputs['Tangent'], bsdf(satin).inputs['Tangent'])
    # The weave: fine ribs across the ribbon, too small to see one by one, enough to break the sheen.
    weave = node(satin, 'ShaderNodeTexWave')
    weave.inputs['Scale'].default_value = 1400
    weave.wave_type = 'BANDS'
    weave.bands_direction = 'X'
    bump = node(satin, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.06
    link(satin, coords.outputs['UV'], weave.inputs['Vector'])
    link(satin, weave.outputs['Fac'], bump.inputs['Height'])
    link(satin, bump.outputs['Normal'], bsdf(satin).inputs['Normal'])
    return satin


def cloth_strip(name, centres, sides, width, thickness=0.00035):
    """A strip of cloth through `centres`, its width along `sides` (unit vectors), with a UV map:
    U along the strip, V across it. Thickened a little, so its edges catch the light."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    lengths = [0.0]
    for a, b in zip(centres, centres[1:]):
        lengths.append(lengths[-1] + (b - a).length)
    total = lengths[-1] or 1.0
    rows = [(bm.verts.new(c - s * (width / 2)), bm.verts.new(c + s * (width / 2))) for c, s in zip(centres, sides)]
    for index in range(len(rows) - 1):
        a, b = rows[index]
        c, d = rows[index + 1]
        face = bm.faces.new((a, b, d, c))
        u0, u1 = lengths[index] / total, lengths[index + 1] / total
        for loop, value in zip(face.loops, ((u0, 0), (u0, 1), (u1, 1), (u1, 0))):
            loop[uv].uv = value
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = link_object(name, mesh)
    obj.data.shade_smooth()
    solid = obj.modifiers.new('Cloth', 'SOLIDIFY')
    solid.thickness = thickness
    solid.offset = 1
    return obj


def desk_ribbon(name, points, width=0.022, seed=1):
    """A satin ribbon dropped on the desk: through `points`, lying almost flat, with the slow lift and
    turn of real cloth (it rises a millimetre or two here and there and rolls a little onto its edge)."""
    import random
    rng = random.Random(seed)
    path = [Vector(p) for p in points]
    # A Catmull-Rom curve through the points, sampled finely.
    samples = []
    for index in range(len(path) - 1):
        p0 = path[max(0, index - 1)]
        p1, p2 = path[index], path[index + 1]
        p3 = path[min(len(path) - 1, index + 2)]
        for step in range(24):
            t = step / 24
            t2, t3 = t * t, t * t * t
            samples.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    samples.append(path[-1])
    # Two or three soft humps over the length of a tail (distance is in metres), and a gentle roll onto an edge.
    waves = [(rng.uniform(0.0014, 0.0032), rng.uniform(34, 62), rng.uniform(0, TAU)) for _ in range(2)]
    rolls = (rng.uniform(0.14, 0.3), rng.uniform(24, 44), rng.uniform(0, TAU))
    centres, sides = [], []
    distance = 0.0
    up = Vector((0, 0, 1))
    for index, point in enumerate(samples):
        if index:
            distance += (point - samples[index - 1]).length
        ahead = samples[min(len(samples) - 1, index + 1)] - samples[max(0, index - 1)]
        tangent = ahead.normalized()
        lift = max(0.0, sum(a * math.sin(distance * f + p) for a, f, p in waves))
        side = up.cross(tangent).normalized()
        roll = rolls[0] * math.sin(distance * rolls[1] + rolls[2])
        side = (side * math.cos(roll) + up * math.sin(roll)).normalized()
        centres.append(point + Vector((0, 0, lift)))
        sides.append(side)
    strip = cloth_strip(name, centres, sides, width)
    assign(strip, satin_material(f'{name}-satin'))
    return strip


def hanging_ribbon(name, top, bottom, width=0.022, sag=0.006):
    """One tail of a hanging ribbon, as a strip of cloth from `top` down to `bottom`, bellied out a little."""
    top, bottom = Vector(top), Vector(bottom)
    axis = (top - bottom)
    across = axis.cross(Vector((0, 1, 0))).normalized() * (width / 2)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    rows = 40
    verts = []
    for row in range(rows + 1):
        t = row / rows
        centre = bottom + axis * t + Vector((0, -sag * math.sin(math.pi * t), 0))
        verts.append((bm.verts.new(centre - across), bm.verts.new(centre + across)))
    for row in range(rows):
        a, b = verts[row]
        c, d = verts[row + 1]
        face = bm.faces.new((a, b, d, c))
        for loop, (u, v) in zip(face.loops, ((row / rows, 0), (row / rows, 1), ((row + 1) / rows, 1), ((row + 1) / rows, 0))):
            loop[uv].uv = (u, v)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = link_object(name, mesh)
    obj.data.shade_smooth()
    thickness = obj.modifiers.new('Cloth', 'SOLIDIFY')
    thickness.thickness = 0.0004
    assign(obj, satin_material(f'{name}-satin'))
    return obj


def dodecahedron_points(radius):
    phi = (1 + 5 ** 0.5) / 2
    points = []
    for x in (-1, 1):
        for y in (-1, 1):
            for z in (-1, 1):
                points.append((x, y, z))
    for a in (-1, 1):
        for b in (-1, 1):
            points += [(0, a / phi, b * phi), (a / phi, b * phi, 0), (a * phi, 0, b / phi)]
    scale = radius / math.sqrt(3)
    return [(x * scale, y * scale, z * scale) for x, y, z in points]


def icosahedron_points(radius):
    phi = (1 + 5 ** 0.5) / 2
    points = []
    for a in (-1, 1):
        for b in (-1, 1):
            points += [(0, a, b * phi), (a, b * phi, 0), (a * phi, 0, b)]
    scale = radius / math.sqrt(1 + phi * phi)
    return [(x * scale, y * scale, z * scale) for x, y, z in points]


def resting_on_face(obj):
    """Turns a convex solid so one of its faces lies flat on the desk, and sets it down."""
    mesh = obj.data
    lowest = min(mesh.polygons, key=lambda poly: (poly.normal - Vector((0, 0, -1))).length)
    rotation = lowest.normal.rotation_difference(Vector((0, 0, -1)))
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = rotation
    bpy.context.view_layer.update()
    z = min((obj.matrix_world @ v.co).z for v in mesh.vertices)
    obj.location.z -= z
    return obj


# ---------------------------------------------------------------------------
# More props: solids, the level staircase, the topic pieces
# ---------------------------------------------------------------------------

def ceramic(name, color, roughness=0.32):
    return principled(name, color, Roughness=roughness, Coat_Weight=0.8, Coat_Roughness=0.06, Subsurface_Weight=0.05)


def great_stellated(name, radius=0.03, spike=1.9):
    """A pyramid raised on every face of an icosahedron: a solid that looks as hard as it is."""
    base = icosahedron_points(radius)
    bm = bmesh.new()
    for point in base:
        bm.verts.new(point)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    faces = [[Vector(v.co) for v in face.verts] for face in bm.faces]
    bm.free()
    out = bmesh.new()
    for corners in faces:
        centre = sum(corners, Vector()) / 3
        apex = centre.normalized() * radius * spike
        a, b, c = (out.verts.new(corner) for corner in corners)
        tip = out.verts.new(apex)
        for p, q in ((a, b), (b, c), (c, a)):
            out.faces.new((p, q, tip))
    bmesh.ops.remove_doubles(out, verts=out.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(out, faces=out.faces)
    mesh = bpy.data.meshes.new(name)
    out.to_mesh(mesh)
    out.free()
    obj = link_object(name, mesh)
    return smooth(obj, bevel=radius * 0.02, segments=2, angle=20)


def engraved_text(name, body, size, font, location, rotation, material, depth=0.0004):
    """Lettering sunk into a surface and filled with paint, as on a trophy plate."""
    label = text(name, body, size, font, extrude=depth / 2, align='LEFT')
    label.location = location
    label.rotation_euler = rotation
    assign_curve(label, material)
    return label


LEVELS = [('Foundation', 'AMC 8'), ('Intermediate', 'AMC 10'), ('Advanced', 'AIME'), ('Olympiad', 'USAMO · IMO')]
STEP_W, STEP_D, STEP_BASE, STEP_RISE = 0.09, 0.1, 0.03, 0.025


def step_top(index):
    return STEP_BASE + STEP_RISE * index


def step_x(index):
    return (index - 1.5) * STEP_W


def staircase(name='Stairs'):
    """Four blocks of white ceramic, one per level, each engraved on its riser with the level and its contest."""
    holder = empty(name)
    body = ceramic(f'{name}-ceramic', (0.9, 0.89, 0.86), roughness=0.4)
    ink = principled(f'{name}-ink', (0.03, 0.06, 0.09), Roughness=0.5)
    mute = principled(f'{name}-mute', (0.25, 0.3, 0.34), Roughness=0.5)
    sans = asset('fonts', 'Geist-SemiBold.ttf')
    mono = asset('fonts', 'GeistMono-Medium.ttf')
    for index, (level, contest) in enumerate(LEVELS):
        tall = step_top(index)
        block = box(f'{name}-{index}', (STEP_W - 0.0015, STEP_D, tall), bevel=0.0018, segments=4)
        block.location = (step_x(index), 0, tall / 2)
        assign(block, body)
        parent(block, holder)
        x0 = step_x(index) - STEP_W / 2 + 0.008
        front = -STEP_D / 2 - 0.00012
        parent(engraved_text(f'{name}-level-{index}', level, 0.0105, sans, (x0, front, tall - 0.012), (math.radians(90), 0, 0), ink), holder)
        parent(engraved_text(f'{name}-contest-{index}', contest.upper(), 0.0058, mono, (x0, front, tall - 0.021), (math.radians(90), 0, 0), mute), holder)
    return holder


def marker_ball(name='You', radius=0.011):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=96, ring_count=48)
    ball = bpy.context.active_object
    ball.name = name
    ball.data.shade_smooth()
    assign(ball, principled(f'{name}-resin', (0.98, 0.72, 0.02), Roughness=0.12, Coat_Weight=1.0, Coat_Roughness=0.02, Subsurface_Weight=0.2, Subsurface_Scale=0.004))
    return ball


def brass(name='Brass', roughness=0.24):
    return principled(name, (0.93, 0.7, 0.36), Metallic=1.0, Roughness=roughness, Anisotropic=0.3)


def balance(name='Balance'):
    """A brass balance on a walnut foot, level: an unknown on the left pan, three unit weights on the right."""
    holder = empty(name)
    metal = brass(f'{name}-brass')
    walnut = scanned_wood(f'{name}-walnut', 'black_walnut_veneer_01', scale=(5, 5, 5), coat=0.8, tint=(0.4, 0.27, 0.19))
    foot = lathe(f'{name}-foot', [(0, 0), (0.07, 0), (0.072, 0.004), (0.069, 0.016), (0.055, 0.02), (0.0, 0.02)], segments=128)
    assign(foot, walnut)
    parent(foot, holder)
    column = lathe(f'{name}-column', [(0, 0.02), (0.016, 0.02), (0.016, 0.026), (0.008, 0.03), (0.0055, 0.04), (0.0045, 0.2),
                                       (0.007, 0.204), (0.007, 0.21), (0.0, 0.214)], segments=96)
    assign(column, metal)
    parent(column, holder)
    pivot_z = 0.205
    arm = 0.1
    beam = box(f'{name}-beam', (arm * 2 + 0.01, 0.006, 0.006), bevel=0.0012)
    beam.location = (0, 0, pivot_z)
    assign(beam, metal)
    parent(beam, holder)
    for side in (-1, 1):
        tip = lathe(f'{name}-tip', [(0, -0.004), (0.004, -0.004), (0.004, 0.004), (0.0, 0.006)], segments=48)
        tip.rotation_euler = (0, math.radians(90 * side), 0)
        tip.location = (side * (arm + 0.005), 0, pivot_z)
        assign(tip, metal)
        parent(tip, holder)
        pan_z = pivot_z - 0.11
        pan = lathe(f'{name}-pan', [(0, 0), (0.035, 0.0), (0.045, 0.006), (0.048, 0.011), (0.0475, 0.0115), (0.044, 0.007),
                                     (0.034, 0.0012), (0.0, 0.0012)], segments=128)
        pan.location = (side * arm, 0, pan_z)
        assign(pan, metal)
        parent(pan, holder)
        for leg in range(3):
            angle = TAU * leg / 3 + math.radians(30)
            start = Vector((side * arm, 0, pivot_z - 0.004))
            end = Vector((side * arm + math.cos(angle) * 0.046, math.sin(angle) * 0.046, pan_z + 0.0112))
            bpy.ops.mesh.primitive_cylinder_add(radius=0.0006, depth=(end - start).length, vertices=12, location=(start + end) / 2)
            rod = bpy.context.active_object
            rod.rotation_mode = 'QUATERNION'
            rod.rotation_quaternion = Vector((0, 0, 1)).rotation_difference((end - start).normalized())
            assign(rod, metal)
            parent(rod, holder)
        if side < 0:
            enamel = principled(f'{name}-enamel', (0.03, 0.09, 0.2), Roughness=0.15, Coat_Weight=1.0)
            unknown = box(f'{name}-x', (0.032, 0.032, 0.032), bevel=0.003)
            unknown.location = (side * arm, 0, pan_z + 0.0012 + 0.016)
            unknown.rotation_euler = (0, 0, math.radians(18))
            assign(unknown, enamel)
            parent(unknown, holder)
            # The x is set in Newsreader's italic, the face the page sets its algebra in.
            letter = text(f'{name}-x-letter', 'x', 0.026, asset('fonts', 'Newsreader-Italic.ttf'), extrude=0.0002)
            letter.parent = unknown
            letter.location = (0, -0.0161, 0.0015)
            letter.rotation_euler = (math.radians(90), 0, 0)
            assign_curve(letter, gold(f'{name}-x-gold', 0.2))
        else:
            for index, (dx, dy) in enumerate([(-0.017, -0.006), (0.017, -0.006), (0.0, 0.017)]):
                weight = lathe(f'{name}-weight-{index}', [(0, 0), (0.0105, 0), (0.0108, 0.0012), (0.0108, 0.014), (0.0098, 0.0152),
                                                          (0.004, 0.0156), (0.0036, 0.0172), (0.0052, 0.0195), (0.0046, 0.0222), (0.0, 0.0226)])
                weight.location = (side * arm + dx, dy, pan_z + 0.0012)
                assign(weight, brass(f'{name}-weight-brass', 0.16))
                parent(weight, holder)
    return holder


def prime_tiles(name='Primes', numbers=('2', '3', '5', '7', '11', '13')):
    """Ash tiles burnt with the first primes, standing in a gentle curve."""
    holder = empty(name)
    wood = scanned_wood(f'{name}-ash', 'ash_veneer', scale=(9, 9, 9), coat=0.35, tint=(1.0, 0.94, 0.84))
    burn = principled(f'{name}-burn', (0.08, 0.04, 0.02), Roughness=0.8)
    font = asset('fonts', 'Geist-SemiBold.ttf')
    count = len(numbers)
    for index, number in enumerate(numbers):
        tile = box(f'{name}-{number}', (0.03, 0.007, 0.03), bevel=0.0016)
        angle = (index - (count - 1) / 2) * 0.16
        x = math.sin(angle) * 0.2
        y = (1 - math.cos(angle)) * 0.2
        tile.location = (x, y, 0.015)
        tile.rotation_euler = (math.radians(-4), 0, angle)
        assign(tile, wood)
        tile.data.uv_layers.new(name='UVMap')
        parent(tile, holder)
        mark = text(f'{name}-{number}-mark', number, 0.017 if len(number) == 1 else 0.014, font, extrude=0.00015)
        mark.location = (0, -0.00356, 0)
        mark.rotation_euler = (math.radians(90), 0, 0)
        mark.parent = tile
        assign_curve(mark, burn)
    return holder


def protractor(name='Protractor', radius=0.06):
    """A clear acrylic protractor with its scale printed in black on the underside."""
    holder = empty(name)
    # Clear plastic is drawn as a transparent surface with a Fresnel sheen, not as refracting glass: a thin
    # plate lying on the shadow catcher would otherwise show the catcher, which a refraction ray sees as black.
    mix_material = bpy.data.materials.new(f'{name}-printed-acrylic')
    mix_material.use_nodes = True
    tree = mix_material.node_tree
    tree.nodes.clear()
    clear = tree.nodes.new('ShaderNodeBsdfTransparent')
    clear.inputs['Color'].default_value = (0.93, 0.97, 1.0, 1)
    sheen = tree.nodes.new('ShaderNodeBsdfPrincipled')
    sheen.inputs['Base Color'].default_value = (0.9, 0.95, 1.0, 1)
    sheen.inputs['Roughness'].default_value = 0.03
    sheen.inputs['Coat Weight'].default_value = 1.0
    fresnel = tree.nodes.new('ShaderNodeLayerWeight')
    fresnel.inputs['Blend'].default_value = 0.18
    surface = tree.nodes.new('ShaderNodeMixShader')
    tree.links.new(fresnel.outputs['Fresnel'], surface.inputs['Fac'])
    tree.links.new(clear.outputs['BSDF'], surface.inputs[1])
    tree.links.new(sheen.outputs['BSDF'], surface.inputs[2])
    ink_node = tree.nodes.new('ShaderNodeBsdfPrincipled')
    ink_node.inputs['Base Color'].default_value = (0.02, 0.03, 0.04, 1)
    ink_node.inputs['Roughness'].default_value = 0.45
    scale = tree.nodes.new('ShaderNodeTexImage')
    scale.image = bpy.data.images.load(asset('print', 'protractor.png'), check_existing=True)
    scale.image.colorspace_settings.name = 'Non-Color'
    scale.extension = 'CLIP'
    coords = tree.nodes.new('ShaderNodeTexCoord')
    mapping = tree.nodes.new('ShaderNodeMapping')
    mapping.inputs['Scale'].default_value = (1 / (2 * radius), 1 / radius, 1)
    mapping.inputs['Location'].default_value = (0.5, 0.0, 0)
    tree.links.new(coords.outputs['Object'], mapping.inputs['Vector'])
    tree.links.new(mapping.outputs['Vector'], scale.inputs['Vector'])
    # The ink is on the underside only. Projected straight down, the scale would also land on the top face
    # and the walls, and through the clear plastic the reader would see every mark twice.
    geometry = tree.nodes.new('ShaderNodeNewGeometry')
    normal = tree.nodes.new('ShaderNodeSeparateXYZ')
    tree.links.new(geometry.outputs['Normal'], normal.inputs['Vector'])
    underside = tree.nodes.new('ShaderNodeMath')
    underside.operation = 'LESS_THAN'
    underside.inputs[1].default_value = -0.5
    tree.links.new(normal.outputs['Z'], underside.inputs[0])
    ink = tree.nodes.new('ShaderNodeMath')
    ink.operation = 'MULTIPLY'
    tree.links.new(scale.outputs['Alpha'], ink.inputs[0])
    tree.links.new(underside.outputs['Value'], ink.inputs[1])
    mix = tree.nodes.new('ShaderNodeMixShader')
    tree.links.new(ink.outputs['Value'], mix.inputs['Fac'])
    tree.links.new(surface.outputs['Shader'], mix.inputs[1])
    tree.links.new(ink_node.outputs['BSDF'], mix.inputs[2])
    out = tree.nodes.new('ShaderNodeOutputMaterial')
    tree.links.new(mix.outputs['Shader'], out.inputs['Surface'])

    bm = bmesh.new()
    segments = 128
    verts = [bm.verts.new((radius * math.cos(math.pi * i / segments), radius * math.sin(math.pi * i / segments), 0)) for i in range(segments + 1)]
    bm.faces.new(verts)
    bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for vert in bm.verts:
        if vert.co.z == 0 and vert not in verts:
            vert.co.z = 0.002
    top = [v for v in bm.verts if v not in verts]
    for v in top:
        v.co.z = 0.002
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    plate = link_object(name, mesh)
    smooth(plate, bevel=0.0005, segments=2, angle=30)
    assign(plate, mix_material)
    parent(plate, holder)
    return holder
