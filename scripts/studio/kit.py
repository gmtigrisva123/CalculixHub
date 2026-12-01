"""
The studio kit: how the desk on the landing page is built and photographed.

Everything is modelled at real size, in metres, with the desk top at z = 0, the
reader's side towards -y and the wall behind at +y. Real size is what makes a
lens behave: depth of field, the softness of a shadow and the size of a
reflection all come out as a camera would see them only if a sheet of paper is
210 mm wide and a die is 16 mm across.

Three things carry the realism, and each has a section below:

  - scanned surfaces. Wood, linen, suede, plaster and paper are photographs of
    the real material (Poly Haven and ambientCG, CC0), not painted colours;
  - wear. Nothing is new: gloss is broken up by fingerprints and smears, edges
    are bevelled, paper lifts at its corners, stacks are not square;
  - light with a reason. One bulb under a fabric shade, and a window.

This module only builds things. desk.py arranges them and renders the shots.

Run with Blender's Python module (pip install bpy==5.3.0, Python 3.13).
"""

import math
import os
import random

import bpy  # noqa: I001 - bpy has to come first: it is what makes bmesh and mathutils importable
import bmesh
from mathutils import Matrix, Vector, noise

TAU = math.tau


def asset(*parts):
    return os.path.join(os.environ['STUDIO_ASSETS'], *parts)


def art(name):
    """Flat artwork printed by print.ts: sheets, cards, labels, reliefs."""
    return os.path.join(os.environ['STUDIO_ART'], name)


# ---------------------------------------------------------------------------
# Scene and render
# ---------------------------------------------------------------------------

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def render_settings(width, height, samples=160, threshold=0.012):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    cycles = scene.cycles
    cycles.device = 'CPU'
    cycles.samples = samples
    cycles.use_adaptive_sampling = True
    cycles.adaptive_threshold = threshold
    cycles.adaptive_min_samples = 24
    cycles.use_denoising = True
    cycles.denoiser = 'OPENIMAGEDENOISE'
    cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    cycles.denoising_prefilter = 'ACCURATE'
    cycles.max_bounces = 8
    cycles.diffuse_bounces = 4
    cycles.glossy_bounces = 4
    cycles.transmission_bounces = 8
    cycles.transparent_max_bounces = 8
    cycles.volume_bounces = 0
    # A bulb seen in a brass curve is a firefly waiting to happen; indirect light is capped, direct is not.
    cycles.sample_clamp_indirect = 8.0
    cycles.caustics_reflective = False
    cycles.caustics_refractive = False
    cycles.blur_glossy = 0.6
    cycles.use_light_tree = True
    scene.render.film_transparent = False
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    # 16 bits: a night scene is mostly dark gradients, and 8 bits would band them before they are ever encoded.
    scene.render.image_settings.color_depth = '16'
    scene.render.image_settings.compression = 20
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    # The camera's white balance. Set a little cooler than daylight film would be under a bulb: paper
    # stays warm, not orange, and the window's light goes properly blue against it.
    scene.view_settings.use_white_balance = True
    scene.view_settings.white_balance_temperature = 6500
    scene.view_settings.white_balance_tint = 10
    scene.render.use_persistent_data = True
    return scene


def world_room(name, strength=1.0, rotation=0.0, tint=(1.0, 1.0, 1.0)):
    """The room the desk stands in, as a photographed environment: what brass, glaze and glass reflect."""
    world = bpy.data.worlds.new('Room')
    bpy.context.scene.world = world
    world.use_nodes = True
    nodes, links = world.node_tree.nodes, world.node_tree.links
    nodes.clear()
    coords = nodes.new('ShaderNodeTexCoord')
    mapping = nodes.new('ShaderNodeMapping')
    mapping.inputs['Rotation'].default_value = (0, 0, rotation)
    env = nodes.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(asset('hdri', f'{name}.hdr'), check_existing=True)
    grade = nodes.new('ShaderNodeMix')
    grade.data_type = 'RGBA'
    grade.blend_type = 'MULTIPLY'
    grade.inputs['Factor'].default_value = 1.0
    grade.inputs[7].default_value = (*tint, 1.0)
    background = nodes.new('ShaderNodeBackground')
    background.name = 'Room light'
    background.inputs['Strength'].default_value = strength
    output = nodes.new('ShaderNodeOutputWorld')
    links.new(coords.outputs['Generated'], mapping.inputs['Vector'])
    links.new(mapping.outputs['Vector'], env.inputs['Vector'])
    links.new(env.outputs['Color'], grade.inputs[6])
    links.new(grade.outputs[2], background.inputs['Color'])
    links.new(background.outputs['Background'], output.inputs['Surface'])
    return world


def aim(obj, target, roll=0.0):
    direction = Vector(target) - Vector(obj.location)
    quat = direction.to_track_quat('-Z', 'Y')
    obj.rotation_euler = (quat.to_matrix().to_4x4() @ Matrix.Rotation(roll, 4, 'Z')).to_euler()


def camera(name='Camera', lens=50.0, fstop=4.0):
    data = bpy.data.cameras.new(name)
    data.lens = lens
    data.sensor_width = 36.0
    data.clip_start = 0.01
    data.clip_end = 50.0
    data.dof.use_dof = True
    data.dof.aperture_fstop = fstop
    data.dof.aperture_blades = 7
    cam = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    return cam


def area_light(name, location, target, size, power, color=(1.0, 1.0, 1.0), size_y=None, spread=math.pi):
    data = bpy.data.lights.new(name, 'AREA')
    data.shape = 'RECTANGLE'
    data.size = size
    data.size_y = size_y or size
    data.energy = power
    data.color = color
    data.spread = spread
    light = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(light)
    light.location = location
    aim(light, target)
    return light


def sun_light(name, direction, strength, color=(1.0, 0.93, 0.82), angle=math.radians(1.2)):
    data = bpy.data.lights.new(name, 'SUN')
    data.energy = strength
    data.color = color
    data.angle = angle
    light = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(light)
    light.rotation_euler = Vector(direction).normalized().to_track_quat('-Z', 'Y').to_euler()
    return light


def blackbody(kelvin):
    """Approximate linear RGB of a black body, normalised to its brightest channel."""
    t = kelvin / 100.0
    red = 255.0 if t <= 66 else 329.698727446 * ((t - 60) ** -0.1332047592)
    green = 99.4708025861 * math.log(t) - 161.1195681661 if t <= 66 else 288.1221695283 * ((t - 60) ** -0.0755148492)
    blue = 255.0 if t >= 66 else (0.0 if t <= 19 else 138.5177312231 * math.log(t - 10) - 305.0447927307)
    srgb = [max(0.0, min(255.0, c)) / 255.0 for c in (red, green, blue)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    top = max(linear)
    return tuple(c / top for c in linear)


# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------

def principled(name, color=(0.8, 0.8, 0.8), **inputs):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = (*color, 1.0)
    for key, value in inputs.items():
        shader.inputs[key.replace('_', ' ')].default_value = value
    return material


def bsdf(material):
    return material.node_tree.nodes['Principled BSDF']


def node(material, kind, **props):
    created = material.node_tree.nodes.new(kind)
    for key, value in props.items():
        setattr(created, key, value)
    return created


def link(material, source, target):
    material.node_tree.links.new(source, target)


def mapping(material, scale=1.0, rotation=0.0, offset=(0.0, 0.0, 0.0), source='Object'):
    coords = node(material, 'ShaderNodeTexCoord')
    mapped = node(material, 'ShaderNodeMapping')
    mapped.inputs['Scale'].default_value = (scale, scale, scale) if isinstance(scale, (int, float)) else scale
    mapped.inputs['Rotation'].default_value = (0.0, 0.0, rotation) if isinstance(rotation, (int, float)) else rotation
    mapped.inputs['Location'].default_value = offset
    link(material, coords.outputs[source], mapped.inputs['Vector'])
    return mapped


def image(material, path, vector=None, colorspace='sRGB', projection='FLAT', extension='REPEAT'):
    texture = node(material, 'ShaderNodeTexImage')
    texture.image = bpy.data.images.load(path, check_existing=True)
    texture.image.colorspace_settings.name = colorspace
    texture.projection = projection
    if projection == 'BOX':
        texture.projection_blend = 0.25
    texture.extension = extension
    texture.interpolation = 'Cubic'
    if vector is not None:
        link(material, vector.outputs['Vector'], texture.inputs['Vector'])
    return texture


def multiply(material, source, color):
    mix = node(material, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    mix.inputs['Factor'].default_value = 1.0
    mix.inputs[7].default_value = (*color, 1.0)
    link(material, source, mix.inputs[6])
    return mix.outputs[2]


def hsv(material, source, hue=0.5, saturation=1.0, value=1.0):
    adjust = node(material, 'ShaderNodeHueSaturation')
    adjust.inputs['Hue'].default_value = hue
    adjust.inputs['Saturation'].default_value = saturation
    adjust.inputs['Value'].default_value = value
    link(material, source, adjust.inputs['Color'])
    return adjust.outputs['Color']


def math_node(material, operation, a, b=None, c=None, clamp=False):
    made = node(material, 'ShaderNodeMath', operation=operation, use_clamp=clamp)
    for index, value in enumerate((a, b, c)):
        if value is None:
            continue
        if isinstance(value, (int, float)):
            made.inputs[index].default_value = value
        else:
            link(material, value, made.inputs[index])
    return made.outputs['Value']


def scanned(name, folder, scale=1.0, rotation=0.0, tint=None, saturation=1.0, value=1.0, rough_gain=1.0, rough_add=0.0, normal=1.0,
            source='Object', projection='FLAT', color=None, **inputs):
    """A photographed surface from Poly Haven: its colour, roughness and normal map, one tile per 1/scale metres.
    Laid on in the object's own coordinates unless the mesh carries a UV map made for it."""
    material = principled(name, **inputs)
    vector = mapping(material, scale, rotation, source=source)
    shader = bsdf(material)
    diffuse = asset('tex', folder, 'diffuse.jpg')
    if color is None and os.path.exists(diffuse):
        out = image(material, diffuse, vector, projection=projection).outputs['Color']
        if saturation != 1.0 or value != 1.0:
            out = hsv(material, out, saturation=saturation, value=value)
        if tint is not None:
            out = multiply(material, out, tint)
        link(material, out, shader.inputs['Base Color'])
    else:
        shader.inputs['Base Color'].default_value = (*(color or (0.5, 0.5, 0.5)), 1.0)
    rough = image(material, asset('tex', folder, 'rough.jpg'), vector, 'Non-Color', projection)
    link(material, math_node(material, 'MULTIPLY_ADD', rough.outputs['Color'], rough_gain, rough_add), shader.inputs['Roughness'])
    normal_tex = image(material, asset('tex', folder, 'nor_gl.jpg'), vector, 'Non-Color', projection)
    normal_map = node(material, 'ShaderNodeNormalMap')
    normal_map.inputs['Strength'].default_value = normal
    link(material, normal_tex.outputs['Color'], normal_map.inputs['Color'])
    link(material, normal_map.outputs['Normal'], shader.inputs['Normal'])
    return material


def grease_map(which):
    """The mask of an ambientCG imperfection scan: its opacity map, or its colour where it ships none."""
    folder = asset('acg', which)
    files = sorted(os.listdir(folder))
    name = next((f for f in files if f.endswith('_Opacity.jpg')), None) or next(f for f in files if f.endswith('_Color.jpg'))
    return os.path.join(folder, name)


def touched(material, amount=0.25, scale=3.0, which='Fingerprints004', seed=0, coat=False):
    """Fingerprints, smears and fine scratches: a photographed mask that roughens the gloss where a hand
    has been. Without it a polished surface reads as computer-made at once."""
    rng = random.Random(seed)
    vector = mapping(material, scale, rng.uniform(0, TAU), offset=(rng.random(), rng.random(), 0.0))
    mask = image(material, grease_map(which), vector, 'Non-Color', projection='BOX')
    socket = bsdf(material).inputs['Coat Roughness' if coat else 'Roughness']
    base = socket.links[0].from_socket if socket.links else socket.default_value
    link(material, math_node(material, 'MULTIPLY_ADD', mask.outputs['Color'], amount, base, clamp=True), socket)
    return material


def metal(name, color, roughness=0.28, scratches=0.12, scale=6.0, seed=0, anisotropic=0.0):
    material = principled(name, color, Metallic=1.0, Roughness=roughness, Anisotropic=anisotropic)
    if scratches:
        touched(material, scratches, scale, which='Scratches003', seed=seed)
        touched(material, scratches * 1.4, scale * 0.5, which='Fingerprints008', seed=seed + 1)
    return material


BRASS = (0.83, 0.62, 0.30)
STEEL = (0.62, 0.62, 0.60)
PAPER = (0.905, 0.885, 0.83)


def see_through_shadow(material, color, strength=1.0):
    """Lets light through a coloured solid without the cost of caustics: a shadow ray sees tinted clear
    glass, every other ray sees the real surface. The red glow a die throws on paper comes from this."""
    nodes = material.node_tree.nodes
    output = next(n for n in nodes if n.type == 'OUTPUT_MATERIAL')
    surface = output.inputs['Surface'].links[0].from_socket
    path = node(material, 'ShaderNodeLightPath')
    clear = node(material, 'ShaderNodeBsdfTransparent')
    clear.inputs['Color'].default_value = (*[c * strength for c in color], 1.0)
    mix = node(material, 'ShaderNodeMixShader')
    link(material, path.outputs['Is Shadow Ray'], mix.inputs['Fac'])
    link(material, surface, mix.inputs[1])
    link(material, clear.outputs['BSDF'], mix.inputs[2])
    link(material, mix.outputs['Shader'], output.inputs['Surface'])
    return material


def paper_material(name, print_path=None, color=PAPER, fibre=38.0, source='UV', gloss_of_ink=0.0, extension='CLIP'):
    """Paper: a photographed sheet's fibre for its tooth, and whatever is printed on it multiplied in, the
    way ink sits in a page. Where the print is dark the surface is a touch glossier, as toner and graphite are."""
    material = principled(name, color, Roughness=0.62, Specular_IOR_Level=0.35, Sheen_Weight=0.08, Sheen_Roughness=0.6)
    shader = bsdf(material)
    fibres = mapping(material, fibre, 0.3)
    folder = asset('acg', 'Paper001')
    grain = image(material, os.path.join(folder, 'Paper001_2K-JPG_Color.jpg'), fibres, projection='BOX')
    # The scan is used for its mottling only: lifted towards white so it tints the sheet instead of colouring it.
    mottled = node(material, 'ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    mottled.inputs['Factor'].default_value = 0.78
    mottled.inputs[7].default_value = (1.0, 1.0, 1.0, 1.0)
    link(material, grain.outputs['Color'], mottled.inputs[6])
    out = multiply(material, mottled.outputs[2], color)
    if print_path:
        printed = image(material, print_path, mapping(material, 1.0, source=source), extension=extension)
        ink = node(material, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
        ink.inputs['Factor'].default_value = 1.0
        link(material, out, ink.inputs[6])
        link(material, printed.outputs['Color'], ink.inputs[7])
        out = ink.outputs[2]
        if gloss_of_ink:
            grey = node(material, 'ShaderNodeRGBToBW')
            link(material, printed.outputs['Color'], grey.inputs['Color'])
            # roughness = 0.62 - gloss * (1 - luminance)
            dark = math_node(material, 'SUBTRACT', 1.0, grey.outputs['Val'], clamp=True)
            link(material, math_node(material, 'MULTIPLY_ADD', dark, -gloss_of_ink, 0.62), shader.inputs['Roughness'])
    link(material, out, shader.inputs['Base Color'])
    normal_tex = image(material, os.path.join(folder, 'Paper001_2K-JPG_NormalGL.jpg'), fibres, 'Non-Color', projection='BOX')
    normal_map = node(material, 'ShaderNodeNormalMap')
    normal_map.inputs['Strength'].default_value = 0.35
    link(material, normal_tex.outputs['Color'], normal_map.inputs['Color'])
    link(material, normal_map.outputs['Normal'], shader.inputs['Normal'])
    return material


# ---------------------------------------------------------------------------
# Mesh helpers
# ---------------------------------------------------------------------------

def link_object(name, mesh):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def from_bmesh(name, bm, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        mesh.shade_smooth()
    return link_object(name, mesh)


def assign(obj, material):
    obj.data.materials.clear()
    obj.data.materials.append(material)
    return obj


def bevel(obj, width, segments=3, angle=35.0):
    modifier = obj.modifiers.new('Bevel', 'BEVEL')
    modifier.width = width
    modifier.segments = segments
    modifier.limit_method = 'ANGLE'
    modifier.angle_limit = math.radians(angle)
    modifier.harden_normals = True
    modifier.miter_outer = 'MITER_ARC'
    return obj


def sharp_edges(obj, angle=35.0):
    obj.data.set_sharp_from_angle(angle=math.radians(angle))
    return obj


def apply_modifiers(obj):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    mesh = bpy.data.meshes.new_from_object(evaluated, preserve_all_data_layers=True, depsgraph=depsgraph)
    old = obj.data
    obj.modifiers.clear()
    obj.data = mesh
    if old.users == 0:
        bpy.data.meshes.remove(old)
    return obj


def box(name, size, bevel_width=0.0, segments=3, location=(0, 0, 0)):
    """A box with its base on z = 0 of its own origin."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0, 0, size[2] / 2), verts=bm.verts)
    obj = from_bmesh(name, bm, smooth=bool(bevel_width))
    if bevel_width:
        bevel(obj, bevel_width, segments)
    obj.location = location
    return obj


def lathe(name, profile, segments=96):
    """Turns a profile of (radius, height) points about z."""
    bm = bmesh.new()
    verts = [bm.verts.new((r, 0.0, z)) for r, z in profile]
    edges = [bm.edges.new((verts[i], verts[i + 1])) for i in range(len(verts) - 1)]
    bmesh.ops.spin(bm, geom=verts + edges, cent=(0, 0, 0), axis=(0, 0, 1), angle=TAU, steps=segments, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return from_bmesh(name, bm)


def rounded_rect(width, height, radius, corner_segments=6):
    """Outline points of a rounded rectangle centred on the origin, anticlockwise."""
    points = []
    for cx, cy, start in ((width / 2 - radius, height / 2 - radius, 0), (-width / 2 + radius, height / 2 - radius, 90),
                          (-width / 2 + radius, -height / 2 + radius, 180), (width / 2 - radius, -height / 2 + radius, 270)):
        for step in range(corner_segments + 1):
            a = math.radians(start + 90 * step / corner_segments)
            points.append((cx + radius * math.cos(a), cy + radius * math.sin(a)))
    return points


def slab(name, outline, thickness, uv_box=None):
    """A flat plate from an outline, base on z = 0, with a planar UV map across its faces."""
    bm = bmesh.new()
    verts = [bm.verts.new((x, y, 0.0)) for x, y in outline]
    face = bm.faces.new(verts)
    extruded = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, vec=(0, 0, thickness), verts=[g for g in extruded['geom'] if isinstance(g, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    xs, ys = [p[0] for p in outline], [p[1] for p in outline]
    x0, x1, y0, y1 = uv_box or (min(xs), max(xs), min(ys), max(ys))
    layer = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        for loop in f.loops:
            loop[layer].uv = ((loop.vert.co.x - x0) / (x1 - x0), (loop.vert.co.y - y0) / (y1 - y0))
    return from_bmesh(name, bm, smooth=False)


def wire(name, points, radius, material=None, cyclic=False, resolution=12, kind='BEZIER'):
    """A round wire or cord through a list of points."""
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = 5
    curve.resolution_u = resolution
    spline = curve.splines.new(kind)
    if kind == 'BEZIER':
        spline.bezier_points.add(len(points) - 1)
        for point, co in zip(spline.bezier_points, points):
            point.co = co
            point.handle_left_type = point.handle_right_type = 'AUTO'
    else:
        spline.points.add(len(points) - 1)
        for point, co in zip(spline.points, points):
            point.co = (*co, 1.0)
    spline.use_cyclic_u = cyclic
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    if material:
        obj.data.materials.append(material)
    return obj


def ring(name, radius, wire_radius, z=0.0, material=None, segments=96):
    bm = bmesh.new()
    circle = bmesh.ops.create_circle(bm, radius=wire_radius, segments=10)
    bmesh.ops.rotate(bm, verts=circle['verts'], cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    bmesh.ops.translate(bm, verts=circle['verts'], vec=(radius, 0, z))
    bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], cent=(0, 0, 0), axis=(0, 0, 1), angle=TAU, steps=segments, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = from_bmesh(name, bm)
    if material:
        assign(obj, material)
    return obj


def group(name, children, location=(0, 0, 0)):
    """An empty the given objects are parented to, so a prop moves as one."""
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    for child in children:
        child.parent = root
    root.location = location
    return root


def turn(obj, degrees):
    obj.rotation_euler = (obj.rotation_euler[0], obj.rotation_euler[1], math.radians(degrees))
    return obj


# ---------------------------------------------------------------------------
# Scanned props
# ---------------------------------------------------------------------------

def scan_objects(model, names):
    """Appends objects from a Poly Haven model file and puts each one down on the origin: its transform is
    baked into its mesh, then its origin moved to the middle of its base, so `location` places it on a surface."""
    path = asset('models', model, f'{model}.blend')
    with bpy.data.libraries.load(path, link=False) as (source, target):
        missing = [n for n in names if n not in source.objects]
        if missing:
            raise KeyError(f'{model}: no {missing}; has {list(source.objects)}')
        target.objects = list(names)
    result = {}
    for obj in target.objects:
        bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    for obj in target.objects:
        world = obj.matrix_world.copy()
        obj.parent = None
        # A scan that ships rigged (the clock's hands turn on bones) is taken in its rest pose, as a still object.
        for modifier in list(obj.modifiers):
            if modifier.type in {'ARMATURE', 'NODES'}:
                obj.modifiers.remove(modifier)
        obj.data.transform(world)
        obj.matrix_world = Matrix.Identity(4)
        result[obj.name] = obj
    return result


def settle(obj, keep_xy=False):
    """Moves an object's origin to the centre of its base."""
    points = [v.co for v in obj.data.vertices]
    low = min(p.z for p in points)
    cx = 0.0 if keep_xy else (min(p.x for p in points) + max(p.x for p in points)) / 2
    cy = 0.0 if keep_xy else (min(p.y for p in points) + max(p.y for p in points)) / 2
    obj.data.transform(Matrix.Translation((-cx, -cy, -low)))
    obj.data.update()
    return obj
