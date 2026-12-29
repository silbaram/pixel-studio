"""Billow versions: compare, still links, choose each, undo, save, personal material, sheet and going back."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from browser_tools import chromium, studio_server
from second_draft_checks import playing_link

shape = '#inspector [aria-label="재료 모양"]'
version = "#inspector .edition-control select"
versions = [("mixed-sizes", "크고 작은 말림"), ("mixed-sizes-2", "크고 작은 말림 2차")]
# What a new layer starts with since the basic materials were redrawn.
first = "a-form"
errors = []


def capture(page, title):
    if folder := os.getenv("PIXEL_STUDIO_UI_REPORT"):
        Path(folder).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=Path(folder)/(title+".png"))


def open_page(browser, width=1440, height=960):
    page = browser.new_page(viewport={"width": width, "height": height}, accept_downloads=True)
    page.set_default_timeout(20000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    return page


def doc(page):
    return page.evaluate("vfxEasy.document")


def options(page):
    return doc(page)["cues"][-1]["options"]


def ready(page):
    page.wait_for_function("()=>window.vfxEasy?.stats?.regions.some(r=>r.id===vfxEasy.selectedId&&!r.empty)")


def compare_page(browser, base):
    page = open_page(browser, 1440, 960)
    url = base+"/tools/billow/index.html"
    settle = lambda: page.wait_for_selector("#match[data-loose]")
    shots = lambda: page.evaluate("()=>[...document.querySelectorAll('canvas')].map(c=>c.toDataURL())")
    loose = lambda: [int(n) for n in page.get_attribute("#match", "data-loose").split(",")]
    controls = ("#seed", "#time", "#setting", "#zoom")
    page.goto(url)
    settle()
    assert [page.input_value(s) for s in (*controls, "#speed")] == ["5", "16", "default", "1", "1"]
    assert not page.is_checked("#gray") and page.locator("canvas").count() == 6
    assert page.locator("canvas").first.bounding_box()["width"] == 256
    for seed in [5, 9, 53]:
        page.click(f'#presets button[value="{seed}"]')
        for frame in [4, 11, 16, 22, 28, 36]:
            page.click(f'#frames button[value="{frame}"]')
            images = shots()
            # Original dark and bright, then both confirmed versions on the same two.
            assert len(set(images)) == 6, (seed, frame)
            if 11 <= frame <= 22:
                before, after, second = loose()
                assert after == second == 0 and (before > 0 or seed != 5), (seed, frame, before)
    # Empty before the first and after the last drawing.
    page.fill("#time", "0")
    images = shots()
    assert images[:2] == images[2:4] == images[4:]
    for query in ["seed=5&frame=4", "seed=5&frame=11", "seed=5&frame=16", "seed=5&frame=22", "seed=5&frame=28", "seed=5&frame=36",
                  "seed=1234&frame=20&set=column&zoom=2&gray=1"]:
        page.goto(url+"?"+query)
        settle()
        first = shots()
        page.reload()
        settle()
        wanted = {"set": "default", "zoom": "1"} | dict(p.split("=") for p in query.split("&"))
        assert [page.input_value(s) for s in controls] == [wanted[k] for k in ("seed", "frame", "set", "zoom")]
        assert page.is_checked("#gray") == ("gray" in wanted) and page.url.endswith("?"+query) and shots() == first
    assert page.evaluate("""()=>{const c=document.querySelector('canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      for(let i=0;i<d.length;i+=4)if(d[i]!==d[i+1]||d[i]!==d[i+2])return false;return true}""")
    # This smoke gives light only when its glow is turned on, and then all three do.
    for query, lit in [("seed=5&frame=16", False), ("seed=5&frame=16&set=glow", True)]:
        page.goto(url+"?"+query)
        settle()
        first = shots()
        page.uncheck("#light")
        assert page.url.endswith(query+"&light=0")
        assert [a != b for a, b in zip(first, shots())] == [lit]*6
        page.reload()
        settle()
        assert not page.is_checked("#light") and [a != b for a, b in zip(first, shots())] == [lit]*6
    page.goto(url+"?seed=5&frame=16")
    settle()
    capture(page, "billow-compare")
    # Out of range or broken links open the start instead of an empty page.
    page.goto(url+"?seed=x&frame=999&set=none")
    settle()
    assert [page.input_value(s) for s in controls] == ["5", "40", "default", "1"]
    # 41 frames and a pause of 14 at 30 fps.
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
    assert abs(lap[0]-55/30) < .06 and lap[1] >= 39, lap
    page.click("#play")
    settle()
    playing_link(page, url, settle, 17, 4)
    page.goto(url+"?seed=5&frame=16")
    settle()
    page.set_viewport_size({"width": 390, "height": 844})
    page.reload()
    settle()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    capture(page, "billow-compare-phone")
    page.close()
    print("PASS comparison page and still links, one round", round(lap[0], 3), "s with", lap[1], "frames seen")


def layer_editor(browser, base, target, name, label):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html?layers=1")
    page.wait_for_function("!!window.vfxEasy")
    page.click('[data-add-material="smoke"]')
    ready(page)
    plain = doc(page)
    assert options(page)["edition"] == first == page.input_value(version)
    assert page.locator(version+" option").all_inner_texts() == ["다시 그린 그림 (기본)", *(title for _, title in versions)]
    page.select_option(version, name)
    ready(page)
    chosen = doc(page)
    bare = json.loads(json.dumps(chosen))
    assert bare["cues"][0]["options"]["edition"] == name
    bare["cues"][0]["options"]["edition"] = first
    assert bare == plain
    assert label in page.inner_text("#inspector .selected-title")
    page.locator("#seek").evaluate("(el)=>{el.value=.6;el.dispatchEvent(new Event('input'))}")
    page.wait_for_timeout(200)
    page.locator(version).scroll_into_view_if_needed()
    # The control has the whole row, so its name can be read.
    assert page.locator(version).bounding_box()["width"] > 200
    capture(page, "billow-editor-"+name)
    page.click("#undo")
    assert doc(page) == plain and page.input_value(version) == first
    page.select_option(version, name)
    page.select_option(version, first)
    assert doc(page) == plain
    # Another shape does not have this version. It and coming back start from the redrawn picture.
    page.select_option(version, name)
    for other in ["서리 안개", "마력 소용돌이", "지면 연막"]:
        page.select_option(shape, other)
        ready(page)
        assert options(page)["edition"] == first and page.locator(version+" option").count() == 1, other
        page.select_option(shape, "뭉게연기")
        assert doc(page) == plain and page.input_value(version) == first
        page.select_option(version, name)
    # A built-in sample has its own drawing. Undo brings the choice back.
    page.click('[data-material-preset="0"]')
    assert options(page)["edition"] == first and options(page)["count"] == 15
    page.click("#undo")
    assert doc(page) == chosen
    page.fill('#inspector [data-option-key="count"]', "14")
    ready(page)
    adjusted = doc(page)
    assert options(page)["edition"] == name and options(page)["count"] == 14
    page.wait_for_timeout(900)
    page.reload()
    ready(page)
    assert doc(page) == adjusted and page.input_value(version) == name
    with page.expect_download() as download:
        page.click("#save-document")
    saved = Path(target)/(name+".guided.json")
    download.value.save_as(saved)

    # This version, the one a new layer has and a file from before any version existed.
    sheets = {}
    for age, value in [("new", name), ("old", first)]:
        page.select_option(version, value)
        ready(page)
        if not page.is_visible("#export-selected-particle"):
            page.click("#layer-export")
        with page.expect_download(timeout=60000) as download:
            page.click("#export-selected-particle")
        path = Path(target)/(name+age+".zip")
        download.value.save_as(path)
        with ZipFile(path) as archive:
            sheets[age] = {n: archive.read(n) for n in archive.namelist() if n.endswith(".png")}
        assert sheets[age]
    assert any(sheets["new"][n] != sheets["old"].get(n) for n in sheets["new"])
    page.select_option(version, name)

    page.click("#save-my-material")
    page.fill("#preset-name", "뭉게연기 버전 시험")
    assert label in page.inner_text("#preset-settings")
    page.click("#preset-submit")
    page.select_option(version, first)
    ready(page)
    page.click('#personal-presets [data-personal-preset="뭉게연기 버전 시험"]')
    ready(page)
    assert options(page)["edition"] == name and page.input_value(version) == name
    page.click("#open-my-materials")
    page.click("#material-results [data-preset-name]")
    assert label in page.inner_text("#preset-settings")
    page.click("#preset-submit")
    page.wait_for_function("vfxEasy.document.cues.length===2")
    ready(page)
    assert options(page)["edition"] == name

    fresh = open_page(browser)
    fresh.goto(base+"/pages/easy.html?layers=1")
    fresh.wait_for_function("!!window.vfxEasy")
    fresh.set_input_files("#document-file", saved)
    fresh.wait_for_function("vfxEasy.document.cues.length===1")
    assert doc(fresh) == adjusted == json.loads(saved.read_text(encoding="utf-8"))
    before = json.loads((Path(__file__).parent.parent/"tests/fixtures/billow-original.json").read_text(encoding="utf-8"))["document"]["saved"]
    stored = Path(target)/"stored.guided.json"
    stored.write_text(json.dumps(before, ensure_ascii=False), encoding="utf-8")
    fresh.set_input_files("#document-file", stored)
    fresh.wait_for_function("vfxEasy.document.cues.length===3")
    assert doc(fresh) == before
    # A layer from before keeps its picture, which is named and not offered to the others.
    old = [cue["id"] for cue in before["cues"] if "edition" not in cue["options"]]
    assert old
    fresh.locator(f'[data-cue-id="{old[0]}"]').first.click()
    assert fresh.input_value(version) == "" and fresh.locator(version+" option").first.inner_text() == "이전 저장본의 그림"
    fresh.close()
    page.close()
    print("PASS", name, "choice, undo, shapes, sample, reload, file, sheet, personal material, original again")


def skill_editor(browser, base, name):
    page = open_page(browser)
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("!!window.vfxEasy")
    page.click("#open-materials")
    page.select_option("#material-mode", "add")
    page.click("#material-toggle")
    page.check('[data-material="smoke"] .material-pick input')
    page.click("#material-apply")
    page.wait_for_selector(version)
    plain = doc(page)
    assert plain["cues"][-1]["effect"] == "part-smoke" and options(page)["edition"] == first
    page.select_option(version, name)
    chosen = doc(page)
    assert options(page)["edition"] == name and chosen["cues"][:-1] == plain["cues"][:-1]
    capture(page, "billow-skill-"+name)
    page.wait_for_timeout(900)
    page.reload()
    page.wait_for_function("!!window.vfxEasy")
    assert doc(page) == chosen
    page.close()
    print("PASS", name, "skill layer choice and reload")


with studio_server(isolated=True) as base, chromium() as browser, TemporaryDirectory() as target:
    compare_page(browser, base)
    for name, label in versions:
        layer_editor(browser, base, target, name, label)
        skill_editor(browser, base, name)
    assert not errors, errors
