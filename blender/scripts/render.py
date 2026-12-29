"""Renders blender/room.blend at each time of day. It only reads the file: it never saves over it.

  npm run room:preview                  small and quick: blender/preview-day.png, -sunset, -night
  npm run room:preview -- sunset        just one of them
  npm run room:preview -- sunset tall   the upright picture that phones get
  npm run room:render                   all six, full size: blender/room-day.png, room-day-tall.png…
  npm run room:render -- continue       only the ones not made since the room last changed
"""
import glob, os, sys
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
preview = 'preview' in args
carry_on = 'continue' in args
SHAPES = {'wide': (3840, 2160, 'Camera_Wide'), 'tall': (1920, 3840, 'Camera_Tall')}

bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'room.blend'))
times = ['Day', 'Sunset', 'Night']
shapes = [a for a in args if a in SHAPES] or (['wide'] if preview else list(SHAPES))
wanted = [a.capitalize() for a in args if a not in ('preview', 'continue') and a not in SHAPES] or times
if set(wanted) - set(times):
    sys.exit('Choose from: day, sunset, night, wide, tall')
missing = [i.filepath for i in bpy.data.images if i.source == 'FILE' and not i.packed_file and not os.path.exists(bpy.path.abspath(i.filepath, library=i.library))]
missing += [l.filepath for l in bpy.data.libraries if not os.path.exists(bpy.path.abspath(l.filepath))]
if missing:
    sys.exit('Missing files:\n  ' + '\n  '.join(missing))

changed = max(os.path.getmtime(f) for f in [os.path.join(ROOT, 'room.blend')] + glob.glob(os.path.join(ROOT, '*s', '**', '*.*'), recursive=True) if not f.endswith('.py'))

for shape in shapes:
    width, height, camera = SHAPES[shape]
    for name in wanted:
        s = bpy.data.scenes[name]
        s.camera = bpy.data.objects[camera]
        scale = .25 if preview else 1
        s.render.resolution_x, s.render.resolution_y = int(width * scale), int(height * scale)
        s.render.resolution_percentage = 100
        if preview:
            s.cycles.samples = 16
        path = os.path.join(ROOT, f"{'preview' if preview else 'room'}-{name.lower()}{'-tall' if shape == 'tall' else ''}.png")
        if carry_on and os.path.exists(path) and os.path.getmtime(path) > changed:
            print('Already done:', path, flush=True)
            continue
        s.render.filepath = path + '.part.png'  # so a half-finished picture never looks finished
        bpy.ops.render.render(write_still=True, scene=name)
        os.replace(s.render.filepath, path)
        print('Wrote', path, flush=True)
