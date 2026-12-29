"""Flamethrower: compare both versions, open still links, choose one, save, reopen, export and go back."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote
from zipfile import ZipFile
from browser_tools import chromium, studio_server

tongue = "fire/flamethrower#flame-tongue"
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
    page = open_page(browser, 1060, 1000)
    url = base+"/tools/flamethrower/index.html"
    settle = lambda: page.wait_for_selector("#match[data-count]")
    where = lambda: (page.input_value("#seed"), page.input_value("#time"))
    shots = lambda: page.evaluate("()=>[...document.querySelectorAll('.versions canvas')].map(c=>c.toDataURL())")
    causes = lambda: page.evaluate("()=>Object.fromEntries([...document.querySelectorAll('[data-cause]')].map(o=>[o.dataset.cause,Number(o.dataset.clear)]))")
    width = lambda: page.locator("canvas").first.bounding_box()["width"]
    frames = [12, 18, 21, 24, 27, 34, 47, 0]
    page.goto(url)
    settle()
    assert [page.input_value(s) for s in ("#seed", "#time", "#zoom", "#speed")] == ["3", "12", "1", "1"]
    # Both versions as whole effect and tongues only on two backgrounds, then five causes.
    assert page.is_checked("#light") and page.locator(".versions canvas").count() == 8 and page.locator("canvas").count() == 13
    assert width() == 184
    for seed in [3, 17, 1234]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in frames:
            page.click(f'#frames button[value="{frame}"]')
            count, lit = int(page.get_attribute("#match", "data-count")), shots()
            assert count > 0 and all(a != b for a, b in zip(lit[:4], lit[4:])), (seed, frame)
            page.uncheck("#light")
            plain = shots()
            assert all(a != b for a, b in zip(plain[:4], plain[4:])), (seed, frame)
            # The tongues give no light of their own.
            assert [a == b for a, b in zip(lit, plain)] == [False, False, True, True]*2
            assert int(page.get_attribute("#match", "data-count")) == count
            page.check("#light")
    # The pictures of the causes start and end with the two versions themselves.
    pictures = page.evaluate("""()=>[...document.querySelectorAll('#causes canvas')].map(c=>c.toDataURL())""")
    assert pictures[0] == shots()[1] and pictures[4] == shots()[5] and len(set(pictures)) == 5
    page.click('#presets button[value="3"]')
    page.click('#frames button[value="34"]')
    found = causes()
    assert found["colour"] > found["whole"] and found["wholevaried-tongues"] > found["shape"], found
    # Links to one still, also without light and closer up.
    for frame in [12, 18, 21, 24, 27, 34]:
        for extra in ["", "&light=0", "&zoom=2", "&light=0&zoom=4"]:
            page.goto(url+f"?seed=3&frame={frame}{extra}")
            settle()
            before = shots()
            page.reload()
            settle()
            assert where() == ("3", str(frame)) and page.url.endswith(f"?seed=3&frame={frame}{extra}")
            assert page.is_checked("#light") == ("light" not in extra) and shots() == before
            assert page.input_value("#zoom") == (extra[-1] if "zoom" in extra else "1")
            assert width() == (464 if "zoom=4" in extra else 368 if "zoom" in extra else 184)
    page.goto(url)
    settle()
    page.click('#presets button[value="53"]')
    page.focus("#time")
    page.keyboard.press("ArrowRight")
    page.reload()
    settle()
    assert where() == ("53", "13")
    capture(page, "jet-compare")
    whole = shots()
    for scale in ["2", "4"]:
        page.select_option("#zoom", scale)
        assert (shots() == whole) == (scale == "2")
        capture(page, "jet-compare-"+scale)
    page.select_option("#zoom", "1")
    assert shots() == whole
    # 48 frames at 30 fps, then the same 1.6 seconds again.
    lap = page.evaluate("""()=>new Promise(done=>{
      const time=document.querySelector('#time'),starts=[],seen=new Set();
      let last=0;
      document.querySelector('#play').click();
      const watch=now=>{
        const n=time.valueAsNumber;
        if(starts.length===1)seen.add(n);
        if(n<last)starts.push(now);
        last=n;
        starts.length>3?done([(starts[3]-starts[0])/3000,seen.size]):requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    })""")
    assert abs(lap[0]-1.6) < .05 and lap[1] >= 47, lap
    page.click("#play")
    settle()
    page.set_viewport_size({"width": 390, "height": 844})
    for scale in ["1", "2"]:
        page.select_option("#zoom", scale)
        page.reload()
        settle()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        capture(page, "jet-compare-phone"+scale)
    page.close()
    print("PASS comparison page and still links, one round", round(lap[0], 3), "s with", lap[1], "frames seen")


def material_page(browser, base):
    page = open_page(browser)
    page.goto(base+"/pages/materials.html?part="+quote(tongue, safe=""))
    choice = page.locator("#single-variants "+version)
    choice.wait_for()
    picture = "()=>document.querySelector('#canvas').toDataURL()"
    assert choice.input_value() == "" and choice.locator("option").all_inner_texts() == ["원본", "크고 작은 불끝"]
    before = page.evaluate(picture)
    choice.select_option("varied-tongues")
    after = page.evaluate(picture)
    assert after != before
    choice.select_option("")
    assert page.evaluate(picture) == before
    choice.select_option("varied-tongues")
    assert page.evaluate(picture) == after
    capture(page, "jet-materials")
    page.click("#add")
    assert page.locator(".layer "+version).input_value() == "varied-tongues"
    assert "크고 작은 불끝" in page.locator(".layer .pick small").inner_text()
    page.fill("#name", "불끝 버전 시험")
    page.click("#save")
    page.reload()
    page.locator(".layer "+version).wait_for()
    assert page.locator(".layer "+version).input_value() == "varied-tongues"
    page.locator(".layer "+version).select_option("")
    assert page.locator(".layer "+version).input_value() == ""
    page.click("#undo")
    assert page.locator(".layer "+version).input_value() == "varied-tongues"
    page.close()
    print("PASS material page, original again, saved bundle, undo")


def layer_editor(browser, base, target):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1&material="+quote(tongue, safe=""))
    page.wait_for_function("!!window.vfxEasy")
    page.click(f'#material-results button[data-id="{tongue}"]')
    page.wait_for_selector("#sample-variants "+version)
    assert page.input_value("#sample-variants "+version) == ""
    page.click("#sample-add")
    ready(page)
    plain = doc(page)
    assert "edition" not in plain["cues"][0]["options"] and page.input_value("#inspector "+version) == ""
    page.select_option("#inspector "+version, "varied-tongues")
    ready(page)
    chosen = doc(page)
    bare = json.loads(json.dumps(chosen))
    assert bare["cues"][0]["options"].pop("edition") == "varied-tongues" and bare == plain
    assert "크고 작은 불끝" in page.inner_text("#inspector .selected-title")
    capture(page, "jet-editor")
    page.click("#undo")
    assert doc(page) == plain
    page.select_option("#inspector "+version, "varied-tongues")
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert doc(page) == chosen and page.input_value("#inspector "+version) == "varied-tongues"
    with page.expect_download() as download:
        page.click("#save-document")
    saved = Path(target)/"jet.guided.json"
    download.value.save_as(saved)
    sheets = {}
    for name in ["varied-tongues", ""]:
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
    assert any(sheets["varied-tongues"][n] != sheets[""].get(n) for n in sheets["varied-tongues"])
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
    page.fill("#effect-search", "flamethrower")
    page.click('#effect-grid [data-effect="pixelfx-fire-flamethrower"]')
    page.click("#confirm-pick")
    page.wait_for_selector("#inspector "+version)
    plain = doc(page)
    assert plain["cues"][-1]["effect"] == "pixelfx-fire-flamethrower" and "edition" not in plain["cues"][-1]["options"]
    page.select_option("#inspector "+version, "varied-tongues")
    chosen = doc(page)
    assert chosen["cues"][-1]["options"]["edition"] == "varied-tongues" and chosen["cues"][:-1] == plain["cues"][:-1]
    capture(page, "jet-complete-effect")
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
