"""Decode changed raster assets without browser installation or online traffic."""
import io
import pathlib
import re
import subprocess
import sys
from PIL import Image

def decode(data):
    with Image.open(io.BytesIO(data)) as im:
        size = im.size
        assert all(size), "Empty raster"
        for frame in range(getattr(im, "n_frames", 1)):
            im.seek(frame)
            im.load()
        return size

def same_ratio(a, b):
    return a[0] * b[1] == a[1] * b[0]

if sys.argv[1:] == ["--self-test"]:
    for fmt in ("PNG", "JPEG", "WEBP", "AVIF"):
        buf = io.BytesIO()
        Image.new("RGB", (8, 4), "white").save(buf, format=fmt)
        assert decode(buf.getvalue()) == (8, 4)
    try:
        decode(b"not an image")
    except (OSError, ValueError):
        pass
    else:
        raise AssertionError("Corrupt image accepted")
    assert same_ratio((8, 4), (16, 8))
    assert not same_ratio((8, 4), (8, 5))
    print("Raster decoder and aspect-ratio contract passed")
    sys.exit(0)

base, head = sys.argv[1:]
raw = subprocess.check_output(["git", "diff", "--no-renames", "--name-status", "-z", base, head, "--", "public/cat-bond/assets"])
items = raw.split(b"\0")
assert items.pop() == b"" and items and len(items) % 2 == 0
for status, raw_path in zip(items[::2], items[1::2]):
    path = raw_path.decode()
    assert status in (b"A", b"M") and re.search(r"\.(webp|png|jpe?g|avif)$", path, re.I), path
    size = decode(pathlib.Path(path).read_bytes())
    # Preserve the coordinate-sensitive renderer contract.
    if status == b"M" and re.search(r"/resonance-world-v2/|/combat/.*arena|/mobile-portrait/.*(?:map|chase)", path, re.I):
        old = decode(subprocess.check_output(["git", "show", base + ":" + path]))
        assert same_ratio(size, old), "Coordinate-sensitive asset aspect ratio changed: " + path
    print("Decoded changed artwork", path, *size)
