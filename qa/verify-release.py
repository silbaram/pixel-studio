"""Run the release suite and benchmark inside a fresh copy of a trusted local candidate ZIP."""
import argparse
import hashlib
import json
import os
import re
import shutil
import sys
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from browser_tools import root as browser_root

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("zip", type=Path)
archive = parser.parse_args().zip.resolve()
output = archive.parent
digest = hashlib.sha256(archive.read_bytes()).hexdigest()
if archive.with_suffix(".zip.sha256").read_text().strip() != f"{digest}  {archive.name}":
    sys.exit("ZIP checksum mismatch")
env = {**os.environ, "PIXEL_STUDIO_BROWSER_ROOT": str(browser_root.resolve())}
env["PIXEL_STUDIO_UI_REPORT"] = str(output / "workspace-ui")
env.pop("STUDIO_URL", None)
env.pop("NODE_OPTIONS", None)
with TemporaryDirectory(prefix=".Pixel Studio RC ") as temp, ZipFile(archive) as z:
    commit = z.comment.decode("ascii")
    if not re.fullmatch(r"[a-f0-9]{40,64}", commit):
        sys.exit("Missing Git revision in ZIP")
    for entry in z.infolist():
        parts = Path(entry.filename).parts
        if (not parts or parts[0] != archive.stem or any(p.startswith(".") or ":" in p for p in parts)
                or "\\" in entry.filename):
            sys.exit(f"Unexpected release path: {entry.filename}")
    z.extractall(temp)
    checkout = Path(temp, archive.stem)
    version = json.loads((checkout / "package.json").read_text())["version"]
    if archive.stem != "pixel-studio-"+version:
        sys.exit("Archive version mismatch")
    for launcher in ["01-START-LINUX.sh", "01-START-MAC.command"]:
        mode = z.getinfo(f"{archive.stem}/{launcher}").external_attr >> 16
        if not mode & 0o111 or b"\r" in (checkout / launcher).read_bytes():
            sys.exit("Invalid Unix launcher in ZIP: "+launcher)
        (checkout / launcher).chmod(0o755)
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not npm:
        sys.exit("npm is required")
    run(["node", "qa/test-launcher.mjs"], cwd=checkout, env=env, check=True)
    run([npm, "run", "test:release"], cwd=checkout, env=env, check=True)
    run([sys.executable, "qa/performance-browser.py", "--out", str(output / "performance")],
        cwd=checkout, env=env, check=True)
    report = {"version": version, "commit": commit, "zipSha256": digest, "testRelease": "pass",
              "benchmark": "performance/report.json", "ui": "workspace-ui/report.json"}
    (output / "verification.json").write_text(json.dumps(report, indent=2)+"\n")
    print(json.dumps(report, indent=2))
