"""Packs rendered frames into one WebP sheet per clip. pack.py frames_dir clips.json assets_dir"""
import glob, json, math, os, sys
from PIL import Image

src, clips_json, out = sys.argv[1:4]
clips = json.load(open(clips_json))
os.makedirs(out, exist_ok=True)
total = 0
for name, clip in clips.items():
    files = sorted(glob.glob(f"{src}/{name}/*.png"))
    want = clip["spans"] * clip["steps"] + 1
    assert len(files) == want, f"{name}: {len(files)} frames, expected {want}"
    cols = math.ceil(math.sqrt(len(files)))
    rows = math.ceil(len(files) / cols)
    frames = [Image.open(f).convert("RGBA") for f in files]
    w = frames[0].width
    sheet = Image.new("RGBA", (w * cols, w * rows))
    for i, f in enumerate(frames):
        sheet.paste(f, (i % cols * w, i // cols * w))
    path = f"{out}/{name}.webp"
    sheet.save(path, quality=68, alpha_quality=70, method=6)
    total += os.path.getsize(path)
    if name == "bloom":
        frames[0].save(f"{out}/boot.webp", quality=82, method=6)
print(f"{len(clips)} sheets, {total / 1e6:.1f} MB")
