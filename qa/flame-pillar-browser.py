"""Flame pillar: compare both versions, open still links, choose one, save, reopen, export and go back."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote
from zipfile import ZipFile
from browser_tools import chromium, studio_server

column = "fire/flame-pillar#column"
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
    page = open_page(browser, 900, 1000)
    url = base+"/tools/flame-pillar/index.html"
    settle = lambda: page.wait_for_selector("#match[data-count]")
    where = lambda: (page.input_value("#seed"), page.input_value("#time"))
    shots = lambda: page.evaluate("()=>[...document.querySelectorAll('canvas')].map(c=>c.toDataURL())")
    page.goto(url)
    settle()
    assert [page.input_value(s) for s in ("#seed", "#time", "#zoom", "#speed")] == ["5", "43", "1", "1"]
    assert page.is_checked("#light") and page.locator("canvas").count() == 8
    assert page.locator("canvas").first.bounding_box()["width"] == 184
    for seed in [5, 17, 1234]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in [17, 19, 31, 43, 59, 71]:
            page.click(f'#frames button[value="{frame}"]')
            same, count = frame == 17, int(page.get_attribute("#match", "data-count"))
            # Four pictures of the original, then the same four of the new version.
            lit = shots()
            assert all((a == b) == same for a, b in zip(lit[:4], lit[4:])), (seed, frame)
            assert (count == 0) == same, (seed, frame, count)
            page.uncheck("#light")
            plain = shots()
            # The white band is in the colours, so it also differs without light.
            assert all((a == b) == same for a, b in zip(plain[:4], plain[4:])), (seed, frame)
            assert all(a != b for a, b in zip(lit, plain))
            assert int(page.get_attribute("#match", "data-count")) == count
            page.check("#light")
    # Links to one still, also without light and closer up.
    for frame in [17, 19, 31, 43, 59, 71]:
        for extra in ["", "&light=0", "&light=0&zoom=4"]:
            page.goto(url+f"?seed=5&frame={frame}{extra}")
            settle()
            before = shots()
            page.reload()
            settle()
            assert where() == ("5", str(frame)) and page.url.endswith(f"?seed=5&frame={frame}{extra}")
            assert page.is_checked("#light") == (not extra) and shots() == before
            assert page.input_value("#zoom") == ("4" if "zoom" in extra else "1")
    page.goto(url)
    settle()
    page.click('#presets button[value="53"]')
    page.focus("#time")
    page.keyboard.press("ArrowRight")
    page.reload()
    settle()
    assert where() == ("53", "44")
    capture(page, "pillar-compare")
    whole = shots()
    for scale in ["2", "4"]:
        page.select_option("#zoom", scale)
        assert page.locator("canvas").first.bounding_box()["width"] == 184 and shots() != whole
        page.uncheck("#light")
        capture(page, "pillar-compare-"+scale)
        page.check("#light")
    page.select_option("#zoom", "1")
    assert shots() == whole
    # 60 frames at 30 fps, then the same 2 seconds again.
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
    assert abs(lap[0]-2) < .06 and lap[1] >= 59, lap
    page.click("#play")
    settle()
    page.set_viewport_size({"width": 390, "height": 844})
    page.reload()
    settle()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    capture(page, "pillar-compare-phone")
    page.close()
    print("PASS comparison page and still links, one round", round(lap[0], 3), "s with", lap[1], "frames seen")


def material_page(browser, base):
    page = open_page(browser)
    page.goto(base+"/pages/materials.html?part="+quote(column, safe=""))
    choice = page.locator("#single-variants "+version)
    choice.wait_for()
    picture = "()=>document.querySelector('#canvas').toDataURL()"
    assert choice.input_value() == "" and choice.locator("option").all_inner_texts() == ["원본", "좁은 흰 심"]
    before = page.evaluate(picture)
    choice.select_option("slim-core")
    after = page.evaluate(picture)
    assert after != before
    choice.select_option("")
    assert page.evaluate(picture) == before
    choice.select_option("slim-core")
    assert page.evaluate(picture) == after
    capture(page, "pillar-materials")
    page.click("#add")
    assert page.locator(".layer "+version).input_value() == "slim-core"
    assert "좁은 흰 심" in page.locator(".layer .pick small").inner_text()
    page.fill("#name", "기둥 버전 시험")
    page.click("#save")
    page.reload()
    page.locator(".layer "+version).wait_for()
    assert page.locator(".layer "+version).input_value() == "slim-core"
    page.locator(".layer "+version).select_option("")
    assert page.locator(".layer "+version).input_value() == ""
    page.click("#undo")
    assert page.locator(".layer "+version).input_value() == "slim-core"
    page.close()
    print("PASS material page, original again, saved bundle, undo")


def layer_editor(browser, base, target):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1&material="+quote(column, safe=""))
    page.wait_for_function("!!window.vfxEasy")
    page.click(f'#material-results button[data-id="{column}"]')
    page.wait_for_selector("#sample-variants "+version)
    assert page.input_value("#sample-variants "+version) == ""
    page.click("#sample-add")
    ready(page)
    plain = doc(page)
    assert "edition" not in plain["cues"][0]["options"] and page.input_value("#inspector "+version) == ""
    page.select_option("#inspector "+version, "slim-core")
    ready(page)
    chosen = doc(page)
    bare = json.loads(json.dumps(chosen))
    assert bare["cues"][0]["options"].pop("edition") == "slim-core" and bare == plain
    assert "좁은 흰 심" in page.inner_text("#inspector .selected-title")
    capture(page, "pillar-editor")
    page.click("#undo")
    assert doc(page) == plain
    page.select_option("#inspector "+version, "slim-core")
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert doc(page) == chosen and page.input_value("#inspector "+version) == "slim-core"
    with page.expect_download() as download:
        page.click("#save-document")
    saved = Path(target)/"pillar.guided.json"
    download.value.save_as(saved)
    sheets = {}
    for name in ["slim-core", ""]:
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
    assert any(sheets["slim-core"][n] != sheets[""].get(n) for n in sheets["slim-core"])
    assert doc(page) == plain

    fresh = open_page(browser)
    fresh.goto(base+"/pages/easy.html?layers=1")
    fresh.wait_for_function("!!window.vfxEasy")
    fresh.set_input_files("#document-file", saved)
    fresh.wait_for_function("vfxEasy.document.cues.length===1")
    assert doc(fresh) == chosen == json.loads(saved.read_text(encoding="utf-8"))
    fresh.close()
    page.close()
    print("PASS layer choice, undo, reload, file, sheet, original again")


def complete_effect(browser, base):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("!!window.vfxEasy")
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.select_option("#effect-scope", "all")
    page.fill("#effect-search", "flame pillar")
    page.click('#effect-grid [data-effect="pixelfx-fire-flame-pillar"]')
    page.click("#confirm-pick")
    page.wait_for_selector("#inspector "+version)
    plain = doc(page)
    assert plain["cues"][-1]["effect"] == "pixelfx-fire-flame-pillar" and "edition" not in plain["cues"][-1]["options"]
    page.select_option("#inspector "+version, "slim-core")
    chosen = doc(page)
    assert chosen["cues"][-1]["options"]["edition"] == "slim-core" and chosen["cues"][:-1] == plain["cues"][:-1]
    capture(page, "pillar-complete-effect")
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
