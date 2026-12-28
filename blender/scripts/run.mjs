// Finds Blender and runs render.py with it (or export.py, for `run.mjs export`). Set BLENDER to its path if it isn't found.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const places = [
  process.env.BLENDER,
  '/Applications/Blender.app/Contents/MacOS/Blender',
  'C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe',
  '/usr/bin/blender',
  '/snap/bin/blender',
].filter(Boolean)
const blender = places.find(existsSync) ?? 'blender'
const args = process.argv.slice(2)
const exporting = args[0] === 'export'
const script = fileURLToPath(new URL(exporting ? './export.py' : './render.py', import.meta.url))
const r = spawnSync(blender, ['--background', '--python-exit-code', '1', '--python', script, '--', ...args], { stdio: 'inherit' })
if (r.error) {
  console.error('Could not start Blender. Install Blender 5.2 LTS, or set BLENDER to its full path.')
  process.exit(1)
}
process.exit(r.status ?? 1)
