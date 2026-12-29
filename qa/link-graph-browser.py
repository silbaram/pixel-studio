"""The nodes in the place of the timeline of VFX 제작: connections drawn with the mouse, pressed or typed, over the same work, in an empty profile."""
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

    def state(page):
        """All that a view has no part in."""
        return page.evaluate("[vfxEasy.document,vfxEasy.selectedId,vfxEasy.time,vfxEasy.playing,vfxEasy.historyLength,document.querySelector('#undo').disabled,document.querySelector('#redo').disabled,document.querySelector('#batch-count').textContent,Object.entries(localStorage).filter(([k])=>k.includes('layers.v1')).sort()]")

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

    def put(page, field, value):
        page.fill(field, str(value))
        page.press(field, "Tab")
        return doc(page)

    def node(page, id):
        return page.locator(f'[data-node="{id}"]')

    def moment(page, key):
        return page.locator(f'[data-moment="{key}"]')

    def end(page, which, of):
        return (moment(page, of) if which == "key" else node(page, of)).locator(f'[data-port="{which}"]')

    def middle(target):
        if isinstance(target, tuple):
            return target
        target.scroll_into_view_if_needed()
        box = target.bounding_box()
        return box["x"]+box["width"]/2, box["y"]+box["height"]/2

    def pull(page, port, target, release=True):
        x, y = middle(port)
        page.mouse.move(x, y)
        page.mouse.down()
        to = middle(target)
        page.mouse.move((x+to[0])/2, (y+to[1])/2)
        page.mouse.move(*to)
        if release:
            page.mouse.up()
            return doc(page)

    def blank(page):
        """A spot of the field with nothing on it."""
        page.locator(".graph-hint").scroll_into_view_if_needed()
        box = page.locator(".graph-field").bounding_box()
        return box["x"]+box["width"]-24, box["y"]+box["height"]-14

    def hint(page):
        return page.locator(".graph-hint").inner_text()

    def notice(page):
        return page.locator("#notice").inner_text()

    def gap(page, id, value, which=0):
        box = node(page, id).locator(".graph-gaps input").nth(which)
        box.fill(str(value))
        box.press("Tab")
        return doc(page)

    def wires(page):
        return sorted(page.evaluate("()=>[...document.querySelectorAll('.graph-wire[data-id]')].map(g=>[g.dataset.kind,g.dataset.id,g.classList[1]])"))

    def key(page, at, x):
        page.evaluate("()=>{document.querySelector('.layer-keys').open=true;}")
        keys = page.locator(".layer-keys")
        for label, value in (("키 위치 (%)", at), ("이동 X", x)):
            keys.locator(f'[aria-label="{label}"]').fill(str(value))
            keys.locator(f'[aria-label="{label}"]').press("Tab")
        keys.get_by_role("button", name="키 추가").or_(keys.get_by_role("button", name="키 갱신")).click()
        doc(page)

    def regions(page, frame):
        page.evaluate("t=>{const e=document.querySelector('#seek');e.step='any';e.value=t;e.dispatchEvent(new Event('input'));}", frame/30)
        page.wait_for_function("vfxEasy.settled")
        return {r["id"]: r["x"]-384 for r in page.evaluate("vfxEasy.stats.regions")}

    # ---- an empty work: where to begin
    page = start()
    assert page.locator("#track-table").is_visible() and not page.locator("#link-graph").is_visible()
    page.click("#view-nodes")
    assert page.locator("[data-moment]").count() == 3 and page.locator("[data-node]").count() == 0
    page.click("#tab-effects")
    page.click("#graph-first")
    assert page.evaluate("document.activeElement.id") == "tab-materials" and page.locator("#materials-panel").is_visible()
    tail = add(page, "part-trail")
    page.click("#unit-frame")
    ball, boom, chips = add(page, "kit-fire-ball"), add(page, "kit-fire-grain", "burst.round"), add(page, "kit-stone-facet", "stones.fireball")
    free = doc(page)
    assert "beats" not in free and wires(page) == [] and page.locator(".graph-time b").all_inner_texts() == ["연결 안 함"]*4
    assert "첫 연결이 기준 시간을 정하고" in hint(page) and page.locator("#graph-fit").inner_text() == "선택한 줄로 기준 만들기"
    node(page, ball).locator(".graph-name").click()
    put(page, "#clip-length", 24)
    key(page, 0, -110)
    key(page, 100, 110)
    for id, begin in ((boom, 24), (chips, 31)):
        node(page, id).locator(".graph-name").click()
        put(page, "#clip-start", begin)
    put(page, '#inspector [aria-label="가로 위치"]', 110)
    ready = doc(page)

    # ---- the fireball of stage two, put together with the ends of the nodes
    steps = page.evaluate("vfxEasy.historyLength")
    linked = pull(page, end(page, "key", "flight"), node(page, ball))
    assert beats(page) == [0, 24] and page.evaluate("vfxEasy.historyLength") == steps+1 and page.evaluate("vfxEasy.selectedId") == ball
    assert [{k: v for k, v in c.items() if k != "link"} for c in linked["cues"]] == ready["cues"], "a connection moves nothing"
    pull(page, end(page, "time", tail), moment(page, "flight"))
    assert rows(page)[tail] == (0, 36) and node(page, tail).locator(".graph-gaps input").nth(1).input_value() == "+12"
    gap(page, tail, 0, 1)
    assert rows(page)[tail] == (0, 24)
    page.click("#link-repeat")
    pull(page, end(page, "in", tail), node(page, ball))
    assert doc(page)["cues"][0]["follow"] == ball and "따라갑니다" in notice(page)
    put(page, '#inspector [aria-label="본체에서 가로"]', -4)
    pull(page, end(page, "out", ball), node(page, boom))
    assert doc(page)["cues"][2]["follow"] == ball
    put(page, '#inspector [aria-label="본체에서 가로"]', 0)
    pull(page, end(page, "key", "hit"), node(page, boom))
    pull(page, end(page, "key", "hit"), node(page, chips), release=False)
    assert "충돌(타격)에 연결" in hint(page) and "충돌 +7장" in hint(page) and "over" in node(page, chips).get_attribute("class")
    page.mouse.up()
    doc(page)
    gap(page, chips, "+2")
    before = doc(page)
    assert rows(page) == {tail: (0, 24), ball: (0, 24), boom: (24, 22), chips: (26, 106)}
    assert [c.get("link") for c in before["cues"]] == ["flight", "flight", "hit", "hit"] and [c["id"] for c in before["cues"]] == [tail, ball, boom, chips]
    assert wires(page) == sorted([["time", tail, "flight"], ["time", ball, "flight"], ["time", boom, "hit"], ["time", chips, "hit"], ["place", tail, "place"], ["place", boom, "place"]])
    # Each kind of line has a stroke of its own, and a name beside it.
    look = page.evaluate("()=>['launch','flight','hit','place'].map(k=>{const p=document.querySelector((k==='place'?'.graph-wire.':'.graph-sample.')+k+' .line'),s=getComputedStyle(p);return [s.strokeDasharray,parseFloat(s.strokeWidth)>4,!!p.parentNode.querySelector('.core')].join();})")
    assert len(set(look)) == 4, look
    assert page.locator(".graph-moment .graph-title").all_inner_texts() == ["발사", "비행", "충돌(타격)"]

    # ---- one work in two views: neither the view nor the way back changes anything
    page.evaluate("()=>{const e=document.querySelector('#seek');e.step='any';e.value=.5;e.dispatchEvent(new Event('input'));}")
    page.wait_for_function("vfxEasy.settled")
    now = state(page)
    for view in ("timeline", "nodes", "timeline", "nodes"):
        page.click("#view-"+view)
        assert state(page) == now, view
        assert page.locator("#link-graph").is_visible() == (view == "nodes") and page.locator("#track-scroll").is_visible() == (view == "timeline")
    page.click("#play")
    page.click("#view-timeline")
    assert page.evaluate("vfxEasy.playing")
    page.click("#view-nodes")
    assert page.evaluate("vfxEasy.playing")
    page.click("#play")

    # 24 → 36 in the node, seen on the timeline, back there and seen in the node again.
    moment(page, "flight").locator("input").fill("36")
    moment(page, "flight").locator("input").press("Enter")
    after = doc(page)
    assert beats(page) == [0, 36] and rows(page) == {tail: (0, 36), ball: (0, 36), boom: (36, 22), chips: (38, 106)} and "12장 뒤로" in notice(page)
    assert moment(page, "hit").locator("input").input_value() == "36" and node(page, chips).locator(".graph-words small").inner_text() == "38~144"
    for n in (0, 9, 18, 27, 35):
        spot = regions(page, n)
        assert abs(spot[ball]-(-110+220*n/36)) < .01 and abs(spot[tail]-spot[ball]+4) < .01, (n, spot)
    assert set(regions(page, 36)) == {boom} and set(regions(page, 38)) == {boom, chips}
    page.click("#view-timeline")
    assert page.locator("#beat-flight").input_value() == "36" and "충돌 +2장" in page.locator(f'.seq-row[data-track="{chips}"] small').inner_text()
    grip = page.locator('.seq-beats [data-action="hit"]')
    grip.focus()
    for _ in range(2):
        page.keyboard.press("Shift+ArrowLeft")
    for _ in range(2):
        page.keyboard.press("ArrowLeft")
    assert doc(page) == before
    page.click("#view-nodes")
    assert moment(page, "flight").locator("input").input_value() == "24"
    page.click("#undo")
    assert doc(page) == after and moment(page, "flight").locator("input").input_value() == "36"
    page.click("#undo")
    assert doc(page) == before and moment(page, "flight").locator("input").input_value() == "24"
    page.click("#redo")
    assert doc(page) == after
    page.click("#undo")
    # A button of the node is one picture, a row of them one step back. Out of range nothing happens without a word.
    steps = page.evaluate("vfxEasy.historyLength")
    for _ in range(3):
        moment(page, "launch").get_by_role("button", name="늘리기").click()
    assert beats(page) == [3, 24] and rows(page)[tail] == (3, 21) and rows(page)[chips] == (26, 106)
    page.click("#undo")
    assert doc(page) == before and page.evaluate("vfxEasy.historyLength") == steps
    moment(page, "flight").locator("input").fill("200")
    moment(page, "flight").locator("input").press("Tab")
    assert doc(page) == before and "바꾸지 않았습니다" in notice(page) and moment(page, "flight").locator("input").input_value() == "24"
    gap(page, chips, "2")
    assert page.evaluate("vfxEasy.historyLength") == steps, "the number that is there already is no change"
    gap(page, chips, "없음")
    assert doc(page) == before and node(page, chips).locator("input").first.input_value() == "+2"
    gap(page, chips, 90)
    assert doc(page) == before and "부터" in notice(page) and node(page, chips).locator("input").first.input_value() == "+2"
    box = node(page, chips).locator(".graph-gaps input").first
    box.focus()
    page.keyboard.press("ArrowUp")
    page.keyboard.press("ArrowUp")
    assert rows(page)[chips][0] == 28 and box.input_value() == "+4" and page.evaluate("document.activeElement.closest('[data-node]')?.dataset.node") == chips
    page.locator(".graph-name").first.focus()
    page.keyboard.press("Control+z")
    assert doc(page) == before

    # ---- what the rules do not allow: said while the wire is drawn and again after it, and nothing changes
    def refused(port, target, reason):
        steps = page.evaluate("vfxEasy.historyLength")
        pull(page, port, target, release=False)
        assert reason in hint(page) and "no" in page.locator(".graph-hint").get_attribute("class"), hint(page)
        page.mouse.up()
        assert doc(page) == before and page.evaluate("vfxEasy.historyLength") == steps
        assert reason in notice(page) and reason in hint(page), notice(page)

    refused(end(page, "in", ball), node(page, tail), "따라가는 레이어가 있어")
    refused(end(page, "in", chips), node(page, tail), "그 본체를 바로")
    refused(end(page, "out", tail), node(page, chips), "그 본체를 바로")
    refused(end(page, "time", chips), node(page, ball), "발사, 비행, 충돌")
    refused(end(page, "in", chips), moment(page, "hit"), "다른 레이어 노드")
    # Esc and a wire that goes back change nothing.
    pull(page, end(page, "key", "launch"), node(page, chips), release=False)
    page.keyboard.press("Escape")
    page.mouse.up()
    assert doc(page) == before and page.locator(".graph-wire.new").count() == 0
    pull(page, end(page, "key", "launch"), blank(page))
    pull(page, end(page, "time", chips), end(page, "time", chips))
    page.keyboard.press("Escape")
    assert doc(page) == before and not page.locator("#link-graph.wiring").count()

    # ---- changed and let go: by the wire, the ✕, the keyboard
    pull(page, end(page, "time", chips), moment(page, "launch"))
    assert doc(page)["cues"][3]["link"] == "launch" and rows(page)[chips] == (26, 106)
    page.click("#undo")
    pull(page, end(page, "time", chips), blank(page))
    assert "link" not in doc(page)["cues"][3] and rows(page)[chips] == (26, 106) and node(page, chips).locator(".graph-time b").inner_text() == "연결 안 함"
    moment(page, "hit").locator("input").fill("30")
    moment(page, "hit").locator("input").press("Tab")
    assert rows(page)[chips][0] == 26 and rows(page)[boom][0] == 30, "a layer that was let go stays"
    page.click("#undo")
    # A press on one end and a press on the other are a connection too.
    end(page, "time", chips).click()
    assert "맞출 기준을 고르세요" in hint(page)
    moment(page, "hit").locator(".graph-title").click()
    assert doc(page) == before
    node(page, boom).locator(".graph-name").click()
    node(page, boom).get_by_role("button", name="위치 따라가기 풀기").click()
    assert "follow" not in doc(page)["cues"][2] and doc(page)["cues"][2]["offsetX"] == 110 and page.evaluate("document.activeElement.dataset.port") == "in"
    page.keyboard.press("Enter")
    assert "따라갈 본체" in hint(page)
    node(page, ball).locator(".graph-name").focus()
    page.keyboard.press("Enter")
    assert doc(page) == before
    end(page, "time", tail).focus()
    page.keyboard.press("Delete")
    assert "link" not in doc(page)["cues"][0] and doc(page)["cues"][0]["follow"] == ball, "time and place are apart"
    page.click("#undo")
    assert doc(page) == before
    # The inspector and the nodes show one connection.
    page.select_option("#panel-link", "")
    assert node(page, tail).locator(".graph-time b").inner_text() == "연결 안 함" and ["time", tail, "flight"] not in wires(page)
    page.click("#undo")
    # A line is as good as its node for choosing a layer.
    line = page.evaluate("id=>{const p=document.querySelector('.graph-wire[data-id=\"'+id+'\"][data-kind=place] .line'),q=p.getPointAtLength(p.getTotalLength()/2),r=document.querySelector('.graph-wires').getBoundingClientRect();return [q.x+r.left,q.y+r.top];}", boom)
    page.mouse.click(*line)
    assert page.evaluate("vfxEasy.selectedId") in (tail, boom)
    assert doc(page) == before

    # ---- deleted, copied, grouped
    node(page, ball).locator(".graph-name").click()
    page.locator("#timeline-actions .danger").click()
    left = doc(page)
    assert page.locator("[data-node]").count() == 3 and not any("follow" in c for c in left["cues"]) and "2줄은 시작할 때 자리에 고정" in notice(page)
    page.click("#undo")
    assert doc(page) == before and page.locator("[data-node]").evaluate_all("l=>l.map(n=>n.dataset.node)") == [tail, ball, boom, chips]
    node(page, ball).locator(".graph-name").click()
    page.click("#batch-toggle")
    node(page, boom).locator(".graph-name").click()
    node(page, chips).locator(".graph-name").click()
    node(page, ball).locator(".graph-name").click()
    assert page.locator("#batch-count").inner_text() == "2개 선택" and page.locator('.graph-name[aria-pressed="true"]').count() == 2
    page.click("#batch-group")
    page.keyboard.press("Escape")
    grouped = doc(page)
    assert [bool(c.get("group")) for c in grouped["cues"]] == [False, False, True, True] and page.locator(".graph-group:visible").all_inner_texts() == ["묶음 1"]
    page.locator(".graph-group").click()
    page.click("#batch-later")
    assert [rows(page)[i][0] for i in (boom, chips)] == [25, 27] and [node(page, i).locator("input").first.input_value() for i in (boom, chips)] == ["+1", "+3"] and beats(page) == [0, 24]
    page.click("#undo")
    assert doc(page) == grouped
    moment(page, "hit").locator("input").fill("36")
    moment(page, "hit").locator("input").press("Tab")
    assert [rows(page)[i][0] for i in (boom, chips)] == [36, 38], "linked layers of a group move once"
    page.click("#view-timeline")
    assert page.locator(".seq-group").count() == 1
    page.click("#view-nodes")
    page.click("#undo")
    page.click("#undo")
    assert doc(page) == before

    # ---- saved, opened again, put out
    moment(page, "flight").locator("input").fill("36")
    moment(page, "flight").locator("input").press("Tab")
    assert doc(page) == after
    with page.expect_download() as got:
        page.click("#save-document")
    file = Path(folder)/"fireball.guided.json"
    got.value.save_as(file)
    saved = json.loads(file.read_text("utf8"))
    assert set(saved) == set(after) and [set(c) for c in saved["cues"]] == [set(c) for c in after["cues"]], "the view leaves nothing in the work"
    page.click("#layer-export")
    with page.expect_download(timeout=60000) as got:
        page.click("#export-composite")
    sheet = Path(folder)/"fireball.zip"
    got.value.save_as(sheet)
    atlas = json.loads(zipfile.ZipFile(sheet).read("atlas.json"))
    assert len(atlas["frames"]) == 144 and all(abs(f["duration"]-1000/30) < .1 for f in atlas["frames"])
    page.reload()
    assert doc(page) == after and page.locator("#link-graph").is_visible() and len(wires(page)) == 6, "the view that was used last"
    for path in (file, sheet):
        other = start()
        assert other.locator("#track-table").is_visible()
        other.set_input_files("#document-file", path)
        other.wait_for_function("vfxEasy.document.cues.length===4")
        assert doc(other) == after
        other.click("#view-nodes")
        assert len(wires(other)) == 6 and doc(other) == after
        other.context.close()
    page.context.close()

    # ---- the ground pound: the smoke alone is exchanged, the hit goes from 8 to 13, the ember keeps to nothing
    page = start()
    page.click("#add-ground-ring")
    page.wait_for_function("vfxEasy.document.cues.length===1")
    ring = doc(page)["cues"][0]["id"]
    page.click("#unit-frame")
    page.click("#view-nodes")
    ember, smoke, stone = add(page, "kit-spark-ember"), add(page, "kit-smoke-grain", "dust.ground"), add(page, "kit-stone-facet", "stones.ground")
    for id, begin in ((ring, 8), (smoke, 10), (stone, 8)):
        node(page, id).locator(".graph-name").click()
        put(page, "#clip-start", begin)
    pull(page, end(page, "key", "hit"), node(page, stone))
    assert beats(page) == [0, 8]
    for id in (ring, smoke):
        pull(page, end(page, "key", "hit"), node(page, id))
    linked = doc(page)
    assert node(page, smoke).locator("input").first.input_value() == "+2" and node(page, ember).locator(".graph-time b").inner_text() == "연결 안 함"

    def swap(id, motion=None, tab="materials"):
        page.get_by_role("button", name="다른 효과로 교체").click()
        page.click("#tab-"+tab)
        search = "#material-query" if tab == "materials" else "#finished-query"
        page.fill(search, id)
        page.locator(f'#layer-browser [data-id="{id}"]').first.click()
        if motion:
            page.select_option('#sample-variants [data-choice="motion"]', motion)
        page.click("#sample-replace")

    node(page, smoke).locator(".graph-name").click()
    swap("kit-smoke-curl", "dust.ground")
    page.wait_for_function("vfxEasy.document.cues[2].effect==='kit-smoke-curl'")
    swapped = doc(page)
    assert [a == b for a, b in zip(swapped["cues"], linked["cues"])] == [True, True, False, True] and "말리는 연기" in node(page, smoke).inner_text()
    moment(page, "hit").locator("input").fill("13")
    moment(page, "hit").locator("input").press("Tab")
    moved = doc(page)
    assert [rows(page)[i][0] for i in (ring, ember, smoke, stone)] == [13, 0, 15, 13] and moved["cues"][1] == linked["cues"][1]
    # A finished effect says why it cannot fill the flight, and the exchange of a layer that does turns its connection into the launch.
    node(page, stone).locator(".graph-name").click()
    swap("pixelfx-explosions-dirt-explosion", tab="effects")
    page.wait_for_function("vfxEasy.document.cues[3].effect.startsWith('pixelfx')")
    before = doc(page)
    refused(end(page, "key", "flight"), node(page, stone), "길이가 정해져")
    page.click("#graph-clear")
    assert "beats" not in doc(page) and wires(page) == []
    page.click("#undo")

    # ---- many layers: the moments stay in view, the chosen node comes into it, and no name lies on another
    while len(doc(page)["cues"]) < 14:
        page.get_by_role("button", name="레이어 복제").click()
        page.wait_for_function(SETTLED)
    many = doc(page)
    last = many["cues"][-1]["id"]
    field = page.locator(".graph-field")
    assert field.evaluate("e=>e.scrollHeight>e.clientHeight+100")
    inside = "([a,b])=>{const r=document.querySelector(a).getBoundingClientRect(),f=document.querySelector(b).getBoundingClientRect();return r.top>=f.top-1&&r.bottom<=f.bottom+1;}"
    for id in (last, ring):
        page.click("#view-timeline")
        page.locator(f'.seq-row[data-track="{id}"] .seq-name').click()
        page.click("#view-nodes")
        assert page.evaluate(inside, [f'[data-node="{id}"]', ".graph-field"]) and all(page.evaluate(inside, [f'[data-moment="{k}"]', ".graph-field"]) for k in ("launch", "flight", "hit")), id
        lit = page.evaluate("()=>[...document.querySelectorAll('.graph-wire.lit')].map(g=>g.dataset.id)")
        assert lit == ([id] if next(c for c in many["cues"] if c["id"] == id).get("link") else []), (id, lit)
    # A flight with odd gaps has the longest numbers.
    node(page, smoke).locator(".graph-name").click()
    pull(page, end(page, "time", smoke), moment(page, "flight"))
    node(page, last).locator(".graph-name").click()
    pull(page, end(page, "time", last), moment(page, "launch"))
    many = doc(page)
    assert {c.get("link") for c in many["cues"]} >= {"launch", "flight", "hit"}
    for size, unit in (((1366, 768), "frame"), ((1100, 768), "frame"), ((1920, 1080), "second"), ((1366, 768), "second"), ((1100, 768), "second")):
        page.set_viewport_size({"width": size[0], "height": size[1]})
        page.click("#unit-"+unit)
        page.wait_for_timeout(60)
        crossed = page.evaluate("""()=>{
            const box=e=>e.getBoundingClientRect(),bad=[];
            for(const n of document.querySelectorAll('[data-node],[data-moment]')){
                const parts=[...n.querySelectorAll('.graph-time b,.graph-number:not([hidden]) :is(span,input,i),.graph-words b,.graph-words small,.graph-target,.graph-order,.graph-title,.graph-steps button')].filter(e=>e.offsetParent&&box(e).width&&!e.closest('[hidden]'));
                for(const [i,a] of parts.entries()){
                    const p=box(a),o=box(n);
                    if(p.left<o.left-1||p.right>o.right+1||p.top<o.top-1||p.bottom>o.bottom+1)bad.push(['out',a.className||a.tagName,a.textContent]);
                    for(const b of parts.slice(i+1)){const q=box(b);if(Math.min(p.right,q.right)-Math.max(p.left,q.left)>1&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>1&&!a.contains(b))bad.push([a.textContent||a.value,b.textContent||b.value]);}
                }
            }
            return bad;
        }""")
        assert crossed == [], (size, crossed[:6])
        lanes = page.evaluate("""()=>['launch','flight','hit'].map(k=>[...new Set([...document.querySelectorAll('.graph-wire.'+k+' .line')].map(p=>p.getAttribute('d').match(/Q([\\d.]+) /)?.[1]).filter(Boolean).map(Number))])""")
        assert [len(at) for at in lanes] == [1, 1, 1] and lanes[0][0]+7 < lanes[1][0] and lanes[1][0]+7 < lanes[2][0], (size, "each moment has a lane of its own", lanes)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), size
    # No room for nodes on a phone: it keeps its timeline.
    page.set_viewport_size({"width": 390, "height": 844})
    assert not page.locator("#link-graph").is_visible() and not page.locator("#track-view").is_visible() and page.locator("#track-table").is_visible() and page.locator("#timeline-name").is_visible()
    assert doc(page) == many
    page.context.close()

    # ---- an older work opens as it was, the window for the inside of one material has another name, and a skill has neither
    old = {k: v for k, v in linked.items() if k != "beats"} | {"cues": [{k: v for k, v in c.items() if k != "link"} for c in linked["cues"]]}
    page = start(work=json.dumps(old))
    was = doc(page)
    page.click("#view-nodes")
    assert doc(page) == was and "beats" not in was and wires(page) == []
    page.locator(".advanced summary").click()
    page.click("#edit-nodes")
    assert "재료 속 합성" in page.locator("#node-title").inner_text() and "화면 아래의 「노드」" in page.locator("#node-scope").inner_text()
    page.click("#node-close")
    assert doc(page) == was
    page.goto(base+"/pages/easy.html")
    page.wait_for_function("window.vfxEasy")
    assert not page.locator("#track-view").is_visible() and not page.locator("#link-graph").is_visible()
    page.context.close()
    assert not errors, errors
print("Nodes, wires and one work in two views passed")
