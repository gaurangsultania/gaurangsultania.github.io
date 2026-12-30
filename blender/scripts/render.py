"""Renders blender/room.blend at each time of day. It only reads the file: it never saves over it.

  npm run room:preview                  small and quick: blender/preview-day.png, -sunset, -night
  npm run room:preview -- sunset        just one of them
  npm run room:preview -- sunset tall   the upright picture that phones get
  npm run room:render                   everything, full size: blender/room-day.png, room-day-tall.png…
  npm run room:render -- night close    just one of them
  npm run room:render -- clear          only the sunsets without dust
  npm run room:render -- continue       only the ones not made since the room last changed
"""
import glob, os, sys
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
preview = 'preview' in args
carry_on = 'continue' in args
# width, height, camera, and the part of the height to make, from the top. `close` is the part of
# the tall picture that phones show (see TALL_BAND in geometry.js), twice as sharp, for zooming in.
SHAPES = {
    'wide': (3840, 2160, 'Camera_Wide', None),
    'tall': (1920, 3840, 'Camera_Tall', None),
    'close': (3840, 7680, 'Camera_Tall', (.1875, .6875)),
}

bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'room.blend'))
times = ['Day', 'Sunset', 'Night']
shapes = [a for a in args if a in SHAPES] or (['wide'] if preview else list(SHAPES))
clear_only = 'clear' in args  # just the sunset without dust
wanted = ['Sunset'] if clear_only else [a.capitalize() for a in args if a not in ('preview', 'continue') and a not in SHAPES] or times
if set(wanted) - set(times):
    sys.exit('Choose from: day, sunset, night, clear, wide, tall, close')


# The dust in the sunset light leaves a mottling, so sunset is made twice: with the dust for the
# haze, and `clear`, without it, for everything else. The export puts them together.
def versions(name, shape):
    if name != 'Sunset' or preview:
        return [False]
    if shape == 'tall':  # phones get theirs from `close`
        return [] if clear_only else [False]
    return [True] if clear_only or shape == 'close' else [False, True]

if clear_only and shapes == ['tall']:
    sys.exit('Phones get the sunset without dust from: clear close')

missing = [i.filepath for i in bpy.data.images if i.source == 'FILE' and not i.packed_file and not os.path.exists(bpy.path.abspath(i.filepath, library=i.library))]
missing += [l.filepath for l in bpy.data.libraries if not os.path.exists(bpy.path.abspath(l.filepath))]
if missing:
    sys.exit('Missing files:\n  ' + '\n  '.join(missing))

changed = max(os.path.getmtime(f) for f in [os.path.join(ROOT, 'room.blend')] + glob.glob(os.path.join(ROOT, '*s', '**', '*.*'), recursive=True) if not f.endswith('.py'))

for shape, name, clear in [(sh, n, c) for sh in shapes for n in wanted for c in versions(n, sh)]:
    width, height, camera, part = SHAPES[shape]
    s = bpy.data.scenes[name]
    s.camera = bpy.data.objects[camera]
    scale = .25 if preview else 1
    s.render.resolution_x, s.render.resolution_y = int(width * scale), int(height * scale)
    s.render.resolution_percentage = 100
    s.render.use_border = s.render.use_crop_to_border = bool(part)
    if part:
        s.render.border_min_x, s.render.border_max_x = 0, 1
        s.render.border_min_y, s.render.border_max_y = 1 - part[1], 1 - part[0]
    samples, dust = s.cycles.samples, s.get('dust', 0)
    if preview:
        s.cycles.samples = 16
    elif clear:
        s['dust'], s.cycles.samples = 0, 72
        s.update_tag()
    path = os.path.join(ROOT, f"{'preview' if preview else 'room'}-{name.lower()}{'-clear' if clear else ''}{'' if shape == 'wide' else '-' + shape}.png")
    if carry_on and os.path.exists(path) and os.path.getmtime(path) > changed:
        print('Already done:', path, flush=True)
    else:
        s.render.filepath = path + '.part.png'  # so a half-finished picture never looks finished
        bpy.ops.render.render(write_still=True, scene=name)
        os.replace(s.render.filepath, path)
        print('Wrote', path, flush=True)
    if 'dust' in s:
        s['dust'] = dust
    s.cycles.samples = samples
