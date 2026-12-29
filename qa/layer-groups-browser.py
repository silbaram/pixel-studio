"""Frames, instant groups and the bar of a group on the timeline of VFX 제작, with mouse and keyboard in an empty profile."""
import json
import tempfile
import zipfile
from pathlib import Path
from browser_tools import chromium, studio_server

KEY = "pixel-vfx-studio.layers.v1"
SETTLED = "()=>{if(!window.vfxEasy)return false;if(vfxEasy.playing)document.querySelector('#play').click();return vfxEasy.settled;}"

with studio_server(isolated=True) as base, chromium() as browser, tempfile.TemporaryDirectory() as folder:
    errors = []

    def start(size=(1366, 768), work=None):
        context = browser.new_context(viewport={"width": size[0], "height": size[1]}, accept_downloads=True, reduced_motion="reduce")
        context.on("weberror", lambda error: errors.append(str(error.error)))
        page = context.new_page()
        page.set_default_timeout(12000)
        page.on("dialog", lambda d: d.accept())
        if work:
            page.goto(base+"/pages/easy.html?layers=1")
            page.evaluate("([k,v])=>localStorage.setItem(k,v)", [KEY, work])
        page.goto(base+"/pages/easy.html?layers=1")
        page.wait_for_function(SETTLED)
        return page

    def doc(page):
        page.wait_for_function(SETTLED)
        return page.evaluate("vfxEasy.document")

    def starts(page):
        return [c["delay"] for c in doc(page)["cues"]]

    def add(page, id, motion=None):
        count = len(doc(page)["cues"])
        page.fill("#material-query", id)
        page.locator(f'#material-results [data-add="{id}"]').first.click()
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=count+1)
        if motion:
            page.locator("#inspector .kit-motion select").first.select_option(motion)
        return doc(page)["cues"][-1]["id"]

    def bar(page, id, action="delay"):
        return page.locator(f'.seq-row[data-track="{id}"] [data-action="{action}"]')

    def name(page, id):
        return page.locator(f'.seq-row[data-track="{id}"] .seq-name')

    def frame(page, value, field="#clip-start"):
        page.fill(field, str(value))
        page.press(field, "Tab")

    def drag(page, target, frames, end=True, off=0):
        """By so many pictures of the ruler, and by a part of one that has to be snapped away."""
        width = page.evaluate("()=>{const [a,b]=[...document.querySelectorAll('.seq-tick')].map(t=>t.getBoundingClientRect().left);return (b-a)/Number(document.querySelectorAll('.seq-tick')[1].textContent);}")
        target.scroll_into_view_if_needed()
        box = target.bounding_box()
        x, y = box["x"]+box["width"]/2, box["y"]+box["height"]/2
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x+width*frames/2, y)
        page.mouse.move(x+width*(frames+off), y)
        if end:
            page.mouse.up()

    def picture(page, at):
        page.evaluate("t=>{const e=document.querySelector('#seek');e.step='any';e.value=t;e.dispatchEvent(new Event('input'));}", at)
        page.wait_for_function(SETTLED)
        return page.evaluate("()=>document.querySelector('#easy-canvas').toDataURL()")

    # 1. Looking at a work changes nothing: neither the unit, nor the zoom, nor a choice of layers.
    page = start()
    a, b, c = add(page, "kit-fire-ball"), add(page, "kit-fire-grain", "burst.round"), add(page, "kit-stone-facet", "stones.fireball")
    for id, value in ((b, "0.87"), (c, "0.12")):
        name(page, id).click()
        page.fill('#inspector [aria-label="시작을 늦추기 (초)"]', value)
        page.press('#inspector [aria-label="시작을 늦추기 (초)"]', "Tab")
    assert starts(page) == [0, .87, .12]
    kept, steps = page.evaluate("k=>localStorage.getItem(k)", KEY), page.evaluate("vfxEasy.historyLength")
    assert page.get_attribute("#unit-second", "aria-pressed") == "true"
    page.click("#unit-frame")
    for id in (a, b, c):
        name(page, id).click()
    page.click("#track-zoom")
    page.click("#track-zoom")
    name(page, b).click()
    assert page.inner_text("#clip-readout") == "0.87초 (26.1장) 시작 · 0.733초 (22장) 길이", page.inner_text("#clip-readout")
    assert page.input_value("#clip-start") == "26.1" and page.input_value("#clip-length") == "22"
    page.focus("#clip-start")
    page.press("#clip-start", "Tab")
    page.press("#clip-length", "Tab")
    page.reload()
    page.wait_for_function(SETTLED)
    assert page.get_attribute("#unit-frame", "aria-pressed") == "true", "the unit is remembered"
    assert page.evaluate("k=>localStorage.getItem(k)", KEY) == kept and page.is_disabled("#undo") and steps

    # 2. Pictures: field, keys and drag, exact after many moves. Seconds go on as before.
    name(page, b).click()
    frame(page, 12)
    assert starts(page)[1] == 12/30
    for _ in range(30):
        bar(page, b).press("ArrowRight")
    bar(page, b).press("Shift+ArrowRight")
    assert starts(page)[1] == 47/30
    for _ in range(7):
        bar(page, b).press("Shift+ArrowLeft")
    assert starts(page)[1] == 12/30
    drag(page, bar(page, b), 7, off=.3)
    assert starts(page)[1] == 19/30
    drag(page, bar(page, b), -7, off=-.3)
    drag(page, bar(page, b, "duration"), -4, off=.2)
    assert doc(page)["cues"][1]["duration"] == 18/30 and starts(page)[1] == 12/30
    bar(page, b, "trim").press("ArrowRight")
    assert [doc(page)["cues"][1][k] for k in ("delay", "duration")] == [13/30, 17/30]
    bar(page, b, "trim").press("ArrowLeft")
    frame(page, 22, "#clip-length")
    page.fill("#clip-start", "12.5")
    page.press("#clip-start", "Tab")
    assert starts(page)[1] == 12/30 and page.input_value("#clip-start") == "12"
    page.click("#unit-second")
    bar(page, b).press("ArrowRight")
    assert starts(page)[1] == .41
    bar(page, b).press("Shift+ArrowRight")
    assert starts(page)[1] == .51
    frame(page, .4)
    assert starts(page)[1] == .4
    page.click("#unit-frame")
    name(page, c).click()
    frame(page, 14)
    assert starts(page) == [0, 12/30, 14/30]

    # 3. A group of the two later layers. Its picture is the one of before, its bar moves both, and a single bar only one.
    before = doc(page)
    shots = [picture(page, n/30) for n in (13, 16, 24)]
    name(page, b).click()
    name(page, c).click(modifiers=["Control"])
    assert page.inner_text("#batch-count") == "2개 선택" and page.is_disabled("#batch-ungroup")
    page.click("#batch-group")
    grouped = doc(page)
    assert [{k: v for k, v in cue.items() if k != "group"} for cue in grouped["cues"]] == before["cues"]
    assert [cue.get("group", {}).get("name") for cue in grouped["cues"]] == [None, "묶음 1", "묶음 1"]
    assert [picture(page, n/30) for n in (13, 16, 24)] == shots
    band = page.locator('.seq-group [data-action="delay"]')
    assert page.locator(".seq-group").count() == 1 and page.is_hidden("#batch-tools")
    drag(page, band, 12, off=.3)
    assert starts(page) == [0, 24/30, 26/30], starts(page)
    moved = doc(page)
    page.click("#undo")
    assert doc(page) == grouped and page.is_enabled("#redo")
    page.click("#redo")
    assert doc(page) == moved and page.is_disabled("#redo")
    page.keyboard.press("Control+z")
    assert doc(page) == grouped
    page.keyboard.press("Control+Shift+z")
    assert doc(page) == moved
    page.keyboard.press("Control+z")
    page.keyboard.press("Control+y")
    assert doc(page) == moved
    # One layer of it, and the others stay.
    drag(page, bar(page, c), 3)
    assert starts(page) == [0, 24/30, 29/30]
    page.keyboard.press("Control+z")
    # A gesture that is given up, and both ends of the time.
    drag(page, band, 5, end=False)
    page.keyboard.press("Escape")
    page.mouse.up()
    assert doc(page) == moved
    band.press("ArrowLeft")
    band.press("Shift+ArrowLeft")
    assert starts(page) == [0, 18/30, 20/30]
    page.wait_for_timeout(750)  # Another run of the keys is another step for undo.
    for _ in range(6):
        band.press("Shift+ArrowLeft")
    assert starts(page) == [0, 0, 2/30], "stops at zero with its distance"
    page.click("#undo")
    assert starts(page) == [0, 18/30, 20/30]
    drag(page, band, -40)
    assert starts(page) == [0, 0, 2/30]
    for _ in range(20):
        band.press("Shift+ArrowRight")
    assert starts(page) == [0, 88/30, 90/30], "and at three seconds"
    # A new change after an undo ends the way forward.
    page.click("#undo")
    band.press("ArrowRight")
    assert page.is_disabled("#redo")

    # 4. The tools of the selection: whole group by its name, distance in pictures, a group in a group is refused.
    page.locator(".seq-group .seq-name").click()
    assert page.inner_text("#batch-count") == "「묶음 1」 2개 선택" and page.is_disabled("#batch-group")
    page.fill("#batch-delta", "2")
    page.click("#batch-later")
    assert starts(page) == [0, 3/30, 5/30]
    drag(page, bar(page, c), 4)
    bar(page, b).press("Shift+ArrowLeft")
    assert starts(page) == [0, 2/30, 4/30], "a chosen bar takes the others along"
    bar(page, b).press("ArrowRight")
    page.fill("#batch-delta", "12")
    page.click("#batch-earlier")
    assert starts(page) == [0, 3/30, 5/30] and "범위" in page.inner_text("#notice")
    name(page, a).click()
    assert page.is_disabled("#batch-group") and page.is_enabled("#batch-ungroup")
    page.click("#batch-toggle")
    name(page, c).click()
    page.fill('[aria-label="묶음 시작 (장)"]', "24")
    page.press('[aria-label="묶음 시작 (장)"]', "Tab")
    assert starts(page) == [0, 24/30, 26/30]
    assert page.input_value('[aria-label="묶음 시작 지연 (초)"]') == "0.8"

    # 5. At 1366 by 768 every tool lies inside its panel. The work comes back from its file and from its sheet.
    page.locator(".seq-group .seq-name").click()
    for _ in range(2):
        outside = page.evaluate("""()=>{const box=document.querySelector('#timeline').getBoundingClientRect();
          return [...document.querySelectorAll('#timeline .sequence-head *,#timeline-bar *,#batch-tools *')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().right>box.right+1||e.getBoundingClientRect().left<box.left-1)).map(e=>e.id||e.textContent);}""")
        assert not outside, outside
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.click("#batch-toggle")
    work = doc(page)
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"work.guided.json"
    got.value.save_as(file)
    page.click("#layer-export")
    with page.expect_download(timeout=60000) as got:
        page.click("#export-composite")
    sheet = Path(folder)/"sheet.zip"
    got.value.save_as(sheet)
    atlas = json.loads(zipfile.ZipFile(sheet).read("atlas.json"))
    assert len(atlas["frames"]) and atlas["meta"]["vfx"]
    for path in (file, sheet):
        again = start()
        again.set_input_files("#document-file", path)
        again.wait_for_function("vfxEasy.document.cues.length===3")
        assert doc(again)["cues"] == work["cues"], path.name
        assert again.locator(".seq-group").count() == 1
        again.context.close()

    # 6. A group with seeds of its own, as older works have it, is not regrouped and keeps its picture when it is dissolved.
    old = {**before, "seed": 7, "cues": [{**cue, "group": {"id": "batch-1", "name": "어설트 라이플", "seed": 100+i}} for i, cue in enumerate(before["cues"][:2])]+[before["cues"][2]]}
    old["cues"][0] = {**old["cues"][0], "effect": "smoke", "duration": .6, "options": page.evaluate("""async()=>{
      const {createEasyCue}=await import('/studio/easy/easy-model.js');return createEasyCue('smoke','x','impact',vfxEasy.document).options;}""")}
    older = start(work=json.dumps(old))
    assert doc(older) == old
    was = [picture(older, n/30) for n in (4, 9)]
    name(older, b).click()
    name(older, c).click(modifiers=["Control"])
    assert older.is_disabled("#batch-group") and "해제" in older.get_attribute("#batch-group", "title")
    older.click("#batch-ungroup")
    assert older.locator(".seq-group").count() == 0
    assert [cue["group"]["seed"] for cue in doc(older)["cues"][:2]] == [100, 101] and "group" not in doc(older)["cues"][2]
    assert [picture(older, n/30) for n in (4, 9)] == was
    older.click("#undo")
    assert doc(older) == old
    older.context.close()

    # 7. Nothing of it on the page of the skills, except the way forward after an undo.
    page.goto(base+"/pages/easy.html")
    page.wait_for_function(SETTLED)
    assert page.is_hidden("#time-unit") and page.is_hidden("#clip-fields") and page.locator(".seq-group").count() == 0
    skill = doc(page)
    first = page.locator(".seq-delay").first
    first.press("ArrowRight")
    assert starts(page)[0] == .01 and "장" not in page.inner_text("#clip-readout")
    page.click("#undo")
    page.click("#redo")
    assert starts(page)[0] == .01
    page.click("#undo")
    assert doc(page) == skill
    assert not errors, errors
print("장 단위 표시·입력·끌기·방향키, 묶기와 해제, 묶음 이동과 양 끝, 실행 취소와 다시 실행, 저장·다시 열기·시트, 이전 묶음의 시드, 1366×768")
