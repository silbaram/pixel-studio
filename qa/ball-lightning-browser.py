"""Ball lightning: compare both versions, choose one, save, reopen, export and go back."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote
from zipfile import ZipFile
from browser_tools import chromium, studio_server

bolt = "lightning/ball-lightning#stroke"
version = ".edition-control select"
errors = []


def capture(page, name):
    if folder := os.getenv("PIXEL_STUDIO_UI_REPORT"):
        Path(folder).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=Path(folder)/(name+".png"))


def open_page(browser, width=1440, height=960):
    page = browser.new_page(viewport={"width": width, "height": height}, accept_downloads=True)
    page.set_default_timeout(10000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    return page


def doc(page):
    return page.evaluate("vfxEasy.document")


def ready(page):
    page.wait_for_function("()=>window.vfxEasy?.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)")


def compare_page(browser, base):
    page = open_page(browser, 1220, 1000)
    page.goto(base+"/tools/ball-lightning/index.html")
    page.wait_for_selector("#match[data-count]")
    assert [page.input_value(s) for s in ("#seed", "#zoom", "#speed")] == ["9", "1", "1"] and page.is_checked("#light")
    assert page.locator("canvas").count() == 8 and page.locator("canvas").first.bounding_box()["width"] == 136
    shots = "()=>[...document.querySelectorAll('canvas')].map(c=>c.toDataURL())"
    for seed in [9, 5, 17, 53]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in range(61, 67):
            page.click(f'#frames button[value="{frame}"]')
            images = page.evaluate(shots)
            count = int(page.get_attribute("#match", "data-count"))
            same = frame in (61, 62, 66)
            # Four pictures of the original, then the same four of the new version.
            assert all((a == b) == same for a, b in zip(images[:4], images[4:])), (seed, frame)
            assert (count == 0) == same, (seed, frame, count)
    page.goto(base+"/tools/ball-lightning/index.html?seed=9&frame=64")
    page.wait_for_selector("#match[data-count]")
    assert page.input_value("#time") == "64"
    page.select_option("#zoom", "2")
    capture(page, "ball-compare")
    lit = page.evaluate(shots)
    page.uncheck("#light")
    assert all(a != b for a, b in zip(lit, page.evaluate(shots)))
    capture(page, "ball-compare-no-light")
    page.check("#light")
    page.select_option("#zoom", "1")
    # 45 frames at 30 fps, then the same 1.5 seconds again.
    lap = page.evaluate("""()=>new Promise(done=>{
      const time=document.querySelector('#time'),starts=[],seen=new Set();
      let last=0;
      document.querySelector('#play').click();
      const watch=now=>{
        const n=time.valueAsNumber;
        if(starts.length===1)seen.add(n);
        if(n<last)starts.push(now);
        last=n;
        starts.length>2?done([(starts[2]-starts[0])/2000,seen.size]):requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    })""")
    assert abs(lap[0]-1.5) < .06 and lap[1] >= 44, lap
    page.click("#play")
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    capture(page, "ball-compare-phone")
    page.close()
    print("PASS comparison page, one round", round(lap[0], 3), "s with", lap[1], "frames seen")


def material_page(browser, base):
    page = open_page(browser)
    page.goto(base+"/pages/materials.html?part="+quote(bolt, safe=""))
    page.wait_for_selector("#single-variants "+version)
    choice = page.locator("#single-variants "+version)
    picture = "()=>document.querySelector('#canvas').toDataURL()"
    assert choice.input_value() == "" and choice.locator("option").all_inner_texts() == ["원본", "경로 유지"]
    # The preview opens on the first frame of the strike, which both share.
    first = page.evaluate(picture)
    page.click("#next")
    before = page.evaluate(picture)
    choice.select_option("held-path")
    after = page.evaluate(picture)
    assert before != after
    page.click("#prev")
    assert page.evaluate(picture) == first
    page.click("#next")
    capture(page, "ball-materials")
    page.click("#add")
    row = page.locator(".layer")
    assert row.locator(version).input_value() == "held-path" and "경로 유지" in row.locator(".pick small").inner_text()
    page.fill("#name", "번개 버전 시험")
    page.click("#save")
    page.reload()
    page.wait_for_selector(".layer "+version)
    row = page.locator(".layer")
    assert row.locator(version).input_value() == "held-path"
    row.locator(version).select_option("")
    assert row.locator(version).input_value() == ""
    page.click("#undo")
    assert page.locator(".layer "+version).input_value() == "held-path"
    # Any other material has no version to choose.
    page.goto(base+"/pages/materials.html?part="+quote("lightning/ball-lightning#crackle", safe=""))
    page.wait_for_selector("#grid .card")
    assert page.locator("#single-variants "+version).count() == 0
    page.close()
    print("PASS material page, saved bundle, undo")


def layer_editor(browser, base, target):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1&material="+quote(bolt, safe=""))
    page.wait_for_function("!!window.vfxEasy")
    page.click(f'#material-results button[data-id="{bolt}"]')
    page.wait_for_selector("#sample-variants "+version)
    assert page.input_value("#sample-variants "+version) == ""
    page.click("#sample-add")
    ready(page)
    plain = doc(page)
    assert "edition" not in plain["cues"][0]["options"]
    assert page.input_value("#inspector "+version) == ""
    page.select_option("#inspector "+version, "held-path")
    ready(page)
    chosen = doc(page)
    assert chosen["cues"][0]["options"].pop("edition") == "held-path"
    assert chosen == plain
    assert "경로 유지" in page.inner_text("#inspector .selected-title")
    capture(page, "ball-editor")
    page.click("#undo")
    assert doc(page) == plain
    page.select_option("#inspector "+version, "held-path")
    chosen = doc(page)
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert doc(page) == chosen and page.input_value("#inspector "+version) == "held-path"

    page.click(f'#material-results button[data-id="{bolt}"]')
    page.select_option("#sample-variants "+version, "held-path")
    page.click("#sample-replace")
    ready(page)
    assert doc(page)["cues"][0]["options"]["edition"] == "held-path"
    page.click("#undo")
    with page.expect_download() as download:
        page.click("#save-document")
    saved = Path(target)/"bolt.guided.json"
    download.value.save_as(saved)
    sheets = {}
    for name in ["held-path", ""]:
        page.select_option("#inspector "+version, name)
        ready(page)
        if not page.is_visible("#export-selected-particle"):
            page.click("#layer-export")
        with page.expect_download(timeout=60000) as download:
            page.click("#export-selected-particle")
        path = Path(target)/("sheet"+name+".zip")
        download.value.save_as(path)
        with ZipFile(path) as archive:
            sheets[name] = {n: archive.read(n) for n in archive.namelist() if n.endswith(".png")}
            assert sheets[name]
    assert any(sheets["held-path"][n] != sheets[""].get(n) for n in sheets["held-path"])
    assert doc(page) == plain

    fresh = open_page(browser)
    fresh.goto(base+"/pages/easy.html?layers=1")
    fresh.wait_for_function("!!window.vfxEasy")
    fresh.set_input_files("#document-file", saved)
    fresh.wait_for_function("vfxEasy.document.cues.length===1")
    assert fresh.evaluate("vfxEasy.document") == chosen == json.loads(saved.read_text(encoding="utf-8"))
    fresh.close()
    page.close()
    print("PASS layer choice, undo, reload, file, sheet, original again")


def complete_effect(browser, base):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("!!window.vfxEasy")
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.select_option("#effect-scope", "all")
    page.fill("#effect-search", "ball lightning")
    page.click('#effect-grid [data-effect="pixelfx-ball-lightning"]')
    page.click("#confirm-pick")
    page.wait_for_selector("#inspector "+version)
    plain = doc(page)
    cue = plain["cues"][-1]
    assert cue["effect"] == "pixelfx-ball-lightning" and "edition" not in cue["options"]
    page.select_option("#inspector "+version, "held-path")
    chosen = doc(page)
    assert chosen["cues"][-1]["options"]["edition"] == "held-path"
    assert chosen["cues"][:-1] == plain["cues"][:-1]
    capture(page, "ball-complete-effect")
    page.wait_for_timeout(900)
    page.reload()
    page.wait_for_function("!!window.vfxEasy")
    assert doc(page) == chosen
    page.close()
    print("PASS complete effect choice and reload")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    compare_page(browser, base)
    material_page(browser, base)
    layer_editor(browser, base, target)
    complete_effect(browser, base)
    assert not errors, errors
