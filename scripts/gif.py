# python scripts/gif.py frames.json out.gif -> an animated GIF from PNG frames (needs Pillow).
import json, sys
from PIL import Image

frames = json.load(open(sys.argv[1]))
images = [Image.open(f["file"]).convert("RGB").resize((390, 440), Image.LANCZOS).quantize(colors=128, dither=Image.Dither.NONE) for f in frames]
images[0].save(sys.argv[2], save_all=True, append_images=images[1:], duration=[f["ms"] for f in frames], loop=0, optimize=True)
