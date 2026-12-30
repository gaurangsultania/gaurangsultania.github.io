"""Tells the website where everything in the room is. It only reads room.blend.

  npm run room:export

For each camera it writes the click areas, screen corners and light positions to
src/components/room/scene/scene*.json, and two small pictures to public/room/art:
a depth map, and a map of which object is where. Any full-size renders it finds
(blender/room-day.png and so on) go to public/room/art too, made small for the web.
"""
import json, os, sys
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(os.path.dirname(HERE))
ART = os.path.join(SITE, 'public', 'room', 'art')
DATA = os.path.join(SITE, 'src', 'components', 'room', 'scene')

# collection in room.blend -> corner of the site; the order gives each its number in the map
CORNERS = [
    ('Photos', 'photos', 'Photos', 'through my lens', 'Photo_Wall'),
    ('Reading', 'reading', 'Reading', "books I've read", 'Bed'),
    ('Music', 'music', 'Music', 'made at this desk', 'Music_Monitor'),
    ('Product', 'product', 'Product', 'case studies', 'Monitor'),
    ('Technology', 'tech', 'Technology & Games', 'things I built', 'Tech_Laptop'),
]
GLASS = 6
STEP = 36  # each number is multiplied by this, so the map can be looked at
VIEWS = [('Camera_Wide', 'scene.json', '', 3840, 2160, 1920), ('Camera_Tall', 'scene.portrait.json', '-tall', 1920, 3840, 960)]
SCREENS = [('Music_Monitor', 'Monitor_Screen', 'meters'), ('Tech_Laptop', 'Laptop_Screen', 'caret'), ('Smart_Display', 'Display_Screen', 'clock')]
# lights that move: object or lamp, reach in metres, colour, how they move, and how strongly by day, at sunset and at night
GLOWS = [
    ('Music_Lamp_Night', .75, '#ffb471', 'steady', (0, 0, .07)),
    ('Bedside_Lamp_Night', .7, '#ffa257', 'steady', (0, 0, .07)),
    ('Bulb_1_Night', .3, '#ffb576', 'twinkle', (0, 0, .2)),
    ('Bulb_2_Night', .3, '#ffb576', 'twinkle', (0, 0, .2)),
    ('Bulb_3_Night', .3, '#ffb576', 'twinkle', (0, 0, .2)),
    ('Monitor_Glow_Night', .95, '#3d6dff', 'screen', (.01, .04, .07)),
    ('Laptop_Glow_Night', .6, '#3d6dff', 'screen', (.01, .04, .07)),
    ('Music_Monitor_Glow_Night', .6, '#9fc3c0', 'screen', (.01, .04, .06)),
]

# things that hang and sway: object, and how far its lower end moves (as a share of the picture's width).
# Their areas mustn't overlap. The creeper on the rod hangs in front of Curtain_R and moves with it.
SWAYS = [('Curtain_L', .0012), ('Curtain_R', .0012), ('Plant_Shelf', .0007)]

bpy.ops.wm.open_mainfile(filepath=os.path.join(os.path.dirname(HERE), 'room.blend'))
scene = bpy.data.scenes['Night']
if bpy.context.window:
    bpy.context.window.scene = scene
for o in scene.objects:
    for m in o.modifiers:
        if m.name == 'Pile':
            m.show_viewport = False
layer = scene.view_layers[0]
layer.update()
dg = layer.depsgraph
dg.update()

corner_of = {o.name: i + 1 for i, (c, *_) in enumerate(CORNERS) for o in bpy.data.collections[c].objects}
points, tris, tag = [], [], []
screens, boxes, offset = {}, {}, 0
for inst in dg.object_instances:
    o = inst.object
    # light sheets and the haze can be seen through, and the rug's tufts don't matter here
    if o.type not in {'MESH', 'CURVE', 'SURFACE', 'FONT'} or o.name.startswith(('Rug_Tuft', 'Glow', 'Haze')) or 'Haze' in o.name or any(s.material and 'Haze' in s.material.name for s in o.material_slots):
        continue
    top = inst.parent.name if inst.parent else o.name
    me = o.to_mesh()
    n = len(me.vertices)
    if not n:
        o.to_mesh_clear()
        continue
    co = np.empty(n * 3, np.float32)
    me.vertices.foreach_get('co', co)
    mw = np.array(inst.matrix_world, np.float32)
    co = co.reshape(-1, 3) @ mw[:3, :3].T + mw[:3, 3]
    me.calc_loop_triangles()
    tv = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get('vertices', tv)
    points.append(co)
    tris.append(tv.reshape(-1, 3) + offset)
    offset += n
    number = GLASS if o.name.startswith('Window_Glass') else corner_of.get(top, 0)
    tag.append(np.full(len(tris[-1]), number, np.uint8))
    lo, hi = co.min(0), co.max(0)
    if top in boxes:
        lo, hi = np.minimum(lo, boxes[top][0]), np.maximum(hi, boxes[top][1])
    boxes[top] = (lo, hi)
    for owner, name, _ in SCREENS:
        if top == owner and o.name.startswith(name):
            screens[owner] = (inst.matrix_world.copy(), [v.co.copy() for v in me.vertices])
    o.to_mesh_clear()
points, tris, tag = np.concatenate(points), np.concatenate(tris), np.concatenate(tag)
tree = BVHTree.FromPolygons(points.tolist(), tris.tolist(), all_triangles=True)
print('triangles', len(tris), flush=True)


def save(name, grid):
    h, w = grid.shape
    im = bpy.data.images.new(name, w, h, alpha=False)
    im.colorspace_settings.name = 'Non-Color'
    px = np.ones((h, w, 4), np.float32)
    px[..., :3] = grid[::-1, :, None]
    im.pixels.foreach_set(px.ravel())
    im.filepath_raw = os.path.join(ART, name)
    im.file_format = 'PNG'
    im.save()


def hull(p):
    p = sorted(set(map(tuple, p)))
    def half(q):
        out = []
        for a in q:
            while len(out) > 1 and (out[-1][0] - out[-2][0]) * (a[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (a[0] - out[-2][0]) <= 0:
                out.pop()
            out.append(a)
        return out[:-1]
    return half(p) + half(p[::-1])


def box(a, r):
    a = np.pad(a, ((r + 1, r), (r + 1, r)), mode='edge').cumsum(0, dtype=np.float64).cumsum(1)
    n = 2 * r + 1
    return ((a[n:, n:] - a[:-n, n:] - a[n:, :-n] + a[:-n, :-n]) / (n * n)).astype(np.float32)


def pixels(im):
    px = np.empty(len(im.pixels), np.float32)
    im.pixels.foreach_get(px)
    return px.reshape(im.size[1], im.size[0], -1)


def clean_dust(im, guides):
    """The dust in the sunset light leaves a faint mottling in the shadows. The day and night
    pictures show the same objects without it, so they say which detail is real. The sun's own
    shadows aren't in those two, but they differ far more than the mottling does, so they stay."""
    px = pixels(im)
    I, J = (pixels(g)[..., :3].mean(2) for g in guides)
    r, eps = 10, 2e-5
    mi, mj = box(I, r), box(J, r)
    ii, jj, ij = box(I * I, r) - mi * mi + eps, box(J * J, r) - mj * mj + eps, box(I * J, r) - mi * mj
    det = ii * jj - ij * ij
    smooth = np.empty(px.shape[:2] + (3,), np.float32)
    for c in range(3):
        p = px[..., c]
        mp = box(p, r)
        ip, jp = box(I * p, r) - mi * mp, box(J * p, r) - mj * mp
        a, b = (jj * ip - ij * jp) / det, (ii * jp - ij * ip) / det
        smooth[..., c] = box(a, r) * I + box(b, r) * J + box(mp - a * mi - b * mj, r)
    diff = px[..., :3] - smooth
    keep = np.clip((box(np.abs(box(diff.mean(2), 3)), 4) - .0104) / .0116, 0, 1)
    px[..., :3] = np.clip(smooth + diff * (keep * keep * (3 - 2 * keep))[..., None], 0, 1)
    im.pixels.foreach_set(px.ravel())


os.makedirs(ART, exist_ok=True)
web = bpy.data.scenes.new('Web')  # only holds the settings for saving web pictures, colours untouched
web.view_settings.view_transform = 'Standard'
web.render.image_settings.file_format = 'WEBP'
web.render.image_settings.quality = 82
for cam_name, file, suffix, W, H, w in VIEWS:
    cam = bpy.data.objects[cam_name]
    c, mw = cam.data, cam.matrix_world
    h = round(w * H / W)
    f = c.lens / c.sensor_width
    inv = mw.inverted()

    def project(p):
        q = inv @ Vector(p)
        return [round((q.x / -q.z * f - c.shift_x + .5) * W, 1), round((.5 * H / W - (q.y / -q.z * f - c.shift_y)) * W, 1)]

    ids = np.zeros((h, w), np.uint8)
    depth = np.zeros((h, w), np.float32)
    origin, turn = mw.translation, mw.to_3x3()
    for y in range(h):
        for x in range(w):
            d = turn @ Vector((((x + .5) / w - .5 + c.shift_x) / f, ((.5 - (y + .5) / h) * H / W + c.shift_y) / f, -1))
            hit = tree.ray_cast(origin, d)
            if hit[0] is None:
                continue
            k = tag[hit[2]]
            ids[y, x] = k
            if k != GLASS:  # the city stays infinitely far away
                depth[y, x] = min(1, 2.2 / (hit[3] / d.length))
    depth = depth[::2, ::2]  # its edges are blurred anyway
    dh, dw = depth.shape
    # near things win at the edges, then a small blur, so nothing tears as the view shifts
    for _ in range(2):
        g = np.pad(depth, 1, mode='edge')
        depth = np.max([g[1 + a:dh + 1 + a, 1 + b:dw + 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)], axis=0)
    for _ in range(3):
        g = np.pad(depth, 1, mode='edge')
        depth = np.mean([g[1 + a:dh + 1 + a, 1 + b:dw + 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)], axis=0)
    save(f'depth{suffix}.png', depth)
    save(f'objects{suffix}.png', ids.astype(np.float32) * STEP / 255)

    k = W / w
    spots = []
    for i, (_, key, label, caption, main) in enumerate(CORNERS):
        ys, xs = np.nonzero(ids == i + 1)
        lo, hi = boxes[main]
        # the bed's sparkle sits on top; on phones, where names always show, so do two
        # others, with the name above, or it would cover the thing it points at
        above = bool(suffix) and key in ('photos', 'product')
        on_top = above or key == 'reading'
        tag_at = project(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, hi[2] if on_top else (lo[2] + hi[2]) / 2))
        tag_at[0] = min(max(tag_at[0], W * .03), W * .97)
        spots.append({'id': key, 'label': label, 'caption': caption, 'above': above, 'tag': [round(v) for v in tag_at],
                      'poly': [[round((a + .5) * k), round((b + .5) * k)] for a, b in hull(zip(xs.tolist(), ys.tolist()))]})
    quads = []
    for owner, _, kind in SCREENS:
        m, vs = screens[owner]
        lx, lz = [v.x for v in vs], [v.z for v in vs]
        ly = sum(v.y for v in vs) / len(vs)
        corners = [project(m @ Vector((x, ly, z))) for x, z in ((min(lx), max(lz)), (max(lx), max(lz)), (max(lx), min(lz)), (min(lx), min(lz)))] if max(lz) - min(lz) > .001 else None
        far = (inv @ (m @ Vector((sum(lx) / len(lx), ly, sum(lz) / len(lz))))).z
        quads.append({'kind': kind, 'depth': round(min(1, 2.2 / -far), 3), 'quad': corners})
    glows = []
    for name, reach, colour, mode, power in GLOWS:
        p = bpy.data.objects[name].matrix_world.translation
        glows.append({'at': [round(v) for v in project(p)], 'r': round(reach * f * W / -(inv @ p).z), 'color': colour, 'mode': mode, 'power': list(power)})
    curtains = []
    for name, sway in SWAYS:
        if name not in boxes:
            continue
        lo, hi = boxes[name]
        a, b = project((lo[0], lo[1], hi[2])), project((hi[0], lo[1], lo[2]))
        # how near its front is, so that things standing in front of it (the bed, the steamer) stay still
        near = min(-(inv @ Vector((x, lo[1], z))).z for x in (lo[0], hi[0]) for z in (lo[2], hi[2]))
        curtains.append({'depth': round(2.2 / near, 3), 'box': [round(v) for v in (a[0], a[1], b[0], b[1])], 'pivot': [round((a[0] + b[0]) / 2), round(a[1])], 'reach': round(b[1] - a[1]), 'amp': round(W * sway, 1), 'speed': .42, 'phase': len(curtains) * 1.7})
    art = lambda t: f'room/art/{t}{suffix}.webp'
    out = {
        '_readme': 'Written by blender/scripts/export.py (npm run room:export). Positions are pixels in the picture. The three numbers in "power" are day, sunset and night.',
        'size': [W, H],
        'textures': {'day': art('day'), 'sunset': art('sunset'), 'night': art('night'), 'depth': f'room/art/depth{suffix}.png', 'objects': f'room/art/objects{suffix}.png'},
        'parallax': {'focus': .34, 'strength': .02},
        'hotspots': spots, 'screens': quads, 'glows': glows, 'sways': curtains,
    }
    with open(os.path.join(DATA, file), 'w') as fh:
        fh.write(json.dumps(out, indent=1) + '\n')
    print('Wrote', file, {s['id']: s['tag'] for s in spots}, flush=True)

    for time in ('day', 'sunset', 'night'):
        full = os.path.join(os.path.dirname(HERE), f'room-{time}{suffix}.png')
        if not os.path.exists(full):
            continue
        im = bpy.data.images.load(full)
        if time == 'sunset':
            others = [full.replace('room-sunset', f'room-{t}') for t in ('day', 'night')]
            if all(map(os.path.exists, others)):
                guides = [bpy.data.images.load(o) for o in others]
                if all(tuple(g.size) == tuple(im.size) for g in guides):
                    clean_dust(im, guides)
                for g in guides:
                    bpy.data.images.remove(g)
        for width, end in ((W, ''),) if suffix else ((W, ''), (2560, '-2560')):
            if width != W:
                im.scale(width, round(width * H / W))
            im.save_render(os.path.join(ART, f'{time}{suffix}{end}.webp'), scene=web)
        bpy.data.images.remove(im)
        print('Wrote', f'{time}{suffix}.webp', flush=True)
