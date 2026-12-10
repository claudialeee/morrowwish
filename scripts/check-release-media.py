"""Decode changed raster assets and preserve layout-sensitive dimensions."""
import io, pathlib, re, subprocess, sys
from PIL import Image
base, head, game = sys.argv[1:4]
mixed = sys.argv[4:] == ['--mixed']
assert len(sys.argv) == 4 or mixed
assert game in ("cat-bond", "pawsibly-innocent")
items = subprocess.check_output(["git","diff","--no-renames","--name-status","-z",base,head,"--","public/"+game]).split(b"\0")
assert items.pop()==b"" and items and len(items)%2==0
for status, raw in zip(items[::2],items[1::2]):
    path=raw.decode()
    if mixed and not re.search(r"\.(webp|png|jpe?g|avif|gif)$",path,re.I):
        continue
    assert status==b"M" and re.search(r"\.(webp|png|jpe?g|avif|gif)$",path,re.I)
    with Image.open(pathlib.Path(path)) as im:
        size=im.size
        assert all(size),path
        for frame in range(getattr(im,"n_frames",1)):
            im.seek(frame)
            im.load()
    with Image.open(io.BytesIO(subprocess.check_output(["git","show",base+":"+path]))) as old:
        assert size[0]*old.height==size[1]*old.width,"Aspect ratio changed: "+path+"; full QA required"
    print("Verified",path,size)
