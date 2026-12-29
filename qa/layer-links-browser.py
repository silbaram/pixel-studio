"""The launch and the hit on the timeline of VFX 제작, the layers that keep to them and to the place of another layer, in an empty profile."""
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
        page.set_default_timeout(8000)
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

    def rows(page):
        return {c["id"]: (round(c["delay"]*30, 3), round(c["duration"]*30, 2)) for c in doc(page)["cues"]}

    def beats(page):
        return [round(doc(page)["beats"][k]*30, 6) for k in ("launch", "hit")]

    def add(page, id, motion=None):
        count = len(doc(page)["cues"])
        page.fill("#material-query", id)
        page.locator(f'#material-results [data-add="{id}"]').first.click()
        page.wait_for_function("n=>vfxEasy.document.cues.length===n", arg=count+1)
        if motion:
            page.locator("#inspector .kit-motion select").first.select_option(motion)
        return doc(page)["cues"][-1]["id"]

    def pick(page, id):
        page.locator(f'.seq-row[data-track="{id}"] .seq-name').click()

    def put(page, field, value):
        page.fill(field, str(value))
        page.press(field, "Tab")
        return doc(page)

    def place(page, label, value):
        put(page, f'#inspector [aria-label="{label}"]', value)

    def grip(page, mode):
        return page.locator(f'.seq-beats [data-action="{mode}"]')

    def notice(page):
        return page.locator("#notice").inner_text()

    def drag(page, target, frames, end=True):
        width = page.evaluate("()=>{const [a,b]=[...document.querySelectorAll('.seq-tick')].map(t=>t.getBoundingClientRect().left);return (b-a)/Number(document.querySelectorAll('.seq-tick')[1].textContent);}")
        target.scroll_into_view_if_needed()
        box = target.bounding_box()
        x, y = box["x"]+box["width"]/2, box["y"]+box["height"]/2
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x+frames*width/2, y)
        page.mouse.move(x+(frames+.2)*width, y)
        if end:
            page.mouse.up()

    def key(page, at, x):
        page.evaluate("()=>{document.querySelector('.layer-keys').open=true;}")
        keys = page.locator(".layer-keys")
        for label, value in (("키 위치 (%)", at), ("이동 X", x)):
            keys.locator(f'[aria-label="{label}"]').fill(str(value))
            keys.locator(f'[aria-label="{label}"]').press("Tab")
        keys.get_by_role("button", name="키 추가").or_(keys.get_by_role("button", name="키 갱신")).click()
        doc(page)

    def regions(page, frame):
        """Where the layers stand on the canvas at a picture."""
        page.evaluate("t=>{const e=document.querySelector('#seek');e.step='any';e.value=t;e.dispatchEvent(new Event('input'));}", frame/30)
        page.wait_for_function("vfxEasy.settled")
        return {r["id"]: r["x"]-384 for r in page.evaluate("vfxEasy.stats.regions")}

    # ---- the fireball: only the flight is made longer
    page = start()
    tail = add(page, "part-trail")
    page.click("#unit-frame")
    ball, boom, chips = add(page, "kit-fire-ball"), add(page, "kit-fire-grain", "burst.round"), add(page, "kit-stone-facet", "stones.fireball")
    pick(page, ball)
    put(page, "#clip-length", 24)
    key(page, 0, -110)
    key(page, 100, 110)
    for id, begin in ((boom, 24), (chips, 26)):
        pick(page, id)
        put(page, "#clip-start", begin)
    place(page, "가로 위치", 110)
    free = doc(page)
    assert not any(k in json.dumps(free) for k in ('"beats"', '"link"', '"follow"')), "nothing is linked by itself"
    assert page.locator(".seq-beats").count() == 0 and not page.locator("#beat-tools").is_visible()
    # Everything stays on the lines it had: one for the head, one for the fields, and one more for the new ones.
    page.click("#beat-toggle")
    page.select_option("#clip-link", "hit")
    assert beats(page) == [0, 26] and doc(page)["cues"][3].pop("link") == "hit"
    page.click("#undo")
    assert doc(page) == free
    pick(page, ball)
    page.select_option("#clip-link", "flight")
    assert beats(page) == [0, 24]
    for id, link in ((tail, "flight"), (boom, "hit"), (chips, "hit")):
        pick(page, id)
        page.select_option("#clip-link", link)
        doc(page)
    linked = doc(page)
    assert [{k: v for k, v in c.items() if k != "link"} for c in linked["cues"]] == free["cues"], "linking moves nothing"
    assert page.locator("#link-start").input_value() == "2" and not page.locator("#link-end").is_visible()
    heights = page.evaluate("()=>['.sequence-head','#timeline-bar','#beat-tools'].map(s=>document.querySelector(s).offsetHeight)")
    assert max(heights) < 40, heights
    pick(page, tail)
    assert page.locator("#link-end").input_value() == "12"
    put(page, "#link-end", 0)
    assert rows(page)[tail] == (0, 24)
    page.locator("#link-repeat").click()
    assert abs(doc(page)["cues"][0]["cycle"]-1.2) < 1e-9
    # The place is chosen apart from the time. The ball itself cannot follow what follows it.
    page.select_option("#panel-follow", ball)
    assert doc(page)["cues"][0]["follow"] == ball and doc(page)["cues"][0]["link"] == "flight"
    place(page, "본체에서 가로", -4)
    pick(page, boom)
    page.select_option("#panel-follow", ball)
    place(page, "본체에서 가로", 0)
    pick(page, ball)
    assert page.locator("#panel-follow").is_disabled()
    pick(page, chips)
    assert page.evaluate("()=>[...document.querySelector('#panel-follow').options].map(o=>o.value)") == ["", ball]
    before = doc(page)
    assert [c["id"] for c in before["cues"]] == [tail, ball, boom, chips]
    short = {n: regions(page, n) for n in (0, 6, 12, 18)}
    for n, now in short.items():
        assert abs(now[ball]-(-110+220*n/24)) < .01 and abs(now[tail]-now[ball]+4) < .01, (n, now)

    # Esc gives everything back, also what the fields and the rows show.
    drag(page, grip(page, "hit"), 12, end=False)
    assert page.locator("#beat-hit").input_value() == "36" and page.locator("#link-start").input_value() == "2" and "연결한 4줄" in page.locator("#clip-readout").inner_text()
    assert "충돌 +2장" in page.locator(f'.seq-row[data-track="{chips}"] small').inner_text()
    page.keyboard.press("Escape")
    page.mouse.up()
    assert doc(page) == before and page.locator("#beat-hit").input_value() == "24"
    steps = page.evaluate("vfxEasy.historyLength")
    drag(page, grip(page, "hit"), 12)
    after = doc(page)
    assert after["beats"] == {"launch": 0, "hit": 36/30} and page.evaluate("vfxEasy.historyLength") == steps+1
    assert {k: v[0] for k, v in rows(page).items()} == {tail: 0, ball: 0, boom: 36, chips: 38}
    assert rows(page)[ball][1] == rows(page)[tail][1] == 36 and [c["duration"] for c in after["cues"][2:]] == [c["duration"] for c in before["cues"][2:]]
    assert "12장 뒤로" in notice(page) and "4줄" in notice(page)
    for n in (0, 9, 18, 27, 35):
        now = regions(page, n)
        assert abs(now[ball]-(-110+220*n/36)) < .01 and abs(now[tail]-now[ball]+4) < .01, (n, now)
    assert set(regions(page, 35)) == {tail, ball} and regions(page, 36) == {boom: 110} and regions(page, 38) == {boom: 110, chips: 110}
    page.click("#undo")
    assert doc(page) == before
    page.click("#redo")
    assert doc(page) == after and beats(page) == [0, 36]

    # ---- the keys and the fields: whole pictures, one step back for a row of presses, nothing cut without a word
    grip(page, "both").focus()
    for _ in range(3):
        page.keyboard.press("ArrowRight")
    assert beats(page) == [3, 39] and rows(page)[tail] == (3, 36) and rows(page)[chips][0] == 41
    assert page.evaluate("document.activeElement.dataset.action") == "both"
    page.click("#undo")
    assert doc(page) == after
    put(page, "#beat-flight", 24)
    assert doc(page) == before
    put(page, "#beat-flight", 200)
    assert doc(page) == before and "바꾸지 않았습니다" in notice(page) and "90장" in notice(page) and page.locator("#beat-flight").input_value() == "24"
    drag(page, grip(page, "launch"), -5)
    assert doc(page) == before and "0장보다 앞설 수 없습니다" in notice(page)
    # A bar that is dragged by itself keeps its link and gets another gap.
    page.locator(f'.seq-row[data-track="{chips}"] [data-action="delay"]').focus()
    page.keyboard.press("ArrowRight")
    assert rows(page)[chips][0] == 27 and page.locator("#link-start").input_value() == "3" and doc(page)["cues"][3]["link"] == "hit"
    put(page, '#inspector [aria-label="상대 시작 (장)"]', 2)
    assert doc(page) == before and page.locator("#link-start").input_value() == "2"
    page.select_option("#panel-link", "")
    assert rows(page)[chips][0] == 26 and "link" not in doc(page)["cues"][3]
    put(page, "#beat-hit", 30)
    assert rows(page)[chips][0] == 26 and rows(page)[boom][0] == 30, "a layer that was let go stays"
    for _ in range(2):
        page.click("#undo")
    assert doc(page) == before
    # Seconds show the same work. A moment is still a picture.
    page.click("#unit-second")
    assert page.locator("#beat-hit").input_value() == "0.8" and page.locator("#link-start").input_value() == "0.067"
    put(page, "#beat-hit", 1.21)
    assert beats(page) == [0, 36] and doc(page) == after
    page.click("#unit-frame")

    # ---- the followed layer is deleted, the work is saved and opened again
    pick(page, ball)
    page.locator("#timeline-actions .danger").click()
    left = doc(page)
    assert [c.get("follow") for c in left["cues"]] == [None]*3 and [c["offsetX"] for c in left["cues"]] == [-114, 110, 110] and "2줄은 시작할 때 자리에 고정" in notice(page)
    page.click("#undo")
    assert doc(page) == after
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"fireball.guided.json"
    got.value.save_as(file)
    page.click("#layer-export")
    with page.expect_download(timeout=60000) as got:
        page.click("#export-composite")
    sheet = Path(folder)/"fireball.zip"
    got.value.save_as(sheet)
    atlas = json.loads(zipfile.ZipFile(sheet).read("atlas.json"))
    # The length of a material is kept with four decimals: 0.7333 s ends 0.03 ms before its picture does.
    assert all(abs(f["duration"]-1000/30) < .1 for f in atlas["frames"]) and len(atlas["frames"]) == 144
    page.reload()
    assert doc(page) == after and page.locator(".seq-beats").count() == 1 and page.locator("#beat-tools").is_visible()
    for path in (file, sheet):
        other = start()
        other.set_input_files("#document-file", path)
        other.wait_for_function("vfxEasy.document.cues.length===4")
        assert doc(other) == after
        other.context.close()
    page.context.close()

    # ---- the ground pound: the smoke alone is exchanged, then the hit moves
    page = start()
    page.click("#add-ground-ring")
    page.wait_for_function("vfxEasy.document.cues.length===1")
    ring = doc(page)["cues"][0]["id"]
    page.click("#unit-frame")
    ember, smoke, stone = add(page, "kit-spark-ember"), add(page, "kit-smoke-grain", "dust.ground"), add(page, "kit-stone-facet", "stones.ground")
    for id, begin in ((ring, 8), (smoke, 10), (stone, 8)):
        pick(page, id)
        put(page, "#clip-start", begin)
    page.click("#beat-toggle")
    for id in (stone, smoke, ring):
        pick(page, id)
        page.select_option("#clip-link", "hit")
        doc(page)
    assert beats(page) == [0, 8]
    linked = doc(page)
    pick(page, smoke)

    def swap(id, motion=None, tab="materials"):
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-"+tab)
        search = "#material-query" if tab == "materials" else "#finished-query"
        page.fill(search, id)
        page.locator(f'#layer-browser [data-id="{id}"]').first.click()
        if motion:
            page.select_option('#sample-variants [data-choice="motion"]', motion)
        page.click("#sample-replace")

    swap("kit-smoke-curl", "dust.ground")
    page.wait_for_function("vfxEasy.document.cues[2].effect==='kit-smoke-curl'")
    swapped = doc(page)
    assert [a == b for a, b in zip(swapped["cues"], linked["cues"])] == [True, True, False, True] and swapped["beats"] == linked["beats"]
    assert swapped["cues"][2]["link"] == "hit" and rows(page)[smoke][0] == 10
    drag(page, grip(page, "hit"), 5)
    moved = doc(page)
    assert [rows(page)[i][0] for i in (ring, ember, smoke, stone)] == [13, 0, 15, 13] and moved["cues"][1] == linked["cues"][1]
    assert [{k: v for k, v in c.items() if k != "delay"} for c in moved["cues"]] == [{k: v for k, v in c.items() if k != "delay"} for c in swapped["cues"]]
    # The group of stage one moves its layers once, and the next move of the hit counts from there.
    page.click("#batch-toggle")
    page.click("#batch-all")
    page.click("#batch-group")
    page.locator(".seq-group [data-action=delay]").focus()
    page.keyboard.press("ArrowRight")
    assert [rows(page)[i][0] for i in (ring, ember, smoke, stone)] == [14, 1, 16, 14] and beats(page) == [0, 13]
    put(page, "#beat-hit", 8)
    assert [rows(page)[i][0] for i in (ring, ember, smoke, stone)] == [9, 1, 11, 9]
    # A finished effect has a length of its own. It can only begin with a moment.
    pick(page, stone)
    page.select_option("#clip-link", "flight")
    assert doc(page)["cues"][3]["link"] == "flight"
    swap("pixelfx-explosions-dirt-explosion", tab="effects")
    page.wait_for_function("vfxEasy.document.cues[3].effect.startsWith('pixelfx')")
    assert doc(page)["cues"][3]["link"] == "launch" and "발사에만 연결" in notice(page)
    assert page.evaluate("()=>[document.querySelector('#clip-link [value=flight]').disabled,document.querySelector('#panel-link [value=flight]').disabled]") == [True, True]
    page.click("#beat-clear")
    last = doc(page)
    assert "beats" not in last and not any("link" in c for c in last["cues"]) and page.locator(".seq-beats").count() == 0
    page.context.close()

    # ---- an older work opens without any of it, and a skill has none of the controls
    page = start(work=json.dumps({k: v for k, v in linked.items() if k != "beats"} | {"cues": [{k: v for k, v in c.items() if k != "link"} for c in linked["cues"]]}))
    old = doc(page)
    assert "beats" not in old and page.locator(".seq-beats").count() == 0 and not page.locator("#beat-tools").is_visible() and page.locator("#beat-toggle").get_attribute("aria-pressed") == "false"
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("window.vfxEasy")
    assert not page.locator("#beat-toggle").is_visible() and page.locator("#panel-link").count() == 0
    page.context.close()
    assert not errors, errors
print("Launch, hit and followed layers passed")
