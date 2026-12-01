"""
What is on the desk.

Nothing here is decoration. Every object is the subject of a real problem in
the archive, and is built to that problem's own figures:

  lamp     AMC 12B 2023, Problem 21   a shade that is the frustum of a cone, 6 in across the top,
                                      12 in across the bottom, 3*sqrt(3) in tall
  clock    AMC 12B 2025, Problem 16   started at midnight, stopped 2025 minutes later: 9:45
  dice     AMC 12B 2023, Problem 23   n dice whose product takes 936 values: there are eleven
  coins    AIME I 2021, Problem 4     66 identical coins in three piles, each larger than the last
  cards    AIME I 2020, Problem 5     six cards numbered 1 to 6 in a row; remove one and five are in order
  book     AIME I 2016, Problem 5     a 374-page book
  mug      AMC 12B 2025, Problem 1    a large mug of pour-over coffee
  rooks    AIME II 2016, Problem 13   six rooks on a 6 x 6 board, no two sharing a row or a column
  circles  AMC 12A 2015, Problem 11   a circle of radius 2, a circle of radius 3, and their common tangents
  pentagon AMC 12B 2023, Problem 25   a paper pentagon with its five corners folded to the centre

and the pile of paper is the archive itself: 233 past papers, one sheaf each.
"""

import math
import random

import bpy  # noqa: I001
import bmesh
from mathutils import Matrix, Vector, noise

import kit as K

TAU = math.tau
INCH = 0.0254


# ---------------------------------------------------------------------------
# The room
# ---------------------------------------------------------------------------

def desk(width=1.8, depth=0.9, thickness=0.034):
    top = K.box('Desk', (width, depth, thickness), bevel_width=0.003, segments=4)
    top.location = (0, 0, -thickness)
    wood = K.scanned('Desk wood', 'fine_grained_wood', scale=0.85, rotation=math.pi / 2, value=0.78, saturation=1.05, rough_gain=0.85,
                     rough_add=0.05, normal=0.9, projection='BOX', Coat_Weight=0.25, Coat_Roughness=0.16)
    K.touched(wood, 0.22, 1.7, 'Smear002', seed=3, coat=True)
    K.touched(wood, 0.16, 2.6, 'SurfaceImperfections003', seed=5)
    K.assign(top, wood)
    return top


def desk_pad(width=0.86, depth=0.46, thickness=0.0026):
    """A suede writing pad: something soft for the paper to lie on."""
    pad = K.slab('Pad', K.rounded_rect(width, depth, 0.014, 8), thickness)
    pad.data.shade_smooth()
    K.bevel(pad, 0.0009, 3)
    suede = K.scanned('Suede', 'scuba_suede', scale=5.5, saturation=0.72, value=0.46, tint=(0.82, 0.98, 1.0), rough_add=0.08, normal=1.2,
                      projection='BOX', Sheen_Weight=0.55, Sheen_Roughness=0.45, Specular_IOR_Level=0.2)
    K.assign(pad, suede)
    return pad


def wall(y, colour=(0.105, 0.135, 0.14)):
    bpy.ops.mesh.primitive_plane_add(size=1.0)
    plane = bpy.context.active_object
    plane.name = 'Wall'
    plane.scale = (6.0, 3.2, 1.0)
    plane.rotation_euler = (math.pi / 2, 0, 0)
    plane.location = (0, y, 0.9)
    plaster = K.scanned('Plaster', 'plastered_wall_04', scale=0.9, color=colour, rough_gain=0.9, rough_add=0.12, normal=0.7, projection='BOX')
    # The scan's own mottling, laid faintly over the paint, so the wall is not one flat value.
    vector = K.mapping(plaster, 0.9)
    mottle = K.image(plaster, K.asset('tex', 'plastered_wall_04', 'diffuse.jpg'), vector, projection='BOX')
    grey = K.node(plaster, 'ShaderNodeRGBToBW')
    K.link(plaster, mottle.outputs['Color'], grey.inputs['Color'])
    ramp = K.node(plaster, 'ShaderNodeMapRange')
    ramp.inputs['From Min'].default_value = 0.25
    ramp.inputs['From Max'].default_value = 0.85
    ramp.inputs['To Min'].default_value = 0.78
    ramp.inputs['To Max'].default_value = 1.12
    K.link(plaster, grey.outputs['Val'], ramp.inputs['Value'])
    mix = K.node(plaster, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    mix.inputs['Factor'].default_value = 1.0
    mix.inputs[6].default_value = (*colour, 1.0)
    K.link(plaster, ramp.outputs['Result'], mix.inputs[7])
    K.link(plaster, mix.outputs[2], K.bsdf(plaster).inputs['Base Color'])
    K.assign(plane, plaster)
    return plane


def window(position, target, width=1.1, height=1.5, bars=(2, 3), bar=0.045):
    """A window as its frame: a card with panes cut out, for a sun or a sky to shine through."""
    bm = bmesh.new()
    cols, rows = bars
    pane_w = (width - bar * (cols + 1)) / cols
    pane_h = (height - bar * (rows + 1)) / rows
    outer = 2.4

    def quad(x0, y0, x1, y1):
        bm.faces.new([bm.verts.new((x, y, 0)) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))])

    # the wall around the opening
    quad(-outer, -outer, outer, -height / 2)
    quad(-outer, height / 2, outer, outer)
    quad(-outer, -height / 2, -width / 2, height / 2)
    quad(width / 2, -height / 2, outer, height / 2)
    for c in range(cols + 1):
        x = -width / 2 + c * (pane_w + bar)
        quad(x, -height / 2, x + bar, height / 2)
    for r in range(rows + 1):
        y = -height / 2 + r * (pane_h + bar)
        quad(-width / 2, y, width / 2, y + bar)
    frame = K.from_bmesh('Window frame', bm, smooth=False)
    frame.location = position
    K.aim(frame, target)
    black = K.principled('Frame', (0.02, 0.02, 0.02), Roughness=0.9)
    K.assign(frame, black)
    frame.visible_camera = False
    frame.visible_glossy = False
    return frame


# ---------------------------------------------------------------------------
# Paper
# ---------------------------------------------------------------------------

def sheet(name, material, width=0.210, height=0.297, lifts=(0.0, 0.0, 0.0, 0.0), wave=0.0006, seed=0, nx=30, ny=42, thickness=0.00011):
    """A sheet of paper lying on a surface: never quite flat. `lifts` is how far each corner stands up,
    in metres, from the near left corner round anticlockwise: a sheet that lies on another keeps the
    corners it covers down."""
    rng = random.Random(seed)
    corners = [(-width / 2, -height / 2), (width / 2, -height / 2), (width / 2, height / 2), (-width / 2, height / 2)]
    reach = min(width, height) * rng.uniform(0.45, 0.6)
    bm = bmesh.new()
    layer = bm.loops.layers.uv.new('UVMap')
    grid = []
    for j in range(ny + 1):
        row = []
        for i in range(nx + 1):
            x = -width / 2 + width * i / nx
            y = -height / 2 + height * j / ny
            z = wave * 0.5 * (1.0 + noise.noise(Vector((x * 9.0 + seed * 3.1, y * 9.0, seed * 0.7))))
            for (cx, cy), up in zip(corners, lifts):
                near = max(0.0, 1.0 - math.hypot(x - cx, y - cy) / reach)
                z += up * near * near * (3 - 2 * near)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for j in range(ny):
        for i in range(nx):
            face = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            for loop in face.loops:
                loop[layer].uv = (loop.vert.co.x / width + 0.5, loop.vert.co.y / height + 0.5)
    obj = K.from_bmesh(name, bm)
    solid = obj.modifiers.new('Thickness', 'SOLIDIFY')
    solid.thickness = thickness
    solid.offset = 1.0
    K.assign(obj, material)
    return obj


EDGE_TINTS = [(0.93, 0.92, 0.88), (0.95, 0.93, 0.86), (0.90, 0.91, 0.89), (0.94, 0.90, 0.80), (0.86, 0.90, 0.92), (0.93, 0.89, 0.84)]


def paper_stack(count=233, seed=11, width=0.210, height=0.297, tabs=()):
    """The archive as a pile: one sheaf for each past paper, as they would stack up over sixty-seven years.
    Each sheaf is its own thin block, a little off square from the one below, so the pile has the uneven
    edge a real one has. `tabs` are (index, label image) for the dated slips left sticking out."""
    rng = random.Random(seed)
    bm = bmesh.new()
    layer = bm.loops.layers.uv.new('UVMap')
    z = 0.0
    lean_x = lean_y = 0.0
    levels = []
    for index in range(count):
        t = rng.choice((0.00045, 0.0006, 0.0006, 0.0008, 0.0008, 0.001, 0.0013))
        lean_x += rng.uniform(-0.0006, 0.0006)
        lean_y += rng.uniform(-0.0005, 0.0005)
        lean_x *= 0.97
        lean_y *= 0.97
        stray = rng.random() < 0.07
        dx = lean_x + rng.uniform(-0.0016, 0.0016) + (rng.uniform(-0.008, 0.008) if stray else 0.0)
        dy = lean_y + rng.uniform(-0.0016, 0.0016) + (rng.uniform(-0.006, 0.006) if stray else 0.0)
        angle = math.radians(rng.uniform(-0.7, 0.7) + (rng.uniform(-3.5, 3.5) if stray else 0.0))
        turn = Matrix.Translation((dx, dy, z)) @ Matrix.Rotation(angle, 4, 'Z')
        made = bmesh.ops.create_cube(bm, size=1.0, matrix=turn @ Matrix.Diagonal((width, height, t, 1.0)) @ Matrix.Translation((0, 0, 0.5)))
        tint = rng.randrange(len(EDGE_TINTS))
        for vert in made['verts']:
            for face in vert.link_faces:
                face.material_index = tint
        levels.append((z, t, turn))
        z += t + rng.choice((0.0, 0.0, 0.00004, 0.00009))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for face in bm.faces:
        for loop in face.loops:
            loop[layer].uv = (loop.vert.co.x / width + 0.5, loop.vert.co.y / height + 0.5)
    pile = K.from_bmesh('Archive', bm, smooth=False)
    for index, tint in enumerate(EDGE_TINTS):
        material = K.paper_material(f'Sheaf {index}', color=tint, fibre=30.0)
        # The cut edge of a sheaf is leaves, not a slab: fine ridges, one per leaf.
        coords = K.node(material, 'ShaderNodeTexCoord')
        split = K.node(material, 'ShaderNodeSeparateXYZ')
        K.link(material, coords.outputs['Object'], split.inputs['Vector'])
        ridges = K.math_node(material, 'SINE', K.math_node(material, 'MULTIPLY', split.outputs['Z'], TAU / 0.00011))
        bump = K.node(material, 'ShaderNodeBump')
        bump.inputs['Strength'].default_value = 0.35
        bump.inputs['Distance'].default_value = 0.00004
        K.link(material, ridges, bump.inputs['Height'])
        normal = K.bsdf(material).inputs['Normal'].links[0].from_socket
        K.link(material, normal, bump.inputs['Normal'])
        K.link(material, bump.outputs['Normal'], K.bsdf(material).inputs['Normal'])
        pile.data.materials.append(material)
    parts = [pile]
    for index, label in tabs:
        level, t, turn = levels[min(index, count - 1)]
        # A slip under the whole pile cannot hang: it lies out flat on the desk.
        droop = math.radians(rng.uniform(62, 80)) if level > 0.03 else math.radians(max(0.0, (level - 0.004) * 2600))
        slip = hanging_slip(f'Slip {index}', label, inside=rng.uniform(0.03, 0.045), hang=rng.uniform(0.024, 0.031), droop=droop)
        # Slid in between two sheaves, most of it hidden, the dated end out over the front edge and hanging.
        slip.matrix_world = turn @ Matrix.Translation((rng.uniform(-0.075, 0.075), -height / 2, t)) @ Matrix.Rotation(math.radians(rng.uniform(-4, 4)), 4, 'Z')
        parts.append(slip)
    return K.group('Archive pile', parts), z


def hanging_slip(name, label, width=0.03, inside=0.04, hang=0.028, droop=math.radians(70), bend=0.005):
    """A strip of manila left in a pile to mark a place: flat where the paper above holds it, then out
    over the edge and down under its own weight. It runs from y = +inside back into the pile to the edge
    at y = 0; the label is printed at the end that hangs."""
    path = [(inside, 0.0), (0.0, 0.0)]
    steps = 8
    for step in range(1, steps + 1):
        a = droop * step / steps
        path.append((-bend * math.sin(a), -bend * (1 - math.cos(a))))
    end = path[-1]
    path.append((end[0] - hang * math.cos(droop), end[1] - hang * math.sin(droop)))
    lengths = [0.0]
    for (y0, z0), (y1, z1) in zip(path, path[1:]):
        lengths.append(lengths[-1] + math.hypot(y1 - y0, z1 - z0))
    bm = bmesh.new()
    layer = bm.loops.layers.uv.new('UVMap')
    rows = [(bm.verts.new((-width / 2, y, z)), bm.verts.new((width / 2, y, z)), 1.0 - along / lengths[-1]) for (y, z), along in zip(path, lengths)]
    for (a0, a1, v0), (b0, b1, v1) in zip(rows, rows[1:]):
        face = bm.faces.new((a0, a1, b1, b0))
        for loop, uv in zip(face.loops, ((0.0, v0), (1.0, v0), (1.0, v1), (0.0, v1))):
            loop[layer].uv = uv
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    strip = K.from_bmesh(name, bm)
    solid = strip.modifiers.new('Thickness', 'SOLIDIFY')
    solid.thickness = 0.00024
    solid.offset = 1.0
    K.assign(strip, K.paper_material(f'{name} manila', label, color=(0.83, 0.70, 0.46), fibre=40.0))
    return strip


# ---------------------------------------------------------------------------
# The lamp
# ---------------------------------------------------------------------------

SHADE_TOP = 6 * INCH / 2
SHADE_BOTTOM = 12 * INCH / 2
SHADE_HEIGHT = 3 * math.sqrt(3) * INCH


def lamp(bulb_power=1.0):
    """A table lamp whose shade is the frustum the problem describes, to the inch."""
    brass = K.metal('Lamp brass', (0.74, 0.55, 0.27), roughness=0.3, scratches=0.16, scale=9.0, seed=2)
    parts = []
    base = K.lathe('Lamp base', [(0.0, 0.0), (0.082, 0.0), (0.084, 0.0015), (0.084, 0.006), (0.081, 0.0095), (0.062, 0.0125), (0.03, 0.0155),
                                 (0.016, 0.019), (0.0115, 0.026), (0.0098, 0.040), (0.0098, 0.044), (0.0125, 0.046), (0.0125, 0.050),
                                 (0.0082, 0.052), (0.0082, 0.292), (0.0, 0.292)], 128)
    K.assign(base, brass)
    parts.append(base)
    felt = K.lathe('Lamp felt', [(0.0, -0.0), (0.079, 0.0), (0.079, 0.0012), (0.0, 0.0012)], 64)
    felt.location.z = -0.0006
    K.assign(felt, K.principled('Felt', (0.03, 0.05, 0.04), Roughness=0.95, Sheen_Weight=0.6))
    parts.append(felt)

    shade_bottom_z = 0.300
    shade_top_z = shade_bottom_z + SHADE_HEIGHT
    socket = K.lathe('Lamp socket', [(0.0, 0.288), (0.0135, 0.288), (0.0165, 0.292), (0.0165, 0.318), (0.0185, 0.320), (0.0185, 0.328),
                                     (0.0145, 0.330), (0.0, 0.330)], 64)
    K.assign(socket, brass)
    parts.append(socket)
    switch = K.lathe('Lamp switch', [(0.0, 0.0), (0.0042, 0.0), (0.0046, 0.001), (0.0046, 0.011), (0.0036, 0.0125), (0.0, 0.0125)], 24)
    switch.rotation_euler = (0, math.pi / 2, 0)
    switch.location = (0.0165, 0.0, 0.305)
    K.assign(switch, K.principled('Bakelite', (0.018, 0.014, 0.012), Roughness=0.32))
    parts.append(switch)

    bulb_z = 0.372
    neck = K.lathe('Bulb neck', [(0.0, 0.328), (0.013, 0.328), (0.0135, 0.340), (0.019, 0.350), (0.0, 0.350)], 48)
    K.assign(neck, K.principled('Bulb glass', (0.95, 0.93, 0.88), Roughness=0.5, Subsurface_Weight=0.0))
    parts.append(neck)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0295, segments=48, ring_count=24, location=(0, 0, bulb_z))
    bulb = bpy.context.active_object
    bulb.name = 'Bulb'
    bulb.data.shade_smooth()
    glow = bpy.data.materials.new('Bulb glow')
    glow.use_nodes = True
    glow.node_tree.nodes.clear()
    emission = glow.node_tree.nodes.new('ShaderNodeEmission')
    emission.name = 'Glow'
    emission.inputs['Color'].default_value = (*K.blackbody(2750), 1.0)
    emission.inputs['Strength'].default_value = bulb_power
    out = glow.node_tree.nodes.new('ShaderNodeOutputMaterial')
    glow.node_tree.links.new(emission.outputs['Emission'], out.inputs['Surface'])
    K.assign(bulb, glow)
    parts.append(bulb)

    # The shade: one skin of linen on a wire ring top and bottom, lit from inside.
    bm = bmesh.new()
    layer = bm.loops.layers.uv.new('UVMap')
    slant = math.hypot(SHADE_BOTTOM - SHADE_TOP, SHADE_HEIGHT)
    segments, rows = 160, 12
    rings = []
    for row in range(rows + 1):
        k = row / rows
        radius = SHADE_BOTTOM + (SHADE_TOP - SHADE_BOTTOM) * k
        rings.append([bm.verts.new((radius * math.cos(TAU * s / segments), radius * math.sin(TAU * s / segments), shade_bottom_z + SHADE_HEIGHT * k))
                      for s in range(segments)])
    for row in range(rows):
        for s in range(segments):
            n = (s + 1) % segments
            face = bm.faces.new((rings[row][s], rings[row][n], rings[row + 1][n], rings[row + 1][s]))
            us = (s / segments, (s + 1) / segments, (s + 1) / segments, s / segments)
            vs = (row / rows, row / rows, (row + 1) / rows, (row + 1) / rows)
            for loop, u, v in zip(face.loops, us, vs):
                # In metres along the cloth, so the weave keeps its size all the way up the cone.
                loop[layer].uv = (u * TAU * SHADE_BOTTOM, v * slant)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    shade = K.from_bmesh('Lampshade', bm)
    K.assign(shade, shade_material())
    parts.append(shade)

    tape = K.principled('Shade binding', (0.50, 0.42, 0.30), Roughness=0.85, Sheen_Weight=0.4)
    for label, radius, z0, lean in (('bottom', SHADE_BOTTOM, shade_bottom_z, 1), ('top', SHADE_TOP, shade_top_z, -1)):
        run = (SHADE_TOP - SHADE_BOTTOM) / SHADE_HEIGHT
        z1 = z0 + lean * 0.009
        r1 = radius + run * (z1 - z0)
        band = K.lathe(f'Shade binding {label}', [(radius - 0.0004, z0 - lean * 0.0006), (radius + 0.0007, z0), (r1 + 0.0007, z1), (r1 - 0.0002, z1)], 160)
        K.assign(band, tape)
        parts.append(band)
        parts.append(K.ring(f'Shade wire {label}', radius - 0.0016, 0.0013, z0 + lean * 0.0016, brass, 128))

    # The fitter: three spokes from the top ring to a washer on the harp, and the finial that holds it down.
    hub_z = shade_top_z - 0.012
    for k in range(3):
        a = TAU * k / 3 + 0.4
        parts.append(K.wire(f'Shade spoke {k}', [(SHADE_TOP * 0.985 * math.cos(a), SHADE_TOP * 0.985 * math.sin(a), shade_top_z - 0.002),
                                                 (SHADE_TOP * 0.5 * math.cos(a), SHADE_TOP * 0.5 * math.sin(a), hub_z + 0.003),
                                                 (0.006 * math.cos(a), 0.006 * math.sin(a), hub_z)], 0.0012, brass))
    harp = [(0.017, 0.0, 0.322), (0.036, 0.0, 0.340), (0.044, 0.0, 0.372), (0.036, 0.0, 0.404), (0.012, 0.0, hub_z - 0.004), (0.0, 0.0, hub_z - 0.002),
            (-0.012, 0.0, hub_z - 0.004), (-0.036, 0.0, 0.404), (-0.044, 0.0, 0.372), (-0.036, 0.0, 0.340), (-0.017, 0.0, 0.322)]
    harp_wire = K.wire('Lamp harp', harp, 0.0016, brass)
    harp_wire.rotation_euler = (0, 0, math.radians(70))
    parts.append(harp_wire)
    finial = K.lathe('Lamp finial', [(0.0, hub_z - 0.002), (0.0085, hub_z - 0.002), (0.0085, hub_z), (0.004, hub_z + 0.001), (0.0035, hub_z + 0.005),
                                     (0.0068, hub_z + 0.010), (0.0072, hub_z + 0.016), (0.004, hub_z + 0.022), (0.0, hub_z + 0.0235)], 40)
    K.assign(finial, brass)
    parts.append(finial)
    return K.group('Lamp', parts), bulb


def shade_material():
    """Linen with a light behind it. Seen from outside it is the cloth in the room's light plus the bulb's
    light coming through it, more through the open weave than through a thick thread; the inside is the
    pale lining that throws the light down."""
    material = bpy.data.materials.new('Shade linen')
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = K.bsdf(material)
    vector = K.mapping(material, 4.2, source='UV')
    weave = K.image(material, K.asset('tex', 'rough_linen', 'diffuse.jpg'), vector)
    grey = K.node(material, 'ShaderNodeRGBToBW')
    K.link(material, weave.outputs['Color'], grey.inputs['Color'])
    # How open the weave is: the scan's own light and dark, stretched so slubs and thin places read from across a room.
    open_weave = K.node(material, 'ShaderNodeMapRange')
    open_weave.inputs['From Min'].default_value = 0.22
    open_weave.inputs['From Max'].default_value = 0.62
    open_weave.inputs['To Min'].default_value = 0.28
    open_weave.inputs['To Max'].default_value = 1.0
    K.link(material, grey.outputs['Val'], open_weave.inputs['Value'])
    # Slubs: linen thread is uneven, so some run thick for a few centimetres, across the shade and up it.
    coords = K.node(material, 'ShaderNodeTexCoord')
    slubs = []
    for stretch, seed in (((1.2, 420.0, 1.0), 3.0), ((380.0, 2.2, 1.0), 11.0)):
        squeezed = K.node(material, 'ShaderNodeMapping')
        squeezed.inputs['Scale'].default_value = stretch
        squeezed.inputs['Location'].default_value = (seed, seed * 0.37, 0.0)
        K.link(material, coords.outputs['UV'], squeezed.inputs['Vector'])
        streaks = K.node(material, 'ShaderNodeTexNoise')
        streaks.inputs['Scale'].default_value = 9.0
        streaks.inputs['Detail'].default_value = 3.0
        streaks.inputs['Roughness'].default_value = 0.65
        K.link(material, squeezed.outputs['Vector'], streaks.inputs['Vector'])
        band = K.node(material, 'ShaderNodeMapRange')
        band.inputs['From Min'].default_value = 0.34
        band.inputs['From Max'].default_value = 0.68
        band.inputs['To Min'].default_value = 0.62
        band.inputs['To Max'].default_value = 1.0
        K.link(material, streaks.outputs['Fac'], band.inputs['Value'])
        slubs.append(band.outputs['Result'])
    density = K.math_node(material, 'MULTIPLY', K.math_node(material, 'MULTIPLY', slubs[0], slubs[1]), open_weave.outputs['Result'])
    thread = K.node(material, 'ShaderNodeCombineColor')
    for channel in ('Red', 'Green', 'Blue'):
        K.link(material, density, thread.inputs[channel])
    cloth = K.multiply(material, thread.outputs['Color'], (0.66, 0.55, 0.40))
    facing = K.node(material, 'ShaderNodeNewGeometry')
    lining = K.node(material, 'ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    K.link(material, facing.outputs['Backfacing'], lining.inputs['Factor'])
    K.link(material, cloth, lining.inputs[6])
    lining.inputs[7].default_value = (0.88, 0.83, 0.72, 1.0)
    K.link(material, lining.outputs[2], shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = 0.85
    shader.inputs['Sheen Weight'].default_value = 0.3
    normal_tex = K.image(material, K.asset('tex', 'rough_linen', 'nor_gl.jpg'), vector, 'Non-Color')
    normal_map = K.node(material, 'ShaderNodeNormalMap')
    normal_map.inputs['Strength'].default_value = 1.6
    K.link(material, normal_tex.outputs['Color'], normal_map.inputs['Color'])
    K.link(material, normal_map.outputs['Normal'], shader.inputs['Normal'])
    through = K.node(material, 'ShaderNodeBsdfTranslucent')
    K.link(material, K.multiply(material, thread.outputs['Color'], (1.0, 0.74, 0.46)), through.inputs['Color'])
    K.link(material, normal_map.outputs['Normal'], through.inputs['Normal'])
    mix = K.node(material, 'ShaderNodeMixShader')
    mix.name = 'Through'
    mix.inputs['Fac'].default_value = 0.034
    output = next(n for n in nodes if n.type == 'OUTPUT_MATERIAL')
    K.link(material, shader.outputs['BSDF'], mix.inputs[1])
    K.link(material, through.outputs['BSDF'], mix.inputs[2])
    K.link(material, mix.outputs['Shader'], output.inputs['Surface'])
    return material


def cord(points, radius=0.0028):
    """The lamp's flex: braided cloth over the wire."""
    material = K.principled('Flex', (0.10, 0.07, 0.045), Roughness=0.78, Sheen_Weight=0.4)
    coords = K.node(material, 'ShaderNodeTexCoord')
    wave = K.node(material, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='DIAGONAL')
    wave.inputs['Scale'].default_value = 900.0
    K.link(material, coords.outputs['UV'], wave.inputs['Vector'])
    bump = K.node(material, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.5
    bump.inputs['Distance'].default_value = 0.0004
    K.link(material, wave.outputs['Fac'], bump.inputs['Height'])
    K.link(material, bump.outputs['Normal'], K.bsdf(material).inputs['Normal'])
    return K.wire('Lamp flex', points, radius, material, resolution=24)


# ---------------------------------------------------------------------------
# The clock
# ---------------------------------------------------------------------------

def clock(hours=9, minutes=45, seconds=22):
    """A scanned alarm clock, its hands turned to the time the problem stops it at."""
    names = ['alarm_clock_01', 'alarm_clock_01_glass', 'alarm_clock_01_hour_hand', 'alarm_clock_01_minute_hand', 'alarm_clock_01_second_hand']
    parts = K.scan_objects('alarm_clock_01', names)
    body = parts['alarm_clock_01']
    low = min(v.co.z for v in body.data.vertices)

    def set_hand(obj, clockwise_degrees):
        # The face looks along -y: seen from the front, x is to the right and z is up.
        verts = [v.co.copy() for v in obj.data.vertices]
        # The arbor is where the hand is widest about; the scan keeps every hand's pivot on the face's axis.
        pivot = Vector((0.0, 0.0, 0.065 + 0.0))
        tip = max(verts, key=lambda v: (v.x - pivot.x) ** 2 + (v.z - pivot.z) ** 2)
        now = math.atan2(tip.x - pivot.x, tip.z - pivot.z)
        delta = math.radians(clockwise_degrees) - now
        spin = Matrix.Translation(pivot) @ Matrix.Rotation(delta, 4, 'Y') @ Matrix.Translation(-pivot)
        obj.data.transform(spin)
        obj.data.update()

    set_hand(parts['alarm_clock_01_minute_hand'], minutes * 6.0 + seconds * 0.1)
    set_hand(parts['alarm_clock_01_hour_hand'], (hours % 12) * 30.0 + minutes * 0.5)
    set_hand(parts['alarm_clock_01_second_hand'], seconds * 6.0)
    for obj in parts.values():
        obj.data.transform(Matrix.Translation((0, 0, -low)))
        obj.data.update()
    hand = parts['alarm_clock_01_hour_hand'].data.vertices
    dial = (0.0, sum(v.co.y for v in hand) / len(hand), 0.065 - low)
    return K.group('Clock', list(parts.values())), dial


# ---------------------------------------------------------------------------
# Dice
# ---------------------------------------------------------------------------

PIPS = {
    1: [(0, 0)],
    2: [(-1, -1), (1, 1)],
    3: [(-1, -1), (0, 0), (1, 1)],
    4: [(-1, -1), (-1, 1), (1, -1), (1, 1)],
    5: [(-1, -1), (-1, 1), (0, 0), (1, -1), (1, 1)],
    6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)],
}
# Opposite faces add to seven, and 1, 2, 3 run anticlockwise about their corner, as on a Western die.
DIE_FACES = {1: ((0, 0, 1), (1, 0, 0), (0, 1, 0)), 6: ((0, 0, -1), (1, 0, 0), (0, -1, 0)), 2: ((0, -1, 0), (1, 0, 0), (0, 0, 1)),
             5: ((0, 1, 0), (-1, 0, 0), (0, 0, 1)), 3: ((1, 0, 0), (0, 1, 0), (0, 0, 1)), 4: ((-1, 0, 0), (0, -1, 0), (0, 0, 1))}


def die_mesh(size=0.016, pip=0.0019, spacing=0.0041):
    """One die: a rounded cube with its pips drilled, as the real thing is made."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=size)
    bmesh.ops.bevel(bm, geom=bm.verts[:] + bm.edges[:], offset=size * 0.11, segments=5, profile=0.5, affect='EDGES')
    blank = K.from_bmesh('Die blank', bm)
    drill = bmesh.new()
    for value, (normal, right, up) in DIE_FACES.items():
        n, r, u = Vector(normal), Vector(right), Vector(up)
        for a, b in PIPS[value]:
            centre = n * (size / 2 + pip * 0.55) + r * (a * spacing) + u * (b * spacing)
            bmesh.ops.create_uvsphere(drill, u_segments=24, v_segments=12, radius=pip, matrix=Matrix.Translation(centre))
    cutter = K.from_bmesh('Die drill', drill)
    blank.data.materials.append(die_material())
    cutter.data.materials.append(K.principled('Pip paint', (0.93, 0.92, 0.88), Roughness=0.42))
    cut = blank.modifiers.new('Drill', 'BOOLEAN')
    cut.operation = 'DIFFERENCE'
    cut.object = cutter
    cut.solver = 'EXACT'
    cut.material_mode = 'TRANSFER'
    K.apply_modifiers(blank)
    bpy.data.objects.remove(cutter)
    blank.data.shade_smooth()
    K.sharp_edges(blank, 50)
    return blank


def die_material():
    """Cast red acrylic: clear enough to carry light through, deep enough to be dark in the middle."""
    material = K.principled('Die acrylic', (0.62, 0.012, 0.02), Roughness=0.09, IOR=1.49, Transmission_Weight=1.0, Specular_IOR_Level=0.5)
    K.touched(material, 0.16, 60.0, 'Scratches003', seed=7)
    K.touched(material, 0.10, 40.0, 'Fingerprints004', seed=8)
    volume = K.node(material, 'ShaderNodeVolumeAbsorption')
    volume.inputs['Color'].default_value = (0.95, 0.10, 0.08, 1.0)
    volume.inputs['Density'].default_value = 90.0
    output = next(n for n in material.node_tree.nodes if n.type == 'OUTPUT_MATERIAL')
    K.link(material, volume.outputs['Volume'], output.inputs['Volume'])
    K.see_through_shadow(material, (0.55, 0.03, 0.03))
    return material


# How a die lies with a given face up: the rotation that brings that face's normal to +z.
FACE_UP = {1: (0, 0, 0), 6: (math.pi, 0, 0), 2: (-math.pi / 2, 0, 0), 5: (math.pi / 2, 0, 0), 3: (0, -math.pi / 2, 0), 4: (0, math.pi / 2, 0)}


def dice(placements, size=0.016):
    """`placements` is a list of (x, y, face up, turn in degrees)."""
    source = die_mesh(size)
    made = []
    for index, (x, y, face, degrees) in enumerate(placements):
        obj = source if index == 0 else source.copy()
        if index:
            bpy.context.collection.objects.link(obj)
        obj.name = f'Die {index + 1}'
        tilt = Matrix.Rotation(math.radians(degrees), 4, 'Z') @ Matrix.Rotation(FACE_UP[face][0], 4, 'X') @ Matrix.Rotation(FACE_UP[face][1], 4, 'Y')
        obj.matrix_world = Matrix.Translation((x, y, size / 2)) @ tilt
        made.append(obj)
    return made


# ---------------------------------------------------------------------------
# Coins
# ---------------------------------------------------------------------------

def coin_material():
    """Struck bronze that has been in pockets: each coin a slightly different age, darker in the recesses."""
    material = K.principled('Coin bronze', (0.78, 0.52, 0.27), Metallic=1.0, Roughness=0.34)
    shader = K.bsdf(material)
    coords = K.node(material, 'ShaderNodeTexCoord')
    split = K.node(material, 'ShaderNodeSeparateXYZ')
    K.link(material, coords.outputs['Object'], split.inputs['Vector'])
    relief = K.image(material, K.art('coin-relief.png'), K.mapping(material, 1.0, source='UV'), 'Non-Color', extension='EXTEND')
    info = K.node(material, 'ShaderNodeObjectInfo')
    age = K.node(material, 'ShaderNodeValToRGB')
    age.color_ramp.elements[0].color = (0.50, 0.30, 0.14, 1.0)
    age.color_ramp.elements[1].color = (0.92, 0.66, 0.36, 1.0)
    K.link(material, info.outputs['Random'], age.inputs['Fac'])
    # Tarnish settles where a thumb cannot reach: the low ground of the relief.
    low = K.math_node(material, 'MULTIPLY_ADD', relief.outputs['Color'], 0.5, 0.5, clamp=True)
    tone = K.node(material, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    tone.inputs['Factor'].default_value = 1.0
    K.link(material, age.outputs['Color'], tone.inputs[6])
    grey = K.node(material, 'ShaderNodeCombineColor')
    for channel in ('Red', 'Green', 'Blue'):
        K.link(material, low, grey.inputs[channel])
    K.link(material, grey.outputs['Color'], tone.inputs[7])
    K.link(material, tone.outputs[2], shader.inputs['Base Color'])
    K.touched(material, 0.22, 120.0, 'Scratches003', seed=21)
    rough = shader.inputs['Roughness'].links[0].from_socket
    K.link(material, K.math_node(material, 'MULTIPLY_ADD', K.math_node(material, 'SUBTRACT', 1.0, relief.outputs['Color']), 0.22, rough, clamp=True),
           shader.inputs['Roughness'])
    # The milled edge: fine reeds round the rim, by the angle about the coin's axis.
    angle = K.math_node(material, 'ARCTAN2', split.outputs['Y'], split.outputs['X'])
    reeds = K.math_node(material, 'SINE', K.math_node(material, 'MULTIPLY', angle, 110.0))
    side = K.node(material, 'ShaderNodeNewGeometry')
    normal = K.node(material, 'ShaderNodeSeparateXYZ')
    K.link(material, side.outputs['Normal'], normal.inputs['Vector'])
    on_edge = K.math_node(material, 'LESS_THAN', K.math_node(material, 'ABSOLUTE', normal.outputs['Z']), 0.5)
    height = K.node(material, 'ShaderNodeMix')
    K.link(material, on_edge, height.inputs['Factor'])
    K.link(material, relief.outputs['Color'], height.inputs[2])
    K.link(material, K.math_node(material, 'MULTIPLY_ADD', reeds, 0.25, 0.5), height.inputs[3])
    bump = K.node(material, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 1.0
    bump.inputs['Distance'].default_value = 0.00016
    K.link(material, height.outputs[0], bump.inputs['Height'])
    K.link(material, bump.outputs['Normal'], shader.inputs['Normal'])
    return material


def coin_mesh(radius=0.0095, thickness=0.00155):
    bm = bmesh.new()
    layer = bm.loops.layers.uv.new('UVMap')
    made = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=72, radius1=radius, radius2=radius, depth=thickness)
    bmesh.ops.translate(bm, verts=made['verts'], vec=(0, 0, thickness / 2))
    rims = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-9]
    bmesh.ops.bevel(bm, geom=rims, offset=0.00016, segments=2, profile=0.5, affect='EDGES')
    for face in bm.faces:
        for loop in face.loops:
            loop[layer].uv = (loop.vert.co.x / (2 * radius) + 0.5, loop.vert.co.y / (2 * radius) + 0.5)
    obj = K.from_bmesh('Coin', bm)
    K.sharp_edges(obj, 40)
    K.assign(obj, coin_material())
    return obj


def coin_piles(piles, radius=0.0095, thickness=0.00155, seed=5):
    """`piles` is a list of (x, y, count). Coins in a pile are never square on one another."""
    rng = random.Random(seed)
    source = coin_mesh(radius, thickness)
    made = []
    first = True
    for x, y, count in piles:
        dx = dy = 0.0
        for level in range(count):
            obj = source if first else source.copy()
            if not first:
                bpy.context.collection.objects.link(obj)
            first = False
            dx = dx * 0.85 + rng.uniform(-0.0007, 0.0007)
            dy = dy * 0.85 + rng.uniform(-0.0007, 0.0007)
            flip = Matrix.Rotation(math.pi, 4, 'X') @ Matrix.Translation((0, 0, -thickness)) if rng.random() < 0.5 else Matrix.Identity(4)
            obj.matrix_world = Matrix.Translation((x + dx, y + dy, level * (thickness + 0.00003))) @ Matrix.Rotation(rng.uniform(0, TAU), 4, 'Z') @ flip
            obj.name = f'Coin {len(made) + 1}'
            made.append(obj)
    return made


# ---------------------------------------------------------------------------
# The mug
# ---------------------------------------------------------------------------

def mug(fill=0.8):
    """A large stoneware mug, most of a pour-over still in it."""
    r, h, wall_t = 0.044, 0.098, 0.0042
    outer = [(0.0, 0.0018), (r - 0.012, 0.0018), (r - 0.010, 0.0), (r - 0.006, 0.0), (r - 0.003, 0.0014), (r - 0.0008, 0.006), (r, 0.016),
             (r + 0.0006, h * 0.5), (r + 0.0002, h - 0.004), (r - 0.0006, h - 0.001), (r - wall_t / 2, h)]
    inner = [(r - wall_t + 0.0006, h - 0.001), (r - wall_t, h - 0.004), (r - wall_t - 0.0004, h * 0.5), (r - wall_t - 0.0012, 0.016),
             (r - wall_t - 0.005, 0.0085), (r - 0.018, 0.0062), (0.0, 0.0058)]
    body = K.lathe('Mug', outer + inner, 128)
    handle = K.wire('Mug handle', [(r - 0.003, 0, h - 0.020), (r + 0.016, 0, h - 0.014), (r + 0.031, 0, h - 0.034), (r + 0.030, 0, h - 0.058),
                                   (r + 0.014, 0, h - 0.076), (r - 0.003, 0, h - 0.074)], 0.0058, resolution=24)
    handle.data.bevel_resolution = 8
    handle.scale = (1.0, 0.82, 1.0)
    glaze = K.principled('Glaze', (0.80, 0.77, 0.70), Roughness=0.22, Coat_Weight=1.0, Coat_Roughness=0.05, Specular_IOR_Level=0.5)
    shader = K.bsdf(glaze)
    coords = K.node(glaze, 'ShaderNodeTexCoord')
    # Iron specks in the clay body, showing through a milky glaze, and a bare foot where it stood in the kiln.
    specks = K.node(glaze, 'ShaderNodeTexVoronoi', feature='F1')
    specks.inputs['Scale'].default_value = 1300.0
    specks.inputs['Randomness'].default_value = 1.0
    K.link(glaze, coords.outputs['Object'], specks.inputs['Vector'])
    dot = K.math_node(glaze, 'LESS_THAN', specks.outputs['Distance'], 0.09)
    sparse = K.node(glaze, 'ShaderNodeTexNoise')
    sparse.inputs['Scale'].default_value = 260.0
    K.link(glaze, coords.outputs['Object'], sparse.inputs['Vector'])
    keep = K.math_node(glaze, 'MULTIPLY', dot, K.math_node(glaze, 'GREATER_THAN', sparse.outputs['Fac'], 0.56))
    cloud = K.node(glaze, 'ShaderNodeTexNoise')
    cloud.inputs['Scale'].default_value = 22.0
    cloud.inputs['Detail'].default_value = 4.0
    K.link(glaze, coords.outputs['Object'], cloud.inputs['Vector'])
    milk = K.node(glaze, 'ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    K.link(glaze, cloud.outputs['Fac'], milk.inputs['Factor'])
    milk.inputs[6].default_value = (0.74, 0.71, 0.63, 1.0)
    milk.inputs[7].default_value = (0.84, 0.82, 0.76, 1.0)
    speckled = K.node(glaze, 'ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    K.link(glaze, keep, speckled.inputs['Factor'])
    K.link(glaze, milk.outputs[2], speckled.inputs[6])
    speckled.inputs[7].default_value = (0.16, 0.10, 0.06, 1.0)
    split = K.node(glaze, 'ShaderNodeSeparateXYZ')
    K.link(glaze, coords.outputs['Object'], split.inputs['Vector'])
    line = K.node(glaze, 'ShaderNodeTexNoise')
    line.inputs['Scale'].default_value = 34.0
    K.link(glaze, coords.outputs['Object'], line.inputs['Vector'])
    bare = K.math_node(glaze, 'LESS_THAN', split.outputs['Z'], K.math_node(glaze, 'MULTIPLY_ADD', line.outputs['Fac'], 0.006, 0.0085))
    clay = K.node(glaze, 'ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    K.link(glaze, bare, clay.inputs['Factor'])
    K.link(glaze, speckled.outputs[2], clay.inputs[6])
    clay.inputs[7].default_value = (0.42, 0.29, 0.19, 1.0)
    K.link(glaze, clay.outputs[2], shader.inputs['Base Color'])
    K.link(glaze, K.math_node(glaze, 'SUBTRACT', 1.0, bare), shader.inputs['Coat Weight'])
    K.link(glaze, K.math_node(glaze, 'MULTIPLY_ADD', bare, 0.55, 0.22), shader.inputs['Roughness'])
    K.touched(glaze, 0.12, 30.0, 'Fingerprints008', seed=4, coat=True)
    K.assign(body, glaze)
    handle.data.materials.append(glaze)

    level = 0.0058 + (h - 0.0058) * fill
    surface = K.lathe('Coffee', [(0.0, level), (r - wall_t - 0.0016, level), (r - wall_t - 0.0006, level + 0.0005), (r - wall_t + 0.0002, level + 0.0012)], 96)
    coffee = K.principled('Coffee', (0.028, 0.012, 0.005), Roughness=0.02, IOR=1.34, Specular_IOR_Level=0.6)
    # Thin at the rim, where the cup shows through it.
    co = K.node(coffee, 'ShaderNodeTexCoord')
    sp = K.node(coffee, 'ShaderNodeSeparateXYZ')
    K.link(coffee, co.outputs['Object'], sp.inputs['Vector'])
    radius = K.math_node(coffee, 'SQRT', K.math_node(coffee, 'ADD', K.math_node(coffee, 'POWER', sp.outputs['X'], 2.0), K.math_node(coffee, 'POWER', sp.outputs['Y'], 2.0)))
    edge = K.node(coffee, 'ShaderNodeMapRange')
    edge.inputs['From Min'].default_value = r - wall_t - 0.006
    edge.inputs['From Max'].default_value = r - wall_t
    K.link(coffee, radius, edge.inputs['Value'])
    thin = K.node(coffee, 'ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    K.link(coffee, edge.outputs['Result'], thin.inputs['Factor'])
    thin.inputs[6].default_value = (0.028, 0.012, 0.005, 1.0)
    thin.inputs[7].default_value = (0.26, 0.11, 0.035, 1.0)
    K.link(coffee, thin.outputs[2], K.bsdf(coffee).inputs['Base Color'])
    K.assign(surface, coffee)
    return K.group('Mug', [body, handle, surface])


# ---------------------------------------------------------------------------
# The book
# ---------------------------------------------------------------------------

def book(pages=374, width=0.148, height=0.222, leaf=0.000108):
    """A cloth-bound book of exactly the problem's 374 pages: 187 leaves, and the boards."""
    block_t = pages / 2 * leaf
    board, overhang = 0.0026, 0.0032
    total = block_t + 2 * board
    parts = []
    block = K.box('Book block', (width - overhang, height - 2 * overhang, block_t))
    block.location = (overhang / 2, 0, board)
    edge = K.paper_material('Book edge', color=(0.88, 0.84, 0.74), fibre=30.0)
    coords = K.node(edge, 'ShaderNodeTexCoord')
    split = K.node(edge, 'ShaderNodeSeparateXYZ')
    K.link(edge, coords.outputs['Object'], split.inputs['Vector'])
    leaves = K.math_node(edge, 'SINE', K.math_node(edge, 'MULTIPLY', split.outputs['Z'], TAU / leaf))
    wobble = K.node(edge, 'ShaderNodeTexNoise')
    wobble.inputs['Scale'].default_value = 900.0
    K.link(edge, coords.outputs['Object'], wobble.inputs['Vector'])
    bump = K.node(edge, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.55
    bump.inputs['Distance'].default_value = 0.00005
    K.link(edge, K.math_node(edge, 'MULTIPLY', leaves, wobble.outputs['Fac']), bump.inputs['Height'])
    K.link(edge, bump.outputs['Normal'], K.bsdf(edge).inputs['Normal'])
    K.assign(block, edge)
    parts.append(block)

    # The case: two boards and a rounded spine, as one strip of cloth-covered board bent round the block.
    bm = bmesh.new()
    layer = bm.loops.layers.uv.new('UVMap')
    spine_r = total / 2
    path = [(width / 2, 0.0), (-width / 2 + 0.004, 0.0)]
    arc_steps = 14
    for step in range(arc_steps + 1):
        a = -math.pi / 2 - math.pi * step / arc_steps
        path.append((-width / 2 + 0.004 + spine_r * 0.55 * math.cos(a), spine_r + spine_r * math.sin(a)))
    path += [(-width / 2 + 0.004, total), (width / 2, total)]
    lengths = [0.0]
    for (x0, z0), (x1, z1) in zip(path, path[1:]):
        lengths.append(lengths[-1] + math.hypot(x1 - x0, z1 - z0))
    rows = []
    for (x, z), along in zip(path, lengths):
        rows.append((bm.verts.new((x, -height / 2, z)), bm.verts.new((x, height / 2, z)), along / lengths[-1]))
    for (a0, a1, u0), (b0, b1, u1) in zip(rows, rows[1:]):
        face = bm.faces.new((a0, b0, b1, a1))
        for loop, uv in zip(face.loops, ((u0, 0.0), (u1, 0.0), (u1, 1.0), (u0, 1.0))):
            loop[layer].uv = uv
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    case = K.from_bmesh('Book case', bm)
    solid = case.modifiers.new('Board', 'SOLIDIFY')
    solid.thickness = board
    solid.offset = -1.0
    K.bevel(case, 0.0007, 3, 50)
    cloth = K.scanned('Book cloth', 'book_pattern', scale=9.0, color=(0.20, 0.035, 0.03), rough_gain=0.8, rough_add=0.2, normal=1.5, projection='BOX',
                      Sheen_Weight=0.35, Sheen_Roughness=0.5)
    # The stamped title: gold leaf pressed into the cloth, a little worn.
    shader = K.bsdf(cloth)
    stamp = K.image(cloth, K.art('book-stamp.png'), K.mapping(cloth, 1.0, source='UV'), 'Non-Color', extension='CLIP')
    worn = K.node(cloth, 'ShaderNodeTexNoise')
    worn.inputs['Scale'].default_value = 420.0
    worn.inputs['Detail'].default_value = 5.0
    co = K.node(cloth, 'ShaderNodeTexCoord')
    K.link(cloth, co.outputs['Object'], worn.inputs['Vector'])
    leaf_mask = K.math_node(cloth, 'MULTIPLY', stamp.outputs['Color'], K.math_node(cloth, 'GREATER_THAN', worn.outputs['Fac'], 0.36))
    tone = K.node(cloth, 'ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    K.link(cloth, leaf_mask, tone.inputs['Factor'])
    tone.inputs[6].default_value = (0.20, 0.035, 0.03, 1.0)
    tone.inputs[7].default_value = (0.86, 0.66, 0.30, 1.0)
    K.link(cloth, tone.outputs[2], shader.inputs['Base Color'])
    K.link(cloth, leaf_mask, shader.inputs['Metallic'])
    rough = shader.inputs['Roughness'].links[0].from_socket
    K.link(cloth, K.math_node(cloth, 'MULTIPLY_ADD', leaf_mask, -0.45, rough, clamp=True), shader.inputs['Roughness'])
    K.assign(case, cloth)
    parts.append(case)

    # A ribbon marker, out from the foot of the block and across the desk.
    ribbon = bmesh.new()
    run = [(0.02, -height / 2 + overhang, board + block_t * 0.55), (0.022, -height / 2 - 0.004, board + block_t * 0.45), (0.026, -height / 2 - 0.016, 0.0018),
           (0.036, -height / 2 - 0.034, 0.0005), (0.052, -height / 2 - 0.058, 0.0004)]
    half = 0.0032
    strip = []
    for index, (x, y, z) in enumerate(run):
        ahead = Vector(run[min(index + 1, len(run) - 1)]) - Vector(run[max(index - 1, 0)])
        side = Vector((ahead.y, -ahead.x, 0.0)).normalized() * half
        strip.append((ribbon.verts.new((x - side.x, y - side.y, z)), ribbon.verts.new((x + side.x, y + side.y, z))))
    for (a0, a1), (b0, b1) in zip(strip, strip[1:]):
        ribbon.faces.new((a0, a1, b1, b0))
    marker = K.from_bmesh('Book ribbon', ribbon)
    smooth = marker.modifiers.new('Smooth', 'SUBSURF')
    smooth.levels = smooth.render_levels = 2
    K.assign(marker, K.principled('Ribbon', (0.55, 0.42, 0.16), Roughness=0.45, Sheen_Weight=0.8, Sheen_Roughness=0.3))
    parts.append(marker)
    return K.group('Book', parts), total


# ---------------------------------------------------------------------------
# Cards
# ---------------------------------------------------------------------------

def cards(order, spots, width=0.063, height=0.088):
    """Six cards numbered 1 to 6, laid in a row. `spots` is (x, y, turn in degrees) for each place."""
    made = []
    for value, (x, y, degrees) in zip(order, spots):
        card = K.slab(f'Card {value}', K.rounded_rect(width, height, 0.0034, 6), 0.00031)
        stock = K.paper_material(f'Card stock {value}', K.art(f'card-{value}.png'), color=(0.93, 0.91, 0.86), fibre=55.0, gloss_of_ink=0.18)
        K.bsdf(stock).inputs['Coat Weight'].default_value = 0.25
        K.bsdf(stock).inputs['Coat Roughness'].default_value = 0.3
        K.assign(card, stock)
        card.location = (x, y, 0.0)
        K.turn(card, degrees)
        made.append(card)
    return made


# ---------------------------------------------------------------------------
# The board and its rooks
# ---------------------------------------------------------------------------

def rook_board(arrangement, square=0.030, border=0.016, thickness=0.011):
    """A 6 x 6 board, rows and columns numbered 1 to 6, with a rook in each row and each column.
    `arrangement` gives, for each column 1..6, the row its rook stands on."""
    side = square * 6 + border * 2
    parts = []
    frame = K.box('Board', (side, side, thickness), bevel_width=0.0012, segments=3)
    walnut = K.scanned('Board walnut', 'black_walnut_veneer_01', scale=3.2, value=0.62, rough_gain=0.7, rough_add=0.08, projection='BOX',
                       Coat_Weight=0.35, Coat_Roughness=0.14)
    K.touched(walnut, 0.18, 7.0, 'Fingerprints008', seed=9, coat=True)
    K.assign(frame, walnut)
    parts.append(frame)
    maple = K.scanned('Board maple', 'white_maple_veneer', scale=3.0, value=0.92, rough_gain=0.7, rough_add=0.08, projection='BOX', Coat_Weight=0.35,
                      Coat_Roughness=0.14)
    K.touched(maple, 0.18, 7.0, 'Fingerprints008', seed=10, coat=True)
    dark = K.scanned('Board dark', 'black_walnut_veneer_01', scale=3.0, rotation=math.pi / 2, value=0.34, rough_gain=0.7, rough_add=0.08,
                     projection='BOX', Coat_Weight=0.35, Coat_Roughness=0.14)
    bm_light, bm_dark = bmesh.new(), bmesh.new()
    for col in range(6):
        for row in range(6):
            target = bm_dark if (col + row) % 2 == 0 else bm_light
            centre = (-square * 2.5 + col * square, -square * 2.5 + row * square, thickness + 0.00015)
            bmesh.ops.create_cube(target, size=1.0, matrix=Matrix.Translation(centre) @ Matrix.Diagonal((square - 0.00012, square - 0.00012, 0.0003, 1.0)))
    for name, bm, material in (('Board light squares', bm_light, maple), ('Board dark squares', bm_dark, dark)):
        squares = K.from_bmesh(name, bm, smooth=False)
        K.assign(squares, material)
        parts.append(squares)
    numbers = K.slab('Board numbers', [(-side / 2, -side / 2), (side / 2, -side / 2), (side / 2, side / 2), (-side / 2, side / 2)], 0.00002)
    numbers.location.z = thickness + 0.00002
    inlay = K.principled('Board inlay', (0.80, 0.66, 0.40), Metallic=1.0, Roughness=0.35)
    mask = K.image(inlay, K.art('board-numbers.png'), K.mapping(inlay, 1.0, source='UV'), 'Non-Color', extension='CLIP')
    clear = K.node(inlay, 'ShaderNodeBsdfTransparent')
    mix = K.node(inlay, 'ShaderNodeMixShader')
    output = next(n for n in inlay.node_tree.nodes if n.type == 'OUTPUT_MATERIAL')
    K.link(inlay, mask.outputs['Color'], mix.inputs['Fac'])
    K.link(inlay, clear.outputs['BSDF'], mix.inputs[1])
    K.link(inlay, K.bsdf(inlay).outputs['BSDF'], mix.inputs[2])
    K.link(inlay, mix.outputs['Shader'], output.inputs['Surface'])
    K.assign(numbers, inlay)
    parts.append(numbers)

    rook = K.settle(K.scan_objects('chess_set', ['piece_rook_black_01'])['piece_rook_black_01'])
    scale = 0.021 / max(rook.dimensions.x, rook.dimensions.y)
    rng = random.Random(3)
    for col, row in enumerate(arrangement):
        piece = rook if col == 0 else rook.copy()
        if col:
            bpy.context.collection.objects.link(piece)
        piece.name = f'Rook {col + 1}'
        piece.scale = (scale, scale, scale)
        piece.location = (-square * 2.5 + col * square + rng.uniform(-0.0018, 0.0018), -square * 2.5 + (row - 1) * square + rng.uniform(-0.0018, 0.0018),
                          thickness + 0.0003)
        piece.rotation_euler = (0, 0, rng.uniform(0, TAU))
        parts.append(piece)
    return K.group('Rook board', parts)


# ---------------------------------------------------------------------------
# Drawing instruments
# ---------------------------------------------------------------------------

def stationery(names):
    """Pencils, a pen and an eraser, scanned. Each comes back lying along x with its base on z = 0."""
    parts = K.scan_objects('stationery_supplies', [f'stationery_supplies_{n}' for n in names])
    return {name: K.settle(parts[f'stationery_supplies_{name}']) for name in names}


def compass(opening=math.radians(40), leg=0.118):
    """A pair of compasses lying on its side, as it was put down: needle in one leg, lead in the other."""
    steel = K.metal('Compass steel', (0.60, 0.60, 0.58), roughness=0.24, scratches=0.14, scale=40.0, seed=31, anisotropic=0.4)
    parts = []
    t = 0.0030
    for sign in (-1, 1):
        half = sign * opening / 2
        direction = Vector((math.sin(half), -math.cos(half), 0.0))
        bm = bmesh.new()
        made = bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.0026, radius2=0.0017, depth=leg)
        obj = K.from_bmesh(f'Compass leg {sign}', bm)
        obj.scale = (1.0, 0.72, 1.0)
        obj.rotation_euler = Vector((0, 0, -1)).rotation_difference(direction).to_euler()
        obj.location = direction * (leg / 2 + 0.006) + Vector((0, 0, t))
        K.assign(obj, steel)
        parts.append(obj)
        end = direction * (leg + 0.006)
        if sign < 0:
            needle = bmesh.new()
            bmesh.ops.create_cone(needle, cap_ends=True, segments=10, radius1=0.0006, radius2=0.00003, depth=0.013)
            tip = K.from_bmesh('Compass needle', needle)
            tip.rotation_euler = Vector((0, 0, 1)).rotation_difference(direction).to_euler()
            tip.location = end + direction * 0.0055 + Vector((0, 0, t))
            K.assign(tip, steel)
            parts.append(tip)
        else:
            holder = bmesh.new()
            bmesh.ops.create_cone(holder, cap_ends=True, segments=16, radius1=0.0023, radius2=0.0023, depth=0.016)
            clamp = K.from_bmesh('Compass lead holder', holder)
            clamp.rotation_euler = Vector((0, 0, 1)).rotation_difference(direction).to_euler()
            clamp.location = end + direction * 0.004 + Vector((0, 0, t))
            K.assign(clamp, steel)
            parts.append(clamp)
            lead = bmesh.new()
            bmesh.ops.create_cone(lead, cap_ends=True, segments=10, radius1=0.001, radius2=0.00035, depth=0.012)
            graphite = K.from_bmesh('Compass lead', lead)
            graphite.rotation_euler = Vector((0, 0, 1)).rotation_difference(direction).to_euler()
            graphite.location = end + direction * 0.016 + Vector((0, 0, t))
            K.assign(graphite, K.principled('Graphite', (0.05, 0.05, 0.055), Metallic=0.6, Roughness=0.38))
            parts.append(graphite)
            screw = K.lathe('Compass screw', [(0.0, 0.0), (0.0022, 0.0), (0.0026, 0.0006), (0.0026, 0.0024), (0.0, 0.0028)], 20)
            screw.location = end + direction * 0.004 + Vector((0, 0, t + 0.0021))
            K.assign(screw, steel)
            parts.append(screw)
    hinge = K.lathe('Compass hinge', [(0.0, 0.0), (0.0058, 0.0), (0.0064, 0.0006), (0.0064, 2 * t - 0.0006), (0.0058, 2 * t), (0.0026, 2 * t),
                                      (0.0024, 2 * t + 0.0009), (0.0, 2 * t + 0.0011)], 40)
    K.assign(hinge, steel)
    parts.append(hinge)
    grip = K.lathe('Compass grip', [(0.0, 0.0), (0.0026, 0.0), (0.003, 0.0008), (0.003, 0.021), (0.0026, 0.022), (0.0, 0.022)], 28)
    grip.rotation_euler = (-math.pi / 2, 0, 0)
    grip.location = (0, 0.005, t)
    knurled = K.metal('Compass grip steel', (0.58, 0.58, 0.56), roughness=0.4, scratches=0.0)
    co = K.node(knurled, 'ShaderNodeTexCoord')
    wave = K.node(knurled, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='DIAGONAL')
    wave.inputs['Scale'].default_value = 520.0
    K.link(knurled, co.outputs['Object'], wave.inputs['Vector'])
    bump = K.node(knurled, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.8
    bump.inputs['Distance'].default_value = 0.0002
    K.link(knurled, wave.outputs['Fac'], bump.inputs['Height'])
    K.link(knurled, bump.outputs['Normal'], K.bsdf(knurled).inputs['Normal'])
    K.assign(grip, knurled)
    parts.append(grip)
    return K.group('Compass', parts)


def crumbs(centre, spread=0.05, count=70, seed=2):
    """What an eraser leaves behind: the proof that somebody has been working here."""
    rng = random.Random(seed)
    bm = bmesh.new()
    for _ in range(count):
        angle, reach = rng.uniform(0, TAU), spread * rng.random() ** 0.7
        size = rng.uniform(0.00035, 0.0011)
        length = rng.uniform(1.0, 3.2)
        place = Matrix.Translation((centre[0] + math.cos(angle) * reach, centre[1] + math.sin(angle) * reach * 0.7, centre[2] + size * 0.6))
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=size,
                                   matrix=place @ Matrix.Rotation(rng.uniform(0, TAU), 4, 'Z') @ Matrix.Diagonal((length, 1.0, 0.7, 1.0)))
    made = K.from_bmesh('Eraser crumbs', bm)
    K.assign(made, K.principled('Rubber crumb', (0.42, 0.28, 0.27), Roughness=0.9))
    return made


def folded_pentagon(radius=0.062, open_degrees=(14, 9, 22, 12, 17)):
    """A paper pentagon with its five corners folded in to the centre. The creases are the edges of the
    smaller pentagon the problem asks about; the flaps do not lie quite flat, because paper does not."""
    bm = bmesh.new()
    layer = bm.loops.layers.uv.new('UVMap')
    inner_r = radius / 2 / math.cos(math.pi / 5)
    inner = [Vector((inner_r * math.cos(math.pi / 2 + TAU * k / 5 + math.pi / 5), inner_r * math.sin(math.pi / 2 + TAU * k / 5 + math.pi / 5), 0.0)) for k in range(5)]

    def face(points):
        made = bm.faces.new([bm.verts.new(p) for p in points])
        for loop in made.loops:
            loop[layer].uv = (loop.vert.co.x / (2 * radius) + 0.5, loop.vert.co.y / (2 * radius) + 0.5)

    face(inner)
    for k in range(5):
        a, b = inner[k - 1], inner[k]
        hinge = (b - a).normalized()
        lift = math.radians(open_degrees[k])
        # The corner came to rest over the centre; opened by `lift` about its crease.
        tip = Matrix.Rotation(lift, 4, hinge) @ (Vector((0.0, 0.0, 0.0)) - a) + a
        face([a + Vector((0, 0, 0.0002)), b + Vector((0, 0, 0.0002)), tip + Vector((0, 0, 0.0004 + 0.0002 * k))])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    paper = K.from_bmesh('Pentagon', bm, smooth=False)
    solid = paper.modifiers.new('Thickness', 'SOLIDIFY')
    solid.thickness = 0.00013
    solid.offset = 1.0
    K.assign(paper, K.paper_material('Pentagon paper', color=(0.80, 0.86, 0.88), fibre=44.0))
    return paper
