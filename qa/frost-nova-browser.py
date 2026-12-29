"""Frost nova: compare both versions, open still links, choose one, save, reopen, export and go back."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote
from zipfile import ZipFile
from browser_tools import chromium, studio_server

flake = "ice/frost-nova#snowflake"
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
    page = open_page(browser, 1280, 1000)
    url = base+"/tools/frost-nova/index.html"
    settle = lambda: page.wait_for_selector("#match[data-count]")
    where = lambda: (page.input_value("#seed"), page.input_value("#time"))
    shots = lambda: page.evaluate("()=>[...document.querySelectorAll('canvas')].map(c=>c.toDataURL())")
    page.goto(url)
    settle()
    assert [page.input_value(s) for s in ("#seed", "#zoom", "#speed")] == ["4", "1", "1"] and page.is_checked("#light")
    assert page.locator("canvas").count() == 8 and page.locator("canvas").first.bounding_box()["width"] == 288
    for seed in [4, 17, 1234]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in [3, 6, 9, 10, 11, 12, 13, 15]:
            page.click(f'#frames button[value="{frame}"]')
            same, count = frame > 12, int(page.get_attribute("#match", "data-count"))
            images = shots()
            # Four pictures of the original, then the same four of the new version.
            assert all((a == b) == same for a, b in zip(images[:4], images[4:])), (seed, frame)
            assert (count == 0) == same, (seed, frame, count)
            # Only the light differs, and the count says so either way.
            page.uncheck("#light")
            images = shots()
            assert images[:4] == images[4:] and int(page.get_attribute("#match", "data-count")) == count
            page.check("#light")
    for frame in [3, 6, 9, 10, 11, 12, 13]:
        page.goto(url+f"?seed=4&frame={frame}")
        settle()
        page.reload()
        settle()
        assert where() == ("4", str(frame)) and page.url.endswith(f"?seed=4&frame={frame}")
    page.click('#presets button[value="53"]')
    page.focus("#time")
    page.keyboard.press("ArrowLeft")
    page.reload()
    settle()
    assert where() == ("53", "12")
    plain = shots()
    for scale in ["2", "4"]:
        page.select_option("#zoom", scale)
        assert page.locator("canvas").first.bounding_box()["width"] == 288 and shots() != plain
    capture(page, "frost-compare")
    page.select_option("#zoom", "1")
    assert shots() == plain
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
    settle()
    page.set_viewport_size({"width": 390, "height": 844})
    page.reload()
    settle()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    capture(page, "frost-compare-phone")
    page.close()
    print("PASS comparison page and still links, one round", round(lap[0], 3), "s with", lap[1], "frames seen")


def material_page(browser, base):
    page = open_page(browser)
    page.goto(base+"/pages/materials.html?part="+quote(flake, safe=""))
    choice = page.locator("#single-variants "+version)
    choice.wait_for()
    picture = "()=>document.querySelector('#canvas').toDataURL()"
    assert choice.input_value() == "" and choice.locator("option").all_inner_texts() == ["원본", "좁은 발광"]
    before = page.evaluate(picture)
    choice.select_option("narrow-glow")
    after = page.evaluate(picture)
    assert after != before
    choice.select_option("")
    assert page.evaluate(picture) == before
    choice.select_option("narrow-glow")
    assert page.evaluate(picture) == after
    capture(page, "frost-materials")
    page.click("#add")
    assert page.locator(".layer "+version).input_value() == "narrow-glow"
    assert "좁은 발광" in page.locator(".layer .pick small").inner_text()
    page.fill("#name", "서리 버전 시험")
    page.click("#save")
    page.reload()
    page.locator(".layer "+version).wait_for()
    assert page.locator(".layer "+version).input_value() == "narrow-glow"
    page.locator(".layer "+version).select_option("")
    assert page.locator(".layer "+version).input_value() == ""
    page.click("#undo")
    assert page.locator(".layer "+version).input_value() == "narrow-glow"
    page.close()
    print("PASS material page, original again, saved bundle, undo")


def layer_editor(browser, base, target):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1&material="+quote(flake, safe=""))
    page.wait_for_function("!!window.vfxEasy")
    page.click(f'#material-results button[data-id="{flake}"]')
    page.wait_for_selector("#sample-variants "+version)
    assert page.input_value("#sample-variants "+version) == ""
    page.click("#sample-add")
    ready(page)
    plain = doc(page)
    assert "edition" not in plain["cues"][0]["options"] and page.input_value("#inspector "+version) == ""
    page.select_option("#inspector "+version, "narrow-glow")
    ready(page)
    chosen = doc(page)
    bare = json.loads(json.dumps(chosen))
    assert bare["cues"][0]["options"].pop("edition") == "narrow-glow" and bare == plain
    assert "좁은 발광" in page.inner_text("#inspector .selected-title")
    capture(page, "frost-editor")
    page.click("#undo")
    assert doc(page) == plain
    page.select_option("#inspector "+version, "narrow-glow")
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert doc(page) == chosen and page.input_value("#inspector "+version) == "narrow-glow"
    with page.expect_download() as download:
        page.click("#save-document")
    saved = Path(target)/"frost.guided.json"
    download.value.save_as(saved)
    sheets = {}
    for name in ["narrow-glow", ""]:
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
    assert any(sheets["narrow-glow"][n] != sheets[""].get(n) for n in sheets["narrow-glow"])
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
    page.fill("#effect-search", "frost nova")
    page.click('#effect-grid [data-effect="pixelfx-ice-frost-nova"]')
    page.click("#confirm-pick")
    page.wait_for_selector("#inspector "+version)
    plain = doc(page)
    assert plain["cues"][-1]["effect"] == "pixelfx-ice-frost-nova" and "edition" not in plain["cues"][-1]["options"]
    page.select_option("#inspector "+version, "narrow-glow")
    chosen = doc(page)
    assert chosen["cues"][-1]["options"]["edition"] == "narrow-glow" and chosen["cues"][:-1] == plain["cues"][:-1]
    capture(page, "frost-complete-effect")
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
