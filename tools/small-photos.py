"""Makes the small list-size copy of each dish photo: img/dishes/small/<slug>.webp (320 px).

    python3 tools/small-photos.py      (needs: pip install pillow)

Run it after adding photos. Without a small copy the menu still works, it just loads the big file."""
from pathlib import Path
from PIL import Image

src = Path(__file__).resolve().parent.parent / "img" / "dishes"
out = src / "small"
out.mkdir(exist_ok=True)
for p in sorted(src.glob("*.png")):
    to = out / f"{p.stem}.webp"
    if not to.exists() or to.stat().st_mtime < p.stat().st_mtime:
        Image.open(p).convert("RGBA").resize((320, 320), Image.LANCZOS).save(to, quality=82, method=6)
        print(to.name, to.stat().st_size // 1024, "KB")
