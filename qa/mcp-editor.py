"""Reopen the mcp-client.mjs --save fixture in isolated desktop contexts on 4182."""
import json
import os
import sys
import tempfile
import zipfile
from pathlib import Path
from browser_tools import chromium

ORIGIN = "http://127.0.0.1:4182"
SETTLED = """() => {
  if (!window.vfxEasy) return false;
  if (vfxEasy.playing) document.querySelector('#play').click();
  return vfxEasy.settled;
}"""


def open_work(browser, path, expected):
    context = browser.new_context(viewport={"width": 1440, "height": 900},
                                  accept_downloads=True, service_workers="block")
    context.route("**/*", lambda r: r.continue_() if r.request.method == "GET" and
                  r.request.url.startswith((ORIGIN + "/", "blob:", "data:")) else r.abort())
    page = context.new_page()
    page.on("dialog", lambda d: d.accept())
    page.goto(ORIGIN + "/pages/easy.html?layers=1")
    page.wait_for_function(SETTLED)
    page.set_input_files("#document-file", path)
    page.wait_for_function("id => vfxEasy.document.id === id", arg=expected["id"])
    page.wait_for_function(SETTLED)
    assert page.evaluate("vfxEasy.document") == expected
    return page


def check(browser, path, tmp):
    original = json.loads(path.read_text(encoding="utf8"))
    assert original["name"] == "수정의 파문", "Use the fixture from qa/mcp-client.mjs --save"
    page = open_work(browser, path, original)
    page.click("#unit-frame")
    assert page.input_value("#beat-hit") == "12"
    page.fill("#beat-hit", "15")
    page.press("#beat-hit", "Tab")
    page.wait_for_function(SETTLED)
    edited = page.evaluate("vfxEasy.document")
    assert round(edited["beats"]["hit"] * 30) == 15
    assert round(edited["cues"][0]["duration"] * 30) == 15
    assert [round(c["delay"] * 30) for c in edited["cues"]] == [0, 15, 17]
    page.click("#view-nodes")
    page.click("#view-timeline")
    with page.expect_download() as got:
        page.click("#save-document")
    saved = tmp / "edited.guided.json"
    got.value.save_as(saved)
    assert json.loads(saved.read_text(encoding="utf8")) == edited
    page.context.close()

    page = open_work(browser, saved, edited)
    page.click("#layer-export")
    with page.expect_download(timeout=60000) as got:
        page.click("#export-composite")
    archive = tmp / "edited.zip"
    got.value.save_as(archive)
    with zipfile.ZipFile(archive) as pack:
        assert pack.testzip() is None
        assert json.loads(pack.read(edited["id"] + ".guided.json")) == edited
        assert pack.read("atlas.png").startswith(b"\x89PNG\r\n\x1a\n")
        frames = json.loads(pack.read("atlas.json"))["frames"]
        assert len(frames) > 17
        print("OK  F12 -> F15, F14 -> F17. ZIP", len(frames), "frames")
    page.context.close()
    assert json.loads(path.read_text(encoding="utf8")) == original


if __name__ == "__main__":
    fixture = Path(sys.argv[1]).resolve(strict=True)
    assert fixture.parent == (Path.home() / "Pixel-Studio-MCP").resolve()
    assert fixture.match("vfx-*.guided.json")
    chrome = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
    if chrome.is_file():
        os.environ.setdefault("CHROMIUM_PATH", str(chrome))
    with tempfile.TemporaryDirectory() as folder, chromium() as isolated:
        check(isolated, fixture, Path(folder))
