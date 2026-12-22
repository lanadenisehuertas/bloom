import { execFileSync } from 'child_process'
import { mkdirSync, rmSync } from 'fs'
import { buildSync } from 'esbuild'

const work = 'node_modules/.cache/posy'
const only = process.argv[2] ?? ''
mkdirSync(work, { recursive: true })
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit' })

buildSync({ entryPoints: ['scripts/posy/export.ts'], bundle: true, platform: 'node', format: 'cjs', outfile: `${work}/export.cjs` })
run('node', [`${work}/export.cjs`, `${work}/poses.json`, 'src/components/posyClips.json'])
// Frames already on disk are kept, so clear the ones being redone. RESUME=1 finishes an interrupted render.
if (!process.env.RESUME) for (const clip of only ? only.split(',') : ['']) rmSync(`${work}/frames/${clip}`, { recursive: true, force: true })
run(process.env.BLENDER ?? 'blender', ['-b', '--factory-startup', '-P', 'scripts/posy/render.py', '--', `${work}/poses.json`, `${work}/frames`, only])
run('python', ['scripts/posy/pack.py', `${work}/frames`, 'src/components/posyClips.json', 'src/assets/posy'])
