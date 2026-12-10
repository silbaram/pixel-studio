"""Build the portable Windows edition from a Studio source release and a pinned Node distribution."""
import argparse
import hashlib
import os
import re
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

NODE_DIST = "node-v24.24.0-win-x64"
NODE_SHA256 = "97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc"
parser = argparse.ArgumentParser(description=__doc__, epilog=f"Official runtime: https://nodejs.org/dist/v24.24.0/{NODE_DIST}.zip")
parser.add_argument("studio_zip", type=Path)
parser.add_argument("node_zip", type=Path)
args = parser.parse_args()
source = args.studio_zip.resolve()
if not re.fullmatch(r"pixel-studio-\d+\.\d+\.\d+(?:-rc\.\d+)?\.zip", source.name):
    parser.error("Expected the source ZIP from release:pack")
def digest(path):
    with path.open("rb") as f:
        h = hashlib.sha256()
        for block in iter(lambda: f.read(1024*1024), b""):
            h.update(block)
    return h.hexdigest()
if digest(args.node_zip) != NODE_SHA256:
    parser.error(f"Runtime checksum mismatch. Use the official {NODE_DIST}.zip")
if source.with_suffix(".zip.sha256").read_text().strip() != f"{digest(source)}  {source.name}":
    parser.error("Studio source ZIP checksum mismatch")
out = source.with_name(source.stem+"-win-x64.zip")
with TemporaryDirectory(dir=source.parent) as tmp, ZipFile(source) as src, ZipFile(args.node_zip) as node:
    if not re.fullmatch(b"[a-f0-9]{40,64}", src.comment):
        parser.error("Missing source commit in release ZIP")
    prefix = source.stem+"/"
    stamp = src.getinfo(prefix).date_time
    with ZipFile(Path(tmp, out.name), "w", compression=ZIP_DEFLATED, compresslevel=9) as z:
        z.comment = src.comment
        for info in src.infolist():
            if not info.filename.startswith(prefix) or info.filename.startswith(prefix+"runtime/"):
                parser.error("Unexpected source ZIP layout")
            z.writestr(info, src.read(info))
        for name in ["node.exe", "LICENSE", "README.md"]:
            info = ZipInfo(prefix+"runtime/"+name, stamp)
            info.create_system = 3
            info.external_attr = (0o100755 if name == "node.exe" else 0o100644) << 16
            z.writestr(info, node.read(f"{NODE_DIST}/{name}"), compress_type=ZIP_DEFLATED, compresslevel=9)
    sha = digest(Path(tmp, out.name))
    checksum = out.with_suffix(".zip.sha256")
    Path(tmp, checksum.name).write_text(f"{sha}  {out.name}\n", encoding="ascii")
    os.replace(Path(tmp, out.name), out)
    os.replace(Path(tmp, checksum.name), checksum)
    print(f"{sha}  {out}")
