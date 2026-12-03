"""Generate the Rio menu QR (error correction H, maroon on cream) and verify it decodes.
Usage: python3 tools/make-qr.py   (needs: pip install segno zxing-cpp pillow)"""
import os, segno, zxingcpp
from PIL import Image

URL = "https://rio.rrjetiagency.com"
MAROON, CREAM = "#330104", "#FBFAE2"
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, "..", "qr")
os.makedirs(out, exist_ok=True)

qr = segno.make(URL, error="h", micro=False, boost_error=False)
size_modules = qr.symbol_size(border=4)[0]
scale = -(-2400 // size_modules)  # >= 2400 px
svg_path, png_path = os.path.join(out, "rio-menu-qr.svg"), os.path.join(out, "rio-menu-qr.png")
qr.save(svg_path, kind="svg", scale=10, border=4, dark=MAROON, light=CREAM, xmldecl=False, svgclass=None, lineclass=None)
qr.save(png_path, kind="png", scale=scale, border=4, dark=MAROON, light=CREAM, dpi=600)

# add a viewBox so the SVG scales cleanly in print layouts
svg = open(svg_path).read()
px = qr.symbol_size(scale=10, border=4)[0]
if "viewBox" not in svg:
    svg = svg.replace(f'width="{px}" height="{px}"', f'viewBox="0 0 {px} {px}" width="{px}" height="{px}"', 1)
    svg = svg.replace("<svg ", '<svg shape-rendering="crispEdges" ', 1)
open(svg_path, "w").write(svg)

res = zxingcpp.read_barcodes(Image.open(png_path).convert("RGB"))
assert res and res[0].text == URL, f"decode failed: {res}"
print(f"version {qr.version}, error {qr.error}, {size_modules} modules incl. 4-module quiet zone")
print(f"PNG {Image.open(png_path).size[0]}px, decoded -> {res[0].text} ({res[0].format}, ec {res[0].ec_level})")
# also verify a small downscale (simulates a phone camera reading a printed 3 cm code)
small = Image.open(png_path).convert("RGB").resize((180, 180), Image.LANCZOS)
r2 = zxingcpp.read_barcodes(small)
assert r2 and r2[0].text == URL
print("small (180px) decode OK")
