"""Verify a trusted Studio portable ZIP on Windows, using only its bundled Node runtime."""
import argparse
import hashlib
import json
import os
import sys
from pathlib import Path
from subprocess import check_output, run
from tempfile import TemporaryDirectory
from zipfile import ZipFile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("zip", type=Path)
parser.add_argument("--browser", action="store_true", help="Run the complete browser suite with bundled Node")
args = parser.parse_args()
archive = args.zip.resolve()
if os.name != "nt" or not archive.name.endswith("-win-x64.zip"):
    parser.error("Run on Windows and pass the portable -win-x64.zip")
digest = hashlib.sha256(archive.read_bytes()).hexdigest()
if archive.with_suffix(".zip.sha256").read_text().strip() != f"{digest}  {archive.name}":
    parser.error("Portable ZIP checksum mismatch")

with TemporaryDirectory(prefix="픽셀 작업실 Pixel Studio ") as temp, ZipFile(archive) as z:
    z.extractall(temp)
    product = Path(temp) / archive.name.removesuffix("-win-x64.zip")
    node = product / "runtime" / "node.exe"
    if not (node.parent / "LICENSE").stat().st_size:
        raise ValueError("Missing runtime license")
    # Customers only need system commands for the launcher. Keep installed Node off PATH.
    env = {**os.environ, "PATH": str(Path(os.environ["SystemRoot"]) / "System32")}
    version = check_output([node, "--version"], cwd=product, env=env, text=True).strip()
    run([node, "qa/test-launcher.mjs"], cwd=product, env=env, check=True)
    edits, out = Path(temp, "edits.json"), Path(temp, "game output")
    edits.write_text('{"burstTime":1.14}', encoding="utf-8")
    run([node, "tools/render.mjs", "--preset", "ice-pillar-burst", "--edits", edits, "--out", out],
        cwd=product, env=env, check=True)
    atlas = json.loads((out / "ice-pillar-burst.composite.json").read_text(encoding="utf-8"))
    if len(atlas["frames"]) != 48 or atlas["meta"]["vfx"]["options"]["burstTime"] != 1.14:
        raise ValueError("Edited atlas mismatch")
    for name in [atlas["meta"]["image"], atlas["meta"]["vfx"]["renderer"]["notice"], "GAME-USE-KO.txt"]:
        if not (out / name).is_file():
            raise ValueError("Missing export file: "+name)
    report = {"zip": archive.name, "commit": z.comment.decode("ascii"), "sha256": digest,
              "node": version, "launcher": "pass", "cliFrames": 48, "burstTime": 1.14}
    if args.browser:
        from browser_tools import root as browser_root
        # Keep local tools out of the tested app. Browser scripts start their
        # own servers and use the bundled executable for all CLI comparisons.
        env.pop("STUDIO_URL", None)
        env.pop("NODE_OPTIONS", None)
        ui = archive.parent / "windows-ui"
        env.update(PATH=str(node.parent)+os.pathsep+env["PATH"], PYTHON=sys.executable, PYTHONUTF8="1",
                   PIXEL_STUDIO_BROWSER_ROOT=str(browser_root.resolve()), PIXEL_STUDIO_UI_REPORT=str(ui))
        run([node, "qa/run-browser.mjs", "release"], cwd=product, env=env, check=True)
        screens = json.loads((ui / "report.json").read_text(encoding="utf-8"))
        report.update(browser=screens["browser"], screenChecks=len(screens["testedViewportsAndScreens"]),
                      browserSuite="pass")
    result = json.dumps(report, indent=2)
    archive.with_name("verification-windows.json").write_text(result+"\n", encoding="utf-8")
    print(result)
