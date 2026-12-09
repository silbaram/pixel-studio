"""End-to-end editor and offline delivery checks with Playwright Chromium."""
import json
import os
from contextlib import contextmanager
from pathlib import Path
from struct import unpack_from
from subprocess import PIPE, Popen, run
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from zlib import decompress

from browser_tools import chromium


@contextmanager
def studio_server():
    if os.environ.get("STUDIO_URL"):
        yield os.environ["STUDIO_URL"].rstrip("/")
        return
    with Popen(["node", "tools/serve.mjs"], env={**os.environ, "HOST": "127.0.0.1", "PORT": "0"},
               stdout=PIPE, text=True) as server:
        try:
            line = server.stdout.readline().strip()
            if not line.startswith("Pixel VFX Studio: http://"):
                raise RuntimeError("Studio HTTP server failed to start")
            yield line.split(": ", 1)[1].rstrip("/")
        finally:
            if server.poll() is None:
                server.terminate()


def png_samples(png):
    # Both encoders use PNG Sub filtering on every RGBA scanline.
    offset, data = 8, bytearray()
    while offset < len(png):
        size, kind = unpack_from(">I4s", png, offset)
        if kind == b"IDAT":
            data.extend(png[offset + 8:offset + 8 + size])
        offset += size + 12
    return png[16:29], decompress(data)


def set_range(page, selector, value):
    page.locator(selector).evaluate("""(el, v) => {
      el.value = v;
      el.dispatchEvent(new Event('input', {bubbles:true}));
      el.dispatchEvent(new Event('change', {bubbles:true}));
    }""", value)


def download(page, button, target):
    with page.expect_download(timeout=120000) as event:
        page.locator(button).click()
    event.value.save_as(target)


def check_preview(context, archive, directory):
    with ZipFile(archive) as package:
        for name in ["preview.html", "preview.js", "player.js", "atlas.png"]:
            package.extract(name, directory)
    page = context.new_page()
    page.clock.install()
    page.goto((directory / "preview.html").as_uri())
    page.wait_for_function("!document.querySelector('#replay').disabled")
    duration = page.evaluate("JSON.parse(document.querySelector('#effect-data').textContent).atlas.meta.vfx.durationMs")
    # A file:// image can taint the canvas. Observe the displayed pixels instead.
    page.clock.run_for(round(duration) + 100)
    canvas = page.locator("canvas")
    empty = canvas.screenshot()
    page.locator("#replay").click()
    page.clock.run_for(125)
    assert canvas.screenshot() != empty, "Offline preview must display the replayed effect"
    page.clock.run_for(round(duration) + 100)
    assert canvas.screenshot() == empty, "One-shot preview must return to its empty state"
    page.close()


def particle_flow(context, base, directory):
    page = context.new_page()
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(base + "/pages/particles.html")
    page.select_option("#composition-example", "fire-impact")
    page.click("#apply-example")
    set_range(page, "#view-elevation", 45)
    original = page.evaluate("vfxParticles.document")
    assert original["viewElevation"] == 45
    assert original["id"] == "fire-impact"
    if page.locator("#show-tools").is_visible():
        page.click("#show-tools")
    page.select_option("#placement-stage", "impact")
    page.click("#place-in-stage")
    page.wait_for_url("**/pages/easy.html*")
    archive = directory / "particle.zip"
    download(page, "#export-selected-particle", archive)
    with ZipFile(archive) as package:
        saved = json.loads(package.read("effect.particles.json"))
    assert saved["stageSourceId"]
    assert {k: v for k, v in saved.items() if k != "stageSourceId"} == original
    check_preview(context, archive, directory / "particle-preview")
    page.goto(base + "/pages/particles.html")
    page.set_input_files("#document-file", archive)
    page.wait_for_function("id => window.vfxParticles?.document.stageSourceId === id", arg=saved["stageSourceId"])
    assert page.evaluate("vfxParticles.document") == saved
    page.close()


def skeleton_flow(context, base, directory):
    page = context.new_page()
    page.goto(base + "/")
    page.get_by_role("link", name="뼈대 편집기", exact=False).click()
    page.wait_for_function("""() => {
      const c = document.querySelector('#preview');
      return c.dataset.frame && c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v => v);
    }""")
    page.locator("#play").click()
    page.wait_for_function("document.querySelector('#preview').dataset.frame !== '15'")
    page.locator("#play").click()
    set_range(page, "#frame", 15)
    page.select_option("#bone", "sword")
    page.locator("#angle").fill("33")
    page.locator("#angle").press("Tab")
    page.select_option("#socket", "hand")
    document = directory / "edited.skeleton.json"
    download(page, "#save", document)
    saved = json.loads(document.read_text(encoding="utf-8"))
    assert saved["attachment"]["bone"] == "hand"
    keys = saved["bones"][2]["tracks"]["angle"]
    assert [(k["time"], k["value"]) for k in keys] == [(0, 0), (15/24, 33)]
    archive = directory / "skeleton.zip"
    download(page, "#export", archive)
    check_preview(context, archive, directory / "skeleton-preview")
    for path in [document, archive]:
        page.select_option("#socket", "sword")
        page.set_input_files("#file", path)
        page.wait_for_function("document.querySelector('#socket').value === 'hand'")
        again = directory / "reopened.json"
        download(page, "#save", again)
        assert json.loads(again.read_text(encoding="utf-8")) == saved
    out = directory / "cli"
    run(["node", "tools/render.mjs", "--project", str(document), "--out", str(out)], check=True)
    with ZipFile(archive) as browser_zip, ZipFile(next(out.glob("*.zip"))) as cli_zip:
        assert json.loads(browser_zip.read("atlas.json")) == json.loads(cli_zip.read("atlas.json"))
        assert browser_zip.read("effect.skeleton.json") == cli_zip.read("effect.skeleton.json")
        assert png_samples(browser_zip.read("atlas.png")) == png_samples(cli_zip.read("atlas.png"))
    page.close()


if __name__ == "__main__":
    with TemporaryDirectory() as temp, studio_server() as base, chromium() as browser:
        context = browser.new_context(viewport={"width": 1536, "height": 1000})
        errors = []
        context.on("page", lambda page: page.on("pageerror", lambda e: errors.append(str(e))))
        particle_flow(context, base, Path(temp))
        skeleton_flow(context, base, Path(temp))
        assert not errors, errors
        print("PASS: particle and skeleton authoring, offline previews, ZIP reopen and CLI atlas parity")
