"""Renders blender/room.blend. It only reads the file: it never saves over it.

  npm run room:preview    small and quick, to blender/preview.png
  npm run room:render     full size, to blender/room.png
"""
import os, sys
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
preview = 'preview' in args

bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'room.blend'))
s = bpy.context.scene
missing = [i.filepath for i in bpy.data.images if i.source == 'FILE' and not i.packed_file and not os.path.exists(bpy.path.abspath(i.filepath, library=i.library))]
missing += [l.filepath for l in bpy.data.libraries if not os.path.exists(bpy.path.abspath(l.filepath))]
if missing:
    sys.exit('Missing files:\n  ' + '\n  '.join(missing))

full = s.render.resolution_x
if preview:
    s.render.resolution_x, s.render.resolution_y, s.cycles.samples = 960, 540, 16
# the brush strokes keep the same size relative to the picture
if s.compositing_node_group:
    for n in s.compositing_node_group.nodes:
        if n.type == 'KUWAHARA':
            n.inputs['Size'].default_value *= s.render.resolution_x / full
s.render.filepath = os.path.join(ROOT, 'preview.png' if preview else 'room.png')
bpy.ops.render.render(write_still=True)
print('Wrote', s.render.filepath)
