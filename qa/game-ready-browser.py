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
    return event.value.suggested_filename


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


def hold_save_lock(page, key):
    page.evaluate("""key => {
      window.releaseTestLock = null;
      navigator.locks.request(key, () =>
        new Promise(resolve => { window.releaseTestLock = resolve; }));
    }""", key)
    page.wait_for_function("!!window.releaseTestLock")


def guided_conflict_flow(context, base):
    key = "pixel-vfx-studio.guided.v1"
    def rename(page, name):
        page.fill("#document-name", name)
        page.locator("#document-name").press("Tab")

    first, second = context.new_page(), context.new_page()
    for page in (first, second):
        page.goto(base + "/pages/guided.html")
        page.wait_for_function("!!window.vfxGuided")
    rename(first, "첫 번째 탭")
    first.wait_for_function("document.querySelector('#save-status').textContent === '브라우저에 저장됨'")
    primary = first.evaluate("vfxGuided.document")
    second.get_by_role("button", name="flash add", exact=True).click()
    second.wait_for_url("**/guided.html?draft=*")
    duplicate = second.evaluate("vfxGuided.document")
    assert primary["name"] != duplicate["name"]
    assert len(primary["cues"]) + 1 == len(duplicate["cues"])
    for page, expected in [(second, duplicate), (first, primary)]:
        page.reload()
        page.wait_for_function("!!window.vfxGuided")
        assert page.evaluate("vfxGuided.document") == expected
    # A reload can interrupt a save that is still waiting on the other tab.
    hold_save_lock(second, key)
    rename(first, "저장 중 새로고침")
    first.reload()
    first.wait_for_function("window.vfxGuided?.document.name === '저장 중 새로고침'")
    second.evaluate("window.releaseTestLock()")
    first.wait_for_function("document.querySelector('#save-status').textContent === '브라우저에 저장됨'")
    # Closing a tab destroys its sessionStorage. A fresh tab should see the
    # latest edit immediately, even while the durable merge is still queued.
    hold_save_lock(second, key)
    rename(first, "임시 이름")
    first.evaluate("crypto.randomUUID = () => 'ffffffff-ffff-4fff-8fff-ffffffffffff'")
    rename(first, "닫기 전 최종 이름")
    first.close()
    first = context.new_page()
    first.goto(base + "/pages/guided.html")
    first.wait_for_function("window.vfxGuided?.document.name === '닫기 전 최종 이름'")
    # Continue the recovered edit while the same lock is still held. The
    # descendant sorts before its parent if entries are ordered by UUID.
    first.evaluate("crypto.randomUUID = () => '00000000-0000-4000-8000-000000000001'")
    rename(first, "복구 후 이어서 수정")
    first.close()
    first = context.new_page()
    first.goto(base + "/pages/guided.html")
    first.wait_for_function("window.vfxGuided?.document.name === '복구 후 이어서 수정'")
    second.evaluate("window.releaseTestLock()")
    first.wait_for_function("document.querySelector('#save-status').textContent === '브라우저에 저장됨'")
    assert first.evaluate("k => JSON.parse(localStorage.getItem(k)).name", key) == "복구 후 이어서 수정"
    assert first.locator("#autosave-copies option").count() == 2

    other = context.new_page()
    other.goto(base + "/pages/guided.html")
    other.wait_for_function("window.vfxGuided?.document.name === '복구 후 이어서 수정'")
    hold_save_lock(second, key)
    for page, name in ((first, "동시 작업 A"), (other, "동시 작업 B")):
        rename(page, name)
        page.close()
    second.evaluate("window.releaseTestLock()")
    first = context.new_page()
    first.goto(base + "/pages/guided.html")
    first.wait_for_function("""() => {
      const key = 'pixel-vfx-studio.guided.v1';
      const names = Object.keys(localStorage).filter(k => k === key || k.startsWith(key + '.copy.'))
        .map(k => JSON.parse(localStorage.getItem(k)).name);
      return names.includes('동시 작업 A') && names.includes('동시 작업 B') &&
        !Object.keys(localStorage).some(k => k.startsWith(key + '.pending.'));
    }""")
    original_copy = second.evaluate("document.querySelector('#autosave-copies').value")
    second.close()
    first.select_option("#autosave-copies", value=original_copy)
    first.wait_for_url("**/guided.html?draft=" + original_copy.rsplit(".", 1)[-1])
    first.wait_for_function("!!window.vfxGuided")
    assert first.evaluate("vfxGuided.document") == duplicate
    # Older journals contained only before/after text. A continued edit of
    # a conflicting old revision should stay on that one recovered copy.
    primary_text = first.evaluate("""key => {
      const current = localStorage.getItem(key);
      const rename = name => JSON.stringify({...JSON.parse(current), name});
      const write = (id, base, text) => localStorage.setItem(key + '.pending.' + id,
        JSON.stringify({slot:key, base, text}));
      write('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', rename('예전 기본 작업'), rename('예전 초안'));
      write('11111111-1111-4111-8111-111111111111', rename('예전 초안'), rename('예전 초안 최종'));
      return current;
    }""", key)
    first.reload()
    first.wait_for_function("""key => {
      const copies = Object.keys(localStorage).filter(k => k.startsWith(key + '.copy.'));
      const names = copies.map(k => JSON.parse(localStorage.getItem(k)).name);
      return names.includes('예전 초안 최종') && !names.includes('예전 초안')
        && !Object.keys(localStorage).some(k => k.startsWith(key + '.pending.'));
    }""", arg=key)
    assert first.evaluate("k => localStorage.getItem(k)", key) == primary_text
    first.close()


def catalog_cue_flow(context, base, directory):
    page = context.new_page()
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(base + "/pages/easy.html")
    page.wait_for_function("!!window.vfxEasy")
    stage = directory / "starter.zip"
    download(page, "#export-package", stage)
    cue = page.evaluate("vfxEasy.document.cues[0]")
    cli = ["node", "tools/render.mjs", "--project", str(stage)]
    description = json.loads(run([*cli, "--describe"], capture_output=True, text=True, check=True).stdout)
    item = description["cues"][0]
    assert item["id"] == cue["id"] and item["editScope"] == "cue" and item["values"] == cue["options"]
    assert any(spec["key"] == "studioScale" for spec in item["options"])
    set_range(page, '#inspector input[type="range"][data-option-key="studioScale"]', 1.4)
    edited = page.evaluate("vfxEasy.document")
    assert edited["cues"][0]["options"]["studioScale"] == 1.4
    game = directory / "fireball.zip"
    name = download(page, "#export-selected-particle", game)
    edits = directory / "fireball-edits.json"
    edits.write_text(json.dumps({"studioScale": 1.4}))
    args = [*cli, "--cue", cue["id"], "--edits", str(edits)]
    result = json.loads(run([*args, "--export-cue", "--out", str(directory / "cue-cli")],
                            capture_output=True, text=True, check=True).stdout)
    assert Path(result["path"]).name == name
    export = ["node", "tools/render.mjs", "--project", str(game), "--out", str(directory / "cue-reexport")]
    for flags in ([], ["--export-cue"], ["--cue", cue["id"], "--export-cue"]):
        path = Path(json.loads(run([*export, *flags], capture_output=True, text=True, check=True).stdout)["path"])
        assert path.name == name and path.read_bytes() == Path(result["path"]).read_bytes()
    assert run([*export, "--cue", "missing", "--export-cue"], capture_output=True).returncode != 0
    with ZipFile(game) as ui, ZipFile(result["path"]) as ai:
        assert json.loads(ui.read("effect.guided.json")) == edited
        for entry in ["effect.guided.json", "effect.vfx.json", "atlas.json"]:
            assert ui.read(entry) == ai.read(entry)
        assert png_samples(ui.read("atlas.png")) == png_samples(ai.read("atlas.png"))
    check_preview(context, game, directory / "fireball-preview")
    page.set_input_files("#document-file", stage)
    page.wait_for_function("vfxEasy.document.cues[0].options.studioScale === 1")
    page.set_input_files("#document-file", game)
    page.wait_for_function("vfxEasy.document.cues[0].options.studioScale === 1.4")
    assert page.evaluate("vfxEasy.document") == edited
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
    lock_page = context.new_page()
    lock_page.goto(base)
    hold_save_lock(lock_page, "pixel-vfx-studio.skeleton.v1")
    page.select_option("#socket", "hand")
    document = directory / "edited.skeleton.json"
    download(page, "#save", document)
    saved = json.loads(document.read_text(encoding="utf-8"))
    assert saved["attachment"]["bone"] == "hand"
    page.close()
    page = context.new_page()
    page.goto(base + "/pages/skeleton.html")
    page.wait_for_function("document.querySelector('#socket').value === 'hand'")
    lock_page.close()
    page.wait_for_function("document.querySelector('#save-status').textContent === '브라우저에 저장됨'")
    page.reload()
    page.wait_for_function("document.querySelector('#socket').value === 'hand'")
    restored = directory / "autosaved.skeleton.json"
    download(page, "#save", restored)
    assert json.loads(restored.read_text(encoding="utf-8")) == saved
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
    run(["node", "tools/render.mjs", "--project", str(archive), "--out", str(out)], check=True)
    with ZipFile(archive) as browser_zip, ZipFile(next(out.glob("*.zip"))) as cli_zip:
        assert json.loads(browser_zip.read("atlas.json")) == json.loads(cli_zip.read("atlas.json"))
        assert browser_zip.read("effect.skeleton.json") == cli_zip.read("effect.skeleton.json")
        assert png_samples(browser_zip.read("atlas.png")) == png_samples(cli_zip.read("atlas.png"))
    page.select_option("#placement-stage", "impact")
    page.click("#place-stage")
    page.wait_for_function("window.vfxEasy?.document.schema === 'vfx-studio/guided-authoring@3'")
    stage = page.evaluate("vfxEasy.document")
    cue = next(c for c in stage["cues"] if c["id"] == page.evaluate("vfxEasy.selectedId"))
    source_id = cue["effect"]
    assert (cue["phase"], cue["trigger"]) == ("impact", "contact")
    assert next(s["document"] for s in stage["sources"] if s["id"] == source_id) == saved
    assert any("emitters" in s["document"] for s in stage["sources"])

    page.click("#edit-nodes")
    page.locator('[data-node-option="frame"]').fill("12")
    page.locator('[data-node-option="frame"]').press("Tab")
    page.click("#node-apply")
    updated = page.evaluate("vfxEasy.document")
    expected = {**saved, "impact": {"frame": 12}}
    assert next(s["document"] for s in updated["sources"] if s["id"] == source_id) == expected
    guided = directory / "mixed.guided.json"
    download(page, "#save-document", guided)
    assert json.loads(guided.read_text(encoding="utf-8")) == updated

    stage_zip = directory / "stage.zip"
    assert download(page, "#export-package", stage_zip) == "stage-" + updated["id"] + ".zip"
    with ZipFile(stage_zip) as game:
        assert json.loads(game.read(updated["id"] + ".guided.json")) == updated
        recipe = json.loads(game.read(updated["id"] + ".skill.json"))
        assert any(b["id"] == cue["id"] and b["trigger"] == "contact" for b in recipe["bindings"])
    selected = directory / "selected.zip"
    download(page, "#export-selected-particle", selected)
    with ZipFile(selected) as game:
        assert json.loads(game.read("effect.skeleton.json")) == {**expected, "stageSourceId": source_id}
    # Load the saved file in a fresh editor with no autosaved document.
    page.evaluate("localStorage.removeItem('pixel-vfx-studio.easy.v1')")
    page.reload()
    page.on("dialog", lambda dialog: dialog.accept())
    page.set_input_files("#document-file", stage_zip)
    page.wait_for_function("window.vfxEasy?.document.schema === 'vfx-studio/guided-authoring@3'")
    assert page.evaluate("vfxEasy.document") == updated

    advanced = context.new_page()
    advanced.on("dialog", lambda dialog: dialog.accept())
    advanced.goto(base + "/pages/guided.html")
    advanced.evaluate("""() => {
      const transfer = document.createElement('input');
      transfer.type = 'file';
      transfer.id = 'qa-drop-source';
      document.body.append(transfer);
    }""")
    advanced.set_input_files("#qa-drop-source", stage_zip)
    advanced.locator("#qa-drop-source").evaluate("""el => {
      const transfer = new DataTransfer();
      transfer.items.add(el.files[0]);
      document.body.dispatchEvent(new DragEvent('drop', {dataTransfer:transfer, bubbles:true, cancelable:true}));
    }""")
    advanced.wait_for_function("window.vfxGuided?.document.schema === 'vfx-studio/guided-authoring@3'")
    assert advanced.evaluate("vfxGuided.document") == updated
    advanced.set_input_files("#document-file", selected)
    advanced.wait_for_function("document.querySelector('#notice').textContent.includes('없습니다')")
    assert advanced.evaluate("vfxGuided.document") == updated
    advanced.close()

    rig = next(s["document"] for s in updated["sources"] if s["id"] == source_id)
    rig.update(fps=4, frameCount=120, impact={"frame": 119})
    for bone in rig["bones"]:
        bone.pop("tracks", None)
    next(c for c in updated["cues"] if c["id"] == cue["id"]).update(delay=3, duration=30)
    guided.write_text(json.dumps(updated, ensure_ascii=False), encoding="utf-8")
    page.set_input_files("#document-file", guided)
    page.wait_for_function("Number(document.querySelector('#seek').max) >= 34.2")
    set_range(page, "#seek", 33.95)
    page.wait_for_function("""id => window.vfxEasy.state?.impacts.some(
      hit => hit.bindingId === id && Math.abs(hit.age - 29.75) < 0.001
    ) && window.vfxEasy.stats.colorPixels > 0""", arg=cue["id"])
    page.close()


if __name__ == "__main__":
    with TemporaryDirectory() as temp, studio_server() as base, chromium() as browser:
        context = browser.new_context(viewport={"width": 1536, "height": 1000})
        errors = []
        context.on("page", lambda page: page.on("pageerror", lambda e: errors.append(str(e))))
        guided_conflict_flow(context, base)
        catalog_cue_flow(context, base, Path(temp))
        particle_flow(context, base, Path(temp))
        skeleton_flow(context, base, Path(temp))
        assert not errors, errors
        print("PASS: guided tab recovery, skeleton autosave, catalog/particle/skeleton ZIPs, offline playback, CLI atlas parity and mixed-stage node editing")
