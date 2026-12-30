"""Shared by the smoke bomb and ground explosion checks: compare the versions, open still links, choose each confirmed one, save, reopen, export and go back."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote
from zipfile import ZipFile
from browser_tools import chromium, studio_server
from old_saves import OLD, open_old_bundle, open_work, versions, without_version
from second_draft_checks import playing_link, review_file

version = ".edition-control select"
errors = []


def capture(page, name):
    if folder := os.getenv("PIXEL_STUDIO_UI_REPORT"):
        Path(folder).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=Path(folder)/(name+".png"), full_page=name.endswith("full"))


def open_page(browser, width=1440, height=960):
    page = browser.new_page(viewport={"width": width, "height": height}, accept_downloads=True)
    page.set_default_timeout(15000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    return page


def doc(page):
    return page.evaluate("vfxEasy.document")


def ready(page):
    page.wait_for_function("()=>window.vfxEasy?.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)")


def paired_versions(page, url, settle, case, shots, half):
    """Two of the versions alone, larger beside each other on the same seed and frame, kept by the link."""
    pair, seed, frame = case["pair"], 9, 36
    editions = page.evaluate("()=>[...document.querySelectorAll('.versions [data-edition]')].map(b=>b.dataset.edition)")
    wanted = [editions[int(i)] for i in pair.split("-")]
    shown = "()=>[...document.querySelectorAll('.versions figure')].filter(f=>f.offsetParent).map(f=>f.querySelector('[data-edition]').dataset.edition)"
    page.goto(url+f"?seed={seed}&frame={frame}")
    settle()
    # A link from before this choice shows every version.
    assert page.evaluate(shown) == editions and page.input_value("#show") == ""
    every = shots()
    page.select_option("#show", pair)
    settle()
    assert page.evaluate(shown) == wanted and page.url.endswith(f"?seed={seed}&frame={frame}&show={pair}")
    page.reload()
    settle()
    assert page.evaluate(shown) == wanted and page.input_value("#show") == pair
    now = shots()
    for i in map(int, pair.split("-")):
        assert now[i*half:(i+1)*half] == every[i*half:(i+1)*half], i
    boxes = [page.locator(f'.versions [data-edition="{e}"] canvas').first.bounding_box() for e in wanted]
    assert boxes[0]["y"] == boxes[1]["y"] and boxes[0]["width"] == boxes[1]["width"]
    capture(page, case["name"]+"-compare-pair")
    playing_link(page, url, settle, seed, frame, "&show="+pair)
    assert page.evaluate(shown) == wanted
    page.goto(url+f"?seed={seed}&frame={frame}&show={pair}")
    settle()
    page.select_option("#show", "")
    settle()
    assert page.evaluate(shown) == editions and shots() == every and page.url.endswith(f"?seed={seed}&frame={frame}")


def compare_page(browser, base, case):
    name, seeds, frames, length = case["name"], case["seeds"], case["frames"], case["length"]
    page = open_page(browser, 1440, 1000)
    url = base+f"/tools/smoke-masses/{name}.html"
    settle = lambda: page.wait_for_selector("#match[data-count]")
    where = lambda: (page.input_value("#seed"), page.input_value("#time"))
    shots = lambda: page.evaluate("()=>[...document.querySelectorAll('.versions canvas')].map(c=>c.toDataURL())")
    width = lambda: page.locator("canvas").first.bounding_box()["width"]
    half, count = len(case["parts"])*2+2, 1+len(case["editions"])+len(case.get("drafts", []))
    steps = ("count", "second", "third", "fourth")[:count-1]
    page.goto(url)
    settle()
    assert [page.input_value(s) for s in ("#seed", "#time", "#zoom", "#speed")] == [str(seeds[0]), str(frames[2]), "1", "1"]
    # The original, the confirmed version and the second drawing under review, each as whole effect and as
    # each layer on two backgrounds, then the first version with one change less.
    assert page.is_checked("#light") and page.locator(".versions canvas").count() == half*count and page.locator("canvas").count() == half*count+5
    # Only a drawing under review has a file here.
    assert page.evaluate("()=>[...document.querySelectorAll('[data-review]')].map(b=>b.dataset.review).sort()") == sorted(e for e, _ in case.get("drafts", []))
    assert width() == case["width"]
    for seed in seeds:
        page.click(f'#presets button[value="{seed}"]')
        for frame in frames:
            page.click(f'#frames button[value="{frame}"]')
            changed, lit = [int(page.get_attribute("#match", "data-"+k)) for k in steps], shots()
            # At the first moment some seeds have no smoke yet, or hardly any behind the flash.
            early = frame == frames[0]
            assert changed[0] > 0 or early, (seed, frame)
            differ = lambda now: early and changed[0] < 200 or now[0] != now[half] and now[1] != now[half+1]
            assert differ(lit), (seed, frame, changed)
            # The third explosion leaves the burst alone until frame 10.
            assert all(changed[1:3]) or early, (seed, frame, changed)
            assert len(changed) < 3 or changed[2] == 0 or frame >= 10, (seed, frame, changed)
            # The fourth changes the third only while there is dust under the column.
            assert len(changed) < 4 or (changed[3] > 0) == (24 < frame < 50) or 20 < frame < 60, (seed, frame, changed)
            page.uncheck("#light")
            plain = shots()
            assert differ(plain), (seed, frame, changed)
            # The smoke gives no light of its own, and gets none.
            assert all(lit[n+2:n+half] == plain[n+2:n+half] for n in range(0, half*count, half))
            assert [int(page.get_attribute("#match", "data-"+k)) for k in steps] == changed
            page.check("#light")
    # Before the smoke comes, and after it is gone, all versions are the same.
    for frame in [0, length-1]:
        page.click(f'#frames button[value="{frame}"]')
        assert {page.get_attribute("#match", "data-"+k) for k in steps} == {"0"}
        now = shots()
        assert all(now[n:n+half] == now[:half] for n in range(0, half*count, half))
    page.click(f'#presets button[value="{seeds[0]}"]')
    page.click(f'#frames button[value="{frames[-1]}"]')
    # The first two pictures of the last row are the two versions themselves.
    pictures = page.evaluate("()=>[...document.querySelectorAll('#causes canvas')].map(c=>c.toDataURL())")
    assert pictures[0] == shots()[1] and pictures[1] == shots()[half+1] and len(set(pictures)) == 5
    torn = page.evaluate("()=>[...document.querySelectorAll('[data-cause]')].map(o=>Number(o.dataset.torn))")
    assert torn[1] > torn[0]*1.5 and torn[1] > torn[4], torn
    # Links to one still, also without light and closer up.
    for frame in frames:
        for extra in ["", "&light=0", "&zoom=2", "&light=0&zoom=4"]:
            page.goto(url+f"?seed={seeds[1]}&frame={frame}{extra}")
            settle()
            before = shots()
            page.reload()
            settle()
            assert where() == (str(seeds[1]), str(frame)) and page.url.endswith(f"?seed={seeds[1]}&frame={frame}{extra}")
            assert page.is_checked("#light") == ("light" not in extra) and shots() == before
            assert page.input_value("#zoom") == (extra[-1] if "zoom" in extra else "1")
            wide = case["close"] if "zoom=4" in extra else case["width"]*2 if "zoom" in extra else case["width"]
            assert width() == wide, (extra, width(), wide)
    page.goto(url)
    settle()
    page.click('#presets button[value="53"]')
    page.focus("#time")
    page.keyboard.press("ArrowRight")
    page.reload()
    settle()
    assert where() == ("53", str(frames[2]+1))
    capture(page, name+"-compare-full")
    whole = shots()
    for scale in ["2", "4"]:
        page.select_option("#zoom", scale)
        assert (shots() == whole) == (scale == "2")
        capture(page, name+"-compare-"+scale)
    page.select_option("#zoom", "1")
    assert shots() == whole
    if case.get("pair"):
        paired_versions(page, url, settle, case, shots, half)
        page.goto(url+f"?seed=53&frame={frames[2]+1}")
        settle()
        assert shots() == whole
    # One whole round at 30 fps, after every frame has been drawn once.
    page.click("#play")
    page.wait_for_function("document.querySelector('#play').textContent==='Ⅱ 일시 정지'", timeout=60000)
    lap = page.evaluate("""()=>new Promise(done=>{
      const time=document.querySelector('#time'),starts=[],seen=new Set();
      let last=time.valueAsNumber;
      const watch=now=>{
        const n=time.valueAsNumber;
        if(starts.length===1)seen.add(n);
        if(n<last)starts.push(now);
        last=n;
        starts.length>1?done([(starts[1]-starts[0])/1000,seen.size]):requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    })""")
    assert abs(lap[0]-length/30) < .1 and lap[1] >= length-4, lap
    page.click("#play")
    settle()
    playing_link(page, url, settle, seeds[1], frames[1])
    page.goto(url+f"?seed={seeds[1]}&frame={frames[3]}")
    settle()
    page.set_viewport_size({"width": 390, "height": 844})
    for scale in ["1", "2"]:
        page.select_option("#zoom", scale)
        page.reload()
        settle()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        capture(page, name+"-compare-phone"+scale)
    page.close()
    print("PASS", name, "comparison page and still links, one round", round(lap[0], 3), "s with", lap[1], "frames seen")


def starts(case, whole, edition):
    """A new layer or a new complete effect has a confirmed version, and the one that is recorded for it where the case says its `defaults`: of the layer, then of the whole."""
    assert edition and edition == case.get("defaults", (edition, edition))[whole], (case["name"], whole, edition)


def material_page(browser, base, case):
    """A material starts with a confirmed version. The original is in no list: only a bundle that was saved without a version has it, until one is chosen."""
    listed = [label for _, label in case["editions"]]
    for part in case["parts"]:
        page = open_page(browser)
        page.goto(base+"/pages/materials.html?part="+quote(part, safe=""))
        choice = page.locator("#single-variants "+version)
        choice.wait_for()
        picture = "()=>document.querySelector('#canvas').toDataURL()"
        starts(case, False, choice.input_value())
        assert versions(choice) == listed
        choice.select_option(case["edition"])
        after = page.evaluate(picture)
        capture(page, case["name"]+"-materials-"+part.split("#")[1]+"-"+case["edition"])
        page.click("#add")
        row = page.locator(".layer "+version)
        assert row.input_value() == case["edition"] and versions(row) == listed
        assert case["label"] in page.locator(".layer .pick small").inner_text()
        page.fill("#name", "연기 버전 시험")
        page.click("#save")
        page.reload()
        row.wait_for()
        assert row.input_value() == case["edition"]
        # A bundle from before there were versions, in the place of this one, and one of its layers alone.
        open_old_bundle(page, part)
        alone, before = page.locator(".layer .pick"), page.evaluate(picture)
        assert choice.input_value() == "" and versions(choice) == versions(row) == [OLD, *listed] and before != after, part
        # A choice shows the whole bundle again. The layer alone is one press away.
        choice.select_option(case["edition"])
        assert row.input_value() == case["edition"]
        alone.click()
        assert page.evaluate(picture) == after and versions(choice) == versions(row) == listed, part
        page.click("#undo")
        alone.click()
        assert page.evaluate(picture) == before and versions(choice) == versions(row) == [OLD, *listed], part
        # The row of the bundle has the same list.
        row.select_option(case["edition"])
        assert versions(row) == listed and row.input_value() == case["edition"]
        page.click("#undo")
        assert versions(row) == [OLD, *listed] and row.input_value() == ""
        page.evaluate("localStorage.clear()")
        page.close()
    print("PASS", case["edition"], "material page, saved bundle, a bundle from before with the original, undo")


def layer_editor(browser, base, case, target):
    """The same as a layer of the editor, with the work that was saved without a version for the original."""
    listed = [label for _, label in case["editions"]]
    for part in case["parts"]:
        key = part.split("#")[1]
        page = open_page(browser)
        page.goto(base+"/pages/easy.html?layers=1&material="+quote(part, safe=""))
        page.wait_for_function("!!window.vfxEasy")
        page.click(f'#material-results button[data-id="{part}"]')
        page.wait_for_selector("#sample-variants "+version)
        sample, choice = page.locator("#sample-variants "+version), page.locator("#inspector "+version)
        first = sample.input_value()
        starts(case, False, first)
        assert versions(sample) == listed
        page.click("#sample-add")
        ready(page)
        new = doc(page)
        assert new["cues"][0]["options"]["edition"] == choice.input_value() == first and versions(choice) == listed
        plain = without_version(new)
        open_work(page, plain)
        ready(page)
        assert choice.input_value() == "" and versions(choice) == [OLD, *listed]
        page.select_option("#inspector "+version, case["edition"])
        ready(page)
        chosen = doc(page)
        bare = json.loads(json.dumps(chosen))
        assert bare["cues"][0]["options"].pop("edition") == case["edition"] and bare == plain and versions(choice) == listed
        assert case["label"] in page.inner_text("#inspector .selected-title")
        capture(page, case["name"]+"-editor-"+key+"-"+case["edition"])
        page.click("#undo")
        assert doc(page) == plain and versions(choice) == [OLD, *listed]
        page.select_option("#inspector "+version, case["edition"])
        page.wait_for_timeout(900)
        page.reload()
        ready(page)
        assert doc(page) == chosen and page.input_value("#inspector "+version) == case["edition"]
        with page.expect_download() as download:
            page.click("#save-document")
        saved = Path(target)/(key+case["edition"]+".guided.json")
        download.value.save_as(saved)
        sheets = {}
        for name in [case["edition"], ""]:
            if not name:
                open_work(page, plain)
            ready(page)
            assert choice.input_value() == name
            if not page.is_visible("#export-selected-particle"):
                page.click("#layer-export")
            with page.expect_download(timeout=60000) as download:
                page.click("#export-selected-particle")
            path = Path(target)/("sheet"+key+name+".zip")
            download.value.save_as(path)
            with ZipFile(path) as archive:
                sheets[name] = {n: archive.read(n) for n in archive.namelist() if n.endswith(".png")}
                assert sheets[name]
        assert any(sheets[case["edition"]][n] != sheets[""].get(n) for n in sheets[case["edition"]])
        assert doc(page) == plain

        fresh = open_page(browser)
        fresh.goto(base+"/pages/easy.html?layers=1")
        fresh.wait_for_function("!!window.vfxEasy")
        fresh.set_input_files("#document-file", saved)
        fresh.wait_for_function("vfxEasy.document.cues.length===1")
        assert doc(fresh) == chosen == json.loads(saved.read_text(encoding="utf-8"))
        fresh.close()
        page.evaluate("localStorage.clear()")
        page.close()
    print("PASS", case["edition"], "layer choice in an old save, undo, reload, file, sheet, and the sheet of the original")


def complete_effect(browser, base, case):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("!!window.vfxEasy")
    page.get_by_role("button", name="맞았을 때 효과 추가").click()
    page.select_option("#effect-scope", "all")
    page.fill("#effect-search", case["search"])
    page.click(f'#effect-grid [data-effect="{case["effect"]}"]')
    page.click("#confirm-pick")
    page.wait_for_selector("#inspector "+version)
    new, choice = doc(page), page.locator("#inspector "+version)
    added, listed = new["cues"][-1], versions(choice)
    starts(case, True, choice.input_value())
    assert added["effect"] == case["effect"] and added["options"]["edition"] == choice.input_value() and case["label"] in listed and OLD not in listed
    # The original: this work, saved before the effect had versions.
    plain = without_version(new, len(new["cues"])-1)
    open_work(page, plain, added["id"])
    assert choice.input_value() == "" and versions(choice) == [OLD, *listed]
    page.select_option("#inspector "+version, case["edition"])
    chosen = doc(page)
    assert chosen["cues"][-1]["options"]["edition"] == case["edition"] and chosen["cues"][:-1] == plain["cues"][:-1]
    capture(page, case["name"]+"-complete-effect-"+case["edition"])
    page.click("#undo")
    assert doc(page) == plain and choice.input_value() == "" and versions(choice) == [OLD, *listed]
    page.select_option("#inspector "+version, case["edition"])
    page.wait_for_timeout(900)
    page.reload()
    page.wait_for_function("!!window.vfxEasy")
    assert doc(page) == chosen
    page.close()
    print("PASS", case["edition"], "complete effect, choice in an old save, undo and reload")


def run(case):
    with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
        compare_page(browser, base, case)
        for edition, label in case["editions"]:
            chosen = dict(case, edition=edition, label=label)
            material_page(browser, base, chosen)
            layer_editor(browser, base, chosen, target)
            complete_effect(browser, base, chosen)
            for extra in case.get("also", []):
                extra(browser, base, chosen, target)
        for draft, title in case.get("drafts", []):
            edition, label = case["editions"][0]
            review_file(browser, base, target, dict(case, edition=edition, label=label, draft=draft, title=title,
                                                    page=f"/tools/smoke-masses/{case['name']}.html", wait="#match[data-count]",
                                                    frames=case["frames"][2:5], open_page=open_page, doc=doc, ready=ready, capture=capture))
        assert not errors, errors
