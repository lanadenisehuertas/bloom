# Posy's pictures

Posy is a 3D character modelled in code. The app ships ready-made pictures, not the model.

1. `moves.ts` holds every pose as hip, hand and foot positions. `rig.ts` works out elbows and knees.
2. `export.ts` writes the poses as JSON, plus `src/components/posyClips.json` (frame counts and timing).
3. `render.py` models her in Blender and renders each frame.
4. `pack.py` packs the frames into `src/assets/posy/*.webp`.

To change a pose, edit `moves.ts`, then run `npm run posy` (all clips, about 45 minutes on a laptop GPU)
or `npm run posy -- goblet,pushUp` for some of them. It needs Blender 5 (set `BLENDER` to its path) and Python with Pillow.
If a render is interrupted, `RESUME=1 npm run posy` finishes it.
